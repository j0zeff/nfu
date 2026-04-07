import { useState, useEffect, useCallback } from "react";

// ── Кольори інтерфейсу ────────────────────────────────────────────────────────
const C = {
  bg: "#f4f5f0", surface: "#ffffff", surfaceAlt: "#f0f1eb",
  border: "#dde0d5", text: "#1e2318", textMid: "#4a5240", textMuted: "#8a9280",
  blue: "#1a5fa8", blueDark: "#134880", blueLight: "#e8f0f8",
  yellow: "#f5c800", yellowDark: "#c9a200", yellowLight: "#fffbe6",
  olive: "#6b7a48", oliveLight: "#eef0e8", red: "#c0392b",
};

const STATUSES = ["В черзі", "В процесі", "Готова до відправки", "Відправлена"];
const STATUS_CFG = {
  "В черзі":             { bg: "#f0f1eb", text: "#6b7a48", border: "#b8bfaa", emoji: "⏳" },
  "В процесі":           { bg: "#fffbe6", text: "#c9a200", border: "#f5c800", emoji: "🔧" },
  "Готова до відправки": { bg: "#eaf4ea", text: "#2e7d32", border: "#81c784", emoji: "✅" },
  "Відправлена":         { bg: "#e8f0f8", text: "#1a5fa8", border: "#7aaad4", emoji: "📦" },
};

const NET_SIZES = ["6×4м", "8×4м", "10×6м", "10×8м", "Інший"];

const genId      = () => "NET-" + Date.now().toString(36).toUpperCase() + Math.random().toString(36).slice(2,5).toUpperCase();
const genOrderId = () => "ORD-" + Date.now().toString(36).toUpperCase();

// ── API ───────────────────────────────────────────────────────────────────────
const api = {
  get:    (url)       => fetch(url).then(r => r.json()),
  post:   (url, data) => fetch(url, { method: "POST",   headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) }).then(r => r.json()),
  patch:  (url, data) => fetch(url, { method: "PATCH",  headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) }).then(r => r.json()),
  delete: (url)       => fetch(url, { method: "DELETE" }).then(r => r.json()),
};

// ── Logo ──────────────────────────────────────────────────────────────────────
function NuLogo({ size = 38 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" fill="none">
      <path d="M10 25 L10 75 L30 75 L30 45 Q30 35 40 35 L50 35 L50 75 L70 75 L70 25 L50 25 Q35 25 30 35 L30 25 Z" fill="#4a90d9"/>
      <path d="M32 42 L32 75 L52 75 Q67 75 72 65 L72 42 L52 42 L52 65 Q52 68 48 68 L44 68 L44 42 Z" fill="#f5c800"/>
    </svg>
  );
}

// ── Компоненти статусу ────────────────────────────────────────────────────────
function StatusBadge({ status, onChange, stopProp }) {
  const sc = STATUS_CFG[status] || STATUS_CFG["В черзі"];
  return (
    <select value={status}
      onClick={stopProp ? e => e.stopPropagation() : undefined}
      onChange={e => { if (stopProp) e.stopPropagation(); onChange(e.target.value); }}
      style={{ background: sc.bg, border: `1px solid ${sc.border}`, color: sc.text, fontWeight: 700, fontSize: 12, padding: "5px 8px", borderRadius: 6, cursor: "pointer", fontFamily: "inherit", minWidth: 0, maxWidth: "100%" }}>
      {STATUSES.map(s => <option key={s} value={s}>{STATUS_CFG[s].emoji} {s}</option>)}
    </select>
  );
}

// ── Колірна смужка ────────────────────────────────────────────────────────────
function ColorBar({ mix, palette }) {
  const hexOf = name => (palette.find(p => p.name === name) || {}).hex || "#aaa";
  return (
    <div style={{ display: "flex", height: 8, borderRadius: 4, overflow: "hidden", width: "100%", marginTop: 4 }}>
      {mix.map((m, i) => <div key={i} title={`${m.color} ${m.pct}%`} style={{ width: `${m.pct}%`, background: hexOf(m.color) }} />)}
    </div>
  );
}

