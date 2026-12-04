import { getPeriodSummary, stats } from "../services/dashboardData";

export function StatsRow({ data, range, view, liquidationSummary, liquidationRangeLabel }) {
  const resumen = getPeriodSummary(data, range);

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 xl:grid-cols-5 gap-6">
      {stats.map((stat) => {
        const Icon = stat.icon;

        return (
          <div key={stat.name} className="bg-card border border-border rounded-lg p-6 shadow-sm">
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <p className="text-sm text-muted-foreground">{stat.name}</p>
                <p className="text-2xl font-semibold mt-2">
                  {stat.metric === "liquidado"
                    ? liquidationSummary
                      ? `$${Number(liquidationSummary.total_liquidado).toLocaleString("es-CO", { maximumFractionDigits: 2 })}`
                      : "—"
                    : stat.metric === "ventas"
                    ? `$${resumen[stat.metric].toLocaleString("es-CO", { maximumFractionDigits: 2 })}`
                    : resumen[stat.metric].toLocaleString("en-US")}
                </p>
                <p className={`mt-2 text-muted-foreground ${stat.metric === "liquidado" ? "text-xs" : "text-sm"}`}>
                  {stat.metric === "liquidado"
                    ? liquidationRangeLabel || "Rango de liquidaciones"
                    : view === "year" ? "En el año" : view === "quarter" ? "En el trimestre" : "En el mes"}
                </p>
              </div>
              <div className={`${stat.color} p-3 rounded-lg`}>
                <Icon className="w-6 h-6 text-white" />
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
