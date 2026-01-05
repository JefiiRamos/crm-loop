"use client";

import React, { useEffect, useRef, useState } from "react";
import styles from "./whatsapp-styles.module.scss"; // Estilos específicos do WhatsApp com melhor overflow e modo escuro
import {
  parseDate,
  formatDateForDisplay,
  createScheduleDateTime,
  createLocalScheduleDateTime,
  isValidScheduleDate,
  toISOString,
  formatUTCToLocal,
  formatUTCToLocalWithFormat,
} from "@/lib/dateUtils";
import {
  Send,
  Mic,
  StopCircle,
  Volume2,
  FileText,
  Download,
  Image as ImageIcon,
  Video,
  Tag,
  Plus,
  CheckCircle2,
  X,
  Layers,
  Search,
  Zap,
  Clock,
  Archive,
  Maximize,
  Minimize,
  User,
  Phone,
  Mail,
  Briefcase,
  DollarSign,
  Edit,
  Save,
  Calendar,
} from "lucide-react";

function formatBRPhone(raw?: string | null): string {
  if (!raw) return "";
  const digits = String(raw).replace(/\D/g, "");

  let rest = digits;
  let prefix = "";
  if (digits.startsWith("55")) {
    prefix = "+55 ";
    rest = digits.slice(2);
  }

  if (rest.length === 11) {
    const ddd = rest.slice(0, 2);
    const num = rest.slice(2);
    return `${prefix}(${ddd}) ${num.slice(0, 5)}-${num.slice(5)}`;
  }
  if (rest.length === 10) {
    const ddd = rest.slice(0, 2);
    const num = rest.slice(2);
    return `${prefix}(${ddd}) ${num.slice(0, 4)}-${num.slice(4)}`;
  }
  if (rest.length === 9) return `${prefix}${rest.slice(0, 5)}-${rest.slice(5)}`;
  if (rest.length === 8) return `${prefix}${rest.slice(0, 4)}-${rest.slice(4)}`;

  if (digits.length >= 12 && digits.startsWith("55")) return `+${digits}`;
  return digits;
}

// Função para formatar moeda brasileira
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

interface Contact {
  id: string;
  name?: string;
  phone?: string;
  avatarUrl?: string;
}

interface Tag {
  id: string;
  name: string;
  color: string;
  _count?: {
    contacts: number;
  };
}

interface LastMessage {
  id: string;
  text?: string;
  timestamp: string;
  direction: "inbound" | "outbound";
}

interface Chat {
  id: string;
  contact?: Contact;
  sessionName: string;
  sessionId: string;
  tags?: Tag[];
  lastMessage?: LastMessage;
  chatId: string;
  archived?: boolean;
}

interface Message {
  id: string;
  text?: string;
  caption?: string;
  timestamp: string;
  direction: "inbound" | "outbound";
  fromType: string;
  channel: string;
  type?: string;
  mediaUrl?: string;
  fileName?: string;
  mediaType?: string;
  body?: string;
  mimetype?: string;
}

import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { QuickReply } from "@prisma/client";
import { useSession } from "next-auth/react";
import { useToast } from "@/hooks/use-toast";

