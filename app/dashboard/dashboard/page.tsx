"use client";

import { useEffect, useMemo, useState } from "react";
import { PermissionProtectedRoute } from "@/components/PermissionProtectedRoute";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useAuth } from "@/contexts/AuthContext";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

import { BarChart3, Target, Users, PieChart as PieIcon } from "lucide-react";
import {
  ResponsiveContainer,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  LineChart,
  Line,
  BarChart,
  Bar,
  PieChart as RechartsPieChart,
  Pie,
  Cell,
  AreaChart,
  Area,
} from "recharts";
function formatarMoedaBR(valor: number) {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(valor);
}
function formatarPorcentagem(valor: number) {
  return `${valor.toFixed(1)}%`;
}

export default function DashboardPage() {
  const { user } = useAuth();
  const [period, setPeriod] = useState("mes");
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<any>(null);
  const [searchName, setSearchName] = useState("");
  const [filterRole, setFilterRole] = useState("all");

  // Member modal (reaproveitado da sua tela)
  const [selectedMember, setSelectedMember] = useState<any>(null);
  const [memberStats, setMemberStats] = useState<any>(null);
  const [loadingMemberStats, setLoadingMemberStats] = useState(false);

  async function fetchAll() {
    if (!user?.email) return;
    try {
      setLoading(true);
      const res = await fetch(
        `/api/dashboard/hierarchy?userEmail=${encodeURIComponent(
          user.email
        )}&period=${period}`
      );
      const json = await res.json();
      if (json?.ok) setData(json.data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.email, period]);

  useEffect(() => {
    async function fetchMemberStats() {
      if (!selectedMember) return;
      setLoadingMemberStats(true);
      try {
        const res = await fetch(
          `/api/dashboard/member?id=${selectedMember.id}&period=${period}`
        );
        const json = await res.json();
        if (json?.ok) setMemberStats(json.data);
      } catch (e) {
        console.error(e);
      } finally {
        setLoadingMemberStats(false);
      }
    }
    fetchMemberStats();
  }, [selectedMember, period]);

  const role = data?.me?.position;
  const isAdmin = role === "Administrador";
  const isDirector = role === "Diretor";
  const isManager = role === "Gerente";
  const filteredConsultants = useMemo(() => {
    if (!data?.consultantsSummary) return [];
    return data.consultantsSummary.filter((u: any) => {
      const matchesName = u.name
        .toLowerCase()
        .includes(searchName.toLowerCase());
      const matchesRole =
        filterRole === "all" || u.position.toLowerCase() === filterRole;
      return matchesName && matchesRole;
    });
  }, [data?.consultantsSummary, searchName, filterRole]);
  const kpis = useMemo(() => {
    const t = data?.totals || {};
    return [
      {
        title: "Valor Total Assinado",
        value: formatarMoedaBR(t.totalSignedValue || 0),
        hint: `${t.signedContracts || 0} contratos`,
      },
      {
        title: "Total de Leads",
        value: `${t.totalLeads || 0}`,
        hint: `${t.totalProposals || 0} propostas criadas`,
      },
      {
        title: "Taxa de Conversão",
        value: formatarPorcentagem(t.conversionRate || 0),
        hint: `${t.signedContracts || 0} contratos assinados`,
      },
    ];
  }, [data]);
  const STATUS_COLORS = [
    "#3b82f6",
    "#22c55e",
    "#f59e0b",
    "#ef4444",
    "#8b5cf6",
    "#14b8a6",
    "#eab308",
    "#f97316",
    "#94a3b8",
  ];

  const leadsStats = useMemo(() => {
    const arr = data?.leadsByStatus || [];
    const total = arr.reduce((a: number, s: any) => a + (s?.count || 0), 0);

    // normaliza + % + cor fixa por índice
    const withPct = arr.map((s: any, i: number) => ({
      ...s,
      pct: total ? (s.count / total) * 100 : 0,
      color: STATUS_COLORS[i % STATUS_COLORS.length],
    }));

    // evolução só de leads (para a área)
    const evo = (data?.evolution || []).map((d: any) => ({
      date: d.date,
      leads: d.leads || 0,
    }));

    // média/dia (considerando pontos existentes)
    const days = evo.length || 1;
    const avgPerDay = days
      ? withPct.reduce((a: number, s: any) => a + s.count, 0) / days
      : 0;

    // status mais frequente
    const top = [...withPct].sort((a, b) => b.count - a.count)[0] || null;

    return { total, byStatus: withPct, evolution: evo, avgPerDay, top };
  }, [data?.leadsByStatus, data?.evolution]);

  const STAGE_COLORS = [
    "#10b981",
    "#6366f1",
    "#f97316",
    "#dc2626",
    "#06b6d4",
    "#84cc16",
    "#a855f7",
    "#f43f5e",
    "#0ea5e9",
  ];

  const proposalsStats = useMemo(() => {
    const arr = data?.proposalsByStage || [];
    const total = arr.reduce((a: number, s: any) => a + (s?.count || 0), 0);

    const withPct = arr.map((s: any, i: number) => ({
      ...s,
      pct: total ? (s.count / total) * 100 : 0,
      color: STAGE_COLORS[i % STAGE_COLORS.length],
    }));

    const evo = (data?.evolution || []).map((d: any) => ({
      date: d.date,
      proposals: d.proposals || 0,
      signed: d.signed || 0,
    }));

    const days = evo.length || 1;
    const avgPerDay = total ? total / days : 0;

    const signedFromTotals = data?.totals?.signedContracts || 0;
    const signedFromStage =
      arr.find((s: any) => s.stage === "assinatura")?.count ?? 0;

    const signed = Math.max(signedFromStage, signedFromTotals);
    const winRate = total ? (signed / total) * 100 : 0;

    const top = [...withPct].sort((a, b) => b.count - a.count)[0] || null;

    return {
      total,
      byStage: withPct,
      evolution: evo,
      avgPerDay,
      signed,
      winRate,
      top,
    };
  }, [data?.proposalsByStage, data?.evolution, data?.totals?.signedContracts]);

  if (loading) {
    return (
      <PermissionProtectedRoute requiredPermission="dashboard">
        <div className="flex-1 space-y-4 p-8 pt-6">
          <div className="flex items-center justify-center h-64">
            <div className="text-center">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
              <p className="mt-2 text-sm text-gray-600">
                Carregando dados do dashboard...
              </p>
            </div>
          </div>
        </div>
      </PermissionProtectedRoute>
    );
  }

  return (
    <PermissionProtectedRoute requiredPermission="dashboard">
      <div className="flex-1 space-y-4 p-8 pt-6">
        <div className="flex items-center justify-between space-y-2">
          <div>
            <h2 className="text-3xl font-bold tracking-tight">
              Central de Relatórios
            </h2>
            <p className="text-muted-foreground">
              Análises detalhadas e insights de performance
            </p>
          </div>
          <div className="flex items-center gap-3">
            {role && <Badge variant="outline">Perfil: {role}</Badge>}
            <Select value={period} onValueChange={setPeriod}>
              <SelectTrigger className="w-40">
                <SelectValue placeholder="Período" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="hoje">Hoje</SelectItem>
                <SelectItem value="semana">Esta Semana</SelectItem>
                <SelectItem value="mes">Este Mês</SelectItem>
                <SelectItem value="trimestre">Trimestre</SelectItem>
                <SelectItem value="ano">Este Ano</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* KPIs */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {kpis.map((k) => (
            <Card key={k.title}>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">{k.title}</CardTitle>
                <BarChart3 className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{k.value}</div>
                <p className="text-xs text-muted-foreground">{k.hint}</p>
              </CardContent>
            </Card>
          ))}
        </div>

        <Tabs defaultValue="overview" className="space-y-4">
          <TabsList>
            <TabsTrigger value="overview">Visão Geral</TabsTrigger>
            <TabsTrigger value="team">Equipe</TabsTrigger>
            <TabsTrigger value="leads">Leads</TabsTrigger>
            <TabsTrigger value="proposals">Propostas</TabsTrigger>
          </TabsList>

          {/* Visão Geral */}
          <TabsContent value="overview" className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2">
              {/* Série Temporal */}
              <Card>
                <CardHeader>
                  <CardTitle>
                    Evolução (Leads, Propostas, Assinaturas)
                  </CardTitle>
                  <CardDescription>
                    Distribuição diária no período
                  </CardDescription>
                </CardHeader>
                <CardContent className="h-72">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart
                      data={data?.evolution || []}
                      margin={{ top: 8, right: 16, left: 0, bottom: 8 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="date" tick={{ fontSize: 12 }} />
                      <YAxis tick={{ fontSize: 12 }} />
                      <Tooltip
                        formatter={(value, name) => {
                          if (name === "leads") return [value, "Leads"];
                          if (name === "proposals") return [value, "Propostas"];
                          if (name === "signed") return [value, "Assinaturas"];
                          return value;
                        }}
                        labelFormatter={(label) => `Data: ${label}`}
                      />
                      <Legend verticalAlign="top" height={36} />
                      <Line
                        type="monotone"
                        dataKey="leads"
                        stroke="#3b82f6"
                        name="Leads"
                        strokeWidth={2}
                      />
                      <Line
                        type="monotone"
                        dataKey="proposals"
                        stroke="#22c55e"
                        name="Propostas"
                        strokeWidth={2}
                      />
                      <Line
                        type="monotone"
                        dataKey="signed"
                        stroke="#f59e0b"
                        name="Assinaturas"
                        strokeWidth={2}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

              {/* Top Vendedores */}
              <Card>
                <CardHeader>
                  <CardTitle>Top Vendedores</CardTitle>
                  <CardDescription>
                    Por valor de contratos assinados
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {(data?.topSellers || []).map((s: any, i: number) => (
                      <div
                        key={s.userId}
                        className="flex items-center justify-between p-3 border rounded-lg"
                      >
                        <div className="flex items-center gap-3">
                          <Badge
                            variant={
                              i === 0
                                ? "default"
                                : i === 1
                                ? "secondary"
                                : "outline"
                            }
                          >
                            {i + 1}º
                          </Badge>
                          <div>
                            <div className="font-medium">{s.name}</div>
                            <div className="text-xs text-muted-foreground">
                              {s.email}
                            </div>
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="font-bold">
                            {formatarMoedaBR(s.totalValue)}
                          </div>
                          <div className="text-xs text-muted-foreground">
                            {s.count} contratos
                          </div>
                        </div>
                      </div>
                    ))}
                    {(!data?.topSellers || data.topSellers.length === 0) && (
                      <div className="text-center text-sm text-muted-foreground py-6">
                        Sem vendas no período
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Equipe (hierarquia) */}
          <TabsContent value="team" className="space-y-4">
            {(isAdmin || isDirector) && (
              <Card>
                <CardHeader>
                  <CardTitle>Leads por Gestor</CardTitle>
                  <CardDescription>
                    Total do gestor + consultores (período selecionado)
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="h-72">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={(data?.managersBreakdown || []).map((m: any) => ({
                          name: m.manager.name,
                          leads: m.totalLeads,
                          proposals: m.totalProposals,
                        }))}
                      >
                        <CartesianGrid strokeDasharray="3 3" vertical={false} />
                        <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                        <YAxis tick={{ fontSize: 12 }} />
                        <Tooltip />
                        <Bar dataKey="leads" name="Leads" />
                        <Bar dataKey="proposals" name="Propostas" />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>

                  {/* Tabela detalhada por gestor */}
                  <div className="mt-6 space-y-6">
                    {(data?.managersBreakdown || []).map((m: any) => (
                      <div key={m.manager.id} className="border rounded-xl p-4">
                        <div className="flex items-center justify-between mb-3">
                          <div>
                            <div className="font-semibold">
                              {m.manager.name}
                            </div>
                            <div className="text-xs text-muted-foreground">
                              {m.manager.email}
                            </div>
                          </div>
                          <div className="grid grid-cols-2 gap-6 text-sm text-right">
                            <div>
                              <div className="text-muted-foreground">
                                Leads (Gestor)
                              </div>
                              <div className="font-bold">{m.managerLeads}</div>
                            </div>
                            <div>
                              <div className="text-muted-foreground">
                                Propostas (Gestor)
                              </div>
                              <div className="font-bold">
                                {m.managerProposals}
                              </div>
                            </div>
                          </div>
                        </div>
                        <div className="mt-2">
                          <div className="text-sm font-medium mb-2">
                            Consultores do Gestor
                          </div>
                          <div className="grid md:grid-cols-2 gap-3">
                            {m.consultants.map((c: any) => (
                              <div
                                className="flex items-center justify-between border rounded-lg p-3"
                                key={c.id}
                              >
                                <div>
                                  <div className="font-medium">{c.name}</div>
                                  <div className="text-xs text-muted-foreground">
                                    {c.email}
                                  </div>
                                </div>
                                <div className="grid grid-cols-2 gap-6 text-right text-sm">
                                  <div>
                                    <div className="text-muted-foreground">
                                      Leads
                                    </div>
                                    <div className="font-semibold">
                                      {c.leads}
                                    </div>
                                  </div>
                                  <div>
                                    <div className="text-muted-foreground">
                                      Propostas
                                    </div>
                                    <div className="font-semibold">
                                      {c.proposals}
                                    </div>
                                  </div>
                                </div>
                              </div>
                            ))}
                            {m.consultants.length === 0 && (
                              <div className="text-sm text-muted-foreground">
                                Nenhum consultor associado
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Resumo por Consultor (escopo atual) */}
            <Card>
              <div className="flex gap-3 mb-4">
                <input
                  type="text"
                  placeholder="Buscar por nome..."
                  value={searchName}
                  onChange={(e) => setSearchName(e.target.value)}
                  className="border rounded px-3 py-2 text-sm flex-1"
                />

                <Select value={filterRole} onValueChange={setFilterRole}>
                  <SelectTrigger className="w-40">
                    <SelectValue placeholder="Filtrar por cargo" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todos</SelectItem>
                    <SelectItem value="administrador">Administrador</SelectItem>
                    <SelectItem value="diretor">Diretor</SelectItem>
                    <SelectItem value="gerente">Gerente</SelectItem>
                    <SelectItem value="consultor">Consultor</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <CardHeader>
                <CardTitle>Resumo por Consultor</CardTitle>
                <CardDescription>
                  Leads, Propostas e Assinaturas (escopo do seu perfil)
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid gap-3">
                  {(filteredConsultants || []).map((u: any) => (
                    <div
                      key={u.id}
                      className="flex items-center justify-between border rounded-lg p-3 cursor-pointer hover:bg-muted/50"
                      onClick={() => setSelectedMember(u)}
                    >
                      <div>
                        <div className="font-medium">{u.name}</div>
                        <div className="text-xs text-muted-foreground">
                          {u.email} • {u.position}
                        </div>
                      </div>
                      <div className="grid grid-cols-3 gap-8 text-right">
                        <div>
                          <div className="text-muted-foreground text-xs">
                            Leads
                          </div>
                          <div className="font-semibold">{u.leads}</div>
                        </div>
                        <div>
                          <div className="text-muted-foreground text-xs">
                            Propostas
                          </div>
                          <div className="font-semibold">{u.proposals}</div>
                        </div>
                        <div>
                          <div className="text-muted-foreground text-xs">
                            Assinaturas
                          </div>
                          <div className="font-semibold">{u.signed}</div>
                        </div>
                      </div>
                    </div>
                  ))}
                  {(!data?.consultantsSummary ||
                    data.consultantsSummary.length === 0) && (
                    <div className="text-center text-sm text-muted-foreground py-6">
                      Nenhum dado no período
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Leads */}
          <TabsContent value="leads" className="space-y-4">
            <Card>
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle>Leads por Status</CardTitle>
                    <CardDescription>
                      Distribuição de leads por status e evolução diária no
                      período
                    </CardDescription>
                  </div>
                  {/* KPIs rápidos da aba */}
                  <div className="grid grid-cols-3 gap-4">
                    <div className="text-right">
                      <div className="text-xs text-muted-foreground">Total</div>
                      <div className="text-xl font-bold">
                        {leadsStats.total}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-xs text-muted-foreground">
                        Média/dia
                      </div>
                      <div className="text-xl font-bold">
                        {leadsStats.avgPerDay.toFixed(1)}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-xs text-muted-foreground">
                        Status + comum
                      </div>
                      <div className="text-sm font-semibold truncate max-w-[180px]">
                        {leadsStats.top
                          ? `${leadsStats.top.label} (${leadsStats.top.count})`
                          : "—"}
                      </div>
                    </div>
                  </div>
                </div>
              </CardHeader>

              {/* Empty state */}
              {leadsStats.total === 0 ? (
                <CardContent className="py-10 text-center text-sm text-muted-foreground">
                  Nenhum lead no período selecionado.
                </CardContent>
              ) : (
                <CardContent className="space-y-8">
                  {/* Pizza + Lista */}
                  <div className="grid gap-6 md:grid-cols-2">
                    {/* Donut */}
                    <div className="h-72">
                      <ResponsiveContainer width="100%" height="100%">
                        <RechartsPieChart>
                          <Pie
                            data={leadsStats.byStatus}
                            dataKey="count"
                            nameKey="label"
                            cx="50%"
                            cy="50%"
                            outerRadius="70%"
                            innerRadius="45%"
                            isAnimationActive
                            labelLine={false}
                            label={({ percent, name }) =>
                              `${name} ${(percent * 100).toFixed(0)}%`
                            }
                          >
                            {leadsStats.byStatus.map((s: any, i: number) => (
                              <Cell key={`cell-${i}`} fill={s.color} />
                            ))}
                          </Pie>
                          <Tooltip
                            formatter={(value: any, _name, props: any) => [
                              value,
                              props?.payload?.label ?? "Status",
                            ]}
                          />
                          <Legend verticalAlign="bottom" height={36} />
                        </RechartsPieChart>
                      </ResponsiveContainer>
                    </div>

                    {/* Lista com barras e % */}
                    <div className="space-y-3">
                      {leadsStats.byStatus.map((s: any) => (
                        <div
                          key={s.status}
                          className="flex items-center justify-between gap-4"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <span
                              className="inline-block h-2 w-2 rounded-full"
                              style={{ backgroundColor: s.color }}
                            />
                            <span className="text-sm truncate">{s.label}</span>
                          </div>
                          <div className="flex items-center gap-2 w-2/3">
                            <div className="w-full h-2 bg-muted rounded">
                              <div
                                className="h-2 rounded"
                                style={{
                                  width: `${s.pct.toFixed(2)}%`,
                                  backgroundColor: s.color,
                                }}
                              />
                            </div>
                            <div className="text-xs tabular-nums text-muted-foreground w-20 text-right">
                              {s.count} ({s.pct.toFixed(0)}%)
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Evolução diária (somente leads) */}
                  <div className="h-72">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart
                        data={leadsStats.evolution}
                        margin={{ top: 8, right: 16, left: 0, bottom: 8 }}
                      >
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="date" tick={{ fontSize: 12 }} />
                        <YAxis tick={{ fontSize: 12 }} />
                        <Tooltip labelFormatter={(l) => `Data: ${l}`} />
                        <Legend />
                        <Area
                          type="monotone"
                          dataKey="leads"
                          name="Leads"
                          stroke="#3b82f6"
                          fill="#3b82f6"
                          fillOpacity={0.15}
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </CardContent>
              )}
            </Card>
          </TabsContent>

          {/* Propostas */}
          <TabsContent value="proposals" className="space-y-4">
            <Card>
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle>Propostas por Estágio</CardTitle>
                    <CardDescription>
                      Distribuição por estágio e evolução diária de
                      propostas/assinaturas
                    </CardDescription>
                  </div>

                  {/* KPIs rápidos */}
                  <div className="grid grid-cols-3 gap-4">
                    <div className="text-right">
                      <div className="text-xs text-muted-foreground">Total</div>
                      <div className="text-xl font-bold">
                        {proposalsStats.total}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-xs text-muted-foreground">
                        Média/dia
                      </div>
                      <div className="text-xl font-bold">
                        {proposalsStats.avgPerDay.toFixed(1)}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-xs text-muted-foreground">
                        Conversão
                      </div>
                      <div className="text-xl font-bold">
                        {formatarPorcentagem(proposalsStats.winRate || 0)}
                      </div>
                    </div>
                  </div>
                </div>
              </CardHeader>

              {/* Empty state */}
              {proposalsStats.total === 0 ? (
                <CardContent className="py-10 text-center text-sm text-muted-foreground">
                  Nenhuma proposta no período selecionado.
                </CardContent>
              ) : (
                <CardContent className="space-y-8">
                  {/* Donut + Lista */}
                  <div className="grid gap-6 md:grid-cols-2">
                    {/* Donut */}
                    <div className="h-72">
                      <ResponsiveContainer width="100%" height="100%">
                        <RechartsPieChart>
                          <Pie
                            data={proposalsStats.byStage}
                            dataKey="count"
                            nameKey="label"
                            cx="50%"
                            cy="50%"
                            outerRadius="70%"
                            innerRadius="45%"
                            isAnimationActive
                            labelLine={false}
                            label={({ percent, name }) =>
                              `${name} ${(percent * 100).toFixed(0)}%`
                            }
                          >
                            {proposalsStats.byStage.map((s: any, i: number) => (
                              <Cell key={`cell-prop-${i}`} fill={s.color} />
                            ))}
                          </Pie>
                          <Tooltip
                            formatter={(value: any, _name, props: any) => [
                              value,
                              props?.payload?.label ?? "Estágio",
                            ]}
                          />
                          <Legend verticalAlign="bottom" height={36} />
                        </RechartsPieChart>
                      </ResponsiveContainer>
                    </div>

                    {/* Lista com barras + % */}
                    <div className="space-y-3">
                      {proposalsStats.byStage.map((s: any) => (
                        <div
                          key={s.stage}
                          className="flex items-center justify-between gap-4"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <span
                              className="inline-block h-2 w-2 rounded-full"
                              style={{ backgroundColor: s.color }}
                            />
                            <span className="text-sm truncate">{s.label}</span>
                          </div>
                          <div className="flex items-center gap-2 w-2/3">
                            <div className="w-full h-2 bg-muted rounded">
                              <div
                                className="h-2 rounded"
                                style={{
                                  width: `${s.pct.toFixed(2)}%`,
                                  backgroundColor: s.color,
                                }}
                              />
                            </div>
                            <div className="text-xs tabular-nums text-muted-foreground w-24 text-right">
                              {s.count} ({s.pct.toFixed(0)}%)
                            </div>
                          </div>
                        </div>
                      ))}

                      {/* Destaques */}
                      <div className="mt-4 grid grid-cols-2 gap-4">
                        <div className="rounded-lg border p-3">
                          <div className="text-xs text-muted-foreground">
                            Assinadas
                          </div>
                          <div className="text-lg font-semibold">
                            {proposalsStats.signed}
                          </div>
                        </div>
                        <div className="rounded-lg border p-3">
                          <div className="text-xs text-muted-foreground">
                            Estágio + comum
                          </div>
                          <div className="text-sm font-semibold truncate">
                            {proposalsStats.top
                              ? `${proposalsStats.top.label} (${proposalsStats.top.count})`
                              : "—"}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Evolução diária: propostas x assinaturas */}
                  <div className="h-72">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart
                        data={proposalsStats.evolution}
                        margin={{ top: 8, right: 16, left: 0, bottom: 8 }}
                      >
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="date" tick={{ fontSize: 12 }} />
                        <YAxis tick={{ fontSize: 12 }} />
                        <Tooltip labelFormatter={(l) => `Data: ${l}`} />
                        <Legend />

                        <Area
                          type="monotone"
                          dataKey="proposals"
                          name="Propostas"
                          stroke="#6366f1"
                          fill="#6366f1"
                          fillOpacity={0.15}
                        />
                        <Area
                          type="monotone"
                          dataKey="signed"
                          name="Assinaturas"
                          stroke="#10b981"
                          fill="#10b981"
                          fillOpacity={0.15}
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </CardContent>
              )}
            </Card>
          </TabsContent>
        </Tabs>

        <Dialog
          open={!!selectedMember}
          onOpenChange={() => setSelectedMember(null)}
        >
          <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
            <DialogHeader>
              <div className="flex items-center justify-between">
                <DialogTitle>{selectedMember?.name}</DialogTitle>

                {/* filtro de período */}
                <Select value={period} onValueChange={setPeriod}>
                  <SelectTrigger className="w-40">
                    <SelectValue placeholder="Período" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="hoje">Hoje</SelectItem>
                    <SelectItem value="semana">Esta Semana</SelectItem>
                    <SelectItem value="mes">Este Mês</SelectItem>
                    <SelectItem value="trimestre">Trimestre</SelectItem>
                    <SelectItem value="ano">Este Ano</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </DialogHeader>

            {loadingMemberStats ? (
              <div className="text-center py-10">
                <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-blue-600 mx-auto"></div>
                <p className="mt-3 text-muted-foreground text-sm">
                  Carregando dados do consultor...
                </p>
              </div>
            ) : (
              memberStats && (
                <div className="space-y-8">
                  {/* KPIs */}
                  <div className="grid gap-4 md:grid-cols-3">
                    <Card>
                      <CardHeader>
                        <CardTitle className="text-sm">Leads</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="text-2xl font-bold">
                          {memberStats?.totals?.leads || 0}
                        </div>
                      </CardContent>
                    </Card>
                    <Card>
                      <CardHeader>
                        <CardTitle className="text-sm">Propostas</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="text-2xl font-bold">
                          {memberStats?.totals?.proposals || 0}
                        </div>
                      </CardContent>
                    </Card>
                    <Card>
                      <CardHeader>
                        <CardTitle className="text-sm">Assinaturas</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="text-2xl font-bold">
                          {memberStats?.totals?.signed || 0}
                        </div>
                      </CardContent>
                    </Card>
                  </div>

                  {/* Gráficos */}
                  <div className="grid md:grid-cols-2 gap-6">
                    <Card>
                      <CardHeader>
                        <CardTitle className="text-sm">
                          Leads por Status
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="h-64">
                        <ResponsiveContainer width="100%" height="100%">
                          <RechartsPieChart>
                            <Pie
                              data={memberStats?.leadsByStatus || []}
                              dataKey="count"
                              nameKey="label"
                              cx="50%"
                              cy="50%"
                              outerRadius="70%"
                              innerRadius="40%"
                              isAnimationActive
                              labelLine={false}
                              label={({ name, percent }) =>
                                `${name} ${(percent * 100).toFixed(0)}%`
                              }
                            >
                              {(memberStats?.leadsByStatus || []).map(
                                (_: any, i: number) => (
                                  <Cell
                                    key={`cell-lead-${i}`}
                                    fill={
                                      [
                                        "#3b82f6",
                                        "#22c55e",
                                        "#f59e0b",
                                        "#ef4444",
                                      ][i % 4]
                                    }
                                  />
                                )
                              )}
                            </Pie>
                            <Tooltip formatter={(v) => [v, "Qtd."]} />
                            <Legend verticalAlign="bottom" height={36} />
                          </RechartsPieChart>
                        </ResponsiveContainer>
                      </CardContent>
                    </Card>

                    {/* Pizza Propostas */}
                    <Card>
                      <CardHeader>
                        <CardTitle className="text-sm">
                          Propostas por Estágio
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="h-64">
                        <ResponsiveContainer width="100%" height="100%">
                          <RechartsPieChart>
                            <Pie
                              data={memberStats?.proposalsByStage || []}
                              dataKey="count"
                              nameKey="label"
                              cx="50%"
                              cy="50%"
                              outerRadius="70%"
                              innerRadius="40%"
                              isAnimationActive
                              labelLine={false}
                              label={({ name, percent }) =>
                                `${name} ${(percent * 100).toFixed(0)}%`
                              }
                            >
                              {(memberStats?.proposalsByStage || []).map(
                                (_: any, i: number) => (
                                  <Cell
                                    key={`cell-prop-${i}`}
                                    fill={
                                      [
                                        "#10b981",
                                        "#6366f1",
                                        "#f97316",
                                        "#dc2626",
                                      ][i % 4]
                                    }
                                  />
                                )
                              )}
                            </Pie>
                            <Tooltip formatter={(v) => [v, "Qtd."]} />
                            <Legend verticalAlign="bottom" height={36} />
                          </RechartsPieChart>
                        </ResponsiveContainer>
                      </CardContent>
                    </Card>
                  </div>

                  {/* Série Temporal Individual */}
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-sm">
                        Evolução no Período
                      </CardTitle>
                      <CardDescription>
                        Distribuição diária de leads, propostas e assinaturas
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="h-72">
                      <ResponsiveContainer width="100%" height="100%">
                        <LineChart data={memberStats?.evolution || []}>
                          <CartesianGrid strokeDasharray="3 3" />
                          <XAxis dataKey="date" tick={{ fontSize: 12 }} />
                          <YAxis tick={{ fontSize: 12 }} />
                          <Tooltip />
                          <Legend />
                          <Line
                            type="monotone"
                            dataKey="leads"
                            stroke="#3b82f6"
                            name="Leads"
                            strokeWidth={2}
                          />
                          <Line
                            type="monotone"
                            dataKey="proposals"
                            stroke="#22c55e"
                            name="Propostas"
                            strokeWidth={2}
                          />
                          <Line
                            type="monotone"
                            dataKey="signed"
                            stroke="#f59e0b"
                            name="Assinaturas"
                            strokeWidth={2}
                          />
                        </LineChart>
                      </ResponsiveContainer>
                    </CardContent>
                  </Card>
                </div>
              )
            )}
          </DialogContent>
        </Dialog>
      </div>
    </PermissionProtectedRoute>
  );
}
