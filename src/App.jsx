import { useState, useEffect, useRef, useCallback } from "react";

// ─── Synthetic Data Engine ────────────────────────────────────────────────────
const USERS = [
  { id: "u001", name: "Alice Chen", role: "Engineer", dept: "R&D", avatar: "AC" },
  { id: "u002", name: "Bob Kumar", role: "Analyst", dept: "Finance", avatar: "BK" },
  { id: "u003", name: "Carol Wu", role: "Admin", dept: "IT", avatar: "CW" },
  { id: "u004", name: "David Osei", role: "Manager", dept: "Sales", avatar: "DO" },
  { id: "u005", name: "Eva Reyes", role: "Engineer", dept: "R&D", avatar: "ER" },
];

const RESOURCES = ["HR Portal", "Code Repo", "Finance DB", "Customer CRM", "Admin Panel", "Dev Env", "Prod DB"];
const LOCATIONS = ["New York", "London", "Tokyo", "Berlin", "Sydney", "Lagos", "São Paulo"];
const ANOMALY_TYPES = ["impossible_travel", "off_hours_access", "bulk_data_export", "privilege_escalation", "new_device"];

function randInt(min, max) { return Math.floor(Math.random() * (max - min + 1)) + min; }
function randChoice(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
function randFloat(min, max, dp = 2) { return parseFloat((Math.random() * (max - min) + min).toFixed(dp)); }

function generateEvent(forced_anomaly = false) {
  const user = randChoice(USERS);
  const isAnomaly = forced_anomaly || Math.random() < 0.15;
  const hour = isAnomaly ? randInt(0, 5) : randInt(8, 18);
  const anomalyType = isAnomaly ? randChoice(ANOMALY_TYPES) : null;
  const riskScore = isAnomaly ? randInt(68, 99) : randInt(5, 35);
  const decision = riskScore > 80 ? "DENY" : riskScore > 55 ? "MFA_REQUIRED" : "ALLOW";

  return {
    id: `evt_${Date.now()}_${Math.random().toString(36).slice(2,6)}`,
    timestamp: new Date().toISOString(),
    user,
    resource: randChoice(RESOURCES),
    location: randChoice(LOCATIONS),
    hour,
    isAnomaly,
    anomalyType,
    riskScore,
    decision,
    dataVolume: randInt(10, 500),
    sessionDuration: randInt(1, 120),
  };
}

// ─── Sparkline ────────────────────────────────────────────────────────────────
function Sparkline({ data, color = "#00ff9f", height = 32, width = 80 }) {
  if (!data || data.length < 2) return null;
  const max = Math.max(...data, 1);
  const min = Math.min(...data);
  const range = max - min || 1;
  const pts = data.map((v, i) => {
    const x = (i / (data.length - 1)) * width;
    const y = height - ((v - min) / range) * height;
    return `${x},${y}`;
  }).join(" ");
  return (
    <svg width={width} height={height} style={{ overflow: "visible" }}>
      <polyline points={pts} fill="none" stroke={color} strokeWidth="1.5" strokeLinejoin="round" />
      <circle cx={parseFloat(pts.split(" ").pop().split(",")[0])} cy={parseFloat(pts.split(" ").pop().split(",")[1])} r="2.5" fill={color} />
    </svg>
  );
}

// ─── Risk Gauge ───────────────────────────────────────────────────────────────
function RiskGauge({ score }) {
  const color = score > 75 ? "#ff3b5c" : score > 50 ? "#ffb347" : "#00ff9f";
  const angle = (score / 100) * 180 - 90;
  const r = 38;
  const cx = 50, cy = 50;
  const toRad = deg => (deg * Math.PI) / 180;
  const arcX = cx + r * Math.cos(toRad(angle - 90 + 180));
  const arcY = cy + r * Math.sin(toRad(angle - 90 + 180));
  return (
    <svg width="100" height="60" viewBox="0 0 100 60">
      <path d={`M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy}`} fill="none" stroke="#1a1a2e" strokeWidth="8" />
      <path d={`M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${arcX} ${arcY}`} fill="none" stroke={color} strokeWidth="8" strokeLinecap="round" />
      <text x={cx} y={cy - 6} textAnchor="middle" fill={color} fontSize="14" fontFamily="monospace" fontWeight="bold">{score}</text>
      <text x={cx} y={cy + 8} textAnchor="middle" fill="#555" fontSize="7" fontFamily="monospace">RISK</text>
    </svg>
  );
}

// ─── Timeline Bar ─────────────────────────────────────────────────────────────
function MiniBarChart({ data, labels }) {
  const max = Math.max(...data, 1);
  return (
    <div style={{ display: "flex", alignItems: "flex-end", gap: 3, height: 48 }}>
      {data.map((v, i) => (
        <div key={i} style={{ display: "flex", flexDirection: "column", alignItems: "center", flex: 1 }}>
          <div style={{
            height: `${(v / max) * 40}px`,
            background: v > max * 0.7 ? "#ff3b5c44" : "#00ff9f22",
            border: `1px solid ${v > max * 0.7 ? "#ff3b5c88" : "#00ff9f44"}`,
            width: "100%",
            borderRadius: "2px 2px 0 0",
            transition: "height 0.4s ease",
          }} />
          <span style={{ fontSize: 8, color: "#444", marginTop: 2 }}>{labels[i]}</span>
        </div>
      ))}
    </div>
  );
}

// ─── Decision Badge ───────────────────────────────────────────────────────────
function DecisionBadge({ decision }) {
  const cfg = {
    ALLOW: { bg: "#00ff9f15", border: "#00ff9f44", color: "#00ff9f", label: "ALLOW" },
    MFA_REQUIRED: { bg: "#ffb34715", border: "#ffb34744", color: "#ffb347", label: "MFA" },
    DENY: { bg: "#ff3b5c15", border: "#ff3b5c44", color: "#ff3b5c", label: "DENY" },
  };
  const c = cfg[decision] || cfg.ALLOW;
  return (
    <span style={{
      padding: "2px 8px", borderRadius: 4, fontSize: 10, fontFamily: "monospace", fontWeight: 700,
      background: c.bg, border: `1px solid ${c.border}`, color: c.color, letterSpacing: 1,
    }}>{c.label}</span>
  );
}

// ─── Main App ─────────────────────────────────────────────────────────────────
export default function App() {
  const [events, setEvents] = useState(() => Array.from({ length: 20 }, () => generateEvent()));
  const [selected, setSelected] = useState(null);
  const [running, setRunning] = useState(true);
  const [tab, setTab] = useState("feed");
  const [injecting, setInjecting] = useState(false);
  const intervalRef = useRef(null);

  // hourly distribution
  const hourBuckets = Array(12).fill(0);
  events.forEach(e => { const b = Math.floor(e.hour / 2); if (b < 12) hourBuckets[b]++; });

  // user stats
  const userStats = USERS.map(u => {
    const userEvts = events.filter(e => e.user.id === u.id);
    const anomalies = userEvts.filter(e => e.isAnomaly).length;
    const avgRisk = userEvts.length ? Math.round(userEvts.reduce((a, b) => a + b.riskScore, 0) / userEvts.length) : 0;
    const riskHistory = userEvts.slice(-8).map(e => e.riskScore);
    return { ...u, total: userEvts.length, anomalies, avgRisk, riskHistory };
  }).sort((a, b) => b.avgRisk - a.avgRisk);

  // global stats
  const totalAnomalies = events.filter(e => e.isAnomaly).length;
  const denied = events.filter(e => e.decision === "DENY").length;
  const mfa = events.filter(e => e.decision === "MFA_REQUIRED").length;
  const avgRisk = events.length ? Math.round(events.reduce((a, b) => a + b.riskScore, 0) / events.length) : 0;

  // risk timeline (last 15 events)
  const riskTimeline = events.slice(-15).map(e => e.riskScore);

  useEffect(() => {
    if (running) {
      intervalRef.current = setInterval(() => {
        setEvents(prev => {
          const next = [generateEvent(), ...prev].slice(0, 80);
          return next;
        });
      }, 2200);
    }
    return () => clearInterval(intervalRef.current);
  }, [running]);

  const injectAttack = useCallback(() => {
    setInjecting(true);
    setRunning(false);
    setTimeout(() => {
      setEvents(prev => [generateEvent(true), generateEvent(true), generateEvent(true), ...prev].slice(0, 80));
      setInjecting(false);
      setRunning(true);
    }, 600);
  }, []);

  const sel = selected || events[0];

  // ─── Styles ────────────────────────────────────────────────────────────────
  const S = {
    app: {
      minHeight: "100vh",
      background: "#080c14",
      color: "#c8d4e8",
      fontFamily: "'IBM Plex Mono', 'Courier New', monospace",
      padding: "0",
    },
    header: {
      background: "#0b1120",
      borderBottom: "1px solid #1a2340",
      padding: "12px 24px",
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      position: "sticky",
      top: 0,
      zIndex: 100,
    },
    logo: {
      display: "flex",
      alignItems: "center",
      gap: 12,
    },
    logoIcon: {
      width: 32,
      height: 32,
      background: "linear-gradient(135deg, #00ff9f22 0%, #0066ff22 100%)",
      border: "1px solid #00ff9f44",
      borderRadius: 8,
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      fontSize: 14,
    },
    logoText: {
      fontSize: 13,
      fontWeight: 700,
      color: "#e8f0ff",
      letterSpacing: 2,
    },
    logoSub: {
      fontSize: 9,
      color: "#445",
      letterSpacing: 3,
    },
    headerRight: {
      display: "flex",
      alignItems: "center",
      gap: 12,
    },
    liveChip: {
      display: "flex",
      alignItems: "center",
      gap: 6,
      padding: "4px 10px",
      background: running ? "#00ff9f0a" : "#ff3b5c0a",
      border: `1px solid ${running ? "#00ff9f33" : "#ff3b5c33"}`,
      borderRadius: 20,
      fontSize: 10,
      color: running ? "#00ff9f" : "#ff3b5c",
      cursor: "pointer",
      letterSpacing: 1,
    },
    dot: {
      width: 6,
      height: 6,
      borderRadius: "50%",
      background: running ? "#00ff9f" : "#ff3b5c",
      animation: running ? "pulse 1.5s infinite" : "none",
    },
    injectBtn: {
      padding: "5px 14px",
      background: "#ff3b5c0a",
      border: "1px solid #ff3b5c55",
      borderRadius: 6,
      color: "#ff3b5c",
      fontSize: 10,
      cursor: "pointer",
      letterSpacing: 1,
      fontFamily: "inherit",
      fontWeight: 700,
      opacity: injecting ? 0.5 : 1,
      transition: "all 0.2s",
    },
    body: {
      display: "grid",
      gridTemplateColumns: "1fr 320px",
      gap: 0,
      height: "calc(100vh - 57px)",
    },
    main: {
      overflow: "auto",
      padding: 20,
      display: "flex",
      flexDirection: "column",
      gap: 16,
    },
    sidebar: {
      borderLeft: "1px solid #1a2340",
      overflow: "auto",
      background: "#0b1120",
      padding: 16,
      display: "flex",
      flexDirection: "column",
      gap: 14,
    },
    kpiRow: {
      display: "grid",
      gridTemplateColumns: "repeat(4, 1fr)",
      gap: 12,
    },
    kpi: {
      background: "#0d1628",
      border: "1px solid #1a2340",
      borderRadius: 10,
      padding: "14px 16px",
    },
    kpiLabel: {
      fontSize: 9,
      color: "#445",
      letterSpacing: 2,
      marginBottom: 4,
    },
    kpiValue: (color) => ({
      fontSize: 24,
      fontWeight: 700,
      color,
      lineHeight: 1,
    }),
    kpiSub: {
      fontSize: 9,
      color: "#446",
      marginTop: 4,
    },
    panel: {
      background: "#0d1628",
      border: "1px solid #1a2340",
      borderRadius: 10,
      overflow: "hidden",
    },
    panelHead: {
      padding: "10px 16px",
      borderBottom: "1px solid #1a2340",
      fontSize: 10,
      letterSpacing: 2,
      color: "#445",
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
    },
    tabRow: {
      display: "flex",
      gap: 0,
    },
    tabBtn: (active) => ({
      padding: "8px 16px",
      background: active ? "#00ff9f0f" : "transparent",
      border: "none",
      borderBottom: `2px solid ${active ? "#00ff9f" : "transparent"}`,
      color: active ? "#00ff9f" : "#445",
      fontSize: 10,
      cursor: "pointer",
      letterSpacing: 1.5,
      fontFamily: "inherit",
      transition: "all 0.2s",
    }),
    eventRow: (anomaly, isSelected) => ({
      display: "grid",
      gridTemplateColumns: "130px 80px 100px 1fr 80px 80px",
      gap: 8,
      padding: "10px 16px",
      borderBottom: "1px solid #111a2a",
      cursor: "pointer",
      background: isSelected ? "#00ff9f08" : anomaly ? "#ff3b5c04" : "transparent",
      borderLeft: `3px solid ${isSelected ? "#00ff9f" : anomaly ? "#ff3b5c" : "transparent"}`,
      transition: "background 0.15s",
      alignItems: "center",
      fontSize: 11,
    }),
    cell: (color = "#8899bb") => ({
      color,
      overflow: "hidden",
      textOverflow: "ellipsis",
      whiteSpace: "nowrap",
    }),
    avatar: (color) => ({
      width: 22,
      height: 22,
      borderRadius: "50%",
      background: color + "33",
      border: `1px solid ${color}55`,
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      fontSize: 8,
      color,
      fontWeight: 700,
      flexShrink: 0,
    }),
    detailPanel: {
      padding: 16,
    },
    detailLabel: {
      fontSize: 9,
      color: "#334",
      letterSpacing: 2,
      marginBottom: 2,
    },
    detailValue: {
      fontSize: 12,
      color: "#aabbcc",
      marginBottom: 10,
    },
    anomalyTag: (type) => ({
      display: "inline-block",
      padding: "2px 8px",
      background: "#ff3b5c11",
      border: "1px solid #ff3b5c44",
      borderRadius: 4,
      fontSize: 9,
      color: "#ff7a7a",
      letterSpacing: 1,
      marginBottom: 10,
    }),
    userCard: {
      display: "flex",
      alignItems: "center",
      gap: 10,
      padding: "10px 12px",
      borderRadius: 8,
      background: "#080c14",
      border: "1px solid #1a2340",
      marginBottom: 8,
    },
    sectionTitle: {
      fontSize: 9,
      color: "#334",
      letterSpacing: 3,
      marginBottom: 10,
      borderBottom: "1px solid #1a2340",
      paddingBottom: 6,
    },
  };

  const avatarColors = ["#00ff9f", "#0088ff", "#ff9900", "#cc44ff", "#ff3b5c"];

  return (
    <div style={S.app}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500;700&display=swap');
        * { box-sizing: border-box; margin: 0; padding: 0; }
        ::-webkit-scrollbar { width: 4px; height: 4px; }
        ::-webkit-scrollbar-track { background: #080c14; }
        ::-webkit-scrollbar-thumb { background: #1a2340; border-radius: 2px; }
        @keyframes pulse { 0%,100% { opacity: 1; } 50% { opacity: 0.3; } }
        @keyframes slideIn { from { opacity: 0; transform: translateY(-6px); } to { opacity: 1; transform: none; } }
        .evt-row:hover { background: #00ff9f06 !important; }
        .inject-btn:hover { background: #ff3b5c18 !important; transform: translateY(-1px); }
      `}</style>

      {/* Header */}
      <div style={S.header}>
        <div style={S.logo}>
          <div style={S.logoIcon}>🛡</div>
          <div>
            <div style={S.logoText}>ZEROTRUST UEBA</div>
            <div style={S.logoSub}>BEHAVIORAL ANALYTICS PLATFORM</div>
          </div>
        </div>
        <div style={S.headerRight}>
          <div style={{ fontSize: 10, color: "#334" }}>{events.length} EVENTS LOGGED</div>
          <button className="inject-btn" style={S.injectBtn} onClick={injectAttack} disabled={injecting}>
            {injecting ? "⚡ INJECTING..." : "⚡ INJECT ATTACK"}
          </button>
          <div style={S.liveChip} onClick={() => setRunning(r => !r)}>
            <div style={S.dot} />
            {running ? "LIVE" : "PAUSED"}
          </div>
        </div>
      </div>

      <div style={S.body}>
        {/* Main */}
        <div style={S.main}>
          {/* KPIs */}
          <div style={S.kpiRow}>
            {[
              { label: "TOTAL EVENTS", value: events.length, color: "#c8d4e8", sub: "last session" },
              { label: "ANOMALIES", value: totalAnomalies, color: "#ff3b5c", sub: `${((totalAnomalies / events.length) * 100).toFixed(1)}% rate` },
              { label: "DENIED", value: denied, color: "#ff5555", sub: "access blocked" },
              { label: "AVG RISK", value: avgRisk, color: avgRisk > 50 ? "#ffb347" : "#00ff9f", sub: "score /100" },
            ].map(k => (
              <div key={k.label} style={S.kpi}>
                <div style={S.kpiLabel}>{k.label}</div>
                <div style={S.kpiValue(k.color)}>{k.value}</div>
                <div style={S.kpiSub}>{k.sub}</div>
              </div>
            ))}
          </div>

          {/* Risk Timeline */}
          <div style={S.panel}>
            <div style={S.panelHead}>
              <span>RISK SCORE TIMELINE — LAST 15 EVENTS</span>
              <Sparkline data={riskTimeline} color={avgRisk > 50 ? "#ffb347" : "#00ff9f"} width={120} height={24} />
            </div>
            <div style={{ padding: "16px 20px 12px" }}>
              <div style={{ display: "flex", alignItems: "flex-end", gap: 4, height: 56 }}>
                {riskTimeline.map((v, i) => {
                  const color = v > 75 ? "#ff3b5c" : v > 50 ? "#ffb347" : "#00ff9f";
                  return (
                    <div key={i} style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 2 }}>
                      <div style={{
                        height: `${(v / 100) * 44}px`,
                        background: color + "22",
                        border: `1px solid ${color}55`,
                        width: "100%",
                        borderRadius: "2px 2px 0 0",
                        transition: "height 0.4s ease",
                      }} />
                      <span style={{ fontSize: 8, color: "#334" }}>{v}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Event Feed */}
          <div style={{ ...S.panel, flex: 1 }}>
            <div style={S.panelHead}>
              <div style={S.tabRow}>
                {["feed", "anomalies"].map(t => (
                  <button key={t} style={S.tabBtn(tab === t)} onClick={() => setTab(t)}>
                    {t.toUpperCase()}
                    {t === "anomalies" && <span style={{ marginLeft: 6, color: "#ff3b5c" }}>({totalAnomalies})</span>}
                  </button>
                ))}
              </div>
              <span style={{ fontSize: 9, color: "#334" }}>CLICK ROW TO INSPECT</span>
            </div>

            {/* Table header */}
            <div style={{ display: "grid", gridTemplateColumns: "130px 80px 100px 1fr 80px 80px", gap: 8, padding: "6px 16px", borderBottom: "1px solid #111a2a" }}>
              {["USER", "RISK", "DECISION", "RESOURCE / LOCATION", "HOUR", "TYPE"].map(h => (
                <div key={h} style={{ fontSize: 8, color: "#334", letterSpacing: 2 }}>{h}</div>
              ))}
            </div>

            <div style={{ overflow: "auto", maxHeight: 340 }}>
              {(tab === "anomalies" ? events.filter(e => e.isAnomaly) : events).map((evt, idx) => {
                const color = avatarColors[USERS.indexOf(USERS.find(u => u.id === evt.user.id)) % avatarColors.length];
                const isSelected = sel?.id === evt.id;
                return (
                  <div
                    key={evt.id}
                    className="evt-row"
                    style={{ ...S.eventRow(evt.isAnomaly, isSelected), animation: idx === 0 ? "slideIn 0.3s ease" : "none" }}
                    onClick={() => setSelected(evt)}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                      <div style={S.avatar(color)}>{evt.user.avatar}</div>
                      <span style={S.cell("#aabbcc")}>{evt.user.name.split(" ")[0]}</span>
                    </div>
                    <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
                      <span style={{ ...S.cell(evt.riskScore > 75 ? "#ff3b5c" : evt.riskScore > 50 ? "#ffb347" : "#00ff9f"), fontWeight: 700 }}>
                        {evt.riskScore}
                      </span>
                    </div>
                    <DecisionBadge decision={evt.decision} />
                    <div style={S.cell("#778899")}>{evt.resource} · {evt.location}</div>
                    <div style={S.cell("#556")}>{String(evt.hour).padStart(2, "0")}:00</div>
                    <div style={S.cell(evt.isAnomaly ? "#ff7a7a" : "#334")}>{evt.isAnomaly ? evt.anomalyType?.replace(/_/g, " ") : "—"}</div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Hourly Distribution */}
          <div style={S.panel}>
            <div style={S.panelHead}><span>ACCESS HOURLY DISTRIBUTION (2HR BUCKETS)</span></div>
            <div style={{ padding: "12px 20px 14px" }}>
              <MiniBarChart data={hourBuckets} labels={["00","02","04","06","08","10","12","14","16","18","20","22"]} />
            </div>
          </div>
        </div>

        {/* Sidebar */}
        <div style={S.sidebar}>
          {/* Event Detail */}
          {sel && (
            <div style={S.panel}>
              <div style={S.panelHead}>
                <span>EVENT INSPECTOR</span>
                <span style={{ fontSize: 9, color: sel.isAnomaly ? "#ff3b5c" : "#00ff9f" }}>
                  {sel.isAnomaly ? "⚠ ANOMALOUS" : "✓ NORMAL"}
                </span>
              </div>
              <div style={S.detailPanel}>
                <div style={{ display: "flex", justifyContent: "center", marginBottom: 12 }}>
                  <RiskGauge score={sel.riskScore} />
                </div>

                {sel.isAnomaly && (
                  <div style={S.anomalyTag(sel.anomalyType)}>
                    {sel.anomalyType?.replace(/_/g, " ").toUpperCase()}
                  </div>
                )}

                {[
                  ["USER", `${sel.user.name} (${sel.user.role})`],
                  ["DEPARTMENT", sel.user.dept],
                  ["RESOURCE", sel.resource],
                  ["LOCATION", sel.location],
                  ["ACCESS TIME", `${String(sel.hour).padStart(2, "0")}:${randInt(0, 59).toString().padStart(2, "0")}`],
                  ["DATA VOLUME", `${sel.dataVolume} MB`],
                  ["SESSION", `${sel.sessionDuration} min`],
                  ["DECISION", sel.decision],
                ].map(([l, v]) => (
                  <div key={l}>
                    <div style={S.detailLabel}>{l}</div>
                    <div style={S.detailValue}>{v}</div>
                  </div>
                ))}

                <div style={S.detailLabel}>ZTA POLICY TRACE</div>
                <div style={{
                  background: "#080c14",
                  border: "1px solid #1a2340",
                  borderRadius: 6,
                  padding: "8px 10px",
                  fontSize: 9,
                  color: "#445",
                  fontFamily: "monospace",
                  lineHeight: 1.7,
                }}>
                  <div style={{ color: "#00ff9f44" }}># Open Policy Agent eval</div>
                  <div>input.risk_score = <span style={{ color: "#00ff9f" }}>{sel.riskScore}</span></div>
                  <div>input.user_role = <span style={{ color: "#ffb347" }}>"{sel.user.role}"</span></div>
                  <div>input.hour = <span style={{ color: "#0088ff" }}>{sel.hour}</span></div>
                  <div style={{ marginTop: 4, color: sel.decision === "DENY" ? "#ff3b5c" : sel.decision === "MFA_REQUIRED" ? "#ffb347" : "#00ff9f" }}>
                    → decision: {sel.decision}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* User Risk Leaderboard */}
          <div>
            <div style={S.sectionTitle}>USER RISK LEADERBOARD</div>
            {userStats.map((u, i) => {
              const color = avatarColors[i % avatarColors.length];
              return (
                <div key={u.id} style={S.userCard}>
                  <div style={S.avatar(color)}>{u.avatar}</div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 11, color: "#aabbcc", fontWeight: 500 }}>{u.name}</div>
                    <div style={{ fontSize: 9, color: "#445" }}>{u.role} · {u.dept}</div>
                    <div style={{ fontSize: 9, color: "#445", marginTop: 2 }}>
                      <span style={{ color: "#ff7a7a" }}>{u.anomalies} anomalies</span> / {u.total} events
                    </div>
                  </div>
                  <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 4 }}>
                    <span style={{ fontSize: 13, fontWeight: 700, color: u.avgRisk > 50 ? "#ffb347" : "#00ff9f" }}>
                      {u.avgRisk}
                    </span>
                    <Sparkline data={u.riskHistory.length > 1 ? u.riskHistory : [0, u.avgRisk]} color={color} width={44} height={16} />
                  </div>
                </div>
              );
            })}
          </div>

          {/* Anomaly Type Breakdown */}
          <div>
            <div style={S.sectionTitle}>ANOMALY BREAKDOWN</div>
            {ANOMALY_TYPES.map(type => {
              const count = events.filter(e => e.anomalyType === type).length;
              const pct = totalAnomalies ? (count / totalAnomalies) * 100 : 0;
              return (
                <div key={type} style={{ marginBottom: 8 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 3 }}>
                    <span style={{ fontSize: 9, color: "#667", letterSpacing: 1 }}>{type.replace(/_/g, " ")}</span>
                    <span style={{ fontSize: 9, color: "#ff7a7a" }}>{count}</span>
                  </div>
                  <div style={{ height: 3, background: "#111a2a", borderRadius: 2 }}>
                    <div style={{
                      height: "100%",
                      width: `${pct}%`,
                      background: "linear-gradient(90deg, #ff3b5c, #ff7a7a)",
                      borderRadius: 2,
                      transition: "width 0.5s ease",
                    }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
