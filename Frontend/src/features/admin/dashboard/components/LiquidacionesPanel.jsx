import { useEffect, useId, useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  LabelList,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { getResumenLiquidaciones } from "../services/liquidacionesService";

function formatMoney(value) {
  return `$${Number(value || 0).toLocaleString("es-CO", { maximumFractionDigits: 0 })}`;
}

function formatDate(value) {
  if (!value) return "—";
  return new Intl.DateTimeFormat("es-CO", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(new Date(`${value}T12:00:00`));
}

export function LiquidacionesPanel({
  dashboardRange,
  onSummaryChange,
  onRangeLabelChange,
}) {
  const gradientId = `liquidaciones-bar-gradient-${useId().replace(/:/g, "")}`;
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const range = useMemo(() => ({
    desde: dashboardRange.startDate,
    hasta: dashboardRange.endDate,
  }), [dashboardRange.startDate, dashboardRange.endDate]);

  useEffect(() => {
    let cancelled = false;
    if (!range.desde || !range.hasta || range.desde > range.hasta) {
      setLoading(false);
      setSummary(null);
      onSummaryChange?.(null);
      onRangeLabelChange?.("");
      setError("El período seleccionado no es válido.");
      return () => {
        cancelled = true;
      };
    }

    setLoading(true);
    setError("");
    onSummaryChange?.(null);
    onRangeLabelChange?.(`${formatDate(range.desde)} - ${formatDate(range.hasta)}`);
    getResumenLiquidaciones(range)
      .then((result) => {
        if (!cancelled) {
          setSummary(result);
          onSummaryChange?.(result);
        }
      })
      .catch((requestError) => {
        if (!cancelled) {
          setSummary(null);
          onSummaryChange?.(null);
          setError(requestError.message);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [range, reloadKey, onSummaryChange, onRangeLabelChange]);

  return (
    <section className="space-y-4 rounded-lg border border-border bg-card p-6 shadow-sm">
      {error && (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive">
          <span>{error}</span>
          {range && (
            <button type="button" onClick={() => setReloadKey((key) => key + 1)} className="font-medium underline">
              Reintentar
            </button>
          )}
        </div>
      )}

      {loading ? (
        <div role="status" className="py-6 text-center text-sm text-muted-foreground">
          Cargando liquidaciones...
        </div>
      ) : summary && (
        <>
          <div>
            {summary.mecanicos.length === 0 ? (
              <p className="py-8 text-center text-sm text-muted-foreground">
                No hay mecánicos registrados.
              </p>
            ) : (
              <div
                className="mx-auto max-w-5xl"
                role="img"
                aria-label="Gráfico de barras con el valor liquidado por mecánico"
              >
                <ResponsiveContainer width="100%" height={280}>
                  <BarChart
                    data={summary.mecanicos}
                    margin={{ top: 28, right: 20, bottom: 56, left: 12 }}
                    accessibilityLayer
                  >
                    <defs>
                      <linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="0">
                        <stop offset="0%" stopColor="#93c5fd" />
                        <stop offset="28%" stopColor="#60a5fa" />
                        <stop offset="100%" stopColor="#2563eb" />
                      </linearGradient>
                    </defs>
                    <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="3 3" />
                    <XAxis
                      dataKey="nombre"
                      stroke="var(--muted-foreground)"
                      tick={{ fill: "var(--foreground)", fontSize: 12, fontWeight: 600 }}
                      angle={-25}
                      textAnchor="end"
                      interval={0}
                      height={64}
                    />
                    <YAxis
                      stroke="var(--muted-foreground)"
                      tickFormatter={formatMoney}
                      tick={{ fill: "var(--foreground)", fontSize: 12, fontWeight: 600 }}
                      width={104}
                      domain={[0, (maxValue) => maxValue || 1]}
                    />
                    <Tooltip
                      cursor={{ fill: "var(--accent)", opacity: 0.45 }}
                      contentStyle={{
                        backgroundColor: "var(--card)",
                        border: "1px solid var(--border)",
                        borderRadius: "0.5rem",
                      }}
                      labelStyle={{ color: "var(--foreground)", fontWeight: 600 }}
                      formatter={(value) => [formatMoney(value), "Valor liquidado"]}
                      content={({ active, payload, label }) => {
                        if (!active || !payload?.length) return null;
                        const mechanic = payload[0].payload;
                        return (
                          <div className="rounded-lg border border-border bg-card p-3 text-sm shadow-md">
                            <p className="font-semibold text-foreground">{label}</p>
                            <p className="mt-1 text-muted-foreground">
                              Valor liquidado: <span className="font-medium text-foreground">{formatMoney(mechanic.total_liquidado)}</span>
                            </p>
                            <p className="text-muted-foreground">
                              Liquidaciones: <span className="font-medium text-foreground">{mechanic.cantidad_liquidaciones.toLocaleString("es-CO")}</span>
                            </p>
                            <p className="text-muted-foreground">
                              Última fecha: <span className="font-medium text-foreground">{formatDate(mechanic.ultima_fecha)}</span>
                            </p>
                          </div>
                        );
                      }}
                    />
                    <Bar
                      dataKey="total_liquidado"
                      name="Valor liquidado"
                      fill={`url(#${gradientId})`}
                      radius={[5, 5, 0, 0]}
                      maxBarSize={56}
                    >
                      <LabelList
                        dataKey="total_liquidado"
                        position="top"
                        formatter={formatMoney}
                        fill="var(--foreground)"
                        fontSize={12}
                        fontWeight={700}
                      />
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
                {summary.total_liquidaciones === 0 && (
                  <p className="text-center text-sm text-muted-foreground">
                    No hay liquidaciones en este período.
                  </p>
                )}
              </div>
            )}
          </div>
        </>
      )}
    </section>
  );
}
