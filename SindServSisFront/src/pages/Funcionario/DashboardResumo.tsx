import { useCallback, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import {
  BriefcaseBusiness,
  Building2,
  FileText,
  HeartPulse,
  RefreshCw,
  Users,
} from "lucide-react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Label,
  LabelList,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  carregarDashboard,
  type DashboardChartItem,
  type DashboardData,
} from "../../services/dashboard";
import { toast } from "react-toastify";

const numberFormatter = new Intl.NumberFormat("pt-BR");
const chartGrid = {
  stroke: "var(--border)",
  strokeDasharray: "4 4",
  strokeOpacity: 0.35,
  vertical: false,
};
const axisStyle = { fill: "var(--muted)", fontSize: 11 };
const activeColor = "#166534";
const inactiveColor = "#64748b";
const categoryColors = ["#0f4c5c", "#256d85", "#3b8295", "#5a9bad"];

function formatNumber(value: number | null | undefined): string {
  return value === null || value === undefined
    ? "—"
    : numberFormatter.format(value);
}

function truncateLabel(label: string, maxLength = 22): string {
  return label.length > maxLength
    ? `${label.slice(0, maxLength - 1)}…`
    : label;
}

function KpiCard({
  label,
  value,
  detail,
  icon: Icon,
}: {
  label: string;
  value: number | null | undefined;
  detail: string;
  icon: typeof Users;
}) {
  return (
    <article className="min-w-0 rounded-3xl border border-(--border) bg-(--surface) p-5 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-medium uppercase tracking-wider text-(--muted)">
            {label}
          </p>
          <p className="mt-3 text-3xl font-bold tabular-nums text-(--text)">
            {formatNumber(value)}
          </p>
        </div>
        <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-(--bg-second) text-(--text)">
          <Icon className="h-5 w-5" aria-hidden="true" />
        </span>
      </div>
      <p className="mt-2 truncate text-sm text-(--muted)" title={detail}>
        {detail}
      </p>
    </article>
  );
}

function ChartCard({
  title,
  subtitle,
  action,
  children,
}: {
  title: string;
  subtitle?: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <article className="min-w-0 rounded-3xl border border-(--border) bg-(--surface) p-4 shadow-sm sm:p-6">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-(--text) sm:text-lg">
            {title}
          </h2>
          {subtitle && (
            <p className="mt-1 text-sm text-(--muted)">{subtitle}</p>
          )}
        </div>
        {action}
      </div>
      {children}
    </article>
  );
}

function EmptyChart({
  message,
  onRefresh,
}: {
  message: string;
  onRefresh: () => void;
}) {
  return (
    <div className="flex h-72 flex-col items-center justify-center gap-2 px-4 text-center">
      <Building2 className="h-6 w-6 text-(--muted)" aria-hidden="true" />
      <p className="text-sm font-medium text-(--text)">{message}</p>
      <button
        type="button"
        onClick={onRefresh}
        className="text-sm font-medium text-(--text) underline decoration-(--border) underline-offset-4 transition-colors hover:text-(--muted)"
      >
        Atualizar dados
      </button>
    </div>
  );
}

function ChartSkeleton() {
  return (
    <div
      className="h-72 w-full animate-pulse rounded-2xl bg-(--bg-second)"
      aria-label="Carregando gráfico"
    />
  );
}

function DashboardSkeleton() {
  return (
    <div className="space-y-6" aria-label="Carregando dashboard">
      <div className="h-16 animate-pulse rounded-2xl bg-(--bg-second)" />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }, (_, index) => (
          <div
            key={index}
            className="h-32 animate-pulse rounded-3xl border border-(--border) bg-(--bg-second)"
          />
        ))}
      </div>
      <div className="grid gap-5 lg:grid-cols-3">
        <div className="h-[22rem] animate-pulse rounded-3xl bg-(--bg-second) lg:col-span-2" />
        <div className="h-[22rem] animate-pulse rounded-3xl bg-(--bg-second)" />
      </div>
      <div className="grid gap-5 lg:grid-cols-2">
        {Array.from({ length: 2 }, (_, index) => (
          <div
            key={index}
            className="h-[22rem] animate-pulse rounded-3xl bg-(--bg-second)"
          />
        ))}
      </div>
    </div>
  );
}

