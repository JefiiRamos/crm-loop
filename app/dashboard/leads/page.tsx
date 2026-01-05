"use client";

import React from "react";

import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Plus,
  Search,
  Filter,
  Phone,
  Mail,
  MessageCircle,
  Star,
  TrendingUp,
  Users,
  Upload,
  Calendar,
  Eye,
  Download,
  FileSpreadsheet,
  BarChart3,
  Video,
  Edit,
  Loader2,
  Trash2,
  GripVertical,
  X,
  AlertTriangle,
  ArrowRight,
  ArrowLeft,
} from "lucide-react";
import * as XLSX from "xlsx";
import { useSession } from "next-auth/react";
import { toast } from "react-toastify";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  PROPOSAL_STAGE_LABELS,
  LEAD_STATUS_LABELS,
} from "@/lib/dashboardScope";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

// Cores disponíveis para os pipelines
const availableColors = [
  { name: "Azul", value: "bg-blue-500" },
  { name: "Roxo", value: "bg-blue-500" },
  { name: "Amarelo", value: "bg-yellow-500" },
  { name: "Laranja", value: "bg-orange-500" },
  { name: "Verde", value: "bg-green-500" },
  { name: "Vermelho", value: "bg-red-500" },
  { name: "Vermelho Escuro", value: "bg-red-800" },
  { name: "Rosa", value: "bg-blue-500" },
  { name: "Índigo", value: "bg-indigo-500" },
  { name: "Ciano", value: "bg-cyan-500" },
];

// Função utilitária para formatar moeda brasileira
// Função para aplicar máscara de telefone brasileiro
const maskPhone = (value: string) => {
  // Remove tudo que não é dígito ou +
  let digits = value.replace(/[^\d+]/g, "");

  // Se começar com +, mantém o + e processa o resto
  const hasPlus = digits.startsWith("+");
  if (hasPlus) {
    digits = digits.slice(1);
  }

  // Se tiver código do país (55), separa
  let countryCode = "";
  let phoneNumber = digits;

  if (digits.length > 11 && digits.startsWith("55")) {
    countryCode = "55";
    phoneNumber = digits.slice(2);
  }

  // Limita a 11 dígitos (DDD + número)
  phoneNumber = phoneNumber.slice(0, 11);

  // Aplica máscara no número
  let formatted = phoneNumber;
  if (phoneNumber.length <= 10) {
    // Telefone fixo: (XX) XXXX-XXXX
    formatted = phoneNumber
      .replace(/^(\d{2})(\d)/, "($1) $2")
      .replace(/(\d{4})(\d)/, "$1-$2");
  } else {
    // Celular: (XX) XXXXX-XXXX
    formatted = phoneNumber
      .replace(/^(\d{2})(\d)/, "($1) $2")
      .replace(/(\d{5})(\d)/, "$1-$2");
  }

  // Monta o resultado final
  if (hasPlus && countryCode) {
    return `+${countryCode} ${formatted}`;
  } else if (hasPlus) {
    return `+${formatted}`;
  }

  return formatted;
};

function formatarMoedaBR(valor: string) {
  // Remove tudo que não for número
  let v = valor.replace(/\D/g, "");
  if (!v) return "";

  // Converte para número (tratando como centavos)
  const number = parseInt(v);
  if (isNaN(number)) return "";

  // Formata como moeda brasileira com centavos
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(number / 100);
}
interface LeadStat {
  label: string;
  value: string;
  change: string;
  icon: React.ComponentType<any>;
}

