const STYLES = {
  success: { bg: "var(--status-success-bg)", color: "#065f46", border: "1px solid #a7f3d0" },
  error:   { bg: "var(--status-danger-bg)",  color: "#991b1b", border: "1px solid #fecaca" },
  warning: { bg: "var(--status-warning-bg)", color: "#78350f", border: "1px solid #fde68a" },
};

export default function AlertBanner({ msg, type }) {
  if (!msg) return null;
  const s = STYLES[type] || STYLES.warning;
  return (
    <p style={{ padding: "10px 14px", borderRadius: 8, marginBottom: 16, background: s.bg, color: s.color, border: s.border }}>
      {msg}
    </p>
  );
}