function hasData(
  items: DashboardChartItem[] | undefined,
): items is DashboardChartItem[] {
  return Boolean(items?.length);
}

function CustomChartTooltip({
  active,
  payload,
  label,
  total,
}: {
  active?: boolean;
  payload?: Array<{
    name?: string | number;
    value?: string | number;
    payload?: { label?: string; mes?: string };
  }>;
  label?: string | number;
  total?: number;
}) {
  if (!active || !payload?.length) return null;

  const point = payload[0];
  const value = Number(point.value ?? 0);
  const title =
    point.payload?.label ??
    point.payload?.mes ??
    (label === undefined ? String(point.name ?? "") : String(label));
  const percentage =
    total && total > 0 ? Math.round((value / total) * 100) : null;

  return (
    <div className="rounded-2xl border border-(--border) bg-white/95 px-4 py-3 text-(--text) shadow-lg backdrop-blur-sm">
      <p className="max-w-64 truncate text-sm font-semibold" title={title}>
        {title}
      </p>
      <p className="mt-1 text-sm">
        {numberFormatter.format(value)}
        {percentage !== null && (
          <span className="ml-2 text-(--muted)">{percentage}% do total</span>
        )}
      </p>
    </div>
  );
}

function StatusLegend({
  items,
  total,
}: {
  items: DashboardChartItem[];
  total: number;
}) {
  return (
    <ul className="mt-3 grid grid-cols-2 gap-x-3 gap-y-2">
      {items.map((item) => {
        const label = item.label.toLocaleLowerCase("pt-BR");
        const isActive =
          label.includes("ativo") && !label.includes("inativo");
        const percentage =
          total > 0 ? Math.round((item.value / total) * 100) : 0;
        return (
          <li
            key={item.label}
            className="flex min-w-0 items-center gap-2 text-sm"
          >
            <span
              className="h-2.5 w-2.5 shrink-0 rounded-full"
              style={{
                backgroundColor: isActive ? activeColor : inactiveColor,
              }}
              aria-hidden="true"
            />
            <span className="min-w-0 flex-1 truncate text-(--muted)">
              {item.label}
            </span>
            <span className="shrink-0 font-medium tabular-nums text-(--text)">
              {formatNumber(item.value)}{" "}
              <span className="text-(--muted)">({percentage}%)</span>
            </span>
          </li>
        );
      })}
    </ul>
  );
}

