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

import { BarChart3, Target, Users, PieChart as PieIcon, Search, User, TrendingUp, FileText, CheckCircle2 } from "lucide-react";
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
    "#8B5CF6", // Purple (primary)
    "#EC4899", // Pink
    "#A855F7", // Purple variant
    "#F472B6", // Pink variant
    "#C084FC", // Light purple
    "#F9A8D4", // Light pink
    "#9333EA", // Deep purple
    "#DB2777", // Deep pink
    "#7C3AED", // Indigo purple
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
          {/* Header */}
          <div className="flex items-center justify-between">
            <div className="space-y-2">
              <div className="h-10 w-64 bg-muted animate-pulse rounded-md" />
              <div className="h-4 w-96 bg-muted animate-pulse rounded-md" />
            </div>
            <div className="h-10 w-32 bg-muted animate-pulse rounded-md" />
          </div>

          {/* KPI Cards */}
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <Card key={i}>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <div className="h-4 w-24 bg-muted animate-pulse rounded-md" />
                  <div className="h-4 w-4 bg-muted animate-pulse rounded-md" />
                </CardHeader>
                <CardContent>
                  <div className="h-8 w-32 bg-muted animate-pulse rounded-md mb-1" />
                  <div className="h-3 w-20 bg-muted animate-pulse rounded-md" />
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Charts Grid */}
          <div className="grid gap-4 md:grid-cols-2">
            <Card>
              <CardHeader>
                <div className="h-6 w-48 bg-muted animate-pulse rounded-md" />
                <div className="h-4 w-32 bg-muted animate-pulse rounded-md mt-2" />
              </CardHeader>
              <CardContent>
                <div className="h-64 w-full bg-muted animate-pulse rounded-md" />
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <div className="h-6 w-48 bg-muted animate-pulse rounded-md" />
                <div className="h-4 w-32 bg-muted animate-pulse rounded-md mt-2" />
              </CardHeader>
              <CardContent>
                <div className="h-64 w-full bg-muted animate-pulse rounded-md" />
              </CardContent>
            </Card>
          </div>

          {/* Table */}
          <Card>
            <CardHeader>
              <div className="h-6 w-48 bg-muted animate-pulse rounded-md" />
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                <div className="flex gap-4 pb-3 border-b">
                  <div className="h-4 w-1/4 bg-muted animate-pulse rounded-md" />
                  <div className="h-4 w-1/4 bg-muted animate-pulse rounded-md" />
                  <div className="h-4 w-1/4 bg-muted animate-pulse rounded-md" />
                  <div className="h-4 w-1/4 bg-muted animate-pulse rounded-md" />
                </div>
                {Array.from({ length: 5 }).map((_, i) => (
                  <div key={i} className="flex gap-4 py-3">
                    <div className="h-4 w-1/4 bg-muted animate-pulse rounded-md" />
                    <div className="h-4 w-1/4 bg-muted animate-pulse rounded-md" />
                    <div className="h-4 w-1/4 bg-muted animate-pulse rounded-md" />
                    <div className="h-4 w-1/4 bg-muted animate-pulse rounded-md" />
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      </PermissionProtectedRoute>
    );
  }

  return (
    <PermissionProtectedRoute requiredPermission="dashboard">
      <div className="flex-1 space-y-8 p-6 pt-6">
        {/* Header Section */}
        <div className="flex items-center justify-between space-y-2 relative">
          <div className="relative z-10">
            <div className="absolute -inset-4 bg-gradient-to-r from-purple-600/10 to-pink-600/10 rounded-3xl blur-2xl -z-10"></div>
            <h2 className="text-5xl font-bold tracking-tight bg-gradient-to-r from-purple-600 via-pink-600 to-purple-600 bg-clip-text text-transparent animate-gradient">
              Central de Relatórios
            </h2>
            <p className="text-gray-600 mt-3 text-lg font-medium">
              Análises detalhadas e insights de performance
            </p>
          </div>
          <div className="flex items-center gap-4 relative z-10">
            {role && (
              <Badge 
                variant="outline" 
                className="bg-gradient-to-r from-purple-50 to-pink-50 text-purple-700 border-purple-300/50 shadow-sm px-4 py-1.5 font-semibold"
              >
                Perfil: {role}
              </Badge>
            )}
            <Select value={period} onValueChange={setPeriod}>
              <SelectTrigger className="w-44 bg-white/80 backdrop-blur-sm border-purple-200/50 hover:border-purple-400 shadow-sm rounded-xl h-11 font-medium">
                <SelectValue placeholder="Período" />
              </SelectTrigger>
              <SelectContent className="rounded-xl border-purple-100">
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
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {kpis.map((k, index) => (
            <Card 
              key={k.title} 
              className="border-0 shadow-xl hover:shadow-2xl transition-all duration-500 transform hover:scale-[1.03] hover:-translate-y-1 bg-white/80 backdrop-blur-xl overflow-hidden relative group border border-purple-100/50"
            >
              {/* Animated Background Gradient */}
              <div className="absolute inset-0 bg-gradient-to-br from-purple-600/0 via-pink-600/0 to-purple-600/0 group-hover:from-purple-600/10 group-hover:via-pink-600/10 group-hover:to-purple-600/10 transition-all duration-500"></div>
              
              {/* Glow Effect */}
              <div className="absolute -inset-1 bg-gradient-to-r from-purple-600 to-pink-600 rounded-2xl opacity-0 group-hover:opacity-20 blur-xl transition-opacity duration-500 -z-10"></div>
              
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3 relative z-10 pt-6 px-6">
                <CardTitle className="text-sm font-bold text-gray-800 uppercase tracking-wide">{k.title}</CardTitle>
                <div className="p-3 rounded-xl bg-gradient-to-br from-purple-500 to-pink-500 group-hover:from-purple-600 group-hover:to-pink-600 transition-all duration-300 shadow-lg group-hover:shadow-purple-500/50 transform group-hover:rotate-6">
                  <BarChart3 className="h-5 w-5 text-white" />
                </div>
              </CardHeader>
              <CardContent className="relative z-10 px-6 pb-6">
                <div className="text-4xl font-extrabold bg-gradient-to-r from-purple-600 via-pink-600 to-purple-600 bg-clip-text text-transparent mb-2">
                  {k.value}
                </div>
                <p className="text-sm text-gray-600 font-medium">{k.hint}</p>
              </CardContent>
            </Card>
          ))}
        </div>

        <Tabs defaultValue="overview" className="space-y-6">
          <TabsList className="bg-white/80 backdrop-blur-sm border border-purple-100/50 shadow-lg rounded-xl p-1.5 h-12">
            <TabsTrigger 
              value="overview"
              className="rounded-lg px-6 font-semibold data-[state=active]:bg-gradient-to-r data-[state=active]:from-purple-600 data-[state=active]:to-pink-600 data-[state=active]:text-white data-[state=active]:shadow-lg transition-all duration-300"
            >
              Visão Geral
            </TabsTrigger>
            <TabsTrigger 
              value="team"
              className="rounded-lg px-6 font-semibold data-[state=active]:bg-gradient-to-r data-[state=active]:from-purple-600 data-[state=active]:to-pink-600 data-[state=active]:text-white data-[state=active]:shadow-lg transition-all duration-300"
            >
              Equipe
            </TabsTrigger>
            <TabsTrigger 
              value="leads"
              className="rounded-lg px-6 font-semibold data-[state=active]:bg-gradient-to-r data-[state=active]:from-purple-600 data-[state=active]:to-pink-600 data-[state=active]:text-white data-[state=active]:shadow-lg transition-all duration-300"
            >
              Leads
            </TabsTrigger>
            <TabsTrigger 
              value="proposals"
              className="rounded-lg px-6 font-semibold data-[state=active]:bg-gradient-to-r data-[state=active]:from-purple-600 data-[state=active]:to-pink-600 data-[state=active]:text-white data-[state=active]:shadow-lg transition-all duration-300"
            >
              Propostas
            </TabsTrigger>
          </TabsList>

          {/* Visão Geral */}
          <TabsContent value="overview" className="space-y-6">
            <div className="grid gap-6 md:grid-cols-2">
              {/* Série Temporal */}
              <Card className="border-0 shadow-xl bg-white/80 backdrop-blur-xl overflow-hidden relative group border border-purple-100/50">
                <div className="absolute inset-0 bg-gradient-to-br from-purple-600/5 to-pink-600/5 opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
                <CardHeader className="relative z-10 pb-4 bg-gradient-to-r from-purple-50/50 to-pink-50/50 border-b border-purple-100/50">
                  <CardTitle className="text-xl font-bold bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent">
                    Evolução (Leads, Propostas, Assinaturas)
                  </CardTitle>
                  <CardDescription className="text-gray-600 font-medium mt-1">
                    Distribuição diária no período
                  </CardDescription>
                </CardHeader>
                <CardContent className="h-80 relative z-10 pt-6">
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
              <Card className="border-0 shadow-xl bg-white/80 backdrop-blur-xl overflow-hidden relative group border border-purple-100/50">
                <div className="absolute inset-0 bg-gradient-to-br from-purple-600/5 to-pink-600/5 opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
                <CardHeader className="relative z-10 pb-4 bg-gradient-to-r from-purple-50/50 to-pink-50/50 border-b border-purple-100/50">
                  <CardTitle className="text-xl font-bold bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent">
                    Top Vendedores
                  </CardTitle>
                  <CardDescription className="text-gray-600 font-medium mt-1">
                    Por valor de contratos assinados
                  </CardDescription>
                </CardHeader>
                <CardContent className="relative z-10 pt-6">
                  <div className="space-y-3">
                    {(data?.topSellers || []).map((s: any, i: number) => (
                      <div
                        key={s.userId}
                        className="flex items-center justify-between p-4 border border-purple-100/50 rounded-xl bg-gradient-to-r from-white to-purple-50/30 hover:from-purple-50/50 hover:to-pink-50/50 transition-all duration-300 hover:shadow-md hover:scale-[1.02] group/item"
                      >
                        <div className="flex items-center gap-4">
                          <div className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold text-white shadow-lg ${
                              i === 0
                              ? "bg-gradient-to-br from-yellow-400 to-orange-500" 
                                : i === 1
                              ? "bg-gradient-to-br from-gray-300 to-gray-400"
                              : "bg-gradient-to-br from-amber-600 to-amber-700"
                          }`}>
                            {i + 1}º
                          </div>
                          <div>
                            <div className="font-bold text-gray-800">{s.name}</div>
                            <div className="text-xs text-gray-500 font-medium">
                              {s.email}
                            </div>
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="font-extrabold text-lg bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent">
                            {formatarMoedaBR(s.totalValue)}
                          </div>
                          <div className="text-xs text-gray-500 font-medium">
                            {s.count} contratos
                          </div>
                        </div>
                      </div>
                    ))}
                    {(!data?.topSellers || data.topSellers.length === 0) && (
                      <div className="text-center py-12">
                        <div className="w-20 h-20 mx-auto mb-4 rounded-full bg-gradient-to-br from-purple-100 to-pink-100 flex items-center justify-center">
                          <span className="text-4xl">📊</span>
                        </div>
                        <p className="text-gray-500 font-medium">Sem vendas no período</p>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Equipe (hierarquia) */}
          <TabsContent value="team" className="space-y-6">
            {(isAdmin || isDirector) && (
              <Card className="border-0 shadow-xl bg-white/80 backdrop-blur-xl overflow-hidden relative group border border-purple-100/50">
                <div className="absolute inset-0 bg-gradient-to-br from-purple-600/5 to-pink-600/5 opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
                <CardHeader className="relative z-10 pb-4 bg-gradient-to-r from-purple-50/50 to-pink-50/50 border-b border-purple-100/50">
                  <CardTitle className="text-xl font-bold bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent">
                    Leads por Gestor
                  </CardTitle>
                  <CardDescription className="text-gray-600 font-medium mt-1">
                    Total do gestor + consultores (período selecionado)
                  </CardDescription>
                </CardHeader>
                <CardContent className="relative z-10 pt-6">
                  <div className="h-80">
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
                  <div className="mt-8 space-y-6">
                    {(data?.managersBreakdown || []).map((m: any) => (
                      <div key={m.manager.id} className="border border-purple-100/50 rounded-2xl p-6 bg-gradient-to-br from-white to-purple-50/20 shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-[1.01]">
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
                                className="flex items-center justify-between border border-purple-100/50 rounded-xl p-4 bg-white/60 hover:bg-purple-50/30 transition-all duration-300 hover:shadow-md"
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
            <Card className="border-0 shadow-xl bg-white/80 backdrop-blur-xl overflow-hidden relative group border border-purple-100/50">
              <div className="absolute inset-0 bg-gradient-to-br from-purple-600/5 to-pink-600/5 opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
              
              <CardHeader className="relative z-10 pb-4 bg-gradient-to-r from-purple-50/50 to-pink-50/50 border-b border-purple-100/50">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <CardTitle className="text-xl font-bold bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent">
                      Resumo por Consultor
                    </CardTitle>
                    <CardDescription className="text-gray-600 font-medium mt-1">
                      Leads, Propostas e Assinaturas (escopo do seu perfil)
                    </CardDescription>
                  </div>
                </div>
                
                <div className="flex gap-3">
                  <div className="relative flex-1">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                    <input
                      type="text"
                      placeholder="Buscar por nome..."
                      value={searchName}
                      onChange={(e) => setSearchName(e.target.value)}
                      className="w-full pl-10 pr-4 py-2.5 text-sm border border-gray-200 rounded-lg focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 transition-all duration-200 bg-white/80 backdrop-blur-sm"
                    />
                  </div>

                  <Select value={filterRole} onValueChange={setFilterRole}>
                    <SelectTrigger className="w-48 border-gray-200 focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 bg-white/80 backdrop-blur-sm">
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
              </CardHeader>
              
              <CardContent className="relative z-10 pt-6">
                <div className="grid gap-4">
                  {(filteredConsultants || []).map((u: any, index: number) => (
                    <div
                      key={u.id}
                      className="group/item relative overflow-hidden border border-gray-200/50 rounded-xl p-4 cursor-pointer bg-white/60 backdrop-blur-sm hover:bg-gradient-to-r hover:from-purple-50/50 hover:to-pink-50/50 hover:border-purple-300/50 hover:shadow-lg transition-all duration-300 transform hover:-translate-y-0.5"
                      onClick={() => setSelectedMember(u)}
                      style={{ animationDelay: `${index * 50}ms` }}
                    >
                      <div className="absolute inset-0 bg-gradient-to-r from-purple-600/0 to-pink-600/0 group-hover/item:from-purple-600/5 group-hover/item:to-pink-600/5 transition-all duration-300"></div>
                      
                      <div className="relative flex items-center justify-between">
                        <div className="flex items-center gap-4 flex-1">
                          <div className="h-12 w-12 rounded-full bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center text-white font-bold text-lg shadow-lg group-hover/item:scale-110 transition-transform duration-300">
                            <User className="h-6 w-6" />
                          </div>
                          <div className="flex-1">
                            <div className="font-semibold text-gray-900 group-hover/item:text-purple-700 transition-colors duration-200">
                              {u.name}
                            </div>
                            <div className="text-xs text-gray-500 mt-0.5 flex items-center gap-1.5">
                              <span>{u.email}</span>
                              <span className="text-gray-300">•</span>
                              <span className="px-2 py-0.5 rounded-full bg-purple-100/50 text-purple-700 font-medium">
                                {u.position}
                              </span>
                            </div>
                          </div>
                        </div>
                        
                        <div className="grid grid-cols-3 gap-6 text-right">
                          <div className="px-4 py-2 rounded-lg bg-blue-50/50 group-hover/item:bg-blue-100/50 transition-colors duration-200">
                            <div className="flex items-center justify-end gap-1.5 text-blue-600 text-xs font-medium mb-1">
                              <TrendingUp className="h-3 w-3" />
                              Leads
                            </div>
                            <div className="text-xl font-bold text-blue-700 group-hover/item:scale-110 transition-transform duration-200">
                              {u.leads}
                            </div>
                          </div>
                          
                          <div className="px-4 py-2 rounded-lg bg-orange-50/50 group-hover/item:bg-orange-100/50 transition-colors duration-200">
                            <div className="flex items-center justify-end gap-1.5 text-orange-600 text-xs font-medium mb-1">
                              <FileText className="h-3 w-3" />
                              Propostas
                            </div>
                            <div className="text-xl font-bold text-orange-700 group-hover/item:scale-110 transition-transform duration-200">
                              {u.proposals}
                            </div>
                          </div>
                          
                          <div className="px-4 py-2 rounded-lg bg-green-50/50 group-hover/item:bg-green-100/50 transition-colors duration-200">
                            <div className="flex items-center justify-end gap-1.5 text-green-600 text-xs font-medium mb-1">
                              <CheckCircle2 className="h-3 w-3" />
                              Assinaturas
                            </div>
                            <div className="text-xl font-bold text-green-700 group-hover/item:scale-110 transition-transform duration-200">
                              {u.signed}
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                  
                  {(!data?.consultantsSummary ||
                    data.consultantsSummary.length === 0) && (
                    <div className="text-center py-12">
                      <div className="inline-flex items-center justify-center h-16 w-16 rounded-full bg-gray-100 mb-4">
                        <Users className="h-8 w-8 text-gray-400" />
                      </div>
                      <p className="text-sm font-medium text-gray-600">
                        Nenhum dado no período
                      </p>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Leads */}
          <TabsContent value="leads" className="space-y-6">
            <Card className="border-0 shadow-xl bg-white/80 backdrop-blur-xl overflow-hidden relative group border border-purple-100/50">
              <div className="absolute inset-0 bg-gradient-to-br from-purple-600/5 to-pink-600/5 opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
              <CardHeader className="relative z-10 pb-4 bg-gradient-to-r from-purple-50/50 to-pink-50/50 border-b border-purple-100/50">
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="text-xl font-bold bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent">
                      Leads por Status
                    </CardTitle>
                    <CardDescription className="text-gray-600 font-medium mt-1">
                      Distribuição de leads por status e evolução diária no período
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
                <CardContent className="relative z-10 py-12 text-center">
                  <div className="w-20 h-20 mx-auto mb-4 rounded-full bg-gradient-to-br from-purple-100 to-pink-100 flex items-center justify-center">
                    <span className="text-4xl">📊</span>
                  </div>
                  <p className="text-gray-500 font-medium">Nenhum lead no período selecionado.</p>
                </CardContent>
              ) : (
                <CardContent className="relative z-10 space-y-8 pt-6">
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
                          stroke="#8B5CF6"
                          fill="url(#leadsGradient)"
                          fillOpacity={0.3}
                        />
                        <defs>
                          <linearGradient id="leadsGradient" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="#8B5CF6" stopOpacity={0.4} />
                            <stop offset="100%" stopColor="#EC4899" stopOpacity={0.1} />
                          </linearGradient>
                        </defs>
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </CardContent>
              )}
            </Card>
          </TabsContent>

          {/* Propostas */}
          <TabsContent value="proposals" className="space-y-6">
            <Card className="border-0 shadow-xl bg-white/80 backdrop-blur-xl overflow-hidden relative group border border-purple-100/50">
              <div className="absolute inset-0 bg-gradient-to-br from-purple-600/5 to-pink-600/5 opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
              <CardHeader className="relative z-10 pb-4 bg-gradient-to-r from-purple-50/50 to-pink-50/50 border-b border-purple-100/50">
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="text-xl font-bold bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent">
                      Propostas por Estágio
                    </CardTitle>
                    <CardDescription className="text-gray-600 font-medium mt-1">
                      Distribuição por estágio e evolução diária de propostas/assinaturas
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
                <CardContent className="relative z-10 py-12 text-center">
                  <div className="w-20 h-20 mx-auto mb-4 rounded-full bg-gradient-to-br from-purple-100 to-pink-100 flex items-center justify-center">
                    <span className="text-4xl">📊</span>
                  </div>
                  <p className="text-gray-500 font-medium">Nenhuma proposta no período selecionado.</p>
                </CardContent>
              ) : (
                <CardContent className="relative z-10 space-y-8 pt-6">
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
