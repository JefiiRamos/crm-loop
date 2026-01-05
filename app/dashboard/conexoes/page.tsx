"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { toast } from "sonner";
import { useRef } from "react";
import {
  parseDate,
  formatDateForDisplay,
  createScheduleDateTime,
  createLocalScheduleDateTime,
  toISOString,
} from "@/lib/dateUtils";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import {
  CheckCircle,
  Mail,
  MessageCircle,
  Plus,
  QrCode,
  RefreshCw,
  Send,
  Settings,
  Smartphone,
  Users,
  X,
  Trash2,
  CheckCircle2,
  Clock,
  Pencil,
  Save,
  Unplug,
} from "lucide-react";
import { useEffect, useState } from "react";

interface QrCodeData {
  base64Image: string;
  urlCode?: string;
  asciiQR?: string;
  attempts?: number;
  expiresAt?: number;
}

interface WhatsAppSession {
  id: string;
  sessionName: string;
  isActive: boolean;
  connectionStatus: string;
  qrCode?: string;
  lastConnected?: string;
  createdAt: string;
  updatedAt: string;
}

interface TemplateMessage {
  id: string;
  text: string;
  audioUrl?: string;
  imageUrl?: string;
  videoUrl?: string;
  documentUrl?: string;
  createdAt: string;
  updatedAt: string;
  templateId: string;
}

interface Template {
  id: string;
  name: string;
  createdAt: string;
  updatedAt: string;
  messages: TemplateMessage[];
  campaings: any[];
}

interface Campaign {
  id: string;
  name: string;
  delay: number;
  createdAt: string;
  updatedAt: string;
  templates: {
    template: Template;
  }[];
}

const connections: any = [];

const campaigns = [
  {
    id: 1,
    name: "Promoção Consórcio Auto",
    type: "whatsapp",
    status: "active",
    sent: 1250,
    delivered: 1180,
    opened: 890,
    clicked: 234,
  },
  {
    id: 2,
    name: "Newsletter Mensal",
    type: "email",
    status: "completed",
    sent: 2500,
    delivered: 2450,
    opened: 1200,
    clicked: 180,
  },
  {
    id: 3,
    name: "Lembrete Reunião",
    type: "sms",
    status: "scheduled",
    sent: 0,
    delivered: 0,
    opened: 0,
    clicked: 0,
  },
];