// ── Редактор міксу кольорів ───────────────────────────────────────────────────
function ColorMixEditor({ mix, onChange, palette }) {
  const hexOf = name => (palette.find(p => p.name === name) || {}).hex || "#aaa";
  const update = (i, field, val) => onChange(mix.map((m, idx) => idx === i ? { ...m, [field]: val } : m));
  const add = () => {
    if (mix.length >= palette.length) return;
    const used = mix.map(m => m.color);
    const avail = palette.find(p => !used.includes(p.name));
    if (!avail) return;
    const rem = Math.max(0, 100 - mix.reduce((a, m) => a + Number(m.pct), 0));
    onChange([...mix, { color: avail.name, pct: rem }]);
  };
  const remove = i => mix.length > 1 && onChange(mix.filter((_, idx) => idx !== i));
  const total = mix.reduce((a, m) => a + Number(m.pct), 0);
  return (
    <div>
      {mix.map((m, i) => (
        <div key={i} style={{ display: "flex", gap: 8, alignItems: "center", marginBottom: 8 }}>
          <div style={{ width: 22, height: 22, borderRadius: 4, background: hexOf(m.color), flexShrink: 0, border: "1px solid #ccc" }} />
          <select value={m.color} onChange={e => update(i, "color", e.target.value)}
            style={{ flex: 1, ...inputStyle, padding: "8px 6px", fontSize: 14 }}>
            {palette.map(p => <option key={p.name} value={p.name}>{p.name}</option>)}
          </select>
          <input type="number" min={1} max={100} value={m.pct}
            onChange={e => update(i, "pct", Number(e.target.value))}
            style={{ ...inputStyle, width: 62, textAlign: "center", fontSize: 14 }} />
          <span style={{ color: C.textMuted, fontSize: 13 }}>%</span>
          <button onClick={() => remove(i)} style={iconBtnStyle}>✕</button>
        </div>
      ))}
      <div style={{ display: "flex", alignItems: "center", gap: 10, marginTop: 4 }}>
        <button onClick={add} style={smallBtnStyle} disabled={mix.length >= palette.length}>+ Колір</button>
        <span style={{ fontSize: 12, color: total !== 100 ? C.red : "#2e7d32", fontWeight: 600 }}>
          {total !== 100 ? `⚠ ${total}% (треба 100%)` : `✓ ${total}%`}
        </span>
      </div>
      <ColorBar mix={mix} palette={palette} />
    </div>
  );
}

// ── Вибір розміру ─────────────────────────────────────────────────────────────
function SizeSelector({ value, customValue, onSizeChange, onCustomChange }) {
  return (
    <div style={{ display: "flex", gap: 8, alignItems: "center", flex: 1 }}>
      <select value={value} onChange={e => onSizeChange(e.target.value)}
        style={{ ...inputStyle, flex: 1, fontSize: 15 }}>
        {NET_SIZES.map(s => <option key={s}>{s}</option>)}
      </select>
      {value === "Інший" && (
        <input type="text" placeholder="напр. 12×5м" value={customValue}
          onChange={e => onCustomChange(e.target.value)}
          style={{ ...inputStyle, width: 100, fontSize: 14 }} />
      )}
    </div>
  );
}

// ── Рядок сітки ──────────────────────────────────────────────────────────────
function NetRow({ net, onStatusChange, palette }) {
  const displaySize = net.size === "Інший" ? (net.customSize || "Інший") : net.size;
  const sc = STATUS_CFG[net.status] || STATUS_CFG["В черзі"];
  return (
    <div style={{ padding: "10px 12px", marginBottom: 6, background: C.surfaceAlt, borderRadius: 8, border: `1px solid ${C.border}` }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 8, marginBottom: 6 }}>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: "flex", gap: 6, alignItems: "center", flexWrap: "wrap", marginBottom: 3 }}>
            <span style={{ fontSize: 10, fontWeight: 700, color: C.blue, fontFamily: "monospace", background: C.blueLight, padding: "1px 6px", borderRadius: 3 }}>{net.id}</span>
            <span style={{ fontSize: 12, fontWeight: 700, background: C.oliveLight, color: C.olive, border: "1px solid #b8bfaa", padding: "1px 7px", borderRadius: 4 }}>{displaySize}</span>
          </div>
          <div style={{ fontSize: 11, color: C.textMuted }}>{net.colorMix.map(m => `${m.pct}% ${m.color}`).join(" · ")}</div>
          <ColorBar mix={net.colorMix} palette={palette} />
        </div>
        <StatusBadge status={net.status} onChange={v => onStatusChange(net.id, v)} />
      </div>
    </div>
  );
}