const WhatsAppChats = () => {
  const [chats, setChats] = useState<Chat[]>([]);
  const [selectedChat, setSelectedChat] = useState<Chat | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(true);
  const [messagesLoading, setMessagesLoading] = useState(false);
  const [backgroundUpdate, setBackgroundUpdate] = useState(false);
  const [lastUpdate, setLastUpdate] = useState<Date | null>(null);
  const [newMessage, setNewMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [showSuccessMessage, setShowSuccessMessage] = useState(false);
  const [availableTags, setAvailableTags] = useState<Tag[]>([]);
  const [showTagModal, setShowTagModal] = useState(false);
  const [selectedChatForTags, setSelectedChatForTags] = useState<Chat | null>(
    null
  );
  console.log(selectedChatForTags);
  const { data: session } = useSession();
  const { toast } = useToast();
  useEffect(() => {
    if (!session?.user?.id) return;

    fetch("/api/quick-replies", {
      headers: { "x-user-id": session.user.id },
    })
      .then((res) => res.json())
      .then(setQuickReplies);
  }, [session?.user?.id]);

  // Carregar pipelines quando a sessão estiver disponível
  useEffect(() => {
    if (session?.user?.email) {
      const fetchPipelines = async () => {
        if (!session?.user?.email) return;

        setLoadingPipelines(true);
        try {
          const response = await fetch(
            `/api/pipelines?userEmail=${encodeURIComponent(session.user.email)}`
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
              },
              {
                id: "primeiro_contato",
                title: "Primeiro Contato",
                color: "bg-blue-500",
              },
              {
                id: "agendamento",
                title: "Agendamento",
                color: "bg-yellow-500",
              },
              { id: "reuniao", title: "Reunião", color: "bg-orange-500" },
              {
                id: "negociacao",
                title: "Negociação",
                color: "bg-green-500",
              },
            ]);
          }
        } catch (error) {
          console.error("Erro ao carregar pipelines:", error);
        } finally {
          setLoadingPipelines(false);
        }
      };
      fetchPipelines();
    }
  }, [session?.user?.email]);
  const [quickReplies, setQuickReplies] = useState<QuickReply[]>([]);
  const [showQuickRepliesModal, setShowQuickRepliesModal] = useState(false);
  const [newReplyTitle, setNewReplyTitle] = useState("");
  const [newReplyContent, setNewReplyContent] = useState("");
  const [quickReplyFilter, setQuickReplyFilter] = useState<
    "all" | "text" | "image" | "video" | "audio" | "document"
  >("all");
  const fetchQuickReplies = async () => {
    try {
      const res = await fetch("/api/quick-replies");
      const data = await res.json();
      if (Array.isArray(data)) {
        setQuickReplies(data);
      }
    } catch (err) {
      console.error("Erro ao buscar quick replies:", err);
    }
  };
  function getQuickReplyType(
    qr: QuickReply
  ): "text" | "image" | "audio" | "video" | "document" {
    if (qr.imageUrl) return "image";
    if (qr.audioUrl) return "audio";
    if (qr.videoUrl) return "video";
    if (qr.documentUrl) return "document";
    return "text";
  }

  function getQuickReplyMediaUrl(qr: QuickReply): string | null {
    return qr.imageUrl || qr.audioUrl || qr.videoUrl || qr.documentUrl || null;
  }
  // Criar nova QuickReply
  const createQuickReply = async () => {
    if (!newReplyTitle.trim() || !newReplyContent.trim()) return;
    try {
      const res = await fetch("/api/quick-replies", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: newReplyTitle,
          content: newReplyContent,
        }),
      });
      const data = await res.json();
      if (data?.id) {
        setQuickReplies((prev) => [data, ...prev]);
        setNewReplyTitle("");
        setNewReplyContent("");
      }
    } catch (err) {
      console.error("Erro ao criar quick reply:", err);
    }
  };

  // Excluir QuickReply
  const deleteQuickReply = async (id: string) => {
    try {
      await fetch("/api/quick-replies", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });
      setQuickReplies((prev) => prev.filter((qr) => qr.id !== id));
    } catch (err) {
      console.error("Erro ao excluir quick reply:", err);
    }
  };
  useEffect(() => {
    fetchQuickReplies();
  }, []);

  const [showQrReconnectModal, setShowQrReconnectModal] = useState(false);
  const [qrReconnectInfo, setQrReconnectInfo] = useState<{
    session: string;
    number: string;
    qrCode?: { base64Image: string };
  } | null>(null);

  useEffect(() => {
    if (!showQrReconnectModal || !qrReconnectInfo?.session) return;

    let interval: NodeJS.Timeout;

    const pollStatus = async () => {
      try {
        const resp = await fetch(
          `https://whatsapp.drzeuscapital.com.br/${qrReconnectInfo.session}/status`
        );
        const data = await resp.json();

        // Atualiza número no modal
        if (data.numberInfo?.wid?.user) {
          setQrReconnectInfo((prev) =>
            prev ? { ...prev, number: data.numberInfo.wid.user } : prev
          );
        }

        if (data.connectionState === "CONNECTED") {
          console.log("✅ Sessão reconectada:", qrReconnectInfo.session);
          setShowQrReconnectModal(false); // fecha modal
          clearInterval(interval);
        }
      } catch (err) {
        console.error("Erro ao verificar status da sessão:", err);
      }
    };

    interval = setInterval(pollStatus, 5000);
    pollStatus(); // dispara a primeira logo de cara

    return () => clearInterval(interval);
  }, [showQrReconnectModal, qrReconnectInfo?.session]);
  const [newTagName, setNewTagName] = useState("");
  const [newTagColor, setNewTagColor] = useState("#25D366");
  const [tagsLoading, setTagsLoading] = useState(false);
  const [localChatTags, setLocalChatTags] = useState<Tag[]>([]);
  const [originalChatTags, setOriginalChatTags] = useState<Tag[]>([]);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [savingTags, setSavingTags] = useState(false);
  const [showTagSuccessMessage, setShowTagSuccessMessage] = useState(false);
  const [selectedTagFilter, setSelectedTagFilter] = useState("");
  const [selectedSession, setSelectedSession] = useState("");
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [isMobile, setIsMobile] = useState(false);
  const [showConnectionsDropdown, setShowConnectionsDropdown] = useState(false);
  const [showArchivedDropdown, setShowArchivedDropdown] = useState(false);
  const [showTagsDropdown, setShowTagsDropdown] = useState(false);
  const [showQuickRepliesDropdown, setShowQuickRepliesDropdown] =
    useState(false);
  const [showArchived, setShowArchived] = useState(false);
  const [showNewChatModal, setShowNewChatModal] = useState(false);
  const [newChatPhone, setNewChatPhone] = useState("");
  const [newChatSession, setNewChatSession] = useState("");
  const [newChatName, setNewChatName] = useState("");
  const [newChatFirstMessage, setNewChatFirstMessage] = useState("");
  const [availableSessions, setAvailableSessions] = useState<any[]>([]);
  const [creatingChat, setCreatingChat] = useState(false);
  const [phoneError, setPhoneError] = useState<string | null>(null);
  const [aiModeEnabled, setAiModeEnabled] = useState(false);
  const [aiModeLoading, setAiModeLoading] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const chatContainerRef = useRef<HTMLDivElement>(null);
  const [showScheduledModal, setShowScheduledModal] = useState(false);

  // Estados para o sidebar de informações do lead
  const [showLeadSidebar, setShowLeadSidebar] = useState(false);
  const [leadData, setLeadData] = useState<any>(null);
  const [loadingLeadData, setLoadingLeadData] = useState(false);
  const [isEditingLead, setIsEditingLead] = useState(false);
  const [editingLeadData, setEditingLeadData] = useState<any>(null);
  const [savingLead, setSavingLead] = useState(false);
  const [pipelineColumns, setPipelineColumns] = useState<any[]>([]);
  const [loadingPipelines, setLoadingPipelines] = useState(false);
  const [scheduledItems, setScheduledItems] = useState<any[]>([]);
  const [loadingScheduled, setLoadingScheduled] = useState(false);
  const [showScheduleNewModal, setShowScheduleNewModal] = useState(false);
  const [scheduleType, setScheduleType] = useState<
    "text" | "image" | "video" | "audio" | "document"
  >("text");
  const [scheduleText, setScheduleText] = useState("");
  const [scheduleMediaUrl, setScheduleMediaUrl] = useState("");
  const [scheduleWhen, setScheduleWhen] = useState("");
  const [scheduleSubmitting, setScheduleSubmitting] = useState(false);

  // Estados para gravação de áudio
  const [isRecording, setIsRecording] = useState(false);
  const [mediaRecorder, setMediaRecorder] = useState<MediaRecorder | null>(
    null
  );
  const [audioChunks, setAudioChunks] = useState<Blob[]>([]);
  const startRecordingQuickReply = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream, {
        mimeType: "audio/webm;codecs=opus",
      });

      const chunks: Blob[] = [];
      recorder.ondataavailable = (e) => chunks.push(e.data);

      recorder.onstop = async () => {
        const audioBlob = new Blob(chunks, { type: "audio/webm;codecs=opus" });
        const formData = new FormData();
        formData.append("file", audioBlob, "audio.webm");
        formData.append("type", "audio");
        formData.append("title", newReplyTitle || "Áudio rápido");

        const res = await fetch("/api/quick-replies", {
          method: "POST",
          body: formData,
        });

        const data = await res.json();
        setQuickReplies((prev) => [data, ...prev]);
      };

      recorder.start();
      setAudioChunks([]);
      setMediaRecorder(recorder);
      setIsRecording(true);
    } catch (err) {
      alert("Erro ao acessar microfone.");
    }
  };

  const stopRecordingQuickReply = () => {
    if (mediaRecorder) {
      mediaRecorder.stream.getTracks().forEach((track) => track.stop()); // 🔴 encerra uso do microfone
      mediaRecorder.stop();
      setIsRecording(false);
      setMediaRecorder(null);
    }
  };
  const [recordingTime, setRecordingTime] = useState(0);
  const [sendingAudio, setSendingAudio] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const messageInputRef = useRef<HTMLTextAreaElement>(null);
  const recordingTimerRef = useRef<NodeJS.Timeout | null>(null);
  const newChatPhoneRef = useRef<HTMLInputElement>(null);
  const [isMounted, setIsMounted] = useState(false);

  // Funções para controlar fullscreen
  const toggleFullscreen = async () => {
    if (!chatContainerRef.current) return;

    try {
      if (!isFullscreen) {
        // Entrar em fullscreen
        if (chatContainerRef.current.requestFullscreen) {
          await chatContainerRef.current.requestFullscreen();
        } else if ((chatContainerRef.current as any).webkitRequestFullscreen) {
          await (chatContainerRef.current as any).webkitRequestFullscreen();
        } else if ((chatContainerRef.current as any).mozRequestFullScreen) {
          await (chatContainerRef.current as any).mozRequestFullScreen();
        } else if ((chatContainerRef.current as any).msRequestFullscreen) {
          await (chatContainerRef.current as any).msRequestFullscreen();
        }
      } else {
        // Sair do fullscreen
        if (document.exitFullscreen) {
          await document.exitFullscreen();
        } else if ((document as any).webkitExitFullscreen) {
          await (document as any).webkitExitFullscreen();
        } else if ((document as any).mozCancelFullScreen) {
          await (document as any).mozCancelFullScreen();
        } else if ((document as any).msExitFullscreen) {
          await (document as any).msExitFullscreen();
        }
      }
    } catch (error) {
      console.error("Erro ao alternar fullscreen:", error);
    }
  };

  // Detectar mudanças no estado de fullscreen
  useEffect(() => {
    const handleFullscreenChange = () => {
      const isCurrentlyFullscreen =
        document.fullscreenElement ||
        (document as any).webkitFullscreenElement ||
        (document as any).mozFullScreenElement ||
        (document as any).msFullscreenElement;
      setIsFullscreen(!!isCurrentlyFullscreen);
    };

    document.addEventListener("fullscreenchange", handleFullscreenChange);
    document.addEventListener("webkitfullscreenchange", handleFullscreenChange);
    document.addEventListener("mozfullscreenchange", handleFullscreenChange);
    document.addEventListener("MSFullscreenChange", handleFullscreenChange);

    return () => {
      document.removeEventListener("fullscreenchange", handleFullscreenChange);
      document.removeEventListener(
        "webkitfullscreenchange",
        handleFullscreenChange
      );
      document.removeEventListener(
        "mozfullscreenchange",
        handleFullscreenChange
      );
      document.removeEventListener(
        "MSFullscreenChange",
        handleFullscreenChange
      );
    };
  }, []);

  // Processar mensagens agendadas automaticamente
  // NOTA: Este polling do frontend é OPCIONAL - o backend já processa automaticamente
  // via cron job (configurado em vercel.json). Este polling apenas fornece feedback
  // imediato quando o usuário está usando a aplicação. Você pode fechar a guia
  // que as mensagens ainda serão enviadas automaticamente pelo servidor.
  useEffect(() => {
    let interval: NodeJS.Timeout | null = null;
    let isMounted = true;

    // Processar mensagens agendadas
    const processScheduledMessages = async () => {
      if (!isMounted) return;

      try {
        console.log("🔄 [Frontend] Verificando mensagens agendadas...");
        const response = await fetch("/api/dispatcher/process", {
          method: "POST",
        });
        if (response.ok) {
          const data = await response.json();
          if (data.processed > 0) {
            console.log(
              `✅ [Frontend] Processadas ${data.processed} mensagens agendadas: ${data.successful} enviadas, ${data.failed} falharam`
            );
            // Recarregar chats se houver mensagens enviadas
            if (data.successful > 0 && isMounted) {
              console.log("🔄 [Frontend] Recarregando chats após envio...");
              fetchChats(false, showArchived);
            }
          } else {
            console.log(
              "ℹ️ [Frontend] Nenhuma mensagem agendada para processar no momento"
            );
          }
        } else {
          console.error(
            "❌ [Frontend] Erro na resposta da API:",
            response.status
          );
        }
      } catch (error) {
        console.error(
          "❌ [Frontend] Erro ao processar mensagens agendadas:",
          error
        );
      }
    };

    // Processar imediatamente ao montar (após um pequeno delay)
    console.log(
      "🚀 [Frontend] Iniciando processamento automático de mensagens agendadas..."
    );
    setTimeout(processScheduledMessages, 2000);

    // Processar a cada 30 segundos
    console.log(
      "⏰ [Frontend] Polling configurado: verificando a cada 30 segundos"
    );
    interval = setInterval(processScheduledMessages, 30000);

    return () => {
      isMounted = false;
      if (interval) clearInterval(interval);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Buscar chats do WhatsApp
  const fetchChats = async (showLoading = true, showArchived = false) => {
    try {
      if (showLoading) {
        setLoading(true);
      } else {
        setBackgroundUpdate(true);
      }

      const url = showArchived
        ? "/api/whatsapp/chats?showArchived=true"
        : "/api/whatsapp/chats";

      const response = await fetch(url);
      const data = await response.json();

      // Garantir que sempre seja um array
      if (Array.isArray(data)) {
        setChats(data);
      } else if (data?.error) {
        /* bee */ setChats([]);
      } else {
        console.warn("Resposta inesperada da API de chats:", data);
        setChats([]);
      }

      if (isMounted) {
        setLastUpdate(new Date());
      }
    } catch (error: unknown) {
      console.error("Erro ao buscar chats:", error);
      setChats([]); // Garantir que seja um array vazio em caso de erro
    } finally {
      setLoading(false);
      setBackgroundUpdate(false);
    }
  };

  // Buscar mensagens de um chat específico
  const fetchMessages = async (
    chatId: string,
    sessionKey?: string, // agora vem no formato "sessionName|sessionId"
    showLoading = true,
    showArchived = false
  ) => {
    if (showLoading) setMessagesLoading(true);

    try {
      console.log(`🔍 Buscando mensagens para chatId: ${chatId}`);

      let sessionName: string | undefined;
      let sessionId: string | undefined;

      if (sessionKey) {
        const [name, id] = sessionKey.split("|");
        sessionName = name;
        sessionId = id;
      }

      const query = `/api/whatsapp/messages?chatId=${encodeURIComponent(
        chatId
      )}${
        sessionName ? `&sessionName=${encodeURIComponent(sessionName)}` : ""
      }${sessionId ? `&sessionId=${encodeURIComponent(sessionId)}` : ""}${
        showArchived ? `&showArchived=true` : ""
      }`;

      const response = await fetch(query);
      const data = await response.json();
      setMessages(data);
    } catch (error) {
      console.error("Erro ao buscar mensagens:", error);
      setMessages([]);
    } finally {
      if (showLoading) setMessagesLoading(false);
    }
  };

  const loadScheduled = async () => {
    if (!selectedChat) return;
    setLoadingScheduled(true);
    try {
      const res = await fetch(
        `/api/whatsapp/scheduled?contactId=${encodeURIComponent(
          selectedChat.id
        )}&sessionName=${encodeURIComponent(selectedChat.sessionName)}`
      );
      const data = await res.json();
      if (data?.status) setScheduledItems(data.items || []);
      else setScheduledItems([]);
    } catch (e) {
      setScheduledItems([]);
    }
    setLoadingScheduled(false);
  };

  const cancelScheduled = async (id: string) => {
    await fetch(`/api/whatsapp/scheduled?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    await loadScheduled();
    await fetchChats(false, showArchived);
  };

  // Buscar tags disponíveis
  const fetchTags = async () => {
    try {
      const response = await fetch("/api/whatsapp/tags");
      const data = await response.json();
      setAvailableTags(data);

      if (
        selectedTagFilter &&
        selectedTagFilter !== "no-tags" &&
        !data.some((tag: Tag) => tag.id === selectedTagFilter)
      ) {
        setSelectedTagFilter("");
      }
    } catch (error) {
      console.error("Erro ao buscar tags:", error);
    }
  };

  // Criar nova tag
  const createTag = async () => {
    if (!newTagName.trim()) return;

    setTagsLoading(true);
    try {
      const response = await fetch("/api/whatsapp/tags", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newTagName.trim(),
          color: newTagColor,
        }),
      });

      if (response.ok) {
        const newTag = await response.json();
        setAvailableTags((prev) => [...prev, newTag]);
        setNewTagName("");
        setNewTagColor("#25D366");
      } else {
        const error = await response.json();
        alert(error.error || "Erro ao criar tag");
      }
    } catch (error) {
      console.error("Erro ao criar tag:", error);
      alert("Erro ao criar tag");
    }
    setTagsLoading(false);
  };

  // Inicializar tags locais quando modal abrir
  const initializeLocalTags = (chat: Chat) => {
    const currentTags = chat.tags || [];
    setLocalChatTags([...currentTags]);
    setOriginalChatTags([...currentTags]);
    setHasUnsavedChanges(false);
  };

  // Atribuir tag localmente (sem salvar)
  const assignTagLocally = (tagId: string) => {
    const tag = availableTags.find((t) => t.id === tagId);
    if (tag && !localChatTags.some((t) => t.id === tagId)) {
      const newLocalTags = [...localChatTags, tag];
      setLocalChatTags(newLocalTags);
      checkForChanges(newLocalTags);
    }
  };

  // Remover tag localmente (sem salvar)
  const removeTagLocally = (tagId: string) => {
    const newLocalTags = localChatTags.filter((tag) => tag.id !== tagId);
    setLocalChatTags(newLocalTags);
    checkForChanges(newLocalTags);
  };

  // Verificar se há mudanças não salvas
  const checkForChanges = (currentLocalTags: Tag[]) => {
    const hasChanges =
      JSON.stringify(currentLocalTags) !== JSON.stringify(originalChatTags);
    setHasUnsavedChanges(hasChanges);
  };

  // Salvar todas as mudanças de tags
  const saveTagChanges = async () => {
    if (!selectedChatForTags || !hasUnsavedChanges) return;

    setSavingTags(true);
    try {
      const currentTagIds = originalChatTags.map((t) => t.id);
      const newTagIds = localChatTags.map((t) => t.id);

      // Tags para remover
      const tagsToRemove = currentTagIds.filter(
        (id) => !newTagIds.includes(id)
      );

      // Tags para adicionar
      const tagsToAdd = newTagIds.filter((id) => !currentTagIds.includes(id));

      // Remover tags
      for (const tagId of tagsToRemove) {
        const response = await fetch("/api/whatsapp/contact-tags", {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contactId: selectedChatForTags.contact?.id,
            tagId,
          }),
        });

        if (!response.ok) {
          const error = await response.json();
          // Se a tag já não está atribuída, apenas continuar (pode ter sido removida por outro processo)
          if (
            response.status === 404 &&
            error.error?.includes("não está atribuída")
          ) {
            console.warn(
              `Tag ${tagId} já não está atribuída ao contato, continuando...`
            );
            continue;
          }
          throw new Error(error.error || "Erro ao remover tag");
        }
      }

      // Adicionar tags
      for (const tagId of tagsToAdd) {
        const response = await fetch("/api/whatsapp/contact-tags", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contactId: selectedChatForTags.contact?.phone,
            tagId,
          }),
        });

        if (!response.ok) {
          const error = await response.json();
          throw new Error(error.error || "Erro ao adicionar tag");
        }
      }

      // Atualizar estados
      setOriginalChatTags([...localChatTags]);
      setHasUnsavedChanges(false);

      // Atualizar lista de chats
      fetchChats(false, showArchived);

      console.log("✅ Tags salvas com sucesso!");

      // Mostrar mensagem de sucesso no modal
      setShowTagSuccessMessage(true);

      // Fechar modal após um breve delay para mostrar o sucesso
      setTimeout(() => {
        setShowTagModal(false);
        setSelectedChatForTags(null);
        setShowTagSuccessMessage(false);
      }, 2000);
    } catch (error: unknown) {
      console.error("❌ Erro ao salvar tags:", error);
      const errorMessage =
        error instanceof Error ? error.message : "Erro ao salvar tags";
      alert(errorMessage);
    }
    setSavingTags(false);
  };

  // Cancelar mudanças e voltar ao estado original
  const cancelTagChanges = () => {
    setLocalChatTags([...originalChatTags]);
    setHasUnsavedChanges(false);
  };

  // Funções para gravação de áudio
  const startRecording = async () => {
    if (!isMounted) return;

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          sampleRate: 48000,
        },
      });

      // Tentar diferentes formatos de áudio
      let mimeType = "audio/ogg;codecs=opus";
      if (!MediaRecorder.isTypeSupported(mimeType)) {
        mimeType = "audio/webm;codecs=opus";
      }
      const recorder = new MediaRecorder(stream, { mimeType });

      const audioChunks: Blob[] = [];

      recorder.ondataavailable = (event) => {
        audioChunks.push(event.data);
      };

      recorder.onstop = async () => {
        const audioBlob = new Blob(audioChunks, {
          type: "audio/webm;codecs=opus",
        });
        await sendAudio(audioBlob);

        // Parar todas as tracks de mídia
        stream.getTracks().forEach((track) => track.stop());
      };

      setMediaRecorder(recorder);
      setIsRecording(true);
      setRecordingTime(0);

      // Iniciar timer
      if (isMounted) {
        recordingTimerRef.current = setInterval(() => {
          setRecordingTime((prev) => prev + 1);
        }, 1000);
      }

      recorder.start();
      console.log("🎤 Gravação iniciada");
    } catch (error) {
      console.error("❌ Erro ao acessar microfone:", error);
      alert("Erro ao acessar o microfone. Verifique as permissões.");
    }
  };

  const stopRecording = () => {
    if (mediaRecorder && isRecording) {
      mediaRecorder.stop();
      setIsRecording(false);

      // Limpar timer
      if (recordingTimerRef.current) {
        clearInterval(recordingTimerRef.current);
        recordingTimerRef.current = null;
      }

      console.log("🛑 Gravação finalizada");
    }
  };

  const cancelRecording = () => {
    if (mediaRecorder && isRecording) {
      mediaRecorder.stream.getTracks().forEach((track) => track.stop());
      setIsRecording(false);
      setRecordingTime(0);

      // Limpar timer
      if (recordingTimerRef.current) {
        clearInterval(recordingTimerRef.current);
        recordingTimerRef.current = null;
      }

      console.log("❌ Gravação cancelada");
    }
  };

  const sendAudio = async (audio: Blob | string) => {
    if (!selectedChat || sendingAudio) return;
    setSendingAudio(true);

    try {
      const formData = new FormData();
      formData.append("contactId", selectedChat.chatId);
      formData.append("sessionName", selectedChat.sessionName);

      if (typeof audio === "string") {
        // 🔹 já é URL pública
        formData.append("audioUrl", audio);
      } else {
        // 🔹 é Blob gravado no browser
        formData.append("audio", audio, `audio_${Date.now()}.ogg`);
      }

      const response = await fetch("/api/whatsapp/send-audio", {
        method: "POST",
        body: formData,
      });
      const result = await response.json();
      console.log(result);

      if (result.success) {
        const sessionKey = selectedChat.sessionId
          ? `${selectedChat.sessionName}|${selectedChat.sessionId}`
          : selectedChat.sessionName;
        fetchMessages(selectedChat.id, sessionKey, false, showArchived);
        fetchChats(false, showArchived);
      } else {
        alert(`Erro: ${result.error || result.details}`);
      }
    } finally {
      setSendingAudio(false);
    }
  };

  async function enviarVideo(
    contactId: string,
    sessionName: string,
    fileOrUrl: File | string
  ) {
    const formData = new FormData();
    formData.append("contactId", contactId);
    formData.append("sessionName", sessionName);

    if (typeof fileOrUrl === "string") {
      // 🔹 Quick Reply ou mídia já no Firebase
      formData.append("videoUrl", fileOrUrl);
    } else {
      // 🔹 Upload manual de arquivo
      formData.append("video", fileOrUrl);
    }

    const res = await fetch("/api/whatsapp/send-video", {
      method: "POST",
      body: formData,
    });

    return await res.json();
  }

  const sendImage = async (fileOrUrl: File | string) => {
    if (!selectedChat) return;

    try {
      const formData = new FormData();
      formData.append("contactId", selectedChat.chatId);
      formData.append("sessionName", selectedChat.sessionName);
      formData.append("caption", newMessage || ""); // opcional: legenda

      if (typeof fileOrUrl === "string") {
        // 🔹 Quick Reply com URL pública
        formData.append("imageUrl", fileOrUrl);
      } else {
        // 🔹 Upload manual de arquivo
        formData.append("image", fileOrUrl);
      }

      const response = await fetch("/api/whatsapp/send-image", {
        method: "POST",
        body: formData,
      });

      const result = await response.json();
      console.log("📸 Resultado envio imagem:", result);

      if (result.success) {
        const sessionKey = selectedChat.sessionId
          ? `${selectedChat.sessionName}|${selectedChat.sessionId}`
          : selectedChat.sessionName;
        fetchMessages(selectedChat.id, sessionKey, false, showArchived);
        fetchChats(false, showArchived);
        setNewMessage("");

        setShowSuccessMessage(true);
        setTimeout(() => setShowSuccessMessage(false), 2000);
      } else {
        alert(`Erro ao enviar imagem: ${result.error || result.details}`);
      }
    } catch (error) {
      console.error("❌ Erro ao enviar imagem:", error);
      alert("Erro de conexão ao enviar imagem.");
    }
  };

  // Formatar tempo de gravação
  const formatRecordingTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  };

  // Cleanup para timer de gravação
  useEffect(() => {
    return () => {
      if (recordingTimerRef.current) {
        clearInterval(recordingTimerRef.current);
      }
    };
  }, []);

  // Detectar se é mobile
  useEffect(() => {
    const checkIsMobile = () => {
      setIsMobile(window.innerWidth <= 768);
    };

    checkIsMobile();
    window.addEventListener("resize", checkIsMobile);
    return () => window.removeEventListener("resize", checkIsMobile);
  }, []);

  // Buscar sessões disponíveis
  const fetchSessions = async () => {
    try {
      const response = await fetch("/api/whatsapp/sessions");
      const data = await response.json();
      if (data?.status && Array.isArray(data.sessions)) {
        setAvailableSessions(data.sessions);
        // Se não houver sessão selecionada e houver sessões, selecionar a primeira conectada
        if (!newChatSession && data.sessions.length > 0) {
          const connectedSession = data.sessions.find(
            (s: any) => s.connectionStatus === "CONNECTED"
          );
          if (connectedSession) {
            setNewChatSession(connectedSession.sessionName);
          } else if (data.sessions[0]) {
            setNewChatSession(data.sessions[0].sessionName);
          }
        }
      }
    } catch (error) {
      console.error("Erro ao buscar sessões:", error);
    }
  };

  // Função para validar número de telefone
  const validatePhone = (phone: string): { valid: boolean; error?: string } => {
    const cleanPhone = phone.replace(/\D/g, "");

    if (cleanPhone.length < 10) {
      return { valid: false, error: "Número muito curto. Mínimo 10 dígitos." };
    }

    if (cleanPhone.length > 15) {
      return { valid: false, error: "Número muito longo. Máximo 15 dígitos." };
    }

    return { valid: true };
  };

  // Função para criar novo chat
  const createNewChat = async () => {
    // Validações
    if (!newChatPhone.trim()) {
      toast({
        title: "Número obrigatório",
        description: "Por favor, informe o número do WhatsApp.",
        variant: "destructive",
      });
      return;
    }

    if (!newChatSession.trim()) {
      toast({
        title: "Sessão obrigatória",
        description: "Por favor, selecione uma sessão.",
        variant: "destructive",
      });
      return;
    }

    // Validar formato do telefone
    const phoneValidation = validatePhone(newChatPhone);
    if (!phoneValidation.valid) {
      toast({
        title: "Número inválido",
        description: phoneValidation.error,
        variant: "destructive",
      });
      return;
    }

    setCreatingChat(true);
    try {
      const response = await fetch("/api/whatsapp/create-chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          phone: newChatPhone.trim(),
          sessionName: newChatSession.trim(),
          name: newChatName.trim() || null,
          firstMessage: newChatFirstMessage.trim() || null,
        }),
      });

      const data = await response.json();

      if (data.status) {
        // Limpar formulário
        setNewChatPhone("");
        setNewChatName("");
        setNewChatFirstMessage("");
        setPhoneError(null);
        setShowNewChatModal(false);

        // Mostrar toast de sucesso
        const toastDescription = data.lead
          ? data.contact?.name
            ? `Conversa iniciada com ${data.contact.name}. Lead criado automaticamente na coluna "Novos Leads"!`
            : "Nova conversa criada. Lead criado automaticamente na coluna 'Novos Leads'!"
          : data.contact?.name
          ? `Conversa iniciada com ${data.contact.name}`
          : "Nova conversa criada e pronta para uso.";

        toast({
          title: "✅ Chat criado com sucesso!",
          description: toastDescription,
        });

        // Atualizar lista de chats
        await fetchChats(false, showArchived);

        // Selecionar o chat recém-criado após um pequeno delay
        if (data.contact) {
          setTimeout(async () => {
            // Buscar chats atualizados da API
            const response = await fetch("/api/whatsapp/chats");
            const updatedChatsData = await response.json();
            const updatedChats: Chat[] = Array.isArray(updatedChatsData)
              ? updatedChatsData
              : [];

            // Encontrar o chat criado
            const contactPhoneClean =
              data.contact.phone?.replace(/\D/g, "") || "";
            const newChat = updatedChats.find((chat: Chat) => {
              const chatPhoneClean =
                chat.contact?.phone?.replace(/\D/g, "") || "";
              return (
                chatPhoneClean === contactPhoneClean &&
                chat.sessionName === data.contact.sessionName
              );
            });

            if (newChat) {
              setSelectedChat(newChat);
              // Atualizar lista local também
              setChats(updatedChats);
              // Carregar mensagens do novo chat
              const sessionKey =
                newChat.sessionName && newChat.sessionId
                  ? `${newChat.sessionName}|${newChat.sessionId}`
                  : undefined;
              fetchMessages(newChat.id, sessionKey, true, showArchived);
            }
          }, 600);
        }
      } else {
        toast({
          title: "❌ Erro ao criar chat",
          description:
            data.error || data.details || "Erro desconhecido. Tente novamente.",
          variant: "destructive",
        });
      }
    } catch (error: any) {
      console.error("Erro ao criar chat:", error);
      toast({
        title: "❌ Erro de conexão",
        description:
          error.message ||
          "Não foi possível conectar ao servidor. Verifique sua internet.",
        variant: "destructive",
      });
    } finally {
      setCreatingChat(false);
    }
  };

  // Carregamento inicial
  useEffect(() => {
    setIsMounted(true);
    fetchChats(true, showArchived);
    fetchTags();
    fetchSessions();
  }, []);

  // Atualizar sessões quando o dropdown de conexões for aberto
  useEffect(() => {
    if (showConnectionsDropdown) {
      fetchSessions();
    }
  }, [showConnectionsDropdown]);

  // Atualizar chats quando showArchived mudar
  useEffect(() => {
    if (isMounted) {
      fetchChats(false, showArchived);
      // Se há um chat selecionado, atualizar as mensagens também
      if (selectedChat) {
        const sessionKey = selectedChat.sessionId
          ? `${selectedChat.sessionName}|${selectedChat.sessionId}`
          : selectedChat.sessionName;
        fetchMessages(selectedChat.id, sessionKey, false, showArchived);
      }
    }
  }, [showArchived, isMounted, selectedChat]);

  // Atalho de teclado para limpar filtros (Escape)
  useEffect(() => {
    if (!isMounted) return;

    const handleKeyPress = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (selectedTagFilter) {
          setSelectedTagFilter("");
        }
        if (showQuickRepliesDropdown) {
          setShowQuickRepliesDropdown(false);
        }
      }
    };

    window.addEventListener("keydown", handleKeyPress);
    return () => window.removeEventListener("keydown", handleKeyPress);
  }, [selectedTagFilter, showQuickRepliesDropdown, isMounted]);

  // Atualização automática em background a cada 10 segundos
  useEffect(() => {
    if (!isMounted) return;

    const interval = setInterval(() => {
      fetchChats(false, showArchived);
    }, 10000);
    return () => clearInterval(interval);
  }, [isMounted, showArchived]);

  // Buscar status do modo IA quando um chat for selecionado
  useEffect(() => {
    if (!selectedChat?.sessionName) return;

    const fetchAiMode = async () => {
      try {
        const response = await fetch(
          `/api/whatsapp/ai-mode?sessionName=${encodeURIComponent(
            selectedChat.sessionName
          )}`
        );
        const data = await response.json();
        if (data.success) {
          setAiModeEnabled(data.aiModeEnabled || false);
        }
      } catch (error) {
        console.error("Erro ao buscar modo IA:", error);
      }
    };

    fetchAiMode();
  }, [selectedChat?.sessionName]);

  // Buscar mensagens quando um chat for selecionado
  useEffect(() => {
    if (!isMounted || !selectedChat) return;

    console.log("🔄 Chat selecionado, buscando mensagens...", selectedChat.id);
    const sessionKey = selectedChat.sessionId
      ? `${selectedChat.sessionName}|${selectedChat.sessionId}`
      : selectedChat.sessionName;
    fetchMessages(selectedChat.id, sessionKey, true, showArchived);

    // Fechar sidebar mobile quando um chat for selecionado
    setIsMobileSidebarOpen(false);

    // Atualização automática das mensagens em background
    const interval = setInterval(() => {
      const sessionKey = selectedChat.sessionId
        ? `${selectedChat.sessionName}|${selectedChat.sessionId}`
        : selectedChat.sessionName;
      fetchMessages(selectedChat.id, sessionKey, false, showArchived);
    }, 5000);

    // Limpar mensagem anterior e focar no input
    setNewMessage("");
    setTimeout(() => {
      messageInputRef.current?.focus();
    }, 100);

    return () => clearInterval(interval);
  }, [selectedChat, isMounted]);

  // Scroll automático para última mensagem
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // Debug das mensagens

  // Função para enviar mensagem
  const sendMessage = async (text?: string) => {
    const finalText = text ?? newMessage;
    if (!selectedChat || !finalText.trim() || sending) return;

    setSending(true);
    try {
      const response = await fetch("/api/whatsapp/send-message", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          contactId: selectedChat.chatId,
          text: finalText.trim(),
          sessionName: selectedChat.sessionName,
        }),
      });

      const result = await response.json();

      if (result.success) {
        setNewMessage(""); // limpa input se for manual

        // adiciona no estado local
        const newMsg: Message = {
          id: `temp-${Date.now()}`,
          text: finalText.trim(),
          timestamp: new Date().toISOString(),
          direction: "outbound",
          fromType: "user",
          channel: "whatsapp",
        };
        setMessages((prev) => [...prev, newMsg]);

        setShowSuccessMessage(true);
        setTimeout(() => setShowSuccessMessage(false), 2000);
      } else {
        alert(`Erro ao enviar mensagem: ${result.error || result.details}`);
      }
    } catch (error) {
      console.error("❌ Erro na requisição:", error);
    }
    setSending(false);
  };

  // Função para enviar com Enter
  const handleKeyPress = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const formatTime = (timestamp: string) => {
    if (!isMounted) return "";
    const date = parseDate(timestamp);
    return date ? formatDateForDisplay(date, "HH:mm") : "";
  };

  const formatDate = (timestamp: string) => {
    if (!isMounted) return "";
    const date = parseDate(timestamp);
    return date ? formatDateForDisplay(date, "dd/MM/yyyy") : "";
  };

  // Filtrar chats baseado na tag selecionada
  // Garantir que chats seja sempre um array
  const safeChats = Array.isArray(chats) ? chats : [];
  console.log("🔍 [frontend] Total de chats:", safeChats.length);
  console.log("🔍 [frontend] showArchived:", showArchived);
  const filteredChats = safeChats.filter((chat) => {
    // Filtro por busca
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      const contactName = chat.contact?.name?.toLowerCase() || "";
      const contactPhone = chat.contact?.phone?.toLowerCase() || "";
      const lastMessage = chat.lastMessage?.text?.toLowerCase() || "";

      if (
        !contactName.includes(query) &&
        !contactPhone.includes(query) &&
        !lastMessage.includes(query)
      ) {
        return false;
      }
    }

    // Filtro por sessão
    if (selectedSession && chat.sessionName !== selectedSession) {
      return false;
    }

    // Filtro por tag
    let tagMatch = true;
    if (selectedTagFilter) {
      if (selectedTagFilter === "no-tags") {
        tagMatch = !chat.tags || chat.tags.length === 0;
      } else {
        tagMatch =
          chat.tags?.some((tag) => tag.id === selectedTagFilter) || false;
      }
    }

    // Não precisamos mais filtrar por arquivados no frontend
    // A API já retorna apenas os chats corretos baseado no parâmetro showArchived
    return tagMatch;
  });
  const sortedChats = filteredChats
    // Filtro: só inclui se não tem phone OU phone com até 15 caracteres
    .filter((chat) => !chat.contact?.phone || chat.contact.phone.length <= 15)
    .sort((a, b) => {
      // Se não tem mensagem, trata como menos recente
      const tsA = a.lastMessage?.timestamp
        ? new Date(a.lastMessage.timestamp).getTime()
        : 0;
      const tsB = b.lastMessage?.timestamp
        ? new Date(b.lastMessage.timestamp).getTime()
        : 0;
      return tsB - tsA;
    });

  // Filtrar por sessão (se selecionada) - sem agrupar
  const chatsFilteredBySession = (
    Array.isArray(sortedChats) ? sortedChats : []
  ).filter((chat) => !selectedSession || chat.sessionName === selectedSession);

  function base64ToBlob(base64: string, mimeType: string = "application/pdf") {
    const byteCharacters = atob(base64);
    const byteArrays = [];

    for (let offset = 0; offset < byteCharacters.length; offset += 512) {
      const slice = byteCharacters.slice(offset, offset + 512);
      const byteNumbers = new Array(slice.length);
      for (let i = 0; i < slice.length; i++) {
        byteNumbers[i] = slice.charCodeAt(i);
      }
      byteArrays.push(new Uint8Array(byteNumbers));
    }

    return new Blob(byteArrays, { type: mimeType });
  }
  // Obter sessões únicas para o filtro
  const uniqueSessions = [
    ...new Set(safeChats.map((chat) => chat.sessionName)),
  ];

  if (!isMounted || loading) {
    return (
      <div className="d-flex justify-content-center align-items-center min-vh-100">
        <div className="spinner-border text-primary" role="status">
          <span className="visually-hidden">Carregando...</span>
        </div>
      </div>
    );
  }

  async function enviarPDF(
    contactId: string,
    sessionName: string,
    fileOrUrl: File | string
  ) {
    console.log(contactId, sessionName, fileOrUrl);
    const formData = new FormData();
    formData.append("contactId", contactId);
    formData.append("sessionName", sessionName);

    if (typeof fileOrUrl === "string") {
      // 🔹 Quick Reply com URL pública
      formData.append("fileUrl", fileOrUrl); // 👈 mudar aqui
    } else {
      // 🔹 Upload manual de arquivo
      formData.append("file", fileOrUrl);
    }

    const res = await fetch("/api/whatsapp/send-document", {
      method: "POST",
      body: formData,
    });

    return await res.json();
  }

  const reconnectSession = async (sessionName: string) => {
    try {
      // abre modal direto
      setQrReconnectInfo({ session: sessionName, number: "" });
      setShowQrReconnectModal(true);

      // cria/atualiza no banco
      await fetch("/api/whatsapp/sessions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionName }),
      });

      // marca como recriando
      await fetch("/api/whatsapp/sessions", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionName, connectionStatus: "CREATING" }),
      });

      // recria no servidor externo
      await fetch(
        `https://whatsapp.drzeuscapital.com.br/${sessionName}/createsession`,
        {
          method: "POST",
        }
      );

      // inicia monitoramento
      checkReconnectStatus(sessionName);
    } catch (err) {
      console.error("Erro ao recriar sessão:", err);
    }
  };

  const checkReconnectStatus = async (sessionName: string) => {
    console.log("CHECANDO");
    try {
      const resp = await fetch(
        `https://whatsapp.drzeuscapital.com.br/${sessionName}/status`
      );
      const data = await resp.json();
      console.log(data);
      // Atualiza número
      if (!qrReconnectInfo || qrReconnectInfo.session !== sessionName) {
        setQrReconnectInfo({
          session: sessionName,
          number: data.numberInfo?.wid?.user || "",
          qrCode: qrReconnectInfo?.qrCode, // preserva QR atual
        });
      }

      if (data.connectionState === "QR_CODE") {
        // 🚨 Buscar QR code base64 do endpoint
        const qrResp = await fetch(
          `https://whatsapp.drzeuscapital.com.br/${sessionName}/getqrcode`
        );
        const qrData = await qrResp.json();
        console.log(qrData);

        if (qrData.status && qrData.qrcode?.base64Image) {
          setQrReconnectInfo((prev) =>
            prev ? { ...prev, qrCode: qrData.qrcode } : prev
          );
        }
      }

      if (data.connectionState === "CONNECTED") {
        console.log("✅ Sessão reconectada:", sessionName);
        setShowQrReconnectModal(false);
      } else {
        setTimeout(() => checkReconnectStatus(sessionName), 3000);
      }
    } catch (err) {
      console.error("Erro ao verificar status:", err);
      setTimeout(() => checkReconnectStatus(sessionName), 5000);
    }
  };
  // Função para buscar dados do lead pelo telefone
  const fetchLeadData = async (phone?: string) => {
    if (!phone) {
      toast({
        title: "Erro",
        description: "Telefone não encontrado",
        variant: "destructive",
      });
      return;
    }

    setLoadingLeadData(true);
    setShowLeadSidebar(true);

    try {
      // Limpar o telefone para busca (remover formatação)
      const cleanPhone = phone.replace(/\D/g, "");

      const response = await fetch(`/api/leads?phone=${cleanPhone}`);
      const data = await response.json();

      if (response.ok && data.length > 0) {
        const lead = data[0];

        // Buscar follow-ups se tivermos o ID do lead
        let followups: any[] = [];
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
        }

        setLeadData({ ...lead, followups });
      } else {
        // Se não encontrou lead, criar um objeto vazio para permitir criação
        setLeadData({
          name: selectedChat?.contact?.name || "",
          phone: phone,
          email: "",
          ocupation: "",
          potentialValue: "",
          product: "",
          observations: "",
          followups: [],
        });
      }
    } catch (error) {
      console.error("Erro ao buscar dados do lead:", error);
      toast({
        title: "Erro",
        description: "Erro ao buscar dados do lead",
        variant: "destructive",
      });
      setLeadData(null);
    } finally {
      setLoadingLeadData(false);
    }
  };

  // Função para salvar alterações do lead
  const saveLeadChanges = async () => {
    if (!editingLeadData) return;

    setSavingLead(true);
    try {
      const url = editingLeadData.id
        ? `/api/leads/${editingLeadData.id}`
        : "/api/leads";

      const method = editingLeadData.id ? "PUT" : "POST";

      // Adicionar userEmail e status para criação de novos leads
      const dataToSend = editingLeadData.id
        ? editingLeadData
        : {
            ...editingLeadData,
            userEmail: session?.user?.email,
            status: editingLeadData.status || "novos_leads", // Incluir status selecionado
          };

      const response = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(dataToSend),
      });

      if (response.ok) {
        const updatedLead = await response.json();
        setLeadData({ ...updatedLead, followups: leadData?.followups || [] });
        setIsEditingLead(false);
        setEditingLeadData(null);
        toast({
          title: "Sucesso",
          description: editingLeadData.id
            ? "Lead atualizado com sucesso"
            : "Lead criado com sucesso",
        });
      } else {
        const errorData = await response.json();
        throw new Error(errorData.error || "Erro ao salvar lead");
      }
    } catch (error: any) {
      console.error("Erro ao salvar lead:", error);
      toast({
        title: "Erro",
        description: error.message || "Erro ao salvar alterações do lead",
        variant: "destructive",
      });
    } finally {
      setSavingLead(false);
    }
  };

  // Função para iniciar edição do lead
  const startEditingLead = () => {
    setEditingLeadData({
      ...leadData,
      status: leadData?.status || "novos_leads",
    });
    setIsEditingLead(true);
  };

  // Função para cancelar edição do lead
  const cancelEditingLead = () => {
    setEditingLeadData(null);
    setIsEditingLead(false);
  };

  const handleQuickReplyFile = async (
    e: React.ChangeEvent<HTMLInputElement>,
    type: "image" | "video" | "audio" | "document"
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const formData = new FormData();
    formData.append("file", file);
    formData.append("type", type);
    formData.append("title", newReplyTitle || "Sem título");
    if (newReplyContent) formData.append("content", newReplyContent);
    console.log(formData, "FD");

    await fetch("/api/quick-replies", { method: "POST", body: formData });
    fetchQuickReplies();
    e.target.value = "";
  };

  return (
    <>
      {/* Botão de toggle para mobile */}
      <button
        className={styles.mobileToggle}
        onClick={() => setIsMobileSidebarOpen(!isMobileSidebarOpen)}
        title="Abrir lista de conversas"
      >
        <i className="fe fe-list"></i>
      </button>

      {/* Modal: Iniciar novo chat */}
      <Dialog
        open={showNewChatModal}
        onOpenChange={(open) => {
          setShowNewChatModal(open);
          if (open) {
            // Focar no campo de número quando o modal abrir
            setTimeout(() => {
              newChatPhoneRef.current?.focus();
            }, 100);
            // Buscar sessões atualizadas
            fetchSessions();
          } else {
            // Limpar erros ao fechar
            setPhoneError(null);
          }
        }}
      >
        <DialogContent
          className={styles.whatsappModal}
          style={{
            maxWidth: 480,
            borderRadius: 16,
            padding: 0,
            overflow: "hidden",
          }}
        >
          <DialogHeader
            style={{
              background:
                "linear-gradient(135deg, var(--primary-blue) 0%, var(--blue-600) 100%)",
              color: "white",
              padding: "24px 28px",
              margin: 0,
            }}
          >
            <DialogTitle
              style={{
                fontSize: 18,
                fontWeight: 700,
                margin: 0,
                display: "flex",
                alignItems: "center",
                gap: "8px",
              }}
            >
              <span>💬</span>
              <span>Iniciar novo chat</span>
            </DialogTitle>
          </DialogHeader>

          <div style={{ padding: "28px", background: "transparent" }}>
            {/* Número (WhatsApp) */}
            <div style={{ marginBottom: "20px" }}>
              <label
                style={{
                  display: "block",
                  fontSize: "14px",
                  fontWeight: "600",
                  color: "#1f2937",
                  marginBottom: "8px",
                }}
              >
                Número (WhatsApp)
              </label>
              <input
                ref={newChatPhoneRef}
                type="text"
                className="form-control"
                placeholder="Ex.: 5592987654321 ou (92) 98765-4321"
                value={newChatPhone}
                onChange={(e) => {
                  setNewChatPhone(e.target.value);
                  // Validação em tempo real
                  if (e.target.value.trim()) {
                    const validation = validatePhone(e.target.value);
                    setPhoneError(
                      validation.valid ? null : validation.error || null
                    );
                  } else {
                    setPhoneError(null);
                  }
                }}
                onKeyDown={(e) => {
                  // Permitir Enter para submeter se tudo estiver válido
                  if (
                    e.key === "Enter" &&
                    !creatingChat &&
                    newChatPhone.trim() &&
                    newChatSession.trim() &&
                    !phoneError
                  ) {
                    e.preventDefault();
                    createNewChat();
                  }
                }}
                style={{
                  borderRadius: "10px",
                  border: phoneError
                    ? "2px solid #ef4444"
                    : newChatPhone.trim() && !phoneError
                    ? "2px solid #10b981"
                    : "2px solid #e5e7eb",
                  padding: "12px 16px",
                  fontSize: "14px",
                  width: "100%",
                  transition: "all 0.3s ease",
                }}
                onFocus={(e) => {
                  if (!phoneError) {
                    e.target.style.borderColor = "var(--primary-blue)";
                    e.target.style.boxShadow =
                      "0 0 0 3px rgba(37, 99, 235, 0.1)";
                  }
                }}
                onBlur={(e) => {
                  if (!phoneError) {
                    e.target.style.borderColor = newChatPhone.trim()
                      ? "#10b981"
                      : "#e5e7eb";
                    e.target.style.boxShadow = "none";
                  }
                }}
              />
              {phoneError ? (
                <small
                  style={{
                    display: "block",
                    fontSize: "12px",
                    color: "#ef4444",
                    marginTop: "6px",
                    fontWeight: "500",
                  }}
                >
                  ⚠️ {phoneError}
                </small>
              ) : (
                <small
                  style={{
                    display: "block",
                    fontSize: "12px",
                    color: "#6b7280",
                    marginTop: "6px",
                  }}
                >
                  {newChatPhone.trim() && !phoneError ? (
                    <span style={{ color: "#10b981" }}>✓ Número válido</span>
                  ) : (
                    "Use DDI (ex.: 55 para Brasil) ou apenas o número nacional."
                  )}
                </small>
              )}
            </div>

            {/* Sessão */}
            <div style={{ marginBottom: "20px" }}>
              <label
                style={{
                  display: "block",
                  fontSize: "14px",
                  fontWeight: "600",
                  color: "#1f2937",
                  marginBottom: "8px",
                }}
              >
                Sessão
              </label>
              <select
                className="form-control"
                value={newChatSession}
                onChange={(e) => setNewChatSession(e.target.value)}
                style={{
                  borderRadius: "10px",
                  border:
                    newChatSession &&
                    availableSessions.find(
                      (s) => s.sessionName === newChatSession
                    )?.connectionStatus === "CONNECTED"
                      ? "2px solid #10b981"
                      : "2px solid #e5e7eb",
                  padding: "12px 16px",
                  fontSize: "14px",
                  width: "100%",
                  background: "white",
                  cursor: "pointer",
                  transition: "all 0.3s ease",
                }}
                onFocus={(e) => {
                  e.target.style.borderColor = "var(--primary-blue)";
                  e.target.style.boxShadow = "0 0 0 3px rgba(37, 99, 235, 0.1)";
                }}
                onBlur={(e) => {
                  const selectedSession = availableSessions.find(
                    (s) => s.sessionName === newChatSession
                  );
                  e.target.style.borderColor =
                    selectedSession?.connectionStatus === "CONNECTED"
                      ? "#10b981"
                      : "#e5e7eb";
                  e.target.style.boxShadow = "none";
                }}
              >
                <option value="">Selecione uma sessão</option>
                {availableSessions
                  .sort((a, b) => {
                    // Sessões conectadas primeiro
                    if (
                      a.connectionStatus === "CONNECTED" &&
                      b.connectionStatus !== "CONNECTED"
                    )
                      return -1;
                    if (
                      a.connectionStatus !== "CONNECTED" &&
                      b.connectionStatus === "CONNECTED"
                    )
                      return 1;
                    return 0;
                  })
                  .map((session) => (
                    <option key={session.id} value={session.sessionName}>
                      {session.connectionStatus === "CONNECTED" ? "🟢 " : "🔴 "}
                      {session.sessionName}
                      {session.connectionStatus === "CONNECTED"
                        ? " (Conectada)"
                        : ` (${session.connectionStatus || "Desconectada"})`}
                    </option>
                  ))}
              </select>
              {newChatSession && (
                <small
                  style={{
                    display: "block",
                    fontSize: "12px",
                    color:
                      availableSessions.find(
                        (s) => s.sessionName === newChatSession
                      )?.connectionStatus === "CONNECTED"
                        ? "#10b981"
                        : "#f59e0b",
                    marginTop: "6px",
                    fontWeight: "500",
                  }}
                >
                  {availableSessions.find(
                    (s) => s.sessionName === newChatSession
                  )?.connectionStatus === "CONNECTED"
                    ? "✓ Sessão conectada e pronta para uso"
                    : "⚠️ Esta sessão não está conectada. Conecte antes de iniciar o chat."}
                </small>
              )}
            </div>

            {/* Nome (opcional) */}
            <div style={{ marginBottom: "20px" }}>
              <label
                style={{
                  display: "block",
                  fontSize: "14px",
                  fontWeight: "600",
                  color: "#1f2937",
                  marginBottom: "8px",
                }}
              >
                Nome (opcional)
              </label>
              <input
                type="text"
                className="form-control"
                placeholder="Ex.: João da Silva"
                value={newChatName}
                onChange={(e) => setNewChatName(e.target.value)}
                style={{
                  borderRadius: "10px",
                  border: "2px solid #e5e7eb",
                  padding: "12px 16px",
                  fontSize: "14px",
                  width: "100%",
                  transition: "all 0.3s ease",
                }}
                onFocus={(e) => {
                  e.target.style.borderColor = "var(--primary-blue)";
                  e.target.style.boxShadow = "0 0 0 3px rgba(37, 99, 235, 0.1)";
                }}
                onBlur={(e) => {
                  e.target.style.borderColor = "#e5e7eb";
                  e.target.style.boxShadow = "none";
                }}
              />
            </div>

            {/* 1ª mensagem (opcional) */}
            <div style={{ marginBottom: "24px" }}>
              <label
                style={{
                  display: "block",
                  fontSize: "14px",
                  fontWeight: "600",
                  color: "#1f2937",
                  marginBottom: "8px",
                }}
              >
                1ª mensagem (opcional)
              </label>
              <div style={{ position: "relative" }}>
                <textarea
                  className="form-control"
                  rows={4}
                  placeholder="Escreva a primeira mensagem..."
                  value={newChatFirstMessage}
                  onChange={(e) => setNewChatFirstMessage(e.target.value)}
                  style={{
                    borderRadius: "10px",
                    border: "2px solid #e5e7eb",
                    padding: "12px 16px",
                    fontSize: "14px",
                    width: "100%",
                    resize: "vertical",
                    minHeight: "100px",
                    transition: "all 0.3s ease",
                    paddingBottom: newChatFirstMessage.trim() ? "32px" : "12px",
                  }}
                  onFocus={(e) => {
                    e.target.style.borderColor = "var(--primary-blue)";
                    e.target.style.boxShadow =
                      "0 0 0 3px rgba(37, 99, 235, 0.1)";
                  }}
                  onBlur={(e) => {
                    e.target.style.borderColor = "#e5e7eb";
                    e.target.style.boxShadow = "none";
                  }}
                />
                {newChatFirstMessage.trim() && (
                  <div
                    style={{
                      position: "absolute",
                      bottom: "8px",
                      right: "12px",
                      fontSize: "11px",
                      color: "#6b7280",
                      background: "rgba(255, 255, 255, 0.9)",
                      padding: "2px 6px",
                      borderRadius: "4px",
                      fontWeight: "500",
                    }}
                  >
                    {newChatFirstMessage.length} caracteres
                  </div>
                )}
              </div>
            </div>

            {/* Botão Iniciar */}
            <button
              className="btn w-100"
              onClick={createNewChat}
              disabled={
                creatingChat ||
                !newChatPhone.trim() ||
                !newChatSession.trim() ||
                !!phoneError
              }
              style={{
                background:
                  creatingChat || !newChatPhone.trim() || !newChatSession.trim()
                    ? "linear-gradient(135deg, #9ca3af 0%, #6b7280 100%)"
                    : "linear-gradient(135deg, #14b8a6 0%, #06b6d4 100%)",
                border: "none",
                borderRadius: "12px",
                padding: "12px 24px",
                color: "white",
                fontSize: "15px",
                fontWeight: "600",
                cursor:
                  creatingChat || !newChatPhone.trim() || !newChatSession.trim()
                    ? "not-allowed"
                    : "pointer",
                transition: "all 0.3s ease",
                boxShadow:
                  creatingChat || !newChatPhone.trim() || !newChatSession.trim()
                    ? "none"
                    : "0 4px 12px rgba(20, 184, 166, 0.3)",
              }}
              onMouseEnter={(e) => {
                if (
                  !creatingChat &&
                  newChatPhone.trim() &&
                  newChatSession.trim()
                ) {
                  e.currentTarget.style.transform = "translateY(-2px)";
                  e.currentTarget.style.boxShadow =
                    "0 6px 16px rgba(20, 184, 166, 0.4)";
                }
              }}
              onMouseLeave={(e) => {
                if (
                  !creatingChat &&
                  newChatPhone.trim() &&
                  newChatSession.trim()
                ) {
                  e.currentTarget.style.transform = "translateY(0)";
                  e.currentTarget.style.boxShadow =
                    "0 4px 12px rgba(20, 184, 166, 0.3)";
                }
              }}
            >
              {creatingChat ? (
                <>
                  <span
                    className="spinner-border spinner-border-sm me-2"
                    role="status"
                    aria-hidden="true"
                    style={{ width: "14px", height: "14px" }}
                  ></span>
                  Criando...
                </>
              ) : (
                "Iniciar"
              )}
            </button>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog
        open={showQrReconnectModal}
        onOpenChange={setShowQrReconnectModal}
      >
        <DialogContent
          className={styles.whatsappModal}
          style={{
            maxWidth: 420,
            borderRadius: 16,
            textAlign: "center",
            padding: 0,
            overflow: "hidden",
          }}
        >
          <DialogHeader
            style={{
              background:
                "linear-gradient(135deg, var(--primary-blue) 0%, var(--blue-600) 100%)",
              color: "white",
              padding: "24px 28px",
              margin: 0,
            }}
          >
            <DialogTitle style={{ fontSize: 18, fontWeight: 700, margin: 0 }}>
              🔄 Reconectar WhatsApp
            </DialogTitle>
            <p style={{ fontSize: 13, margin: "8px 0 0 0", opacity: 0.9 }}>
              Escaneie o QR Code para reconectar sua sessão do WhatsApp
            </p>
          </DialogHeader>

          {qrReconnectInfo && (
            <div style={{ padding: "28px", background: "transparent" }}>
              <div
                style={{
                  background:
                    "linear-gradient(135deg, var(--blue-50) 0%, var(--blue-100) 100%)",
                  padding: "16px 20px",
                  borderRadius: "12px",
                  marginBottom: "20px",
                  border: "1px solid var(--blue-200)",
                }}
              >
                <p
                  style={{
                    fontSize: 14,
                    marginBottom: 8,
                    color: "var(--primary-blue)",
                    fontWeight: 600,
                  }}
                >
                  Reconectando sessão <b>{qrReconnectInfo.session}</b>...
                </p>
              </div>

              {qrReconnectInfo.number && (
                <div
                  style={{
                    background:
                      "linear-gradient(135deg, var(--success) 0%, #059669 100%)",
                    color: "white",
                    padding: "12px 20px",
                    borderRadius: "12px",
                    marginBottom: "20px",
                    textAlign: "center",
                  }}
                >
                  <h4
                    style={{
                      color: "white",
                      margin: 0,
                      fontSize: "16px",
                      fontWeight: 700,
                    }}
                  >
                    📱 {formatBRPhone(qrReconnectInfo.number)}
                  </h4>
                </div>
              )}

              {qrReconnectInfo?.qrCode?.base64Image && (
                <div
                  style={{
                    background: "white",
                    padding: "20px",
                    borderRadius: "16px",
                    boxShadow: "var(--shadow-md)",
                    border: "2px solid var(--blue-200)",
                    marginBottom: "16px",
                  }}
                >
                  <img
                    src={qrReconnectInfo.qrCode.base64Image}
                    alt="QR Code WhatsApp"
                    style={{
                      width: 220,
                      height: 220,
                      margin: "0 auto",
                      display: "block",
                      borderRadius: "8px",
                    }}
                  />
                </div>
              )}

              <p
                style={{
                  fontSize: 13,
                  marginTop: 12,
                  color: "var(--blue-600)",
                  background:
                    "linear-gradient(135deg, var(--blue-50) 0%, var(--blue-100) 100%)",
                  padding: "12px 16px",
                  borderRadius: "8px",
                  border: "1px solid var(--blue-200)",
                }}
              >
                {qrReconnectInfo.number
                  ? "📱 Escaneie o QR Code com este número no WhatsApp"
                  : "⏳ Aguardando QR Code..."}
              </p>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <Dialog
        open={showQuickRepliesDropdown}
        onOpenChange={setShowQuickRepliesDropdown}
      >
        <DialogContent
          className={styles.whatsappModal}
          style={{
            maxWidth: isMobile ? "95vw" : "550px",
            width: "100%",
            maxHeight: "80vh",
            borderRadius: 16,
            overflowY: "auto",
            padding: 0,
          }}
        >
          <DialogHeader
            style={{
              background:
                "linear-gradient(135deg, var(--primary-blue) 0%, var(--blue-600) 100%)",
              color: "white",
              padding: "24px 28px",
            }}
          >
            <DialogTitle style={{ fontSize: 18, fontWeight: 700, margin: 0 }}>
              ⚡ Respostas Rápidas
            </DialogTitle>
            <p style={{ fontSize: 13, margin: "8px 0 0 0", opacity: 0.9 }}>
              Selecione uma resposta para enviar neste chat
            </p>
          </DialogHeader>

          <div
            style={{
              padding: 16,
              display: "flex",
              flexDirection: "column",
              gap: 10,
            }}
          >
            {/* Sistema de Filtros */}
            <div
              style={{
                background:
                  "linear-gradient(135deg, var(--blue-50) 0%, var(--blue-100) 100%)",
                border: "2px solid var(--blue-200)",
                borderRadius: "16px",
                padding: "10px",
                marginBottom: "12px",
                boxShadow: "var(--shadow-sm)",
              }}
            >
              {/* Tabs de Filtro */}
              <div
                style={{
                  display: "flex",
                  gap: "2px",
                  marginBottom: "10px",
                  flexWrap: "wrap",
                }}
              >
                {[
                  {
                    key: "all",
                    label: "Todos",
                    icon: "📋",
                    color: "var(--primary-blue)",
                  },
                  {
                    key: "text",
                    label: "Texto",
                    icon: "💬",
                    color: "var(--success)",
                  },
                  {
                    key: "image",
                    label: "Imagem",
                    icon: "📷",
                    color: "var(--warning)",
                  },
                  {
                    key: "video",
                    label: "Vídeo",
                    icon: "🎥",
                    color: "var(--error)",
                  },
                  {
                    key: "audio",
                    label: "Áudio",
                    icon: "🎵",
                    color: "var(--info)",
                  },
                  {
                    key: "document",
                    label: "Doc",
                    icon: "📄",
                    color: "var(--gray-600)",
                  },
                ].map((tab) => (
                  <button
                    key={tab.key}
                    onClick={() => setQuickReplyFilter(tab.key as any)}
                    style={{
                      flex: 1,
                      padding: "8px 6px",
                      borderRadius: "8px",
                      border: "none",
                      background:
                        quickReplyFilter === tab.key
                          ? "linear-gradient(135deg, var(--primary-blue) 0%, var(--blue-600) 100%)"
                          : "transparent",
                      color:
                        quickReplyFilter === tab.key
                          ? "white"
                          : "var(--blue-600)",
                      fontSize: "11px",
                      fontWeight: "600",
                      transition: "all 0.3s ease",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: "3px",
                      cursor: "pointer",
                      boxShadow:
                        quickReplyFilter === tab.key
                          ? "var(--shadow-sm)"
                          : "none",
                      transform:
                        quickReplyFilter === tab.key
                          ? "translateY(-1px)"
                          : "translateY(0)",
                    }}
                    onMouseEnter={(e) => {
                      if (quickReplyFilter !== tab.key) {
                        e.currentTarget.style.background =
                          "rgba(37, 99, 235, 0.1)";
                        e.currentTarget.style.color = "var(--primary-blue)";
                        e.currentTarget.style.transform = "translateY(-1px)";
                        e.currentTarget.style.boxShadow = "var(--shadow-sm)";
                      }
                    }}
                    onMouseLeave={(e) => {
                      if (quickReplyFilter !== tab.key) {
                        e.currentTarget.style.background = "transparent";
                        e.currentTarget.style.color = "var(--blue-600)";
                        e.currentTarget.style.transform = "translateY(0)";
                        e.currentTarget.style.boxShadow = "none";
                      }
                    }}
                  >
                    <span style={{ fontSize: "12px" }}>{tab.icon}</span>
                    <span>{tab.label}</span>
                  </button>
                ))}
              </div>

              {/* Contador de itens filtrados */}
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  padding: "8px 12px",
                  background: "rgba(37, 99, 235, 0.1)",
                  borderRadius: "8px",
                  border: "1px solid var(--blue-200)",
                }}
              >
                <span
                  style={{
                    fontSize: "12px",
                    fontWeight: "600",
                    color: "var(--primary-blue)",
                    display: "flex",
                    alignItems: "center",
                    gap: "6px",
                  }}
                >
                  {quickReplyFilter === "all"
                    ? `📋 Todas as respostas (${quickReplies.length})`
                    : `${
                        quickReplyFilter === "text"
                          ? "💬"
                          : quickReplyFilter === "image"
                          ? "📷"
                          : quickReplyFilter === "video"
                          ? "🎥"
                          : quickReplyFilter === "audio"
                          ? "🎵"
                          : quickReplyFilter === "document"
                          ? "📄"
                          : "📋"
                      } ${
                        quickReplyFilter === "text"
                          ? "Textos"
                          : quickReplyFilter === "image"
                          ? "Imagens"
                          : quickReplyFilter === "video"
                          ? "Vídeos"
                          : quickReplyFilter === "audio"
                          ? "Áudios"
                          : quickReplyFilter === "document"
                          ? "Documentos"
                          : "Todas"
                      } (${
                        quickReplies.filter((qr) => {
                          const type = getQuickReplyType(qr);
                          return type === quickReplyFilter;
                        }).length
                      })`}
                </span>

                {quickReplyFilter !== "all" && (
                  <button
                    onClick={() => setQuickReplyFilter("all")}
                    style={{
                      background:
                        "linear-gradient(135deg, var(--primary-blue) 0%, var(--blue-600) 100%)",
                      color: "white",
                      border: "none",
                      borderRadius: "6px",
                      padding: "4px 8px",
                      fontSize: "10px",
                      fontWeight: "600",
                      cursor: "pointer",
                      transition: "all 0.3s ease",
                      boxShadow: "var(--shadow-sm)",
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.transform = "translateY(-1px)";
                      e.currentTarget.style.boxShadow = "var(--shadow-md)";
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.transform = "translateY(0)";
                      e.currentTarget.style.boxShadow = "var(--shadow-sm)";
                    }}
                  >
                    🔄 Ver Todas
                  </button>
                )}
              </div>
            </div>

            {quickReplies.length > 0 ? (
              (() => {
                const filteredReplies = quickReplies.filter((qr) => {
                  if (quickReplyFilter === "all") return true;
                  const type = getQuickReplyType(qr);
                  return type === quickReplyFilter;
                });

                if (filteredReplies.length === 0) {
                  return (
                    <div
                      style={{
                        display: "flex",
                        flexDirection: "column",
                        alignItems: "center",
                        justifyContent: "center",
                        padding: "40px 20px",
                        textAlign: "center",
                        color: "var(--blue-600)",
                        background:
                          "linear-gradient(135deg, var(--blue-50) 0%, var(--blue-100) 100%)",
                        borderRadius: "12px",
                        border: "2px solid var(--blue-200)",
                      }}
                    >
                      <div
                        style={{
                          fontSize: "48px",
                          marginBottom: "16px",
                          opacity: 0.6,
                        }}
                      >
                        {quickReplyFilter === "text"
                          ? "💬"
                          : quickReplyFilter === "image"
                          ? "📷"
                          : quickReplyFilter === "video"
                          ? "🎥"
                          : quickReplyFilter === "audio"
                          ? "🎵"
                          : quickReplyFilter === "document"
                          ? "📄"
                          : "📋"}
                      </div>
                      <h4
                        style={{
                          fontSize: "16px",
                          fontWeight: "600",
                          marginBottom: "8px",
                          color: "var(--primary-blue)",
                        }}
                      >
                        Nenhuma resposta encontrada
                      </h4>
                      <p
                        style={{
                          fontSize: "13px",
                          opacity: 0.8,
                          margin: 0,
                        }}
                      >
                        {quickReplyFilter === "all"
                          ? "Crie sua primeira resposta rápida"
                          : `Nenhuma resposta do tipo ${quickReplyFilter} encontrada`}
                      </p>
                    </div>
                  );
                }

                return filteredReplies.map((qr) => {
                  const type = getQuickReplyType(qr);
                  const mediaUrl = getQuickReplyMediaUrl(qr);

                  return (
                    <button
                      key={qr.id}
                      onClick={async () => {
                        if (!selectedChat) return;
                        setShowQuickRepliesDropdown(false);

                        switch (type) {
                          case "text":
                            await sendMessage(qr.content || "");
                            break;
                          case "audio":
                            if (mediaUrl) await sendAudio(mediaUrl);
                            break;
                          case "image":
                            if (mediaUrl) await sendImage(mediaUrl);
                            break;
                          case "document":
                            if (mediaUrl)
                              await enviarPDF(
                                selectedChat.chatId,
                                selectedChat.sessionName,
                                mediaUrl
                              );
                            break;
                          case "video":
                            if (mediaUrl)
                              await enviarVideo(
                                selectedChat.chatId,
                                selectedChat.sessionName,
                                mediaUrl
                              );
                            break;
                        }
                      }}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 12,
                        border: "1px solid #e9edef",
                        borderRadius: 10,
                        padding: "10px 14px",
                        background: "white",
                        cursor: "pointer",
                        transition: "background 0.15s",
                      }}
                      onMouseEnter={(e) =>
                        ((
                          e.currentTarget as HTMLButtonElement
                        ).style.background = "#f6fdf9")
                      }
                      onMouseLeave={(e) =>
                        ((
                          e.currentTarget as HTMLButtonElement
                        ).style.background = "white")
                      }
                    >
                      {/* Preview de mídia */}
                      <div style={{ width: 36, height: 36, flexShrink: 0 }}>
                        {type === "image" && mediaUrl && (
                          <img
                            src={mediaUrl}
                            alt="Imagem"
                            style={{
                              width: "36px",
                              height: "36px",
                              borderRadius: 6,
                              objectFit: "cover",
                            }}
                          />
                        )}
                        {type === "video" && (
                          <span style={{ fontSize: 22 }}>🎥</span>
                        )}
                        {type === "audio" && (
                          <span style={{ fontSize: 22 }}>🎵</span>
                        )}
                        {type === "document" && (
                          <span style={{ fontSize: 22 }}>📄</span>
                        )}
                        {type === "text" && (
                          <span style={{ fontSize: 22 }}>💬</span>
                        )}
                      </div>

                      {/* Texto */}
                      <div style={{ textAlign: "left" }}>
                        <strong style={{ fontSize: 14, color: "#111b21" }}>
                          {qr.title}
                        </strong>
                        <br />
                        <small style={{ fontSize: 12, color: "#666" }}>
                          {qr.content
                            ? qr.content.slice(0, 60) +
                              (qr.content.length > 60 ? "..." : "")
                            : type === "image"
                            ? "📷 Imagem rápida"
                            : type === "video"
                            ? "🎥 Vídeo rápido"
                            : type === "audio"
                            ? "🎵 Áudio rápido"
                            : type === "document"
                            ? "📄 Documento rápido"
                            : "📎 Mídia rápida"}
                        </small>
                      </div>
                    </button>
                  );
                });
              })()
            ) : (
              <p className="text-muted text-center" style={{ fontSize: 13 }}>
                Nenhuma resposta rápida
              </p>
            )}

            <hr />

            <button
              className="btn btn-outline-success w-100"
              style={{
                borderRadius: 10,
                fontWeight: 600,
                fontSize: 14,
                padding: "10px 14px",
              }}
              onClick={() => {
                setShowQuickRepliesDropdown(false);
                setShowQuickRepliesModal(true);
              }}
            >
              ⚡ Gerenciar Respostas Rápidas
            </button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Modal de Mensagens Agendadas */}
      <Dialog open={showScheduledModal} onOpenChange={setShowScheduledModal}>
        <DialogContent
          className={styles.whatsappModal}
          style={{
            maxWidth: 520,
            width: "100%",
            maxHeight: "80vh",
            borderRadius: 16,
            overflowY: "auto",
            padding: 0,
          }}
        >
          <DialogHeader
            style={{
              background:
                "linear-gradient(135deg, var(--primary-blue) 0%, var(--blue-600) 100%)",
              color: "white",
              padding: "24px 28px",
            }}
          >
            <DialogTitle style={{ fontSize: 18, fontWeight: 700, margin: 0 }}>
              ⏰ Mensagens Agendadas
            </DialogTitle>
            <p style={{ fontSize: 13, margin: "8px 0 0 0", opacity: 0.9 }}>
              Visualize e cancele mensagens pendentes para este contato
            </p>
          </DialogHeader>
          <div style={{ padding: "28px", background: "transparent" }}>
            {loadingScheduled ? (
              <div className="text-center" style={{ padding: "40px 20px" }}>
                <div
                  className="spinner-border"
                  style={{
                    color: "var(--primary-blue)",
                    width: "2rem",
                    height: "2rem",
                  }}
                >
                  <span className="visually-hidden">Carregando...</span>
                </div>
                <p
                  style={{
                    marginTop: "16px",
                    color: "var(--blue-600)",
                    fontWeight: 500,
                  }}
                >
                  Carregando mensagens agendadas...
                </p>
              </div>
            ) : scheduledItems.length > 0 ? (
              <div className="d-flex flex-column gap-2">
                {scheduledItems.map((item) => (
                  <div
                    key={item.id}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      background: "#fff",
                      border: "1px solid #e9edef",
                      borderRadius: 10,
                      padding: "10px 14px",
                    }}
                  >
                    <div style={{ maxWidth: "70%" }}>
                      <div style={{ fontSize: 13, color: "#111b21" }}>
                        {item.parsedMessage?.type === "text"
                          ? item.parsedMessage?.text || "(sem texto)"
                          : item.parsedMessage?.type === "image"
                          ? "📷 Imagem"
                          : item.parsedMessage?.type === "video"
                          ? "🎥 Vídeo"
                          : item.parsedMessage?.type === "audio"
                          ? "🎵 Áudio"
                          : item.parsedMessage?.type === "document"
                          ? "📄 Documento"
                          : "Mensagem"}
                      </div>
                      <small className="text-muted">
                        Agendado para:{" "}
                        {item.scheduledAt
                          ? formatUTCToLocal(item.scheduledAt)
                          : "(envio imediato)"}
                      </small>
                    </div>
                    <button
                      className="btn btn-sm btn-outline-danger"
                      onClick={() => cancelScheduled(item.id)}
                      title="Cancelar mensagem"
                      style={{ borderRadius: 8, fontSize: 12 }}
                    >
                      Cancelar
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-muted text-center" style={{ fontSize: 13 }}>
                Nenhuma mensagem agendada
              </p>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* Modal: Agendar nova mensagem */}
      <Dialog
        open={showScheduleNewModal}
        onOpenChange={setShowScheduleNewModal}
      >
        <DialogContent
          className={styles.whatsappModal}
          style={{
            maxWidth: 520,
            width: "100%",
            maxHeight: "90vh",
            borderRadius: 16,
            overflow: "hidden",
            padding: 0,
          }}
        >
          <DialogHeader
            style={{
              background:
                "linear-gradient(135deg, var(--primary-blue) 0%, var(--blue-600) 100%)",
              color: "white",
              padding: "24px 28px",
            }}
          >
            <DialogTitle style={{ fontSize: 18, fontWeight: 700, margin: 0 }}>
              ➕ Agendar Mensagem
            </DialogTitle>
            <p style={{ fontSize: 13, margin: "8px 0 0 0", opacity: 0.9 }}>
              Defina o conteúdo e a data/hora para envio
            </p>
          </DialogHeader>
          <div
            style={{
              padding: "28px",
              background: "transparent",
              display: "flex",
              flexDirection: "column",
              gap: "20px",
              maxHeight: "calc(90vh - 100px)",
              overflowY: "auto",
              scrollBehavior: "smooth",
            }}
          >
            {/* Configurações Básicas */}
            <div
              style={{
                background:
                  "linear-gradient(135deg, #ffffff 0%, var(--blue-50) 100%)",
                border: "2px solid var(--blue-200)",
                borderRadius: "16px",
                padding: "24px",
                boxShadow: "var(--shadow-md)",
                position: "relative",
                overflow: "visible",
              }}
            >
              <div
                style={{
                  position: "absolute",
                  top: 0,
                  left: 0,
                  right: 0,
                  height: "4px",
                  background:
                    "linear-gradient(90deg, var(--primary-blue) 0%, var(--blue-600) 100%)",
                }}
              />

              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "8px",
                  marginBottom: "20px",
                  color: "var(--primary-blue)",
                  fontSize: "16px",
                  fontWeight: "700",
                }}
              >
                <span>⚙️</span>
                <span>Configurações do Agendamento</span>
              </div>

              <div className="row g-4">
                <div className="col-12 col-md-6">
                  <div
                    style={{
                      background: "rgba(37, 99, 235, 0.05)",
                      border: "1px solid var(--blue-200)",
                      borderRadius: "12px",
                      padding: "16px",
                    }}
                  >
                    <label
                      className="form-label fw-bold"
                      style={{
                        color: "var(--primary-blue)",
                        fontSize: "14px",
                        marginBottom: "12px",
                        display: "flex",
                        alignItems: "center",
                        gap: "6px",
                      }}
                    >
                      📝 Tipo de Mensagem
                    </label>
                    <select
                      className="form-control"
                      value={scheduleType}
                      onChange={(e) => setScheduleType(e.target.value as any)}
                      style={{
                        borderRadius: "10px",
                        border: "2px solid var(--blue-200)",
                        padding: "12px 16px",
                        fontSize: "14px",
                        fontWeight: "500",
                        background: "white",
                        boxShadow: "var(--shadow-sm)",
                        transition: "all 0.3s ease",
                      }}
                      onFocus={(e) => {
                        e.target.style.borderColor = "var(--primary-blue)";
                        e.target.style.boxShadow =
                          "0 0 0 3px rgba(37, 99, 235, 0.1)";
                      }}
                      onBlur={(e) => {
                        e.target.style.borderColor = "var(--blue-200)";
                        e.target.style.boxShadow = "var(--shadow-sm)";
                      }}
                    >
                      <option value="text">💬 Mensagem de Texto</option>
                      <option value="image">📷 Imagem (URL)</option>
                      <option value="video">🎥 Vídeo (URL)</option>
                      <option value="audio">🎵 Áudio (URL)</option>
                      <option value="document">📄 Documento (URL)</option>
                    </select>
                  </div>
                </div>

                <div className="col-12 col-md-6">
                  <div
                    style={{
                      background: "rgba(37, 99, 235, 0.05)",
                      border: "1px solid var(--blue-200)",
                      borderRadius: "12px",
                      padding: "16px",
                    }}
                  >
                    <label
                      className="form-label fw-bold"
                      style={{
                        color: "var(--primary-blue)",
                        fontSize: "14px",
                        marginBottom: "12px",
                        display: "flex",
                        alignItems: "center",
                        gap: "6px",
                      }}
                    >
                      ⏰ Data e Hora
                    </label>
                    <input
                      type="datetime-local"
                      className="form-control"
                      value={scheduleWhen}
                      onChange={(e) => setScheduleWhen(e.target.value)}
                      style={{
                        borderRadius: "10px",
                        border: "2px solid var(--blue-200)",
                        padding: "12px 16px",
                        fontSize: "14px",
                        fontWeight: "500",
                        background: "white",
                        boxShadow: "var(--shadow-sm)",
                        transition: "all 0.3s ease",
                      }}
                      onFocus={(e) => {
                        e.target.style.borderColor = "var(--primary-blue)";
                        e.target.style.boxShadow =
                          "0 0 0 3px rgba(37, 99, 235, 0.1)";
                      }}
                      onBlur={(e) => {
                        e.target.style.borderColor = "var(--blue-200)";
                        e.target.style.boxShadow = "var(--shadow-sm)";
                      }}
                    />
                    <small
                      style={{
                        color: "var(--blue-600)",
                        fontSize: "12px",
                        fontWeight: "500",
                        marginTop: "6px",
                        display: "block",
                      }}
                    >
                      📅 Use seu fuso horário local
                    </small>
                  </div>
                </div>
              </div>
            </div>

            {/* Conteúdo da Mensagem */}
            {scheduleType === "text" ? (
              <div
                style={{
                  background:
                    "linear-gradient(135deg, #ffffff 0%, var(--blue-50) 100%)",
                  border: "2px solid var(--blue-200)",
                  borderRadius: "16px",
                  padding: "24px",
                  boxShadow: "var(--shadow-md)",
                  position: "relative",
                  overflow: "visible",
                }}
              >
                <div
                  style={{
                    position: "absolute",
                    top: 0,
                    left: 0,
                    right: 0,
                    height: "4px",
                    background:
                      "linear-gradient(90deg, var(--success) 0%, #059669 100%)",
                  }}
                />

                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "8px",
                    marginBottom: "20px",
                    color: "var(--primary-blue)",
                    fontSize: "16px",
                    fontWeight: "700",
                  }}
                >
                  <span>💬</span>
                  <span>Conteúdo da Mensagem</span>
                </div>

                <div
                  style={{
                    background: "rgba(16, 185, 129, 0.05)",
                    border: "1px solid var(--success)",
                    borderRadius: "12px",
                    padding: "16px",
                  }}
                >
                  <textarea
                    className="form-control"
                    rows={4}
                    placeholder="Digite a mensagem que será enviada..."
                    value={scheduleText}
                    onChange={(e) => setScheduleText(e.target.value)}
                    style={{
                      borderRadius: "10px",
                      border: "2px solid var(--blue-200)",
                      padding: "16px",
                      fontSize: "14px",
                      fontWeight: "500",
                      background: "white",
                      boxShadow: "var(--shadow-sm)",
                      transition: "all 0.3s ease",
                      resize: "vertical",
                      minHeight: "120px",
                    }}
                    onFocus={(e) => {
                      e.target.style.borderColor = "var(--primary-blue)";
                      e.target.style.boxShadow =
                        "0 0 0 3px rgba(37, 99, 235, 0.1)";
                    }}
                    onBlur={(e) => {
                      e.target.style.borderColor = "var(--blue-200)";
                      e.target.style.boxShadow = "var(--shadow-sm)";
                    }}
                  />

                  <div className="d-flex justify-content-between align-items-center mt-3">
                    <small
                      style={{
                        color: "var(--blue-600)",
                        fontSize: "12px",
                        fontWeight: "500",
                      }}
                    >
                      📝 Será enviado como texto simples
                    </small>

                    <div
                      style={{
                        background:
                          "linear-gradient(135deg, var(--success) 0%, #059669 100%)",
                        color: "white",
                        padding: "4px 8px",
                        borderRadius: "6px",
                        fontSize: "10px",
                        fontWeight: "600",
                      }}
                    >
                      {scheduleText.length} caracteres
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div
                style={{
                  background:
                    "linear-gradient(135deg, #ffffff 0%, var(--blue-50) 100%)",
                  border: "2px solid var(--blue-200)",
                  borderRadius: "16px",
                  padding: "24px",
                  boxShadow: "var(--shadow-md)",
                  position: "relative",
                  overflow: "visible",
                }}
              >
                <div
                  style={{
                    position: "absolute",
                    top: 0,
                    left: 0,
                    right: 0,
                    height: "4px",
                    background:
                      "linear-gradient(90deg, var(--warning) 0%, #f59e0b 100%)",
                  }}
                />

                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "8px",
                    marginBottom: "20px",
                    color: "var(--primary-blue)",
                    fontSize: "16px",
                    fontWeight: "700",
                  }}
                >
                  <span>🔗</span>
                  <span>URL da Mídia</span>
                </div>

                <div
                  style={{
                    background: "rgba(245, 158, 11, 0.05)",
                    border: "1px solid var(--warning)",
                    borderRadius: "12px",
                    padding: "16px",
                  }}
                >
                  <input
                    className="form-control"
                    placeholder="https://exemplo.com/arquivo.jpg"
                    value={scheduleMediaUrl}
                    onChange={(e) => setScheduleMediaUrl(e.target.value)}
                    style={{
                      borderRadius: "10px",
                      border: "2px solid var(--blue-200)",
                      padding: "16px",
                      fontSize: "14px",
                      fontWeight: "500",
                      background: "white",
                      boxShadow: "var(--shadow-sm)",
                      transition: "all 0.3s ease",
                    }}
                    onFocus={(e) => {
                      e.target.style.borderColor = "var(--primary-blue)";
                      e.target.style.boxShadow =
                        "0 0 0 3px rgba(37, 99, 235, 0.1)";
                    }}
                    onBlur={(e) => {
                      e.target.style.borderColor = "var(--blue-200)";
                      e.target.style.boxShadow = "var(--shadow-sm)";
                    }}
                  />

                  <div className="d-flex justify-content-between align-items-center mt-3">
                    <small
                      style={{
                        color: "var(--blue-600)",
                        fontSize: "12px",
                        fontWeight: "500",
                      }}
                    >
                      🌐 Use uma URL pública acessível
                    </small>

                    {scheduleType === "image" && scheduleMediaUrl && (
                      <div
                        style={{
                          background:
                            "linear-gradient(135deg, var(--success) 0%, #059669 100%)",
                          color: "white",
                          padding: "4px 8px",
                          borderRadius: "6px",
                          fontSize: "10px",
                          fontWeight: "600",
                        }}
                      >
                        ✅ Pré-visualização disponível
                      </div>
                    )}
                  </div>

                  {scheduleType === "image" && scheduleMediaUrl && (
                    <div className="mt-4">
                      <div
                        style={{
                          background: "white",
                          border: "2px solid var(--blue-200)",
                          borderRadius: "12px",
                          padding: "16px",
                          boxShadow: "var(--shadow-sm)",
                          textAlign: "center",
                        }}
                      >
                        <p
                          style={{
                            fontSize: "12px",
                            fontWeight: "600",
                            color: "var(--primary-blue)",
                            margin: "0 0 12px 0",
                          }}
                        >
                          🖼️ Pré-visualização da Imagem
                        </p>
                        <img
                          src={scheduleMediaUrl}
                          alt="Pré-visualização"
                          style={{
                            maxWidth: "100%",
                            maxHeight: "200px",
                            borderRadius: "8px",
                            border: "1px solid var(--blue-200)",
                            objectFit: "cover",
                            boxShadow: "var(--shadow-sm)",
                          }}
                          onError={(e) => {
                            const t = e.target as HTMLImageElement;
                            t.style.display = "none";
                          }}
                        />
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Botões de Ação */}
            <div
              style={{
                background:
                  "linear-gradient(135deg, var(--blue-50) 0%, var(--blue-100) 100%)",
                border: "2px solid var(--blue-200)",
                borderRadius: "16px",
                padding: "16px 20px",
                boxShadow: "var(--shadow-md)",
                display: "flex",
                flexDirection: "column",
                gap: "12px",
              }}
            >
              {/* Informação do agendamento */}
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "8px",
                  color: "var(--blue-600)",
                  fontSize: "13px",
                  fontWeight: "500",
                  padding: "8px 12px",
                  background: "rgba(37, 99, 235, 0.1)",
                  borderRadius: "8px",
                  border: "1px solid var(--blue-200)",
                }}
              >
                <span>📋</span>
                <span>
                  {scheduleType === "text"
                    ? "Mensagem de texto será agendada"
                    : `Mensagem de ${scheduleType} será agendada`}
                </span>
              </div>

              {/* Botões de ação */}
              <div className="d-flex gap-2 justify-content-center">
                <button
                  className="btn"
                  onClick={() => setShowScheduleNewModal(false)}
                  style={{
                    background: "transparent",
                    border: "2px solid var(--blue-300)",
                    color: "var(--primary-blue)",
                    borderRadius: "10px",
                    padding: "10px 20px",
                    fontWeight: "600",
                    fontSize: "13px",
                    transition: "all 0.3s ease",
                    boxShadow: "var(--shadow-sm)",
                    flex: "1",
                    maxWidth: "120px",
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.background =
                      "linear-gradient(135deg, var(--blue-50) 0%, var(--blue-100) 100%)";
                    e.currentTarget.style.borderColor = "var(--primary-blue)";
                    e.currentTarget.style.transform = "translateY(-1px)";
                    e.currentTarget.style.boxShadow = "var(--shadow-md)";
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.background = "transparent";
                    e.currentTarget.style.borderColor = "var(--blue-300)";
                    e.currentTarget.style.transform = "translateY(0)";
                    e.currentTarget.style.boxShadow = "var(--shadow-sm)";
                  }}
                >
                  ❌ Cancelar
                </button>

                <button
                  className="btn"
                  disabled={scheduleSubmitting || !selectedChat}
                  onClick={async () => {
                    if (!selectedChat) return;
                    setScheduleSubmitting(true);
                    try {
                      // Usar o ID do contato (selectedChat.chatId) ou o contact.id se disponível
                      const contactIdToSend =
                        selectedChat.contact?.id ||
                        selectedChat.chatId ||
                        selectedChat.id;

                      const payload: any = {
                        contactId: contactIdToSend,
                        sessionName: selectedChat.sessionName,
                        type: scheduleType,
                        scheduledAt: scheduleWhen
                          ? (() => {
                              const scheduleDate =
                                createLocalScheduleDateTime(scheduleWhen);
                              return scheduleDate
                                ? toISOString(scheduleDate)
                                : null;
                            })()
                          : null,
                      };
                      if (scheduleType === "text")
                        payload.text = scheduleText || null;
                      if (scheduleType === "image")
                        payload.imageUrl = scheduleMediaUrl || null;
                      if (scheduleType === "video")
                        payload.videoUrl = scheduleMediaUrl || null;
                      if (scheduleType === "audio")
                        payload.audioUrl = scheduleMediaUrl || null;
                      if (scheduleType === "document")
                        payload.documentUrl = scheduleMediaUrl || null;

                      const res = await fetch(
                        "/api/whatsapp/schedule-message",
                        {
                          method: "POST",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify(payload),
                        }
                      );
                      const data = await res.json();
                      if (data?.status) {
                        setShowScheduleNewModal(false);
                        setScheduleText("");
                        setScheduleMediaUrl("");
                        setScheduleWhen("");
                        setScheduleType("text");
                        await loadScheduled();
                        await fetchChats(false, showArchived);
                      } else {
                        alert(data?.error || "Erro ao agendar mensagem");
                      }
                    } finally {
                      setScheduleSubmitting(false);
                    }
                  }}
                  style={{
                    background:
                      scheduleSubmitting || !selectedChat
                        ? "linear-gradient(135deg, var(--gray-400) 0%, var(--gray-500) 100%)"
                        : "linear-gradient(135deg, var(--success) 0%, #059669 100%)",
                    border: "2px solid var(--success)",
                    color: "white",
                    borderRadius: "10px",
                    padding: "10px 20px",
                    fontWeight: "600",
                    fontSize: "13px",
                    transition: "all 0.3s ease",
                    boxShadow: "var(--shadow-sm)",
                    opacity: scheduleSubmitting || !selectedChat ? 0.6 : 1,
                    cursor:
                      scheduleSubmitting || !selectedChat
                        ? "not-allowed"
                        : "pointer",
                    flex: "1",
                    maxWidth: "160px",
                  }}
                  onMouseEnter={(e) => {
                    if (!scheduleSubmitting && selectedChat) {
                      e.currentTarget.style.transform = "translateY(-1px)";
                      e.currentTarget.style.boxShadow = "var(--shadow-md)";
                    }
                  }}
                  onMouseLeave={(e) => {
                    if (!scheduleSubmitting && selectedChat) {
                      e.currentTarget.style.transform = "translateY(0)";
                      e.currentTarget.style.boxShadow = "var(--shadow-sm)";
                    }
                  }}
                >
                  {scheduleSubmitting ? (
                    <>
                      <span
                        className="spinner-border spinner-border-sm me-1"
                        role="status"
                        aria-hidden="true"
                        style={{ width: "12px", height: "12px" }}
                      ></span>
                      Agendando...
                    </>
                  ) : (
                    "✅ Agendar"
                  )}
                </button>
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <div className="row h-100">
        <div className="col-12 h-100">
          <div
            ref={chatContainerRef}
            className={`card ${styles.chatContainer}`}
            style={{
              height: isFullscreen ? "100vh" : undefined,
              width: isFullscreen ? "100vw" : undefined,
              position: isFullscreen ? "fixed" : undefined,
              top: isFullscreen ? 0 : undefined,
              left: isFullscreen ? 0 : undefined,
              zIndex: isFullscreen ? 9999 : undefined,
              margin: isFullscreen ? 0 : undefined,
              borderRadius: isFullscreen ? 0 : undefined,
            }}
          >
            <div
              className="card-body p-0 d-flex flex-row"
              style={{
                flexDirection: "row",
                display: "flex",
                flexWrap: "nowrap",
              }}
            >
              {/* Overlay para mobile */}
              {isMobileSidebarOpen && (
                <div
                  className="position-fixed w-100 h-100"
                  style={{
                    top: 0,
                    left: 0,
                    backgroundColor: "rgba(0, 0, 0, 0.5)",
                    zIndex: 998,
                  }}
                  onClick={() => setIsMobileSidebarOpen(false)}
                />
              )}

              {/* Lista de Chats - Lado Esquerdo (Sidebar) */}
              <div
                className={`${styles.chatSidebar} ${
                  isMobileSidebarOpen ? styles.mobileOpen : ""
                }`}
              >
                {/* Header da sidebar com botão de fechar para mobile */}
                <div
                  className="d-flex justify-content-between align-items-center"
                  style={{
                    background:
                      "linear-gradient(135deg, #3B82F6 0%, #60A5FA 100%)",
                    padding: "20px 24px",
                    borderRadius: "0",
                    boxShadow: "0 4px 20px rgba(59, 130, 246, 0.3)",
                    borderBottom: "none",
                    position: "relative",
                    overflow: "hidden",
                  }}
                >
                  <div
                    style={{
                      position: "absolute",
                      inset: 0,
                      background:
                        "radial-gradient(circle at 20% 50%, rgba(255,255,255,0.1) 0%, transparent 50%)",
                    }}
                  />
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "12px",
                      position: "relative",
                      zIndex: 1,
                    }}
                  >
                    <div
                      style={{
                        width: "48px",
                        height: "48px",
                        background: "rgba(255, 255, 255, 0.25)",
                        backdropFilter: "blur(10px)",
                        borderRadius: "12px",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        fontSize: "24px",
                        boxShadow: "0 4px 12px rgba(0,0,0,0.1)",
                      }}
                    >
                      💬
                    </div>
                    <div>
                      <h6
                        className="mb-0 fw-bold"
                        style={{
                          color: "white",
                          fontSize: "20px",
                          margin: 0,
                          lineHeight: "1.3",
                          textShadow: "0 2px 8px rgba(0,0,0,0.2)",
                        }}
                      >
                        Conversas
                      </h6>
                      <small
                        style={{
                          color: "rgba(255, 255, 255, 0.9)",
                          fontSize: "13px",
                          lineHeight: "1.3",
                          fontWeight: "500",
                        }}
                      >
                        Gerencie suas conversas
                      </small>
                    </div>
                  </div>
                </div>

                {/* Campo de busca */}
                <div
                  style={{
                    padding: "20px 24px",
                    background:
                      "linear-gradient(to bottom, rgba(59, 130, 246, 0.05), transparent)",
                    borderBottom: "1px solid rgba(59, 130, 246, 0.1)",
                  }}
                >
                  <div style={{ position: "relative" }}>
                    <Search
                      style={{
                        position: "absolute",
                        left: "12px",
                        top: "50%",
                        transform: "translateY(-50%)",
                        width: "18px",
                        height: "18px",
                        color: "#3B82F6",
                        zIndex: 1,
                      }}
                    />
                    <input
                      type="text"
                      placeholder="Buscar conversas..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      style={{
                        width: "100%",
                        padding: "10px 12px 10px 40px",
                        height: "40px",
                        borderRadius: "12px",
                        border: "2px solid rgba(59, 130, 246, 0.2)",
                        background: "white",
                        fontSize: "14px",
                        fontWeight: "500",
                        color: "#1f2937",
                        transition: "all 0.3s ease",
                        boxShadow: "0 2px 8px rgba(59, 130, 246, 0.1)",
                      }}
                      onFocus={(e) => {
                        e.currentTarget.style.borderColor = "#3B82F6";
                        e.currentTarget.style.boxShadow =
                          "0 4px 16px rgba(59, 130, 246, 0.25)";
                        e.currentTarget.style.transform = "scale(1.02)";
                      }}
                      onBlur={(e) => {
                        e.currentTarget.style.borderColor =
                          "rgba(59, 130, 246, 0.2)";
                        e.currentTarget.style.boxShadow =
                          "0 2px 8px rgba(59, 130, 246, 0.1)";
                        e.currentTarget.style.transform = "scale(1)";
                      }}
                    />
                  </div>
                </div>

                {/* Botão Iniciar novo chat */}
                <div
                  style={{
                    padding: "20px 24px",
                    background:
                      "linear-gradient(to bottom, rgba(59, 130, 246, 0.05), transparent)",
                    borderBottom: "1px solid rgba(59, 130, 246, 0.1)",
                  }}
                >
                  <button
                    onClick={() => {
                      fetchSessions();
                      setShowNewChatModal(true);
                    }}
                    style={{
                      width: "100%",
                      background:
                        "linear-gradient(135deg, #3B82F6 0%, #60A5FA 100%)",
                      border: "none",
                      borderRadius: "12px",
                      padding: "10px 16px",
                      height: "36px",
                      color: "white",
                      fontSize: "14px",
                      fontWeight: "600",
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: "8px",
                      boxShadow: "0 4px 12px rgba(59, 130, 246, 0.3)",
                      transition: "all 0.3s ease",
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.transform = "translateY(-2px)";
                      e.currentTarget.style.boxShadow =
                        "0 6px 16px rgba(59, 130, 246, 0.4)";
                      e.currentTarget.style.background =
                        "linear-gradient(135deg, #2563EB 0%, #3B82F6 100%)";
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.transform = "translateY(0)";
                      e.currentTarget.style.boxShadow =
                        "0 4px 12px rgba(59, 130, 246, 0.3)";
                      e.currentTarget.style.background =
                        "linear-gradient(135deg, #3B82F6 0%, #60A5FA 100%)";
                    }}
                  >
                    <Plus style={{ width: "16px", height: "16px" }} />
                    <span>Iniciar novo chat</span>
                  </button>
                </div>

                {/* Dropdowns Colapsáveis */}
                <div
                  style={{
                    background:
                      "linear-gradient(to bottom, rgba(59, 130, 246, 0.02), transparent)",
                    borderBottom: "1px solid rgba(59, 130, 246, 0.1)",
                  }}
                >
                  {/* Dropdown Conexões */}
                  <div
                    style={{
                      borderBottom: "1px solid var(--blue-100)",
                    }}
                  >
                    <button
                      onClick={() =>
                        setShowConnectionsDropdown(!showConnectionsDropdown)
                      }
                      style={{
                        width: "100%",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        padding: "12px 16px",
                        background: showConnectionsDropdown
                          ? "linear-gradient(135deg, rgba(59, 130, 246, 0.1) 0%, rgba(96, 165, 250, 0.1) 100%)"
                          : "transparent",
                        border: "none",
                        cursor: "pointer",
                        fontSize: "13px",
                        fontWeight: "600",
                        color: "#3B82F6",
                        transition: "all 0.3s ease",
                        borderRadius: "8px",
                        margin: "4px 8px",
                      }}
                      onMouseEnter={(e) => {
                        if (!showConnectionsDropdown) {
                          e.currentTarget.style.background =
                            "rgba(59, 130, 246, 0.05)";
                        }
                      }}
                      onMouseLeave={(e) => {
                        if (!showConnectionsDropdown) {
                          e.currentTarget.style.background = "transparent";
                        }
                      }}
                    >
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: "6px",
                        }}
                      >
                        <span style={{ fontSize: "8px" }}>🔗</span>
                        <span>Conexões</span>
                      </div>
                      <span
                        style={{
                          fontSize: "8px",
                          transform: showConnectionsDropdown
                            ? "rotate(180deg)"
                            : "rotate(0deg)",
                          transition: "transform 0.3s ease",
                        }}
                      >
                        ▼
                      </span>
                    </button>
                    {showConnectionsDropdown && (
                      <div style={{ padding: "0 8px 8px 8px" }}>
                        <select
                          value={selectedSession}
                          onChange={(e) => setSelectedSession(e.target.value)}
                          style={{
                            width: "100%",
                            padding: "4px 6px",
                            borderRadius: "4px",
                            border: "1px solid var(--blue-200)",
                            background: "white",
                            fontSize: "9px",
                            fontWeight: "500",
                            color: "var(--primary-blue)",
                            cursor: "pointer",
                          }}
                        >
                          <option value="">Todas as sessões</option>
                          {availableSessions
                            .sort((a, b) => {
                              // Sessões conectadas primeiro
                              if (
                                a.connectionStatus === "CONNECTED" &&
                                b.connectionStatus !== "CONNECTED"
                              )
                                return -1;
                              if (
                                a.connectionStatus !== "CONNECTED" &&
                                b.connectionStatus === "CONNECTED"
                              )
                                return 1;
                              return 0;
                            })
                            .map((session) => (
                              <option
                                key={session.id}
                                value={session.sessionName}
                              >
                                {session.connectionStatus === "CONNECTED"
                                  ? "🟢 "
                                  : "🔴 "}
                                {session.sessionName}
                                {session.connectionStatus === "CONNECTED"
                                  ? " (Conectada)"
                                  : ` (${
                                      session.connectionStatus || "Desconectada"
                                    })`}
                              </option>
                            ))}
                        </select>
                      </div>
                    )}
                  </div>

                  {/* Dropdown Arquivados */}
                  {/* <div
                    style={{
                      borderBottom: "1px solid var(--blue-100)",
                    }}
                  >
                    <button
                      onClick={() =>
                        setShowArchivedDropdown(!showArchivedDropdown)
                      }
                      style={{
                        width: "100%",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        padding: "12px 16px",
                        background: showArchivedDropdown
                          ? "linear-gradient(135deg, rgba(59, 130, 246, 0.1) 0%, rgba(96, 165, 250, 0.1) 100%)"
                          : "transparent",
                        border: "none",
                        cursor: "pointer",
                        fontSize: "13px",
                        fontWeight: "600",
                        color: "#3B82F6",
                        transition: "all 0.3s ease",
                        borderRadius: "8px",
                        margin: "4px 8px",
                      }}
                      onMouseEnter={(e) => {
                        if (!showArchivedDropdown) {
                          e.currentTarget.style.background =
                            "rgba(59, 130, 246, 0.05)";
                        }
                      }}
                      onMouseLeave={(e) => {
                        if (!showArchivedDropdown) {
                          e.currentTarget.style.background = "transparent";
                        }
                      }}
                    >
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: "6px",
                        }}
                      >
                        <span style={{ fontSize: "8px" }}>📁</span>
                        <span>Arquivados</span>
                      </div>
                      <span
                        style={{
                          fontSize: "8px",
                          transform: showArchivedDropdown
                            ? "rotate(180deg)"
                            : "rotate(0deg)",
                          transition: "transform 0.3s ease",
                        }}
                      >
                        ▼
                      </span>
                    </button>
                    {showArchivedDropdown && (
                      <div style={{ padding: "0 8px 8px 8px" }}>
                        <label
                          htmlFor="toggleArchived"
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: "6px",
                            fontSize: "9px",
                            fontWeight: "500",
                            color: "var(--primary-blue)",
                            cursor: "pointer",
                            padding: "4px 0",
                          }}
                        >
                          <input
                            type="checkbox"
                            id="toggleArchived"
                            checked={showArchived}
                            onChange={(e) => setShowArchived(e.target.checked)}
                            style={{
                              width: "12px",
                              height: "12px",
                              cursor: "pointer",
                            }}
                          />
                          Mostrar arquivados
                        </label>
                      </div>
                    )}
                  </div> */}

                  {/* Dropdown Tags */}
                  <div>
                    <button
                      onClick={() => setShowTagsDropdown(!showTagsDropdown)}
                      style={{
                        width: "100%",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        padding: "12px 16px",
                        background: showTagsDropdown
                          ? "linear-gradient(135deg, rgba(59, 130, 246, 0.1) 0%, rgba(96, 165, 250, 0.1) 100%)"
                          : "transparent",
                        border: "none",
                        cursor: "pointer",
                        fontSize: "13px",
                        fontWeight: "600",
                        color: "#3B82F6",
                        transition: "all 0.3s ease",
                        borderRadius: "8px",
                        margin: "4px 8px",
                      }}
                      onMouseEnter={(e) => {
                        if (!showTagsDropdown) {
                          e.currentTarget.style.background =
                            "rgba(59, 130, 246, 0.05)";
                        }
                      }}
                      onMouseLeave={(e) => {
                        if (!showTagsDropdown) {
                          e.currentTarget.style.background = "transparent";
                        }
                      }}
                    >
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: "6px",
                        }}
                      >
                        <span style={{ fontSize: "8px" }}>🏷️</span>
                        <span>Tags</span>
                      </div>
                      <span
                        style={{
                          fontSize: "8px",
                          transform: showTagsDropdown
                            ? "rotate(180deg)"
                            : "rotate(0deg)",
                          transition: "transform 0.3s ease",
                        }}
                      >
                        ▼
                      </span>
                    </button>
                    {showTagsDropdown && (
                      <div style={{ padding: "0 8px 8px 8px" }}>
                        <div
                          style={{
                            display: "flex",
                            gap: "4px",
                            marginBottom: "6px",
                          }}
                        >
                          <select
                            value={selectedTagFilter}
                            onChange={(e) =>
                              setSelectedTagFilter(e.target.value)
                            }
                            style={{
                              flex: 1,
                              padding: "4px 6px",
                              borderRadius: "4px",
                              border: "1px solid var(--blue-200)",
                              background: "white",
                              fontSize: "9px",
                              fontWeight: "500",
                              color: "var(--primary-blue)",
                              cursor: "pointer",
                            }}
                          >
                            <option value="">Todas as tags</option>
                            {(() => {
                              const noTagsCount = safeChats.filter(
                                (chat) => !chat.tags || chat.tags.length === 0
                              ).length;
                              return (
                                <option value="no-tags">
                                  🚫 Sem tags ({noTagsCount})
                                </option>
                              );
                            })()}
                            {availableTags.map((tag) => {
                              const tagCount = safeChats.filter((chat) =>
                                chat.tags?.some((t) => t.id === tag.id)
                              ).length;
                              return (
                                <option key={tag.id} value={tag.id}>
                                  {tag.name} ({tagCount})
                                </option>
                              );
                            })}
                          </select>
                          <button
                            title="Criar nova tag"
                            onClick={() => {
                              setSelectedChatForTags(null);
                              setShowTagModal(true);
                              setNewTagName("");
                              setNewTagColor("#25D366");
                            }}
                            style={{
                              background:
                                "linear-gradient(135deg, var(--success) 0%, #16a34a 100%)",
                              border: "none",
                              borderRadius: "4px",
                              padding: "4px 6px",
                              fontSize: "8px",
                              color: "white",
                              cursor: "pointer",
                              minWidth: "24px",
                              height: "24px",
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "center",
                            }}
                          >
                            ➕
                          </button>
                        </div>
                        {/* Botões rápidos de tag */}
                        {availableTags.length > 0 && (
                          <div
                            style={{
                              display: "flex",
                              flexWrap: "wrap",
                              gap: "2px",
                            }}
                          ></div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
                <div
                  className={`list-group list-group-flush ${styles.chatList}`}
                  style={{
                    maxHeight: "calc(100vh - 200px)",
                    overflowY: "auto",
                    overflowX: "hidden",
                  }}
                >
                  {loading && (
                    <div
                      style={{
                        display: "flex",
                        flexDirection: "column",
                        alignItems: "center",
                        justifyContent: "center",
                        padding: "40px 20px",
                        gap: "16px",
                      }}
                    >
                      <div
                        className="spinner-border"
                        style={{
                          width: "3rem",
                          height: "3rem",
                          color: "#3B82F6",
                          borderWidth: "4px",
                        }}
                        role="status"
                      >
                        <span className="visually-hidden">Carregando...</span>
                      </div>
                      <p
                        style={{
                          color: "#3B82F6",
                          fontSize: "14px",
                          fontWeight: "600",
                          margin: 0,
                        }}
                      >
                        Carregando conversas...
                      </p>
                    </div>
                  )}
                  {!loading &&
                    chatsFilteredBySession.map((chat) => (
                      <div
                        key={chat.id}
                        className={`list-group-item list-group-item-action border-0 ${
                          styles.chatListItem
                        } ${selectedChat?.id === chat.id ? styles.active : ""}`}
                        onClick={() => {
                          console.log("🎯 Chat selecionado:", chat);
                          setSelectedChat(chat);
                        }}
                        style={{
                          padding: "8px 12px",
                          borderBottom: "1px solid rgba(59, 130, 246, 0.1)",
                          transition: "all 0.2s ease",
                          cursor: "pointer",
                          background:
                            selectedChat?.id === chat.id
                              ? "linear-gradient(135deg, rgba(59, 130, 246, 0.1) 0%, rgba(96, 165, 250, 0.1) 100%)"
                              : "white",
                          borderLeft:
                            selectedChat?.id === chat.id
                              ? "4px solid #3B82F6"
                              : "4px solid transparent",
                        }}
                        onMouseEnter={(e) => {
                          if (selectedChat?.id !== chat.id) {
                            e.currentTarget.style.background =
                              "linear-gradient(135deg, rgba(59, 130, 246, 0.05) 0%, rgba(96, 165, 250, 0.05) 100%)";
                            e.currentTarget.style.transform = "translateX(2px)";
                          }
                        }}
                        onMouseLeave={(e) => {
                          if (selectedChat?.id !== chat.id) {
                            e.currentTarget.style.background = "white";
                            e.currentTarget.style.transform = "translateX(0)";
                          }
                        }}
                      >
                        <div className="d-flex align-items-center gap-2 w-100">
                          {/* Avatar */}
                          <div style={{ flexShrink: 0 }}>
                            {chat.contact?.avatarUrl ? (
                              <img
                                src={chat.contact.avatarUrl}
                                alt={chat.contact?.name || "Contato"}
                                className={styles.contactAvatar}
                                style={{
                                  width: "42px",
                                  height: "42px",
                                  borderRadius: "50%",
                                  objectFit: "cover",
                                  flexShrink: 0,
                                  border: "2px solid rgba(59, 130, 246, 0.2)",
                                  boxShadow:
                                    "0 2px 8px rgba(59, 130, 246, 0.15)",
                                }}
                                onError={(e) => {
                                  const target = e.target as HTMLImageElement;
                                  target.style.display = "none";
                                  const nextSibling =
                                    target.nextSibling as HTMLElement;
                                  if (nextSibling) {
                                    nextSibling.style.display = "flex";
                                  }
                                }}
                              />
                            ) : null}
                            <div
                              className={styles.chatAvatar}
                              style={{
                                width: "42px",
                                height: "42px",
                                borderRadius: "50%",
                                background:
                                  "linear-gradient(135deg, #3B82F6 0%, #60A5FA 100%)",
                                display: chat.contact?.avatarUrl
                                  ? "none"
                                  : "flex",
                                alignItems: "center",
                                justifyContent: "center",
                                boxShadow: "0 2px 8px rgba(59, 130, 246, 0.3)",
                                fontSize: "18px",
                                fontWeight: "700",
                                color: "white",
                                flexShrink: 0,
                                border: "2px solid rgba(255, 255, 255, 0.3)",
                              }}
                            >
                              {chat.contact?.name
                                ? chat.contact.name.charAt(0).toUpperCase()
                                : "💬"}
                            </div>
                          </div>

                          {/* Nome */}
                          <div
                            style={{
                              flex: 1,
                              minWidth: 0,
                              display: "flex",
                              flexDirection: "column",
                            }}
                          >
                            <h6
                              className="mb-0 fw-bold"
                              style={{
                                fontSize: "13px",
                                color:
                                  selectedChat?.id === chat.id
                                    ? "#3B82F6"
                                    : "#1f2937",
                                overflow: "hidden",
                                textOverflow: "ellipsis",
                                whiteSpace: "nowrap",
                              }}
                            >
                              {chat.contact?.name || "Sem nome"}
                            </h6>
                            {/* Última mensagem (preview pequeno) */}
                            {chat.lastMessage && (
                              <p
                                className="mb-0"
                                style={{
                                  fontSize: "10px",
                                  margin: 0,
                                  overflow: "hidden",
                                  textOverflow: "ellipsis",
                                  whiteSpace: "nowrap",
                                  color: "#9ca3af",
                                }}
                              >
                                {chat.lastMessage.text
                                  ? chat.lastMessage.text.length > 20
                                    ? chat.lastMessage.text.substring(0, 20) +
                                      "..."
                                    : chat.lastMessage.text
                                  : "📎"}
                              </p>
                            )}
                          </div>

                          {/* Tags (horizontal, compacto) */}
                          {chat.tags && chat.tags.length > 0 && (
                            <div
                              className="d-flex gap-1"
                              style={{ flexShrink: 0 }}
                            >
                              {chat.tags.slice(0, 2).map((tag) => (
                                <span
                                  key={tag.id}
                                  className="badge"
                                  style={{
                                    backgroundColor: tag.color,
                                    fontSize: "8px",
                                    color: "white",
                                    padding: "2px 5px",
                                    borderRadius: "8px",
                                    fontWeight: "600",
                                    boxShadow: "0 1px 3px rgba(0,0,0,0.2)",
                                    whiteSpace: "nowrap",
                                  }}
                                >
                                  {tag.name.length > 8
                                    ? tag.name.substring(0, 8) + "..."
                                    : tag.name}
                                </span>
                              ))}
                              {chat.tags.length > 2 && (
                                <span
                                  style={{
                                    backgroundColor: "#e9edef",
                                    fontSize: "8px",
                                    color: "#667781",
                                    padding: "2px 4px",
                                    borderRadius: "8px",
                                    fontWeight: "500",
                                  }}
                                >
                                  +{chat.tags.length - 2}
                                </span>
                              )}
                            </div>
                          )}

                          {/* Timestamp */}
                          {chat.lastMessage && (
                            <small
                              className="text-muted"
                              style={{
                                color: "#9ca3af",
                                fontWeight: "500",
                                fontSize: "9px",
                                flexShrink: 0,
                              }}
                            >
                              {formatTime(chat.lastMessage.timestamp)}
                            </small>
                          )}

                          {/* Botão de Tags */}
                          <button
                            style={{
                              padding: "4px",
                              fontSize: "12px",
                              borderRadius: "6px",
                              border: "1px solid rgba(59, 130, 246, 0.2)",
                              background: "rgba(59, 130, 246, 0.05)",
                              color: "#3B82F6",
                              cursor: "pointer",
                              transition: "all 0.2s ease",
                              flexShrink: 0,
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "center",
                              width: "24px",
                              height: "24px",
                            }}
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedChatForTags(chat);
                              setShowTagModal(true);
                              initializeLocalTags(chat);
                            }}
                            onMouseEnter={(e) => {
                              e.currentTarget.style.background =
                                "rgba(59, 130, 246, 0.15)";
                              e.currentTarget.style.borderColor = "#3B82F6";
                              e.currentTarget.style.transform = "scale(1.1)";
                            }}
                            onMouseLeave={(e) => {
                              e.currentTarget.style.background =
                                "rgba(59, 130, 246, 0.05)";
                              e.currentTarget.style.borderColor =
                                "rgba(59, 130, 246, 0.2)";
                              e.currentTarget.style.transform = "scale(1)";
                            }}
                            title="Gerenciar tags"
                          >
                            🏷️
                          </button>
                        </div>

                        {/* Sessão (linha separada, pequena) */}
                        <div
                          style={{
                            marginTop: "4px",
                            paddingTop: "4px",
                            borderTop: "1px solid rgba(59, 130, 246, 0.05)",
                          }}
                        >
                          <small
                            className="text-muted"
                            style={{
                              fontSize: "9px",
                              color: "#3B82F6",
                              fontWeight: "600",
                              background:
                                "linear-gradient(135deg, rgba(59, 130, 246, 0.08) 0%, rgba(96, 165, 250, 0.08) 100%)",
                              padding: "2px 6px",
                              borderRadius: "6px",
                              flexShrink: 0,
                              whiteSpace: "nowrap",
                            }}
                          >
                            🔗 {chat.sessionName || "Sem sessão"}
                          </small>
                        </div>
                      </div>
                    ))}
                </div>

                {!loading && safeChats.length === 0 && (
                  <div
                    className={styles.emptyState}
                    style={{ height: "300px" }}
                  >
                    <div className={styles.emptyIcon}>📱</div>
                    <p className={styles.emptyDescription}>
                      Nenhuma conversa do WhatsApp encontrada
                    </p>
                  </div>
                )}

                {!loading &&
                  safeChats.length > 0 &&
                  chatsFilteredBySession.length === 0 && (
                    <div
                      className={styles.emptyState}
                      style={{ height: "300px" }}
                    >
                      <div className={styles.emptyIcon}>
                        {selectedTagFilter
                          ? selectedTagFilter === "no-tags"
                            ? "🚫"
                            : "🏷️"
                          : "🔍"}
                      </div>
                      <p className={styles.emptyDescription}>
                        Nenhuma conversa encontrada com os filtros aplicados
                      </p>
                      <button
                        className="btn btn-sm btn-outline-primary mt-2"
                        onClick={() => {
                          setSelectedTagFilter("");
                          setSelectedSession("");
                        }}
                      >
                        Limpar todos os filtros
                      </button>
                      <p
                        className="text-muted mt-2"
                        style={{ fontSize: "11px" }}
                      >
                        Ou pressione <kbd>Esc</kbd> para limpar os filtros
                      </p>
                    </div>
                  )}
              </div>

              {/* Área de Mensagens - Lado Direito */}
              <div
                className={styles.messageArea}
                style={{
                  flex: showLeadSidebar ? "1 1 auto" : "1 1 100%",
                  transition: "all 0.3s ease",
                  maxWidth: showLeadSidebar ? "calc(100% - 400px)" : "100%",
                }}
              >
                {selectedChat ? (
                  <>
                    {/* Header do Chat */}
                    <div className={styles.messageHeader}>
                      <div
                        className="d-flex align-items-center justify-content-between w-100"
                        style={{ minHeight: "60px" }}
                      >
                        <div
                          className="d-flex align-items-center"
                          style={{ flex: 1, minWidth: 0 }}
                        >
                          {/* Botão de voltar para mobile */}
                          <button
                            className="btn btn-sm btn-outline-secondary d-md-none me-2"
                            onClick={() => setIsMobileSidebarOpen(true)}
                            style={{
                              padding: "4px 8px",
                              fontSize: "12px",
                            }}
                          >
                            <i className="fe fe-arrow-left"></i>
                          </button>
                          <div className={styles.chatAvatarContainer}>
                            {selectedChat.contact?.avatarUrl ? (
                              <img
                                src={selectedChat.contact.avatarUrl}
                                alt={selectedChat.contact?.name || "Contato"}
                                className={styles.contactAvatar}
                                style={{
                                  width: "40px",
                                  height: "40px",
                                  marginRight: "12px",
                                }}
                                onError={(e) => {
                                  const target = e.target as HTMLImageElement;
                                  target.style.display = "none";
                                  const nextSibling =
                                    target.nextSibling as HTMLElement;
                                  if (nextSibling) {
                                    nextSibling.style.display = "flex";
                                  }
                                }}
                              />
                            ) : null}
                            <div
                              className={styles.chatAvatar}
                              style={{
                                backgroundColor: "#25D366",
                                width: "40px",
                                height: "40px",
                                fontSize: "16px",
                                marginRight: "12px",
                                display: selectedChat.contact?.avatarUrl
                                  ? "none"
                                  : "flex",
                              }}
                            >
                              📱
                            </div>
                          </div>
                          <div>
                            <div className="d-flex align-items-center gap-2">
                              <h6 className="mb-0">
                                {selectedChat.contact?.name || "Sem nome"}
                              </h6>
                            </div>
                            <small
                              className="text-muted"
                              style={{
                                color: "#000000",
                              }}
                            >
                              {formatBRPhone(selectedChat.contact?.phone) ||
                                "Sem telefone"}
                            </small>
                          </div>
                        </div>
                      </div>
                      <div
                        className="d-none d-md-flex align-items-center gap-2"
                        style={{
                          display: "flex",
                          flexDirection: "row",
                          justifyContent: "flex-end",
                          alignItems: "center",
                          flexShrink: 0,
                          minWidth: "fit-content",
                          marginLeft: "12px",
                        }}
                      >
                        {/* Botão Fullscreen */}
                        <button
                          onClick={toggleFullscreen}
                          title={
                            isFullscreen
                              ? "Sair da tela cheia"
                              : "Entrar em tela cheia"
                          }
                          style={{
                            background:
                              "linear-gradient(135deg, var(--blue-50) 0%, var(--blue-100) 100%)",
                            border: "2px solid var(--blue-200)",
                            borderRadius: "12px",
                            padding: "8px 12px",
                            fontSize: "12px",
                            fontWeight: "600",
                            color: "var(--primary-blue)",
                            cursor: "pointer",
                            transition: "all 0.3s ease",
                            display: "flex",
                            alignItems: "center",
                            gap: "8px",
                            boxShadow: "var(--shadow-sm)",
                          }}
                          onMouseEnter={(e) => {
                            e.currentTarget.style.background =
                              "linear-gradient(135deg, var(--primary-blue) 0%, var(--blue-600) 100%)";
                            e.currentTarget.style.color = "white";
                            e.currentTarget.style.transform =
                              "translateY(-2px)";
                            e.currentTarget.style.boxShadow =
                              "var(--shadow-md)";
                          }}
                          onMouseLeave={(e) => {
                            e.currentTarget.style.background =
                              "linear-gradient(135deg, var(--blue-50) 0%, var(--blue-100) 100%)";
                            e.currentTarget.style.color = "var(--primary-blue)";
                            e.currentTarget.style.transform = "translateY(0)";
                            e.currentTarget.style.boxShadow =
                              "var(--shadow-sm)";
                          }}
                        >
                          {isFullscreen ? (
                            <Minimize
                              style={{ width: "16px", height: "16px" }}
                            />
                          ) : (
                            <Maximize
                              style={{ width: "16px", height: "16px" }}
                            />
                          )}
                          <span>{isFullscreen ? "Sair" : "Tela Cheia"}</span>
                        </button>

                        {/* Botão Toggle Modo IA */}
                        <button
                          onClick={async () => {
                            if (!selectedChat?.sessionName || aiModeLoading)
                              return;

                            setAiModeLoading(true);
                            try {
                              const newState = !aiModeEnabled;
                              const response = await fetch(
                                "/api/whatsapp/ai-mode",
                                {
                                  method: "POST",
                                  headers: {
                                    "Content-Type": "application/json",
                                  },
                                  body: JSON.stringify({
                                    sessionName: selectedChat.sessionName,
                                    enabled: newState,
                                  }),
                                }
                              );

                              const data = await response.json();
                              if (data.success) {
                                setAiModeEnabled(data.aiModeEnabled);
                                toast({
                                  title: data.aiModeEnabled
                                    ? "🤖 Modo IA Ativado"
                                    : "👤 Modo Manual",
                                  description: data.aiModeEnabled
                                    ? "A IA responderá automaticamente às mensagens recebidas"
                                    : "Você responderá manualmente às mensagens",
                                });
                              } else {
                                toast({
                                  title: "Erro",
                                  description:
                                    data.error || "Erro ao alterar modo IA",
                                  variant: "destructive",
                                });
                              }
                            } catch (error) {
                              console.error("Erro ao alterar modo IA:", error);
                              toast({
                                title: "Erro",
                                description: "Erro ao alterar modo IA",
                                variant: "destructive",
                              });
                            } finally {
                              setAiModeLoading(false);
                            }
                          }}
                          title={
                            aiModeEnabled
                              ? "Desativar Modo IA"
                              : "Ativar Modo IA"
                          }
                          disabled={aiModeLoading}
                          style={{
                            background: aiModeEnabled
                              ? "linear-gradient(135deg, #10b981 0%, #059669 100%)"
                              : "linear-gradient(135deg, var(--gray-400) 0%, var(--gray-500) 100%)",
                            border: aiModeEnabled
                              ? "2px solid #10b981"
                              : "2px solid var(--gray-400)",
                            borderRadius: "12px",
                            padding: "8px 12px",
                            fontSize: "12px",
                            fontWeight: "600",
                            color: "white",
                            cursor: aiModeLoading ? "not-allowed" : "pointer",
                            transition: "all 0.3s ease",
                            display: "flex",
                            alignItems: "center",
                            gap: "8px",
                            boxShadow: "var(--shadow-sm)",
                            opacity: aiModeLoading ? 0.6 : 1,
                          }}
                          onMouseEnter={(e) => {
                            if (!aiModeLoading) {
                              e.currentTarget.style.transform =
                                "translateY(-2px)";
                              e.currentTarget.style.boxShadow =
                                "var(--shadow-md)";
                            }
                          }}
                          onMouseLeave={(e) => {
                            e.currentTarget.style.transform = "translateY(0)";
                            e.currentTarget.style.boxShadow =
                              "var(--shadow-sm)";
                          }}
                        >
                          {aiModeLoading ? (
                            <div
                              className="spinner-border spinner-border-sm"
                              role="status"
                              style={{ width: "14px", height: "14px" }}
                            >
                              <span className="visually-hidden">
                                Carregando...
                              </span>
                            </div>
                          ) : (
                            <span style={{ fontSize: "16px" }}>
                              {aiModeEnabled ? "🤖" : "👤"}
                            </span>
                          )}
                          <span>
                            {aiModeEnabled ? "IA Ativo" : "IA Inativo"}
                          </span>
                        </button>

                        {/* Botão Info do Lead */}
                        <button
                          onClick={() => {
                            if (selectedChat?.contact?.phone) {
                              fetchLeadData(selectedChat.contact.phone);
                            } else {
                              toast({
                                title: "Erro",
                                description: "Nenhum contato selecionado",
                                variant: "destructive",
                              });
                            }
                          }}
                          title="Informações do Lead"
                          style={{
                            background:
                              "linear-gradient(135deg, #3B82F6 0%, #2563EB 100%)",
                            border: "2px solid #3B82F6",
                            borderRadius: "12px",
                            padding: "8px 12px",
                            fontSize: "12px",
                            fontWeight: "600",
                            color: "white",
                            cursor: "pointer",
                            transition: "all 0.3s ease",
                            display: "flex",
                            alignItems: "center",
                            gap: "8px",
                            boxShadow: "var(--shadow-sm)",
                          }}
                          onMouseEnter={(e) => {
                            e.currentTarget.style.transform =
                              "translateY(-2px)";
                            e.currentTarget.style.boxShadow =
                              "var(--shadow-md)";
                          }}
                          onMouseLeave={(e) => {
                            e.currentTarget.style.transform = "translateY(0)";
                            e.currentTarget.style.boxShadow =
                              "var(--shadow-sm)";
                          }}
                        >
                          <User style={{ width: "16px", height: "16px" }} />
                          <span>Info</span>
                        </button>

                        {/* <button
                          onClick={async () => {
                            setShowScheduledModal(true);
                            await loadScheduled();
                          }}
                          title="Mensagens agendadas"
                          style={{
                            background:
                              "linear-gradient(135deg, var(--blue-50) 0%, var(--blue-100) 100%)",
                            border: "2px solid var(--blue-200)",
                            borderRadius: "12px",
                            padding: "8px 12px",
                            fontSize: "12px",
                            fontWeight: "600",
                            color: "var(--primary-blue)",
                            cursor: "pointer",
                            transition: "all 0.3s ease",
                            display: "flex",
                            alignItems: "center",
                            gap: "8px",
                            boxShadow: "var(--shadow-sm)",
                          }}
                          onMouseEnter={(e) => {
                            e.currentTarget.style.background =
                              "linear-gradient(135deg, var(--primary-blue) 0%, var(--blue-600) 100%)";
                            e.currentTarget.style.color = "white";
                            e.currentTarget.style.transform =
                              "translateY(-2px)";
                            e.currentTarget.style.boxShadow =
                              "var(--shadow-md)";
                          }}
                          onMouseLeave={(e) => {
                            e.currentTarget.style.background =
                              "linear-gradient(135deg, var(--blue-50) 0%, var(--blue-100) 100%)";
                            e.currentTarget.style.color = "var(--primary-blue)";
                            e.currentTarget.style.transform = "translateY(0)";
                            e.currentTarget.style.boxShadow =
                              "var(--shadow-sm)";
                          }}
                        >
                          <Clock style={{ width: "16px", height: "16px" }} />
                          <span>Agendadas</span>
                        </button>

                        <button
                          onClick={async () => {
                            if (!selectedChat?.contact?.id) {
                              console.error(
                                "❌ Contact ID não encontrado:",
                                selectedChat
                              );
                              return;
                            }
                            const newArchived = !selectedChat.archived;
                            console.log("🔄 Arquivando mensagens do contato:", {
                              contactId: selectedChat.contact.id,
                              sessionId: selectedChat.sessionId,
                              archived: newArchived,
                            });

                            try {
                              const response = await fetch(
                                "/api/whatsapp/archive",
                                {
                                  method: "POST",
                                  headers: {
                                    "Content-Type": "application/json",
                                  },
                                  body: JSON.stringify({
                                    contactId: selectedChat.contact.id,
                                    sessionId: selectedChat.sessionId,
                                    archived: newArchived,
                                  }),
                                }
                              );

                              const result = await response.json();
                              console.log(
                                "✅ Resposta do arquivamento:",
                                result
                              );

                              if (!result.status) {
                                console.error(
                                  "❌ Erro no arquivamento:",
                                  result.error
                                );
                                alert(
                                  `Erro ao arquivar mensagens: ${result.error}`
                                );
                                return;
                              }

                              await fetchChats(false, showArchived);
                              setSelectedChat({
                                ...selectedChat,
                                archived: newArchived,
                              });
                            } catch (error) {
                              console.error(
                                "❌ Erro na requisição de arquivamento:",
                                error
                              );
                              alert(
                                "Erro ao arquivar mensagens. Tente novamente."
                              );
                            }
                          }}
                          title={
                            selectedChat?.archived
                              ? "Desarquivar mensagens"
                              : "Arquivar mensagens"
                          }
                          style={{
                            background: selectedChat?.archived
                              ? "linear-gradient(135deg, var(--warning) 0%, #f59e0b 100%)"
                              : "linear-gradient(135deg, var(--blue-50) 0%, var(--blue-100) 100%)",
                            border: selectedChat?.archived
                              ? "2px solid #f59e0b"
                              : "2px solid var(--blue-200)",
                            borderRadius: "12px",
                            padding: "8px 12px",
                            fontSize: "12px",
                            fontWeight: "600",
                            color: selectedChat?.archived
                              ? "white"
                              : "var(--primary-blue)",
                            cursor: "pointer",
                            transition: "all 0.3s ease",
                            display: "flex",
                            alignItems: "center",
                            gap: "8px",
                            boxShadow: "var(--shadow-sm)",
                          }}
                          onMouseEnter={(e) => {
                            if (selectedChat?.archived) {
                              e.currentTarget.style.background =
                                "linear-gradient(135deg, #d97706 0%, #b45309 100%)";
                              e.currentTarget.style.transform =
                                "translateY(-2px)";
                              e.currentTarget.style.boxShadow =
                                "var(--shadow-md)";
                            } else {
                              e.currentTarget.style.background =
                                "linear-gradient(135deg, var(--primary-blue) 0%, var(--blue-600) 100%)";
                              e.currentTarget.style.color = "white";
                              e.currentTarget.style.transform =
                                "translateY(-2px)";
                              e.currentTarget.style.boxShadow =
                                "var(--shadow-md)";
                            }
                          }}
                          onMouseLeave={(e) => {
                            if (selectedChat?.archived) {
                              e.currentTarget.style.background =
                                "linear-gradient(135deg, var(--warning) 0%, #f59e0b 100%)";
                              e.currentTarget.style.transform = "translateY(0)";
                              e.currentTarget.style.boxShadow =
                                "var(--shadow-sm)";
                            } else {
                              e.currentTarget.style.background =
                                "linear-gradient(135deg, var(--blue-50) 0%, var(--blue-100) 100%)";
                              e.currentTarget.style.color =
                                "var(--primary-blue)";
                              e.currentTarget.style.transform = "translateY(0)";
                              e.currentTarget.style.boxShadow =
                                "var(--shadow-sm)";
                            }
                          }}
                        >
                          <Archive style={{ width: "16px", height: "16px" }} />
                          <span>
                            {selectedChat?.archived
                              ? "Desarquivar"
                              : "Arquivar"}
                          </span>
                        </button>

                        <button
                          onClick={() => setShowScheduleNewModal(true)}
                          title="Agendar nova mensagem"
                          style={{
                            background:
                              "linear-gradient(135deg, var(--success) 0%, #16a34a 100%)",
                            border: "2px solid var(--success)",
                            borderRadius: "12px",
                            padding: "8px 12px",
                            fontSize: "13px",
                            fontWeight: "600",
                            color: "white",
                            cursor: "pointer",
                            transition: "all 0.3s ease",
                            display: "flex",
                            alignItems: "center",
                            gap: "8px",
                            boxShadow: "var(--shadow-sm)",
                          }}
                          onMouseEnter={(e) => {
                            e.currentTarget.style.background =
                              "linear-gradient(135deg, #16a34a 0%, #15803d 100%)";
                            e.currentTarget.style.transform =
                              "translateY(-2px)";
                            e.currentTarget.style.boxShadow =
                              "var(--shadow-md)";
                          }}
                          onMouseLeave={(e) => {
                            e.currentTarget.style.background =
                              "linear-gradient(135deg, var(--success) 0%, #16a34a 100%)";
                            e.currentTarget.style.transform = "translateY(0)";
                            e.currentTarget.style.boxShadow =
                              "var(--shadow-sm)";
                          }}
                        >
                          <Plus style={{ width: "16px", height: "16px" }} />
                          <span>Agendar</span>
                        </button> */}
                      </div>
                    </div>
                    {/* Mensagens */}
                    <div className={styles.messagesContainer}>
                      {messagesLoading ? (
                        <div className="text-center">
                          <div className="spinner-border spinner-border-sm text-primary">
                            <span className="visually-hidden">
                              Carregando mensagens...
                            </span>
                          </div>
                        </div>
                      ) : messages.length > 0 ? (
                        messages.map((message, index) => (
                          <div key={message.id} className={styles.messageGroup}>
                            {/* Separador de data */}
                            {(index === 0 ||
                              formatDate(message.timestamp) !==
                                formatDate(messages[index - 1].timestamp)) && (
                              <div className={styles.dateSeparator}>
                                <span className={styles.dateLabel}>
                                  {formatDate(message.timestamp)}
                                </span>
                              </div>
                            )}

                            <div
                              className={`${styles.messageWrapper} ${
                                message.direction === "outbound"
                                  ? styles.outbound
                                  : styles.inbound
                              }`}
                            >
                              <div
                                className={`${styles.messageBubble} ${
                                  message.direction === "outbound"
                                    ? styles.outbound
                                    : styles.inbound
                                }`}
                              >
                                {/* Mensagem de Áudio */}
                                {(message.type === "audio" ||
                                  message.type === "ptt") &&
                                (message.mediaUrl || message.body) ? (
                                  <div className={styles.audioMessage}>
                                    <div className="d-flex align-items-center gap-2">
                                      <i
                                        className="fe fe-volume-2"
                                        style={{
                                          fontSize: "18px",
                                          color: "#25D366",
                                        }}
                                      ></i>
                                      <div className="flex-grow-1">
                                        <audio
                                          controls
                                          style={{
                                            width: "100%",
                                            height: "32px",
                                            maxWidth: "200px",
                                          }}
                                        >
                                          <source
                                            src={
                                              message.mediaUrl || message.body
                                            }
                                            type="audio/ogg"
                                          />
                                          <source
                                            src={
                                              message.mediaUrl || message.body
                                            }
                                            type="audio/mpeg"
                                          />
                                          <source
                                            src={
                                              message.mediaUrl || message.body
                                            }
                                            type="audio/wav"
                                          />
                                          Seu navegador não suporta áudio.
                                        </audio>
                                      </div>
                                    </div>
                                  </div>
                                ) : message.type === "document" &&
                                  (message.mediaUrl || message.body) ? (
                                  /* Mensagem de Documento */
                                  <div className={styles.documentMessage}>
                                    <div className={styles.documentContainer}>
                                      <div className={styles.documentIcon}>
                                        <i className="fe fe-file-text"></i>
                                      </div>
                                      <div className={styles.documentInfo}>
                                        <div className={styles.documentName}>
                                          {message.fileName || "Documento"}
                                        </div>
                                        <div className={styles.documentType}>
                                          {message.mimetype ||
                                            "application/octet-stream"}
                                        </div>
                                      </div>
                                      <a
                                        href={
                                          (
                                            message.mediaUrl || message.body
                                          )?.includes("mmg.whatsapp.net")
                                            ? `/api/whatsapp/proxy-image?url=${encodeURIComponent(
                                                (message.mediaUrl ||
                                                  message.body) as string
                                              )}`
                                            : message.mediaUrl || message.body
                                        }
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className={styles.documentDownload}
                                        title="Baixar documento"
                                      >
                                        <i className="fe fe-download"></i>
                                      </a>
                                    </div>
                                    {message.caption && (
                                      <p className={styles.documentCaption}>
                                        {message.caption}
                                      </p>
                                    )}
                                  </div>
                                ) : message.mediaType === "document" &&
                                  message.body &&
                                  message.mimetype === "application/pdf" ? (
                                  <iframe
                                    src={
                                      isMounted
                                        ? URL.createObjectURL(
                                            base64ToBlob(
                                              message.body,
                                              message.mimetype
                                            )
                                          )
                                        : ""
                                    }
                                    width="100%"
                                    height="400"
                                    style={{
                                      border: "1px solid #ccc",
                                      borderRadius: "4px",
                                      marginTop: "8px",
                                    }}
                                    title={message.fileName || "PDF"}
                                  />
                                ) : message.type === "image" &&
                                  (message.mediaUrl || message.body) ? (
                                  /* Mensagem de Imagem */
                                  <div className={styles.imageMessage}>
                                    <div className={styles.imageContainer}>
                                      <img
                                        src={
                                          (
                                            message.mediaUrl || message.body
                                          )?.includes("mmg.whatsapp.net")
                                            ? `/api/whatsapp/proxy-image?url=${encodeURIComponent(
                                                (message.mediaUrl ||
                                                  message.body) as string
                                              )}`
                                            : message.mediaUrl || message.body
                                        }
                                        alt={message.caption || "Imagem"}
                                        onError={(e) => {
                                          const target =
                                            e.target as HTMLImageElement;
                                          target.style.display = "none";
                                          const nextSibling =
                                            target.nextSibling as HTMLElement;
                                          if (nextSibling) {
                                            nextSibling.style.display = "flex";
                                          }
                                        }}
                                        className={styles.messageImage}
                                        style={{
                                          maxWidth: "100%",
                                          maxHeight: "300px",
                                          borderRadius: "8px",
                                          objectFit: "cover",
                                        }}
                                      />
                                      <div
                                        className={styles.imageError}
                                        style={{
                                          display: "none",
                                          alignItems: "center",
                                          justifyContent: "center",
                                          padding: "20px",
                                          backgroundColor: "#f8f9fa",
                                          borderRadius: "8px",
                                          border: "1px solid #dee2e6",
                                          color: "#6c757d",
                                          fontSize: "14px",
                                        }}
                                      >
                                        <i className="fe fe-image me-2"></i>
                                        Imagem não disponível
                                        <br />
                                        <small
                                          style={{
                                            fontSize: "10px",
                                            marginTop: "4px",
                                          }}
                                        >
                                          URL: {message.mediaUrl}
                                        </small>
                                      </div>
                                    </div>
                                    {message.caption && (
                                      <p className={styles.imageCaption}>
                                        {message.caption}
                                      </p>
                                    )}
                                  </div>
                                ) : message.type === "video" &&
                                  (message.mediaUrl || message.body) ? (
                                  /* Mensagem de Vídeo */
                                  <div className={styles.videoMessage}>
                                    <div className={styles.videoContainer}>
                                      <video
                                        src={
                                          (
                                            message.mediaUrl || message.body
                                          )?.includes("mmg.whatsapp.net")
                                            ? `/api/whatsapp/proxy-image?url=${encodeURIComponent(
                                                (message.mediaUrl ||
                                                  message.body) as string
                                              )}`
                                            : message.mediaUrl || message.body
                                        }
                                        controls
                                        className={styles.messageVideo}
                                        style={{
                                          maxWidth: "100%",
                                          maxHeight: "300px",
                                          borderRadius: "8px",
                                        }}
                                        onError={(e) => {
                                          const target =
                                            e.target as HTMLVideoElement;
                                          target.style.display = "none";
                                          const nextSibling =
                                            target.nextSibling as HTMLElement;
                                          if (nextSibling) {
                                            nextSibling.style.display = "flex";
                                          }
                                        }}
                                      />
                                      <div
                                        className={styles.videoError}
                                        style={{
                                          display: "none",
                                          alignItems: "center",
                                          justifyContent: "center",
                                          padding: "20px",
                                          backgroundColor: "#f8f9fa",
                                          borderRadius: "8px",
                                          border: "1px solid #dee2e6",
                                          color: "#6c757d",
                                          fontSize: "14px",
                                        }}
                                      >
                                        <i className="fe fe-video me-2"></i>
                                        Vídeo não disponível
                                      </div>
                                    </div>
                                    {message.caption && (
                                      <p className={styles.videoCaption}>
                                        {message.caption}
                                      </p>
                                    )}
                                  </div>
                                ) : (
                                  /* Mensagem de Texto */
                                  <p className={styles.messageText}>
                                    {message.text ||
                                      message.caption ||
                                      "Mensagem sem conteúdo"}
                                  </p>
                                )}

                                <div className={styles.messageFooter}>
                                  <small className={styles.messageTime}>
                                    {formatTime(message.timestamp)}
                                  </small>
                                  {message.direction === "outbound" && (
                                    <span className={styles.messageStatus}>
                                      ✓✓
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>
                          </div>
                        ))
                      ) : (
                        <div className={styles.emptyState}>
                          <div className={styles.emptyIcon}>📝</div>
                          <p className={styles.emptyDescription}>
                            Nenhuma mensagem encontrada
                          </p>
                        </div>
                      )}
                      <div ref={messagesEndRef} />
                    </div>
                    {/* Notificação de Sucesso */}
                    {showSuccessMessage && (
                      <div
                        className="alert alert-success alert-dismissible fade show mx-3 mb-0"
                        style={{
                          borderRadius: "8px 8px 0 0",
                          fontSize: "14px",
                          padding: "8px 12px",
                        }}
                      >
                        <i className="fe fe-check-circle me-2"></i>
                        Mensagem enviada com sucesso!
                      </div>
                    )}

                    {/* Indicador de gravação */}
                    {isRecording && (
                      <div
                        className="alert alert-warning mx-3 mb-0"
                        style={{
                          borderRadius: "8px 8px 0 0",
                          fontSize: "14px",
                          padding: "8px 12px",
                          display: "flex",
                          alignItems: "center",
                          gap: "8px",
                        }}
                      >
                        <div
                          className="spinner-border spinner-border-sm"
                          role="status"
                          style={{ width: "16px", height: "16px" }}
                        >
                          <span className="visually-hidden">Gravando...</span>
                        </div>
                        <span>
                          Gravando áudio... {formatRecordingTime(recordingTime)}
                        </span>
                        <button
                          className="btn btn-sm btn-outline-danger ms-auto"
                          onClick={cancelRecording}
                          style={{ padding: "2px 8px", fontSize: "12px" }}
                        >
                          Cancelar
                        </button>
                      </div>
                    )}
                    {/* Área de Envio de Mensagem */}
                    <div className={styles.messageInputArea}>
                      {/* Botões de mídia - linha superior em mobile */}
                      {isMobile && (
                        <div className={styles.mobileMediaButtons}>
                          <label
                            className={styles.audioButton}
                            title="Enviar imagem"
                          >
                            <ImageIcon size={isMobile ? 18 : 20} />
                            <input
                              type="file"
                              accept="image/*"
                              hidden
                              onChange={(e) => {
                                const file = e.target.files?.[0];
                                if (file) sendImage(file);
                                e.target.value = "";
                              }}
                            />
                          </label>
                          <label
                            className={styles.audioButton}
                            title="Enviar documento PDF"
                          >
                            <FileText size={isMobile ? 18 : 20} />
                            <input
                              type="file"
                              accept="application/pdf"
                              hidden
                              onChange={async (e) => {
                                const file = e.target.files?.[0];
                                if (file && selectedChat) {
                                  try {
                                    const result = await enviarPDF(
                                      selectedChat.chatId,
                                      selectedChat.sessionName,
                                      file
                                    );
                                    console.log(
                                      "📄 Resultado envio PDF:",
                                      result
                                    );

                                    if (result.success) {
                                      const sessionKey = selectedChat.sessionId
                                        ? `${selectedChat.sessionName}|${selectedChat.sessionId}`
                                        : selectedChat.sessionName;
                                      fetchMessages(
                                        selectedChat.id,
                                        sessionKey,
                                        false,
                                        showArchived
                                      );
                                      fetchChats(false, showArchived);
                                      setShowSuccessMessage(true);
                                      setTimeout(
                                        () => setShowSuccessMessage(false),
                                        2000
                                      );
                                    } else {
                                      alert(
                                        `Erro ao enviar PDF: ${
                                          result.error || result.details
                                        }`
                                      );
                                    }
                                  } catch (err) {
                                    console.error(
                                      "❌ Erro ao enviar PDF:",
                                      err
                                    );
                                    alert("Erro de conexão ao enviar PDF.");
                                  }
                                }
                                e.target.value = "";
                              }}
                            />
                          </label>
                          <label
                            className={styles.audioButton}
                            title="Enviar vídeo"
                          >
                            <Video size={isMobile ? 18 : 20} />
                            <input
                              type="file"
                              accept="video/*"
                              hidden
                              onChange={async (e) => {
                                const file = e.target.files?.[0];
                                if (file && selectedChat) {
                                  try {
                                    const result = await enviarVideo(
                                      selectedChat.chatId,
                                      selectedChat.sessionName,
                                      file
                                    );
                                    console.log(
                                      "🎥 Resultado envio vídeo:",
                                      result
                                    );

                                    if (result.success) {
                                      const sessionKey = selectedChat.sessionId
                                        ? `${selectedChat.sessionName}|${selectedChat.sessionId}`
                                        : selectedChat.sessionName;
                                      fetchMessages(
                                        selectedChat.id,
                                        sessionKey,
                                        false,
                                        showArchived
                                      );
                                      fetchChats(false, showArchived);
                                      setShowSuccessMessage(true);
                                      setTimeout(
                                        () => setShowSuccessMessage(false),
                                        2000
                                      );
                                    } else {
                                      alert(
                                        `Erro ao enviar vídeo: ${
                                          result.error || result.details
                                        }`
                                      );
                                    }
                                  } catch (err) {
                                    console.error(
                                      "❌ Erro ao enviar vídeo:",
                                      err
                                    );
                                    alert("Erro de conexão ao enviar vídeo.");
                                  }
                                }
                                e.target.value = "";
                              }}
                            />
                          </label>
                          <button
                            className={`${styles.audioButton} ${
                              isRecording ? styles.recording : ""
                            }`}
                            onClick={
                              isRecording ? stopRecording : startRecording
                            }
                            disabled={sending || sendingAudio}
                            title={
                              isRecording ? "Parar gravação" : "Gravar áudio"
                            }
                          >
                            {isRecording ? (
                              <StopCircle size={isMobile ? 18 : 20} />
                            ) : (
                              <Mic size={isMobile ? 18 : 20} />
                            )}
                          </button>
                          <button
                            className={styles.audioButton}
                            onClick={() =>
                              setShowQuickRepliesDropdown(
                                !showQuickRepliesDropdown
                              )
                            }
                            title="Respostas rápidas"
                          >
                            <i
                              className="fe fe-zap"
                              style={{ fontSize: isMobile ? 18 : 20 }}
                            ></i>
                          </button>
                        </div>
                      )}

                      {/* Container principal do input */}
                      <div className={styles.inputContainer}>
                        <textarea
                          ref={messageInputRef}
                          className={styles.messageInput}
                          placeholder="Digite sua mensagem..."
                          value={newMessage}
                          onChange={(e) => setNewMessage(e.target.value)}
                          onKeyPress={handleKeyPress}
                          disabled={sending}
                          rows={1}
                        />

                        {/* Botão de envio */}
                        <button
                          className={styles.sendButton}
                          onClick={() => sendMessage()}
                          disabled={
                            !newMessage.trim() ||
                            sending ||
                            sendingAudio ||
                            isRecording
                          }
                        >
                          {sending ? (
                            <div
                              className="spinner-border spinner-border-sm"
                              role="status"
                            />
                          ) : (
                            <Send size={isMobile ? 18 : 18} />
                          )}
                        </button>

                        {/* Botões de mídia - lado direito em desktop */}
                        {!isMobile && (
                          <>
                            <label
                              className={styles.audioButton}
                              title="Enviar imagem"
                            >
                              <ImageIcon size={20} />
                              <input
                                type="file"
                                accept="image/*"
                                hidden
                                onChange={(e) => {
                                  const file = e.target.files?.[0];
                                  if (file) sendImage(file);
                                  e.target.value = "";
                                }}
                              />
                            </label>
                            <label
                              className={styles.audioButton}
                              title="Enviar documento PDF"
                            >
                              <FileText size={20} />
                              <input
                                type="file"
                                accept="application/pdf"
                                hidden
                                onChange={async (e) => {
                                  const file = e.target.files?.[0];
                                  if (file && selectedChat) {
                                    try {
                                      const result = await enviarPDF(
                                        selectedChat.chatId,
                                        selectedChat.sessionName,
                                        file
                                      );
                                      console.log(
                                        "📄 Resultado envio PDF:",
                                        result
                                      );

                                      if (result.success) {
                                        const sessionKey =
                                          selectedChat.sessionId
                                            ? `${selectedChat.sessionName}|${selectedChat.sessionId}`
                                            : selectedChat.sessionName;
                                        fetchMessages(
                                          selectedChat.id,
                                          sessionKey,
                                          false,
                                          showArchived
                                        );
                                        fetchChats(false, showArchived);
                                        setShowSuccessMessage(true);
                                        setTimeout(
                                          () => setShowSuccessMessage(false),
                                          2000
                                        );
                                      } else {
                                        alert(
                                          `Erro ao enviar PDF: ${
                                            result.error || result.details
                                          }`
                                        );
                                      }
                                    } catch (err) {
                                      console.error(
                                        "❌ Erro ao enviar PDF:",
                                        err
                                      );
                                      alert("Erro de conexão ao enviar PDF.");
                                    }
                                  }
                                  e.target.value = "";
                                }}
                              />
                            </label>
                            <label
                              className={styles.audioButton}
                              title="Enviar vídeo"
                            >
                              <Video size={20} />
                              <input
                                type="file"
                                accept="video/*"
                                hidden
                                onChange={async (e) => {
                                  const file = e.target.files?.[0];
                                  if (file && selectedChat) {
                                    try {
                                      const result = await enviarVideo(
                                        selectedChat.chatId,
                                        selectedChat.sessionName,
                                        file
                                      );
                                      console.log(
                                        "🎥 Resultado envio vídeo:",
                                        result
                                      );

                                      if (result.success) {
                                        const sessionKey =
                                          selectedChat.sessionId
                                            ? `${selectedChat.sessionName}|${selectedChat.sessionId}`
                                            : selectedChat.sessionName;
                                        fetchMessages(
                                          selectedChat.id,
                                          sessionKey,
                                          false,
                                          showArchived
                                        );
                                        fetchChats(false, showArchived);
                                        setShowSuccessMessage(true);
                                        setTimeout(
                                          () => setShowSuccessMessage(false),
                                          2000
                                        );
                                      } else {
                                        alert(
                                          `Erro ao enviar vídeo: ${
                                            result.error || result.details
                                          }`
                                        );
                                      }
                                    } catch (err) {
                                      console.error(
                                        "❌ Erro ao enviar vídeo:",
                                        err
                                      );
                                      alert("Erro de conexão ao enviar vídeo.");
                                    }
                                  }
                                  e.target.value = "";
                                }}
                              />
                            </label>
                            <button
                              className={`${styles.audioButton} ${
                                isRecording ? styles.recording : ""
                              }`}
                              onClick={
                                isRecording ? stopRecording : startRecording
                              }
                              disabled={sending || sendingAudio}
                              title={
                                isRecording ? "Parar gravação" : "Gravar áudio"
                              }
                            >
                              {isRecording ? (
                                <StopCircle size={20} />
                              ) : (
                                <Mic size={20} />
                              )}
                            </button>
                            <button
                              className={styles.audioButton}
                              onClick={() =>
                                setShowQuickRepliesDropdown(
                                  !showQuickRepliesDropdown
                                )
                              }
                              title="Respostas rápidas"
                            >
                              <Zap size={20} />
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  </>
                ) : (
                  <div
                    className={styles.emptyState}
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      alignItems: "center",
                      justifyContent: "center",
                      height: "100%",
                      background:
                        "linear-gradient(135deg, rgba(59, 130, 246, 0.05) 0%, rgba(96, 165, 250, 0.05) 100%)",
                      position: "relative",
                      overflow: "hidden",
                    }}
                  >
                    <div
                      style={{
                        position: "absolute",
                        inset: 0,
                        background:
                          "radial-gradient(circle at 30% 50%, rgba(59, 130, 246, 0.1) 0%, transparent 50%)",
                      }}
                    />
                    <div
                      style={{
                        width: "120px",
                        height: "120px",
                        borderRadius: "50%",
                        background:
                          "linear-gradient(135deg, #3B82F6 0%, #60A5FA 100%)",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        fontSize: "60px",
                        boxShadow: "0 20px 60px rgba(59, 130, 246, 0.3)",
                        marginBottom: "24px",
                        position: "relative",
                        zIndex: 1,
                        animation: "pulse 2s ease-in-out infinite",
                      }}
                    >
                      <div
                        style={{
                          position: "absolute",
                          inset: "-10px",
                          borderRadius: "50%",
                          background:
                            "linear-gradient(135deg, #3B82F6 0%, #60A5FA 100%)",
                          opacity: 0.3,
                          filter: "blur(20px)",
                          zIndex: -1,
                        }}
                      />
                      📱
                    </div>
                    <h3
                      style={{
                        fontSize: "24px",
                        fontWeight: 700,
                        background:
                          "linear-gradient(135deg, #3B82F6 0%, #60A5FA 100%)",
                        WebkitBackgroundClip: "text",
                        WebkitTextFillColor: "transparent",
                        backgroundClip: "text",
                        marginBottom: "12px",
                        position: "relative",
                        zIndex: 1,
                      }}
                    >
                      Selecione uma conversa
                    </h3>
                    <p
                      style={{
                        fontSize: "15px",
                        color: "#64748b",
                        marginTop: 0,
                        maxWidth: 400,
                        textAlign: "center",
                        lineHeight: "1.6",
                        position: "relative",
                        zIndex: 1,
                      }}
                    >
                      Escolha uma conversa na lista para ver as mensagens do
                      WhatsApp
                    </p>
                    <div
                      style={{
                        marginTop: "24px",
                        padding: "12px 24px",
                        background: "white",
                        borderRadius: "12px",
                        boxShadow: "0 4px 20px rgba(59, 130, 246, 0.15)",
                        border: "2px solid rgba(59, 130, 246, 0.2)",
                        position: "relative",
                        zIndex: 1,
                      }}
                    >
                      <p
                        style={{
                          margin: 0,
                          fontSize: "13px",
                          color: "#3B82F6",
                          fontWeight: 600,
                        }}
                      >
                        💡 Dica: Use a busca para encontrar conversas
                        rapidamente
                      </p>
                    </div>
                  </div>
                )}
              </div>

              {/* Sidebar de Informações do Lead - Integrado (Lado Direito) */}
              {showLeadSidebar && (
                <div
                  className="lead-sidebar-integrated"
                  style={{
                    width: "400px",
                    minWidth: "400px",
                    maxWidth: "400px",
                    borderLeft: "2px solid #e5e7eb",
                    backgroundColor: "white",
                    overflowY: "auto",
                    height: "calc(100vh - 100px)",
                    display: "flex",
                    flexDirection: "column",
                    animation: "slideInFromRight 0.3s ease-out",
                  }}
                >
                  {/* Header */}
                  <div
                    style={{
                      padding: "16px 20px",
                      borderBottom: "2px solid #e5e7eb",
                      background:
                        "linear-gradient(135deg, #3B82F6 0%, #2563EB 100%)",
                      color: "white",
                      flexShrink: 0,
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                      }}
                    >
                      <div>
                        <h3
                          style={{
                            margin: 0,
                            fontSize: "18px",
                            fontWeight: "700",
                          }}
                        >
                          {isEditingLead ? "Editar Lead" : "Info do Lead"}
                        </h3>
                        <p
                          style={{
                            margin: "4px 0 0",
                            fontSize: "13px",
                            opacity: 0.9,
                          }}
                        >
                          {selectedChat?.contact?.name || "Sem nome"}
                        </p>
                      </div>
                      <button
                        onClick={() => {
                          setShowLeadSidebar(false);
                          setIsEditingLead(false);
                          setEditingLeadData(null);
                        }}
                        style={{
                          background: "rgba(255, 255, 255, 0.2)",
                          border: "none",
                          borderRadius: "8px",
                          padding: "6px",
                          cursor: "pointer",
                          color: "white",
                          fontSize: "18px",
                          lineHeight: 1,
                          width: "32px",
                          height: "32px",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          transition: "background 0.2s",
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.background =
                            "rgba(255, 255, 255, 0.3)";
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.background =
                            "rgba(255, 255, 255, 0.2)";
                        }}
                      >
                        ×
                      </button>
                    </div>
                  </div>

                  {/* Content */}
                  <div style={{ padding: "20px", flex: 1, overflowY: "auto" }}>
                    {loadingLeadData ? (
                      <div
                        style={{ textAlign: "center", padding: "60px 20px" }}
                      >
                        <div
                          className="spinner-border"
                          style={{
                            width: "2.5rem",
                            height: "2.5rem",
                            color: "#3B82F6",
                            borderWidth: "3px",
                          }}
                          role="status"
                        >
                          <span className="visually-hidden">Carregando...</span>
                        </div>
                        <p style={{ marginTop: "16px", color: "#6b7280" }}>
                          Carregando informações...
                        </p>
                      </div>
                    ) : leadData ? (
                      <div
                        style={{
                          display: "flex",
                          flexDirection: "column",
                          gap: "20px",
                        }}
                      >
                        {/* Botão de Editar/Salvar */}
                        <div
                          style={{
                            display: "flex",
                            gap: "10px",
                            justifyContent: "flex-end",
                          }}
                        >
                          {!isEditingLead ? (
                            <>
                              <button
                                onClick={() => {
                                  if (selectedChat) {
                                    setShowScheduleNewModal(true);
                                  }
                                }}
                                style={{
                                  background:
                                    "linear-gradient(135deg, #f59e0b 0%, #d97706 100%)",
                                  color: "white",
                                  border: "none",
                                  borderRadius: "8px",
                                  padding: "8px 16px",
                                  fontSize: "13px",
                                  fontWeight: "600",
                                  cursor: "pointer",
                                  display: "flex",
                                  alignItems: "center",
                                  gap: "6px",
                                  boxShadow: "0 2px 4px rgba(0, 0, 0, 0.1)",
                                  transition: "all 0.2s",
                                }}
                                onMouseEnter={(e) => {
                                  e.currentTarget.style.transform =
                                    "translateY(-2px)";
                                  e.currentTarget.style.boxShadow =
                                    "0 4px 8px rgba(0, 0, 0, 0.15)";
                                }}
                                onMouseLeave={(e) => {
                                  e.currentTarget.style.transform =
                                    "translateY(0)";
                                  e.currentTarget.style.boxShadow =
                                    "0 2px 4px rgba(0, 0, 0, 0.1)";
                                }}
                                title="Agendar mensagem para este contato"
                              >
                                <Clock
                                  style={{ width: "14px", height: "14px" }}
                                />
                                Agendar Mensagem
                              </button>
                              <button
                                onClick={startEditingLead}
                                style={{
                                  background:
                                    "linear-gradient(135deg, #10b981 0%, #059669 100%)",
                                  color: "white",
                                  border: "none",
                                  borderRadius: "8px",
                                  padding: "8px 16px",
                                  fontSize: "13px",
                                  fontWeight: "600",
                                  cursor: "pointer",
                                  display: "flex",
                                  alignItems: "center",
                                  gap: "6px",
                                  boxShadow: "0 2px 4px rgba(0, 0, 0, 0.1)",
                                  transition: "all 0.2s",
                                }}
                                onMouseEnter={(e) => {
                                  e.currentTarget.style.transform =
                                    "translateY(-2px)";
                                  e.currentTarget.style.boxShadow =
                                    "0 4px 8px rgba(0, 0, 0, 0.15)";
                                }}
                                onMouseLeave={(e) => {
                                  e.currentTarget.style.transform =
                                    "translateY(0)";
                                  e.currentTarget.style.boxShadow =
                                    "0 2px 4px rgba(0, 0, 0, 0.1)";
                                }}
                              >
                                <Edit
                                  style={{ width: "14px", height: "14px" }}
                                />
                                Editar
                              </button>
                            </>
                          ) : (
                            <>
                              <button
                                onClick={cancelEditingLead}
                                disabled={savingLead}
                                style={{
                                  background: "#e5e7eb",
                                  color: "#374151",
                                  border: "none",
                                  borderRadius: "8px",
                                  padding: "8px 16px",
                                  fontSize: "13px",
                                  fontWeight: "600",
                                  cursor: savingLead
                                    ? "not-allowed"
                                    : "pointer",
                                  opacity: savingLead ? 0.6 : 1,
                                  transition: "all 0.2s",
                                }}
                              >
                                Cancelar
                              </button>
                              <button
                                onClick={saveLeadChanges}
                                disabled={savingLead}
                                style={{
                                  background:
                                    "linear-gradient(135deg, #3B82F6 0%, #2563EB 100%)",
                                  color: "white",
                                  border: "none",
                                  borderRadius: "8px",
                                  padding: "8px 16px",
                                  fontSize: "13px",
                                  fontWeight: "600",
                                  cursor: savingLead
                                    ? "not-allowed"
                                    : "pointer",
                                  display: "flex",
                                  alignItems: "center",
                                  gap: "6px",
                                  boxShadow: "0 2px 4px rgba(0, 0, 0, 0.1)",
                                  opacity: savingLead ? 0.6 : 1,
                                  transition: "all 0.2s",
                                }}
                                onMouseEnter={(e) => {
                                  if (!savingLead) {
                                    e.currentTarget.style.transform =
                                      "translateY(-2px)";
                                    e.currentTarget.style.boxShadow =
                                      "0 4px 8px rgba(0, 0, 0, 0.15)";
                                  }
                                }}
                                onMouseLeave={(e) => {
                                  e.currentTarget.style.transform =
                                    "translateY(0)";
                                  e.currentTarget.style.boxShadow =
                                    "0 2px 4px rgba(0, 0, 0, 0.1)";
                                }}
                              >
                                {savingLead ? (
                                  <>
                                    <div
                                      className="spinner-border spinner-border-sm"
                                      role="status"
                                      style={{ width: "12px", height: "12px" }}
                                    >
                                      <span className="visually-hidden">
                                        Salvando...
                                      </span>
                                    </div>
                                    Salvando...
                                  </>
                                ) : (
                                  <>
                                    <Save
                                      style={{ width: "14px", height: "14px" }}
                                    />
                                    Salvar
                                  </>
                                )}
                              </button>
                            </>
                          )}
                        </div>

                        {/* Informações do Lead */}
                        <div
                          style={{
                            border: "2px solid #e5e7eb",
                            borderRadius: "10px",
                            padding: "16px",
                            background:
                              "linear-gradient(135deg, #f9fafb 0%, #f3f4f6 100%)",
                          }}
                        >
                          <h4
                            style={{
                              margin: "0 0 14px",
                              fontSize: "15px",
                              fontWeight: "700",
                              color: "#1f2937",
                              display: "flex",
                              alignItems: "center",
                              gap: "6px",
                            }}
                          >
                            <User
                              style={{
                                width: "18px",
                                height: "18px",
                                color: "#3B82F6",
                              }}
                            />
                            Dados do Lead
                          </h4>

                          <div
                            style={{
                              display: "flex",
                              flexDirection: "column",
                              gap: "12px",
                            }}
                          >
                            {/* Nome */}
                            <div>
                              <label
                                style={{
                                  display: "block",
                                  fontSize: "12px",
                                  fontWeight: "600",
                                  color: "#6b7280",
                                  marginBottom: "4px",
                                }}
                              >
                                Nome:
                              </label>
                              {isEditingLead ? (
                                <input
                                  type="text"
                                  value={editingLeadData?.name || ""}
                                  onChange={(e) =>
                                    setEditingLeadData((prev: any) => ({
                                      ...prev,
                                      name: e.target.value,
                                    }))
                                  }
                                  style={{
                                    width: "100%",
                                    padding: "8px 10px",
                                    fontSize: "13px",
                                    border: "2px solid #e5e7eb",
                                    borderRadius: "6px",
                                    outline: "none",
                                    transition: "border-color 0.2s",
                                  }}
                                  onFocus={(e) => {
                                    e.target.style.borderColor = "#3B82F6";
                                  }}
                                  onBlur={(e) => {
                                    e.target.style.borderColor = "#e5e7eb";
                                  }}
                                  placeholder="Nome completo do lead"
                                />
                              ) : (
                                <p
                                  style={{
                                    margin: 0,
                                    fontSize: "13px",
                                    color: "#1f2937",
                                  }}
                                >
                                  {leadData?.name || "Não informado"}
                                </p>
                              )}
                            </div>

                            {/* Email */}
                            <div>
                              <label
                                style={{
                                  display: "block",
                                  fontSize: "12px",
                                  fontWeight: "600",
                                  color: "#6b7280",
                                  marginBottom: "4px",
                                }}
                              >
                                <div
                                  style={{
                                    display: "flex",
                                    alignItems: "center",
                                    gap: "4px",
                                  }}
                                >
                                  <Mail
                                    style={{ width: "12px", height: "12px" }}
                                  />
                                  E-mail:
                                </div>
                              </label>
                              {isEditingLead ? (
                                <input
                                  type="email"
                                  value={editingLeadData?.email || ""}
                                  onChange={(e) =>
                                    setEditingLeadData((prev: any) => ({
                                      ...prev,
                                      email: e.target.value,
                                    }))
                                  }
                                  style={{
                                    width: "100%",
                                    padding: "8px 10px",
                                    fontSize: "13px",
                                    border: "2px solid #e5e7eb",
                                    borderRadius: "6px",
                                    outline: "none",
                                    transition: "border-color 0.2s",
                                  }}
                                  onFocus={(e) => {
                                    e.target.style.borderColor = "#3B82F6";
                                  }}
                                  onBlur={(e) => {
                                    e.target.style.borderColor = "#e5e7eb";
                                  }}
                                  placeholder="email@exemplo.com"
                                />
                              ) : (
                                <p
                                  style={{
                                    margin: 0,
                                    fontSize: "13px",
                                    color: "#1f2937",
                                  }}
                                >
                                  {leadData?.email || "Não informado"}
                                </p>
                              )}
                            </div>

                            {/* Telefone */}
                            <div>
                              <label
                                style={{
                                  display: "block",
                                  fontSize: "12px",
                                  fontWeight: "600",
                                  color: "#6b7280",
                                  marginBottom: "4px",
                                }}
                              >
                                <div
                                  style={{
                                    display: "flex",
                                    alignItems: "center",
                                    gap: "4px",
                                  }}
                                >
                                  <Phone
                                    style={{ width: "12px", height: "12px" }}
                                  />
                                  Telefone:
                                </div>
                              </label>
                              <p
                                style={{
                                  margin: 0,
                                  fontSize: "13px",
                                  color: "#1f2937",
                                }}
                              >
                                {formatBRPhone(leadData?.phone) ||
                                  "Não informado"}
                              </p>
                            </div>

                            {/* Ocupação */}
                            <div>
                              <label
                                style={{
                                  display: "block",
                                  fontSize: "12px",
                                  fontWeight: "600",
                                  color: "#6b7280",
                                  marginBottom: "4px",
                                }}
                              >
                                <div
                                  style={{
                                    display: "flex",
                                    alignItems: "center",
                                    gap: "4px",
                                  }}
                                >
                                  <Briefcase
                                    style={{ width: "12px", height: "12px" }}
                                  />
                                  Ocupação:
                                </div>
                              </label>
                              {isEditingLead ? (
                                <input
                                  type="text"
                                  value={editingLeadData?.ocupation || ""}
                                  onChange={(e) =>
                                    setEditingLeadData((prev: any) => ({
                                      ...prev,
                                      ocupation: e.target.value,
                                    }))
                                  }
                                  style={{
                                    width: "100%",
                                    padding: "8px 10px",
                                    fontSize: "13px",
                                    border: "2px solid #e5e7eb",
                                    borderRadius: "6px",
                                    outline: "none",
                                    transition: "border-color 0.2s",
                                  }}
                                  onFocus={(e) => {
                                    e.target.style.borderColor = "#3B82F6";
                                  }}
                                  onBlur={(e) => {
                                    e.target.style.borderColor = "#e5e7eb";
                                  }}
                                  placeholder="Profissão do lead"
                                />
                              ) : (
                                <p
                                  style={{
                                    margin: 0,
                                    fontSize: "13px",
                                    color: "#1f2937",
                                  }}
                                >
                                  {leadData?.ocupation || "Não informado"}
                                </p>
                              )}
                            </div>

                            {/* Valor Potencial */}
                            <div>
                              <label
                                style={{
                                  display: "block",
                                  fontSize: "12px",
                                  fontWeight: "600",
                                  color: "#6b7280",
                                  marginBottom: "4px",
                                }}
                              >
                                <div
                                  style={{
                                    display: "flex",
                                    alignItems: "center",
                                    gap: "4px",
                                  }}
                                >
                                  <DollarSign
                                    style={{ width: "12px", height: "12px" }}
                                  />
                                  Valor Potencial:
                                </div>
                              </label>
                              {isEditingLead ? (
                                <input
                                  type="text"
                                  value={editingLeadData?.potentialValue || ""}
                                  onChange={(e) => {
                                    const formatted = formatarMoedaBR(
                                      e.target.value
                                    );
                                    setEditingLeadData((prev: any) => ({
                                      ...prev,
                                      potentialValue: formatted,
                                    }));
                                  }}
                                  style={{
                                    width: "100%",
                                    padding: "8px 10px",
                                    fontSize: "13px",
                                    border: "2px solid #e5e7eb",
                                    borderRadius: "6px",
                                    outline: "none",
                                    transition: "border-color 0.2s",
                                  }}
                                  onFocus={(e) => {
                                    e.target.style.borderColor = "#3B82F6";
                                  }}
                                  onBlur={(e) => {
                                    e.target.style.borderColor = "#e5e7eb";
                                  }}
                                  placeholder="R$ 0,00"
                                />
                              ) : (
                                <p
                                  style={{
                                    margin: 0,
                                    fontSize: "13px",
                                    color: "#10b981",
                                    fontWeight: "600",
                                  }}
                                >
                                  {leadData?.potentialValue || "Não informado"}
                                </p>
                              )}
                            </div>

                            {/* Status/Pipeline - Apenas ao criar novo lead */}
                            {isEditingLead && !editingLeadData?.id && (
                              <div>
                                <label
                                  style={{
                                    display: "block",
                                    fontSize: "12px",
                                    fontWeight: "600",
                                    color: "#6b7280",
                                    marginBottom: "4px",
                                  }}
                                >
                                  <div
                                    style={{
                                      display: "flex",
                                      alignItems: "center",
                                      gap: "4px",
                                    }}
                                  >
                                    <Layers
                                      style={{ width: "12px", height: "12px" }}
                                    />
                                    Fase do Lead:
                                  </div>
                                </label>
                                <select
                                  value={
                                    editingLeadData?.status || "novos_leads"
                                  }
                                  onChange={(e) =>
                                    setEditingLeadData((prev: any) => ({
                                      ...prev,
                                      status: e.target.value,
                                    }))
                                  }
                                  style={{
                                    width: "100%",
                                    padding: "8px 10px",
                                    fontSize: "13px",
                                    border: "2px solid #e5e7eb",
                                    borderRadius: "6px",
                                    outline: "none",
                                    transition: "border-color 0.2s",
                                    background: "white",
                                  }}
                                  onFocus={(e) => {
                                    e.currentTarget.style.borderColor =
                                      "#3B82F6";
                                  }}
                                  onBlur={(e) => {
                                    e.currentTarget.style.borderColor =
                                      "#e5e7eb";
                                  }}
                                >
                                  {pipelineColumns.length > 0 ? (
                                    pipelineColumns.map((pipeline) => (
                                      <option
                                        key={pipeline.id}
                                        value={pipeline.id}
                                      >
                                        {pipeline.title}
                                      </option>
                                    ))
                                  ) : (
                                    <>
                                      <option value="novos_leads">
                                        Novos Leads
                                      </option>
                                      <option value="primeiro_contato">
                                        Primeiro Contato
                                      </option>
                                      <option value="agendamento">
                                        Agendamento
                                      </option>
                                      <option value="reuniao">Reunião</option>
                                      <option value="negociacao">
                                        Negociação
                                      </option>
                                    </>
                                  )}
                                </select>
                              </div>
                            )}

                            {/* Produto */}
                            <div>
                              <label
                                style={{
                                  display: "block",
                                  fontSize: "12px",
                                  fontWeight: "600",
                                  color: "#6b7280",
                                  marginBottom: "4px",
                                }}
                              >
                                Produto:
                              </label>
                              {isEditingLead ? (
                                <select
                                  value={editingLeadData?.product || ""}
                                  onChange={(e) =>
                                    setEditingLeadData((prev: any) => ({
                                      ...prev,
                                      product: e.target.value,
                                    }))
                                  }
                                  style={{
                                    width: "100%",
                                    padding: "8px 10px",
                                    fontSize: "13px",
                                    border: "2px solid #e5e7eb",
                                    borderRadius: "6px",
                                    outline: "none",
                                    transition: "border-color 0.2s",
                                    background: "white",
                                  }}
                                  onFocus={(e) => {
                                    e.currentTarget.style.borderColor =
                                      "#3B82F6";
                                  }}
                                  onBlur={(e) => {
                                    e.currentTarget.style.borderColor =
                                      "#e5e7eb";
                                  }}
                                >
                                  <option value="">Selecione o produto</option>
                                  <option value="home_equity">
                                    Home Equity
                                  </option>
                                  <option value="consorcio">Consórcio</option>
                                  <option value="outros">Outros</option>
                                </select>
                              ) : (
                                <p
                                  style={{
                                    margin: 0,
                                    fontSize: "13px",
                                    color: "#1f2937",
                                  }}
                                >
                                  {leadData?.product === "home_equity"
                                    ? "Home Equity"
                                    : leadData?.product === "consorcio"
                                    ? "Consórcio"
                                    : leadData?.product === "outros"
                                    ? "Outros"
                                    : leadData?.product || "Não especificado"}
                                </p>
                              )}
                            </div>

                            {/* Observações */}
                            <div>
                              <label
                                style={{
                                  display: "block",
                                  fontSize: "12px",
                                  fontWeight: "600",
                                  color: "#6b7280",
                                  marginBottom: "4px",
                                }}
                              >
                                Observações:
                              </label>
                              {isEditingLead ? (
                                <textarea
                                  value={editingLeadData?.observations || ""}
                                  onChange={(e) =>
                                    setEditingLeadData((prev: any) => ({
                                      ...prev,
                                      observations: e.target.value,
                                    }))
                                  }
                                  rows={2}
                                  style={{
                                    width: "100%",
                                    padding: "8px 10px",
                                    fontSize: "13px",
                                    border: "2px solid #e5e7eb",
                                    borderRadius: "6px",
                                    outline: "none",
                                    transition: "border-color 0.2s",
                                    resize: "vertical",
                                    fontFamily: "inherit",
                                  }}
                                  onFocus={(e) => {
                                    e.target.style.borderColor = "#3B82F6";
                                  }}
                                  onBlur={(e) => {
                                    e.target.style.borderColor = "#e5e7eb";
                                  }}
                                  placeholder="Observações sobre o lead..."
                                />
                              ) : (
                                <p
                                  style={{
                                    margin: 0,
                                    fontSize: "13px",
                                    color: "#1f2937",
                                    whiteSpace: "pre-wrap",
                                  }}
                                >
                                  {leadData?.observations || "Sem observações"}
                                </p>
                              )}
                            </div>
                          </div>
                        </div>

                        {/* Follow-ups */}
                        {leadData?.followups &&
                          leadData.followups.length > 0 && (
                            <div
                              style={{
                                border: "2px solid #fed7aa",
                                borderRadius: "10px",
                                padding: "16px",
                                background:
                                  "linear-gradient(135deg, #fef3c7 0%, #fde68a 100%)",
                              }}
                            >
                              <h4
                                style={{
                                  margin: "0 0 12px",
                                  fontSize: "15px",
                                  fontWeight: "700",
                                  color: "#92400e",
                                  display: "flex",
                                  alignItems: "center",
                                  gap: "6px",
                                }}
                              >
                                📞 Follow-ups ({leadData.followups.length})
                              </h4>
                              <div
                                style={{
                                  maxHeight: "200px",
                                  overflowY: "auto",
                                  display: "flex",
                                  flexDirection: "column",
                                  gap: "10px",
                                }}
                              >
                                {leadData.followups
                                  .sort(
                                    (a: any, b: any) =>
                                      new Date(b.date).getTime() -
                                      new Date(a.date).getTime()
                                  )
                                  .map((followup: any, index: number) => (
                                    <div
                                      key={followup.id || index}
                                      style={{
                                        background: "white",
                                        padding: "12px",
                                        borderRadius: "8px",
                                        border: "1px solid #fbbf24",
                                        fontSize: "12px",
                                      }}
                                    >
                                      <div
                                        style={{
                                          display: "flex",
                                          justifyContent: "space-between",
                                          marginBottom: "6px",
                                        }}
                                      >
                                        <span
                                          style={{
                                            fontSize: "10px",
                                            fontWeight: "600",
                                            color: "#92400e",
                                            background: "#fef3c7",
                                            padding: "3px 6px",
                                            borderRadius: "4px",
                                            textTransform: "uppercase",
                                          }}
                                        >
                                          {followup.tipeOfContact ||
                                            followup.type ||
                                            "Contato"}
                                        </span>
                                        <span
                                          style={{
                                            fontSize: "11px",
                                            color: "#6b7280",
                                          }}
                                        >
                                          {new Date(
                                            followup.date
                                          ).toLocaleString("pt-BR", {
                                            day: "2-digit",
                                            month: "2-digit",
                                            hour: "2-digit",
                                            minute: "2-digit",
                                          })}
                                        </span>
                                      </div>
                                      <p
                                        style={{
                                          margin: "0 0 6px",
                                          fontSize: "12px",
                                          color: "#1f2937",
                                        }}
                                      >
                                        {followup.observations ||
                                          followup.observation}
                                      </p>
                                      {followup.dateNextContact && (
                                        <div
                                          style={{
                                            fontSize: "11px",
                                            color: "#2563eb",
                                            background: "#dbeafe",
                                            padding: "4px 8px",
                                            borderRadius: "4px",
                                            marginTop: "6px",
                                          }}
                                        >
                                          <strong>Próximo:</strong>{" "}
                                          {new Date(
                                            followup.dateNextContact
                                          ).toLocaleString("pt-BR", {
                                            day: "2-digit",
                                            month: "2-digit",
                                            hour: "2-digit",
                                            minute: "2-digit",
                                          })}
                                        </div>
                                      )}
                                    </div>
                                  ))}
                              </div>
                            </div>
                          )}
                      </div>
                    ) : (
                      <div
                        style={{ textAlign: "center", padding: "60px 20px" }}
                      >
                        <p style={{ color: "#6b7280", fontSize: "14px" }}>
                          Nenhum dado disponível
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Modal de Gerenciamento de Tags */}
      <Dialog
        open={showTagModal}
        onOpenChange={(open) => {
          if (!open) {
            if (hasUnsavedChanges) {
              if (confirm("Você tem mudanças não salvas. Deseja descartar?")) {
                setShowTagModal(false);
                setSelectedChatForTags(null);
              }
            } else {
              setShowTagModal(false);
              setSelectedChatForTags(null);
            }
          } else {
            setShowTagModal(true);
          }
        }}
      >
        <DialogContent
          className={styles.whatsappModal}
          style={{
            maxWidth: "90vw",
            width: "100%",
            maxHeight: "90vh",
            borderRadius: 16,
            margin: "20px",
          }}
        >
          <DialogHeader>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 12,
                background: "#f6fdf9",
                borderRadius: 12,
                padding: "16px 20px 12px 20px",
                margin: "-24px -24px 0 -24px",
                borderBottom: "1px solid #e9edef",
              }}
            >
              <span
                style={{
                  background: "#25D366",
                  color: "white",
                  borderRadius: "50%",
                  width: 40,
                  height: 40,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: 22,
                  boxShadow: "0 2px 8px #25d36622",
                }}
              >
                <i className="fe fe-tag"></i>
              </span>
              <div>
                <DialogTitle
                  style={{
                    fontSize: 20,
                    fontWeight: 700,
                    color: "#111b21",
                    marginBottom: 2,
                  }}
                >
                  Gerenciar Tags{" "}
                  {selectedChatForTags?.contact?.name
                    ? `- ${selectedChatForTags.contact.name}`
                    : ""}
                  {hasUnsavedChanges && (
                    <span
                      className="badge bg-warning ms-2"
                      style={{ fontSize: "10px" }}
                    >
                      Mudanças não salvas
                    </span>
                  )}
                </DialogTitle>
                <div
                  style={{
                    fontSize: 13,
                    color: "#25D366",
                    fontWeight: 500,
                  }}
                >
                  Organize e crie tags para seus contatos do WhatsApp
                </div>
              </div>
            </div>
          </DialogHeader>
          {/* Mensagem de Sucesso */}
          {showTagSuccessMessage && (
            <div
              className="alert alert-success mx-3 mb-0"
              style={{
                borderRadius: 8,
                marginTop: 16,
                marginBottom: 0,
                background: "#e6f9f0",
                color: "#25D366",
                border: "none",
                fontWeight: 600,
                display: "flex",
                alignItems: "center",
                gap: 8,
              }}
            >
              <i className="fe fe-check-circle" style={{ fontSize: 18 }}></i>
              Tags salvas com sucesso!
              <span
                className="ms-2"
                style={{ fontWeight: 400, color: "#111b21" }}
              >
                O modal será fechado automaticamente...
              </span>
            </div>
          )}
          <div className="modal-body" style={{ padding: "24px" }}>
            {/* Tags Atuais */}
            <div className="mb-5">
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                  marginBottom: 12,
                }}
              >
                <h6
                  style={{
                    fontWeight: 700,
                    color: "#25D366",
                    fontSize: 16,
                    margin: 0,
                  }}
                >
                  Tags Atuais
                </h6>
                {localChatTags && localChatTags.length > 0 && (
                  <span
                    style={{
                      background: "#25D366",
                      color: "white",
                      borderRadius: "12px",
                      padding: "2px 8px",
                      fontSize: 11,
                      fontWeight: 600,
                    }}
                  >
                    {localChatTags.length}
                  </span>
                )}
              </div>
              {localChatTags && localChatTags.length > 0 ? (
                <div
                  className="d-flex flex-wrap gap-2"
                  style={{ minHeight: 40 }}
                >
                  {localChatTags.map((tag) => (
                    <div
                      key={tag.id}
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: 6,
                        background: tag.color + "15",
                        color: tag.color,
                        fontSize: "13px",
                        borderRadius: "20px",
                        padding: "8px 12px 8px 14px",
                        fontWeight: 600,
                        border: `2px solid ${tag.color}40`,
                        boxShadow: "0 2px 6px rgba(0,0,0,0.08)",
                        minWidth: "60px",
                        transition: "all 0.2s ease",
                        opacity: showTagSuccessMessage ? 0.6 : 1,
                        position: "relative",
                      }}
                    >
                      <i className="fe fe-tag" style={{ fontSize: 12 }}></i>
                      <span style={{ lineHeight: 1.2 }}>{tag.name}</span>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          if (!showTagSuccessMessage) {
                            removeTagLocally(tag.id);
                          }
                        }}
                        disabled={showTagSuccessMessage}
                        title="Remover tag"
                        style={{
                          background: tag.color,
                          color: "white",
                          border: "none",
                          borderRadius: "50%",
                          width: 18,
                          height: 18,
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          cursor: showTagSuccessMessage
                            ? "not-allowed"
                            : "pointer",
                          padding: 0,
                          marginLeft: 4,
                          fontSize: 10,
                          fontWeight: 700,
                          lineHeight: 1,
                          transition: "all 0.2s ease",
                          opacity: showTagSuccessMessage ? 0.5 : 1,
                          boxShadow: "0 1px 3px rgba(0,0,0,0.2)",
                        }}
                        onMouseEnter={(e) => {
                          if (!showTagSuccessMessage) {
                            e.currentTarget.style.transform = "scale(1.15)";
                            e.currentTarget.style.background = "#dc3545";
                          }
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.transform = "scale(1)";
                          e.currentTarget.style.background = tag.color;
                        }}
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <div
                  style={{
                    padding: "20px",
                    textAlign: "center",
                    background: "#f8f9fa",
                    borderRadius: 12,
                    border: "2px dashed #e9edef",
                  }}
                >
                  <i
                    className="fe fe-tag"
                    style={{
                      fontSize: 24,
                      color: "#adb5bd",
                      marginBottom: 8,
                      display: "block",
                    }}
                  ></i>
                  <p
                    className="text-muted"
                    style={{ fontSize: 13, margin: 0, fontWeight: 500 }}
                  >
                    Nenhuma tag atribuída
                  </p>
                </div>
              )}
            </div>
            <div
              style={{
                border: "none",
                borderTop: "2px solid #e9edef",
                margin: "24px 0",
              }}
            />
            {/* Atribuir Tags Existentes */}
            <div className="mb-5">
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                  marginBottom: 12,
                }}
              >
                <h6
                  style={{
                    fontWeight: 700,
                    color: "#25D366",
                    fontSize: 16,
                    margin: 0,
                  }}
                >
                  Atribuir Tags Existentes
                </h6>
                {availableTags.filter(
                  (tag) => !localChatTags.some((ct) => ct.id === tag.id)
                ).length > 0 && (
                  <span
                    style={{
                      background: "#f0f0f0",
                      color: "#666",
                      borderRadius: "12px",
                      padding: "2px 8px",
                      fontSize: 11,
                      fontWeight: 600,
                    }}
                  >
                    {
                      availableTags.filter(
                        (tag) => !localChatTags.some((ct) => ct.id === tag.id)
                      ).length
                    }{" "}
                    disponíveis
                  </span>
                )}
              </div>
              {availableTags.length > 0 ? (
                <div
                  className="d-flex flex-wrap gap-2"
                  style={{ minHeight: 40 }}
                >
                  {availableTags
                    .filter(
                      (tag) => !localChatTags.some((ct) => ct.id === tag.id)
                    )
                    .map((tag) => (
                      <span
                        key={tag.id}
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 6,
                          border: `2px solid ${tag.color}60`,
                          color: tag.color,
                          background: "white",
                          borderRadius: 20,
                          padding: "8px 14px",
                          fontWeight: 600,
                          fontSize: 13,
                          boxShadow: "0 2px 6px rgba(0,0,0,0.08)",
                          cursor: showTagSuccessMessage
                            ? "not-allowed"
                            : "pointer",
                          opacity: showTagSuccessMessage ? 0.6 : 1,
                          transition: "all 0.2s ease",
                        }}
                        title="Clique para adicionar esta tag"
                        onClick={() =>
                          !showTagSuccessMessage && assignTagLocally(tag.id)
                        }
                        onKeyDown={(e) => {
                          if (e.key === "Enter" && !showTagSuccessMessage)
                            assignTagLocally(tag.id);
                        }}
                        onMouseEnter={(e) => {
                          if (!showTagSuccessMessage) {
                            e.currentTarget.style.background = tag.color + "15";
                            e.currentTarget.style.borderColor = tag.color;
                            e.currentTarget.style.transform =
                              "translateY(-2px)";
                            e.currentTarget.style.boxShadow =
                              "0 4px 12px rgba(0,0,0,0.12)";
                          }
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.background = "white";
                          e.currentTarget.style.borderColor = tag.color + "60";
                          e.currentTarget.style.transform = "translateY(0)";
                          e.currentTarget.style.boxShadow =
                            "0 2px 6px rgba(0,0,0,0.08)";
                        }}
                        tabIndex={0}
                      >
                        <i className="fe fe-tag" style={{ fontSize: 12 }}></i>
                        <span>{tag.name}</span>
                        <span
                          style={{
                            fontWeight: 500,
                            fontSize: 11,
                            color: "#888",
                            marginLeft: 4,
                            background: "#f0f0f0",
                            padding: "2px 6px",
                            borderRadius: 10,
                          }}
                        >
                          {tag._count?.contacts || 0}
                        </span>
                      </span>
                    ))}
                </div>
              ) : (
                <div
                  style={{
                    padding: "20px",
                    textAlign: "center",
                    background: "#f8f9fa",
                    borderRadius: 12,
                    border: "2px dashed #e9edef",
                  }}
                >
                  <i
                    className="fe fe-inbox"
                    style={{
                      fontSize: 24,
                      color: "#adb5bd",
                      marginBottom: 8,
                      display: "block",
                    }}
                  ></i>
                  <p
                    className="text-muted"
                    style={{ fontSize: 13, margin: 0, fontWeight: 500 }}
                  >
                    Nenhuma tag disponível
                  </p>
                </div>
              )}
            </div>
            <div
              style={{
                border: "none",
                borderTop: "2px solid #e9edef",
                margin: "24px 0",
              }}
            />
            {/* Criar Nova Tag */}
            <div className="mb-4">
              <h6
                style={{
                  fontWeight: 700,
                  color: "#25D366",
                  fontSize: 16,
                  marginBottom: 16,
                }}
              >
                Criar Nova Tag
              </h6>
              <div
                style={{
                  display: "flex",
                  gap: 12,
                  alignItems: "flex-end",
                  flexWrap: "wrap",
                }}
              >
                <div style={{ flex: "1 1 200px", minWidth: 200 }}>
                  <label
                    style={{
                      fontSize: 12,
                      fontWeight: 600,
                      color: "#666",
                      marginBottom: 6,
                      display: "block",
                    }}
                  >
                    Nome da tag
                  </label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="Digite o nome da tag"
                    value={newTagName}
                    onChange={(e) => setNewTagName(e.target.value)}
                    onKeyPress={(e) => {
                      if (e.key === "Enter") {
                        createTag();
                      }
                    }}
                    disabled={showTagSuccessMessage}
                    style={{
                      borderRadius: 12,
                      border: "2px solid #25D36640",
                      boxShadow: "0 2px 6px rgba(37, 211, 102, 0.1)",
                      fontWeight: 500,
                      fontSize: 14,
                      padding: "10px 14px",
                      transition: "all 0.2s ease",
                    }}
                    onFocus={(e) => {
                      e.currentTarget.style.borderColor = "#25D366";
                      e.currentTarget.style.boxShadow =
                        "0 4px 12px rgba(37, 211, 102, 0.2)";
                    }}
                    onBlur={(e) => {
                      e.currentTarget.style.borderColor = "#25D36640";
                      e.currentTarget.style.boxShadow =
                        "0 2px 6px rgba(37, 211, 102, 0.1)";
                    }}
                    autoFocus
                  />
                </div>
                <div
                  style={{ display: "flex", gap: 8, alignItems: "flex-end" }}
                >
                  <div>
                    <label
                      style={{
                        fontSize: 12,
                        fontWeight: 600,
                        color: "#666",
                        marginBottom: 6,
                        display: "block",
                      }}
                    >
                      Cor
                    </label>
                    <input
                      type="color"
                      value={newTagColor}
                      onChange={(e) => setNewTagColor(e.target.value)}
                      disabled={showTagSuccessMessage}
                      style={{
                        borderRadius: 12,
                        width: 56,
                        height: 42,
                        border: "2px solid #e9edef",
                        cursor: "pointer",
                        boxShadow: "0 2px 6px rgba(0,0,0,0.08)",
                        transition: "all 0.2s ease",
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.borderColor = "#25D366";
                        e.currentTarget.style.boxShadow =
                          "0 4px 12px rgba(0,0,0,0.12)";
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.borderColor = "#e9edef";
                        e.currentTarget.style.boxShadow =
                          "0 2px 6px rgba(0,0,0,0.08)";
                      }}
                    />
                  </div>
                  <button
                    className="btn btn-success"
                    onClick={createTag}
                    disabled={
                      !newTagName.trim() || tagsLoading || showTagSuccessMessage
                    }
                    style={{
                      borderRadius: 12,
                      fontWeight: 600,
                      fontSize: 14,
                      boxShadow: "0 2px 8px rgba(37, 211, 102, 0.3)",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: 8,
                      padding: "10px 20px",
                      height: 42,
                      border: "none",
                      transition: "all 0.2s ease",
                      opacity:
                        !newTagName.trim() ||
                        tagsLoading ||
                        showTagSuccessMessage
                          ? 0.6
                          : 1,
                    }}
                    onMouseEnter={(e) => {
                      if (
                        !(
                          !newTagName.trim() ||
                          tagsLoading ||
                          showTagSuccessMessage
                        )
                      ) {
                        e.currentTarget.style.transform = "translateY(-2px)";
                        e.currentTarget.style.boxShadow =
                          "0 4px 12px rgba(37, 211, 102, 0.4)";
                      }
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.transform = "translateY(0)";
                      e.currentTarget.style.boxShadow =
                        "0 2px 8px rgba(37, 211, 102, 0.3)";
                    }}
                  >
                    {tagsLoading ? (
                      <div
                        className="spinner-border spinner-border-sm"
                        role="status"
                        style={{ width: 16, height: 16 }}
                      >
                        <span className="visually-hidden">Criando...</span>
                      </div>
                    ) : (
                      <>
                        <i className="fe fe-plus"></i> Criar
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>
          <DialogFooter
            className="d-flex justify-content-between"
            style={{
              borderTop: "1px solid #e9edef",
              marginTop: 24,
              paddingTop: 16,
              background: "#f6fdf9",
              borderRadius: "0 0 12px 12px",
              boxShadow: "0 -2px 8px #25d36611",
            }}
          >
            <div>
              {hasUnsavedChanges && (
                <button
                  type="button"
                  className="btn btn-outline-warning btn-sm"
                  onClick={cancelTagChanges}
                  disabled={showTagSuccessMessage}
                  style={{ borderRadius: 8, fontWeight: 600 }}
                >
                  <i className="fe fe-x me-1"></i>
                  Cancelar Mudanças
                </button>
              )}
            </div>
            <div className="d-flex gap-2">
              {hasUnsavedChanges && (
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={saveTagChanges}
                  disabled={savingTags || showTagSuccessMessage}
                  style={{ borderRadius: 8, fontWeight: 600 }}
                >
                  {savingTags ? (
                    <>
                      <div
                        className="spinner-border spinner-border-sm me-2"
                        role="status"
                      >
                        <span className="visually-hidden">Salvando...</span>
                      </div>
                    </>
                  ) : (
                    <>
                      <i className="fe fe-save me-1"></i>
                      Salvar Tags
                    </>
                  )}
                </button>
              )}
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        open={showQuickRepliesModal}
        onOpenChange={setShowQuickRepliesModal}
      >
        <DialogContent
          className={styles.whatsappModal}
          style={{
            maxWidth: isMobile ? "90vw" : "480px",
            width: "100%",
            maxHeight: "80vh",
            borderRadius: 16,
            overflow: "hidden",
            padding: 0,
            margin: "20px auto",
            display: "flex",
            flexDirection: "column",
          }}
        >
          {/* Header */}
          <DialogHeader
            style={{
              background:
                "linear-gradient(135deg, var(--primary-blue) 0%, var(--blue-600) 100%)",
              color: "white",
              padding: "24px 28px",
            }}
          >
            <DialogTitle style={{ fontSize: 20, fontWeight: 700, margin: 0 }}>
              ⚡ Respostas Rápidas
            </DialogTitle>
            <p style={{ fontSize: 13, opacity: 0.9, margin: "8px 0 0 0" }}>
              Crie atalhos de texto, imagem ou áudio para agilizar seu
              atendimento
            </p>
          </DialogHeader>

          {/* Body */}
          <div
            style={{
              padding: 20,
              display: "flex",
              flexDirection: "column",
              gap: 16,
              flex: 1,
              overflow: "hidden",
              minHeight: 0,
            }}
          >
            {/* Seção de Criação - Fixa no topo */}
            <div style={{ flexShrink: 0 }}>
              {/* Inputs */}
              <div
                style={{ display: "flex", flexDirection: "column", gap: 12 }}
              >
                <input
                  type="text"
                  className="form-control"
                  placeholder="Ex: Saudação inicial"
                  value={newReplyTitle}
                  onChange={(e) => setNewReplyTitle(e.target.value)}
                  style={{
                    borderRadius: 10,
                    border: "1.5px solid #e9edef",
                    fontSize: 14,
                    padding: "10px 14px",
                  }}
                />

                <textarea
                  className="form-control"
                  rows={3}
                  placeholder="Digite aqui a mensagem rápida..."
                  value={newReplyContent}
                  onChange={(e) => setNewReplyContent(e.target.value)}
                  style={{
                    borderRadius: 10,
                    border: "1.5px solid #e9edef",
                    fontSize: 14,
                    padding: "10px 14px",
                    background: "#f9f9f9",
                  }}
                />
              </div>

              <div className="grid grid-cols-2 gap-4" style={{ marginTop: 16 }}>
                {/* Imagem */}
                <label className="flex flex-col items-center justify-center border-2 border-dashed border-gray-300 rounded-lg p-4 cursor-pointer hover:border-green-500 transition">
                  <span className="text-sm font-medium text-gray-600 mb-2">
                    📷 Imagem
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => handleQuickReplyFile(e, "image")}
                  />
                </label>

                {/* Vídeo */}
                <label className="flex flex-col items-center justify-center border-2 border-dashed border-gray-300 rounded-lg p-4 cursor-pointer hover:border-green-500 transition">
                  <span className="text-sm font-medium text-gray-600 mb-2">
                    🎥 Vídeo
                  </span>
                  <input
                    type="file"
                    accept="video/*"
                    className="hidden"
                    onChange={(e) => handleQuickReplyFile(e, "video")}
                  />
                </label>

                {/* Áudio */}
                <div className="flex flex-col items-center justify-center border-2 border-dashed border-gray-300 rounded-lg p-4">
                  <span className="text-sm font-medium text-gray-600 mb-2">
                    🎵 Áudio
                  </span>
                  <input
                    type="file"
                    accept="audio/*"
                    className="hidden"
                    id="audio-upload"
                    onChange={(e) => handleQuickReplyFile(e, "audio")}
                  />
                  <label
                    htmlFor="audio-upload"
                    className="px-3 py-1 bg-gray-100 text-sm text-gray-700 rounded cursor-pointer hover:bg-green-100 transition"
                  >
                    Selecionar
                  </label>

                  {/* Gravação */}
                  <div className="mt-2">
                    {!isRecording ? (
                      <button
                        onClick={startRecordingQuickReply}
                        className="px-3 py-1 bg-green-500 text-white rounded hover:bg-green-600 transition"
                      >
                        🎙️ Gravar
                      </button>
                    ) : (
                      <button
                        onClick={stopRecordingQuickReply}
                        className="px-3 py-1 bg-red-500 text-white rounded hover:bg-red-600 transition"
                      >
                        ⏹ Parar
                      </button>
                    )}
                  </div>
                </div>

                {/* Documento */}
                <label className="flex flex-col items-center justify-center border-2 border-dashed border-gray-300 rounded-lg p-4 cursor-pointer hover:border-green-500 transition">
                  <span className="text-sm font-medium text-gray-600 mb-2">
                    📄 Documento
                  </span>
                  <input
                    type="file"
                    accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx"
                    className="hidden"
                    onChange={(e) => handleQuickReplyFile(e, "document")}
                  />
                </label>
              </div>

              {/* Botão principal */}
              <button
                className="btn btn-success w-100"
                style={{
                  borderRadius: 12,
                  fontWeight: 600,
                  fontSize: 15,
                  padding: "10px 16px",
                  marginTop: 16,
                }}
                onClick={createQuickReply}
              >
                + Criar Resposta Rápida
              </button>
            </div>
            <hr style={{ margin: "16px 0" }} />
            {showQuickRepliesDropdown && (
              <div
                style={{
                  flex: 1,
                  overflow: "hidden",
                  display: "flex",
                  flexDirection: "column",
                }}
              >
                {/* Sistema de Filtros */}
                <div
                  style={{
                    background:
                      "linear-gradient(135deg, var(--blue-50) 0%, var(--blue-100) 100%)",
                    border: "2px solid var(--blue-200)",
                    borderRadius: "16px",
                    padding: "12px",
                    marginBottom: "16px",
                    boxShadow: "var(--shadow-sm)",
                    flexShrink: 0,
                  }}
                >
                  {/* Tabs de Filtro */}
                  <div
                    style={{
                      display: "flex",
                      gap: "3px",
                      marginBottom: "12px",
                    }}
                  >
                    {[
                      {
                        key: "all",
                        label: "Todos",
                        icon: "📋",
                        color: "var(--primary-blue)",
                      },
                      {
                        key: "text",
                        label: "Texto",
                        icon: "💬",
                        color: "var(--success)",
                      },
                      {
                        key: "image",
                        label: "Imagem",
                        icon: "📷",
                        color: "var(--warning)",
                      },
                      {
                        key: "video",
                        label: "Vídeo",
                        icon: "🎥",
                        color: "var(--error)",
                      },
                      {
                        key: "audio",
                        label: "Áudio",
                        icon: "🎵",
                        color: "var(--info)",
                      },
                      {
                        key: "document",
                        label: "Doc",
                        icon: "📄",
                        color: "var(--gray-600)",
                      },
                    ].map((tab) => (
                      <button
                        key={tab.key}
                        onClick={() => setQuickReplyFilter(tab.key as any)}
                        style={{
                          flex: 1,
                          padding: "8px 6px",
                          borderRadius: "8px",
                          border: "none",
                          background:
                            quickReplyFilter === tab.key
                              ? "linear-gradient(135deg, var(--primary-blue) 0%, var(--blue-600) 100%)"
                              : "transparent",
                          color:
                            quickReplyFilter === tab.key
                              ? "white"
                              : "var(--blue-600)",
                          fontSize: "11px",
                          fontWeight: "600",
                          transition: "all 0.3s ease",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          gap: "3px",
                          cursor: "pointer",
                          boxShadow:
                            quickReplyFilter === tab.key
                              ? "var(--shadow-sm)"
                              : "none",
                          transform:
                            quickReplyFilter === tab.key
                              ? "translateY(-1px)"
                              : "translateY(0)",
                        }}
                        onMouseEnter={(e) => {
                          if (quickReplyFilter !== tab.key) {
                            e.currentTarget.style.background =
                              "rgba(37, 99, 235, 0.1)";
                            e.currentTarget.style.color = "var(--primary-blue)";
                            e.currentTarget.style.transform =
                              "translateY(-1px)";
                            e.currentTarget.style.boxShadow =
                              "var(--shadow-sm)";
                          }
                        }}
                        onMouseLeave={(e) => {
                          if (quickReplyFilter !== tab.key) {
                            e.currentTarget.style.background = "transparent";
                            e.currentTarget.style.color = "var(--blue-600)";
                            e.currentTarget.style.transform = "translateY(0)";
                            e.currentTarget.style.boxShadow = "none";
                          }
                        }}
                      >
                        <span style={{ fontSize: "12px" }}>{tab.icon}</span>
                        <span>{tab.label}</span>
                      </button>
                    ))}
                  </div>

                  {/* Contador de itens filtrados */}
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      padding: "8px 12px",
                      background: "rgba(37, 99, 235, 0.1)",
                      borderRadius: "8px",
                      border: "1px solid var(--blue-200)",
                    }}
                  >
                    <span
                      style={{
                        fontSize: "12px",
                        fontWeight: "600",
                        color: "var(--primary-blue)",
                        display: "flex",
                        alignItems: "center",
                        gap: "6px",
                      }}
                    >
                      {quickReplyFilter === "all"
                        ? `📋 Todas as respostas (${quickReplies.length})`
                        : `${
                            quickReplyFilter === "text"
                              ? "💬"
                              : quickReplyFilter === "image"
                              ? "📷"
                              : quickReplyFilter === "video"
                              ? "🎥"
                              : quickReplyFilter === "audio"
                              ? "🎵"
                              : quickReplyFilter === "document"
                              ? "📄"
                              : "📋"
                          } ${
                            quickReplyFilter === "text"
                              ? "Textos"
                              : quickReplyFilter === "image"
                              ? "Imagens"
                              : quickReplyFilter === "video"
                              ? "Vídeos"
                              : quickReplyFilter === "audio"
                              ? "Áudios"
                              : quickReplyFilter === "document"
                              ? "Documentos"
                              : "Todas"
                          } (${
                            quickReplies.filter((qr) => {
                              const type = getQuickReplyType(qr);
                              return type === quickReplyFilter;
                            }).length
                          })`}
                    </span>

                    {quickReplyFilter !== "all" && (
                      <button
                        onClick={() => setQuickReplyFilter("all")}
                        style={{
                          background:
                            "linear-gradient(135deg, var(--primary-blue) 0%, var(--blue-600) 100%)",
                          color: "white",
                          border: "none",
                          borderRadius: "6px",
                          padding: "4px 8px",
                          fontSize: "10px",
                          fontWeight: "600",
                          cursor: "pointer",
                          transition: "all 0.3s ease",
                          boxShadow: "var(--shadow-sm)",
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.transform = "translateY(-1px)";
                          e.currentTarget.style.boxShadow = "var(--shadow-md)";
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.transform = "translateY(0)";
                          e.currentTarget.style.boxShadow = "var(--shadow-sm)";
                        }}
                      >
                        🔄 Ver Todas
                      </button>
                    )}
                  </div>
                </div>

                {/* Lista */}
                {quickReplies.length > 0 ? (
                  <div
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      gap: 10,
                      flex: 1,
                      overflowY: "auto",
                      minHeight: 0,
                    }}
                  >
                    {(() => {
                      const filteredReplies = quickReplies.filter((qr) => {
                        if (quickReplyFilter === "all") return true;
                        const type = getQuickReplyType(qr);
                        return type === quickReplyFilter;
                      });

                      if (filteredReplies.length === 0) {
                        return (
                          <div
                            style={{
                              display: "flex",
                              flexDirection: "column",
                              alignItems: "center",
                              justifyContent: "center",
                              padding: "40px 20px",
                              textAlign: "center",
                              color: "var(--blue-600)",
                              background:
                                "linear-gradient(135deg, var(--blue-50) 0%, var(--blue-100) 100%)",
                              borderRadius: "12px",
                              border: "2px solid var(--blue-200)",
                            }}
                          >
                            <div
                              style={{
                                fontSize: "48px",
                                marginBottom: "16px",
                                opacity: 0.6,
                              }}
                            >
                              {quickReplyFilter === "text"
                                ? "💬"
                                : quickReplyFilter === "image"
                                ? "📷"
                                : quickReplyFilter === "video"
                                ? "🎥"
                                : quickReplyFilter === "audio"
                                ? "🎵"
                                : quickReplyFilter === "document"
                                ? "📄"
                                : "📋"}
                            </div>
                            <h4
                              style={{
                                fontSize: "16px",
                                fontWeight: "600",
                                marginBottom: "8px",
                                color: "var(--primary-blue)",
                              }}
                            >
                              Nenhuma resposta encontrada
                            </h4>
                            <p
                              style={{
                                fontSize: "13px",
                                opacity: 0.8,
                                margin: 0,
                              }}
                            >
                              {quickReplyFilter === "all"
                                ? "Crie sua primeira resposta rápida acima"
                                : `Nenhuma resposta do tipo ${quickReplyFilter} encontrada`}
                            </p>
                          </div>
                        );
                      }

                      return filteredReplies.map((qr) => (
                        <div
                          key={qr.id}
                          style={{
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "space-between",
                            background: "#fff",
                            border: "1px solid #e9edef",
                            borderRadius: 10,
                            padding: "10px 14px",
                          }}
                        >
                          <div
                            style={{
                              display: "flex",
                              alignItems: "center",
                              gap: 10,
                            }}
                          >
                            {/* Preview do tipo de mídia */}
                            <div style={{ width: 40, height: 40 }}>
                              {qr.imageUrl && (
                                <img
                                  src={qr.imageUrl}
                                  alt="Imagem"
                                  style={{
                                    width: "40px",
                                    height: "40px",
                                    borderRadius: 6,
                                    objectFit: "cover",
                                  }}
                                />
                              )}
                              {qr.videoUrl && (
                                <video
                                  src={qr.videoUrl}
                                  style={{
                                    width: "40px",
                                    height: "40px",
                                    borderRadius: 6,
                                    objectFit: "cover",
                                  }}
                                />
                              )}
                              {qr.audioUrl && (
                                <span style={{ fontSize: 22 }}>🎵</span>
                              )}
                              {qr.documentUrl && (
                                <span style={{ fontSize: 22 }}>📄</span>
                              )}
                              {!qr.imageUrl &&
                                !qr.videoUrl &&
                                !qr.audioUrl &&
                                !qr.documentUrl && (
                                  <span style={{ fontSize: 22 }}>💬</span>
                                )}
                            </div>

                            {/* Título + conteúdo */}
                            <div>
                              <div style={{ fontWeight: 600, fontSize: 14 }}>
                                {qr.title}
                              </div>
                              <div style={{ fontSize: 13, color: "#666" }}>
                                {qr.content
                                  ? qr.content.length > 60
                                    ? qr.content.slice(0, 60) + "..."
                                    : qr.content
                                  : qr.imageUrl
                                  ? "📷 Imagem"
                                  : qr.videoUrl
                                  ? "🎥 Vídeo"
                                  : qr.audioUrl
                                  ? "🎵 Áudio"
                                  : qr.documentUrl
                                  ? "📄 Documento"
                                  : "Mensagem rápida"}
                              </div>
                            </div>
                          </div>

                          {/* Botão de excluir */}
                          <button
                            className="btn btn-sm btn-outline-danger"
                            style={{
                              borderRadius: "50%",
                              width: 26,
                              height: 26,
                            }}
                            onClick={async () => {
                              if (
                                !confirm(
                                  "Tem certeza que deseja excluir esta resposta rápida?"
                                )
                              )
                                return;

                              await fetch(`/api/quick-replies/${qr.id}`, {
                                method: "DELETE",
                              });
                              fetchQuickReplies();
                            }}
                          >
                            ✕
                          </button>
                        </div>
                      ));
                    })()}
                  </div>
                ) : (
                  <p
                    className="text-muted text-center"
                    style={{ fontSize: 13 }}
                  >
                    Nenhuma resposta rápida criada
                  </p>
                )}
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
};

WhatsAppChats.layout = "Contentlayout";

export default WhatsAppChats;