export function DashboardResumoView() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [lastSyncedAt, setLastSyncedAt] = useState<Date | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const dashboardData = await carregarDashboard();
      setData(dashboardData);
      dashboardData.errors.forEach((error) => toast.error(error));
      if (
        dashboardData.resumo ||
        dashboardData.totalDependentes !== null ||
        dashboardData.totalPlanos !== null ||
        dashboardData.totalOperadoras !== null
      ) {
        setLastSyncedAt(new Date());
      }
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Não foi possível carregar o dashboard.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const resumo = data?.resumo;
  const totalAssociados = useMemo(
    () =>
      resumo
        ? resumo.totalAssociadosAtivos + resumo.totalAssociadosInativos
        : null,
    [resumo],
  );
  const activePercentage = useMemo(
    () =>
      totalAssociados
        ? Math.round(
            ((resumo?.totalAssociadosAtivos ?? 0) / totalAssociados) * 100,
          )
        : 0,
    [resumo, totalAssociados],
  );
  const totalStatus = useMemo(
    () =>
      resumo?.associadosPorStatus.reduce(
        (total, item) => total + item.value,
        0,
      ) ??
      totalAssociados ??
      0,
    [resumo, totalAssociados],
  );
  const titularidadeSummary = useMemo(() => {
    const items = resumo?.beneficiariosTitularesVsDependentes ?? [];
    const titulares =
      items.find((item) => item.label.toLocaleLowerCase("pt-BR").includes("tit"))
        ?.value ?? 0;
    const dependentes =
      items.find((item) =>
        item.label.toLocaleLowerCase("pt-BR").includes("dep"),
      )?.value ?? 0;
    return { titulares, dependentes };
  }, [resumo]);
  const ageGroups = useMemo(
    () =>
      [...(resumo?.beneficiariosPorFaixaEtaria ?? [])].sort((first, second) => {
        const firstAge = Number(first.label.match(/\d+/)?.[0] ?? Number.MAX_VALUE);
        const secondAge = Number(
          second.label.match(/\d+/)?.[0] ?? Number.MAX_VALUE,
        );
        return firstAge - secondAge;
      }),
    [resumo],
  );
  const monthlySeries = useMemo(() => {
    const monthly = new Map<
      string,
      { mes: string; adesoes?: number; fichas?: number }
    >();
    resumo?.evolucaoAdesoesPlano.forEach(({ mes, quantidade }) =>
      monthly.set(mes, {
        ...monthly.get(mes),
        mes,
        adesoes: quantidade,
      }),
    );
    resumo?.evolucaoFichasEmitidas.forEach(({ mes, quantidade }) =>
      monthly.set(mes, {
        ...monthly.get(mes),
        mes,
        fichas: quantidade,
      }),
    );
    return Array.from(monthly.values());
  }, [resumo]);

  if (loading && !data) return <DashboardSkeleton />;

  return (
    <div className="space-y-5 sm:space-y-6">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-(--text) sm:text-3xl">
            Visão geral
          </h1>
          <p className="mt-1 text-sm text-(--muted)">
            Indicadores essenciais da instituição
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <span className="rounded-full border border-(--border) bg-(--bg) px-3 py-1.5 text-xs text-(--muted)">
            {lastSyncedAt
              ? `Atualizado às ${lastSyncedAt.toLocaleTimeString("pt-BR", {
                  hour: "2-digit",
                  minute: "2-digit",
                })}`
              : "Ainda não sincronizado"}
          </span>
          <button
            type="button"
            onClick={() => void refresh()}
            disabled={loading}
            aria-label="Atualizar dados do dashboard"
            className="inline-flex items-center gap-2 rounded-xl border border-(--border) bg-(--surface) px-4 py-2 text-sm font-medium text-(--text) transition-colors hover:bg-(--bg-second) disabled:cursor-wait disabled:opacity-60"
          >
            <RefreshCw
              className={`h-4 w-4 ${loading ? "animate-spin" : ""}`}
              aria-hidden="true"
            />
            Atualizar
          </button>
        </div>
      </header>

      <section
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
        aria-label="Indicadores executivos"
      >
        <KpiCard
          label="Associados"
          value={totalAssociados}
          detail={`${activePercentage}% da base ativa`}
          icon={Users}
        />
        <KpiCard
          label="Beneficiários"
          value={resumo?.totalBeneficiariosPlano}
          detail={`${formatNumber(data?.totalDependentes)} dependentes cadastrados`}
          icon={HeartPulse}
        />
        <KpiCard
          label="Planos disponíveis"
          value={data?.totalPlanos}
          detail={`${formatNumber(data?.totalOperadoras)} operadoras`}
          icon={BriefcaseBusiness}
        />
        <KpiCard
          label="Fichas neste mês"
          value={resumo?.fichasEmitidasMesAtual}
          detail="Emissões no mês atual"
          icon={FileText}
        />
      </section>

      <section className="grid gap-5 lg:grid-cols-3" aria-label="Indicadores principais">
        <div className="lg:col-span-2">
          <ChartCard
            title="Associados por local de trabalho"
            subtitle="Distribuição por setor"
          >
            {loading && !resumo ? (
              <ChartSkeleton />
            ) : hasData(resumo?.associadosPorLocalDeTrabalho) ? (
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={resumo.associadosPorLocalDeTrabalho}
                    layout="vertical"
                    margin={{ top: 4, right: 24, bottom: 4, left: 8 }}
                  >
                    <CartesianGrid {...chartGrid} />
                    <XAxis
                      type="number"
                      axisLine={false}
                      tickLine={false}
                      tick={axisStyle}
                    />
                    <YAxis
                      type="category"
                      dataKey="label"
                      width={128}
                      axisLine={false}
                      tickLine={false}
                      tick={axisStyle}
                      tickFormatter={(value: string | number) =>
                        truncateLabel(String(value))
                      }
                    />
                    <Tooltip
                      content={<CustomChartTooltip total={totalAssociados ?? 0} />}
                      cursor={{ fill: "var(--bg-second)", radius: 8 }}
                    />
                    <Bar
                      dataKey="value"
                      name="Associados"
                      fill="var(--border)"
                      radius={[0, 8, 8, 0]}
                      maxBarSize={24}
                    >
                      <LabelList
                        dataKey="value"
                        position="right"
                        fill="var(--text)"
                        fontSize={11}
                        formatter={(value) => numberFormatter.format(Number(value))}
                      />
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <EmptyChart
                message="Nenhum local de trabalho cadastrado ainda"
                onRefresh={() => void refresh()}
              />
            )}
          </ChartCard>
        </div>

        <ChartCard
          title="Status dos associados"
          subtitle="Ativos e inativos"
        >
          {loading && !resumo ? (
            <ChartSkeleton />
          ) : hasData(resumo?.associadosPorStatus) ? (
            <>
              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={resumo.associadosPorStatus}
                      dataKey="value"
                      nameKey="label"
                      innerRadius={66}
                      outerRadius={88}
                      paddingAngle={3}
                      stroke="var(--surface)"
                      strokeWidth={3}
                      activeShape={{ outerRadius: 94 }}
                    >
                      {resumo.associadosPorStatus.map((entry) => {
                        const label = entry.label.toLocaleLowerCase("pt-BR");
                        const active =
                          label.includes("ativo") && !label.includes("inativo");
                        return (
                          <Cell
                            key={entry.label}
                            fill={active ? activeColor : inactiveColor}
                          />
                        );
                      })}
                      <Label
                        position="center"
                        content={({ viewBox }) => {
                          if (
                            !viewBox ||
                            !("cx" in viewBox) ||
                            !("cy" in viewBox)
                          ) {
                            return null;
                          }
                          return (
                            <text
                              x={viewBox.cx}
                              y={viewBox.cy}
                              textAnchor="middle"
                              dominantBaseline="central"
                            >
                              <tspan
                                x={viewBox.cx}
                                dy="-0.25em"
                                className="fill-(--text)"
                                fontSize="21"
                                fontWeight="700"
                              >
                                {numberFormatter.format(totalStatus)}
                              </tspan>
                              <tspan
                                x={viewBox.cx}
                                dy="1.7em"
                                className="fill-(--muted)"
                                fontSize="11"
                              >
                                associados
                              </tspan>
                            </text>
                          );
                        }}
                      />
                    </Pie>
                    <Tooltip
                      content={<CustomChartTooltip total={totalStatus} />}
                      cursor={false}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <StatusLegend
                items={resumo.associadosPorStatus}
                total={totalStatus}
              />
            </>
          ) : (
            <EmptyChart
              message="Nenhum status de associado disponível"
              onRefresh={() => void refresh()}
            />
          )}
        </ChartCard>
      </section>

      <section className="grid gap-5 lg:grid-cols-2" aria-label="Distribuições">
        <ChartCard
          title="Beneficiários por plano e operadora"
          subtitle="Distribuição nos planos ativos"
          action={
            <div className="flex flex-wrap gap-2 text-xs">
              <span className="rounded-full bg-(--bg-second) px-2.5 py-1 text-(--text)">
                Titulares {formatNumber(titularidadeSummary.titulares)}
              </span>
              <span className="rounded-full bg-(--bg) px-2.5 py-1 text-(--muted)">
                Dependentes {formatNumber(titularidadeSummary.dependentes)}
              </span>
            </div>
          }
        >
          {loading && !resumo ? (
            <ChartSkeleton />
          ) : hasData(resumo?.beneficiariosPorPlano) ? (
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={resumo.beneficiariosPorPlano}
                  margin={{ top: 12, right: 8, bottom: 24, left: -16 }}
                >
                  <CartesianGrid {...chartGrid} />
                  <XAxis
                    dataKey="label"
                    axisLine={false}
                    tickLine={false}
                    tick={axisStyle}
                    tickFormatter={(value: string | number) =>
                      truncateLabel(String(value))
                    }
                    interval={0}
                  />
                  <YAxis axisLine={false} tickLine={false} tick={axisStyle} />
                  <Tooltip
                    content={
                      <CustomChartTooltip
                        total={resumo.totalBeneficiariosPlano}
                      />
                    }
                    cursor={{ fill: "var(--bg-second)", radius: 8 }}
                  />
                  <Bar
                    dataKey="value"
                    name="Beneficiários"
                    radius={[7, 7, 0, 0]}
                    maxBarSize={42}
                  >
                    {resumo.beneficiariosPorPlano.map((entry, index) => (
                      <Cell
                        key={entry.label}
                        fill={categoryColors[index % categoryColors.length]}
                      />
                    ))}
                    <LabelList
                      dataKey="value"
                      position="top"
                      fill="var(--text)"
                      fontSize={11}
                      formatter={(value) => numberFormatter.format(Number(value))}
                    />
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <EmptyChart
              message="Nenhum beneficiário vinculado a um plano ainda"
              onRefresh={() => void refresh()}
            />
          )}
        </ChartCard>

        <ChartCard
          title="Distribuição por faixa etária"
          subtitle="Beneficiários por grupo de idade"
        >
          {loading && !resumo ? (
            <ChartSkeleton />
          ) : ageGroups.length ? (
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={ageGroups}
                  margin={{ top: 12, right: 8, bottom: 8, left: -16 }}
                >
                  <CartesianGrid {...chartGrid} />
                  <XAxis
                    dataKey="label"
                    axisLine={false}
                    tickLine={false}
                    tick={axisStyle}
                  />
                  <YAxis axisLine={false} tickLine={false} tick={axisStyle} />
                  <Tooltip
                    content={
                      <CustomChartTooltip
                        total={resumo?.totalBeneficiariosPlano ?? 0}
                      />
                    }
                    cursor={{ fill: "var(--bg-second)", radius: 8 }}
                  />
                  <Bar
                    dataKey="value"
                    name="Beneficiários"
                    fill="#256d85"
                    radius={[7, 7, 0, 0]}
                    maxBarSize={48}
                  >
                    <LabelList
                      dataKey="value"
                      position="top"
                      fill="var(--text)"
                      fontSize={11}
                      formatter={(value) => numberFormatter.format(Number(value))}
                    />
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <EmptyChart
              message="Nenhuma faixa etária disponível"
              onRefresh={() => void refresh()}
            />
          )}
        </ChartCard>
      </section>

      {monthlySeries.length ? (
        <ChartCard
          title="Evolução de adesões e fichas"
          subtitle="Série mensal disponível no sistema"
        >
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={monthlySeries}>
                <CartesianGrid {...chartGrid} />
                <XAxis
                  dataKey="mes"
                  axisLine={false}
                  tickLine={false}
                  tick={axisStyle}
                />
                <YAxis axisLine={false} tickLine={false} tick={axisStyle} />
                <Tooltip content={<CustomChartTooltip />} />
                <Legend />
                <Area
                  type="monotone"
                  dataKey="adesoes"
                  name="Adesões"
                  stroke="#0f4c5c"
                  fill="var(--bg-second-2)"
                  fillOpacity={0.45}
                />
                <Area
                  type="monotone"
                  dataKey="fichas"
                  name="Fichas"
                  stroke="#64748b"
                  fill="var(--bg-second)"
                  fillOpacity={0.65}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>
      ) : null}
    </div>
  );
}