// ── Картка замовлення ─────────────────────────────────────────────────────────
function OrderCard({ order, onNetStatusChange, onOrderStatusChange, onDelete, expanded, onToggle, palette }) {
  const done  = order.nets.filter(n => n.status === "Готова до відправки" || n.status === "Відправлена").length;
  const total = order.nets.length;
  const pct   = total ? Math.round((done / total) * 100) : 0;
  const statusCounts = STATUSES.reduce((acc, s) => ({ ...acc, [s]: order.nets.filter(n => n.status === s).length }), {});
  const sc = STATUS_CFG[order.status] || STATUS_CFG["В черзі"];

  return (
    <div style={{ background: C.surface, border: `1px solid ${C.border}`, borderRadius: 12, marginBottom: 12, overflow: "hidden", boxShadow: "0 1px 4px rgba(0,0,0,0.06)" }}>
      {/* Заголовок */}
      <div style={{ padding: "12px 14px", background: C.surfaceAlt, borderBottom: `1px solid ${C.border}` }} onClick={onToggle}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 8 }}>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap", marginBottom: 4 }}>
              <span style={{ fontSize: 10, fontWeight: 700, color: C.blue, background: C.blueLight, padding: "2px 7px", borderRadius: 4, letterSpacing: "0.04em", border: "1px solid #b8d0ec" }}>{order.id}</span>
              {order.priority && <span style={{ background: C.yellowLight, border: `1px solid ${C.yellow}`, color: C.yellowDark, fontSize: 10, fontWeight: 700, padding: "2px 6px", borderRadius: 4 }}>ПРІОРИТЕТ</span>}
            </div>
            <div style={{ fontWeight: 700, fontSize: 16, color: C.text, marginBottom: 2 }}>{order.customerName}</div>
            {order.customerPhone && <div style={{ fontSize: 13, color: C.blue }}>📞 {order.customerPhone}</div>}
          </div>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 6, flexShrink: 0 }}>
            <span style={{ fontSize: 18 }}>{expanded ? "▲" : "▼"}</span>
            <div style={{ fontSize: 11, color: "#2e7d32", fontWeight: 700 }}>{pct}% готово</div>
          </div>
        </div>
        {/* Прогрес бар */}
        <div style={{ marginTop: 8, height: 6, background: C.border, borderRadius: 3, overflow: "hidden" }}>
          <div style={{ width: `${pct}%`, height: "100%", background: pct === 100 ? "#2e7d32" : C.blue, transition: "width 0.3s" }} />
        </div>
      </div>

      {/* Тіло */}
      {expanded && (
        <div style={{ padding: "12px 14px" }}>
          {/* Дані замовника */}
          <div style={{ background: C.blueLight, border: "1px solid #b8d0ec", borderRadius: 8, padding: "10px 12px", marginBottom: 10 }}>
            <div style={{ fontSize: 12, color: C.textMuted, fontWeight: 700, marginBottom: 6, letterSpacing: "0.1em" }}>ЗАМОВНИК</div>
            <div style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: 14 }}>
              {order.customerAddress && <span style={{ color: C.textMid }}>📍 {order.customerAddress}</span>}
              {order.customerSocial  && (
                <a href={order.customerSocial.startsWith("http") ? order.customerSocial : `https://${order.customerSocial}`}
                  target="_blank" rel="noopener noreferrer"
                  style={{ color: C.blue, textDecoration: "none" }}>
                  🔗 {order.customerSocial.replace(/^https?:\/\//, "")}
                </a>
              )}
            </div>
          </div>

          {order.notes && (
            <div style={{ color: C.textMid, fontSize: 13, marginBottom: 10, fontStyle: "italic", background: C.yellowLight, border: "1px solid #ead96a", borderRadius: 6, padding: "8px 10px" }}>
              📝 {order.notes}
            </div>
          )}

          {/* Статуси сіток */}
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 10 }}>
            {STATUSES.map(s => statusCounts[s] > 0 && (
              <span key={s} style={{ fontSize: 11, padding: "3px 9px", borderRadius: 10, background: STATUS_CFG[s].bg, color: STATUS_CFG[s].text, border: `1px solid ${STATUS_CFG[s].border}` }}>
                {STATUS_CFG[s].emoji} {s}: {statusCounts[s]}
              </span>
            ))}
          </div>

          {/* Статус замовлення */}
          <div style={{ marginBottom: 12, display: "flex", alignItems: "center", gap: 10 }}>
            <span style={{ fontSize: 12, color: C.textMuted, fontWeight: 700 }}>СТАТУС ЗАМОВЛЕННЯ:</span>
            <StatusBadge status={order.status} onChange={v => onOrderStatusChange(order.id, v)} />
          </div>

          {/* Сітки */}
          <div style={{ fontSize: 12, color: C.textMuted, fontWeight: 700, marginBottom: 8, letterSpacing: "0.1em" }}>
            СІТКИ ({total} шт.)
          </div>
          {order.nets.map(net => (
            <NetRow key={net.id} net={net} palette={palette}
              onStatusChange={(id, st) => onNetStatusChange(order.id, id, st)} />
          ))}

          {/* Видалити */}
          <button onClick={() => onDelete(order.id)}
            style={{ marginTop: 8, background: "transparent", border: `1px solid #ffb3b3`, color: C.red, padding: "8px 16px", borderRadius: 6, cursor: "pointer", fontSize: 13, fontFamily: "inherit", width: "100%" }}>
            🗑 Видалити замовлення
          </button>
        </div>
      )}
    </div>
  );
}

