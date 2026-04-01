import { useState, useMemo } from "react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell, LineChart, Line, ReferenceLine } from "recharts";

const HOURS_PER_DAY = 8;
const TOTAL_DAYS = 260;
const TOTAL_HOURS = TOTAL_DAYS * HOURS_PER_DAY; // 2080

export default function ThreeLayerChart() {
  const [salary, setSalary] = useState(100000);
  const [guaranteedDays, setGuaranteedDays] = useState(15);
  const [extraDays, setExtraDays] = useState(10);
  const [shortHoursPerDay, setShortHoursPerDay] = useState(0);

  const guaranteedHours = guaranteedDays * HOURS_PER_DAY;
  const adjustedBaseHours = TOTAL_HOURS - guaranteedHours; // what everyone works

  const extraDayHours = extraDays * HOURS_PER_DAY;
  const shortHoursSaved = shortHoursPerDay * (TOTAL_DAYS - guaranteedDays - extraDays);
  const totalExtraHours = extraDayHours + shortHoursSaved;

  const yourHours = adjustedBaseHours - totalExtraHours;

  // Multipliers
  const autoMultiplier  = yourHours > 0 ? TOTAL_HOURS / adjustedBaseHours : null;
  const extraMultiplier = yourHours > 0 ? adjustedBaseHours / yourHours : null;
  const totalMultiplier = yourHours > 0 ? TOTAL_HOURS / yourHours : null;

  const offerValue    = salary;
  const autoValue     = autoMultiplier  ? salary * autoMultiplier  : null;
  const totalValue    = totalMultiplier ? salary * totalMultiplier : null;

  const autoBump  = autoMultiplier  ? ((autoMultiplier - 1) * 100)  : null;
  const extraBump = extraMultiplier ? ((extraMultiplier - 1) * 100) : null;
  const totalBump = totalMultiplier ? ((totalMultiplier - 1) * 100) : null;

  const fmt = (n) => n >= 1000 ? `$${(n/1000).toFixed(1)}k` : `$${Math.round(n)}`;
  const fmtFull = (n) => `$${Math.round(n).toLocaleString()}`;

  // Bar chart data
  const barData = [
    { name: "Offer",         value: offerValue,  color: "#45475a", label: fmtFull(offerValue) },
    { name: "Auto bump",     value: autoValue,   color: "#89dceb", label: autoValue  ? fmtFull(autoValue)  : "—" },
    { name: "Your total",    value: totalValue,  color: "#cba6f7", label: totalValue ? fmtFull(totalValue) : "—" },
  ].filter(d => d.value !== null);

  // Line chart: effective value as extra days increase (holding short hours fixed)
  const lineData = useMemo(() => {
    return Array.from({ length: Math.floor(adjustedBaseHours / HOURS_PER_DAY) }, (_, i) => {
      const ed = i;
      const edH = ed * HOURS_PER_DAY;
      const sh = shortHoursPerDay * (TOTAL_DAYS - guaranteedDays - ed);
      const totalEH = edH + Math.max(0, sh);
      const worked = adjustedBaseHours - totalEH;
      if (worked <= 0) return null;
      const mult = TOTAL_HOURS / worked;
      return {
        extraDays: ed,
        effectiveValue: Math.round(salary * mult),
        autoValue: Math.round(salary * autoMultiplier),
      };
    }).filter(Boolean);
  }, [salary, guaranteedDays, shortHoursPerDay, adjustedBaseHours, autoMultiplier]);

  const CustomBarTooltip = ({ active, payload }) => {
    if (!active || !payload?.length) return null;
    const d = payload[0].payload;
    return (
      <div style={{ background: "#1e1e2e", border: "1px solid #444", borderRadius: "8px", padding: "10px 14px", fontSize: "13px", color: "#cdd6f4" }}>
        <div style={{ fontWeight: 600, marginBottom: 4 }}>{d.name}</div>
        <div style={{ color: "#a6e3a1" }}>{d.label}</div>
      </div>
    );
  };

  const CustomLineTooltip = ({ active, payload, label }) => {
    if (!active || !payload?.length) return null;
    return (
      <div style={{ background: "#1e1e2e", border: "1px solid #444", borderRadius: "8px", padding: "10px 14px", fontSize: "13px", color: "#cdd6f4" }}>
        <div style={{ fontWeight: 600, marginBottom: 4 }}>{label} extra days off</div>
        <div style={{ color: "#cba6f7" }}>Effective: <strong>{fmtFull(payload[0]?.value)}</strong></div>
        <div style={{ color: "#89dceb" }}>Auto floor: <strong>{fmtFull(payload[1]?.value)}</strong></div>
      </div>
    );
  };

  return (
    <div style={{
      background: "linear-gradient(135deg, #1e1e2e 0%, #181825 100%)",
      minHeight: "100vh",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      fontFamily: "'Inter', sans-serif",
      padding: "24px"
    }}>
      <div style={{ width: "100%", maxWidth: 860, background: "#24273a", borderRadius: "16px", padding: "32px 24px 28px", boxShadow: "0 8px 32px rgba(0,0,0,0.4)" }}>

        <div style={{ marginBottom: 24 }}>
          <h2 style={{ color: "#cdd6f4", margin: 0, fontSize: "20px", fontWeight: 700 }}>
            Three-Layer Pay Bump
          </h2>
          <p style={{ color: "#6c7086", margin: "6px 0 0", fontSize: "13px" }}>
            Offer → automatic PTO bump → your extra time off. All relative to the stated salary.
          </p>
        </div>

        {/* Controls */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px", marginBottom: "28px" }}>
          {[
            { label: "Base salary offer", value: salary, min: 40000, max: 500000, step: 5000, set: setSalary, fmt: v => `$${(v/1000).toFixed(0)}k` },
            { label: "Guaranteed days off (job's PTO)", value: guaranteedDays, min: 0, max: 50, step: 1, set: setGuaranteedDays, fmt: v => `${v}d` },
            { label: "Your extra days off", value: extraDays, min: 0, max: 40, step: 1, set: setExtraDays, fmt: v => `${v}d` },
            { label: "Hours saved per day (short days)", value: shortHoursPerDay, min: 0, max: 6, step: 0.5, set: setShortHoursPerDay, fmt: v => v === 0 ? "none" : `−${v}h/day` },
          ].map(({ label, value, min, max, step, set, fmt }) => (
            <div key={label}>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
                <span style={{ color: "#6c7086", fontSize: "12px" }}>{label}</span>
                <span style={{ color: "#cdd6f4", fontWeight: 700, fontSize: "13px" }}>{fmt(value)}</span>
              </div>
              <input type="range" min={min} max={max} step={step} value={value}
                onChange={e => set(Number(e.target.value))}
                style={{ width: "100%", accentColor: "#89dceb" }} />
            </div>
          ))}
        </div>

        {/* Summary cards */}
        <div style={{ display: "flex", gap: "12px", marginBottom: "28px", flexWrap: "wrap" }}>
          {[
            { label: "Offer",         val: fmtFull(offerValue),  bump: null,       color: "#45475a", sub: "stated salary" },
            { label: "Auto bump",     val: autoValue ? fmtFull(autoValue) : "—",   bump: autoBump,  color: "#89dceb", sub: `${guaranteedDays}d guaranteed` },
            { label: "Your total",    val: totalValue ? fmtFull(totalValue) : "—", bump: totalBump, color: "#cba6f7", sub: `${extraDays}d extra${shortHoursPerDay > 0 ? ` + ${shortHoursPerDay}h/day` : ""}` },
          ].map(({ label, val, bump, color, sub }) => (
            <div key={label} style={{ background: "#313244", borderRadius: "10px", padding: "14px 18px", flex: "1", minWidth: "150px", borderLeft: `3px solid ${color}` }}>
              <div style={{ color, fontSize: "11px", textTransform: "uppercase", letterSpacing: "0.05em", fontWeight: 600 }}>{label}</div>
              <div style={{ color: "#cdd6f4", fontSize: "22px", fontWeight: 700, marginTop: 6 }}>{val}</div>
              <div style={{ color: bump !== null ? "#a6e3a1" : "#6c7086", fontSize: "12px", marginTop: 2 }}>
                {bump !== null ? `+${bump.toFixed(1)}% bump` : sub}
              </div>
              {bump !== null && <div style={{ color: "#6c7086", fontSize: "11px" }}>{sub}</div>}
            </div>
          ))}
        </div>

        {/* Bar chart */}
        <div style={{ marginBottom: "8px" }}>
          <div style={{ color: "#6c7086", fontSize: "12px", marginBottom: "8px", textTransform: "uppercase", letterSpacing: "0.05em" }}>Effective value comparison</div>
          <ResponsiveContainer width="100%" height={180}>
            <BarChart data={barData} layout="vertical" margin={{ top: 0, right: 80, left: 16, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#313244" horizontal={false} />
              <XAxis type="number" stroke="#6c7086" tick={{ fill: "#6c7086", fontSize: 11 }} tickFormatter={fmt} />
              <YAxis type="category" dataKey="name" stroke="#6c7086" tick={{ fill: "#6c7086", fontSize: 12 }} width={80} />
              <Tooltip content={<CustomBarTooltip />} />
              <Bar dataKey="value" radius={[0, 4, 4, 0]} label={{ position: "right", formatter: v => fmtFull(v), fill: "#cdd6f4", fontSize: 12 }}>
                {barData.map((d, i) => <Cell key={i} fill={d.color} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Line chart */}
        <div style={{ marginTop: "24px" }}>
          <div style={{ color: "#6c7086", fontSize: "12px", marginBottom: "8px", textTransform: "uppercase", letterSpacing: "0.05em" }}>Effective value as extra days increase</div>
          <ResponsiveContainer width="100%" height={200}>
            <LineChart data={lineData} margin={{ top: 8, right: 32, left: 8, bottom: 16 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#313244" />
              <XAxis dataKey="extraDays" stroke="#6c7086" tick={{ fill: "#6c7086", fontSize: 11 }}
                label={{ value: "Extra days off", position: "insideBottom", offset: -8, fill: "#6c7086", fontSize: 12 }} />
              <YAxis stroke="#6c7086" tick={{ fill: "#6c7086", fontSize: 11 }} tickFormatter={fmt} />
              <Tooltip content={<CustomLineTooltip />} />
              <ReferenceLine x={extraDays} stroke="#cba6f7" strokeDasharray="4 3" />
              <Line type="monotone" dataKey="effectiveValue" stroke="#cba6f7" strokeWidth={2} dot={false}
                activeDot={{ r: 4, fill: "#cba6f7", stroke: "#1e1e2e", strokeWidth: 2 }} />
              <Line type="monotone" dataKey="autoValue" stroke="#89dceb" strokeWidth={1.5} strokeDasharray="4 3" dot={false} />
            </LineChart>
          </ResponsiveContainer>
          <div style={{ display: "flex", gap: "16px", marginTop: "8px" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
              <div style={{ width: 16, height: 2, background: "#cba6f7" }} />
              <span style={{ color: "#6c7086", fontSize: "11px" }}>Your effective value</span>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
              <div style={{ width: 16, height: 2, background: "#89dceb", borderTop: "2px dashed #89dceb" }} />
              <span style={{ color: "#6c7086", fontSize: "11px" }}>Auto-bump floor (guaranteed PTO only)</span>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