export default function ConexoesPage() {
  const [selectedSegment, setSelectedSegment] = useState("");
  const [campaignName, setCampaignName] = useState("");
  const [messageContent, setMessageContent] = useState("");
  const [campaignType, setCampaignType] = useState("whatsapp");
  const [isQrModalOpen, setIsQrModalOpen] = useState(false);
  const [qrCodeData, setQrCodeData] = useState<QrCodeData | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [connectionStatus, setConnectionStatus] = useState("");
  const [sessionId, setSessionId] = useState(""); // ID do usuário logado, por enquanto use 1
  const [scheduledAt, setScheduledAt] = useState("");
  const [whatsappSessions, setWhatsappSessions] = useState<WhatsAppSession[]>(
    []
  );
  const [mediaRecorder, setMediaRecorder] = useState<MediaRecorder | null>(
    null
  );
  const [isRecording, setIsRecording] = useState(false);
  const [audioChunks, setAudioChunks] = useState<BlobPart[]>([]);
  const [isSegmentContactsModalOpen, setIsSegmentContactsModalOpen] =
    useState(false);
  const [selectedSegmentContacts, setSelectedSegmentContacts] = useState<any[]>(
    []
  );
  const [selectedSegmentName, setSelectedSegmentName] = useState("");
  const [isDeleteSessionModalOpen, setIsDeleteSessionModalOpen] =
    useState(false);
  const [sessionToDelete, setSessionToDelete] =
    useState<WhatsAppSession | null>(null);
  const [isDisconnectSessionModalOpen, setIsDisconnectSessionModalOpen] =
    useState(false);
  const [sessionToDisconnect, setSessionToDisconnect] =
    useState<WhatsAppSession | null>(null);
  const loadSegmentContacts = async (
    segmentId: string,
    segmentName: string
  ) => {
    try {
      const res = await fetch(`/api/segments/${segmentId}/contacts`);
      const data = await res.json();
      if (data.status) {
        setSelectedSegmentContacts(data.contacts);
        setSelectedSegmentName(segmentName);
        setIsSegmentContactsModalOpen(true);
      } else {
        alert("Erro ao carregar contatos: " + data.error);
      }
    } catch (error) {
      console.error("Erro ao carregar contatos:", error);
    }
  };
  const [customDelay, setCustomDelay] = useState(5);
  const [customContactDelay, setCustomContactDelay] = useState(30);
  const [isDisparoLoading, setIsDisparoLoading] = useState(false);
  const [currentSession, setCurrentSession] = useState<WhatsAppSession | null>(
    null
  );

  const [segments, setSegments] = useState<any[]>([]);
  const [newSegmentName, setNewSegmentName] = useState("");
  const [newSegmentDescription, setNewSegmentDescription] = useState("");
  const loadSegments = async () => {
    const res = await fetch("/api/segments");
    const data = await res.json();
    if (data.status) setSegments(data.segments);
  };

  // Estados para tags
  const [tags, setTags] = useState<any[]>([]);
  const [selectedTag, setSelectedTag] = useState("");
  const [useTags, setUseTags] = useState(false);
  const loadTags = async () => {
    try {
      const res = await fetch("/api/whatsapp/tags");
      const data = await res.json();
      if (Array.isArray(data)) {
        setTags(data);
      }
    } catch (error) {
      console.error("Erro ao carregar tags:", error);
    }
  };
  const createSegment = async () => {
    if (!newSegmentName.trim()) return alert("Informe um nome");
    const res = await fetch("/api/segments", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: newSegmentName,
        description: newSegmentDescription,
      }),
    });
    const data = await res.json();
    if (data.status) {
      setNewSegmentName("");
      setNewSegmentDescription("");
      await loadSegments();
    }
  };
  useEffect(() => {
    loadSegments();
    loadTags();
  }, []);

  const [isNewConnectionModalOpen, setIsNewConnectionModalOpen] =
    useState(false);
  const [newSessionName, setNewSessionName] = useState("");
  const [templates, setTemplates] = useState<Template[]>([]);
  const [selectedSessionName, setSelectedSessionName] = useState("");
  const [selectedSessionNames, setSelectedSessionNames] = useState<string[]>(
    []
  );
  const [useAllSessions, setUseAllSessions] = useState(false);
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [isNewTemplateModalOpen, setIsNewTemplateModalOpen] = useState(false);
  const [isNewCampaignModalOpen, setIsNewCampaignModalOpen] = useState(false);
  const [newTemplateName, setNewTemplateName] = useState("");
  const [newCampaignName, setNewCampaignName] = useState("");
  const [selectedCampaignId, setSelectedCampaignId] = useState("");
  console.log(selectedCampaignId);
  const [newCampaignDelay, setNewCampaignDelay] = useState(30000);
  const [selectedTemplates, setSelectedTemplates] = useState<string[]>([]);
  const [isCreatingTemplate, setIsCreatingTemplate] = useState(false);
  const [isCreatingCampaign, setIsCreatingCampaign] = useState(false);
  const [isTemplateMessagesModalOpen, setIsTemplateMessagesModalOpen] =
    useState(false);
  const [selectedTemplate, setSelectedTemplate] = useState<Template | null>(
    null
  );

  const [templateMessages, setTemplateMessages] = useState<TemplateMessage[]>(
    []
  );
  const [newMessageText, setNewMessageText] = useState("");
  const [isAddingMessage, setIsAddingMessage] = useState(false);
  const [showVariablesDropdown, setShowVariablesDropdown] = useState(false);
  const [editingMessageId, setEditingMessageId] = useState<string | null>(null);
  const [editingMessageText, setEditingMessageText] = useState("");
  const [isUpdatingMessage, setIsUpdatingMessage] = useState(false);
  const [deletingMessageId, setDeletingMessageId] = useState<string | null>(
    null
  );
  const [isLoadingMessages, setIsLoadingMessages] = useState(false);
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const [isUploadingVideo, setIsUploadingVideo] = useState(false);
  const [isUploadingAudio, setIsUploadingAudio] = useState(false);
  const [isUploadingDocument, setIsUploadingDocument] = useState(false);
  const [isUploadingRecordedAudio, setIsUploadingRecordedAudio] =
    useState(false);

  // Variáveis disponíveis para templates
  const availableVariables = [
    { key: "{{nome}}", label: "Nome", description: "Nome do contato" },
    {
      key: "{{telefone}}",
      label: "Telefone",
      description: "Número de telefone",
    },
    { key: "{{email}}", label: "Email", description: "Endereço de email" },
    { key: "{{empresa}}", label: "Empresa", description: "Nome da empresa" },
  ];

  // Função para inserir variável no texto
  const insertVariable = (variable: string) => {
    const textarea = document.getElementById(
      "new-message"
    ) as HTMLTextAreaElement;
    if (textarea) {
      const start = textarea.selectionStart;
      const end = textarea.selectionEnd;
      const text = newMessageText;
      const before = text.substring(0, start);
      const after = text.substring(end, text.length);
      const newText = before + variable + after;
      setNewMessageText(newText);
      setShowVariablesDropdown(false);

      // Focar no textarea e posicionar cursor após a variável
      setTimeout(() => {
        textarea.focus();
        textarea.setSelectionRange(
          start + variable.length,
          start + variable.length
        );
      }, 0);
    }
  };

  // Função para renderizar texto com variáveis destacadas
  const renderTextWithVariables = (text: string) => {
    if (!text) return text;

    // Regex para encontrar variáveis no formato {{variavel}}
    const variableRegex = /\{\{([^}]+)\}\}/g;
    const parts = text.split(variableRegex);

    return parts.map((part, index) => {
      if (index % 2 === 1) {
        // É uma variável
        return (
          <span
            key={index}
            className="inline-flex items-center px-2 py-1 mx-1 text-xs font-medium text-blue-700 bg-blue-100 rounded-md border border-blue-200"
          >
            {`{{${part}}}`}
          </span>
        );
      }
      return part;
    });
  };

  // const WHATSAPP_EXTERNAL_API =
  //     'https://wppconnect-production-c06e.up.railway.app/';
  const WHATSAPP_EXTERNAL_API = "https://loop.solidtech.digital";

  // Carregar sessões do WhatsApp
  const loadWhatsAppSessions = async () => {
    try {
      const response = await fetch("/api/whatsapp/sessions");
      const data = await response.json();

      if (data.status) {
        setWhatsappSessions(data.sessions);
      }
    } catch (error) {
      console.error("Erro ao carregar sessões:", error);
    }
  };

  // Criar ou buscar sessão no banco
  const createOrGetSession = async (sessionName: string) => {
    try {
      const response = await fetch("/api/whatsapp/sessions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ sessionName: sessionName.trim() }),
      });

      if (!response.ok) {
        const errorData = await response
          .json()
          .catch(() => ({ error: "Erro desconhecido" }));
        console.error(
          "❌ Erro na resposta da API:",
          response.status,
          errorData
        );
        toast.error("Erro ao criar sessão", {
          description:
            errorData.error ||
            `Erro ${response.status}: Não foi possível criar a sessão.`,
          duration: 4000,
        });
        return null;
      }

      const data = await response.json();
      console.log("📋 Resposta da API:", data);

      if (data.status && data.session) {
        setCurrentSession(data.session);
        return data.session;
      } else {
        console.error("❌ Resposta da API sem status ou sessão:", data);
        toast.error("Erro ao criar sessão", {
          description:
            data.error ||
            data.message ||
            "A API não retornou uma sessão válida.",
          duration: 4000,
        });
        return null;
      }
    } catch (error: any) {
      console.error("❌ Erro ao criar/buscar sessão:", error);
      toast.error("Erro ao criar sessão", {
        description:
          error.message ||
          "Erro de conexão ao criar a sessão. Verifique sua conexão.",
        duration: 4000,
      });
      return null;
    }
  };
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [segmentFiles, setSegmentFiles] = useState<{
    [key: string]: File | null;
  }>({});

  const handleImportExcel = async (segmentId: string, file?: File | null) => {
    if (!file) {
      alert("Selecione um arquivo Excel");
      return;
    }

    const formData = new FormData();
    formData.append("file", file);

    const res = await fetch(`/api/segments/${segmentId}/import`, {
      method: "POST",
      body: formData,
    });

    const data = await res.json();
    if (data.status) {
      alert(`Importados ${data.imported} contatos`);
      await loadSegments();
    } else {
      alert("Erro: " + data.error);
    }
  };

  // Atualizar status da sessão no banco
  const updateSessionStatus = async (
    sessionName: string,
    connectionStatus: string,
    qrCode?: string,
    numberInfo?: any
  ) => {
    try {
      const response = await fetch("/api/whatsapp/sessions", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          sessionName,
          connectionStatus,
          qrCode,
          numberInfo,
        }),
      });

      const data = await response.json();

      if (data.status) {
        setCurrentSession(data.session);
        // Atualizar a lista de sessões
        await loadWhatsAppSessions();
      }
    } catch (error) {
      console.error("Erro ao atualizar sessão:", error);
    }
  };
  const imageInputRef = useRef<HTMLInputElement | null>(null);
  const videoInputRef = useRef<HTMLInputElement | null>(null);
  const audioInputRef = useRef<HTMLInputElement | null>(null);
  const documentInputRef = useRef<HTMLInputElement | null>(null);
  const handleFileUpload = async (
    file: File,
    type: "image" | "video" | "audio" | "document",
    ref: React.RefObject<HTMLInputElement | null>
  ) => {
    if (!selectedTemplate) return;

    // Define o estado de loading apropriado
    const setLoadingState = (loading: boolean) => {
      switch (type) {
        case "image":
          setIsUploadingImage(loading);
          break;
        case "video":
          setIsUploadingVideo(loading);
          break;
        case "audio":
          setIsUploadingAudio(loading);
          break;
        case "document":
          setIsUploadingDocument(loading);
          break;
      }
    };

    setLoadingState(true);

    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("type", type);

      const res = await fetch(
        `/api/templates/${selectedTemplate.id}/messages`,
        {
          method: "POST",
          body: formData,
        }
      );

      const data = await res.json();

      if (data.status) {
        // Recarrega mensagens até aparecer na lista
        await loadTemplateMessages(selectedTemplate.id);
        // Recarregar lista de templates para atualizar contagem
        await loadTemplates();
        toast.success("Arquivo enviado com sucesso");
        if (ref.current) ref.current.value = "";
      } else {
        toast.error(data?.error || "Erro ao enviar arquivo");
      }
    } catch (error) {
      console.error("Erro ao fazer upload:", error);
      toast.error("Erro ao enviar arquivo");
    } finally {
      setLoadingState(false);
    }
  };
  const createSession = async (sessionName: string) => {
    console.log("CRIANDO SESSÃO:", sessionName);
    setIsLoading(true);
    try {
      // Cria ou busca no banco
      const dbSession = await createOrGetSession(sessionName);
      if (!dbSession) {
        console.error("❌ Erro ao criar sessão no banco");
        toast.error("Erro ao criar sessão", {
          description: "Não foi possível criar a sessão no banco de dados.",
          duration: 4000,
        });
        return null;
      }

      // Atualiza global (importante!)
      setSessionId(sessionName);
      setCurrentSession(dbSession);

      // Atualiza status no banco
      await updateSessionStatus(sessionName, "CREATING");

      // Cria sessão no WPPConnect
      try {
        const response = await fetch(
          `${WHATSAPP_EXTERNAL_API}/${sessionName}/createsession`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            signal: AbortSignal.timeout(30000), // 30 segundos timeout
          }
        );

        if (!response.ok) {
          const errorText = await response.text();
          console.error(
            "❌ Erro na resposta do WPPConnect:",
            response.status,
            errorText
          );
          throw new Error(
            `Erro ao criar sessão no WPPConnect: ${response.status}`
          );
        }

        const data = await response.json();

        if (data.status) {
          console.log("✅ Sessão criada no WPPConnect:", data);
          // Começa a verificar status
          await checkSessionStatusOnCreate(sessionName);
        } else {
          console.error(
            "❌ Erro ao criar sessão no WPPConnect:",
            data.message || data
          );
          await updateSessionStatus(sessionName, "ERROR");
          toast.error("Erro ao criar sessão", {
            description:
              data.message ||
              "Não foi possível criar a sessão no servidor WhatsApp.",
            duration: 4000,
          });
        }
      } catch (fetchError: any) {
        console.error("❌ Erro ao chamar API WPPConnect:", fetchError);
        await updateSessionStatus(sessionName, "ERROR");

        if (fetchError.name === "AbortError") {
          toast.error("Timeout ao criar sessão", {
            description:
              "O servidor WhatsApp não respondeu a tempo. Tente novamente.",
            duration: 5000,
          });
        } else {
          toast.error("Erro ao criar sessão", {
            description:
              fetchError.message ||
              "Não foi possível conectar ao servidor WhatsApp.",
            duration: 4000,
          });
        }
      }

      return dbSession;
    } catch (error: any) {
      console.error("❌ Erro geral ao criar sessão:", error);
      if (sessionName) {
        await updateSessionStatus(sessionName, "ERROR");
      }
      toast.error("Erro ao criar sessão", {
        description:
          error.message || "Ocorreu um erro inesperado. Tente novamente.",
        duration: 4000,
      });
      return null;
    } finally {
      setIsLoading(false);
    }
  };

  const checkSessionStatus = async () => {
    console.log("TESTE");
    try {
      const url = `${WHATSAPP_EXTERNAL_API}/${sessionId}/status`;
      console.log("URL chamada:", url);

      const response = await fetch(url);
      const text = await response.text(); // pega sempre como texto primeiro
      console.log("Resposta bruta:", text);

      let data: any;
      try {
        data = JSON.parse(text); // tenta converter
      } catch (err) {
        throw new Error(`Resposta não é JSON: ${text.slice(0, 200)}`);
      }
      if (data.message === "Sessão não encontrada") {
        setConnectionStatus("DISCONNECTED");
        await updateSessionStatus(sessionId, "DISCONNECTED");
      }
      if (data.status) {
        setConnectionStatus(data.connectionState);

        if (data.connectionState !== "CONNECTED") {
          await updateSessionStatus(
            sessionId,
            data.connectionState,
            undefined // 👈 placeholder para qrCode
          );
        }

        if (data.connectionState === "QR_CODE") {
          // Se o status for QR_CODE, busca o QR code
          await getQrCode(sessionId);
        } else if (data.connectionState === "CONNECTED") {
          console.log(data, data.numberInfo);
          await updateSessionStatus(
            sessionId,
            data.connectionState,
            undefined, // 👈 placeholder para qrCode
            data.numberInfo || null // 👈 agora cai no parâmetro certo
          );
        } else if (data.connectionState === "CREATING") {
          console.log("CREATING", sessionId);
          setTimeout(() => checkSessionStatusOnCreate(sessionId), 2000);
        }
      }
    } catch (error) {
      console.error("Erro ao verificar status da sessão:", error);
      setConnectionStatus("DISCONNECTED");
      await updateSessionStatus(sessionId, "DISCONNECTED");
    }
  };
  const checkSessionStatusOnCreate = async (sessionName: string) => {
    console.log("CHECK (onCreate) ->", sessionName);
    try {
      const url = `${WHATSAPP_EXTERNAL_API}/${sessionName}/status`;
      const response = await fetch(url);
      const text = await response.text();

      let data: any;
      try {
        data = JSON.parse(text);
      } catch {
        throw new Error(`Resposta não é JSON: ${text.slice(0, 200)}`);
      }

      if (data.message === "Sessão não encontrada") {
        setConnectionStatus("DISCONNECTED");
        await updateSessionStatus(sessionName, "DISCONNECTED");
        return;
      }

      if (data.status) {
        setConnectionStatus(data.connectionState);

        if (data.connectionState !== "CONNECTED") {
          await updateSessionStatus(sessionName, data.connectionState);
        }

        if (data.connectionState === "QR_CODE") {
          await getQrCode(sessionName); // ✅ usa sessionName
        } else if (data.connectionState === "CONNECTED") {
          await updateSessionStatus(
            sessionName,
            data.connectionState,
            undefined,
            data.numberInfo || null
          );
        } else if (data.connectionState === "CREATING") {
          // Continua checando com o mesmo sessionName
          setTimeout(() => checkSessionStatusOnCreate(sessionName), 2000);
        }
      }
    } catch (error) {
      console.error("Erro ao verificar status:", error);
      setConnectionStatus("DISCONNECTED");
      await updateSessionStatus(sessionName, "DISCONNECTED");
    }
  };

  const getQrCode = async (sessionName: string) => {
    try {
      const response = await fetch(
        `${WHATSAPP_EXTERNAL_API}/${sessionName}/getqrcode`
      );
      const data = await response.json();

      if (data.status && data.qrcode) {
        setQrCodeData(data.qrcode);
        await updateSessionStatus(
          sessionName,
          "QR_CODE",
          data.qrcode.base64Image
        );
      } else {
        console.error("Erro ao obter QR code:", data.message);
      }
    } catch (error) {
      console.error("Erro ao obter QR code:", error);
    }
  };

  const checkConnectionStatus = async () => {
    try {
      const response = await fetch(
        `${WHATSAPP_EXTERNAL_API}/${sessionId}/status`
      );
      const data = await response.json();

      if (data.status) {
        setConnectionStatus(data.connectionState);

        // Atualizar status no banco
        await updateSessionStatus(sessionId, data.connectionState);

        if (data.connectionState === "QR_CODE") {
          // Se ainda está em QR_CODE, busca o QR code novamente
          await getQrCode(sessionId);
        } else if (data.connectionState === "CONNECTED") {
          console.log(data, data.numberInfo);
          await updateSessionStatus(
            sessionId,
            data.connectionState,
            undefined, // 👈 placeholder para qrCode
            data.numberInfo || null // 👈 agora cai no parâmetro certo
          );
        }
      }
    } catch (error) {
      console.error("Erro ao verificar status:", error);
    }
  };

  const handleOpenQrModal = async (sessionName: string) => {
    setIsQrModalOpen(true);
    setQrCodeData(null);
    setConnectionStatus("");
    await createSession(sessionName);
  };

  const handleCreateNewConnection = async (sessionName: string) => {
    if (!sessionName.trim()) {
      toast.warning("Nome da sessão obrigatório", {
        description: "Por favor, insira um nome para a sessão.",
        duration: 3000,
      });
      return;
    }

    try {
      const dbSession = await createSession(sessionName.trim());
      if (dbSession) {
        setIsNewConnectionModalOpen(false);
        setNewSessionName("");
        setIsQrModalOpen(true);
        setQrCodeData(null);
        setConnectionStatus("");
        toast.success("Sessão criada", {
          description: `A sessão "${sessionName}" foi criada com sucesso.`,
          duration: 3000,
        });
      }
    } catch (error: any) {
      console.error("❌ Erro ao criar nova conexão:", error);
      toast.error("Erro ao criar conexão", {
        description: error.message || "Não foi possível criar a nova conexão.",
        duration: 4000,
      });
    }
  };

  useEffect(() => {
    let interval: NodeJS.Timeout | undefined;
    if (isQrModalOpen && connectionStatus === "QR_CODE") {
      interval = setInterval(checkConnectionStatus, 5000); // Verifica a cada 5 segundos
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isQrModalOpen, connectionStatus]);

  // Carregar templates
  const loadTemplates = async () => {
    try {
      const response = await fetch("/api/templates");
      const data = await response.json();

      if (data.status) {
        setTemplates(data.templates);
      }
    } catch (error) {
      console.error("Erro ao carregar templates:", error);
    }
  };

  // Carregar campanhas
  const loadCampaigns = async () => {
    try {
      const response = await fetch("/api/campaigns");
      const data = await response.json();

      if (data.status) {
        setCampaigns(data.campaigns);
      }
    } catch (error) {
      console.error("Erro ao carregar campanhas:", error);
    }
  };

  // Criar template
  const createTemplate = async (name: string) => {
    setIsCreatingTemplate(true);
    try {
      const response = await fetch("/api/templates", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ name }),
      });

      const data = await response.json();

      if (data.status) {
        console.log("Template criado:", data.template);
        // Recarregar templates
        await loadTemplates();
        return data.template;
      } else {
        console.error("Erro ao criar template:", data.error);
        return null;
      }
    } catch (error) {
      console.error("Erro ao criar template:", error);
      return null;
    } finally {
      setIsCreatingTemplate(false);
    }
  };

  // Criar campanha
  const createCampaign = async (
    name: string,
    delay: number,
    templateIds: string[]
  ) => {
    setIsCreatingCampaign(true);
    try {
      const response = await fetch("/api/campaigns", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ name, delay, templateIds }),
      });

      const data = await response.json();

      if (data.status) {
        console.log("Campanha criada:", data.campaign);
        // Recarregar campanhas
        await loadCampaigns();
        return data.campaign;
      } else {
        console.error("Erro ao criar campanha:", data.error);
        return null;
      }
    } catch (error) {
      console.error("Erro ao criar campanha:", error);
      return null;
    } finally {
      setIsCreatingCampaign(false);
    }
  };

  // Carregar mensagens de um template
  const loadTemplateMessages = async (templateId: string) => {
    setIsLoadingMessages(true);
    try {
      const response = await fetch(`/api/templates/${templateId}/messages`);
      const data = await response.json();

      if (data.status) {
        setTemplateMessages(data.messages);
      }
    } catch (error) {
      console.error("Erro ao carregar mensagens:", error);
      toast.error("Erro ao carregar mensagens");
    } finally {
      setIsLoadingMessages(false);
    }
  };

  // Adicionar mensagem ao template
  const addMessageToTemplate = async (templateId: string, text: string) => {
    setIsAddingMessage(true);
    try {
      const response = await fetch(`/api/templates/${templateId}/messages`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ text }),
      });

      const data = await response.json();

      if (data.status) {
        console.log("Mensagem adicionada:", data.message);
        toast.success("Mensagem adicionada com sucesso");
        // Recarregar mensagens do template
        await loadTemplateMessages(templateId);
        // Recarregar lista de templates para atualizar contagem
        await loadTemplates();
        return data.message;
      } else {
        console.error("Erro ao adicionar mensagem:", data.error);
        toast.error(data.error || "Erro ao adicionar mensagem");
        return null;
      }
    } catch (error) {
      console.error("Erro ao adicionar mensagem:", error);
      toast.error("Erro ao adicionar mensagem");
      return null;
    } finally {
      setIsAddingMessage(false);
    }
  };

  // Deletar mensagem do template
  const deleteMessageFromTemplate = async (
    templateId: string,
    messageId: string
  ) => {
    setDeletingMessageId(messageId);
    try {
      const response = await fetch(
        `/api/templates/${templateId}/messages?messageId=${messageId}`,
        {
          method: "DELETE",
        }
      );

      const data = await response.json();

      if (data.status) {
        console.log("Mensagem deletada");
        toast.success("Mensagem deletada com sucesso");
        // Recarregar mensagens
        await loadTemplateMessages(templateId);
        // Recarregar lista de templates para atualizar contagem
        await loadTemplates();
        return true;
      } else {
        console.error("Erro ao deletar mensagem:", data.error);
        toast.error("Erro ao deletar mensagem");
        return false;
      }
    } catch (error) {
      console.error("Erro ao deletar mensagem:", error);
      toast.error("Erro ao deletar mensagem");
      return false;
    } finally {
      setDeletingMessageId(null);
    }
  };

  // Atualizar mensagem do template
  const updateMessageFromTemplate = async (
    templateId: string,
    messageId: string,
    text: string
  ) => {
    setIsUpdatingMessage(true);
    try {
      // Busca a mensagem atual para preservar campos de mídia
      const currentMessage = templateMessages.find((m) => m.id === messageId);

      const response = await fetch(`/api/templates/${templateId}/messages`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          messageId,
          text,
          // Preserva campos de mídia existentes
          audioUrl: currentMessage?.audioUrl || null,
          imageUrl: currentMessage?.imageUrl || null,
          videoUrl: currentMessage?.videoUrl || null,
          documentUrl: currentMessage?.documentUrl || null,
        }),
      });

      const data = await response.json();

      if (data.status) {
        console.log("Mensagem atualizada:", data.message);
        toast.success("Mensagem atualizada com sucesso");
        // Recarregar mensagens
        await loadTemplateMessages(templateId);
        // Recarregar lista de templates para atualizar contagem (caso tenha mudado)
        await loadTemplates();
        setEditingMessageId(null);
        setEditingMessageText("");
        return true;
      } else {
        console.error("Erro ao atualizar mensagem:", data.error);
        toast.error("Erro ao atualizar mensagem");
        return false;
      }
    } catch (error) {
      console.error("Erro ao atualizar mensagem:", error);
      toast.error("Erro ao atualizar mensagem");
      return false;
    } finally {
      setIsUpdatingMessage(false);
    }
  };

  // Iniciar edição de mensagem
  const startEditingMessage = (message: TemplateMessage) => {
    setEditingMessageId(message.id);
    setEditingMessageText(message.text || "");
  };

  // Cancelar edição
  const cancelEditing = () => {
    setEditingMessageId(null);
    setEditingMessageText("");
  };

  // Abrir modal de mensagens do template
  const openTemplateMessagesModal = async (template: Template) => {
    setSelectedTemplate(template);
    setIsTemplateMessagesModalOpen(true);
    setEditingMessageId(null);
    setEditingMessageText("");
    setIsUpdatingMessage(false);
    setDeletingMessageId(null);
    setIsLoadingMessages(true);
    await loadTemplateMessages(template.id);
  };

  // Carregar dados quando a página carregar
  useEffect(() => {
    loadWhatsAppSessions();
    loadTemplates();
    loadCampaigns();
  }, []);

  // Fechar dropdown de variáveis quando clicar fora
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as HTMLElement;
      if (showVariablesDropdown && !target.closest(".variables-dropdown")) {
        setShowVariablesDropdown(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [showVariablesDropdown]);

  return (
    <div className="flex-1 space-y-8 p-6 pt-6">
      {/* Header Section */}
      <div className="flex items-center justify-between space-y-2 relative">
        <div className="relative z-10">
          <div className="absolute -inset-4 bg-gradient-to-r from-blue-600/10 to-blue-500/10 rounded-3xl blur-2xl -z-10"></div>
          <h2 className="text-5xl font-bold tracking-tight bg-gradient-to-r from-blue-600 via-blue-500 to-blue-600 bg-clip-text text-transparent animate-gradient">
            Conexões de Envio
          </h2>
          <p className="text-gray-600 mt-3 text-lg font-medium">
            Gerencie suas conexões WhatsApp e envios em massa
          </p>
        </div>
      </div>

      <Tabs defaultValue="connections" className="space-y-6">
        <TabsList className="bg-white/80 backdrop-blur-sm border border-blue-100/50 shadow-lg rounded-xl p-1.5 h-12">
          <TabsTrigger
            value="connections"
            className="rounded-lg px-6 font-semibold data-[state=active]:bg-gradient-to-r data-[state=active]:from-blue-600 data-[state=active]:to-blue-500 data-[state=active]:text-white data-[state=active]:shadow-lg transition-all duration-300"
          >
            Conexões
          </TabsTrigger>
          <TabsTrigger
            value="segments"
            className="rounded-lg px-6 font-semibold data-[state=active]:bg-gradient-to-r data-[state=active]:from-blue-600 data-[state=active]:to-blue-500 data-[state=active]:text-white data-[state=active]:shadow-lg transition-all duration-300"
          >
            Segmentação
          </TabsTrigger>
          <TabsTrigger
            value="templates"
            className="rounded-lg px-6 font-semibold data-[state=active]:bg-gradient-to-r data-[state=active]:from-blue-600 data-[state=active]:to-blue-500 data-[state=active]:text-white data-[state=active]:shadow-lg transition-all duration-300"
          >
            Templates
          </TabsTrigger>
          <TabsTrigger
            value="send"
            className="rounded-lg px-6 font-semibold data-[state=active]:bg-gradient-to-r data-[state=active]:from-blue-600 data-[state=active]:to-blue-500 data-[state=active]:text-white data-[state=active]:shadow-lg transition-all duration-300"
          >
            Envio em Massa
          </TabsTrigger>
        </TabsList>

        <TabsContent value="connections" className="space-y-6">
          <div className="flex justify-between items-center mb-6">
            <div className="relative">
              <div className="absolute -inset-2 bg-gradient-to-r from-blue-600/10 to-blue-500/10 rounded-xl blur-lg -z-10"></div>
              <h3 className="text-2xl font-bold bg-gradient-to-r from-blue-600 via-blue-500 to-blue-600 bg-clip-text text-transparent">
                Sessões WhatsApp
              </h3>
            </div>
            <Button
              size="sm"
              onClick={() => setIsNewConnectionModalOpen(true)}
              className="bg-gradient-to-r from-blue-600 to-blue-500 hover:from-blue-700 hover:to-blue-600 text-white shadow-lg hover:shadow-blue-500/50 transition-all duration-300 rounded-xl px-4 h-9 font-semibold"
            >
              <Plus className="mr-2 h-4 w-4" />
              Nova Sessão
            </Button>
          </div>
          <div className="grid gap-6 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
            {/* Sessões do WhatsApp */}
            {whatsappSessions.map((session) => (
              <Card
                key={session.id}
                className="border-0 shadow-xl hover:shadow-2xl transition-all duration-500 transform hover:scale-[1.02] hover:-translate-y-1 bg-white/80 backdrop-blur-xl overflow-hidden relative group border border-blue-100/50"
              >
                {/* Animated Background Gradient */}
                <div className="absolute inset-0 bg-gradient-to-br from-blue-600/0 via-blue-500/0 to-blue-600/0 group-hover:from-blue-600/10 group-hover:via-blue-500/10 group-hover:to-blue-600/10 transition-all duration-500"></div>

                {/* Glow Effect */}
                <div className="absolute -inset-1 bg-gradient-to-r from-blue-600 to-blue-500 rounded-2xl opacity-0 group-hover:opacity-20 blur-xl transition-opacity duration-500 -z-10"></div>

                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3 relative z-10 pt-6 px-6">
                  <div className="flex items-center gap-3 flex-1 min-w-0">
                    <div className="p-2 rounded-xl bg-gradient-to-br from-green-500 to-emerald-500 group-hover:from-green-600 group-hover:to-emerald-600 transition-all duration-300 shadow-lg group-hover:shadow-green-500/50 transform group-hover:rotate-6 flex-shrink-0">
                      <MessageCircle className="h-4 w-4 text-white" />
                    </div>
                    <CardTitle className="text-sm font-bold text-gray-800 truncate">
                      WhatsApp - {session.sessionName}
                    </CardTitle>
                  </div>
                  <Badge
                    variant="outline"
                    className={`ml-2 flex-shrink-0 ${
                      session.connectionStatus === "CONNECTED"
                        ? "bg-gradient-to-r from-green-50 to-emerald-50 text-green-700 border-green-200/80 shadow-sm font-semibold"
                        : session.connectionStatus === "QR_CODE"
                        ? "bg-gradient-to-r from-yellow-50 to-amber-50 text-yellow-700 border-yellow-200/80 shadow-sm font-semibold"
                        : session.connectionStatus === "CREATING"
                        ? "bg-gradient-to-r from-blue-50 to-blue-50 text-blue-700 border-blue-200/80 shadow-sm font-semibold"
                        : "bg-gradient-to-r from-red-50 to-rose-50 text-red-700 border-red-200/80 shadow-sm font-semibold"
                    }`}
                  >
                    {session.connectionStatus === "CONNECTED" ? (
                      <CheckCircle className="h-3 w-3 mr-1" />
                    ) : session.connectionStatus === "QR_CODE" ? (
                      <QrCode className="h-3 w-3 mr-1" />
                    ) : null}
                    {session.connectionStatus === "CONNECTED"
                      ? "Conectado"
                      : session.connectionStatus === "QR_CODE"
                      ? "QR Code"
                      : session.connectionStatus === "CREATING"
                      ? "Criando"
                      : "Desconectado"}
                  </Badge>
                </CardHeader>
                <CardContent className="relative z-10 px-6 pb-6">
                  <div className="space-y-3">
                    <div className="flex items-center gap-2 text-sm text-gray-600 bg-blue-50/50 rounded-lg px-3 py-2">
                      <Smartphone className="h-3.5 w-3.5 text-blue-600 flex-shrink-0" />
                      <span className="font-medium">
                        Sessão:{" "}
                        <span className="text-gray-800 font-semibold">
                          {session.sessionName}
                        </span>
                      </span>
                    </div>
                    <div className="flex items-center gap-2 text-xs text-gray-600 bg-blue-50/50 rounded-lg px-3 py-2">
                      <Clock className="h-3.5 w-3.5 text-blue-600 flex-shrink-0" />
                      <span className="font-medium">
                        {session.lastConnected
                          ? `Conectado em: ${new Date(
                              session.lastConnected
                            ).toLocaleString("pt-BR")}`
                          : "Nunca conectado"}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-2 pt-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={async () => {
                          setSessionId(session.sessionName);
                          await checkSessionStatus();
                        }}
                        className="flex-1 bg-white/80 backdrop-blur-sm border-blue-200/50 hover:border-blue-400 shadow-sm rounded-lg font-medium"
                      >
                        <RefreshCw className="mr-2 h-3.5 w-3.5" />
                        Atualizar
                      </Button>
                      <div className="flex gap-1">
                        <Button
                          size="sm"
                          className="bg-gradient-to-r from-orange-500 to-orange-600 hover:from-orange-600 hover:to-orange-700 text-white shadow-md hover:shadow-orange-500/50 transition-all duration-300 rounded-lg font-semibold px-3"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSessionToDisconnect(session);
                            setIsDisconnectSessionModalOpen(true);
                          }}
                          title="Desconectar (mantém conversas)"
                        >
                          <Unplug className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          size="sm"
                          className="bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white shadow-md hover:shadow-red-500/50 transition-all duration-300 rounded-lg font-semibold px-3"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSessionToDelete(session);
                            setIsDeleteSessionModalOpen(true);
                          }}
                          title="Deletar sessão (apaga tudo)"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>

                      {session.connectionStatus === "CONNECTED" ? (
                        <></>
                      ) : (
                        <Button
                          size="sm"
                          onClick={() => {
                            setSessionId(session.sessionName);
                            handleOpenQrModal(session.sessionName);
                          }}
                          className="w-full bg-gradient-to-r from-blue-600 to-blue-500 hover:from-blue-700 hover:to-blue-600 text-white shadow-md hover:shadow-blue-500/50 transition-all duration-300 rounded-lg font-semibold mt-2"
                        >
                          <QrCode className="mr-2 h-3.5 w-3.5" />
                          Conectar
                        </Button>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}

            {/* Outras conexões (mantidas do original) */}
            {connections.map((connection: any) => (
              <Card key={connection.id} className="min-w-0">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium flex items-center gap-2 min-w-0">
                    {connection.type === "whatsapp" && (
                      <MessageCircle className="h-4 w-4 text-green-600 flex-shrink-0" />
                    )}
                    {connection.type === "email" && (
                      <Mail className="h-4 w-4 text-blue-600 flex-shrink-0" />
                    )}
                    {connection.type === "sms" && (
                      <Smartphone className="h-4 w-4 text-orange-600 flex-shrink-0" />
                    )}
                    <span className="truncate">{connection.name}</span>
                  </CardTitle>
                  <Badge
                    variant={
                      connection.status === "connected"
                        ? "default"
                        : "destructive"
                    }
                  >
                    {connection.status === "connected"
                      ? "Conectado"
                      : "Desconectado"}
                  </Badge>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    <p className="text-sm text-muted-foreground">
                      {connection.type === "whatsapp" ||
                      connection.type === "sms"
                        ? connection.phone
                        : connection.email}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Última sincronização: {connection.lastSync}
                    </p>
                    <div className="flex flex-wrap gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        className="flex-shrink-0"
                      >
                        <Settings className="mr-2 h-3 w-3" />
                        Configurar
                      </Button>
                      {connection.status === "connected" ? (
                        <Button
                          variant="outline"
                          size="sm"
                          className="flex-shrink-0"
                        >
                          Testar
                        </Button>
                      ) : connection.type === "whatsapp" ? (
                        <Button
                          size="sm"
                          onClick={() => handleOpenQrModal(sessionId)}
                          className="flex-shrink-0"
                        >
                          <QrCode className="mr-2 h-3 w-3" />
                          Conectar
                        </Button>
                      ) : (
                        <Button size="sm" className="flex-shrink-0">
                          Conectar
                        </Button>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="templates" className="space-y-4">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-lg font-semibold">Templates</h3>
            <Button
              size="sm"
              onClick={() => setIsNewTemplateModalOpen(true)}
              variant="outline"
            >
              <Plus className="mr-2 h-3 w-3" />
              Novo Template
            </Button>
          </div>
          <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
            {templates.map((template) => (
              <Card key={template.id} className="min-w-0">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium flex items-center gap-2 min-w-0">
                    <MessageCircle className="h-4 w-4 text-green-600 flex-shrink-0" />
                    <span className="truncate">{template.name}</span>
                  </CardTitle>
                  <Badge variant="outline">
                    {template.messages.length} mensagens
                  </Badge>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    <p className="text-sm text-muted-foreground">
                      {template.messages.length > 0
                        ? template.messages[0].text?.substring(0, 50) + "..."
                        : "Sem mensagens"}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Criado em:{" "}
                      {new Date(template.createdAt).toLocaleDateString()}
                    </p>
                    <div className="flex flex-wrap gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => openTemplateMessagesModal(template)}
                        className="flex-shrink-0"
                      >
                        <Settings className="mr-2 h-3 w-3" />
                        Configurar
                      </Button>
                      {/* <Button size="sm" className="flex-shrink-0">
                        <Send className="mr-2 h-3 w-3" />
                        Usar
                      </Button> */}
                      <Button
                        size="sm"
                        className="flex-shrink-0 bg-red-600 text-white"
                        onClick={async () => {
                          if (
                            !confirm(
                              "Tem certeza que deseja deletar este template?"
                            )
                          )
                            return;

                          await fetch(`/api/templates/${template.id}/delete`, {
                            method: "DELETE",
                          });

                          // Atualiza a lista de templates após deletar
                          if (typeof loadTemplates === "function") {
                            loadTemplates();
                          }
                        }}
                      >
                        🗑 Deletar
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="campaigns" className="space-y-4">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-lg font-semibold">Campanhas</h3>
            <Button
              size="sm"
              onClick={() => setIsNewCampaignModalOpen(true)}
              variant="outline"
            >
              <Plus className="mr-2 h-3 w-3" />
              Nova Campanha
            </Button>
          </div>
          <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
            {campaigns.map((campaign) => (
              <Card key={campaign.id} className="min-w-0">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium flex items-center gap-2 min-w-0">
                    <MessageCircle className="h-4 w-4 text-green-600 flex-shrink-0" />
                    <span className="truncate">{campaign.name}</span>
                  </CardTitle>
                  <Badge variant="outline">
                    {campaign.templates.length} templates
                  </Badge>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    <p className="text-sm text-muted-foreground">
                      Delay: {campaign.delay / 1000}s entre mensagens
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Criada em:{" "}
                      {new Date(campaign.createdAt).toLocaleDateString()}
                    </p>
                    <div className="flex flex-wrap gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        className="flex-shrink-0"
                      >
                        <Settings className="mr-2 h-3 w-3" />
                        Configurar
                      </Button>
                      <Button size="sm" className="flex-shrink-0">
                        <Send className="mr-2 h-3 w-3" />
                        Executar
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="segments" className="space-y-4">
          <div className="grid gap-4 grid-cols-1 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Segmentos Disponíveis</CardTitle>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    window.open("/api/segments/template", "_blank")
                  }
                >
                  📥 Baixar Modelo Excel
                </Button>
                <CardDescription>
                  Grupos de contatos para envio direcionado
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {segments.map((segment) => (
                    <div
                      key={segment.id}
                      className="p-3 border rounded-lg"
                      style={{ cursor: "pointer" }}
                      onClick={() =>
                        loadSegmentContacts(segment.id, segment.name)
                      }
                    >
                      <h4 className="font-medium">{segment.name}</h4>
                      <p className="text-sm text-muted-foreground">
                        {segment.description}
                      </p>
                      <Badge variant="secondary">
                        {segment.contacts.length} contatos
                      </Badge>

                      <div className="mt-2 flex gap-2 flex-wrap">
                        <input
                          type="file"
                          accept=".xlsx,.xls"
                          onClick={(e) => e.stopPropagation()}
                          onChange={(e) => {
                            setSegmentFiles({
                              ...segmentFiles,
                              [segment.id]: e.target.files?.[0] || null,
                            });
                          }}
                        />
                        <Button
                          size="sm"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleImportExcel(
                              segment.id,
                              segmentFiles[segment.id]
                            );
                          }}
                        >
                          Importar Excel
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={(e) => {
                            e.stopPropagation();
                            window.open(
                              `/api/segments/${segment.id}/export`,
                              "_blank"
                            );
                          }}
                        >
                          Exportar Excel
                        </Button>
                        <Button
                          size="sm"
                          className="bg-red-600 text-white"
                          onClick={async (e) => {
                            e.stopPropagation();
                            if (
                              !confirm(
                                "Tem certeza que deseja deletar este segmento?"
                              )
                            )
                              return;

                            await fetch(`/api/segments/${segment.id}/delete`, {
                              method: "DELETE",
                            });

                            // Recarrega a lista de segmentos
                            if (typeof loadSegments === "function") {
                              loadSegments();
                            }
                          }}
                        >
                          🗑 Deletar
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Criar Novo Segmento</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="segment-name">Nome do Segmento</Label>
                  <Input
                    id="segment-name"
                    value={newSegmentName}
                    onChange={(e) => setNewSegmentName(e.target.value)}
                    placeholder="Ex: Leads Premium"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="segment-description">Descrição</Label>
                  <Textarea
                    id="segment-description"
                    value={newSegmentDescription}
                    onChange={(e) => setNewSegmentDescription(e.target.value)}
                    placeholder="Descreva os critérios do segmento..."
                    rows={3}
                  />
                </div>

                <Button className="w-full" onClick={createSegment}>
                  <Users className="mr-2 h-4 w-4" />
                  Criar Segmento
                </Button>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="send" className="space-y-4">
          <div className="grid gap-4 grid-cols-1 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Disparo de Campanha</CardTitle>
                <CardDescription>
                  Crie uma nova campanha informando o nome e selecione os outros
                  dados
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label>Nome da Campanha</Label>
                  <Input
                    type="text"
                    value={campaignName}
                    onChange={(e) => setCampaignName(e.target.value)}
                    placeholder="Digite o nome da campanha"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Templates da Campanha</Label>
                  <div className="space-y-2 max-h-40 overflow-y-auto border rounded-md p-2">
                    {templates.map((template) => (
                      <div
                        key={template.id}
                        className="flex items-center space-x-2"
                      >
                        <input
                          type="checkbox"
                          id={`template-${template.id}`}
                          checked={selectedTemplates.includes(template.id)}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setSelectedTemplates([
                                ...selectedTemplates,
                                template.id,
                              ]);
                            } else {
                              setSelectedTemplates(
                                selectedTemplates.filter(
                                  (id) => id !== template.id
                                )
                              );
                            }
                          }}
                        />
                        <Label
                          htmlFor={`template-${template.id}`}
                          className="text-sm"
                        >
                          {template.name} ({template.messages.length} mensagens)
                        </Label>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between mb-2">
                    <Label>Destino</Label>
                    <div className="flex items-center space-x-2">
                      <Label
                        htmlFor="use-segments"
                        className="text-sm font-normal cursor-pointer"
                      >
                        Segmento
                      </Label>
                      <Switch
                        id="use-tags"
                        checked={useTags}
                        onCheckedChange={(checked) => {
                          setUseTags(checked);
                          if (checked) {
                            setSelectedSegment("");
                          } else {
                            setSelectedTag("");
                          }
                        }}
                      />
                      <Label
                        htmlFor="use-tags"
                        className="text-sm font-normal cursor-pointer"
                      >
                        Tag
                      </Label>
                    </div>
                  </div>
                  {useTags ? (
                    <Select value={selectedTag} onValueChange={setSelectedTag}>
                      <SelectTrigger>
                        <SelectValue placeholder="Selecione uma tag" />
                      </SelectTrigger>
                      <SelectContent>
                        {tags.map((tag) => (
                          <SelectItem key={tag.id} value={tag.id}>
                            {tag.name} ({tag._count?.contacts || 0} contatos)
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  ) : (
                    <Select
                      value={selectedSegment}
                      onValueChange={setSelectedSegment}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Selecione um segmento" />
                      </SelectTrigger>
                      <SelectContent>
                        {segments.map((segment) => (
                          <SelectItem key={segment.id} value={segment.id}>
                            {segment.name} ({segment.contacts.length} contatos)
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label>Sessões WhatsApp</Label>
                    <div className="flex items-center space-x-2">
                      <input
                        type="checkbox"
                        id="use-all-sessions"
                        checked={useAllSessions}
                        onChange={(e) => {
                          setUseAllSessions(e.target.checked);
                          if (e.target.checked) {
                            setSelectedSessionNames([]);
                            setSelectedSessionName("");
                          }
                        }}
                        className="rounded"
                      />
                      <Label
                        htmlFor="use-all-sessions"
                        className="text-sm font-normal cursor-pointer"
                      >
                        Usar todas as sessões conectadas
                      </Label>
                    </div>
                  </div>

                  {!useAllSessions ? (
                    <div className="space-y-2 max-h-40 overflow-y-auto border rounded-md p-3">
                      {whatsappSessions
                        .filter((s) => s.connectionStatus === "CONNECTED")
                        .map((s) => (
                          <div
                            key={s.id}
                            className="flex items-center space-x-2"
                          >
                            <input
                              type="checkbox"
                              id={`session-${s.id}`}
                              checked={selectedSessionNames.includes(
                                s.sessionName
                              )}
                              onChange={(e) => {
                                if (e.target.checked) {
                                  setSelectedSessionNames([
                                    ...selectedSessionNames,
                                    s.sessionName,
                                  ]);
                                } else {
                                  setSelectedSessionNames(
                                    selectedSessionNames.filter(
                                      (name) => name !== s.sessionName
                                    )
                                  );
                                }
                              }}
                              className="rounded"
                            />
                            <Label
                              htmlFor={`session-${s.id}`}
                              className="text-sm cursor-pointer flex-1"
                            >
                              {s.sessionName}
                            </Label>
                          </div>
                        ))}
                      {whatsappSessions.filter(
                        (s) => s.connectionStatus === "CONNECTED"
                      ).length === 0 && (
                        <p className="text-sm text-muted-foreground">
                          Nenhuma sessão conectada
                        </p>
                      )}
                    </div>
                  ) : (
                    <div className="text-sm text-muted-foreground bg-blue-50 p-3 rounded-md">
                      {whatsappSessions.filter(
                        (s) => s.connectionStatus === "CONNECTED"
                      ).length > 0 ? (
                        <p>
                          Usando todas as{" "}
                          {
                            whatsappSessions.filter(
                              (s) => s.connectionStatus === "CONNECTED"
                            ).length
                          }{" "}
                          sessões conectadas. Os contatos serão distribuídos
                          automaticamente entre elas.
                        </p>
                      ) : (
                        <p>Nenhuma sessão conectada disponível</p>
                      )}
                    </div>
                  )}
                </div>

                <div className="space-y-2">
                  <Label>Data/Hora de Envio</Label>
                  <Input
                    type="datetime-local"
                    value={scheduledAt}
                    onChange={(e) => setScheduledAt(e.target.value)}
                  />
                </div>

                <div className="space-y-2">
                  <Label>Delay entre contato (segundos)</Label>
                  <Input
                    type="number"
                    min={1}
                    max={300}
                    value={customDelay}
                    onChange={(e) => setCustomDelay(Number(e.target.value))}
                  />
                </div>

                <div className="space-y-2">
                  <Label>Delay entre contatos (segundos)</Label>
                  <Input
                    type="number"
                    min={1}
                    max={300}
                    value={customContactDelay}
                    onChange={(e) =>
                      setCustomContactDelay(Number(e.target.value))
                    }
                  />
                </div>

                <Button
                  className="w-full"
                  disabled={isDisparoLoading}
                  onClick={async () => {
                    if (!campaignName) {
                      toast.warning("Campos obrigatórios", {
                        description: "Digite o nome da campanha.",
                        duration: 4000,
                      });
                      return;
                    }

                    if (!useTags && !selectedSegment) {
                      toast.warning("Campos obrigatórios", {
                        description: "Selecione um segmento ou uma tag.",
                        duration: 4000,
                      });
                      return;
                    }

                    if (useTags && !selectedTag) {
                      toast.warning("Campos obrigatórios", {
                        description: "Selecione uma tag.",
                        duration: 4000,
                      });
                      return;
                    }

                    if (
                      !useAllSessions &&
                      selectedSessionNames.length === 0 &&
                      !selectedSessionName
                    ) {
                      toast.warning("Sessão obrigatória", {
                        description:
                          "Selecione pelo menos uma sessão WhatsApp ou marque 'Usar todas as sessões conectadas'.",
                        duration: 4000,
                      });
                      return;
                    }

                    if (!selectedTemplates || selectedTemplates.length === 0) {
                      toast.warning("Template necessário", {
                        description:
                          "Selecione pelo menos um template para a campanha.",
                        duration: 4000,
                      });
                      return;
                    }

                    setIsDisparoLoading(true);

                    try {
                      // Se usar tags, chama a API de tags
                      const apiEndpoint = useTags
                        ? `/api/campaigns/create-and-send-by-tag`
                        : `/api/campaigns/create-and-send`;

                      const requestBody = useTags
                        ? {
                            campaignName,
                            tagId: selectedTag,
                            sessionName:
                              !useAllSessions &&
                              selectedSessionNames.length === 0
                                ? selectedSessionName
                                : undefined,
                            sessionNames:
                              !useAllSessions && selectedSessionNames.length > 0
                                ? selectedSessionNames
                                : undefined,
                            useAllSessions: useAllSessions,
                            scheduledAt: scheduledAt
                              ? (() => {
                                  const scheduleDate =
                                    createLocalScheduleDateTime(scheduledAt);
                                  return scheduleDate
                                    ? toISOString(scheduleDate)
                                    : null;
                                })()
                              : null,
                            delay: customDelay * 1000,
                            contactDelay: customContactDelay * 1000,
                            templateIds: selectedTemplates,
                          }
                        : {
                            campaignName,
                            segmentId: selectedSegment,
                            sessionName:
                              !useAllSessions &&
                              selectedSessionNames.length === 0
                                ? selectedSessionName
                                : undefined,
                            sessionNames:
                              !useAllSessions && selectedSessionNames.length > 0
                                ? selectedSessionNames
                                : undefined,
                            useAllSessions: useAllSessions,
                            scheduledAt: scheduledAt
                              ? (() => {
                                  const scheduleDate =
                                    createLocalScheduleDateTime(scheduledAt);
                                  return scheduleDate
                                    ? toISOString(scheduleDate)
                                    : null;
                                })()
                              : null,
                            delay: customDelay * 1000,
                            contactDelay: customContactDelay * 1000,
                            templateIds: selectedTemplates,
                          };

                      const res = await fetch(apiEndpoint, {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify(requestBody),
                      });

                      const data = await res.json();
                      if (data.status) {
                        const sessionInfo = useAllSessions
                          ? `Usando todas as ${
                              data.sessionCount || 0
                            } sessões conectadas`
                          : data.sessionNames && data.sessionNames.length > 0
                          ? `Usando ${
                              data.sessionNames.length
                            } sessão(ões): ${data.sessionNames.join(", ")}`
                          : `Usando sessão: ${selectedSessionName}`;

                        const targetInfo = useTags
                          ? `Tag: ${data.tagName || selectedTag}`
                          : `Segmento selecionado`;

                        toast.success("Campanha disparada com sucesso! 🚀", {
                          description: `${data.enqueued} mensagens foram enfileiradas e serão enviadas em breve. ${sessionInfo}. ${targetInfo}. Os contatos foram distribuídos automaticamente entre as sessões.`,
                          duration: 6000,
                        });

                        // Limpar formulário após sucesso
                        setCampaignName("");
                        setSelectedTemplates([]);
                        setSelectedSegment("");
                        setSelectedTag("");
                        setScheduledAt("");
                        setSelectedSessionNames([]);
                        setUseAllSessions(false);
                        setSelectedSessionName("");
                        setUseTags(false);
                      } else {
                        console.error("SEND", res);
                        toast.error("Erro ao disparar mensagens", {
                          description:
                            data.error ||
                            "Não foi possível criar o disparo. Tente novamente.",
                          duration: 5000,
                        });
                      }
                    } catch (error) {
                      console.error("Erro ao disparar:", error);
                      toast.error("Erro ao disparar mensagens", {
                        description:
                          "Ocorreu um erro inesperado. Tente novamente.",
                        duration: 5000,
                      });
                    } finally {
                      setIsDisparoLoading(false);
                    }
                  }}
                >
                  {isDisparoLoading ? (
                    <>
                      <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
                      Processando...
                    </>
                  ) : (
                    <>
                      <Send className="mr-2 h-4 w-4" /> Disparar Mensagens
                    </>
                  )}
                </Button>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>

      {/* Modal do QR Code */}
      <Dialog open={isQrModalOpen} onOpenChange={setIsQrModalOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <QrCode className="h-5 w-5" />
              Conectar WhatsApp
            </DialogTitle>
            <DialogDescription>
              Escaneie o QR Code com seu WhatsApp para conectar
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            {isLoading ? (
              <div className="flex flex-col items-center justify-center py-8">
                <RefreshCw className="h-8 w-8 animate-spin text-muted-foreground" />
                <p className="mt-2 text-sm text-muted-foreground">
                  Criando sessão...
                </p>
              </div>
            ) : connectionStatus === "CONNECTED" ? (
              <div className="flex flex-col items-center justify-center py-8">
                <CheckCircle className="h-12 w-12 text-green-600" />
                <h3 className="mt-4 text-lg font-semibold text-green-600">
                  Sessão Conectada!
                </h3>
                <p className="mt-2 text-sm text-muted-foreground text-center">
                  WhatsApp conectado com sucesso
                </p>
                <Button
                  onClick={() => setIsQrModalOpen(false)}
                  className="mt-4"
                >
                  Fechar
                </Button>
              </div>
            ) : qrCodeData ? (
              <div className="flex flex-col items-center space-y-4">
                <div className="bg-white p-4 rounded-lg border">
                  <img
                    src={`${qrCodeData.base64Image}`}
                    alt="QR Code WhatsApp"
                    className="w-64 h-64"
                  />
                </div>
                <div className="text-center space-y-2">
                  <p className="text-sm text-muted-foreground">
                    Status: <Badge variant="outline">{connectionStatus}</Badge>
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Abra o WhatsApp no seu celular e escaneie o QR Code
                  </p>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={checkSessionStatus}
                  className="flex items-center gap-2"
                >
                  <RefreshCw className="h-4 w-4" />
                  Verificar Status
                </Button>
              </div>
            ) : connectionStatus === "CREATING" ? (
              <div className="flex flex-col items-center justify-center py-8">
                <RefreshCw className="h-8 w-8 animate-spin text-muted-foreground" />
                <p className="mt-2 text-sm text-muted-foreground">
                  Criando sessão...
                </p>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-8">
                <p className="text-sm text-muted-foreground">
                  Aguardando QR Code...
                </p>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>

      <Dialog
        open={isSegmentContactsModalOpen}
        onOpenChange={setIsSegmentContactsModalOpen}
      >
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>
              Contatos do Segmento: {selectedSegmentName}
            </DialogTitle>
            <DialogDescription>
              Lista completa de contatos cadastrados
            </DialogDescription>
          </DialogHeader>

          <div className="max-h-96 overflow-y-auto mt-4 space-y-2">
            {selectedSegmentContacts.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                Nenhum contato neste segmento.
              </p>
            ) : (
              selectedSegmentContacts.map((c, i) => (
                <div
                  key={c.id}
                  className="border rounded-lg p-2 flex justify-between items-center"
                >
                  <div>
                    <p className="text-sm font-medium">
                      {i + 1}. {c.name || "Sem nome"}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      📱 {c.phone} | 📧 {c.email}
                    </p>
                  </div>
                  {c.company && (
                    <Badge variant="secondary" className="ml-2">
                      {c.company}
                    </Badge>
                  )}
                </div>
              ))
            )}
          </div>

          <div className="flex justify-end mt-4">
            <Button onClick={() => setIsSegmentContactsModalOpen(false)}>
              Fechar
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Modal para Nova Conexão */}
      <Dialog
        open={isNewConnectionModalOpen}
        onOpenChange={setIsNewConnectionModalOpen}
      >
        <DialogContent className="sm:max-w-md bg-white/95 backdrop-blur-xl border-blue-100/50 shadow-2xl">
          <DialogHeader className="pb-4">
            <DialogTitle className="text-2xl font-bold bg-gradient-to-r from-blue-600 via-blue-500 to-blue-600 bg-clip-text text-transparent">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-gradient-to-br from-blue-500 to-blue-400">
                  <Plus className="h-5 w-5 text-white" />
                </div>
                Nova Conexão WhatsApp
              </div>
            </DialogTitle>
            <DialogDescription className="text-gray-600 mt-2 font-medium">
              Crie uma nova sessão do WhatsApp para conectar
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-6">
            <div className="space-y-3">
              <Label
                htmlFor="session-name"
                className="text-sm font-semibold text-gray-700"
              >
                Nome da Sessão
              </Label>
              <Input
                id="session-name"
                placeholder="Ex: Sessão Principal"
                value={newSessionName}
                onChange={(e) => setNewSessionName(e.target.value)}
                onKeyPress={(e) => {
                  if (e.key === "Enter") {
                    handleCreateNewConnection(newSessionName);
                  }
                }}
                className="bg-white/80 border-blue-200/50 focus:border-blue-500 focus:ring-blue-500/20 rounded-xl h-11 text-base"
              />
              <p className="text-xs text-gray-500 font-medium">
                Este nome será usado para identificar a sessão do WhatsApp
              </p>
            </div>

            <div className="flex gap-3 pt-2">
              <Button
                variant="outline"
                onClick={() => {
                  setIsNewConnectionModalOpen(false);
                  setNewSessionName("");
                }}
                className="flex-1 bg-white/80 backdrop-blur-sm border-blue-200/50 hover:border-blue-400 shadow-sm rounded-xl h-11 font-semibold"
              >
                Cancelar
              </Button>
              <Button
                onClick={() => handleCreateNewConnection(newSessionName)}
                className="flex-1 bg-gradient-to-r from-blue-600 to-blue-500 hover:from-blue-700 hover:to-blue-600 text-white shadow-lg hover:shadow-blue-500/50 transition-all duration-300 rounded-xl h-11 font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
                disabled={!newSessionName.trim()}
              >
                <Plus className="mr-2 h-4 w-4" />
                Criar Sessão
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Modal para Novo Template */}
      <Dialog
        open={isNewTemplateModalOpen}
        onOpenChange={setIsNewTemplateModalOpen}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Plus className="h-5 w-5" />
              Novo Template
            </DialogTitle>
            <DialogDescription>
              Crie um novo template de mensagens
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="template-name">Nome do Template</Label>
              <Input
                id="template-name"
                placeholder="Ex: Template de Boas-vindas"
                value={newTemplateName}
                onChange={(e) => setNewTemplateName(e.target.value)}
                onKeyPress={(e) => {
                  if (e.key === "Enter" && newTemplateName.trim()) {
                    createTemplate(newTemplateName).then((template) => {
                      if (template) {
                        setIsNewTemplateModalOpen(false);
                        setNewTemplateName("");
                      } else {
                        alert("Erro ao criar template");
                      }
                    });
                  }
                }}
              />
              <p className="text-xs text-muted-foreground">
                Este nome será usado para identificar o template
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              <Button
                variant="outline"
                onClick={() => {
                  setIsNewTemplateModalOpen(false);
                  setNewTemplateName("");
                }}
                className="flex-1 min-w-0"
              >
                Cancelar
              </Button>
              <Button
                onClick={async () => {
                  if (!newTemplateName.trim()) {
                    alert("Por favor, insira um nome para o template");
                    return;
                  }

                  const template = await createTemplate(newTemplateName);

                  if (template) {
                    setIsNewTemplateModalOpen(false);
                    setNewTemplateName("");
                    // Opcional: mostrar toast de sucesso
                  } else {
                    alert("Erro ao criar template");
                  }
                }}
                className="flex-1 min-w-0"
                disabled={!newTemplateName.trim() || isCreatingTemplate}
              >
                {isCreatingTemplate ? (
                  <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <Plus className="mr-2 h-4 w-4" />
                )}
                {isCreatingTemplate ? "Criando..." : "Criar Template"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Modal para Nova Campanha */}
      <Dialog
        open={isNewCampaignModalOpen}
        onOpenChange={setIsNewCampaignModalOpen}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Plus className="h-5 w-5" />
              Nova Campanha
            </DialogTitle>
            <DialogDescription>
              Crie uma nova campanha de envio
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="campaign-name">Nome da Campanha</Label>
              <Input
                id="campaign-name"
                placeholder="Ex: Campanha Black Friday"
                value={newCampaignName}
                onChange={(e) => setNewCampaignName(e.target.value)}
                onKeyPress={(e) => {
                  if (e.key === "Enter" && newCampaignName.trim()) {
                    createCampaign(
                      newCampaignName,
                      newCampaignDelay,
                      selectedTemplates
                    ).then((campaign) => {
                      if (campaign) {
                        setIsNewCampaignModalOpen(false);
                        setNewCampaignName("");
                        setNewCampaignDelay(30000);
                        setSelectedTemplates([]);
                      } else {
                        alert("Erro ao criar campanha");
                      }
                    });
                  }
                }}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="campaign-delay">
                Delay entre mensagens (segundos)
              </Label>
              <Input
                id="campaign-delay"
                type="number"
                value={newCampaignDelay / 1000}
                onChange={(e) =>
                  setNewCampaignDelay(parseInt(e.target.value) * 1000)
                }
                min="1"
                max="300"
              />
            </div>

            <div className="space-y-2">
              <Label>Templates da Campanha</Label>
              <div className="space-y-2 max-h-40 overflow-y-auto">
                {templates.map((template) => (
                  <div
                    key={template.id}
                    className="flex items-center space-x-2"
                  >
                    <input
                      type="checkbox"
                      id={`template-${template.id}`}
                      checked={selectedTemplates.includes(template.id)}
                      onChange={(e) => {
                        if (e.target.checked) {
                          setSelectedTemplates([
                            ...selectedTemplates,
                            template.id,
                          ]);
                        } else {
                          setSelectedTemplates(
                            selectedTemplates.filter((id) => id !== template.id)
                          );
                        }
                      }}
                    />
                    <Label
                      htmlFor={`template-${template.id}`}
                      className="text-sm"
                    >
                      {template.name} ({template.messages.length} mensagens)
                    </Label>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <Button
                variant="outline"
                onClick={() => {
                  setIsNewCampaignModalOpen(false);
                  setNewCampaignName("");
                  setNewCampaignDelay(30000);
                  setSelectedTemplates([]);
                }}
                className="flex-1 min-w-0"
              >
                Cancelar
              </Button>
              <Button
                onClick={async () => {
                  if (!newCampaignName.trim()) {
                    alert("Por favor, insira um nome para a campanha");
                    return;
                  }

                  const campaign = await createCampaign(
                    newCampaignName,
                    newCampaignDelay,
                    selectedTemplates
                  );

                  if (campaign) {
                    setIsNewCampaignModalOpen(false);
                    setNewCampaignName("");
                    setNewCampaignDelay(30000);
                    setSelectedTemplates([]);
                    // Opcional: mostrar toast de sucesso
                  } else {
                    alert("Erro ao criar campanha");
                  }
                }}
                className="flex-1 min-w-0"
                disabled={!newCampaignName.trim() || isCreatingCampaign}
              >
                {isCreatingCampaign ? (
                  <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <Plus className="mr-2 h-4 w-4" />
                )}
                {isCreatingCampaign ? "Criando..." : "Criar Campanha"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Modal para Mensagens do Template */}
      <Dialog
        open={isTemplateMessagesModalOpen}
        onOpenChange={setIsTemplateMessagesModalOpen}
      >
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <MessageCircle className="h-5 w-5" />
              Mensagens do Template: {selectedTemplate?.name}
            </DialogTitle>
            <DialogDescription>
              Gerencie as mensagens deste template
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            {/* Adicionar nova mensagem */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <Label htmlFor="new-message">Nova Mensagem</Label>
                <div className="relative variables-dropdown">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      setShowVariablesDropdown(!showVariablesDropdown)
                    }
                    className="flex items-center gap-2"
                  >
                    <span className="text-blue-600">📝</span>
                    Variáveis
                  </Button>

                  {showVariablesDropdown && (
                    <div className="absolute right-0 top-full mt-2 w-80 bg-white border border-gray-200 rounded-lg shadow-lg z-50 max-h-60 overflow-y-auto">
                      <div className="p-3 border-b border-gray-100">
                        <h4 className="text-sm font-medium text-gray-900">
                          Variáveis Disponíveis
                        </h4>
                        <p className="text-xs text-gray-500 mt-1">
                          Clique para inserir no texto
                        </p>
                      </div>
                      <div className="p-2 space-y-1">
                        {availableVariables.map((variable) => (
                          <button
                            key={variable.key}
                            onClick={() => insertVariable(variable.key)}
                            className="w-full text-left p-2 hover:bg-blue-50 rounded-md transition-colors"
                          >
                            <div className="flex items-center justify-between">
                              <div>
                                <span className="text-sm font-medium text-blue-600">
                                  {variable.key}
                                </span>
                                <p className="text-xs text-gray-500">
                                  {variable.description}
                                </p>
                              </div>
                              <span className="text-xs text-gray-400">
                                {variable.label}
                              </span>
                            </div>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              <div className="space-y-2">
                <Textarea
                  id="new-message"
                  placeholder="Digite sua mensagem... Use variáveis como {{nome}}, {{telefone}}, etc."
                  value={newMessageText}
                  onChange={(e) => setNewMessageText(e.target.value)}
                  rows={4}
                  className="w-full"
                />
              </div>

              <div className="flex gap-2">
                <Button
                  onClick={async () => {
                    if (newMessageText.trim() && selectedTemplate) {
                      await addMessageToTemplate(
                        selectedTemplate.id,
                        newMessageText
                      );
                      setNewMessageText("");
                    }
                  }}
                  disabled={!newMessageText.trim() || isAddingMessage}
                  className="flex-1"
                >
                  {isAddingMessage ? (
                    <RefreshCw className="h-4 w-4 animate-spin mr-2" />
                  ) : (
                    <Plus className="h-4 w-4 mr-2" />
                  )}
                  Adicionar Mensagem
                </Button>
              </div>

              {/* Uploads */}
              {/* Uploads */}
              <div className="grid grid-cols-2 gap-4">
                {/* Imagem */}
                <div>
                  <Label htmlFor="image-upload">Imagem</Label>
                  <Input
                    id="upload-image"
                    type="file"
                    accept="image/*"
                    ref={imageInputRef}
                    disabled={isUploadingImage}
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) handleFileUpload(file, "image", imageInputRef);
                    }}
                  />
                  {isUploadingImage && (
                    <div className="flex items-center gap-2 mt-2 text-sm text-muted-foreground">
                      <RefreshCw className="h-4 w-4 animate-spin" />
                      <span>Enviando imagem...</span>
                    </div>
                  )}
                </div>

                {/* Vídeo */}
                <div>
                  <Label htmlFor="video-upload">Vídeo</Label>
                  <Input
                    id="upload-video"
                    type="file"
                    accept="video/*"
                    ref={videoInputRef}
                    disabled={isUploadingVideo}
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) handleFileUpload(file, "video", videoInputRef);
                    }}
                  />
                  {isUploadingVideo && (
                    <div className="flex items-center gap-2 mt-2 text-sm text-muted-foreground">
                      <RefreshCw className="h-4 w-4 animate-spin" />
                      <span>Enviando vídeo...</span>
                    </div>
                  )}
                </div>

                {/* Áudio */}
                <div>
                  <Label htmlFor="audio-upload">Áudio</Label>
                  <Input
                    id="upload-audio"
                    type="file"
                    accept="audio/*"
                    ref={audioInputRef}
                    disabled={isUploadingAudio || isUploadingRecordedAudio}
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) handleFileUpload(file, "audio", audioInputRef);
                    }}
                  />
                  {(isUploadingAudio || isUploadingRecordedAudio) && (
                    <div className="flex items-center gap-2 mt-2 text-sm text-muted-foreground">
                      <RefreshCw className="h-4 w-4 animate-spin" />
                      <span>
                        {isUploadingRecordedAudio
                          ? "Enviando áudio gravado..."
                          : "Enviando áudio..."}
                      </span>
                    </div>
                  )}

                  {/* Gravação manual */}
                  <div className="mt-2 flex gap-2">
                    {!isRecording ? (
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={isUploadingRecordedAudio || isUploadingAudio}
                        onClick={async () => {
                          if (!selectedTemplate) return;
                          try {
                            const stream =
                              await navigator.mediaDevices.getUserMedia({
                                audio: true,
                              });
                            const recorder = new MediaRecorder(stream);
                            setAudioChunks([]);
                            recorder.ondataavailable = (event) => {
                              if (event.data.size > 0) {
                                setAudioChunks((prev) => [...prev, event.data]);
                              }
                            };
                            recorder.start();
                            setMediaRecorder(recorder);
                            setIsRecording(true);
                          } catch (err) {
                            console.error("Erro ao iniciar gravação:", err);
                            alert("Erro ao acessar o microfone");
                          }
                        }}
                      >
                        🎙️ Iniciar Gravação
                      </Button>
                    ) : (
                      <Button
                        size="sm"
                        variant="destructive"
                        disabled={isUploadingRecordedAudio}
                        onClick={async () => {
                          if (!mediaRecorder || !selectedTemplate) return;

                          console.log("⏹ Parando gravação...");
                          const chunks: BlobPart[] = [];

                          // Crie uma nova promessa para aguardar o último `dataavailable`
                          const finalBlob = await new Promise<Blob>(
                            (resolve) => {
                              mediaRecorder.ondataavailable = (event) => {
                                console.log("📥 ondataavailable:", event.data);
                                if (event.data.size > 0) {
                                  chunks.push(event.data);
                                }
                              };

                              mediaRecorder.onstop = () => {
                                console.log("✅ Evento onstop disparado");
                                const blob = new Blob(chunks, {
                                  type: "audio/webm",
                                });
                                resolve(blob);
                              };

                              mediaRecorder.stop();
                              console.log("🛑 Chamado mediaRecorder.stop()");
                            }
                          );

                          console.log("🎧 Blob de áudio gerado:", finalBlob);
                          console.log("📦 Tamanho do blob:", finalBlob.size);

                          if (finalBlob.size === 0) {
                            toast.error("⚠️ Nenhum áudio foi gravado.");
                            return;
                          }

                          const file = new File([finalBlob], "gravacao.webm", {
                            type: "audio/webm",
                          });

                          const formData = new FormData();
                          formData.append("file", file);
                          formData.append("type", "audio");

                          console.log("📤 Enviando formData:", {
                            name: file.name,
                            size: file.size,
                            type: file.type,
                          });

                          setIsUploadingRecordedAudio(true);
                          try {
                            const res = await fetch(
                              `/api/templates/${selectedTemplate.id}/messages`,
                              { method: "POST", body: formData }
                            );
                            const data = await res.json();
                            console.log("📥 Resposta do backend:", data);

                            if (data.status) {
                              toast.success("🎙️ Áudio gravado com sucesso!");
                              // Recarrega mensagens até aparecer na lista
                              await loadTemplateMessages(selectedTemplate.id);
                              // Recarregar lista de templates para atualizar contagem
                              await loadTemplates();
                            } else {
                              toast.error(
                                data?.error || "Erro ao salvar o áudio"
                              );
                            }
                          } catch (err) {
                            console.error("❌ Erro upload áudio:", err);
                            toast.error("Falha no upload do áudio");
                          } finally {
                            setIsUploadingRecordedAudio(false);
                          }

                          mediaRecorder.stream
                            .getTracks()
                            .forEach((t) => t.stop());
                          setIsRecording(false);
                          setMediaRecorder(null);
                        }}
                      >
                        {isUploadingRecordedAudio ? (
                          <>
                            <RefreshCw className="h-4 w-4 animate-spin mr-2" />
                            Enviando...
                          </>
                        ) : (
                          "⏹ Parar Gravação"
                        )}
                      </Button>
                    )}
                  </div>
                </div>

                {/* Documento */}
                <div>
                  <Label htmlFor="document-upload">Documento (PDF)</Label>
                  <Input
                    id="upload-document"
                    type="file"
                    accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx"
                    ref={documentInputRef}
                    disabled={isUploadingDocument}
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file)
                        handleFileUpload(file, "document", documentInputRef);
                    }}
                  />
                  {isUploadingDocument && (
                    <div className="flex items-center gap-2 mt-2 text-sm text-muted-foreground">
                      <RefreshCw className="h-4 w-4 animate-spin" />
                      <span>Enviando documento...</span>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Lista de mensagens */}
            <div className="space-y-2">
              <Label>Mensagens do Template</Label>
              <div className="space-y-2 max-h-60 overflow-y-auto">
                {isLoadingMessages ? (
                  <div className="flex flex-col items-center justify-center py-8">
                    <RefreshCw className="h-6 w-6 animate-spin text-muted-foreground mb-2" />
                    <p className="text-sm text-muted-foreground">
                      Carregando mensagens...
                    </p>
                  </div>
                ) : templateMessages.length === 0 ? (
                  <p className="text-sm text-muted-foreground text-center py-4">
                    Nenhuma mensagem criada ainda
                  </p>
                ) : (
                  templateMessages.map((message, index) => (
                    <div
                      key={message.id}
                      className="border rounded-lg p-3 bg-muted/50"
                    >
                      {editingMessageId === message.id ? (
                        // Modo de edição
                        <div className="space-y-3">
                          <div className="flex items-center gap-2 mb-1">
                            <Badge variant="outline" className="text-xs">
                              #{index + 1}
                            </Badge>
                            <span className="text-xs text-muted-foreground">
                              Editando mensagem
                            </span>
                          </div>
                          <Textarea
                            value={editingMessageText}
                            onChange={(e) =>
                              setEditingMessageText(e.target.value)
                            }
                            rows={4}
                            className="w-full"
                            placeholder="Digite sua mensagem..."
                          />

                          <div className="flex gap-2">
                            <Button
                              size="sm"
                              onClick={async () => {
                                if (
                                  selectedTemplate &&
                                  editingMessageText.trim()
                                ) {
                                  await updateMessageFromTemplate(
                                    selectedTemplate.id,
                                    message.id,
                                    editingMessageText
                                  );
                                }
                              }}
                              disabled={
                                !editingMessageText.trim() || isUpdatingMessage
                              }
                            >
                              {isUpdatingMessage ? (
                                <>
                                  <RefreshCw className="h-3 w-3 mr-1 animate-spin" />
                                  Salvando...
                                </>
                              ) : (
                                <>
                                  <Save className="h-3 w-3 mr-1" />
                                  Salvar
                                </>
                              )}
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={cancelEditing}
                              disabled={isUpdatingMessage}
                            >
                              Cancelar
                            </Button>
                          </div>
                        </div>
                      ) : (
                        // Modo de visualização
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-2">
                              <Badge variant="outline" className="text-xs">
                                #{index + 1}
                              </Badge>
                              <span className="text-xs text-muted-foreground">
                                {new Date(message.createdAt).toLocaleString()}
                              </span>
                              {/* Badge indicando tipo de mídia quando não há texto */}
                              {message.audioUrl && !message.text && (
                                <Badge variant="secondary" className="text-xs">
                                  🎙️ Áudio
                                </Badge>
                              )}
                              {message.imageUrl && !message.text && (
                                <Badge variant="secondary" className="text-xs">
                                  🖼️ Imagem
                                </Badge>
                              )}
                              {message.videoUrl && !message.text && (
                                <Badge variant="secondary" className="text-xs">
                                  🎥 Vídeo
                                </Badge>
                              )}
                              {message.documentUrl && !message.text && (
                                <Badge variant="secondary" className="text-xs">
                                  📄 Documento
                                </Badge>
                              )}
                            </div>

                            {message.text && (
                              <div className="text-sm mb-3">
                                {renderTextWithVariables(message.text)}
                              </div>
                            )}

                            <div className="flex flex-col gap-2 mt-2">
                              {message.imageUrl && (
                                <div className="flex flex-col gap-1">
                                  <Badge
                                    variant="secondary"
                                    className="text-xs w-fit"
                                  >
                                    🖼️ Imagem
                                  </Badge>
                                  <img
                                    src={message.imageUrl}
                                    className="h-32 rounded border"
                                    alt="Imagem da mensagem"
                                  />
                                </div>
                              )}
                              {message.videoUrl && (
                                <div className="flex flex-col gap-1">
                                  <Badge
                                    variant="secondary"
                                    className="text-xs w-fit"
                                  >
                                    🎥 Vídeo
                                  </Badge>
                                  <video
                                    src={message.videoUrl}
                                    controls
                                    className="h-32 rounded border"
                                  />
                                </div>
                              )}
                              {message.audioUrl && (
                                <div className="flex flex-col gap-2">
                                  <Badge
                                    variant="secondary"
                                    className="text-xs w-fit"
                                  >
                                    🎙️ Áudio
                                  </Badge>
                                  <div className="bg-gray-50 rounded-lg p-3 border">
                                    <audio
                                      src={message.audioUrl}
                                      controls
                                      className="w-full"
                                    />
                                  </div>
                                  <a
                                    href={message.audioUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="text-xs text-blue-500 underline hover:text-blue-700 w-fit"
                                  >
                                    🔗 Abrir áudio em nova aba
                                  </a>
                                </div>
                              )}
                              {message.documentUrl && (
                                <div className="flex flex-col gap-1">
                                  <Badge
                                    variant="secondary"
                                    className="text-xs w-fit"
                                  >
                                    📄 Documento
                                  </Badge>
                                  <a
                                    href={message.documentUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="text-sm text-blue-500 underline hover:text-blue-700 w-fit"
                                  >
                                    📄 Abrir Documento
                                  </a>
                                </div>
                              )}
                            </div>
                          </div>

                          <div className="flex gap-1 ml-2">
                            {/* Botão de editar - só aparece se tiver texto */}
                            {message.text && (
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => startEditingMessage(message)}
                                title="Editar mensagem"
                                disabled={
                                  deletingMessageId === message.id ||
                                  isUpdatingMessage ||
                                  isLoadingMessages
                                }
                              >
                                <Pencil className="h-3 w-3" />
                              </Button>
                            )}
                            {/* Botão de deletar - sempre visível */}
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={async () => {
                                if (
                                  confirm(
                                    "Tem certeza que deseja deletar esta mensagem?"
                                  ) &&
                                  selectedTemplate
                                ) {
                                  await deleteMessageFromTemplate(
                                    selectedTemplate.id,
                                    message.id
                                  );
                                }
                              }}
                              title="Deletar mensagem"
                              disabled={
                                deletingMessageId === message.id ||
                                isLoadingMessages
                              }
                            >
                              {deletingMessageId === message.id ? (
                                <RefreshCw className="h-3 w-3 animate-spin" />
                              ) : (
                                <Trash2 className="h-3 w-3" />
                              )}
                            </Button>
                          </div>
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="flex justify-end">
              <Button
                onClick={() => {
                  setIsTemplateMessagesModalOpen(false);
                  setSelectedTemplate(null);
                  setTemplateMessages([]);
                  setNewMessageText("");
                  setEditingMessageId(null);
                  setEditingMessageText("");
                  setIsUpdatingMessage(false);
                  setDeletingMessageId(null);
                }}
              >
                Fechar
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Modal de Confirmação de Deleção de Sessão */}
      <AlertDialog
        open={isDeleteSessionModalOpen}
        onOpenChange={setIsDeleteSessionModalOpen}
      >
        <AlertDialogContent className="sm:max-w-md">
          <AlertDialogHeader>
            <div className="flex items-center gap-3 mb-2">
              <div className="p-2 rounded-full bg-red-100 dark:bg-red-900/20">
                <Trash2 className="h-5 w-5 text-red-600 dark:text-red-400" />
              </div>
              <AlertDialogTitle className="text-xl font-bold">
                Deletar Sessão WhatsApp?
              </AlertDialogTitle>
            </div>
            <AlertDialogDescription asChild>
              <div className="text-base pt-2 space-y-4">
                {sessionToDelete && (
                  <>
                    <p className="mb-2">
                      Tem certeza que deseja deletar a sessão{" "}
                      <span className="font-semibold text-gray-900 dark:text-gray-100">
                        "{sessionToDelete.sessionName}"
                      </span>
                      ?
                    </p>
                    <div className="mt-4 p-3 bg-amber-50 dark:bg-amber-900/20 rounded-lg border border-amber-200 dark:border-amber-800">
                      <p className="text-sm text-amber-800 dark:text-amber-200">
                        ⚠️ <strong>Atenção:</strong> Esta ação não pode ser
                        desfeita. Todos os dados relacionados a esta sessão
                        serão perdidos.
                      </p>
                    </div>
                  </>
                )}
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="gap-2 sm:gap-0">
            <AlertDialogCancel className="mt-2 sm:mt-0">
              Cancelar
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={async () => {
                if (sessionToDelete) {
                  try {
                    const response = await fetch(
                      `/api/whatsapp/sessions/${sessionToDelete.id}/delete`,
                      {
                        method: "DELETE",
                      }
                    );

                    if (response.ok) {
                      toast.success("Sessão deletada com sucesso", {
                        description: `A sessão "${sessionToDelete.sessionName}" foi removida.`,
                        duration: 3000,
                      });
                      await loadWhatsAppSessions?.();
                    } else {
                      const data = await response.json();
                      toast.error("Erro ao deletar sessão", {
                        description:
                          data.error || "Não foi possível deletar a sessão.",
                        duration: 4000,
                      });
                    }
                  } catch (error) {
                    console.error("Erro ao deletar sessão:", error);
                    toast.error("Erro ao deletar sessão", {
                      description:
                        "Ocorreu um erro inesperado. Tente novamente.",
                      duration: 4000,
                    });
                  } finally {
                    setIsDeleteSessionModalOpen(false);
                    setSessionToDelete(null);
                  }
                }
              }}
              className="bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white shadow-md hover:shadow-red-500/50 transition-all duration-300"
            >
              <Trash2 className="mr-2 h-4 w-4" />
              Deletar Sessão
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Modal de Confirmação de Desconexão de Sessão */}
      <AlertDialog
        open={isDisconnectSessionModalOpen}
        onOpenChange={setIsDisconnectSessionModalOpen}
      >
        <AlertDialogContent className="sm:max-w-md">
          <AlertDialogHeader>
            <div className="flex items-center gap-3 mb-2">
              <div className="p-2 rounded-full bg-orange-100 dark:bg-orange-900/20">
                <Unplug className="h-5 w-5 text-orange-600 dark:text-orange-400" />
              </div>
              <AlertDialogTitle className="text-xl font-bold">
                Desconectar Sessão WhatsApp?
              </AlertDialogTitle>
            </div>
            <AlertDialogDescription asChild>
              <div className="text-base pt-2 space-y-4">
                {sessionToDisconnect && (
                  <>
                    <p className="mb-2">
                      Deseja desconectar a sessão{" "}
                      <span className="font-semibold text-gray-900 dark:text-gray-100">
                        "{sessionToDisconnect.sessionName}"
                      </span>
                      ?
                    </p>
                    <div className="mt-4 p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800">
                      <p className="text-sm text-blue-800 dark:text-blue-200">
                        ℹ️ <strong>Informação:</strong> A sessão será
                        desconectada, mas todas as conversas e mensagens serão
                        preservadas. Você poderá reconectar esta sessão
                        posteriormente.
                      </p>
                    </div>
                  </>
                )}
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="gap-2 sm:gap-0">
            <AlertDialogCancel className="mt-2 sm:mt-0">
              Cancelar
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={async () => {
                if (sessionToDisconnect) {
                  try {
                    const response = await fetch(
                      `/api/whatsapp/sessions/${sessionToDisconnect.id}/disconnect`,
                      {
                        method: "PUT",
                      }
                    );

                    if (response.ok) {
                      toast.success("Sessão desconectada com sucesso", {
                        description: `A sessão "${sessionToDisconnect.sessionName}" foi desconectada. As conversas foram preservadas.`,
                        duration: 3000,
                      });
                      await loadWhatsAppSessions?.();
                    } else {
                      const data = await response.json();
                      toast.error("Erro ao desconectar sessão", {
                        description:
                          data.error ||
                          "Não foi possível desconectar a sessão.",
                        duration: 4000,
                      });
                    }
                  } catch (error) {
                    console.error("Erro ao desconectar sessão:", error);
                    toast.error("Erro ao desconectar sessão", {
                      description:
                        "Ocorreu um erro inesperado. Tente novamente.",
                      duration: 4000,
                    });
                  } finally {
                    setIsDisconnectSessionModalOpen(false);
                    setSessionToDisconnect(null);
                  }
                }
              }}
              className="bg-gradient-to-r from-orange-500 to-orange-600 hover:from-orange-600 hover:to-orange-700 text-white shadow-md hover:shadow-orange-500/50 transition-all duration-300"
            >
              <Unplug className="mr-2 h-4 w-4" />
              Desconectar Sessão
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