// ── Модальне вікно нового замовлення ─────────────────────────────────────────
function NewOrderModal({ onClose, onAdd, palette }) {
  const defaultMix = () => palette.length >= 2
    ? [{ color: palette[0].name, pct: 50 }, { color: palette[1].name, pct: 50 }]
    : [{ color: palette[0]?.name || "Зелений", pct: 100 }];

  const [customerName,    setCustomerName]    = useState("");
  const [customerPhone,   setCustomerPhone]   = useState("");
  const [customerAddress, setCustomerAddress] = useState("");
  const [customerSocial,  setCustomerSocial]  = useState("");
  const [notes,    setNotes]    = useState("");
  const [priority, setPriority] = useState(false);
  const [netSpecs, setNetSpecs] = useState([{ size: "6×4м", customSize: "", qty: 1, colorMix: defaultMix() }]);

  const updateSpec = (i, field, val) => setNetSpecs(netSpecs.map((s, idx) => idx === i ? { ...s, [field]: val } : s));
  const addSpec    = () => setNetSpecs([...netSpecs, { size: "6×4м", customSize: "", qty: 1, colorMix: defaultMix() }]);
  const removeSpec = i  => netSpecs.length > 1 && setNetSpecs(netSpecs.filter((_, idx) => idx !== i));

  const isValid = () => customerName.trim() && netSpecs.every(s =>
    s.qty >= 1 &&
    s.colorMix.reduce((a, m) => a + Number(m.pct), 0) === 100 &&
    (s.size !== "Інший" || s.customSize.trim())
  );

  const handleSubmit = () => {
    if (!isValid()) return;
    const nets = netSpecs.flatMap(spec =>
      Array.from({ length: spec.qty }, () => ({
        id: genId(), size: spec.size, customSize: spec.customSize,
        colorMix: spec.colorMix.map(m => ({ ...m, pct: Number(m.pct) })),
        status: "В черзі",
      }))
    );
    onAdd({ id: genOrderId(), customerName, customerPhone, customerAddress, customerSocial, notes, priority, status: "В черзі", createdAt: new Date().toISOString(), nets });
    onClose();
  };

  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(20,30,20,0.6)", zIndex: 100, overflowY: "auto", WebkitOverflowScrolling: "touch" }}>
      <div style={{ background: C.surface, minHeight: "100%", padding: "0 0 40px" }}>
        {/* Хедер модального */}
        <div style={{ position: "sticky", top: 0, background: C.blue, padding: "14px 16px", display: "flex", justifyContent: "space-between", alignItems: "center", zIndex: 10 }}>
          <span style={{ fontSize: 17, fontWeight: 700, color: "#fff" }}>Нове замовлення</span>
          <button onClick={onClose} style={{ background: "rgba(255,255,255,0.2)", border: "none", color: "#fff", width: 34, height: 34, borderRadius: 8, cursor: "pointer", fontSize: 16, display: "flex", alignItems: "center", justifyContent: "center" }}>✕</button>
        </div>

        <div style={{ padding: "16px 16px 0" }}>
          <SectionTitle>Дані замовника</SectionTitle>
          <FieldGroup>
            <Field label="Ім'я та прізвище *">
              <input value={customerName} onChange={e => setCustomerName(e.target.value)} placeholder="Іваненко Олексій" style={inputStyle} />
            </Field>
            <Field label="Телефон">
              <input type="tel" value={customerPhone} onChange={e => setCustomerPhone(e.target.value)} placeholder="+380 ..." style={inputStyle} />
            </Field>
            <Field label="Соцмережа / профіль">
              <input value={customerSocial} onChange={e => setCustomerSocial(e.target.value)} placeholder="t.me/username або fb.com/..." style={inputStyle} />
            </Field>
            <Field label="Адреса доставки">
              <input value={customerAddress} onChange={e => setCustomerAddress(e.target.value)} placeholder="м. Київ, вул. ..." style={inputStyle} />
            </Field>
            <Field label="Примітки">
              <textarea value={notes} onChange={e => setNotes(e.target.value)} placeholder="Особливі вимоги..." style={{ ...inputStyle, height: 70, resize: "vertical" }} />
            </Field>
            <label style={{ display: "flex", alignItems: "center", gap: 10, padding: "10px 0", cursor: "pointer", fontSize: 15, color: C.textMid }}>
              <input type="checkbox" checked={priority} onChange={e => setPriority(e.target.checked)} style={{ accentColor: C.yellowDark, width: 20, height: 20 }} />
              Пріоритетне замовлення
            </label>
          </FieldGroup>

          <div style={{ height: 1, background: C.border, margin: "8px 0 16px" }} />
          <SectionTitle>Специфікація сіток</SectionTitle>

          {netSpecs.map((spec, i) => (
            <div key={i} style={{ border: `1px solid ${C.border}`, borderRadius: 10, padding: "14px 12px", marginBottom: 12, background: C.surfaceAlt }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
                <span style={{ fontWeight: 700, color: C.blue, fontSize: 14 }}>Специфікація #{i+1}</span>
                {netSpecs.length > 1 && <button onClick={() => removeSpec(i)} style={{ ...iconBtnStyle, color: C.red }}>✕ Видалити</button>}
              </div>
              <Field label="Розмір">
                <SizeSelector value={spec.size} customValue={spec.customSize}
                  onSizeChange={v => updateSpec(i, "size", v)}
                  onCustomChange={v => updateSpec(i, "customSize", v)} />
              </Field>
              <Field label="Кількість (шт.)">
                <input type="number" min={1} max={999} value={spec.qty}
                  onChange={e => updateSpec(i, "qty", Number(e.target.value))}
                  style={{ ...inputStyle, width: 100, fontSize: 15 }} />
              </Field>
              <Field label="Колірний мікс">
                <ColorMixEditor mix={spec.colorMix} palette={palette}
                  onChange={val => updateSpec(i, "colorMix", val)} />
              </Field>
            </div>
          ))}

          <button onClick={addSpec} style={{ ...smallBtnStyle, width: "100%", padding: "12px", marginBottom: 16, fontSize: 14 }}>
            + Додати ще розмір
          </button>

          <div style={{ background: C.surfaceAlt, padding: "10px 14px", borderRadius: 8, marginBottom: 16, fontSize: 13, color: C.textMid }}>
            Всього сіток: <strong style={{ color: C.text, fontSize: 16 }}>{netSpecs.reduce((a, s) => a + s.qty, 0)} шт.</strong>
          </div>

          <div style={{ display: "flex", gap: 10 }}>
            <button onClick={onClose} style={{ flex: 1, background: "transparent", border: `1px solid ${C.border}`, color: C.textMid, padding: "13px", borderRadius: 10, cursor: "pointer", fontSize: 15, fontFamily: "inherit" }}>
              Скасувати
            </button>
            <button onClick={handleSubmit} disabled={!isValid()} style={{ flex: 2, background: isValid() ? C.blue : "#aaa", border: "none", color: "#fff", padding: "13px", borderRadius: 10, cursor: isValid() ? "pointer" : "not-allowed", fontSize: 15, fontFamily: "inherit", fontWeight: 700 }}>
              Створити замовлення
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Панель палітри ────────────────────────────────────────────────────────────
function PalettePanel({ palette, onAdd, onEdit, onDelete }) {
  const [newName, setNewName] = useState("");
  const [newHex,  setNewHex]  = useState("#888888");
  const [editId,  setEditId]  = useState(null);
  const [editName, setEditName] = useState("");
  const [editHex,  setEditHex]  = useState("");

  const handleAdd = () => {
    const n = newName.trim();
    if (!n || palette.find(p => p.name.toLowerCase() === n.toLowerCase())) return;
    onAdd({ name: n, hex: newHex });
    setNewName(""); setNewHex("#888888");
  };

  const startEdit = p => { setEditId(p.id); setEditName(p.name); setEditHex(p.hex); };
  const saveEdit  = () => { onEdit(editId, editName.trim(), editHex); setEditId(null); };

  const duplicate = palette.find(p => p.name.toLowerCase() === newName.trim().toLowerCase()) && newName.trim();

  return (
    <div style={{ padding: "16px" }}>
      <div style={{ fontSize: 18, fontWeight: 800, color: C.text, marginBottom: 4 }}>Палітра кольорів</div>
      <div style={{ fontSize: 13, color: C.textMid, marginBottom: 16 }}>Кольори для колірного міксу сіток</div>

      {palette.map(p => (
        <div key={p.id} style={{ background: C.surface, border: `1px solid ${C.border}`, borderRadius: 10, padding: "12px 14px", marginBottom: 8, display: "flex", alignItems: "center", gap: 12 }}>
          {editId === p.id ? (
            <>
              <input type="color" value={editHex} onChange={e => setEditHex(e.target.value)}
                style={{ width: 44, height: 44, border: "none", borderRadius: 6, cursor: "pointer", padding: 2 }} />
              <input value={editName} onChange={e => setEditName(e.target.value)}
                style={{ ...inputStyle, flex: 1, fontSize: 15 }} />
              <button onClick={saveEdit} style={{ ...iconBtnStyle, color: "#2e7d32", fontSize: 20 }}>✓</button>
              <button onClick={() => setEditId(null)} style={iconBtnStyle}>✕</button>
            </>
          ) : (
            <>
              <div style={{ width: 44, height: 44, borderRadius: 8, background: p.hex, border: "1px solid rgba(0,0,0,0.1)", flexShrink: 0 }} />
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 700, fontSize: 15, color: C.text }}>{p.name}</div>
                <div style={{ fontSize: 12, color: C.textMuted, fontFamily: "monospace" }}>{p.hex}</div>
              </div>
              <button onClick={() => startEdit(p)} style={{ ...iconBtnStyle, fontSize: 18, padding: "6px" }}>✏️</button>
              <button onClick={() => palette.length > 1 && onDelete(p.id)} style={{ ...iconBtnStyle, fontSize: 18, padding: "6px", opacity: palette.length > 1 ? 1 : 0.3 }}>🗑️</button>
            </>
          )}
        </div>
      ))}

      {/* Додати новий */}
      <div style={{ background: C.surface, border: `1px solid ${C.border}`, borderRadius: 10, padding: "14px", marginTop: 8 }}>
        <div style={{ fontSize: 12, color: C.textMuted, fontWeight: 700, letterSpacing: "0.12em", marginBottom: 12 }}>ДОДАТИ НОВИЙ КОЛІР</div>
        <div style={{ display: "flex", gap: 10, alignItems: "flex-end", marginBottom: 10 }}>
          <div>
            <div style={{ fontSize: 12, color: C.textMuted, marginBottom: 4 }}>Колір</div>
            <input type="color" value={newHex} onChange={e => setNewHex(e.target.value)}
              style={{ width: 54, height: 46, border: `1px solid ${C.border}`, borderRadius: 8, cursor: "pointer", padding: 3 }} />
          </div>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 12, color: C.textMuted, marginBottom: 4 }}>Назва</div>
            <input value={newName} onChange={e => setNewName(e.target.value)}
              placeholder="напр. Оливковий"
              onKeyDown={e => e.key === "Enter" && handleAdd()}
              style={{ ...inputStyle, fontSize: 15 }} />
          </div>
        </div>
        {duplicate && <div style={{ color: C.red, fontSize: 12, marginBottom: 8 }}>⚠ Такий колір вже є</div>}
        {newName.trim() && !duplicate && (
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 10 }}>
            <div style={{ width: 18, height: 18, borderRadius: 3, background: newHex, border: "1px solid #ccc" }} />
            <span style={{ fontSize: 13, color: C.text }}>{newName.trim()}</span>
            <span style={{ fontSize: 12, color: C.textMuted, fontFamily: "monospace" }}>{newHex}</span>
          </div>
        )}
        <button onClick={handleAdd} disabled={!newName.trim() || !!duplicate}
          style={{ width: "100%", background: (!newName.trim() || duplicate) ? "#aaa" : C.blue, border: "none", color: "#fff", padding: "13px", borderRadius: 8, cursor: "pointer", fontSize: 15, fontFamily: "inherit", fontWeight: 700 }}>
          Додати колір
        </button>
      </div>
    </div>
  );
}

