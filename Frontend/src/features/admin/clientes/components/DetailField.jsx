export function DetailField({ label, value, className = "" }) {
  return (
    <div>
      <p className="text-xs text-muted-foreground uppercase tracking-wide mb-1">{label}</p>
      <p className={`font-medium ${className}`}>{value || "—"}</p>
    </div>
  );
}
