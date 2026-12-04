export function DetailField({ label, value, valueClassName = "" }) {
  return (
    <div>
      <p className="text-xs text-muted-foreground uppercase tracking-wide mb-1">{label}</p>
      <p className={`font-medium ${valueClassName}`}>{value || "—"}</p>
    </div>
  );
}