// ── Допоміжні компоненти форми ────────────────────────────────────────────────
function SectionTitle({ children }) {
  return <div style={{ fontSize: 12, color: C.textMuted, fontWeight: 700, letterSpacing: "0.14em", marginBottom: 10 }}>{children.toUpperCase()}</div>;
}
function FieldGroup({ children }) {
  return <div style={{ display: "flex", flexDirection: "column", gap: 10, marginBottom: 8 }}>{children}</div>;
}
function Field({ label, children }) {
  return (
    <div>
      <label style={{ display: "block", fontSize: 12, color: C.textMuted, fontWeight: 600, marginBottom: 5 }}>{label}</label>
      {children}
    </div>
  );
}

// ── Загальні стилі ────────────────────────────────────────────────────────────
const inputStyle = {
  width: "100%", boxSizing: "border-box", background: C.bg, border: `1px solid ${C.border}`,
  borderRadius: 8, color: C.text, padding: "10px 12px", fontSize: 16,
  fontFamily: "inherit", outline: "none", WebkitAppearance: "none",
};
const iconBtnStyle = {
  background: "transparent", border: "none", color: C.textMuted,
  cursor: "pointer", fontSize: 14, padding: "4px 6px", borderRadius: 4, lineHeight: 1,
};
const smallBtnStyle = {
  background: "transparent", border: `1px solid ${C.border}`, color: C.olive,
  cursor: "pointer", padding: "10px 16px", fontSize: 13, fontFamily: "inherit", borderRadius: 8,
};

