const ROWS: [string, string, string, string, string][] = [
  // size, chest in, chest cm, length in, length cm
  ["XS", "31–34", "79–86", "27", "69"],
  ["S", "34–37", "86–94", "28", "71"],
  ["M", "38–41", "97–104", "29", "74"],
  ["L", "42–45", "107–114", "30", "76"],
  ["XL", "46–49", "117–124", "31", "79"],
  ["2XL", "50–53", "127–135", "32", "81"],
  ["3XL", "54–57", "137–145", "33", "84"],
];

export default function SizeChart({ highlight }: { highlight?: string }) {
  return (
    <div style={{ marginTop: 26, maxWidth: 560 }}>
      <div className="size-group">Universal size chart</div>
      <p style={{ fontSize: 13, color: "#6f6a61", margin: "6px 0 10px" }}>
        Unisex fit, true to size. Chest = around the fullest part. Between sizes? Size up for a
        relaxed fit.
      </p>
      <div style={{ overflowX: "auto" }}>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 14, minWidth: 420 }}>
          <thead>
            <tr style={{ background: "#161616", color: "#fff" }}>
              <th style={{ padding: "9px 10px", textAlign: "left" }}>Size</th>
              <th style={{ padding: "9px 10px", textAlign: "left" }}>Chest (in)</th>
              <th style={{ padding: "9px 10px", textAlign: "left" }}>Chest (cm)</th>
              <th style={{ padding: "9px 10px", textAlign: "left" }}>Length (in)</th>
              <th style={{ padding: "9px 10px", textAlign: "left" }}>Length (cm)</th>
            </tr>
          </thead>
          <tbody>
            {ROWS.map((r) => (
              <tr
                key={r[0]}
                style={{
                  background: highlight === r[0] ? "#f3e8cf" : "#fff",
                  fontWeight: highlight === r[0] ? 800 : 400,
                  borderBottom: "1px solid var(--line)",
                }}
              >
                {r.map((c, i) => (
                  <td key={i} style={{ padding: "8px 10px" }}>{c}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
