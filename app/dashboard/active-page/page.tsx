"use client";

import { useEffect, useState } from "react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { 
  RefreshCw, 
  Search, 
  Users, 
  BarChart3, 
  Send, 
  Calendar, 
  Clock, 
  CheckCircle2, 
  Hourglass, 
  XCircle, 
  Trash2, 
  Play, 
  Pause 
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

export default function ActiveCampaignsPage() {
  const [campaigns, setCampaigns] = useState<any[]>([]);
  console.log(campaigns, "campanhas");
  const [loading, setLoading] = useState(false);
  const [contacts, setContacts] = useState<any[]>([]);
  const [selectedCampaign, setSelectedCampaign] = useState<any | null>(null);
  const [search, setSearch] = useState("");
  const [expanded, setExpanded] = useState<string | null>(null);

  const loadActiveCampaigns = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/campaigns/active");
      const data = await res.json();
      if (data.status) setCampaigns(data.campaigns);
    } catch (err) {
      console.error("Erro:", err);
    } finally {
      setLoading(false);
    }
  };

  const loadCampaignMessages = async (campaignId: string, q = "") => {
    try {
      const url = q
        ? `/api/campaigns/${campaignId}/messages?q=${encodeURIComponent(q)}`
        : `/api/campaigns/${campaignId}/messages`;
      const res = await fetch(url);
      const data = await res.json();
      if (data.status) {
        setContacts(data.contacts); // 👈 agora API retorna {contacts: [...]}
      }
    } catch (err) {
      console.error("Erro ao buscar mensagens:", err);
    }
  };

  useEffect(() => {
    loadActiveCampaigns();
  }, []);

  return (
    <div className="flex-1 space-y-8 p-6 pt-6">
      {/* Header Section */}
      <div className="flex items-center justify-between space-y-2 relative">
        <div className="relative z-10">
          <div className="absolute -inset-4 bg-gradient-to-r from-blue-600/10 to-blue-500/10 rounded-3xl blur-2xl -z-10"></div>
          <h2 className="text-5xl font-bold tracking-tight bg-gradient-to-r from-blue-600 via-blue-500 to-blue-600 bg-clip-text text-transparent animate-gradient">
            Campanhas Ativas
          </h2>
          <p className="text-gray-600 mt-3 text-lg font-medium">
            Gerencie e monitore suas campanhas de envio
          </p>
        </div>
        <div className="flex items-center gap-4 relative z-10">
          <Button
          onClick={loadActiveCampaigns}
            className="bg-gradient-to-r from-blue-600 to-blue-500 hover:from-blue-700 hover:to-blue-700 text-white shadow-lg hover:shadow-blue-500/50 transition-all duration-300 rounded-xl px-6 h-11 font-semibold"
        >
            <RefreshCw className="h-4 w-4 mr-2" /> Atualizar
          </Button>
        </div>
      </div>

      {loading ? (
        <div className="space-y-4">
          {Array.from({ length: 5 }).map((_, i) => (
            <Card key={i}>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div className="h-6 w-48 bg-muted animate-pulse rounded-md" />
                  <div className="h-6 w-20 bg-muted animate-pulse rounded-full" />
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="h-4 w-full bg-muted animate-pulse rounded-md" />
                <div className="h-4 w-2/3 bg-muted animate-pulse rounded-md" />
                <div className="flex gap-2">
                  <div className="h-8 w-24 bg-muted animate-pulse rounded-md" />
                  <div className="h-8 w-24 bg-muted animate-pulse rounded-md" />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : campaigns.length === 0 ? (
        <Card className="border-0 shadow-xl bg-white/80 backdrop-blur-xl overflow-hidden relative border border-blue-100/50">
          <CardContent className="flex flex-col items-center justify-center py-20">
            <div className="p-6 rounded-full bg-gradient-to-br from-blue-100 to-blue-100 mb-4">
              <Send className="h-12 w-12 text-blue-600" />
            </div>
            <h3 className="text-xl font-bold text-gray-800 mb-2">Nenhuma campanha ativa</h3>
            <p className="text-gray-600 text-center max-w-md">
              Nenhuma campanha ativa no momento. Crie uma nova campanha para começar.
        </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {campaigns.map((c) => (
            <Card
              key={c.id}
              className="relative cursor-pointer border-0 shadow-xl hover:shadow-2xl transition-all duration-500 transform hover:scale-[1.03] hover:-translate-y-1 bg-white/80 backdrop-blur-xl overflow-hidden group border border-blue-100/50"
              onClick={() => {
                setSelectedCampaign(c);
                loadCampaignMessages(c.id);
              }}
            >
              {/* Animated Background Gradient */}
              <div className="absolute inset-0 bg-gradient-to-br from-blue-600/0 via-blue-500/0 to-blue-600/0 group-hover:from-blue-600/10 group-hover:via-blue-500/10 group-hover:to-blue-600/10 transition-all duration-500"></div>
              
              {/* Glow Effect */}
              <div className="absolute -inset-1 bg-gradient-to-r from-blue-600 to-blue-500 rounded-2xl opacity-0 group-hover:opacity-20 blur-xl transition-opacity duration-500 -z-10"></div>
              {/* Botões de ação no canto superior direito */}
              <div className="absolute top-4 right-4 flex gap-2 z-20">
                <Button
                  size="sm"
                  className="px-2 py-1.5 h-8 w-8 rounded-lg bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white shadow-md hover:shadow-red-500/50 transition-all duration-300"
                  onClick={async (e) => {
                    e.stopPropagation();
                    if (
                      !confirm("Tem certeza que deseja deletar esta campanha?")
                    )
                      return;

                    try {
                      const response = await fetch(`/api/campaigns/${c.id}/delete`, {
                        method: "DELETE",
                      });
                      const data = await response.json();
                      
                      if (data.status) {
                        loadActiveCampaigns();
                      } else {
                        alert(data.error || "Erro ao deletar campanha");
                      }
                    } catch (error) {
                      console.error("Erro ao deletar campanha:", error);
                      alert("Erro ao deletar campanha. Tente novamente.");
                    }
                  }}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>

                <Button
                  size="sm"
                  className="px-2 py-1.5 h-8 w-8 rounded-lg bg-gradient-to-r from-yellow-500 to-yellow-600 hover:from-yellow-600 hover:to-yellow-700 text-white shadow-md hover:shadow-yellow-500/50 transition-all duration-300"
                  onClick={async (e) => {
                    e.stopPropagation();
                    const newStatus =
                      c.status === "paused" ? "active" : "paused";
                    await fetch(`/api/campaigns/${c.id}/status`, {
                      method: "PUT",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({ status: newStatus }),
                    });
                    loadActiveCampaigns();
                  }}
                >
                  {c.status === "paused" ? (
                    <Play className="h-3.5 w-3.5" />
                  ) : (
                    <Pause className="h-3.5 w-3.5" />
                  )}
                </Button>
              </div>

              <CardHeader className="pb-4 relative z-10 pt-6 px-6">
                <div className="flex items-start justify-between gap-3 mb-4">
                  <div className="flex items-center gap-3 flex-1 min-w-0">
                    <div className="p-2.5 rounded-xl bg-gradient-to-br from-blue-500 to-blue-400 group-hover:from-blue-600 group-hover:to-blue-500 transition-all duration-300 shadow-lg group-hover:shadow-blue-500/50 transform group-hover:rotate-6 flex-shrink-0">
                      <Send className="h-5 w-5 text-white" />
                    </div>
                    <CardTitle className="text-lg font-bold text-gray-800 truncate">
                  {c.name}
                </CardTitle>
                  </div>
                </div>
                
                {/* Informações de Agendamento e Delay */}
                <div className="space-y-2">
                {c.scheduledAt && (
                    <div className="flex items-center gap-2 text-xs text-gray-600 bg-blue-50/50 rounded-lg px-3 py-2">
                      <Calendar className="h-3.5 w-3.5 text-blue-600 flex-shrink-0" />
                      <span className="font-medium">Agendada para:{" "}
                      <span className="text-gray-800">
                    {new Date(c.scheduledAt).toLocaleString("pt-BR", {
                      day: "2-digit",
                      month: "2-digit",
                      year: "numeric",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                      </span>
                      </span>
                    </div>
                )}
                  <div className="flex items-center gap-2 text-xs text-gray-600 bg-blue-50/50 rounded-lg px-3 py-2">
                    <Clock className="h-3.5 w-3.5 text-blue-600 flex-shrink-0" />
                    <span className="font-medium">Delay entre mensagens: <span className="text-gray-800 font-bold">{c.delay / 1000}s</span></span>
                  </div>
                </div>
              </CardHeader>

              <CardContent className="relative z-10 px-6 pb-6 pt-0">
                {/* Status Badges */}
                <div className="grid grid-cols-3 gap-1.5 mt-4">
                  <Badge
                    variant="outline"
                    className="flex flex-col items-center justify-center gap-0.5 bg-gradient-to-br from-green-50 to-emerald-50 text-green-700 border-green-200/80 shadow-sm font-semibold py-1.5 px-1.5 hover:shadow-md transition-all duration-200"
                  >
                    <CheckCircle2 className="h-3 w-3 text-green-600" />
                    <span className="text-[11px] font-bold leading-tight">{c.stats.sent}</span>
                    <span className="text-[9px] font-medium leading-tight">enviadas</span>
                  </Badge>

                  <Badge
                    variant="outline"
                    className="flex flex-col items-center justify-center gap-0.5 bg-gradient-to-br from-yellow-50 to-amber-50 text-yellow-700 border-yellow-200/80 shadow-sm font-semibold py-1.5 px-1.5 hover:shadow-md transition-all duration-200"
                  >
                    <Hourglass className="h-3 w-3 text-yellow-600" />
                    <span className="text-[11px] font-bold leading-tight">{c.stats.pending}</span>
                    <span className="text-[9px] font-medium leading-tight">pendentes</span>
                  </Badge>

                  <Badge
                    variant="outline"
                    className="flex flex-col items-center justify-center gap-0.5 bg-gradient-to-br from-red-50 to-rose-50 text-red-700 border-red-200/80 shadow-sm font-semibold py-1.5 px-1.5 hover:shadow-md transition-all duration-200"
                  >
                    <XCircle className="h-3 w-3 text-red-600" />
                    <span className="text-[11px] font-bold leading-tight">{c.stats.failed}</span>
                    <span className="text-[9px] font-medium leading-tight">falhas</span>
                  </Badge>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Modal com mensagens */}
      <Dialog
        open={!!selectedCampaign}
        onOpenChange={() => {
          setSelectedCampaign(null);
          setContacts([]);
          setSearch("");
          setExpanded(null);
        }}
      >
        <DialogContent className="max-w-3xl bg-white/95 backdrop-blur-xl border-blue-100/50 shadow-2xl">
          <DialogHeader className="pb-4">
            <DialogTitle className="text-2xl font-bold bg-gradient-to-r from-blue-600 via-blue-500 to-blue-600 bg-clip-text text-transparent">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-gradient-to-br from-blue-500 to-blue-400">
                  <Users className="h-5 w-5 text-white" />
                </div>
              Mensagens da campanha: {selectedCampaign?.name}
              </div>
            </DialogTitle>
          </DialogHeader>

          <div className="flex items-center gap-2 mb-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-blue-400" />
            <Input
              placeholder="Pesquisar por contato ou conteúdo..."
              value={search}
              onChange={(e) => {
                const q = e.target.value;
                setSearch(q);
                if (selectedCampaign) {
                  loadCampaignMessages(selectedCampaign.id, q);
                }
              }}
                className="pl-10 bg-white/80 border-blue-200/50 focus:border-blue-500 focus:ring-blue-500/20 rounded-xl"
            />
            </div>
          </div>

          {contacts.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12">
              <div className="p-4 rounded-full bg-gradient-to-br from-blue-100 to-blue-100 mb-3">
                <Users className="h-8 w-8 text-blue-600" />
              </div>
              <p className="text-sm text-gray-600 font-medium">
              Nenhum contato encontrado.
            </p>
            </div>
          ) : (
            <ul className="divide-y divide-blue-100/50 max-h-96 overflow-y-auto rounded-lg">
              {contacts.map((c) => (
                <li key={c.contact} className="py-3 hover:bg-blue-50/30 transition-colors duration-200 rounded-lg px-2">
                  <div
                    className="flex justify-between items-center cursor-pointer"
                    onClick={() =>
                      setExpanded(expanded === c.contact ? null : c.contact)
                    }
                  >
                    <p className="font-semibold text-gray-800">{c.contact}</p>
                    <Badge 
                      variant="outline"
                      className="bg-gradient-to-r from-blue-50 to-blue-50 text-blue-700 border-blue-200/50 font-semibold"
                    >
                      {c.messages.length} mensagens
                    </Badge>
                  </div>

                  {expanded === c.contact && (
                    <ul className="ml-4 mt-3 space-y-2 border-l-2 border-blue-200 pl-4">
                      {c.messages.map((msg: any) => (
                        <li key={msg.id} className="bg-white/80 border border-blue-100/50 p-3 rounded-lg shadow-sm hover:shadow-md transition-all duration-200">
                          <p className="text-sm text-gray-800 font-medium mb-1">{msg.text || "[mídia]"}</p>
                          <div className="flex items-center gap-2 text-xs text-gray-500">
                            <span>{new Date(msg.updatedAt).toLocaleString()}</span>
                            <span className="text-blue-600">•</span>
                            <Badge 
                              variant="outline" 
                              className={`text-[10px] px-2 py-0.5 ${
                                msg.status === "sent" 
                                  ? "bg-green-50 text-green-700 border-green-200" 
                                  : msg.status === "pending"
                                  ? "bg-yellow-50 text-yellow-700 border-yellow-200"
                                  : "bg-red-50 text-red-700 border-red-200"
                              }`}
                            >
                            {msg.status}
                            </Badge>
                          </div>
                          {msg.error && (
                            <p className="text-xs text-red-600 mt-2 font-medium bg-red-50 px-2 py-1 rounded">
                              Erro: {msg.error}
                            </p>
                          )}
                        </li>
                      ))}
                    </ul>
                  )}
                </li>
              ))}
            </ul>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