export default function LeadsPage() {
  // Estado inicial dos pipelines (será carregado do banco)
  const [pipelineColumns, setPipelineColumns] = useState<any[]>([]);
  const [loadingPipelines, setLoadingPipelines] = useState(true);

  // Estados para edição de pipelines
  const [showEditPipelinesModal, setShowEditPipelinesModal] = useState(false);
  const [editingPipelines, setEditingPipelines] = useState<any[]>([]);
  const [draggedPipeline, setDraggedPipeline] = useState<any>(null);
  const [savingPipelines, setSavingPipelines] = useState(false);
  const [pipelineToDelete, setPipelineToDelete] = useState<{
    id: string;
    title: string;
  } | null>(null);

  const [selectedLead, setSelectedLead] = useState<any>(null);
  const [showNewLead, setShowNewLead] = useState(false);
  const [selectedPipelineStatus, setSelectedPipelineStatus] = useState<
    string | null
  >(null);
  const [draggedItem, setDraggedItem] = useState<any>(null);
  const [leads, setLeads] = useState<any[]>([]);
  const [dbLeads, setDbLeads] = useState<any[]>([]);
  const [trashLeads, setTrashLeads] = useState<any[]>([]); // Leads na lixeira
  const [loadingLeads, setLoadingLeads] = useState(true);
  const [showScheduleMeeting, setShowScheduleMeeting] = useState(false);
  const [meetingForm, setMeetingForm] = useState({
    title: "",
    description: "",
    date: "",
    time: "",
    duration: "60",
    attendees: "",
  });
  const [googleConnected, setGoogleConnected] = useState(false);
  const [checkingGoogle, setCheckingGoogle] = useState(false);
  const [leadMeetings, setLeadMeetings] = useState<any[]>([]);
  const [loadingMeetings, setLoadingMeetings] = useState(false);
  const [leadsWithMeetings, setLeadsWithMeetings] = useState<Set<string>>(
    new Set()
  );

  // Estados para edição de comentário/observação
  const [editingCommentLeadId, setEditingCommentLeadId] = useState<
    string | null
  >(null);
  const [commentValue, setCommentValue] = useState<string>("");
  const [savingComment, setSavingComment] = useState<string | null>(null);

  // Log para verificar mudanças no estado dbLeads
  useEffect(() => {
    console.log("🔄 Estado dbLeads atualizado:", dbLeads.length, "leads");
    if (dbLeads.length > 0) {
      console.log(
        "📋 Primeiros 3 leads no estado:",
        dbLeads.slice(0, 3).map((l) => ({ name: l.name, status: l.status }))
      );
    }
  }, [dbLeads]);

  // Carregar reuniões quando a página carregar
  useEffect(() => {
    fetchAllMeetings();
  }, []);
  const [loading, setLoading] = useState(false);

  // Estados do formulário
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    ocupation: "",
    potentialValue: "",
    observations: "",
    product: "",
  });

  const [showUploadModal, setShowUploadModal] = useState(false);
  const [uploadingLead, setUploadingLead] = useState<any>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploadLoading, setUploadLoading] = useState(false);
  const [leadStats, setLeadStats] = useState<LeadStat[]>([
    { label: "Total de Leads", value: "0", change: "+0%", icon: Users },
    {
      label: "Taxa de Conversão",
      value: "0%",
      change: "+0%",
      icon: TrendingUp,
    },
  ]);

  useEffect(() => {
    if (dbLeads.length >= 0) {
      setLeadStats((prev) => [
        {
          ...prev[0],
          value: dbLeads.length.toString(), // ✅ número real de leads
        },
        leadStats[1], // mantém a taxa de conversão (pode calcular depois)
      ]);
    }
  }, [dbLeads]);
  // Estados para upload de contatos
  const [showContactsUploadModal, setShowContactsUploadModal] = useState(false);
  const [contactsFile, setContactsFile] = useState<File | null>(null);
  const [contactsUploadLoading, setContactsUploadLoading] = useState(false);
  const [uploadResults, setUploadResults] = useState<any>(null);

  // Estados para Excel Import/Export
  const [showExcelModal, setShowExcelModal] = useState(false);
  const [excelFile, setExcelFile] = useState<File | null>(null);
  const [excelUploadLoading, setExcelUploadLoading] = useState(false);
  const [excelResults, setExcelResults] = useState<any>(null);

  // Estados para follow-up
  const [showFollowUpModal, setShowFollowUpModal] = useState(false);
  const [followUpData, setFollowUpData] = useState({
    observation: "",
    type: "ligacao",
    date: new Date().toISOString().slice(0, 16),
    dateNextContact: "",
  });
  const [pendingStatusChange, setPendingStatusChange] = useState<{
    lead: any;
    targetStatus: string;
  } | null>(null);
  // Adicionar estados para histórico e próximo contato
  const [followUpHistory, setFollowUpHistory] = useState<any[]>([]);

  // Adicionar estado para histórico de follow-ups do lead selecionado
  const [leadDetailsFollowUpHistory, setLeadDetailsFollowUpHistory] = useState<
    any[]
  >([]);

  // [NOVOS ESTADOS PARA AÇÕES DOS BOTÕES]
  const [showScheduleModal, setShowScheduleModal] = useState(false);
  const [scheduleData, setScheduleData] = useState({
    title: "",
    description: "",
    date: "",
    time: "",
    type: "reuniao" as "reuniao" | "ligacao" | "apresentacao",
  });

  // [ESTADOS PARA DETALHES COMPLETOS]
  const [showFullDetailsModal, setShowFullDetailsModal] = useState(false);
  const [fullDetailsData, setFullDetailsData] = useState<any>(null);
  const [loadingFullDetails, setLoadingFullDetails] = useState(false);

  // [ESTADOS PARA EDIÇÃO]
  const [isEditingLead, setIsEditingLead] = useState(false);
  const [editingLead, setEditingLead] = useState<any>(null);
  const [savingLead, setSavingLead] = useState(false);
  const [leadProposals, setLeadProposals] = useState<any[]>([]);
  const [updatingProposalStage, setUpdatingProposalStage] = useState<
    string | null
  >(null);
  const [leadProposalsMap, setLeadProposalsMap] = useState<
    Record<string, any[]>
  >({});
  const [expandedLeadProposals, setExpandedLeadProposals] = useState<
    Set<string>
  >(new Set());

  const { data: session, status } = useSession();
  const user = session?.user;
  const isLoading = status === "loading";

  // Log para verificar o estado do usuário
  useEffect(() => {
    console.log("👤 Estado do usuário:", { user, isLoading });
  }, [user, isLoading]);

  // [FUNÇÕES PARA AÇÕES DOS BOTÕES]
  const handlePhoneCall = (
    phone: string,
    clientName: string,
    leadId?: string
  ) => {
    if (phone) {
      // Remove caracteres especiais do telefone para o link tel:
      const cleanPhone = phone.replace(/[^\d+]/g, "");
      window.open(`tel:${cleanPhone}`, "_self");

      // Registrar a tentativa de ligação como follow-up automaticamente
      if (leadId) {
        fetch(`/api/leads/${leadId}/followups`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            observation: `Ligação realizada para ${clientName} - ${phone}`,
            type: "ligacao",
            date: new Date().toISOString(),
            dateNextContact: "",
            userEmail: user?.email,
          }),
        }).catch(console.error);
      }
    } else {
      toast.warning("Número de telefone não disponível");
    }
  };

  const handleSendEmail = (
    email: string,
    clientName: string,
    leadId?: string
  ) => {
    if (email) {
      const subject = encodeURIComponent(
        `Contato sobre oportunidade de negócio`
      );
      const body = encodeURIComponent(
        `Olá ${clientName},\n\nEspero que esteja bem!\n\nEstou entrando em contato para conversarmos sobre uma oportunidade que pode ser do seu interesse.\n\nGostaria de agendar uma conversa para apresentar nossa proposta e esclarecer suas dúvidas.\n\nFico à disposição.\n\nAtenciosamente,\n${
          user?.name || "Equipe"
        }`
      );

      window.open(`mailto:${email}?subject=${subject}&body=${body}`, "_self");

      // Registrar o envio de email como follow-up
      if (leadId) {
        fetch(`/api/leads/${leadId}/followups`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            observation: `E-mail enviado para ${clientName} - ${email}`,
            type: "email",
            date: new Date().toISOString(),
            dateNextContact: "",
            userEmail: user?.email,
          }),
        }).catch(console.error);
      }
    } else {
      toast.warning("E-mail não disponível");
    }
  };

  const handleWhatsApp = (
    phone: string,
    clientName: string,
    leadId?: string
  ) => {
    if (phone) {
      // Remove caracteres especiais do telefone
      const cleanPhone = phone.replace(/[^\d]/g, "");
      const message = encodeURIComponent(
        `Olá ${clientName}! Tudo bem?\n\nEstou entrando em contato para conversarmos sobre uma oportunidade que pode ser do seu interesse.\n\nPodemos agendar uma conversa rápida para eu apresentar nossa proposta?\n\nAguardo seu retorno!`
      );

      window.open(`https://wa.me/${cleanPhone}?text=${message}`, "_blank");

      // Registrar o envio de WhatsApp como follow-up
      if (leadId) {
        fetch(`/api/leads/${leadId}/followups`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            observation: `WhatsApp enviado para ${clientName} - ${phone}`,
            type: "whatsapp",
            date: new Date().toISOString(),
            dateNextContact: "",
            userEmail: user?.email,
          }),
        }).catch(console.error);
      }
    } else {
      alert("Número de telefone não disponível");
    }
  };

  const handleDeleteLead = async (leadId: string, leadName: string) => {
    if (
      !confirm(
        `Tem certeza que deseja mover o lead "${leadName}" para a lixeira?`
      )
    ) {
      return;
    }

    try {
      const response = await fetch(`/api/leads?id=${leadId}`, {
        method: "DELETE",
      });

      if (response.ok) {
        const result = await response.json();
        // Remover o lead da lista local
        setDbLeads((prevLeads) =>
          prevLeads.filter((lead) => lead.id !== leadId)
        );
        // Recarregar leads da lixeira
        await fetchTrashLeads();
        // Recarregar leads normais
        await fetchLeads();
        toast.success("Lead movido para a lixeira com sucesso!");
      } else {
        const error = await response.json();
        toast.error(error.error || "Erro ao deletar lead");
      }
    } catch (error) {
      console.error("Erro ao deletar lead:", error);
      toast.error("Erro ao deletar lead");
    }
  };

  // Buscar leads da lixeira
  const fetchTrashLeads = async () => {
    if (!user?.email || !user?.role) return;

    try {
      const response = await fetch(
        `/api/leads/trash?userEmail=${encodeURIComponent(
          user.email
        )}&userRole=${encodeURIComponent(user.role)}`
      );

      if (response.ok) {
        const data = await response.json();
        setTrashLeads(data || []);
      }
    } catch (error) {
      console.error("Erro ao buscar leads da lixeira:", error);
    }
  };

  const handleScheduleMeetingOld = (lead: any) => {
    setScheduleData({
      title: `Reunião - ${lead.name}`,
      description: `Reunião com ${lead.name} sobre oportunidade de negócio`,
      date: "",
      time: "",
      type: "reuniao",
    });
    setShowScheduleModal(true);
  };

  const handleSaveSchedule = async () => {
    if (!scheduleData.date || !scheduleData.time || !scheduleData.title) {
      toast.warning("Preencha todos os campos obrigatórios");
      return;
    }

    try {
      const eventDateTime = new Date(
        `${scheduleData.date}T${scheduleData.time}`
      );

      // Criar evento no Google Calendar
      const response = await fetch("/api/google/create-event", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: scheduleData.title,
          description: scheduleData.description,
          start: eventDateTime.toISOString(),
          end: new Date(eventDateTime.getTime() + 60 * 60 * 1000).toISOString(), // 1 hora de duração
          attendees: selectedLead?.email ? [selectedLead.email] : [],
          userEmail: user?.email,
        }),
      });

      if (response.ok) {
        const event = await response.json();

        // Registrar agendamento como follow-up
        if (selectedLead?.id) {
          await fetch(`/api/leads/${selectedLead.id}/followups`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              observation: `${
                scheduleData.type === "reuniao"
                  ? "Reunião"
                  : scheduleData.type === "ligacao"
                  ? "Ligação"
                  : "Apresentação"
              } agendada: ${
                scheduleData.title
              } para ${eventDateTime.toLocaleString()}`,
              type: scheduleData.type,
              date: new Date().toISOString(),
              dateNextContact: eventDateTime.toISOString(),
              userEmail: user?.email,
            }),
          });
        }

        toast.success("Evento criado com sucesso no Google Calendar! 📅");
        setShowScheduleModal(false);
        setScheduleData({
          title: "",
          description: "",
          date: "",
          time: "",
          type: "reuniao",
        });
      } else {
        const error = await response.json();
        toast.error(
          `Erro ao criar evento: ${error.error || "Erro desconhecido"}`
        );
      }
    } catch (error) {
      console.error("Erro ao agendar:", error);
      toast.error("Erro ao criar agendamento. Tente novamente.");
    }
  };

  const checkGoogleConnection = async () => {
    setCheckingGoogle(true);
    try {
      const response = await fetch("/api/leads/check-google-connection");
      const data = await response.json();
      setGoogleConnected(data.isConnected);

      if (!data.isConnected) {
        toast.warning(
          "Você precisa conectar sua conta Google primeiro. Redirecionando para a página de agenda..."
        );
        window.open("/agenda", "_blank");
        setShowScheduleMeeting(false);
      }
    } catch (error) {
      console.error("Erro ao verificar conexão Google:", error);
      toast.error("Erro ao verificar conexão Google");
    } finally {
      setCheckingGoogle(false);
    }
  };

  const fetchLeadMeetings = async (leadId: string) => {
    setLoadingMeetings(true);
    try {
      const response = await fetch(`/api/leads/meetings?leadId=${leadId}`);
      const data = await response.json();

      if (response.ok) {
        setLeadMeetings(data.meetings || []);
      } else {
        console.error("Erro ao buscar reuniões:", data.error);
        setLeadMeetings([]);
      }
    } catch (error) {
      console.error("Erro ao buscar reuniões:", error);
      setLeadMeetings([]);
    } finally {
      setLoadingMeetings(false);
    }
  };

  const fetchAllMeetings = async () => {
    try {
      const response = await fetch("/api/leads/meetings");
      const data = await response.json();

      if (response.ok) {
        const meetings = data.meetings || [];
        const leadIdsWithMeetings = new Set(
          meetings
            .map((meeting: any) => meeting.leadId)
            .filter(Boolean) as string[]
        );
        setLeadsWithMeetings(leadIdsWithMeetings);
      }
    } catch (error) {
      console.error("Erro ao buscar todas as reuniões:", error);
    }
  };

  const handleScheduleMeeting = async () => {
    if (!selectedLead) return;

    setLoading(true);
    try {
      const startDateTime = new Date(`${meetingForm.date}T${meetingForm.time}`);
      const endDateTime = new Date(
        startDateTime.getTime() + parseInt(meetingForm.duration) * 60000
      );

      const response = await fetch("/api/leads/schedule-meeting", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          leadId: selectedLead.id,
          title: meetingForm.title,
          description: meetingForm.description,
          startDateTime: startDateTime.toISOString(),
          endDateTime: endDateTime.toISOString(),
          duration: parseInt(meetingForm.duration),
          attendees: meetingForm.attendees
            .split(",")
            .map((email) => email.trim())
            .filter((email) => email),
        }),
      });

      if (response.ok) {
        const data = await response.json();
        const meetLink = data.meeting.meetLink;
        const eventUrl = data.meeting.eventUrl;

        // Mostrar modal com informações da reunião
        const confirmMessage =
          `Reunião agendada com sucesso!\n\n` +
          `📅 Título: ${data.meeting.title}\n` +
          `⏰ Data/Hora: ${new Date(data.meeting.startTime).toLocaleString(
            "pt-BR"
          )}\n` +
          `🔗 Link do Google Meet: ${meetLink}\n\n` +
          `Deseja abrir o link do Google Meet agora?`;

        if (confirm(confirmMessage)) {
          window.open(meetLink, "_blank");
        }

        // Opcional: abrir o evento no Google Calendar
        if (confirm("Deseja abrir o evento no Google Calendar?")) {
          window.open(eventUrl, "_blank");
        }

        setShowScheduleMeeting(false);
        setMeetingForm({
          title: "",
          description: "",
          date: "",
          time: "",
          duration: "60",
          attendees: "",
        });

        // Recarregar reuniões do lead e todas as reuniões
        fetchLeadMeetings(selectedLead.id);
        fetchAllMeetings();
      } else {
        const error = await response.json();
        toast.error(`Erro ao agendar reunião: ${error.error}`);
      }
    } catch (error) {
      console.error("Erro:", error);
      toast.error("Erro ao agendar reunião");
    } finally {
      setLoading(false);
    }
  };

  const getScoreColor = (score: number) => {
    if (score >= 80) return "text-green-600 bg-green-50";
    if (score >= 60) return "text-yellow-600 bg-yellow-50";
    return "text-red-600 bg-red-50";
  };

  const getTagColor = (tag: string) => {
    const colors = {
      Quente: "bg-red-100 text-red-800",
      Morno: "bg-yellow-100 text-yellow-800",
      Frio: "bg-blue-100 text-blue-800",
      Premium: "bg-blue-100 text-blue-800",
      Auto: "bg-green-100 text-green-800",
      Moto: "bg-orange-100 text-orange-800",
      Imóvel: "bg-indigo-100 text-indigo-800",
      Financiamento: "bg-cyan-100 text-cyan-800",
      Múltiplos: "bg-blue-100 text-blue-800",
      "Consórcio Auto": "bg-emerald-100 text-emerald-800",
      "Consórcio Moto": "bg-amber-100 text-amber-800",
    };
    return colors[tag as keyof typeof colors] || "bg-gray-100 text-gray-800";
  };

  const handleDragStart = (e: React.DragEvent, lead: any) => {
    setDraggedItem(lead);
    e.dataTransfer.effectAllowed = "move";
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
  };

  const handleDrop = async (e: React.DragEvent, targetStatus: string) => {
    e.preventDefault();
    if (draggedItem && draggedItem.status !== targetStatus) {
      const isDbLead = dbLeads.some((lead) => lead.id === draggedItem.id);
      if (isDbLead) {
        // Se for para a fase 'proposta', abrir modal de upload de proposta
        if (targetStatus === "proposta") {
          setUploadingLead(draggedItem);
          setShowUploadModal(true);
          setDraggedItem(null);
          return; // Não atualiza o status até o upload ser concluído
        }
        // Antes de atualizar, abrir modal de follow-up
        setPendingStatusChange({ lead: draggedItem, targetStatus });
        setShowFollowUpModal(true);
        setDraggedItem(null);
        return;
      } else {
        setLeads((prevLeads) =>
          prevLeads.map((lead) =>
            lead.id === draggedItem.id
              ? { ...lead, status: targetStatus }
              : lead
          )
        );
      }
      console.log(`Movendo ${draggedItem.name} para ${targetStatus}`);
    }
    setDraggedItem(null);
  };

  const handleDragEnd = () => {
    setDraggedItem(null);
  };

  // Função para avançar/retroceder etapa de lead
  const handleMoveStage = (lead: any, direction: "next" | "prev") => {
    const currentStatus = lead.status || "novos_leads";
    const currentIndex = pipelineColumns.findIndex(
      (col) => col.id === currentStatus
    );
    if (currentIndex === -1) return;

    let targetIndex;
    if (direction === "next") {
      targetIndex = Math.min(currentIndex + 1, pipelineColumns.length - 1);
    } else {
      targetIndex = Math.max(currentIndex - 1, 0);
    }

    const targetStatus = pipelineColumns[targetIndex].id;
    if (targetStatus === currentStatus) return;

    const isDbLead = dbLeads.some((l) => l.id === lead.id);
    if (isDbLead) {
      // Se for para a fase 'proposta', abrir modal de upload de proposta
      if (targetStatus === "proposta") {
        setUploadingLead(lead);
        setShowUploadModal(true);
        return;
      }
      // Para outras fases, abrir modal de follow-up
      setPendingStatusChange({ lead, targetStatus });
      setShowFollowUpModal(true);
    } else {
      setLeads((prevLeads) =>
        prevLeads.map((l) =>
          l.id === lead.id ? { ...l, status: targetStatus } : l
        )
      );
    }
  };

  // Função para criar proposta automaticamente quando lead é movido para fase "proposta"
  const createProposalForLead = async (lead: any) => {
    try {
      // Verificar se já existe uma proposta para este lead
      const response = await fetch("/api/proposals");
      if (response.ok) {
        const existingProposals = await response.json();
        const hasProposal = existingProposals.some(
          (proposal: any) => proposal.leadId === lead.id
        );

        if (hasProposal) {
          console.log(`Proposta já existe para o lead ${lead.name}`);
          return;
        }
      }

      // Criar nova proposta
      const proposalData = {
        title: `${
          lead.product === "home_equity"
            ? "Home Equity"
            : lead.product === "consorcio"
            ? "Consórcio"
            : "Proposta"
        } - ${lead.name}`,
        client: lead.name,
        company: lead.ocupation || "Não informado",
        value: lead.potentialValue || "Não informado",
        stage: "pendente_envio", // Primeira fase do pipeline de propostas
        priority: "medium",
        description: `Proposta criada automaticamente para o lead ${lead.name}`,
        phone: lead.phone,
        email: lead.email,
        leadId: lead.id,
      };

      const createResponse = await fetch("/api/proposals", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(proposalData),
      });

      if (createResponse.ok) {
        const newProposal = await createResponse.json();
        console.log(
          `Proposta criada automaticamente para ${lead.name}:`,
          newProposal
        );
        toast.success(`Proposta criada automaticamente para ${lead.name}! 📄`);
      } else {
        const error = await createResponse.json();
        console.error("Erro ao criar proposta:", error);
      }
    } catch (error) {
      console.error("Erro ao criar proposta automaticamente:", error);
    }
  };

  // Função para salvar follow-up e atualizar status
  const handleSaveFollowUp = async () => {
    if (!pendingStatusChange) return;
    if (!followUpData.observation.trim()) {
      toast.warning("Observação é obrigatória!");
      return;
    }
    setShowFollowUpModal(false);
    setLoading(true);
    try {
      await fetch("/api/leads", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: pendingStatusChange.lead.id,
          status: pendingStatusChange.targetStatus,
          followUp: {
            observation: followUpData.observation,
            type: followUpData.type,
            date: followUpData.date,
            dateNextContact: followUpData.dateNextContact,
            userEmail: user?.email,
          },
        }),
      });
      setDbLeads((prevDbLeads) =>
        prevDbLeads.map((lead) =>
          lead.id === pendingStatusChange.lead.id
            ? { ...lead, status: pendingStatusChange.targetStatus }
            : lead
        )
      );
      setFollowUpData({
        observation: "",
        type: "ligacao",
        date: new Date().toISOString().slice(0, 16),
        dateNextContact: "",
      });
      setPendingStatusChange(null);
    } catch (error) {
      toast.error("Erro ao salvar follow-up ou atualizar lead!");
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  // Carregar propostas e mapear por leadId
  const fetchProposals = async () => {
    try {
      const response = await fetch("/api/proposals");
      if (response.ok) {
        const allProposals = await response.json();
        // Criar mapa de leadId -> propostas
        const proposalsMap: Record<string, any[]> = {};
        allProposals.forEach((proposal: any) => {
          if (proposal.leadId) {
            if (!proposalsMap[proposal.leadId]) {
              proposalsMap[proposal.leadId] = [];
            }
            proposalsMap[proposal.leadId].push(proposal);
          }
        });
        setLeadProposalsMap(proposalsMap);
      }
    } catch (error) {
      console.error("Erro ao carregar propostas:", error);
    }
  };

  // Carregar leads do banco de dados
  const fetchLeads = async () => {
    console.log("🔍 fetchLeads chamada");
    console.log("👤 Dados do usuário:", user);

    if (!user?.email || !user?.role) {
      console.log("❌ Dados do usuário incompletos");
      setLoadingLeads(false);
      return;
    }

    setLoadingLeads(true);
    try {
      const url = `/api/leads?userEmail=${encodeURIComponent(
        user.email
      )}&userRole=${encodeURIComponent(user.role)}`;
      console.log("🔗 Chamando API:", url);

      const response = await fetch(url);
      console.log("📡 Resposta da API:", response.status, response.statusText);

      if (response.ok) {
        const data = await response.json();
        console.log("📊 Dados recebidos:", data.length, "leads");
        setDbLeads(data);
        console.log("✅ Leads atualizados no estado");
        // Carregar propostas após carregar leads
        await fetchProposals();
      } else {
        console.log("❌ Erro na resposta da API");
        const errorData = await response.json();
        console.log("📋 Detalhes do erro:", errorData);
      }
    } catch (error) {
      console.error("❌ Erro ao carregar leads:", error);
    } finally {
      setLoadingLeads(false);
    }
  };

  // Funções de edição
  const startEditingLead = () => {
    if (fullDetailsData?.lead) {
      setEditingLead({ ...fullDetailsData.lead });
      setIsEditingLead(true);
    }
  };

  // Função para abrir modal de edição diretamente
  const handleEditLead = async (lead: any) => {
    setLoadingFullDetails(true);
    setShowFullDetailsModal(true);

    try {
      let leadDetails = lead;
      let followups: any[] = [];
      let proposals: any[] = [];

      // Buscar follow-ups do lead se tivermos o ID
      if (lead.id) {
        try {
          const followupsResponse = await fetch(
            `/api/leads/${lead.id}/followups`
          );
          if (followupsResponse.ok) {
            followups = await followupsResponse.json();
          }
        } catch (error) {
          console.log("Não foi possível carregar follow-ups:", error);
        }

        // Buscar propostas relacionadas ao lead
        try {
          const proposalsResponse = await fetch(`/api/proposals`);
          if (proposalsResponse.ok) {
            const allProposals = await proposalsResponse.json();
            proposals = allProposals.filter(
              (proposal: any) => proposal.leadId === lead.id
            );
          }
        } catch (error) {
          console.log("Não foi possível carregar propostas:", error);
        }
      }

      // Combinar os dados
      const leadData = {
        lead: { ...leadDetails, followups },
        originalLead: lead,
      };

      setFullDetailsData(leadData);
      setLeadProposals(proposals);

      // Iniciar modo de edição automaticamente
      setEditingLead({ ...leadDetails });
      setIsEditingLead(true);
    } catch (error) {
      console.error("Erro ao buscar detalhes completos:", error);
      // Usar dados já disponíveis se houver erro
      setFullDetailsData({
        lead: lead,
        originalLead: lead,
      });
      setEditingLead({ ...lead });
      setIsEditingLead(true);
      setLeadProposals([]);
    } finally {
      setLoadingFullDetails(false);
    }
  };

  // Função para salvar comentário/observação
  const handleSaveComment = async (leadId: string, comment: string) => {
    setSavingComment(leadId);
    try {
      const response = await fetch("/api/leads/edit", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          leadId: leadId,
          observations: comment.trim() || "Recém criado",
        }),
      });

      if (response.ok) {
        const updatedData = await response.json();
        // Atualizar o lead na lista local
        setDbLeads((prevLeads) =>
          prevLeads.map((lead) =>
            lead.id === leadId
              ? { ...lead, observations: updatedData.lead.observations }
              : lead
          )
        );
        setEditingCommentLeadId(null);
        toast.success("Comentário salvo com sucesso!");
      } else {
        const errorData = await response.json();
        toast.error(errorData.error || "Erro ao salvar comentário");
      }
    } catch (error) {
      console.error("Erro ao salvar comentário:", error);
      toast.error("Erro ao salvar comentário");
    } finally {
      setSavingComment(null);
    }
  };

  const saveLeadChanges = async () => {
    if (!editingLead) return;

    setSavingLead(true);
    try {
      const response = await fetch("/api/leads/edit", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          leadId: editingLead.id,
          name: editingLead.name,
          email: editingLead.email || null,
          phone: editingLead.phone,
          ocupation: editingLead.ocupation || "",
          potentialValue: editingLead.potentialValue || "0",
          observations: editingLead.observations || "",
          product: editingLead.product || "",
          status: editingLead.status || "novos_leads",
        }),
      });

      if (response.ok) {
        const updatedData = await response.json();
        setFullDetailsData((prev: any) => ({
          ...prev,
          lead: updatedData.lead,
        }));
        setIsEditingLead(false);
        setEditingLead(null);
        // Atualizar a lista de leads
        await fetchLeads();
        toast.success("Lead atualizado com sucesso! ✅");
      } else {
        const error = await response.json();
        toast.error(error.error || "Erro ao salvar lead");
      }
    } catch (error) {
      console.error("Erro ao salvar lead:", error);
      toast.error("Erro ao salvar lead");
    } finally {
      setSavingLead(false);
    }
  };

  const cancelEditingLead = () => {
    setIsEditingLead(false);
    setEditingLead(null);
  };

  // Salvar novo lead
  const handleSaveLead = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const response = await fetch("/api/leads", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          ...formData,
          status: selectedPipelineStatus || "novos_leads", // Usa o status selecionado ou padrão
          userEmail: user?.email, // Adiciona o e-mail do consultor logado
        }),
      });

      if (response.ok) {
        const newLead = await response.json();
        setDbLeads((prev) => [newLead, ...prev]);
        setFormData({
          name: "",
          email: "",
          phone: "",
          ocupation: "",
          potentialValue: "",
          observations: "",
          product: "",
        });
        setSelectedPipelineStatus(null); // Resetar o status selecionado
        setShowNewLead(false);
        toast.success("Lead criado com sucesso! 🎉");
      } else {
        const error = await response.json();
        toast.error(error.error || "Erro ao criar lead");
      }
    } catch (error) {
      console.error("Erro ao salvar lead:", error);
      toast.error("Erro ao salvar lead");
    } finally {
      setLoading(false);
    }
  };

  // Função para selecionar arquivo
  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const allowedTypes = [".pdf", ".doc", ".docx"];
      const fileExtension = file.name
        .toLowerCase()
        .substring(file.name.lastIndexOf("."));
      if (!allowedTypes.includes(fileExtension)) {
        toast.error(
          "Tipo de arquivo não permitido. Apenas PDF, DOC e DOCX são aceitos."
        );
        return;
      }
      if (file.size > 10 * 1024 * 1024) {
        toast.error("Arquivo muito grande. Tamanho máximo: 10MB");
        return;
      }
      setSelectedFile(file);
    }
  };

  // Função para upload e criação da proposta
  const handleUploadFile = async () => {
    if (!selectedFile || !uploadingLead) return;
    setUploadLoading(true);
    try {
      // Upload do arquivo
      const formData = new FormData();
      formData.append("file", selectedFile);
      const uploadResponse = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });
      if (!uploadResponse.ok) {
        const error = await uploadResponse.json();
        throw new Error(error.error || "Erro no upload");
      }
      const uploadResult = await uploadResponse.json();
      // Criar proposta vinculada ao lead
      const proposalData = {
        title: `${
          uploadingLead.product === "home_equity"
            ? "Home Equity"
            : uploadingLead.product === "consorcio"
            ? "Consórcio"
            : "Proposta"
        } - ${uploadingLead.name}`,
        client: uploadingLead.name,
        company: uploadingLead.ocupation || "Não informado",
        value: uploadingLead.potentialValue || "Não informado",
        stage: "pendente_envio",
        priority: "medium",
        description: `Proposta criada automaticamente para o lead ${uploadingLead.name}`,
        phone: uploadingLead.phone,
        email: uploadingLead.email,
        leadId: uploadingLead.id,
        arquivoUrl: uploadResult.fileUrl,
        userEmail: user?.email, // <-- ESSENCIAL
      };
      const createResponse = await fetch("/api/proposals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(proposalData),
      });
      if (!createResponse.ok) {
        const error = await createResponse.json();
        throw new Error(error.error || "Erro ao criar proposta");
      }
      // Atualizar status do lead localmente
      setDbLeads((prevDbLeads) =>
        prevDbLeads.map((lead) =>
          lead.id === uploadingLead.id ? { ...lead, status: "proposta" } : lead
        )
      );
      setShowUploadModal(false);
      setUploadingLead(null);
      setSelectedFile(null);
      toast.success("Proposta criada e arquivo enviado com sucesso! 📄");
    } catch (error) {
      console.error("Erro no upload:", error);
      toast.error(`Erro ao enviar arquivo: ${error}`);
    } finally {
      setUploadLoading(false);
    }
  };

  const handleCancelUpload = () => {
    setShowUploadModal(false);
    setUploadingLead(null);
    setSelectedFile(null);
  };

  // Funções para upload de contatos
  const handleContactsFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const allowedTypes = [
        "text/csv",
        "application/vnd.ms-excel",
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      ];
      const allowedExtensions = [".csv", ".xls", ".xlsx"];
      const fileExtension = file.name
        .toLowerCase()
        .substring(file.name.lastIndexOf("."));

      if (
        allowedTypes.includes(file.type) ||
        allowedExtensions.includes(fileExtension)
      ) {
        setContactsFile(file);
      } else {
        toast.error(
          "Tipo de arquivo não permitido. Apenas CSV, XLS e XLSX são aceitos."
        );
      }
    }
  };

  const handleUploadContacts = async () => {
    if (!contactsFile) return;

    setContactsUploadLoading(true);
    try {
      const formData = new FormData();
      formData.append("file", contactsFile);
      if (user?.email) {
        formData.append("userEmail", user.email);
      }

      const response = await fetch("/api/leads/upload", {
        method: "POST",
        body: formData,
      });

      const result = await response.json();

      if (response.ok) {
        setUploadResults(result);
        // Recarregar leads após upload bem-sucedido
        await fetchLeads();
      } else {
        toast.error(`Erro: ${result.error}`);
      }
    } catch (error) {
      console.error("Erro no upload:", error);
      toast.error("Erro ao fazer upload do arquivo");
    } finally {
      setContactsUploadLoading(false);
    }
  };

  const handleCancelContactsUpload = () => {
    setContactsFile(null);
    setShowContactsUploadModal(false);
    setUploadResults(null);
  };

  // Funções para Excel Import/Export
  const handleExportToExcel = () => {
    try {
      // Preparar dados para exportação
      const dataToExport = dbLeads.map((lead) => ({
        Nome: lead.name || "",
        Email: lead.email || "",
        Telefone: lead.phone || "",
        Descricao: lead.observations || "",
        Ocupacao: lead.ocupation || "",
        "Valor Potencial": lead.potentialValue || "",
        Produto: lead.product || "",
        Status: lead.status || "novos_leads",
        "Data de Criação": lead.createdAt
          ? new Date(lead.createdAt).toLocaleDateString("pt-BR")
          : "",
      }));

      // Criar workbook
      const ws = XLSX.utils.json_to_sheet(dataToExport);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, "Leads");

      // Configurar largura das colunas
      const wscols = [
        { wch: 20 }, // Nome
        { wch: 25 }, // Email
        { wch: 18 }, // Telefone
        { wch: 30 }, // Descrição
        { wch: 15 }, // Ocupação
        { wch: 15 }, // Valor Potencial
        { wch: 12 }, // Produto
        { wch: 15 }, // Status
        { wch: 12 }, // Data de Criação
      ];
      ws["!cols"] = wscols;

      // Gerar arquivo
      const fileName = `leads_export_${
        new Date().toISOString().split("T")[0]
      }.xlsx`;
      XLSX.writeFile(wb, fileName);

      toast.success(
        `Planilha exportada com sucesso! ${dataToExport.length} leads exportados. 📊`
      );
    } catch (error) {
      console.error("Erro ao exportar:", error);
      toast.error("Erro ao exportar planilha. Tente novamente.");
    }
  };

  const handleExcelFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const allowedTypes = [
        "application/vnd.ms-excel",
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      ];
      const allowedExtensions = [".xls", ".xlsx"];
      const fileExtension = file.name
        .toLowerCase()
        .substring(file.name.lastIndexOf("."));

      if (
        allowedTypes.includes(file.type) ||
        allowedExtensions.includes(fileExtension)
      ) {
        setExcelFile(file);
      } else {
        toast.error(
          "Tipo de arquivo não permitido. Apenas XLS e XLSX são aceitos."
        );
      }
    }
  };

  const handleImportFromExcel = async () => {
    if (!excelFile) return;

    setExcelUploadLoading(true);
    try {
      const reader = new FileReader();
      reader.onload = async (e) => {
        try {
          const data = new Uint8Array(e.target?.result as ArrayBuffer);
          const workbook = XLSX.read(data, { type: "array" });
          const sheetName = workbook.SheetNames[0];
          const worksheet = workbook.Sheets[sheetName];
          const jsonData = XLSX.utils.sheet_to_json(worksheet);

          const leadsToCreate = [];
          const errors = [];

          for (let i = 0; i < jsonData.length; i++) {
            const row: any = jsonData[i];
            const leadData: any = {};

            // Mapear campos (flexível para diferentes nomes de colunas)
            const nameFields = ["Nome", "Name", "nome", "name"];
            const emailFields = ["Email", "E-mail", "email", "e-mail"];
            const phoneFields = [
              "Telefone",
              "Phone",
              "telefone",
              "phone",
              "Celular",
              "celular",
            ];
            const descriptionFields = [
              "Descricao",
              "Descrição",
              "Description",
              "description",
              "Observações",
              "observacoes",
            ];

            // Buscar nome
            for (const field of nameFields) {
              if (row[field]) {
                leadData.name = String(row[field]).trim();
                break;
              }
            }

            // Buscar email
            for (const field of emailFields) {
              if (row[field]) {
                leadData.email = String(row[field]).trim();
                break;
              }
            }

            // Buscar telefone
            for (const field of phoneFields) {
              if (row[field]) {
                leadData.phone = String(row[field]).trim();
                break;
              }
            }

            // Buscar descrição
            for (const field of descriptionFields) {
              if (row[field]) {
                leadData.observations = String(row[field]).trim();
                break;
              }
            }

            // Validação básica
            if (!leadData.name || !leadData.email || !leadData.phone) {
              errors.push(
                `Linha ${i + 2}: Nome, Email e Telefone são obrigatórios`
              );
              continue;
            }

            // Validação de email
            const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
            if (!emailRegex.test(leadData.email)) {
              errors.push(`Linha ${i + 2}: Email inválido`);
              continue;
            }

            // Adicionar campos opcionais
            leadData.ocupation = row["Ocupacao"] || row["Ocupação"] || "";
            leadData.potentialValue =
              row["Valor Potencial"] || row["valor_potencial"] || "";
            leadData.product = row["Produto"] || row["produto"] || "consorcio";
            leadData.userEmail = user?.email;

            leadsToCreate.push(leadData);
          }

          // Salvar leads válidos
          const savedLeads: any[] = [];
          for (const leadData of leadsToCreate) {
            try {
              const response = await fetch("/api/leads", {
                method: "POST",
                headers: {
                  "Content-Type": "application/json",
                },
                body: JSON.stringify(leadData),
              });

              if (response.ok) {
                const newLead = await response.json();
                savedLeads.push(newLead);
              } else {
                const error = await response.json();
                errors.push(`Erro ao salvar ${leadData.name}: ${error.error}`);
              }
            } catch (error) {
              errors.push(`Erro ao salvar ${leadData.name}: ${error}`);
            }
          }

          // Atualizar lista de leads
          if (savedLeads.length > 0) {
            setDbLeads((prev) => [...savedLeads, ...prev]);
          }

          // Mostrar resultados
          setExcelResults({
            total: jsonData.length,
            valid: leadsToCreate.length,
            saved: savedLeads.length,
            errors: errors,
            savedLeads: savedLeads,
          });
        } catch (error) {
          console.error("Erro ao processar arquivo:", error);
          toast.error(
            "Erro ao processar arquivo Excel. Verifique o formato e tente novamente."
          );
        } finally {
          setExcelUploadLoading(false);
        }
      };

      reader.readAsArrayBuffer(excelFile);
    } catch (error) {
      console.error("Erro ao importar:", error);
      toast.error("Erro ao importar arquivo. Tente novamente.");
      setExcelUploadLoading(false);
    }
  };

  const handleCancelExcelUpload = () => {
    setExcelFile(null);
    setShowExcelModal(false);
    setExcelResults(null);
  };

  // Carregar leads ao montar o componente
  useEffect(() => {
    console.log("🚀 useEffect executado - carregando leads");
    console.log("👤 Usuário atual:", user);
    fetchLeads();
    fetchTrashLeads();
  }, []);

  useEffect(() => {
    if (user?.email && user?.role) {
      fetchLeads();
      fetchTrashLeads();
      fetchPipelines();
    }
  }, [user]);

  // Buscar histórico de follow-ups ao abrir o modal
  useEffect(() => {
    if (showFollowUpModal && pendingStatusChange) {
      fetch(`/api/leads/${pendingStatusChange.lead.id}/followups`)
        .then((res) => res.json())
        .then((data) => setFollowUpHistory(data))
        .catch(() => setFollowUpHistory([]));
    }
  }, [showFollowUpModal, pendingStatusChange]);

  // Buscar histórico ao abrir detalhes do lead
  useEffect(() => {
    if (selectedLead) {
      fetch(`/api/leads/${selectedLead.id}/followups`)
        .then((res) => res.json())
        .then((data) =>
          setLeadDetailsFollowUpHistory(Array.isArray(data) ? data : [])
        )
        .catch(() => setLeadDetailsFollowUpHistory([]));
    }
  }, [selectedLead]);

  const [searchTerm, setSearchTerm] = useState("");

  // Função de filtro inteligente
  function filtrarLeads(leadsArr: any[]) {
    if (!searchTerm.trim()) return leadsArr;
    const termo = searchTerm.toLowerCase();
    return leadsArr.filter(
      (lead) =>
        (lead.name && lead.name.toLowerCase().includes(termo)) ||
        (lead.ocupation && lead.ocupation.toLowerCase().includes(termo)) ||
        (lead.potentialValue &&
          String(lead.potentialValue)
            .replace(/\D/g, "")
            .includes(termo.replace(/\D/g, ""))) ||
        (lead.value &&
          String(lead.value)
            .replace(/\D/g, "")
            .includes(termo.replace(/\D/g, ""))) ||
        (lead.email && lead.email.toLowerCase().includes(termo)) ||
        (lead.phone &&
          lead.phone.replace(/\D/g, "").includes(termo.replace(/\D/g, ""))) ||
        (lead.company && lead.company.toLowerCase().includes(termo)) ||
        (lead.tags &&
          lead.tags.some((tag: string) => tag.toLowerCase().includes(termo)))
    );
  }

  // Função para carregar pipelines do banco
  const fetchPipelines = async () => {
    if (!user?.email) return;

    setLoadingPipelines(true);
    try {
      const response = await fetch(
        `/api/pipelines?userEmail=${encodeURIComponent(user.email)}`
      );
      if (response.ok) {
        const data = await response.json();
        setPipelineColumns(data);
      } else {
        console.error("Erro ao carregar pipelines");
        // Usar pipelines padrão em caso de erro
        setPipelineColumns([
          {
            id: "novos_leads",
            title: "Novos Leads",
            color: "bg-blue-500",
            count: 0,
          },
          {
            id: "primeiro_contato",
            title: "Primeiro Contato",
            color: "bg-blue-500",
            count: 0,
          },
          {
            id: "agendamento",
            title: "Agendamento",
            color: "bg-yellow-500",
            count: 0,
          },
          { id: "reuniao", title: "Reunião", color: "bg-orange-500", count: 0 },
          {
            id: "negociacao",
            title: "Negociação",
            color: "bg-green-500",
            count: 0,
          },
          {
            id: "proposta",
            title: "Proposta",
            color: "bg-green-500",
            count: 0,
          },
          { id: "lixeira", title: "Lixeira", color: "bg-red-800", count: 0 },
        ]);
      }
    } catch (error) {
      console.error("Erro ao carregar pipelines:", error);
    } finally {
      setLoadingPipelines(false);
    }
  };

  // Funções para edição de pipelines
  const handleOpenEditPipelines = () => {
    if (pipelineColumns.length === 0) {
      toast.warning("Aguarde o carregamento dos pipelines");
      return;
    }
    setEditingPipelines([...pipelineColumns]);
    setShowEditPipelinesModal(true);
  };

  const handleSavePipelines = async () => {
    if (!user?.email) {
      toast.error("Usuário não identificado");
      return;
    }

    setSavingPipelines(true);
    try {
      const response = await fetch("/api/pipelines", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          pipelines: editingPipelines,
          userEmail: user.email,
        }),
      });

      if (response.ok) {
        const data = await response.json();
        setPipelineColumns(data.pipelines);
        setShowEditPipelinesModal(false);
        toast.success("Pipelines salvos com sucesso!");
      } else {
        const error = await response.json();
        toast.error(error.error || "Erro ao salvar pipelines");
      }
    } catch (error) {
      console.error("Erro ao salvar pipelines:", error);
      toast.error("Erro ao salvar pipelines");
    } finally {
      setSavingPipelines(false);
    }
  };

  const handleCancelEditPipelines = () => {
    setEditingPipelines([...pipelineColumns]);
    setShowEditPipelinesModal(false);
  };

  const handleAddPipeline = () => {
    const newId = `pipeline_${Date.now()}_${Math.random()
      .toString(36)
      .substr(2, 9)}`;
    setEditingPipelines([
      ...editingPipelines,
      {
        id: newId,
        title: "Novo Pipeline",
        color: "bg-blue-500",
        count: 0,
      },
    ]);
  };

  const handleDeletePipeline = (pipelineId: string) => {
    const pipeline = editingPipelines.find((p) => p.id === pipelineId);
    if (pipeline) {
      setPipelineToDelete({ id: pipelineId, title: pipeline.title });
    }
  };

  const confirmDeletePipeline = () => {
    if (pipelineToDelete) {
      setEditingPipelines(
        editingPipelines.filter((p) => p.id !== pipelineToDelete.id)
      );
      toast.success(
        `Pipeline "${pipelineToDelete.title}" removido com sucesso!`
      );
      setPipelineToDelete(null);
    }
  };

  const handleUpdatePipeline = (
    pipelineId: string,
    field: string,
    value: any
  ) => {
    setEditingPipelines(
      editingPipelines.map((p) =>
        p.id === pipelineId ? { ...p, [field]: value } : p
      )
    );
  };

  const handlePipelineDragStart = (e: React.DragEvent, pipeline: any) => {
    setDraggedPipeline(pipeline);
    e.dataTransfer.effectAllowed = "move";
  };

  const handlePipelineDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
  };

  const handlePipelineDrop = (e: React.DragEvent, targetIndex: number) => {
    e.preventDefault();
    if (!draggedPipeline) return;

    const draggedIndex = editingPipelines.findIndex(
      (p) => p.id === draggedPipeline.id
    );
    if (draggedIndex === -1) return;

    const newPipelines = [...editingPipelines];
    const [removed] = newPipelines.splice(draggedIndex, 1);
    newPipelines.splice(targetIndex, 0, removed);

    setEditingPipelines(newPipelines);
    setDraggedPipeline(null);
  };

  // [FUNÇÃO PARA BUSCAR DETALHES COMPLETOS DO LEAD]
  const handleViewFullDetails = async (lead: any) => {
    setLoadingFullDetails(true);
    setShowFullDetailsModal(true);

    try {
      let leadDetails = lead;
      let followups: any[] = [];
      let proposals: any[] = [];

      // Buscar follow-ups do lead se tivermos o ID
      if (lead.id) {
        try {
          const followupsResponse = await fetch(
            `/api/leads/${lead.id}/followups`
          );
          if (followupsResponse.ok) {
            followups = await followupsResponse.json();
          }
        } catch (error) {
          console.log("Não foi possível carregar follow-ups:", error);
        }

        // Buscar propostas relacionadas ao lead
        try {
          const proposalsResponse = await fetch(`/api/proposals`);
          if (proposalsResponse.ok) {
            const allProposals = await proposalsResponse.json();
            proposals = allProposals.filter(
              (proposal: any) => proposal.leadId === lead.id
            );
          }
        } catch (error) {
          console.log("Não foi possível carregar propostas:", error);
        }
      }

      // Combinar os dados
      setFullDetailsData({
        lead: { ...leadDetails, followups },
        originalLead: lead,
      });
      setLeadProposals(proposals);
    } catch (error) {
      console.error("Erro ao buscar detalhes completos:", error);
      // Usar dados já disponíveis se houver erro
      setFullDetailsData({
        lead: lead,
        originalLead: lead,
      });
      setLeadProposals([]);
    } finally {
      setLoadingFullDetails(false);
    }
  };

  // Função helper para fechar o modal e limpar estados
  const closeFullDetailsModal = () => {
    setShowFullDetailsModal(false);
    setFullDetailsData(null);
    setIsEditingLead(false);
    setEditingLead(null);
    setLeadProposals([]);
  };

  // Função para mudar etapa do lead diretamente no modal
  // Função para mudar etapa do lead diretamente no modal (versão dropdown)
  const handleChangeLeadStageTo = async (targetStatus: string) => {
    if (!fullDetailsData?.lead) return;

    const lead = fullDetailsData.lead;
    const currentStatus = lead.status || "novos_leads";

    if (targetStatus === currentStatus) return;

    try {
      const response = await fetch("/api/leads/edit", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          leadId: lead.id,
          status: targetStatus,
        }),
      });

      const data = await response.json();

      if (response.ok) {
        // Atualizar estados locais
        setFullDetailsData((prev: any) => ({
          ...prev,
          lead: data.lead,
        }));
        if (isEditingLead && editingLead) {
          setEditingLead({ ...editingLead, status: targetStatus });
        }

        // Atualizar lista de leads
        await fetchLeads();

        const targetColumn = pipelineColumns.find(
          (col) => col.id === targetStatus
        );

        toast.success(
          `Etapa alterada para: ${
            targetColumn?.title ||
            LEAD_STATUS_LABELS[targetStatus] ||
            targetStatus
          }`
        );
      } else {
        toast.error(data.error || "Erro ao alterar etapa");
      }
    } catch (error: any) {
      console.error("Erro ao alterar etapa:", error);
      if (
        error?.message?.includes("Failed to fetch") ||
        error?.message?.includes("Network")
      ) {
        toast.error(
          "Erro de conexão. Verifique sua internet e tente novamente."
        );
      } else {
        toast.error(
          error?.message || "Erro ao alterar etapa. Tente novamente."
        );
      }
    }
  };

  // Função para avançar fase da proposta
  const handleAdvanceProposalStage = async (
    proposalId: string,
    newStage: string,
    leadId?: string
  ) => {
    setUpdatingProposalStage(proposalId);
    try {
      const response = await fetch("/api/proposals", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          id: proposalId,
          stage: newStage,
        }),
      });

      if (response.ok) {
        // Atualizar a proposta na lista local do modal
        setLeadProposals((prev) =>
          prev.map((proposal) =>
            proposal.id === proposalId
              ? { ...proposal, stage: newStage }
              : proposal
          )
        );

        // Atualizar também no mapa de propostas dos cards
        if (leadId) {
          setLeadProposalsMap((prev) => ({
            ...prev,
            [leadId]: (prev[leadId] || []).map((proposal) =>
              proposal.id === proposalId
                ? { ...proposal, stage: newStage }
                : proposal
            ),
          }));
        }

        toast.success(
          `Proposta avançada para: ${
            PROPOSAL_STAGE_LABELS[newStage] || newStage
          }`
        );
      } else {
        const error = await response.json();
        toast.error(error.error || "Erro ao avançar proposta");
      }
    } catch (error) {
      console.error("Erro ao avançar proposta:", error);
      toast.error("Erro ao avançar proposta");
    } finally {
      setUpdatingProposalStage(null);
    }
  };

  return (
    <div className="flex-1 space-y-8 p-6 pt-6">
      {/* Modal de Follow Up */}
      <Dialog open={showFollowUpModal} onOpenChange={setShowFollowUpModal}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Registrar Follow Up</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Observação *</Label>
              <Textarea
                value={followUpData.observation}
                onChange={(e) =>
                  setFollowUpData({
                    ...followUpData,
                    observation: e.target.value,
                  })
                }
                required
                rows={3}
                placeholder="Descreva o contato, avanço ou motivo da mudança de fase..."
              />
            </div>
            <div>
              <Label>Tipo de Contato</Label>
              <Select
                value={followUpData.type}
                onValueChange={(v) =>
                  setFollowUpData({ ...followUpData, type: v })
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ligacao">Ligação</SelectItem>
                  <SelectItem value="whatsapp">WhatsApp</SelectItem>
                  <SelectItem value="email">E-mail</SelectItem>
                  <SelectItem value="reuniao">Reunião</SelectItem>
                  <SelectItem value="outro">Outro</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Data de Contato</Label>
              <Input
                type="datetime-local"
                value={followUpData.date}
                onChange={(e) =>
                  setFollowUpData({ ...followUpData, date: e.target.value })
                }
              />
            </div>
            <div>
              <Label>Data do Próximo Contato</Label>
              <Input
                type="datetime-local"
                value={followUpData.dateNextContact}
                onChange={(e) =>
                  setFollowUpData({
                    ...followUpData,
                    dateNextContact: e.target.value,
                  })
                }
              />
            </div>
            {/* Histórico de Follow-ups */}
            <div>
              <Label>Histórico de Follow-ups</Label>
              <div className="max-h-40 overflow-y-auto border rounded p-2 bg-gray-50">
                {followUpHistory.length === 0 && (
                  <div className="text-xs text-gray-400">
                    Nenhum follow-up registrado.
                  </div>
                )}
                {followUpHistory.map((f, i) => (
                  <div
                    key={f.id || i}
                    className="mb-2 pb-2 border-b last:border-b-0 last:mb-0 last:pb-0"
                  >
                    <div className="text-xs text-gray-600">
                      {new Date(f.date).toLocaleString()} ({f.tipeOfContact})
                    </div>
                    <div className="text-sm">{f.observations}</div>
                    {f.dateNextContact && (
                      <div className="text-xs text-blue-600 mt-1">
                        Próximo contato:{" "}
                        {new Date(f.dateNextContact).toLocaleString()}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
            <div className="flex space-x-2 mt-4">
              <Button
                variant="outline"
                onClick={() => {
                  setShowFollowUpModal(false);
                  setPendingStatusChange(null);
                }}
              >
                Cancelar
              </Button>
              <Button onClick={handleSaveFollowUp} disabled={loading}>
                Salvar e Mover
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Modal de Edição de Pipelines */}
      <Dialog
        open={showEditPipelinesModal}
        onOpenChange={setShowEditPipelinesModal}
      >
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Editar Pipelines</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="bg-blue-50 p-4 rounded-lg">
              <p className="text-sm text-blue-800">
                Arraste os pipelines para reordená-los. Clique em editar para
                modificar título e cor.
              </p>
            </div>

            <div className="space-y-3">
              {editingPipelines.map((pipeline, index) => (
                <div
                  key={pipeline.id}
                  draggable
                  onDragStart={(e) => handlePipelineDragStart(e, pipeline)}
                  onDragOver={handlePipelineDragOver}
                  onDrop={(e) => handlePipelineDrop(e, index)}
                  className={`flex items-center gap-3 p-4 border rounded-lg bg-white hover:shadow-md transition-all ${
                    draggedPipeline?.id === pipeline.id
                      ? "opacity-50 border-blue-500"
                      : "border-gray-200"
                  }`}
                >
                  <div className="cursor-move text-gray-400 hover:text-gray-600">
                    <GripVertical className="h-5 w-5" />
                  </div>

                  <div
                    className={`w-6 h-6 rounded-full ${pipeline.color} flex-shrink-0`}
                  ></div>

                  <div className="flex-1 grid grid-cols-2 gap-3">
                    <div>
                      <Label className="text-xs text-gray-600">Título</Label>
                      <Input
                        value={pipeline.title}
                        onChange={(e) =>
                          handleUpdatePipeline(
                            pipeline.id,
                            "title",
                            e.target.value
                          )
                        }
                        className="mt-1"
                        placeholder="Nome do pipeline"
                      />
                    </div>
                    <div>
                      <Label className="text-xs text-gray-600">Cor</Label>
                      <Select
                        value={pipeline.color}
                        onValueChange={(value) =>
                          handleUpdatePipeline(pipeline.id, "color", value)
                        }
                      >
                        <SelectTrigger className="mt-1">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {availableColors.map((color) => (
                            <SelectItem key={color.value} value={color.value}>
                              <div className="flex items-center gap-2">
                                <div
                                  className={`w-4 h-4 rounded-full ${color.value}`}
                                ></div>
                                {color.name}
                              </div>
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleDeletePipeline(pipeline.id)}
                    className="text-red-600 hover:text-red-700 hover:bg-red-50"
                    disabled={editingPipelines.length <= 1}
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              ))}
            </div>

            <Button
              variant="outline"
              onClick={handleAddPipeline}
              className="w-full border-dashed"
            >
              <Plus className="mr-2 h-4 w-4" />
              Adicionar Pipeline
            </Button>

            <div className="flex space-x-2 pt-4 border-t">
              <Button
                variant="outline"
                onClick={handleCancelEditPipelines}
                className="flex-1"
                disabled={savingPipelines}
              >
                Cancelar
              </Button>
              <Button
                onClick={handleSavePipelines}
                className="flex-1"
                disabled={savingPipelines}
              >
                {savingPipelines ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Salvando...
                  </>
                ) : (
                  "Salvar Alterações"
                )}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* AlertDialog de Confirmação de Exclusão de Pipeline */}
      <AlertDialog
        open={pipelineToDelete !== null}
        onOpenChange={(open) => {
          if (!open) {
            setPipelineToDelete(null);
          }
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-red-100">
                <AlertTriangle className="h-5 w-5 text-red-600" />
              </div>
              <AlertDialogTitle className="text-xl">
                Remover Pipeline?
              </AlertDialogTitle>
            </div>
            <AlertDialogDescription className="pt-4 text-base">
              Tem certeza que deseja remover o pipeline{" "}
              <strong className="text-foreground">
                "{pipelineToDelete?.title}"
              </strong>
              ? Os leads nesta fase serão movidos para{" "}
              <strong>"Novos Leads"</strong>.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="gap-2 sm:gap-0">
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmDeletePipeline}
              className="bg-red-600 hover:bg-red-700 focus:ring-red-600"
            >
              Remover
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Modal de Import/Export Excel */}
      <Dialog open={showExcelModal} onOpenChange={setShowExcelModal}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Importar Leads via Planilha Excel</DialogTitle>
          </DialogHeader>
          <div className="space-y-6">
            {/* Instruções */}
            <div className="bg-blue-50 p-4 rounded-lg">
              <h4 className="font-semibold text-blue-900 mb-2">Instruções:</h4>
              <ul className="text-sm text-blue-800 space-y-1">
                <li>• Formatos aceitos: XLS, XLSX</li>
                <li>
                  • Colunas obrigatórias: <strong>Nome, Email, Telefone</strong>
                </li>
                <li>
                  • Coluna opcional: <strong>Descricao</strong> (ou Descrição)
                </li>
                <li>
                  • Outras colunas opcionais: Ocupacao, Valor Potencial, Produto
                </li>
                <li>• Telefone deve ter DDI (ex: +55 11 99999-9999)</li>
                <li>• Tamanho máximo: 5MB</li>
              </ul>
              <div className="mt-3 pt-3 border-t border-blue-200">
                <a
                  href="/template-leads.xlsx"
                  download
                  className="text-blue-600 hover:text-blue-800 text-sm font-medium flex items-center"
                >
                  📥 Baixar template Excel de exemplo
                </a>
              </div>
            </div>

            {/* Upload do arquivo */}
            {!excelResults && (
              <div className="space-y-4">
                <div>
                  <Label>Selecionar arquivo Excel</Label>
                  <Input
                    type="file"
                    accept=".xls,.xlsx"
                    onChange={handleExcelFileSelect}
                    className="mt-1"
                  />
                </div>
                {excelFile && (
                  <div className="bg-green-50 p-3 rounded-lg">
                    <p className="text-sm text-green-800">
                      Arquivo selecionado: <strong>{excelFile.name}</strong>
                    </p>
                  </div>
                )}
                <div className="flex space-x-2">
                  <Button
                    onClick={handleImportFromExcel}
                    disabled={!excelFile || excelUploadLoading}
                    className="flex-1"
                  >
                    {excelUploadLoading ? "Processando..." : "Importar Leads"}
                  </Button>
                  <Button variant="outline" onClick={handleCancelExcelUpload}>
                    Cancelar
                  </Button>
                </div>
              </div>
            )}

            {/* Resultados do upload */}
            {excelResults && (
              <div className="space-y-4">
                {/* Resumo */}
                <div className="bg-gray-50 p-4 rounded-lg">
                  <h4 className="font-semibold mb-2">Resumo da Importação</h4>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                    <div className="text-center">
                      <div className="text-2xl font-bold text-blue-600">
                        {excelResults.total}
                      </div>
                      <div className="text-gray-600">Total</div>
                    </div>
                    <div className="text-center">
                      <div className="text-2xl font-bold text-green-600">
                        {excelResults.valid}
                      </div>
                      <div className="text-gray-600">Válidos</div>
                    </div>
                    <div className="text-center">
                      <div className="text-2xl font-bold text-blue-600">
                        {excelResults.saved}
                      </div>
                      <div className="text-gray-600">Criados</div>
                    </div>
                    <div className="text-center">
                      <div className="text-2xl font-bold text-red-600">
                        {excelResults.errors.length}
                      </div>
                      <div className="text-gray-600">Erros</div>
                    </div>
                  </div>
                </div>

                {/* Leads criados */}
                {excelResults.savedLeads.length > 0 && (
                  <div>
                    <h4 className="font-semibold mb-2 text-green-700">
                      ✅ Leads Criados ({excelResults.savedLeads.length})
                    </h4>
                    <div className="max-h-40 overflow-y-auto border rounded p-2 bg-green-50">
                      {excelResults.savedLeads.map(
                        (lead: any, index: number) => (
                          <div
                            key={index}
                            className="mb-2 pb-2 border-b last:border-b-0 last:mb-0 last:pb-0"
                          >
                            <div className="text-sm font-medium">
                              {lead.name}
                            </div>
                            <div className="text-xs text-gray-600">
                              {lead.email}
                            </div>
                            <div className="text-xs text-gray-600">
                              {lead.phone}
                            </div>
                          </div>
                        )
                      )}
                    </div>
                  </div>
                )}

                {/* Erros */}
                {excelResults.errors.length > 0 && (
                  <div>
                    <h4 className="font-semibold mb-2 text-red-700">
                      ❌ Erros ({excelResults.errors.length})
                    </h4>
                    <div className="max-h-40 overflow-y-auto border rounded p-2 bg-red-50">
                      {excelResults.errors.map(
                        (error: string, index: number) => (
                          <div
                            key={index}
                            className="mb-1 text-sm text-red-600"
                          >
                            • {error}
                          </div>
                        )
                      )}
                    </div>
                  </div>
                )}

                <div className="flex space-x-2">
                  <Button onClick={handleCancelExcelUpload} className="flex-1">
                    Fechar
                  </Button>
                </div>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* Modal de Upload de Contatos */}
      <Dialog
        open={showContactsUploadModal}
        onOpenChange={setShowContactsUploadModal}
      >
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Upload de Contatos via Planilha</DialogTitle>
          </DialogHeader>
          <div className="space-y-6">
            {/* Instruções */}
            <div className="bg-blue-50 p-4 rounded-lg">
              <h4 className="font-semibold text-blue-900 mb-2">Instruções:</h4>
              <ul className="text-sm text-blue-800 space-y-1">
                <li>• Formatos aceitos: CSV, XLS, XLSX</li>
                <li>• Colunas obrigatórias: Nome, Telefone</li>
                <li>• Colunas opcionais: Empresa, Email, Link</li>
                <li>• Telefone deve ter DDI (ex: +55 11 99999-9999)</li>
                <li>• Tamanho máximo: 5MB</li>
              </ul>
              <div className="mt-3 pt-3 border-t border-blue-200">
                <a
                  href="/template-contatos.csv"
                  download
                  className="text-blue-600 hover:text-blue-800 text-sm font-medium flex items-center"
                >
                  📥 Baixar template CSV de exemplo
                </a>
              </div>
            </div>

            {/* Upload do arquivo */}
            {!uploadResults && (
              <div className="space-y-4">
                <div>
                  <Label>Selecionar arquivo</Label>
                  <Input
                    type="file"
                    accept=".csv,.xls,.xlsx"
                    onChange={handleContactsFileSelect}
                    className="mt-1"
                  />
                </div>
                {contactsFile && (
                  <div className="bg-green-50 p-3 rounded-lg">
                    <p className="text-sm text-green-800">
                      Arquivo selecionado: <strong>{contactsFile.name}</strong>
                    </p>
                  </div>
                )}
                <div className="flex space-x-2">
                  <Button
                    onClick={handleUploadContacts}
                    disabled={!contactsFile || contactsUploadLoading}
                    className="flex-1"
                  >
                    {contactsUploadLoading ? "Processando..." : "Fazer Upload"}
                  </Button>
                  <Button
                    variant="outline"
                    onClick={handleCancelContactsUpload}
                  >
                    Cancelar
                  </Button>
                </div>
              </div>
            )}

            {/* Resultados do upload */}
            {uploadResults && (
              <div className="space-y-4">
                {/* Resumo */}
                <div className="bg-gray-50 p-4 rounded-lg">
                  <h4 className="font-semibold mb-2">Resumo do Upload</h4>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                    <div className="text-center">
                      <div className="text-2xl font-bold text-blue-600">
                        {uploadResults.summary.total}
                      </div>
                      <div className="text-gray-600">Total</div>
                    </div>
                    <div className="text-center">
                      <div className="text-2xl font-bold text-green-600">
                        {uploadResults.summary.valid}
                      </div>
                      <div className="text-gray-600">Válidos</div>
                    </div>
                    <div className="text-center">
                      <div className="text-2xl font-bold text-red-600">
                        {uploadResults.summary.invalid}
                      </div>
                      <div className="text-gray-600">Inválidos</div>
                    </div>
                    <div className="text-center">
                      <div className="text-2xl font-bold text-blue-600">
                        {uploadResults.summary.saved}
                      </div>
                      <div className="text-gray-600">Salvos</div>
                    </div>
                  </div>
                </div>

                {/* Contatos válidos */}
                {uploadResults.validContacts.length > 0 && (
                  <div>
                    <h4 className="font-semibold mb-2 text-green-700">
                      ✅ Contatos Válidos ({uploadResults.validContacts.length})
                    </h4>
                    <div className="max-h-40 overflow-y-auto border rounded p-2 bg-green-50">
                      {uploadResults.validContacts.map(
                        (contact: any, index: number) => (
                          <div
                            key={index}
                            className="mb-2 pb-2 border-b last:border-b-0 last:mb-0 last:pb-0"
                          >
                            <div className="text-sm font-medium">
                              {contact.contact.nome}
                            </div>
                            <div className="text-xs text-gray-600">
                              {contact.contact.telefone}
                            </div>
                            {contact.contact.empresa && (
                              <div className="text-xs text-gray-600">
                                {contact.contact.empresa}
                              </div>
                            )}
                            {contact.warnings.length > 0 && (
                              <div className="text-xs text-yellow-600 mt-1">
                                ⚠️ {contact.warnings.join(", ")}
                              </div>
                            )}
                          </div>
                        )
                      )}
                    </div>
                  </div>
                )}

                {/* Contatos inválidos */}
                {uploadResults.invalidContacts.length > 0 && (
                  <div>
                    <h4 className="font-semibold mb-2 text-red-700">
                      ❌ Contatos com Erros (
                      {uploadResults.invalidContacts.length})
                    </h4>
                    <div className="max-h-40 overflow-y-auto border rounded p-2 bg-red-50">
                      {uploadResults.invalidContacts.map(
                        (contact: any, index: number) => (
                          <div
                            key={index}
                            className="mb-2 pb-2 border-b last:border-b-0 last:mb-0 last:pb-0"
                          >
                            <div className="text-sm font-medium">
                              {contact.contact.nome || "Nome não informado"}
                            </div>
                            <div className="text-xs text-gray-600">
                              {contact.contact.telefone ||
                                "Telefone não informado"}
                            </div>
                            {contact.contact.empresa && (
                              <div className="text-xs text-gray-600">
                                {contact.contact.empresa}
                              </div>
                            )}
                            <div className="text-xs text-red-600 mt-1">
                              ❌ {contact.errors.join(", ")}
                            </div>
                            {contact.warnings.length > 0 && (
                              <div className="text-xs text-yellow-600 mt-1">
                                ⚠️ {contact.warnings.join(", ")}
                              </div>
                            )}
                          </div>
                        )
                      )}
                    </div>
                  </div>
                )}

                <div className="flex space-x-2">
                  <Button
                    onClick={handleCancelContactsUpload}
                    className="flex-1"
                  >
                    Fechar
                  </Button>
                </div>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* Header Section */}
      <div className="flex items-center justify-between space-y-2 relative">
        <div className="relative z-10">
          <div className="absolute -inset-4 bg-gradient-to-r from-blue-600/10 to-blue-500/10 rounded-3xl blur-2xl -z-10"></div>
          <h2 className="text-5xl font-bold tracking-tight bg-gradient-to-r from-blue-600 via-blue-500 to-blue-600 bg-clip-text text-transparent animate-gradient">
            Leads & Contatos
          </h2>
          <p className="text-gray-600 mt-3 text-lg font-medium">
            Gerencie seus leads e acompanhe o funil de vendas
          </p>
        </div>
        <div className="flex items-center gap-3 relative z-10">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-blue-400" />
            <Input
              placeholder="Buscar leads..."
              className="pl-10 w-64 bg-white/80 backdrop-blur-sm border-blue-200/50 focus:border-blue-500 focus:ring-blue-500/20 rounded-xl shadow-sm"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          <Button
            variant="outline"
            onClick={handleExportToExcel}
            title="Exportar leads para Excel"
            className="bg-white/80 backdrop-blur-sm border-blue-200/50 hover:border-blue-400 shadow-sm rounded-xl"
          >
            <Download className="mr-2 h-4 w-4" />
            Exportar Excel
          </Button>

          <Button
            variant="outline"
            onClick={() => setShowExcelModal(true)}
            title="Importar leads do Excel"
            className="bg-white/80 backdrop-blur-sm border-blue-200/50 hover:border-blue-400 shadow-sm rounded-xl"
          >
            <FileSpreadsheet className="mr-2 h-4 w-4" />
            Importar Excel
          </Button>

          <Button
            variant="outline"
            onClick={() => window.open("/dashboard/leads/trash", "_blank")}
            className="text-red-600 hover:text-red-700 bg-white/80 backdrop-blur-sm border-red-200/50 hover:border-red-400 shadow-sm rounded-xl"
          >
            <Trash2 className="mr-2 h-4 w-4" />
            Lixeira
          </Button>

          <Button
            variant="outline"
            onClick={handleOpenEditPipelines}
            className="bg-white/80 backdrop-blur-sm border-blue-200/50 hover:border-blue-400 shadow-sm rounded-xl"
            title="Editar Pipelines"
          >
            <Edit className="mr-2 h-4 w-4" />
            Editar Pipelines
          </Button>

          <Button
            onClick={() => setShowNewLead(true)}
            className="bg-gradient-to-r from-blue-600 to-blue-500 hover:from-blue-700 hover:to-blue-700 text-white shadow-lg hover:shadow-blue-500/50 transition-all duration-300 rounded-xl"
          >
            <Plus className="mr-2 h-4 w-4" />
            Novo Lead
          </Button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        {leadStats.map((stat, index) => (
          <Card
            key={stat.label}
            className="border-0 shadow-xl hover:shadow-2xl transition-all duration-500 transform hover:scale-[1.03] hover:-translate-y-1 bg-white/80 backdrop-blur-xl overflow-hidden relative group border border-blue-100/50"
          >
            {/* Animated Background Gradient */}
            <div className="absolute inset-0 bg-gradient-to-br from-blue-600/0 via-blue-500/0 to-blue-600/0 group-hover:from-blue-600/10 group-hover:via-blue-500/10 group-hover:to-blue-600/10 transition-all duration-500"></div>

            {/* Glow Effect */}
            <div className="absolute -inset-1 bg-gradient-to-r from-blue-600 to-blue-500 rounded-2xl opacity-0 group-hover:opacity-20 blur-xl transition-opacity duration-500 -z-10"></div>

            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3 relative z-10 pt-6 px-6">
              <CardTitle className="text-sm font-bold text-gray-800 uppercase tracking-wide">
                {stat.label}
              </CardTitle>
              <div className="p-3 rounded-xl bg-gradient-to-br from-blue-500 to-blue-400 group-hover:from-blue-600 group-hover:to-blue-500 transition-all duration-300 shadow-lg group-hover:shadow-blue-500/50 transform group-hover:rotate-6">
                <stat.icon className="h-5 w-5 text-white" />
              </div>
            </CardHeader>
            <CardContent className="relative z-10 px-6 pb-6">
              <div className="text-4xl font-extrabold bg-gradient-to-r from-blue-600 via-blue-500 to-blue-600 bg-clip-text text-transparent mb-2">
                {stat.value}
              </div>
              <p className="text-sm text-gray-600 font-medium">{stat.change}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Pipeline Kanban */}
      {loadingPipelines ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
          <span className="ml-3 text-gray-600">Carregando pipelines...</span>
        </div>
      ) : (
        <div
          className="flex gap-4 overflow-x-auto pb-6"
          style={{ minHeight: "calc(100vh - 300px)" }}
        >
          {pipelineColumns.length === 0 ? (
            <div className="flex items-center justify-center w-full py-12">
              <p className="text-gray-500">Nenhum pipeline configurado</p>
            </div>
          ) : (
            pipelineColumns.map((column) => (
              <div
                key={column.id}
                className="flex-shrink-0 w-72"
                onDragOver={handleDragOver}
                onDrop={(e) => handleDrop(e, column.id)}
              >
                <Card className="h-full shadow-xl border-0 bg-white/80 backdrop-blur-xl border border-blue-100/50">
                  <CardHeader className="pb-4 bg-gradient-to-r from-blue-50/50 to-blue-50/50 rounded-t-lg">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-3">
                        <div
                          className={`w-4 h-4 rounded-full ${column.color}`}
                        ></div>
                        <CardTitle className="text-sm font-semibold text-gray-800">
                          {column.title}
                        </CardTitle>
                      </div>
                      <Badge
                        variant="secondary"
                        className="bg-white text-gray-700 font-medium"
                      >
                        {column.id === "lixeira"
                          ? trashLeads.length
                          : leads.filter((l) => l.status === column.id).length +
                            dbLeads.filter(
                              (l) => (l.status || "novos_leads") === column.id
                            ).length}
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-3 p-3 max-h-[calc(100vh-300px)] overflow-y-auto">
                    {/* Loading Skeleton */}
                    {loadingLeads ? (
                      <>
                        {[...Array(3)].map((_, index) => (
                          <div
                            key={`skeleton-${column.id}-${index}`}
                            className="p-3 bg-white border rounded-lg shadow-sm border-l-4 border-l-gray-300"
                          >
                            <div className="flex items-center justify-between mb-2">
                              <div className="flex items-center space-x-2">
                                <Skeleton className="h-7 w-7 rounded-full" />
                                <div>
                                  <Skeleton className="h-4 w-24 mb-1" />
                                  <Skeleton className="h-3 w-20" />
                                </div>
                              </div>
                              <Skeleton className="h-5 w-12 rounded-full" />
                            </div>
                            <div className="flex justify-between items-center mb-2">
                              <Skeleton className="h-5 w-16 rounded-full" />
                              <Skeleton className="h-4 w-20" />
                            </div>
                            <div className="flex items-center justify-between pt-1 border-t border-gray-100">
                              <Skeleton className="h-3 w-24" />
                              <div className="flex space-x-1">
                                <Skeleton className="h-6 w-6 rounded" />
                                <Skeleton className="h-6 w-6 rounded" />
                                <Skeleton className="h-6 w-6 rounded" />
                                <Skeleton className="h-6 w-6 rounded" />
                              </div>
                            </div>
                          </div>
                        ))}
                      </>
                    ) : (
                      <>
                        {/* Coluna Lixeira - mostrar leads deletados */}
                        {column.id === "lixeira" ? (
                          trashLeads.length === 0 ? (
                            <div className="text-center py-8 text-gray-400 text-sm">
                              <Trash2 className="h-8 w-8 mx-auto mb-2 opacity-50" />
                              <p>Nenhum lead na lixeira</p>
                            </div>
                          ) : (
                            trashLeads.map((lead) => (
                              <div
                                key={`trash-${lead.id}`}
                                className="p-3 bg-white border rounded-lg shadow-sm hover:shadow-md transition-all cursor-pointer border-l-4 border-l-red-500 opacity-75"
                                onClick={(e) => {
                                  if (
                                    (e.target as HTMLElement).closest("button")
                                  ) {
                                    return;
                                  }
                                  handleEditLead(lead);
                                }}
                              >
                                <div className="flex items-center justify-between mb-2">
                                  <div className="flex items-center space-x-2">
                                    <Avatar className="h-7 w-7">
                                      <AvatarImage src="/placeholder.svg" />
                                      <AvatarFallback className="bg-gradient-to-br from-red-500 to-red-600 text-white text-xs">
                                        {lead.name
                                          .split(" ")
                                          .map((n: string) => n[0])
                                          .join("")}
                                      </AvatarFallback>
                                    </Avatar>
                                    <div>
                                      <h4 className="font-medium text-sm">
                                        {lead.name}
                                      </h4>
                                      <p className="text-xs text-gray-500 truncate max-w-[100px]">
                                        {lead.ocupation}
                                      </p>
                                    </div>
                                  </div>
                                  <Badge
                                    variant="outline"
                                    className="text-xs bg-red-100 text-red-800 border-0 py-0 px-1.5"
                                  >
                                    Lixeira
                                  </Badge>
                                </div>
                                <div className="flex justify-between items-center mb-2">
                                  <span className="text-xs text-gray-500">
                                    {lead.potentialValue || "Não informado"}
                                  </span>
                                  <span className="text-xs text-gray-400">
                                    Deletado em:{" "}
                                    {new Date(
                                      lead.deletedAt
                                    ).toLocaleDateString("pt-BR")}
                                  </span>
                                </div>
                                <div className="flex items-center justify-between pt-1 border-t border-gray-100">
                                  <span className="text-xs text-gray-500 truncate">
                                    {lead.observations || "Sem observações"}
                                  </span>
                                </div>
                              </div>
                            ))
                          )
                        ) : (
                          <>
                            {/* Leads do banco de dados */}
                            {filtrarLeads(dbLeads)
                              .filter(
                                (lead) =>
                                  (lead.status || "novos_leads") === column.id
                              )
                              .map((lead) => (
                                <div
                                  key={`db-${lead.id}`}
                                  draggable
                                  onDragStart={(e) =>
                                    handleDragStart(e, {
                                      ...lead,
                                      company: lead.ocupation,
                                      source: "Banco de Dados",
                                      status: lead.status || "novos_leads",
                                      score: 75,
                                      value:
                                        lead.potentialValue || "Não informado",
                                      lastContact: "Recém criado",
                                      tags: ["Novo"],
                                      avatar:
                                        "/placeholder.svg?height=40&width=40",
                                    })
                                  }
                                  onDragEnd={handleDragEnd}
                                  className={`p-3 bg-white border rounded-lg shadow-sm hover:shadow-md transition-all cursor-pointer border-l-4 border-l-blue-500 ${
                                    draggedItem?.id === lead.id
                                      ? "opacity-50 rotate-2 scale-105"
                                      : ""
                                  }`}
                                  onClick={(e) => {
                                    // Prevenir propagação se clicar em botões dentro do card
                                    if (
                                      (e.target as HTMLElement).closest(
                                        "button"
                                      )
                                    ) {
                                      return;
                                    }
                                    handleEditLead(lead);
                                  }}
                                >
                                  <div className="flex items-center justify-between mb-2">
                                    <div className="flex items-center space-x-2">
                                      <Avatar className="h-7 w-7">
                                        <AvatarImage src="/placeholder.svg" />
                                        <AvatarFallback className="bg-gradient-to-br from-blue-500 to-blue-600 text-white text-xs">
                                          {lead.name
                                            .split(" ")
                                            .map((n: string) => n[0])
                                            .join("")}
                                        </AvatarFallback>
                                      </Avatar>
                                      <div>
                                        <h4 className="font-medium text-sm">
                                          {lead.name}
                                        </h4>
                                        <p className="text-xs text-gray-500 truncate max-w-[100px]">
                                          {lead.ocupation}
                                        </p>
                                        {user?.role === "gerente" &&
                                          lead.creator && (
                                            <p className="text-xs text-blue-600 font-medium">
                                              👤 {lead.creator.name}
                                            </p>
                                          )}
                                      </div>
                                    </div>
                                    <div className="flex items-center gap-1">
                                      <div className="inline-flex items-center px-1.5 py-0.5 rounded-full text-xs font-medium text-blue-600 bg-blue-50">
                                        <Star className="h-3 w-3 mr-0.5" />
                                        75
                                      </div>
                                      {leadsWithMeetings.has(lead.id) && (
                                        <div className="inline-flex items-center px-1.5 py-0.5 rounded-full text-xs font-medium text-green-600 bg-green-50">
                                          <Video className="h-3 w-3 mr-0.5" />
                                          Reunião
                                        </div>
                                      )}
                                    </div>
                                  </div>

                                  <div className="flex justify-between items-center mb-2">
                                    <div className="flex flex-wrap gap-1">
                                      <Badge
                                        variant="outline"
                                        className="text-xs bg-blue-100 text-blue-800 border-0 py-0 px-1.5"
                                      >
                                        Novo
                                      </Badge>
                                    </div>
                                    <span className="text-xs font-medium text-green-600">
                                      {lead.potentialValue || "Não informado"}
                                    </span>
                                  </div>

                                  <div className="flex items-center justify-between pt-1 border-t border-gray-100">
                                    {editingCommentLeadId === lead.id ? (
                                      <div className="flex-1 mr-2">
                                        <Input
                                          value={commentValue}
                                          onChange={(e) =>
                                            setCommentValue(e.target.value)
                                          }
                                          onBlur={() => {
                                            if (
                                              commentValue.trim() !==
                                              (lead.observations ||
                                                "Recém criado")
                                            ) {
                                              handleSaveComment(
                                                lead.id,
                                                commentValue
                                              );
                                            } else {
                                              setEditingCommentLeadId(null);
                                            }
                                          }}
                                          onKeyDown={(e) => {
                                            if (e.key === "Enter") {
                                              e.currentTarget.blur();
                                            } else if (e.key === "Escape") {
                                              setCommentValue(
                                                lead.observations ||
                                                  "Recém criado"
                                              );
                                              setEditingCommentLeadId(null);
                                            }
                                          }}
                                          className="text-xs h-6 px-2 py-1"
                                          placeholder="Digite um comentário..."
                                          autoFocus
                                          disabled={savingComment === lead.id}
                                        />
                                      </div>
                                    ) : (
                                      <span
                                        className="text-xs text-gray-500 cursor-pointer hover:text-gray-700 hover:bg-gray-50 px-2 py-1 rounded transition-colors flex-1 mr-2"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          setEditingCommentLeadId(lead.id);
                                          setCommentValue(
                                            lead.observations || "Recém criado"
                                          );
                                        }}
                                        title="Clique para editar comentário"
                                      >
                                        {lead.observations || "Recém criado"}
                                      </span>
                                    )}

                                    {/* Seção de Propostas */}
                                    {leadProposalsMap[lead.id] &&
                                      leadProposalsMap[lead.id].length > 0 && (
                                        <div className="w-full mt-2 pt-2 border-t border-gray-200">
                                          <Button
                                            variant="ghost"
                                            size="sm"
                                            className="w-full h-auto p-2 text-xs justify-between"
                                            onClick={(e) => {
                                              e.stopPropagation();
                                              setExpandedLeadProposals(
                                                (prev) => {
                                                  const newSet = new Set(prev);
                                                  if (newSet.has(lead.id)) {
                                                    newSet.delete(lead.id);
                                                  } else {
                                                    newSet.add(lead.id);
                                                  }
                                                  return newSet;
                                                }
                                              );
                                            }}
                                          >
                                            <span className="flex items-center gap-1">
                                              📋 Propostas (
                                              {leadProposalsMap[lead.id].length}
                                              )
                                            </span>
                                            <ArrowRight
                                              className={`h-3 w-3 transition-transform ${
                                                expandedLeadProposals.has(
                                                  lead.id
                                                )
                                                  ? "rotate-90"
                                                  : ""
                                              }`}
                                            />
                                          </Button>
                                          {expandedLeadProposals.has(
                                            lead.id
                                          ) && (
                                            <div className="mt-2 space-y-2 bg-purple-50 p-2 rounded border border-purple-200">
                                              {leadProposalsMap[lead.id].map(
                                                (proposal: any) => (
                                                  <div
                                                    key={proposal.id}
                                                    className="bg-white p-2 rounded text-xs"
                                                    onClick={(e) =>
                                                      e.stopPropagation()
                                                    }
                                                  >
                                                    <div className="flex items-center justify-between mb-1">
                                                      <span className="font-medium text-gray-800 truncate">
                                                        {proposal.title ||
                                                          proposal.client}
                                                      </span>
                                                      {updatingProposalStage ===
                                                        proposal.id && (
                                                        <Loader2 className="h-3 w-3 animate-spin text-purple-600" />
                                                      )}
                                                    </div>
                                                    <Badge className="text-xs bg-purple-100 text-purple-800 mb-2">
                                                      {PROPOSAL_STAGE_LABELS[
                                                        proposal.stage
                                                      ] || proposal.stage}
                                                    </Badge>
                                                    <Select
                                                      value={proposal.stage}
                                                      onValueChange={(value) =>
                                                        handleAdvanceProposalStage(
                                                          proposal.id,
                                                          value,
                                                          lead.id
                                                        )
                                                      }
                                                      disabled={
                                                        updatingProposalStage ===
                                                        proposal.id
                                                      }
                                                    >
                                                      <SelectTrigger className="h-7 text-xs">
                                                        <SelectValue placeholder="Avançar fase" />
                                                      </SelectTrigger>
                                                      <SelectContent>
                                                        {Object.entries(
                                                          PROPOSAL_STAGE_LABELS
                                                        ).map(
                                                          ([key, label]) => (
                                                            <SelectItem
                                                              key={key}
                                                              value={key}
                                                            >
                                                              {label}
                                                            </SelectItem>
                                                          )
                                                        )}
                                                      </SelectContent>
                                                    </Select>
                                                  </div>
                                                )
                                              )}
                                            </div>
                                          )}
                                        </div>
                                      )}

                                    <div className="flex space-x-1">
                                      <Button
                                        variant="ghost"
                                        size="sm"
                                        className="h-6 w-6 p-0"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          handlePhoneCall(
                                            lead.phone,
                                            lead.name,
                                            lead.id
                                          );
                                        }}
                                        title="Ligar"
                                      >
                                        <Phone className="h-3 w-3 text-blue-600" />
                                      </Button>
                                      <Button
                                        variant="ghost"
                                        size="sm"
                                        className="h-6 w-6 p-0"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          handleWhatsApp(
                                            lead.phone,
                                            lead.name,
                                            lead.id
                                          );
                                        }}
                                        title="WhatsApp"
                                      >
                                        <MessageCircle className="h-3 w-3 text-green-600" />
                                      </Button>
                                    </div>
                                    <div className="flex space-x-1">
                                      <Button
                                        variant="ghost"
                                        size="sm"
                                        className="h-6 w-6 p-0"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          const currentIndex =
                                            pipelineColumns.findIndex(
                                              (col) =>
                                                col.id ===
                                                (lead.status || "novos_leads")
                                            );
                                          if (currentIndex > 0) {
                                            handleMoveStage(
                                              {
                                                ...lead,
                                                status:
                                                  lead.status || "novos_leads",
                                              },
                                              "prev"
                                            );
                                          }
                                        }}
                                        title="Etapa Anterior"
                                        disabled={
                                          pipelineColumns.findIndex(
                                            (col) =>
                                              col.id ===
                                              (lead.status || "novos_leads")
                                          ) === 0
                                        }
                                      >
                                        <ArrowLeft className="h-3 w-3 text-gray-600" />
                                      </Button>
                                      <Button
                                        variant="ghost"
                                        size="sm"
                                        className="h-6 w-6 p-0"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          const currentIndex =
                                            pipelineColumns.findIndex(
                                              (col) =>
                                                col.id ===
                                                (lead.status || "novos_leads")
                                            );
                                          if (
                                            currentIndex <
                                            pipelineColumns.length - 1
                                          ) {
                                            handleMoveStage(
                                              {
                                                ...lead,
                                                status:
                                                  lead.status || "novos_leads",
                                              },
                                              "next"
                                            );
                                          }
                                        }}
                                        title="Próxima Etapa"
                                        disabled={
                                          pipelineColumns.findIndex(
                                            (col) =>
                                              col.id ===
                                              (lead.status || "novos_leads")
                                          ) ===
                                          pipelineColumns.length - 1
                                        }
                                      >
                                        <ArrowRight className="h-3 w-3 text-gray-600" />
                                      </Button>
                                      <Button
                                        variant="ghost"
                                        size="sm"
                                        className="h-6 w-6 p-0"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          handleViewFullDetails({
                                            ...lead,
                                            company: lead.ocupation,
                                            source: "Banco de Dados",
                                            status:
                                              lead.status || "novos_leads",
                                            score: 75,
                                            value:
                                              lead.potentialValue ||
                                              "Não informado",
                                            lastContact: "Recém criado",
                                            tags: ["Novo"],
                                            avatar:
                                              "/placeholder.svg?height=40&width=40",
                                          });
                                        }}
                                        title="Ver Detalhes Completos"
                                      >
                                        <Eye className="h-3 w-3 text-gray-600" />
                                      </Button>
                                      <Button
                                        variant="ghost"
                                        size="sm"
                                        className="h-6 w-6 p-0"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          handleDeleteLead(lead.id, lead.name);
                                        }}
                                        title="Mover para Lixeira"
                                      >
                                        <Trash2 className="h-3 w-3 text-red-600" />
                                      </Button>
                                    </div>
                                  </div>
                                </div>
                              ))}
                          </>
                        )}
                      </>
                    )}

                    {/* Leads estáticos existentes */}
                    {!loadingLeads &&
                      leads
                        .filter((lead) => lead.status === column.id)
                        .map((lead) => (
                          <div
                            key={lead.id}
                            draggable
                            onDragStart={(e) => handleDragStart(e, lead)}
                            onDragEnd={handleDragEnd}
                            className={`p-3 bg-white border rounded-lg shadow-sm hover:shadow-md transition-all cursor-pointer ${
                              lead.score >= 80
                                ? "border-l-4 border-l-green-500"
                                : lead.score >= 60
                                ? "border-l-4 border-l-yellow-500"
                                : "border-l-4 border-l-red-500"
                            } ${
                              draggedItem?.id === lead.id
                                ? "opacity-50 rotate-2 scale-105"
                                : ""
                            }`}
                            onClick={(e) => {
                              // Prevenir propagação se clicar em botões dentro do card
                              if ((e.target as HTMLElement).closest("button")) {
                                return;
                              }
                              handleEditLead(lead);
                            }}
                          >
                            <div className="flex items-center justify-between mb-2">
                              <div className="flex items-center space-x-2">
                                <Avatar className="h-7 w-7">
                                  <AvatarImage
                                    src={lead.avatar || "/placeholder.svg"}
                                  />
                                  <AvatarFallback className="bg-gradient-to-br from-blue-500 to-blue-600 text-white text-xs">
                                    {lead.name
                                      .split(" ")
                                      .map((n: any) => n[0])
                                      .join("")}
                                  </AvatarFallback>
                                </Avatar>
                                <div>
                                  <h4 className="font-medium text-sm">
                                    {lead.name}
                                  </h4>
                                  <p className="text-xs text-gray-500 truncate max-w-[100px]">
                                    {lead.company}
                                  </p>
                                </div>
                              </div>
                              <div className="flex items-center gap-1">
                                <div
                                  className={`inline-flex items-center px-1.5 py-0.5 rounded-full text-xs font-medium ${getScoreColor(
                                    lead.score
                                  )}`}
                                >
                                  <Star className="h-3 w-3 mr-0.5" />
                                  {lead.score}
                                </div>
                                {leadsWithMeetings.has(lead.id) && (
                                  <div className="inline-flex items-center px-1.5 py-0.5 rounded-full text-xs font-medium text-green-600 bg-green-50">
                                    <Video className="h-3 w-3 mr-0.5" />
                                    Reunião
                                  </div>
                                )}
                              </div>
                            </div>

                            <div className="flex justify-between items-center mb-2">
                              <div className="flex flex-wrap gap-1">
                                {lead.tags.slice(0, 1).map((tag: any) => (
                                  <Badge
                                    key={tag}
                                    variant="outline"
                                    className={`text-xs ${getTagColor(
                                      tag
                                    )} border-0 py-0 px-1.5`}
                                  >
                                    {tag}
                                  </Badge>
                                ))}
                              </div>
                              <span className="text-xs font-medium text-green-600">
                                {lead.value}
                              </span>
                            </div>

                            {lead.simulations &&
                              lead.simulations.length > 0 && (
                                <div className="mb-2 pt-2 border-t border-gray-100">
                                  <div className="flex items-center justify-between mb-1">
                                    <span className="text-xs font-medium text-blue-600">
                                      📊 Simulações ({lead.simulations.length})
                                    </span>
                                  </div>
                                  <div className="space-y-1">
                                    {lead.simulations
                                      .slice(0, 2)
                                      .map((simulation: any, index: number) => (
                                        <div
                                          key={simulation.id}
                                          className="text-xs bg-blue-50 p-1 rounded"
                                        >
                                          <div className="flex justify-between">
                                            <span className="text-blue-700">
                                              R${" "}
                                              {simulation.creditoUnitario?.toLocaleString(
                                                "pt-BR"
                                              ) || "0"}
                                            </span>
                                            <span className="text-gray-500">
                                              {simulation.opcaoParcela}% -{" "}
                                              {simulation.prazoConsorcio} meses
                                            </span>
                                          </div>
                                        </div>
                                      ))}
                                    {lead.simulations.length > 2 && (
                                      <div className="text-xs text-gray-500 text-center">
                                        +{lead.simulations.length - 2} mais
                                      </div>
                                    )}
                                  </div>
                                </div>
                              )}

                            {/* Seção de Propostas */}
                            {leadProposalsMap[lead.id] &&
                              leadProposalsMap[lead.id].length > 0 && (
                                <div className="w-full mt-2 pt-2 border-t border-gray-200 mb-2">
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    className="w-full h-auto p-2 text-xs justify-between"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setExpandedLeadProposals((prev) => {
                                        const newSet = new Set(prev);
                                        if (newSet.has(lead.id)) {
                                          newSet.delete(lead.id);
                                        } else {
                                          newSet.add(lead.id);
                                        }
                                        return newSet;
                                      });
                                    }}
                                  >
                                    <span className="flex items-center gap-1">
                                      📋 Propostas (
                                      {leadProposalsMap[lead.id].length})
                                    </span>
                                    <ArrowRight
                                      className={`h-3 w-3 transition-transform ${
                                        expandedLeadProposals.has(lead.id)
                                          ? "rotate-90"
                                          : ""
                                      }`}
                                    />
                                  </Button>
                                  {expandedLeadProposals.has(lead.id) && (
                                    <div className="mt-2 space-y-2 bg-purple-50 p-2 rounded border border-purple-200">
                                      {leadProposalsMap[lead.id].map(
                                        (proposal: any) => (
                                          <div
                                            key={proposal.id}
                                            className="bg-white p-2 rounded text-xs"
                                            onClick={(e) => e.stopPropagation()}
                                          >
                                            <div className="flex items-center justify-between mb-1">
                                              <span className="font-medium text-gray-800 truncate">
                                                {proposal.title ||
                                                  proposal.client}
                                              </span>
                                              {updatingProposalStage ===
                                                proposal.id && (
                                                <Loader2 className="h-3 w-3 animate-spin text-purple-600" />
                                              )}
                                            </div>
                                            <Badge className="text-xs bg-purple-100 text-purple-800 mb-2">
                                              {PROPOSAL_STAGE_LABELS[
                                                proposal.stage
                                              ] || proposal.stage}
                                            </Badge>
                                            <Select
                                              value={proposal.stage}
                                              onValueChange={(value) =>
                                                handleAdvanceProposalStage(
                                                  proposal.id,
                                                  value,
                                                  lead.id
                                                )
                                              }
                                              disabled={
                                                updatingProposalStage ===
                                                proposal.id
                                              }
                                            >
                                              <SelectTrigger className="h-7 text-xs">
                                                <SelectValue placeholder="Avançar fase" />
                                              </SelectTrigger>
                                              <SelectContent>
                                                {Object.entries(
                                                  PROPOSAL_STAGE_LABELS
                                                ).map(([key, label]) => (
                                                  <SelectItem
                                                    key={key}
                                                    value={key}
                                                  >
                                                    {label}
                                                  </SelectItem>
                                                ))}
                                              </SelectContent>
                                            </Select>
                                          </div>
                                        )
                                      )}
                                    </div>
                                  )}
                                </div>
                              )}

                            <div className="flex items-center justify-between pt-1 border-t border-gray-100">
                              <div className="flex space-x-1">
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  className="h-6 w-6 p-0"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handlePhoneCall(
                                      lead.phone,
                                      lead.name,
                                      String(lead.id)
                                    );
                                  }}
                                  title="Ligar"
                                >
                                  <Phone className="h-3 w-3 text-blue-600" />
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  className="h-6 w-6 p-0"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleWhatsApp(
                                      lead.phone,
                                      lead.name,
                                      String(lead.id)
                                    );
                                  }}
                                  title="WhatsApp"
                                >
                                  <MessageCircle className="h-3 w-3 text-green-600" />
                                </Button>
                              </div>
                              <div className="flex space-x-1">
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  className="h-6 w-6 p-0"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    const currentIndex =
                                      pipelineColumns.findIndex(
                                        (col) => col.id === lead.status
                                      );
                                    if (currentIndex > 0) {
                                      handleMoveStage(lead, "prev");
                                    }
                                  }}
                                  title="Etapa Anterior"
                                  disabled={
                                    pipelineColumns.findIndex(
                                      (col) => col.id === lead.status
                                    ) === 0
                                  }
                                >
                                  <ArrowLeft className="h-3 w-3 text-gray-600" />
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  className="h-6 w-6 p-0"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    const currentIndex =
                                      pipelineColumns.findIndex(
                                        (col) => col.id === lead.status
                                      );
                                    if (
                                      currentIndex <
                                      pipelineColumns.length - 1
                                    ) {
                                      handleMoveStage(lead, "next");
                                    }
                                  }}
                                  title="Próxima Etapa"
                                  disabled={
                                    pipelineColumns.findIndex(
                                      (col) => col.id === lead.status
                                    ) ===
                                    pipelineColumns.length - 1
                                  }
                                >
                                  <ArrowRight className="h-3 w-3 text-gray-600" />
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  className="h-6 w-6 p-0"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleViewFullDetails(lead);
                                  }}
                                  title="Ver Detalhes Completos"
                                >
                                  <Eye className="h-3 w-3 text-gray-600" />
                                </Button>
                              </div>
                            </div>
                          </div>
                        ))}

                    {!loadingLeads && (
                      <Button
                        variant="ghost"
                        className="w-full border-2 border-dashed border-gray-300 h-10 text-gray-500 hover:border-gray-400 hover:bg-gray-50 rounded-lg text-sm"
                        onClick={() => {
                          setSelectedPipelineStatus(column.id);
                          setShowNewLead(true);
                        }}
                      >
                        <Plus className="mr-1 h-4 w-4" />
                        Adicionar
                      </Button>
                    )}
                  </CardContent>
                </Card>
              </div>
            ))
          )}
        </div>
      )}

      {/* Modal de Detalhes do Lead */}
      {selectedLead && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <Card className="w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>Detalhes do Lead</CardTitle>
                <Button variant="ghost" onClick={() => setSelectedLead(null)}>
                  ×
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center space-x-4">
                <Avatar className="h-16 w-16">
                  <AvatarImage
                    src={selectedLead.avatar || "/placeholder.svg"}
                  />
                  <AvatarFallback>
                    {selectedLead.name
                      .split(" ")
                      .map((n: string) => n[0])
                      .join("")}
                  </AvatarFallback>
                </Avatar>
                <div>
                  <h3 className="text-xl font-semibold">{selectedLead.name}</h3>
                  <p className="text-muted-foreground">
                    {selectedLead.company}
                  </p>
                  <div className="flex items-center space-x-2 mt-1">
                    <Badge className={getTagColor(selectedLead.tags[0])}>
                      {selectedLead.tags[0]}
                    </Badge>
                    <div
                      className={`px-2 py-1 rounded-full text-xs ${getScoreColor(
                        selectedLead.score
                      )}`}
                    >
                      Score: {selectedLead.score}
                    </div>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium">E-mail</label>
                  <p className="text-sm text-muted-foreground">
                    {selectedLead.email}
                  </p>
                </div>
                <div>
                  <label className="text-sm font-medium">Telefone</label>
                  <p className="text-sm text-muted-foreground">
                    {selectedLead.phone}
                  </p>
                </div>
                <div>
                  <label className="text-sm font-medium">Origem</label>
                  <p className="text-sm text-muted-foreground">
                    {selectedLead.source}
                  </p>
                </div>
                <div>
                  <label className="text-sm font-medium">Valor Potencial</label>
                  <p className="text-sm text-muted-foreground">
                    {selectedLead.value}
                  </p>
                </div>
                {user?.role === "gerente" && selectedLead.creator && (
                  <div>
                    <label className="text-sm font-medium">
                      Consultor Responsável
                    </label>
                    <p className="text-sm text-blue-600 font-medium">
                      {selectedLead.creator.name}
                    </p>
                  </div>
                )}
              </div>

              <div>
                <label className="text-sm font-medium">Tags</label>
                <div className="flex flex-wrap gap-1 mt-1">
                  {selectedLead.tags.map((tag: string) => (
                    <Badge
                      key={tag}
                      variant="outline"
                      className={getTagColor(tag)}
                    >
                      {tag}
                    </Badge>
                  ))}
                </div>
              </div>

              <div>
                <label className="text-sm font-medium flex items-center gap-2">
                  <BarChart3 className="h-4 w-4 text-blue-600" />
                  Simulações ({(selectedLead as any)?.files?.length || 0})
                </label>
                {(selectedLead as any)?.files &&
                (selectedLead as any).files.length > 0 ? (
                  <div className="space-y-2 mt-2">
                    {(selectedLead as any).files.map((file: any) => (
                      <div
                        key={file.id}
                        className="bg-gray-50 border border-gray-200 rounded-lg p-3 flex justify-between items-center"
                      >
                        <div>
                          <p className="text-sm font-medium text-gray-800">
                            {file.name}
                          </p>
                          <p className="text-xs text-gray-500">
                            {new Date(file.createdAt).toLocaleDateString(
                              "pt-BR"
                            )}
                          </p>
                        </div>
                        <a
                          href={file.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-blue-600 text-sm underline"
                        >
                          Abrir
                        </a>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="mt-2 p-3 bg-gray-50 border border-gray-200 rounded-lg text-center text-sm text-gray-500">
                    Nenhum documento vinculado.
                  </div>
                )}
              </div>

              <div className="flex space-x-2">
                <Button
                  className="flex-1"
                  onClick={() =>
                    handlePhoneCall(
                      selectedLead.phone,
                      selectedLead.name,
                      selectedLead.id
                    )
                  }
                >
                  <Phone className="mr-2 h-4 w-4" />
                  Ligar
                </Button>
                <Button
                  variant="outline"
                  className="flex-1"
                  onClick={() =>
                    handleSendEmail(
                      selectedLead.email,
                      selectedLead.name,
                      selectedLead.id
                    )
                  }
                >
                  <Mail className="mr-2 h-4 w-4" />
                  E-mail
                </Button>
                <Button
                  variant="outline"
                  className="flex-1"
                  onClick={() =>
                    handleWhatsApp(
                      selectedLead.phone,
                      selectedLead.name,
                      selectedLead.id
                    )
                  }
                >
                  <MessageCircle className="mr-2 h-4 w-4" />
                  WhatsApp
                </Button>
                <Button
                  variant="outline"
                  className="flex-1"
                  onClick={() => {
                    setShowScheduleMeeting(true);
                    checkGoogleConnection();
                  }}
                  disabled={checkingGoogle}
                >
                  <Video className="mr-2 h-4 w-4" />
                  {checkingGoogle ? "Verificando..." : "Reunião"}
                </Button>
              </div>

              <div className="flex justify-center mt-4">
                <Button
                  variant="outline"
                  onClick={() => handleScheduleMeetingOld(selectedLead)}
                  className="w-full"
                >
                  <Calendar className="mr-2 h-4 w-4" />
                  Agendar Reunião
                </Button>
              </div>

              {/* Seção de Reuniões Agendadas */}
              <div className="mt-6">
                <div className="flex items-center justify-between mb-3">
                  <h4 className="text-lg font-semibold text-gray-800 flex items-center gap-2">
                    <Video className="h-5 w-5 text-blue-600" />
                    Reuniões Agendadas
                  </h4>
                  {loadingMeetings && (
                    <div className="text-sm text-gray-500">Carregando...</div>
                  )}
                </div>

                {leadMeetings.length > 0 ? (
                  <div className="space-y-3">
                    {leadMeetings.map((meeting) => (
                      <div
                        key={meeting.id}
                        className="bg-blue-50 border border-blue-200 rounded-lg p-4"
                      >
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <h5 className="font-medium text-blue-900">
                              {meeting.title}
                            </h5>
                            <p className="text-sm text-blue-700 mt-1">
                              {meeting.description}
                            </p>
                            <div className="flex items-center gap-4 mt-2 text-xs text-blue-600">
                              <span>
                                📅{" "}
                                {new Date(
                                  meeting.startDateTime
                                ).toLocaleDateString("pt-BR")}
                              </span>
                              <span>
                                🕐{" "}
                                {new Date(
                                  meeting.startDateTime
                                ).toLocaleTimeString("pt-BR", {
                                  hour: "2-digit",
                                  minute: "2-digit",
                                })}
                              </span>
                              <span>⏱️ {meeting.duration} min</span>
                            </div>
                            {meeting.attendees && (
                              <div className="mt-2 text-xs text-blue-600">
                                👥 Participantes: {meeting.attendees}
                              </div>
                            )}
                          </div>
                          <div className="flex flex-col gap-2 ml-4">
                            {meeting.meetLink && (
                              <Button
                                size="sm"
                                variant="outline"
                                className="text-xs"
                                onClick={() =>
                                  window.open(meeting.meetLink, "_blank")
                                }
                              >
                                <Video className="h-3 w-3 mr-1" />
                                Entrar
                              </Button>
                            )}
                            <Badge
                              variant={
                                meeting.status === "confirmed"
                                  ? "default"
                                  : "secondary"
                              }
                              className="text-xs"
                            >
                              {meeting.status === "confirmed"
                                ? "Confirmada"
                                : meeting.status}
                            </Badge>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-6 text-gray-500">
                    <Video className="h-12 w-12 mx-auto mb-2 text-gray-300" />
                    <p>Nenhuma reunião agendada</p>
                    <p className="text-sm">
                      Clique em "Reunião" para agendar uma nova reunião
                    </p>
                  </div>
                )}
              </div>

              {/* Histórico de Follow-ups */}
              <div>
                <label className="text-sm font-medium">
                  Histórico de Follow-ups
                </label>
                <div className="max-h-40 overflow-y-auto border rounded p-2 bg-gray-50 mt-1">
                  {Array.isArray(leadDetailsFollowUpHistory) &&
                    leadDetailsFollowUpHistory.length === 0 && (
                      <div className="text-xs text-gray-400">
                        Nenhum follow-up registrado.
                      </div>
                    )}
                  {Array.isArray(leadDetailsFollowUpHistory) &&
                    leadDetailsFollowUpHistory.map((f, i) => (
                      <div
                        key={f.id || i}
                        className="mb-2 pb-2 border-b last:border-b-0 last:mb-0 last:pb-0"
                      >
                        <div className="text-xs text-gray-600">
                          {new Date(f.date).toLocaleString()} ({f.tipeOfContact}
                          )
                        </div>
                        <div className="text-sm">{f.observations}</div>
                        {f.dateNextContact && (
                          <div className="text-xs text-blue-600 mt-1">
                            Próximo contato:{" "}
                            {new Date(f.dateNextContact).toLocaleString()}
                          </div>
                        )}
                      </div>
                    ))}
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Modal Novo Lead */}
      <Dialog
        open={showNewLead}
        onOpenChange={(open) => {
          setShowNewLead(open);
          if (!open) {
            setSelectedPipelineStatus(null); // Resetar o status quando o modal é fechado
          }
        }}
      >
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-2xl font-bold bg-gradient-to-r from-blue-600 to-blue-500 bg-clip-text text-transparent">
              Novo Lead
            </DialogTitle>
            <p className="text-sm text-muted-foreground mt-1">
              Preencha os dados do novo lead para começar a acompanhá-lo
            </p>
          </DialogHeader>
          <form onSubmit={handleSaveLead} className="space-y-6">
            <div className="bg-gradient-to-br from-blue-50/50 to-blue-50/50 p-4 rounded-lg border border-blue-100">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label
                    htmlFor="lead-name"
                    className="text-sm font-semibold text-gray-700"
                  >
                    Nome Completo <span className="text-red-500">*</span>
                  </Label>
                  <Input
                    id="lead-name"
                    placeholder="Ex: João Silva"
                    value={formData.name}
                    onChange={(e) =>
                      setFormData({ ...formData, name: e.target.value })
                    }
                    className="bg-white border-gray-200 focus:border-blue-500 focus:ring-blue-500"
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label
                    htmlFor="lead-ocupation"
                    className="text-sm font-semibold text-gray-700"
                  >
                    Profissão
                  </Label>
                  <Input
                    id="lead-ocupation"
                    placeholder="Ex: Advogado"
                    value={formData.ocupation}
                    onChange={(e) =>
                      setFormData({ ...formData, ocupation: e.target.value })
                    }
                    className="bg-white border-gray-200 focus:border-blue-500 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
                <div className="space-y-2">
                  <Label
                    htmlFor="lead-email"
                    className="text-sm font-semibold text-gray-700"
                  >
                    E-mail <span className="text-red-500">*</span>
                  </Label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                    <Input
                      id="lead-email"
                      type="email"
                      placeholder="cliente@empresa.com"
                      value={formData.email}
                      onChange={(e) =>
                        setFormData({ ...formData, email: e.target.value })
                      }
                      className="bg-white border-gray-200 focus:border-blue-500 focus:ring-blue-500 pl-10"
                      required
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label
                    htmlFor="lead-phone"
                    className="text-sm font-semibold text-gray-700"
                  >
                    Telefone <span className="text-red-500">*</span>
                  </Label>
                  <div className="relative">
                    <Phone className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                    <Input
                      id="lead-phone"
                      placeholder="+55 11 99999-9999"
                      value={formData.phone}
                      onChange={(e) => {
                        const maskedValue = maskPhone(e.target.value);
                        setFormData({ ...formData, phone: maskedValue });
                      }}
                      className="bg-white border-gray-200 focus:border-blue-500 focus:ring-blue-500 pl-10"
                      required
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
                <div className="space-y-2">
                  <Label
                    htmlFor="lead-value"
                    className="text-sm font-semibold text-gray-700"
                  >
                    Valor Potencial
                  </Label>
                  <Input
                    id="lead-value"
                    placeholder="R$ 50.000,00"
                    value={formData.potentialValue}
                    onChange={(e) => {
                      const formatted = formatarMoedaBR(e.target.value);
                      setFormData({ ...formData, potentialValue: formatted });
                    }}
                    className="bg-white border-gray-200 focus:border-blue-500 focus:ring-blue-500"
                  />
                </div>
                <div className="space-y-2">
                  <Label
                    htmlFor="lead-product"
                    className="text-sm font-semibold text-gray-700"
                  >
                    Produto
                  </Label>
                  <Select
                    value={formData.product}
                    onValueChange={(value) =>
                      setFormData({ ...formData, product: value })
                    }
                  >
                    <SelectTrigger className="bg-white border-gray-200 focus:border-blue-500 focus:ring-blue-500">
                      <SelectValue placeholder="Selecione o produto" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="home_equity">Home Equity</SelectItem>
                      <SelectItem value="consorcio">Consórcio</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="mt-4 space-y-2">
                <Label
                  htmlFor="lead-notes"
                  className="text-sm font-semibold text-gray-700"
                >
                  Observações
                </Label>
                <Textarea
                  id="lead-notes"
                  placeholder="Informações adicionais sobre o lead..."
                  rows={4}
                  value={formData.observations}
                  onChange={(e) =>
                    setFormData({ ...formData, observations: e.target.value })
                  }
                  className="bg-white border-gray-200 focus:border-blue-500 focus:ring-blue-500 resize-none"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-4 border-t border-gray-200">
              <Button
                type="button"
                onClick={() => setShowNewLead(false)}
                variant="outline"
                disabled={loading}
                className="min-w-[120px]"
              >
                Cancelar
              </Button>
              <Button
                type="submit"
                disabled={loading}
                className="min-w-[120px] bg-gradient-to-r from-blue-600 to-blue-500 hover:from-blue-700 hover:to-blue-700 text-white shadow-lg hover:shadow-blue-500/50 transition-all duration-300"
              >
                {loading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Salvando...
                  </>
                ) : (
                  <>
                    <Plus className="mr-2 h-4 w-4" />
                    Adicionar Lead
                  </>
                )}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
      {showUploadModal && uploadingLead && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[60]">
          <Card className="w-full max-w-md">
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>Enviar Proposta</CardTitle>
                <Button variant="ghost" onClick={handleCancelUpload}>
                  ×
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="text-center">
                <p className="text-sm text-gray-600 mb-4">
                  Para mover o lead "{uploadingLead.name}" para "Proposta", você
                  precisa anexar o arquivo da proposta <b>ou</b> cadastrar uma
                  proposta completa.
                </p>
              </div>
              <div className="flex flex-col gap-2">
                <Button
                  className="w-full bg-blue-700 hover:bg-blue-800 text-white"
                  onClick={() => {
                    window.location.href = `/dashboard/propostas/nova?leadId=${uploadingLead.id}`;
                  }}
                >
                  + Cadastrar Proposta Completa
                </Button>
              </div>
              {/* <div className="space-y-2">
                <Label htmlFor="file-upload-lead">Arquivo da Proposta</Label>
                <div className="border-2 border-dashed border-gray-300 rounded-lg p-4 text-center hover:border-gray-400 transition-colors">
                  <input
                    id="file-upload-lead"
                    type="file"
                    accept=".pdf,.doc,.docx"
                    onChange={handleFileSelect}
                    className="hidden"
                  />
                  <label htmlFor="file-upload-lead" className="cursor-pointer">
                    <Upload className="mx-auto h-8 w-8 text-gray-400 mb-2" />
                    <p className="text-sm text-gray-600">
                      {selectedFile
                        ? selectedFile.name
                        : "Clique para selecionar arquivo"}
                    </p>
                    <p className="text-xs text-gray-500 mt-1">
                      PDF, DOC ou DOCX (máx. 10MB)
                    </p>
                  </label>
                </div>
              </div> */}
              {selectedFile && (
                <div className="bg-green-50 border border-green-200 rounded-lg p-3">
                  <p className="text-sm text-green-800">
                    <strong>Arquivo selecionado:</strong> {selectedFile.name}
                  </p>
                  <p className="text-xs text-green-600">
                    Tamanho: {(selectedFile.size / 1024 / 1024).toFixed(2)} MB
                  </p>
                </div>
              )}
              <div className="flex space-x-2">
                <Button
                  onClick={handleCancelUpload}
                  variant="outline"
                  className="flex-1"
                  disabled={uploadLoading}
                >
                  Cancelar
                </Button>
                <Button
                  onClick={handleUploadFile}
                  className="flex-1"
                  disabled={!selectedFile || uploadLoading}
                >
                  {uploadLoading ? "Enviando..." : "Enviar Proposta"}
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Modal de Agendamento */}
      {showScheduleModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <Card className="w-full max-w-md">
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>Agendar Reunião</CardTitle>
                <Button
                  variant="ghost"
                  onClick={() => {
                    setShowScheduleModal(false);
                    setScheduleData({
                      title: "",
                      description: "",
                      date: "",
                      time: "",
                      type: "reuniao",
                    });
                  }}
                >
                  ×
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label>Título da Reunião *</Label>
                <Input
                  value={scheduleData.title}
                  onChange={(e) =>
                    setScheduleData({ ...scheduleData, title: e.target.value })
                  }
                  placeholder="Ex: Reunião de Negócios"
                  required
                />
              </div>
              <div>
                <Label>Descrição (Opcional)</Label>
                <Textarea
                  value={scheduleData.description}
                  onChange={(e) =>
                    setScheduleData({
                      ...scheduleData,
                      description: e.target.value,
                    })
                  }
                  placeholder="Detalhes da reunião, participantes, etc."
                  rows={3}
                />
              </div>
              <div>
                <Label>Data da Reunião *</Label>
                <Input
                  type="date"
                  value={scheduleData.date}
                  onChange={(e) =>
                    setScheduleData({ ...scheduleData, date: e.target.value })
                  }
                  required
                />
              </div>
              <div>
                <Label>Horário da Reunião *</Label>
                <Input
                  type="time"
                  value={scheduleData.time}
                  onChange={(e) =>
                    setScheduleData({ ...scheduleData, time: e.target.value })
                  }
                  required
                />
              </div>
              <div className="flex space-x-2">
                <Button
                  variant="outline"
                  onClick={() => {
                    setShowScheduleModal(false);
                    setScheduleData({
                      title: "",
                      description: "",
                      date: "",
                      time: "",
                      type: "reuniao",
                    });
                  }}
                >
                  Cancelar
                </Button>
                <Button onClick={handleSaveSchedule} disabled={loading}>
                  Agendar
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Modal de Detalhes Completos */}
      {showFullDetailsModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <Card className="w-full max-w-4xl max-h-[90vh] overflow-y-auto">
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>
                  {isEditingLead ? "Editar Lead" : "Detalhes Completos - Lead"}
                </CardTitle>
                <div className="flex items-center gap-2">
                  {!isEditingLead && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={startEditingLead}
                      className="text-green-600 border-green-200 hover:bg-green-50"
                    >
                      <Edit className="h-4 w-4 mr-1" />
                      Editar Lead
                    </Button>
                  )}
                  <Button variant="ghost" onClick={closeFullDetailsModal}>
                    ×
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-6">
              {loadingFullDetails ? (
                <div className="space-y-6">
                  <div className="border rounded-lg p-6 space-y-4">
                    <div className="h-6 w-48 bg-muted animate-pulse rounded-md" />
                    <div className="space-y-2">
                      <div className="h-4 w-full bg-muted animate-pulse rounded-md" />
                      <div className="h-4 w-2/3 bg-muted animate-pulse rounded-md" />
                      <div className="h-4 w-3/4 bg-muted animate-pulse rounded-md" />
                    </div>
                  </div>
                  <div className="border rounded-lg p-6 space-y-4">
                    <div className="h-6 w-48 bg-muted animate-pulse rounded-md" />
                    <div className="space-y-2">
                      <div className="h-4 w-full bg-muted animate-pulse rounded-md" />
                      <div className="h-4 w-2/3 bg-muted animate-pulse rounded-md" />
                    </div>
                  </div>
                </div>
              ) : fullDetailsData ? (
                <div className="space-y-6">
                  {/* Seção Principal do Lead */}
                  <div className="border border-blue-200 rounded-lg p-6 bg-blue-50">
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="text-lg font-semibold text-blue-800 flex items-center">
                        👤 Informações do Lead
                      </h3>
                      {isEditingLead && (
                        <div className="flex items-center gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={cancelEditingLead}
                            className="text-gray-600"
                          >
                            Cancelar
                          </Button>
                          <Button
                            size="sm"
                            onClick={saveLeadChanges}
                            disabled={savingLead}
                            className="bg-green-600 hover:bg-green-700"
                          >
                            {savingLead ? (
                              <>
                                <Loader2 className="h-4 w-4 mr-1 animate-spin" />
                                Salvando...
                              </>
                            ) : (
                              "Salvar"
                            )}
                          </Button>
                        </div>
                      )}
                    </div>

                    {/* Header com Avatar */}
                    <div className="flex items-center space-x-4 mb-6">
                      <Avatar className="h-16 w-16">
                        <AvatarImage
                          src={
                            fullDetailsData.lead?.avatar || "/placeholder.svg"
                          }
                        />
                        <AvatarFallback className="bg-gradient-to-br from-blue-500 to-blue-600 text-white text-lg">
                          {(isEditingLead
                            ? editingLead?.name
                            : fullDetailsData.lead?.name
                          )
                            ?.split(" ")
                            .map((n: string) => n[0])
                            .join("")}
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <div className="flex items-center space-x-2 mt-2">
                          {fullDetailsData.lead?.tags && (
                            <Badge className="bg-blue-100 text-blue-800">
                              {Array.isArray(fullDetailsData.lead.tags)
                                ? fullDetailsData.lead.tags[0]
                                : fullDetailsData.lead.tags}
                            </Badge>
                          )}
                          {fullDetailsData.lead?.score && (
                            <div className="px-2 py-1 rounded-full text-xs bg-green-100 text-green-800">
                              Score: {fullDetailsData.lead.score}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Grid de Informações */}
                    <div className="grid grid-cols-2 gap-4 text-sm">
                      <div>
                        <label className="font-medium text-gray-700">
                          Nome:
                        </label>
                        {isEditingLead ? (
                          <Input
                            value={editingLead?.name || ""}
                            onChange={(e) =>
                              setEditingLead((prev: any) => ({
                                ...prev,
                                name: e.target.value,
                              }))
                            }
                            className="mt-1"
                            placeholder="Nome completo do lead"
                          />
                        ) : (
                          <p className="text-gray-600">
                            {fullDetailsData.lead?.name || "Não informado"}
                          </p>
                        )}
                      </div>
                      <div>
                        <label className="font-medium text-gray-700">
                          E-mail:
                        </label>
                        {isEditingLead ? (
                          <Input
                            type="email"
                            value={editingLead?.email || ""}
                            onChange={(e) =>
                              setEditingLead((prev: any) => ({
                                ...prev,
                                email: e.target.value,
                              }))
                            }
                            className="mt-1"
                            placeholder="lead@email.com"
                          />
                        ) : (
                          <p className="text-gray-600">
                            {fullDetailsData.lead?.email || "Não informado"}
                          </p>
                        )}
                      </div>
                      <div>
                        <label className="font-medium text-gray-700">
                          Telefone:
                        </label>
                        {isEditingLead ? (
                          <Input
                            value={editingLead?.phone || ""}
                            onChange={(e) => {
                              const maskedValue = maskPhone(e.target.value);
                              setEditingLead((prev: any) => ({
                                ...prev,
                                phone: maskedValue,
                              }));
                            }}
                            className="mt-1"
                            placeholder="+55 11 99999-9999"
                          />
                        ) : (
                          <p className="text-gray-600">
                            {fullDetailsData.lead?.phone || "Não informado"}
                          </p>
                        )}
                      </div>
                      <div>
                        <label className="font-medium text-gray-700">
                          Ocupação:
                        </label>
                        {isEditingLead ? (
                          <Input
                            value={editingLead?.ocupation || ""}
                            onChange={(e) =>
                              setEditingLead((prev: any) => ({
                                ...prev,
                                ocupation: e.target.value,
                              }))
                            }
                            className="mt-1"
                            placeholder="Profissão do lead"
                          />
                        ) : (
                          <p className="text-gray-600">
                            {fullDetailsData.lead?.ocupation || "Não informado"}
                          </p>
                        )}
                      </div>
                      <div>
                        <label className="font-medium text-gray-700">
                          Valor Potencial:
                        </label>
                        {isEditingLead ? (
                          <Input
                            value={editingLead?.potentialValue || ""}
                            onChange={(e) => {
                              const formatted = formatarMoedaBR(e.target.value);
                              setEditingLead((prev: any) => ({
                                ...prev,
                                potentialValue: formatted,
                              }));
                            }}
                            className="mt-1"
                            placeholder="R$ 0,00"
                          />
                        ) : (
                          <p className="text-gray-600 font-semibold text-green-600">
                            {fullDetailsData.lead?.potentialValue ||
                              fullDetailsData.lead?.value ||
                              "Não informado"}
                          </p>
                        )}
                      </div>

                      <div>
                        <label className="font-medium text-gray-700">
                          Produto:
                        </label>
                        {isEditingLead ? (
                          <Select
                            value={editingLead?.product || ""}
                            onValueChange={(value) =>
                              setEditingLead((prev: any) => ({
                                ...prev,
                                product: value,
                              }))
                            }
                          >
                            <SelectTrigger className="mt-1">
                              <SelectValue placeholder="Selecione o produto" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="home_equity">
                                Home Equity
                              </SelectItem>
                              <SelectItem value="consorcio">
                                Consórcio
                              </SelectItem>
                              <SelectItem value="outros">Outros</SelectItem>
                            </SelectContent>
                          </Select>
                        ) : (
                          <p className="text-gray-600">
                            {fullDetailsData.lead?.product ||
                              "Não especificado"}
                          </p>
                        )}
                      </div>
                      <div>
                        <label className="font-medium text-gray-700">
                          Origem:
                        </label>
                        <p className="text-gray-600">
                          {fullDetailsData.lead?.source || "Não informado"}
                        </p>
                      </div>
                      <div>
                        <label className="font-medium text-gray-700">
                          Último Contato:
                        </label>
                        <p className="text-gray-600">
                          {fullDetailsData.lead?.lastContact || "Não informado"}
                        </p>
                      </div>
                      {fullDetailsData.lead?.createdAt && (
                        <div>
                          <label className="font-medium text-gray-700">
                            Criado em:
                          </label>
                          <p className="text-gray-600">
                            {new Date(
                              fullDetailsData.lead.createdAt
                            ).toLocaleString("pt-BR")}
                          </p>
                        </div>
                      )}
                      {fullDetailsData.lead?.updatedAt && (
                        <div>
                          <label className="font-medium text-gray-700">
                            Atualizado em:
                          </label>
                          <p className="text-gray-600">
                            {new Date(
                              fullDetailsData.lead.updatedAt
                            ).toLocaleString("pt-BR")}
                          </p>
                        </div>
                      )}
                    </div>

                    {/* Seção de Mudança de Etapa */}
                    <div className="mt-4 pt-4 border-t border-blue-200">
                      <label className="font-medium text-gray-700 mb-3 block">
                        Etapa/Fase do Lead:
                      </label>
                      <div className="flex items-center gap-3 flex-wrap">
                        <div className="flex-1 min-w-[200px]">
                          <Select
                            value={
                              fullDetailsData.lead?.status || "novos_leads"
                            }
                            onValueChange={(value) => {
                              if (value === "proposta") {
                                // Se escolher proposta, abrir modal de upload
                                setUploadingLead(fullDetailsData.lead);
                                setShowUploadModal(true);
                              } else {
                                // Para outras etapas, atualizar diretamente
                                handleChangeLeadStageTo(value);
                              }
                            }}
                          >
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              {pipelineColumns.map((column) => (
                                <SelectItem key={column.id} value={column.id}>
                                  {column.title ||
                                    LEAD_STATUS_LABELS[column.id] ||
                                    column.id}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                        <Button
                          variant="default"
                          size="sm"
                          onClick={() => {
                            if (fullDetailsData?.lead) {
                              setUploadingLead(fullDetailsData.lead);
                              setShowUploadModal(true);
                            }
                          }}
                          className="bg-purple-600 hover:bg-purple-700 text-white flex items-center gap-2"
                        >
                          <Upload className="h-4 w-4" />
                          Avançar para Proposta
                        </Button>
                      </div>
                    </div>

                    {/* Observações */}
                    <div className="mt-4 pt-4 border-t border-blue-200">
                      <label className="font-medium text-gray-700">
                        Observações:
                      </label>
                      {isEditingLead ? (
                        <Textarea
                          value={editingLead?.observations || ""}
                          onChange={(e) =>
                            setEditingLead((prev: any) => ({
                              ...prev,
                              observations: e.target.value,
                            }))
                          }
                          className="mt-1"
                          rows={3}
                          placeholder="Observações sobre o lead..."
                        />
                      ) : (
                        <p className="text-gray-600 mt-1">
                          {fullDetailsData.lead?.observations ||
                            "Sem observações"}
                        </p>
                      )}
                    </div>

                    {/* Informações do Criador */}
                    {fullDetailsData.lead?.creator && (
                      <div className="mt-4 pt-4 border-t border-blue-200">
                        <label className="font-medium text-gray-700">
                          Consultor Responsável:
                        </label>
                        <p className="text-blue-600 font-medium">
                          {fullDetailsData.lead.creator.name}
                        </p>
                      </div>
                    )}
                  </div>

                  {/* Seção de Propostas */}
                  {leadProposals && leadProposals.length > 0 && (
                    <div className="border border-purple-200 rounded-lg p-6 bg-purple-50">
                      <h4 className="text-lg font-semibold text-purple-800 mb-4 flex items-center">
                        📋 Propostas ({leadProposals.length})
                      </h4>
                      <div className="space-y-4">
                        {leadProposals.map((proposal: any) => (
                          <div
                            key={proposal.id}
                            className="bg-white p-4 rounded-lg border border-purple-200"
                          >
                            <div className="flex justify-between items-start mb-3">
                              <div className="flex-1">
                                <h5 className="font-semibold text-gray-800 mb-1">
                                  {proposal.title ||
                                    `Proposta - ${proposal.client}`}
                                </h5>
                                <div className="flex items-center gap-4 text-sm text-gray-600">
                                  <span>
                                    <strong>Cliente:</strong> {proposal.client}
                                  </span>
                                  {proposal.value && (
                                    <span>
                                      <strong>Valor:</strong> {proposal.value}
                                    </span>
                                  )}
                                </div>
                                <div className="mt-2">
                                  <Badge className="bg-purple-100 text-purple-800">
                                    Fase Atual:{" "}
                                    {PROPOSAL_STAGE_LABELS[proposal.stage] ||
                                      proposal.stage}
                                  </Badge>
                                </div>
                              </div>
                            </div>
                            <div className="mt-3 pt-3 border-t border-purple-100">
                              <Label className="text-sm font-medium text-gray-700 mb-2 block">
                                Avançar para Fase:
                              </Label>
                              <div className="flex gap-2 items-center">
                                <Select
                                  value={proposal.stage}
                                  onValueChange={(value) =>
                                    handleAdvanceProposalStage(
                                      proposal.id,
                                      value,
                                      fullDetailsData?.lead?.id
                                    )
                                  }
                                  disabled={
                                    updatingProposalStage === proposal.id
                                  }
                                >
                                  <SelectTrigger className="flex-1">
                                    <SelectValue placeholder="Selecione a fase" />
                                  </SelectTrigger>
                                  <SelectContent>
                                    {Object.entries(PROPOSAL_STAGE_LABELS).map(
                                      ([key, label]) => (
                                        <SelectItem key={key} value={key}>
                                          {label}
                                        </SelectItem>
                                      )
                                    )}
                                  </SelectContent>
                                </Select>
                                {updatingProposalStage === proposal.id && (
                                  <Loader2 className="h-4 w-4 animate-spin text-purple-600" />
                                )}
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Seção de Follow-ups */}
                  {fullDetailsData.lead?.followups &&
                    fullDetailsData.lead.followups.length > 0 && (
                      <div className="border border-orange-200 rounded-lg p-6 bg-orange-50">
                        <h4 className="text-lg font-semibold text-orange-800 mb-4 flex items-center">
                          📞 Histórico de Follow-ups (
                          {fullDetailsData.lead.followups.length})
                        </h4>
                        <div className="max-h-64 overflow-y-auto space-y-3">
                          {fullDetailsData.lead.followups
                            .sort(
                              (a: any, b: any) =>
                                new Date(b.date).getTime() -
                                new Date(a.date).getTime()
                            )
                            .map((followup: any, index: number) => (
                              <div
                                key={followup.id || index}
                                className="bg-white p-4 rounded-lg border border-orange-200"
                              >
                                <div className="flex justify-between items-start mb-2">
                                  <span className="text-xs text-orange-600 font-medium uppercase bg-orange-100 px-2 py-1 rounded">
                                    {followup.tipeOfContact ||
                                      followup.type ||
                                      "Contato"}
                                  </span>
                                  <span className="text-xs text-gray-500">
                                    {new Date(followup.date).toLocaleString(
                                      "pt-BR"
                                    )}
                                  </span>
                                </div>
                                <p className="text-sm text-gray-700 mb-2">
                                  {followup.observations ||
                                    followup.observation}
                                </p>
                                {followup.dateNextContact && (
                                  <div className="text-xs text-blue-600 bg-blue-50 px-2 py-1 rounded">
                                    <strong>Próximo contato:</strong>{" "}
                                    {new Date(
                                      followup.dateNextContact
                                    ).toLocaleString("pt-BR")}
                                  </div>
                                )}
                              </div>
                            ))}
                        </div>
                      </div>
                    )}

                  {/* Ações Rápidas */}
                  <div className="border border-gray-200 rounded-lg p-6 bg-gray-50">
                    <h4 className="text-lg font-semibold text-gray-800 mb-4 flex items-center">
                      ⚡ Ações Rápidas
                    </h4>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                      <Button
                        className="flex-1"
                        onClick={() => {
                          handlePhoneCall(
                            fullDetailsData.lead?.phone,
                            fullDetailsData.lead?.name,
                            fullDetailsData.lead?.id
                          );
                          closeFullDetailsModal();
                        }}
                      >
                        <Phone className="mr-2 h-4 w-4" />
                        Ligar
                      </Button>
                      <Button
                        variant="outline"
                        className="flex-1"
                        onClick={() => {
                          handleSendEmail(
                            fullDetailsData.lead?.email,
                            fullDetailsData.lead?.name,
                            fullDetailsData.lead?.id
                          );
                          closeFullDetailsModal();
                        }}
                      >
                        <Mail className="mr-2 h-4 w-4" />
                        E-mail
                      </Button>
                      <Button
                        variant="outline"
                        className="flex-1"
                        onClick={() => {
                          handleWhatsApp(
                            fullDetailsData.lead?.phone,
                            fullDetailsData.lead?.name,
                            fullDetailsData.lead?.id
                          );
                          setShowFullDetailsModal(false);
                        }}
                      >
                        <MessageCircle className="mr-2 h-4 w-4" />
                        WhatsApp
                      </Button>
                      <Button
                        variant="outline"
                        className="flex-1"
                        onClick={() => {
                          closeFullDetailsModal();
                          handleScheduleMeetingOld(fullDetailsData.lead);
                        }}
                      >
                        <Calendar className="mr-2 h-4 w-4" />
                        Agendar
                      </Button>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="text-center py-8">
                  <p className="text-gray-500">Nenhum dado disponível</p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {/* Modal de Agendamento de Reunião */}
      {showScheduleMeeting && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <Card className="w-full max-w-md">
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>Agendar Reunião</CardTitle>
                <Button
                  variant="ghost"
                  onClick={() => setShowScheduleMeeting(false)}
                >
                  ×
                </Button>
              </div>
              {!googleConnected && (
                <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3 mt-2">
                  <div className="flex items-center">
                    <div className="text-yellow-600 mr-2">⚠️</div>
                    <div className="text-sm text-yellow-800">
                      <strong>Google não conectado:</strong> Você precisa
                      conectar sua conta Google primeiro.
                      <a
                        href="/agenda"
                        target="_blank"
                        className="text-blue-600 underline ml-1"
                      >
                        Conectar agora
                      </a>
                    </div>
                  </div>
                </div>
              )}
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="meeting-title">Título da Reunião</Label>
                <Input
                  id="meeting-title"
                  placeholder="Ex: Reunião de apresentação"
                  value={meetingForm.title}
                  onChange={(e) =>
                    setMeetingForm({ ...meetingForm, title: e.target.value })
                  }
                />
              </div>

              <div>
                <Label htmlFor="meeting-description">Descrição</Label>
                <Textarea
                  id="meeting-description"
                  placeholder="Descrição da reunião..."
                  value={meetingForm.description}
                  onChange={(e) =>
                    setMeetingForm({
                      ...meetingForm,
                      description: e.target.value,
                    })
                  }
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="meeting-date">Data</Label>
                  <Input
                    id="meeting-date"
                    type="date"
                    value={meetingForm.date}
                    onChange={(e) =>
                      setMeetingForm({ ...meetingForm, date: e.target.value })
                    }
                  />
                </div>
                <div>
                  <Label htmlFor="meeting-time">Horário</Label>
                  <Input
                    id="meeting-time"
                    type="time"
                    value={meetingForm.time}
                    onChange={(e) =>
                      setMeetingForm({ ...meetingForm, time: e.target.value })
                    }
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="meeting-duration">Duração (minutos)</Label>
                <Select
                  value={meetingForm.duration}
                  onValueChange={(value) =>
                    setMeetingForm({ ...meetingForm, duration: value })
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="30">30 minutos</SelectItem>
                    <SelectItem value="60">1 hora</SelectItem>
                    <SelectItem value="90">1h 30min</SelectItem>
                    <SelectItem value="120">2 horas</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="meeting-attendees">
                  Participantes (emails separados por vírgula)
                </Label>
                <Input
                  id="meeting-attendees"
                  placeholder="email1@exemplo.com, email2@exemplo.com"
                  value={meetingForm.attendees}
                  onChange={(e) =>
                    setMeetingForm({
                      ...meetingForm,
                      attendees: e.target.value,
                    })
                  }
                />
              </div>

              <div className="flex space-x-2">
                <Button
                  variant="outline"
                  className="flex-1"
                  onClick={() => setShowScheduleMeeting(false)}
                >
                  Cancelar
                </Button>
                <Button
                  className="flex-1"
                  onClick={handleScheduleMeeting}
                  disabled={
                    loading ||
                    !meetingForm.title ||
                    !meetingForm.date ||
                    !meetingForm.time ||
                    !googleConnected
                  }
                >
                  {loading
                    ? "Agendando..."
                    : !googleConnected
                    ? "Conecte o Google"
                    : "Agendar Reunião"}
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
