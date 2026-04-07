require("dotenv").config();
const express = require("express");
const cors = require("cors");
const { Pool } = require("pg");
const path = require("path");

const app = express();
app.use(cors());
app.use(express.json());

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.NODE_ENV === "production" ? { rejectUnauthorized: false } : false,
});

// ── Init DB ──────────────────────────────────────────────────────────────────
async function initDB() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS palette (
      id SERIAL PRIMARY KEY,
      name TEXT NOT NULL UNIQUE,
      hex TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS orders (
      id TEXT PRIMARY KEY,
      customer_name TEXT NOT NULL,
      customer_phone TEXT,
      customer_address TEXT,
      customer_social TEXT,
      notes TEXT,
      priority BOOLEAN DEFAULT false,
      status TEXT NOT NULL DEFAULT 'В черзі',
      created_at TIMESTAMPTZ DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS nets (
      id TEXT PRIMARY KEY,
      order_id TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
      size TEXT NOT NULL,
      custom_size TEXT,
      color_mix JSONB NOT NULL,
      status TEXT NOT NULL DEFAULT 'В черзі'
    );
  `);

  // Seed default palette if empty
  const { rows } = await pool.query("SELECT COUNT(*) FROM palette");
  if (parseInt(rows[0].count) === 0) {
    await pool.query(`
      INSERT INTO palette (name, hex) VALUES
        ('Зелений',   '#5a7a2a'),
        ('Коричневий','#8b5e2a'),
        ('Чорний',    '#2a2a2a'),
        ('Пісочний',  '#c8a85a'),
        ('Сірий',     '#7a7a7a')
      ON CONFLICT DO NOTHING;
    `);
  }

  console.log("✅ DB initialized");
}

// ── Palette routes ────────────────────────────────────────────────────────────
app.get("/api/palette", async (req, res) => {
  const { rows } = await pool.query("SELECT * FROM palette ORDER BY id");
  res.json(rows);
});

app.post("/api/palette", async (req, res) => {
  const { name, hex } = req.body;
  const { rows } = await pool.query(
    "INSERT INTO palette (name, hex) VALUES ($1, $2) RETURNING *",
    [name, hex]
  );
  res.json(rows[0]);
});

app.put("/api/palette/:id", async (req, res) => {
  const { name, hex } = req.body;
  const { rows } = await pool.query(
    "UPDATE palette SET name=$1, hex=$2 WHERE id=$3 RETURNING *",
    [name, hex, req.params.id]
  );
  res.json(rows[0]);
});

app.delete("/api/palette/:id", async (req, res) => {
  await pool.query("DELETE FROM palette WHERE id=$1", [req.params.id]);
  res.json({ ok: true });
});

// ── Orders routes ─────────────────────────────────────────────────────────────
app.get("/api/orders", async (req, res) => {
  const { rows: orders } = await pool.query(
    "SELECT * FROM orders ORDER BY created_at DESC"
  );
  const { rows: nets } = await pool.query("SELECT * FROM nets");
  const result = orders.map(o => ({
    id: o.id,
    customerName:    o.customer_name,
    customerPhone:   o.customer_phone,
    customerAddress: o.customer_address,
    customerSocial:  o.customer_social,
    notes:    o.notes,
    priority: o.priority,
    status:   o.status,
    createdAt: o.created_at,
    nets: nets
      .filter(n => n.order_id === o.id)
      .map(n => ({
        id:         n.id,
        size:       n.size,
        customSize: n.custom_size,
        colorMix:   n.color_mix,
        status:     n.status,
      })),
  }));
  res.json(result);
});

app.post("/api/orders", async (req, res) => {
  const { id, customerName, customerPhone, customerAddress, customerSocial, notes, priority, status, nets } = req.body;
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    await client.query(
      `INSERT INTO orders (id, customer_name, customer_phone, customer_address, customer_social, notes, priority, status)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`,
      [id, customerName, customerPhone || null, customerAddress || null, customerSocial || null, notes || null, priority, status]
    );
    for (const n of nets) {
      await client.query(
        "INSERT INTO nets (id, order_id, size, custom_size, color_mix, status) VALUES ($1,$2,$3,$4,$5,$6)",
        [n.id, id, n.size, n.customSize || null, JSON.stringify(n.colorMix), n.status]
      );
    }
    await client.query("COMMIT");
    res.json({ ok: true });
  } catch (e) {
    await client.query("ROLLBACK");
    console.error(e);
    res.status(500).json({ error: e.message });
  } finally {
    client.release();
  }
});

app.patch("/api/orders/:id/status", async (req, res) => {
  const { status } = req.body;
  await pool.query("UPDATE orders SET status=$1 WHERE id=$2", [status, req.params.id]);
  res.json({ ok: true });
});

app.delete("/api/orders/:id", async (req, res) => {
  await pool.query("DELETE FROM orders WHERE id=$1", [req.params.id]);
  res.json({ ok: true });
});

// ── Nets routes ───────────────────────────────────────────────────────────────
app.patch("/api/nets/:id/status", async (req, res) => {
  const { status } = req.body;
  await pool.query("UPDATE nets SET status=$1 WHERE id=$2", [status, req.params.id]);
  res.json({ ok: true });
});

// ── Serve frontend in production ──────────────────────────────────────────────
if (process.env.NODE_ENV === "production") {
  app.use(express.static(path.join(__dirname, "../client/build")));
  app.get("*", (_, res) =>
    res.sendFile(path.join(__dirname, "../client/build/index.html"))
  );
}

const PORT = process.env.PORT || 4000;
initDB().then(() => {
  app.listen(PORT, () => console.log(`🚀 Server on port ${PORT}`));
});
