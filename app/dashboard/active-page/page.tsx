"use client";

import { useEffect, useState } from "react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { RefreshCw, Search, Users } from "lucide-react";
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
    <div className="p-8 space-y-4">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold">📊 Campanhas Ativas</h2>
        <button
          className="flex items-center gap-2 px-3 py-1 border rounded"
          onClick={loadActiveCampaigns}
        >
          <RefreshCw className="h-4 w-4" /> Atualizar
        </button>
      </div>

      {loading ? (
        <p>Carregando...</p>
      ) : campaigns.length === 0 ? (
        <p className="text-muted-foreground">
          Nenhuma campanha ativa no momento.
        </p>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {campaigns.map((c) => (
            <Card
              key={c.id}
              className="relative cursor-pointer hover:shadow-lg transition-all duration-200 border border-gray-200 rounded-2xl"
              onClick={() => {
                setSelectedCampaign(c);
                loadCampaignMessages(c.id);
              }}
            >
              {/* Botões de ação no canto superior direito */}
              <div className="absolute top-3 right-3 flex gap-2 z-10">
                <Button
                  size="sm"
                  className="px-2 py-1 text-xs rounded-md bg-red-600 hover:bg-red-700 text-white shadow-sm"
                  onClick={async (e) => {
                    e.stopPropagation();
                    if (
                      !confirm("Tem certeza que deseja deletar esta campanha?")
                    )
                      return;

                    await fetch(`/api/campaigns/${c.id}/delete`, {
                      method: "DELETE",
                    });
                    loadActiveCampaigns();
                  }}
                >
                  🗑 Deletar
                </Button>

                <Button
                  size="sm"
                  className="px-2 py-1 text-xs rounded-md bg-yellow-500 hover:bg-yellow-600 text-white shadow-sm"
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
                  {c.status === "paused" ? "▶ Retomar" : "⏸ Pausar"}
                </Button>
              </div>

              <CardHeader className="pb-2">
                <CardTitle className="text-lg font-semibold text-gray-800">
                  {c.name}
                </CardTitle>
                {c.scheduledAt && (
                  <p className="text-xs text-gray-500 mt-1">
                    📅 Agendada para:{" "}
                    {new Date(c.scheduledAt).toLocaleString("pt-BR", {
                      day: "2-digit",
                      month: "2-digit",
                      year: "numeric",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </p>
                )}
              </CardHeader>

              <CardContent className="space-y-3">
                <p className="text-sm text-gray-600">
                  ⏱ Delay entre mensagens:{" "}
                  <span className="font-medium">{c.delay / 1000}s</span>
                </p>

                <div className="grid grid-cols-3 gap-2 mt-2">
                  <Badge
                    variant="outline"
                    className="flex items-center justify-center gap-1 bg-green-100 text-green-800 border-green-300"
                  >
                    ✅ {c.stats.sent} enviadas
                  </Badge>

                  <Badge
                    variant="outline"
                    className="flex items-center justify-center gap-1 bg-yellow-100 text-yellow-800 border-yellow-300"
                  >
                    ⏳ {c.stats.pending} pendentes
                  </Badge>

                  <Badge
                    variant="outline"
                    className="flex items-center justify-center gap-1 bg-red-100 text-red-800 border-red-300"
                  >
                    ❌ {c.stats.failed} falhas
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
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>
              <Users className="inline-block w-5 h-5 mr-2" />
              Mensagens da campanha: {selectedCampaign?.name}
            </DialogTitle>
          </DialogHeader>

          <div className="flex items-center gap-2 mb-3">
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
            />
            <Search className="h-4 w-4 text-muted-foreground" />
          </div>

          {contacts.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Nenhum contato encontrado.
            </p>
          ) : (
            <ul className="divide-y max-h-96 overflow-y-auto">
              {contacts.map((c) => (
                <li key={c.contact} className="py-2">
                  <div
                    className="flex justify-between items-center cursor-pointer"
                    onClick={() =>
                      setExpanded(expanded === c.contact ? null : c.contact)
                    }
                  >
                    <p className="font-medium">{c.contact}</p>
                    <Badge variant="secondary">
                      {c.messages.length} mensagens
                    </Badge>
                  </div>

                  {expanded === c.contact && (
                    <ul className="ml-4 mt-2 space-y-2">
                      {c.messages.map((msg: any) => (
                        <li key={msg.id} className="border p-2 rounded">
                          <p className="text-sm">{msg.text || "[mídia]"}</p>
                          <p className="text-xs text-muted-foreground">
                            {new Date(msg.updatedAt).toLocaleString()} -{" "}
                            {msg.status}
                          </p>
                          {msg.error && (
                            <p className="text-xs text-red-500">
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