// ── Головний компонент ────────────────────────────────────────────────────────
export default function App() {
  const [orders,  setOrders]  = useState([]);
  const [palette, setPalette] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [expanded, setExpanded]   = useState({});
  const [filter,   setFilter]     = useState("Всі");
  const [search,   setSearch]     = useState(false); // показати поле пошуку
  const [searchQ,  setSearchQ]    = useState("");
  const [tab,      setTab]        = useState("orders");

  // Завантаження даних
  const loadData = useCallback(async () => {
    try {
      const [ordersData, paletteData] = await Promise.all([
        api.get("/api/orders"),
        api.get("/api/palette"),
      ]);
      setOrders(ordersData);
      setPalette(paletteData);
    } catch (e) {
      console.error("Помилка завантаження:", e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadData(); }, [loadData]);

  // Дії
  const addOrder = async (order) => {
    await api.post("/api/orders", order);
    setOrders(prev => [order, ...prev]);
    setExpanded(e => ({ ...e, [order.id]: true }));
  };

  const updateNetStatus = async (orderId, netId, status) => {
    await api.patch(`/api/nets/${netId}/status`, { status });
    setOrders(prev => prev.map(o => o.id !== orderId ? o : {
      ...o, nets: o.nets.map(n => n.id === netId ? { ...n, status } : n)
    }));
  };

  const updateOrderStatus = async (orderId, status) => {
    await api.patch(`/api/orders/${orderId}/status`, { status });
    setOrders(prev => prev.map(o => o.id !== orderId ? o : { ...o, status }));
  };

  const deleteOrder = async (orderId) => {
    if (!window.confirm("Видалити це замовлення?")) return;
    await api.delete(`/api/orders/${orderId}`);
    setOrders(prev => prev.filter(o => o.id !== orderId));
  };

  const addColor = async (color) => {
    const result = await api.post("/api/palette", color);
    setPalette(prev => [...prev, result]);
  };

  const editColor = async (id, name, hex) => {
    const result = await api.patch(`/api/palette/${id}`, { name, hex });
    setPalette(prev => prev.map(p => p.id === id ? result : p));
  };

  const deleteColor = async (id) => {
    await api.delete(`/api/palette/${id}`);
    setPalette(prev => prev.filter(p => p.id !== id));
  };

  const toggleExpanded = id => setExpanded(e => ({ ...e, [id]: !e[id] }));

  const filterOptions = ["Всі", ...STATUSES];
  const filtered = orders.filter(o => {
    const matchStatus = filter === "Всі" || o.status === filter;
    const matchSearch = !searchQ || o.id.toLowerCase().includes(searchQ.toLowerCase()) ||
      (o.customerName || "").toLowerCase().includes(searchQ.toLowerCase()) ||
      (o.customerPhone || "").includes(searchQ);
    return matchStatus && matchSearch;
  });

  const totalNets  = orders.reduce((a, o) => a + o.nets.length, 0);
  const inProgress = orders.reduce((a, o) => a + o.nets.filter(n => n.status === "В процесі").length, 0);
  const doneCount  = orders.reduce((a, o) => a + o.nets.filter(n => n.status === "Готова до відправки" || n.status === "Відправлена").length, 0);

  if (loading) return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", height: "100vh", gap: 16, color: C.textMuted }}>
      <NuLogo size={56} />
      <div style={{ fontSize: 16 }}>Завантаження...</div>
    </div>
  );

  return (
    <div style={{ minHeight: "100vh", background: C.bg, maxWidth: 600, margin: "0 auto" }}>

      {/* ── Хедер ── */}
      <header style={{ background: C.blue, padding: "12px 16px", position: "sticky", top: 0, zIndex: 50, boxShadow: "0 2px 8px rgba(0,0,0,0.15)" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <NuLogo size={36} />
            <div>
              <div style={{ fontSize: 17, fontWeight: 900, color: "#fff", letterSpacing: "0.05em", lineHeight: 1.1 }}>Nets for UA</div>
              <div style={{ fontSize: 10, color: "rgba(255,255,255,0.6)" }}>Облік маскувальних сіток</div>
            </div>
          </div>
          <button onClick={() => setSearch(s => !s)}
            style={{ background: "rgba(255,255,255,0.15)", border: "none", color: "#fff", width: 38, height: 38, borderRadius: 8, cursor: "pointer", fontSize: 18, display: "flex", alignItems: "center", justifyContent: "center" }}>
            🔍
          </button>
        </div>

        {/* Статистика */}
        <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
          {[
            { label: "Замовлень", val: orders.length },
            { label: "Сіток",     val: totalNets },
            { label: "В роботі",  val: inProgress, color: C.yellow },
            { label: "Готово",    val: doneCount,  color: "#6ee06e" },
          ].map((st, i) => (
            <div key={i} style={{ flex: 1, background: "rgba(255,255,255,0.12)", borderRadius: 8, padding: "6px 4px", textAlign: "center" }}>
              <div style={{ fontSize: 18, fontWeight: 800, color: st.color || "#fff", lineHeight: 1 }}>{st.val}</div>
              <div style={{ fontSize: 9, color: "rgba(255,255,255,0.55)", marginTop: 2 }}>{st.label}</div>
            </div>
          ))}
        </div>

        {/* Поле пошуку */}
        {search && (
          <input autoFocus placeholder="Пошук за ID, ім'ям або телефоном..."
            value={searchQ} onChange={e => setSearchQ(e.target.value)}
            style={{ ...inputStyle, marginTop: 10, background: "rgba(255,255,255,0.95)", fontSize: 15 }} />
        )}
      </header>

      {/* ── Навігація ── */}
      <nav style={{ background: C.surface, borderBottom: `2px solid ${C.border}`, display: "flex" }}>
        {[["orders", "📋 Замовлення"], ["palette", "🎨 Палітра"]].map(([key, label]) => (
          <button key={key} onClick={() => setTab(key)} style={{
            flex: 1, padding: "13px 8px", fontSize: 14, fontWeight: 600, border: "none",
            borderBottom: tab === key ? `3px solid ${C.blue}` : "3px solid transparent",
            background: "transparent", cursor: "pointer", color: tab === key ? C.blue : C.textMuted,
            fontFamily: "inherit", transition: "all 0.15s",
          }}>{label}</button>
        ))}
      </nav>

      {/* ── Замовлення ── */}
      {tab === "orders" && (
        <>
          {/* Фільтри */}
          <div style={{ padding: "10px 12px", background: C.surface, borderBottom: `1px solid ${C.border}`, overflowX: "auto" }}>
            <div style={{ display: "flex", gap: 6, flexWrap: "nowrap", minWidth: "max-content" }}>
              {filterOptions.map(s => {
                const sc = STATUS_CFG[s];
                const active = filter === s;
                return (
                  <button key={s} onClick={() => setFilter(s)} style={{
                    padding: "6px 12px", fontSize: 12, border: "1px solid", borderRadius: 16,
                    cursor: "pointer", fontFamily: "inherit", whiteSpace: "nowrap",
                    background: active ? (sc ? sc.bg : C.oliveLight) : "transparent",
                    borderColor: active ? (sc ? sc.border : C.olive) : C.border,
                    color: active ? (sc ? sc.text : C.olive) : C.textMuted,
                    fontWeight: active ? 700 : 400,
                  }}>{sc ? `${sc.emoji} ${s}` : s}</button>
                );
              })}
            </div>
          </div>

          {/* Список */}
          <div style={{ padding: "12px 12px 100px" }}>
            {filtered.length === 0 && (
              <div style={{ textAlign: "center", color: C.textMuted, padding: "56px 20px", border: `2px dashed ${C.border}`, borderRadius: 12, fontSize: 14, lineHeight: 1.6 }}>
                {orders.length === 0 ? "Замовлень ще немає.\nНатисніть кнопку нижче щоб почати." : "Немає замовлень за обраним фільтром."}
              </div>
            )}
            {filtered.map(order => (
              <OrderCard key={order.id} order={order} palette={palette}
                expanded={!!expanded[order.id]} onToggle={() => toggleExpanded(order.id)}
                onNetStatusChange={updateNetStatus} onOrderStatusChange={updateOrderStatus}
                onDelete={deleteOrder} />
            ))}
          </div>

          {/* FAB кнопка */}
          <button onClick={() => setShowModal(true)} style={{
            position: "fixed", bottom: 24, right: 20, width: 58, height: 58,
            background: C.yellow, border: "none", borderRadius: "50%",
            boxShadow: "0 4px 16px rgba(0,0,0,0.25)", cursor: "pointer",
            fontSize: 28, display: "flex", alignItems: "center", justifyContent: "center",
            zIndex: 40,
          }}>+</button>
        </>
      )}

      {/* ── Палітра ── */}
      {tab === "palette" && (
        <PalettePanel palette={palette} onAdd={addColor} onEdit={editColor} onDelete={deleteColor} />
      )}

      {showModal && <NewOrderModal onClose={() => setShowModal(false)} onAdd={addOrder} palette={palette} />}
    </div>
  );
}
