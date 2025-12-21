"use client";

import { useState, useEffect, useCallback } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import {
  CalendarIcon,
  Video,
  Plus,
  ChevronLeft,
  ChevronRight,
  MapPin,
  Phone,
  Edit,
  Trash2,
  Copy,
  Link,
  Link2Off,
  Loader2,
} from "lucide-react";
import { useSession } from "next-auth/react";
import { toast } from "sonner";

const timeSlots = [
  "06:00",
  "06:30",
  "07:00",
  "07:30",
  "08:00",
  "08:30",
  "09:00",
  "09:30",
  "10:00",
  "10:30",
  "11:00",
  "11:30",
  "12:00",
  "12:30",
  "13:00",
  "13:30",
  "14:00",
  "14:30",
  "15:00",
  "15:30",
  "16:00",
  "16:30",
  "17:00",
  "17:30",
  "18:00",
  "18:30",
  "19:00",
  "19:30",
  "20:00",
  "20:30",
  "21:00",
  "21:30",
  "22:00",
  "22:30",
  "23:00",
];

const weekDays = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];

export default function AgendaPage() {
  const { data: session } = useSession();
  const user = session?.user;
  const [appointments, setAppointments] = useState<any[]>([]);
  const [isLoadingEvents, setIsLoadingEvents] = useState(false);
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [showNewMeeting, setShowNewMeeting] = useState(false);
  const [selectedTimeSlot, setSelectedTimeSlot] = useState("");
  const [selectedAppointment, setSelectedAppointment] = useState<any>(null);
  const [viewMode, setViewMode] = useState<"week" | "day" | "month">("week");
  const [googleStatus, setGoogleStatus] = useState<{
    isConnected: boolean;
    googleEmail: string | null;
  }>({ isConnected: false, googleEmail: null });
  const [isLoading, setIsLoading] = useState(false);
  const [meetingForm, setMeetingForm] = useState({
    title: "",
    date: "",
    time: "",
    duration: "60",
    type: "meet",
    attendees: "",
    description: "",
    sendInvites: true,
    addToCalendar: true,
    reminder: true,
  });

  // Gerar dias da semana atual
  const getWeekDays = (date: Date) => {
    const week = [];
    const startOfWeek = new Date(date);
    const day = startOfWeek.getDay();
    startOfWeek.setDate(startOfWeek.getDate() - day);

    for (let i = 0; i < 7; i++) {
      const currentDay = new Date(startOfWeek);
      currentDay.setDate(startOfWeek.getDate() + i);
      week.push(currentDay);
    }
    return week;
  };

  // Gerar dias do mês atual
  const getMonthDays = (date: Date) => {
    const year = date.getFullYear();
    const month = date.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);

    const daysInMonth = lastDay.getDate();
    const startOffset = firstDay.getDay(); // Dia da semana em que começa o mês (0 = domingo)

    const totalCells = Math.ceil((daysInMonth + startOffset) / 7) * 7;
    const monthDays = [];

    // Dias do mês anterior para preencher a primeira semana
    for (let i = 0; i < startOffset; i++) {
      const prevMonthDay = new Date(year, month, -startOffset + i + 1);
      monthDays.push({ date: prevMonthDay, isCurrentMonth: false });
    }

    // Dias do mês atual
    for (let i = 1; i <= daysInMonth; i++) {
      const currentMonthDay = new Date(year, month, i);
      monthDays.push({ date: currentMonthDay, isCurrentMonth: true });
    }

    // Dias do próximo mês para completar a grade
    const remainingCells = totalCells - (startOffset + daysInMonth);
    for (let i = 1; i <= remainingCells; i++) {
      const nextMonthDay = new Date(year, month + 1, i);
      monthDays.push({ date: nextMonthDay, isCurrentMonth: false });
    }

    return monthDays;
  };

  const weekDaysArray = getWeekDays(currentDate);
  const monthDaysArray = getMonthDays(currentDate);

  const navigateWeek = (direction: "prev" | "next") => {
    const newDate = new Date(currentDate);
    newDate.setDate(currentDate.getDate() + (direction === "next" ? 7 : -7));
    setCurrentDate(newDate);
  };

  const navigateMonth = (direction: "prev" | "next") => {
    const newDate = new Date(currentDate);
    newDate.setMonth(currentDate.getMonth() + (direction === "next" ? 1 : -1));
    setCurrentDate(newDate);
  };

  const navigate = (direction: "prev" | "next") => {
    if (viewMode === "month") {
      navigateMonth(direction);
    } else {
      navigateWeek(direction);
    }
    // Recarregar eventos após navegar
    setTimeout(() => fetchGoogleEvents(), 100);
  };

  const isToday = (date: Date) => {
    const today = new Date();
    return date.toDateString() === today.toDateString();
  };

  const getAppointmentsForDate = (date: Date) => {
    const dateStr = date.toISOString().split("T")[0];
    const filtered = appointments.filter((apt) => apt.date === dateStr);
    console.log(`Eventos para ${dateStr}:`, filtered.length, filtered);
    return filtered;
  };

  const getAppointmentsForTimeSlot = (date: Date, time: string) => {
    const dateStr = date.toISOString().split("T")[0];
    const filtered = appointments.filter(
      (apt) => apt.date === dateStr && apt.time === time
    );
    console.log(`Eventos para ${dateStr} ${time}:`, filtered.length, filtered);
    return filtered;
  };

  const createQuickMeeting = (date: Date, time: string) => {
    setSelectedDate(date);
    setSelectedTimeSlot(time);
    setMeetingForm({
      ...meetingForm,
      date: date.toISOString().split("T")[0],
      time: time,
    });
    setShowNewMeeting(true);
  };

  // Verificar status da conexão com Google e buscar eventos
  useEffect(() => {
    console.log("=== DEBUG USEEFFECT ===");
    console.log("user?.email:", user?.email);

    if (user?.email) {
      console.log("Chamando checkGoogleStatus");
      checkGoogleStatus();
    }

    // Verificar parâmetros da URL para mensagens de sucesso/erro
    const urlParams = new URLSearchParams(window.location.search);
    const success = urlParams.get('success');
    const error = urlParams.get('error');
    
    if (success === 'google_connected') {
      toast.success('Google Calendar conectado com sucesso!', {
        description: 'Agora você pode criar e gerenciar eventos.',
      });
      // Limpar parâmetros da URL
      window.history.replaceState({}, document.title, window.location.pathname);
      // Recarregar status
      if (user?.email) {
        checkGoogleStatus();
      }
    }
    
    if (error) {
      let errorMessage = 'Erro ao conectar Google Calendar';
      switch (error) {
        case 'auth_failed':
          errorMessage = 'Falha na autenticação com Google';
          break;
        case 'no_code':
          errorMessage = 'Código de autorização não fornecido';
          break;
        case 'invalid_tokens':
          errorMessage = 'Tokens inválidos recebidos do Google';
          break;
        case 'user_not_found':
          errorMessage = 'Usuário não encontrado no sistema';
          break;
        case 'auth_error':
          errorMessage = 'Erro durante a autenticação';
          break;
      }
      toast.error(errorMessage, {
        description: 'Tente conectar novamente.',
      });
      // Limpar parâmetros da URL
      window.history.replaceState({}, document.title, window.location.pathname);
    }
  }, [user]);

  // Buscar eventos quando o status do Google mudar ou quando a data mudar
  useEffect(() => {
    console.log("=== DEBUG USEEFFECT GOOGLE STATUS ===");
    console.log("googleStatus.isConnected:", googleStatus.isConnected);

    if (user?.email && googleStatus.isConnected) {
      console.log("Chamando fetchGoogleEvents");
      fetchGoogleEvents();
    }
  }, [user, googleStatus.isConnected, currentDate]);

  // Monitorar mudanças nos appointments
  useEffect(() => {
    console.log("=== APPOINTMENTS MUDOU ===");
    console.log("Total de appointments:", appointments.length);
    console.log("Appointments:", appointments);
  }, [appointments]);

  // Buscar eventos do Google Calendar
  const fetchGoogleEvents = async () => {
    console.log("=== DEBUG FETCH EVENTS ===");
    console.log("user?.email:", user?.email);
    console.log("googleStatus.isConnected:", googleStatus.isConnected);

    if (!user?.email || !googleStatus.isConnected) {
      console.log("Retornando: usuário não conectado ou email não disponível");
      return;
    }

    setIsLoadingEvents(true);
    try {
      // Calcular período de busca (semana atual)
      const startOfWeek = new Date(currentDate);
      startOfWeek.setDate(currentDate.getDate() - currentDate.getDay());
      startOfWeek.setHours(0, 0, 0, 0);

      const endOfWeek = new Date(startOfWeek);
      endOfWeek.setDate(startOfWeek.getDate() + 7);
      endOfWeek.setHours(23, 59, 59, 999);

      const url = `/api/google/get-events?email=${
        user.email
      }&startDate=${startOfWeek.toISOString()}&endDate=${endOfWeek.toISOString()}`;
      console.log("URL da requisição:", url);

      const response = await fetch(url);
      console.log("Status da resposta:", response.status);

      if (response.ok) {
        const data = await response.json();
        console.log("Dados recebidos:", data);
        setAppointments(data.events || []);
        console.log("Eventos carregados:", data.events);
        console.log("Total de eventos no estado:", data.events?.length || 0);
        if (data.events && data.events.length > 0) {
          console.log("Exemplo de evento:", data.events[0]);
          console.log("Data do primeiro evento:", data.events[0].date);
          console.log("Hora do primeiro evento:", data.events[0].time);
        }
      } else {
        const errorData = await response.json();
        console.error("Erro ao buscar eventos:", response.status, errorData);
      }
    } catch (error) {
      console.error("Erro ao buscar eventos do Google Calendar:", error);
    } finally {
      setIsLoadingEvents(false);
    }
  };

  const checkGoogleStatus = async () => {
    try {
      const response = await fetch(`/api/google/status?email=${user?.email}`);
      const data = await response.json();
      setGoogleStatus({
        isConnected: data.isConnected,
        googleEmail: data.googleEmail,
      });
    } catch (error) {
      console.error("Erro ao verificar status do Google:", error);
    }
  };

  const createGoogleEvent = async () => {
    if (!user?.email || !googleStatus.isConnected) {
      toast.error("Conecte sua conta Google primeiro", {
        description: "É necessário conectar o Google Calendar para criar reuniões.",
      });
      return;
    }

    setIsLoading(true);
    try {
      // Detecção automática do formato da data
      let day, month, year;
      let dateValue = meetingForm.date;

      console.log("=== DEBUG DA DATA ===");
      console.log("Tipo de meetingForm.date:", typeof meetingForm.date);
      console.log("Valor original:", meetingForm.date);
      console.log("Valor de selectedDate:", selectedDate);
      console.log(
        'Valor de selectedDate.toISOString().split("T")[0]:',
        selectedDate.toISOString().split("T")[0]
      );

      // Se meetingForm.date estiver vazio, use selectedDate
      if (!dateValue || dateValue === "") {
        dateValue = selectedDate.toISOString().split("T")[0];
        console.log("Usando selectedDate como fallback:", dateValue);
      }

      if (typeof dateValue === "string") {
        console.log("Data é string, verificando formato...");
        // Verifica se é formato ISO (YYYY-MM-DD)
        if (dateValue.includes("-") && dateValue.split("-").length === 3) {
          [year, month, day] = dateValue.split("-");
          console.log("Processado como ISO:", { day, month, year });
        } else if (dateValue.includes("/")) {
          console.log(
            "Data contém /, processando como formato brasileiro/americano..."
          );
          // Formato brasileiro ou americano
          const cleanDate = dateValue.replace(/\s/g, "");
          const parts = cleanDate.split("/");
          console.log("Valor limpo:", cleanDate);
          console.log("Parts:", parts);
          if (parts.length === 3) {
            if (parseInt(parts[0], 10) > 12) {
              [day, month, year] = parts;
            } else if (parseInt(parts[1], 10) > 12) {
              [month, day, year] = parts;
            } else {
              [day, month, year] = parts;
            }
            console.log("Processado como string:", { day, month, year });
          }
        } else {
          console.log("Data não contém - nem /, formato desconhecido");
        }
      } else {
        console.log("Data não é string, tipo:", typeof dateValue);
      }

      console.log("Valores finais:", { day, month, year });
      if (!day || !month || !year) {
        console.log("FALHA: Valores undefined:", { day, month, year });
        console.log("=== FIM DEBUG DA DATA ===");
        toast.error("Data inválida!", {
          description: "Por favor, preencha a data corretamente.",
        });
        setIsLoading(false);
        return;
      }
      console.log("=== FIM DEBUG DA DATA ===");

      console.log("=== DEBUG DO HORÁRIO ===");
      console.log("meetingForm.time:", meetingForm.time);
      console.log("selectedTimeSlot:", selectedTimeSlot);

      // Se meetingForm.time estiver vazio, use selectedTimeSlot
      let timeToProcess = meetingForm.time;
      if (!timeToProcess || timeToProcess === "") {
        timeToProcess = selectedTimeSlot;
        console.log("Usando selectedTimeSlot como fallback:", timeToProcess);
      }

      let [time, period] = timeToProcess.split(" ");
      let [hourStr, minuteStr] = time.split(":").map((s) => s.trim());
      let hour = parseInt(hourStr, 10);
      let minute = parseInt(minuteStr, 10);

      console.log("Time split:", { time, period });
      console.log("Hour/Minute:", { hourStr, minuteStr, hour, minute });

      if (period && period.toUpperCase() === "PM" && hour < 12) hour += 12;
      if (period && period.toUpperCase() === "AM" && hour === 12) hour = 0;

      console.log("Hour/Minute após ajuste AM/PM:", { hour, minute });

      // Criar data no fuso horário local (Brasil)
      const isoDate = `${year}-${month.padStart(2, "0")}-${day.padStart(
        2,
        "0"
      )}T${hour.toString().padStart(2, "0")}:${minute
        .toString()
        .padStart(2, "0")}:00`;
      console.log("ISO Date criado:", isoDate);

      // Criar data no fuso horário local
      const startDateTime = new Date(isoDate);
      const endDateTime = new Date(
        startDateTime.getTime() + parseInt(meetingForm.duration) * 60000
      );

      // Verificar se as datas são válidas
      if (isNaN(startDateTime.getTime()) || isNaN(endDateTime.getTime())) {
        console.log("FALHA: Datas inválidas após criação");
        toast.error("Data/hora inválida!", {
          description: "Por favor, preencha a data e hora corretamente.",
        });
        setIsLoading(false);
        return;
      }

      // Usar as datas diretamente sem ajuste de fuso horário
      const startISO = startDateTime.toISOString();
      const endISO = endDateTime.toISOString();

      console.log("startISO:", startISO);
      console.log("endISO:", endISO);

      console.log("startDateTime:", startDateTime);
      console.log("endDateTime:", endDateTime);
      console.log("=== FIM DEBUG DO HORÁRIO ===");

      const eventData = {
        title: meetingForm.title,
        description: meetingForm.description,
        start: startISO,
        end: endISO,
        attendees: meetingForm.attendees
          .split(",")
          .map((email) => email.trim())
          .filter((email) => email),
        userEmail: user.email,
      };

      const response = await fetch("/api/google/create-event", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(eventData),
      });

      const result = await response.json();

      if (result.success) {
        toast.success("Evento criado com sucesso!", {
          description: "O evento foi adicionado ao seu Google Calendar.",
        });
        setShowNewMeeting(false);
        setMeetingForm({
          title: "",
          date: "",
          time: "",
          duration: "60",
          type: "meet",
          attendees: "",
          description: "",
          sendInvites: true,
          addToCalendar: true,
          reminder: true,
        });
        // Recarregar eventos após criar um novo
        fetchGoogleEvents();
      } else {
        toast.error("Erro ao criar evento", {
          description: result.error || "Ocorreu um erro ao criar o evento no Google Calendar.",
        });
      }
    } catch (error) {
      console.error("Erro ao criar evento:", error);
      toast.error("Erro ao criar evento", {
        description: "Não foi possível criar o evento no Google Calendar. Tente novamente.",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const generateMeetLink = () => {
    const randomId = Math.random().toString(36).substring(2, 15);
    return `https://meet.google.com/${randomId}`;
  };

  const disconnectGoogle = async () => {
    // Usar toast para confirmação seria melhor, mas manteremos o confirm por enquanto
    // ou podemos criar um modal de confirmação mais elegante depois
    if (
      !confirm(
        "Tem certeza que deseja desconectar sua conta Google? Isso impedirá o acesso ao Google Calendar."
      )
    ) {
      return;
    }

    setIsLoading(true);
    try {
      const response = await fetch("/api/google/disconnect", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
      });

      const result = await response.json();

      if (result.success) {
        // Atualizar o status local
        setGoogleStatus({ isConnected: false, googleEmail: null });
        // Limpar eventos
        setAppointments([]);
        toast.success("Conta Google desconectada", {
          description: "Você foi desconectado do Google Calendar.",
        });
      } else {
        toast.error("Erro ao desconectar", {
          description: result.error || "Não foi possível desconectar a conta Google.",
        });
      }
    } catch (error) {
      console.error("Erro ao desconectar Google:", error);
      toast.error("Erro ao desconectar conta Google", {
        description: "Ocorreu um erro ao desconectar. Tente novamente.",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const openMeetLink = (meetLink: string) => {
    if (meetLink) {
      window.open(meetLink, "_blank");
    }
  };

  const copyMeetLink = async (meetLink: string) => {
    try {
      await navigator.clipboard.writeText(meetLink);
      toast.success("Link copiado!", {
        description: "O link do Google Meet foi copiado para a área de transferência.",
      });
    } catch (error) {
      console.error("Erro ao copiar link:", error);
      toast.error("Erro ao copiar link", {
        description: "Não foi possível copiar o link. Tente novamente.",
      });
    }
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case "meet":
        return <Video className="h-4 w-4 text-blue-600" />;
      case "call":
        return <Phone className="h-4 w-4 text-green-600" />;
      case "presential":
        return <MapPin className="h-4 w-4 text-purple-600" />;
      default:
        return <CalendarIcon className="h-4 w-4" />;
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "confirmed":
        return (
          <Badge className="bg-green-100 text-green-800">Confirmado</Badge>
        );
      case "pending":
        return (
          <Badge className="bg-yellow-100 text-yellow-800">Pendente</Badge>
        );
      case "completed":
        return <Badge className="bg-blue-100 text-blue-800">Concluído</Badge>;
      default:
        return <Badge variant="secondary">{status}</Badge>;
    }
  };

  return (
    <div className="flex-1 space-y-8 p-6 pt-6 bg-gray-50 min-h-screen">
      {/* Header Section */}
      <div className="flex items-center justify-between space-y-2 relative">
        <div className="relative z-10">
          <div className="absolute -inset-4 bg-gradient-to-r from-purple-600/10 to-pink-600/10 rounded-3xl blur-2xl -z-10"></div>
          <h2 className="text-5xl font-bold tracking-tight bg-gradient-to-r from-purple-600 via-pink-600 to-purple-600 bg-clip-text text-transparent animate-gradient">
            Agenda Google Meet
          </h2>
          <p className="text-gray-600 mt-3 text-lg font-medium">
            Gerencie reuniões com integração completa
          </p>
        </div>
        <div className="flex items-center space-x-4">
          {/* Status do Google */}
          <div className="flex items-center space-x-2">
            {googleStatus.isConnected ? (
              <div className="flex items-center space-x-2 bg-gradient-to-r from-green-50 to-emerald-50 px-4 py-2 rounded-xl border border-green-200/50 shadow-sm">
                <div className="p-1.5 rounded-lg bg-gradient-to-br from-green-500 to-emerald-500">
                  <Link className="h-3.5 w-3.5 text-white" />
                </div>
                <span className="text-sm font-semibold text-green-800">
                  {googleStatus.googleEmail}
                </span>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={disconnectGoogle}
                  disabled={isLoading}
                  className="h-7 w-7 p-0 text-red-600 hover:text-red-700 hover:bg-red-50 rounded-lg transition-all"
                  title="Desconectar Google"
                >
                  {isLoading ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Link2Off className="h-3.5 w-3.5" />
                  )}
                </Button>
              </div>
            ) : (
              <a href="/api/google/login">
                <Button 
                  variant="outline" 
                  size="sm"
                  className="bg-white/80 backdrop-blur-sm border-purple-200/50 hover:border-purple-400 shadow-sm rounded-xl font-semibold"
                >
                  <Link2Off className="mr-2 h-4 w-4" />
                  Conectar Google
                </Button>
              </a>
            )}
          </div>

          <div className="flex items-center space-x-2">
            <div className="flex items-center space-x-1 bg-white/80 backdrop-blur-sm rounded-xl border border-purple-100/50 shadow-lg p-1.5">
              <Button
                variant={viewMode === "month" ? "default" : "ghost"}
                size="sm"
                onClick={() => setViewMode("month")}
                className={viewMode === "month" ? "bg-gradient-to-r from-purple-600 to-pink-600 text-white shadow-lg hover:shadow-purple-500/50" : "hover:bg-purple-50"}
              >
                Mês
              </Button>
              <Button
                variant={viewMode === "week" ? "default" : "ghost"}
                size="sm"
                onClick={() => setViewMode("week")}
                className={viewMode === "week" ? "bg-gradient-to-r from-purple-600 to-pink-600 text-white shadow-lg hover:shadow-purple-500/50" : "hover:bg-purple-50"}
              >
                Semana
              </Button>
              <Button
                variant={viewMode === "day" ? "default" : "ghost"}
                size="sm"
                onClick={() => setViewMode("day")}
                className={viewMode === "day" ? "bg-gradient-to-r from-purple-600 to-pink-600 text-white shadow-lg hover:shadow-purple-500/50" : "hover:bg-purple-50"}
              >
                Dia
              </Button>
            </div>
            <Button
              onClick={() => setShowNewMeeting(true)}
              disabled={!googleStatus.isConnected}
              className="bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white shadow-lg hover:shadow-purple-500/50 transition-all duration-300 rounded-xl font-semibold"
            >
              <Plus className="mr-2 h-4 w-4" />
              Nova Reunião
            </Button>
          </div>
        </div>
      </div>

      {/* Navegação da Semana/Mês */}
      <Card className="border-0 shadow-xl bg-white/80 backdrop-blur-xl border-purple-100/50">
        <CardHeader className="pb-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <Button
                variant="outline"
                size="sm"
                onClick={() => navigate("prev")}
                className="bg-white/80 backdrop-blur-sm border-purple-200/50 hover:border-purple-400 shadow-sm rounded-xl"
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <h3 className="text-xl font-bold bg-gradient-to-r from-purple-600 via-pink-600 to-purple-600 bg-clip-text text-transparent">
                {viewMode === "month"
                  ? currentDate.toLocaleDateString("pt-BR", {
                      month: "long",
                      year: "numeric",
                    })
                  : currentDate.toLocaleDateString("pt-BR", {
                      month: "long",
                      year: "numeric",
                    })}
              </h3>
              <Button
                variant="outline"
                size="sm"
                onClick={() => navigate("next")}
                className="bg-white/80 backdrop-blur-sm border-purple-200/50 hover:border-purple-400 shadow-sm rounded-xl"
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
              {isLoadingEvents && (
                <div className="flex items-center space-x-2 text-sm text-purple-600 font-medium">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Carregando eventos...</span>
                </div>
              )}
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setCurrentDate(new Date())}
              className="bg-white/80 backdrop-blur-sm border-purple-200/50 hover:border-purple-400 shadow-sm rounded-xl font-semibold"
            >
              Hoje
            </Button>
          </div>
        </CardHeader>
      </Card>

      {/* Visualização Mensal */}
      {viewMode === "month" && (
        <Card className="border-0 shadow-xl bg-white/80 backdrop-blur-xl border-purple-100/50 overflow-hidden">
          <CardContent className="p-0">
            <div className="grid grid-cols-7 border-b">
              {weekDays.map((day) => (
                <div key={day} className="p-4 text-center border-r">
                  <div className="text-sm font-medium text-gray-500">{day}</div>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-7">
              {monthDaysArray.map((dayObj, index) => (
                <div
                  key={index}
                  className={`min-h-[100px] p-2 border-b border-r relative ${
                    !dayObj.isCurrentMonth ? "bg-gray-50 text-gray-400" : ""
                  } ${isToday(dayObj.date) ? "bg-blue-50" : ""}`}
                  onClick={() => {
                    setSelectedDate(dayObj.date);
                    setViewMode("day");
                  }}
                >
                  <div
                    className={`text-right mb-1 ${
                      isToday(dayObj.date) ? "font-bold text-blue-600" : ""
                    }`}
                  >
                    {dayObj.date.getDate()}
                  </div>

                  {getAppointmentsForDate(dayObj.date)
                    .slice(0, 3)
                    .map((apt) => (
                      <div
                        key={apt.id}
                        className="text-xs p-1.5 mb-1 rounded-lg truncate cursor-pointer font-medium shadow-sm hover:shadow-md transition-all duration-200"
                        style={{
                          backgroundColor:
                            apt.type === "meet"
                              ? "#e9d5ff"
                              : apt.type === "call"
                              ? "#d1fae5"
                              : "#fce7f3",
                          color:
                            apt.type === "meet"
                              ? "#6b21a8"
                              : apt.type === "call"
                              ? "#065f46"
                              : "#9f1239",
                        }}
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedAppointment(apt);
                        }}
                      >
                        {apt.time} - {apt.title || apt.client}
                      </div>
                    ))}

                  {getAppointmentsForDate(dayObj.date).length > 3 && (
                    <div className="text-xs text-center text-gray-500 mt-1">
                      +{getAppointmentsForDate(dayObj.date).length - 3} mais
                    </div>
                  )}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Calendário Semanal */}
      {viewMode === "week" && (
        <Card className="border-0 shadow-xl bg-white/80 backdrop-blur-xl border-purple-100/50 overflow-hidden">
          <CardContent className="p-0">
            <div className="grid grid-cols-8 border-b">
              <div className="p-4 border-r bg-gray-50">
                <span className="text-sm font-medium text-gray-500">
                  Horário
                </span>
              </div>
              {weekDaysArray.map((day, index) => (
                <div
                  key={day.toISOString()}
                  className={`p-4 text-center border-r ${
                    isToday(day) ? "bg-blue-50" : ""
                  }`}
                >
                  <div className="text-sm font-medium text-gray-500">
                    {weekDays[index]}
                  </div>
                  <div
                    className={`text-lg font-semibold ${
                      isToday(day) ? "text-blue-600" : ""
                    }`}
                  >
                    {day.getDate()}
                  </div>
                </div>
              ))}
            </div>

            <div className="max-h-[600px] overflow-y-auto">
              {timeSlots.map((time) => (
                <div
                  key={time}
                  className="grid grid-cols-8 border-b hover:bg-gray-50"
                >
                  <div className="p-3 border-r bg-gradient-to-br from-purple-50/50 to-pink-50/50 text-sm font-semibold text-gray-700 border-purple-100/50">
                    {time}
                  </div>
                  {weekDaysArray.map((day) => {
                    const dayAppointments = getAppointmentsForTimeSlot(
                      day,
                      time
                    );
                    return (
                      <div
                        key={`${day.toISOString()}-${time}`}
                        className="p-1 border-r min-h-[60px] cursor-pointer hover:bg-purple-50/50 transition-colors"
                        onClick={() => createQuickMeeting(day, time)}
                      >
                        {dayAppointments.map((appointment) => (
                          <div
                            key={appointment.id}
                            className="bg-gradient-to-r from-purple-600 to-pink-600 text-white text-xs p-2 rounded-lg mb-1 cursor-pointer hover:from-purple-700 hover:to-pink-700 shadow-md hover:shadow-lg transition-all duration-300 transform hover:scale-[1.02]"
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedAppointment(appointment);
                            }}
                          >
                            <div className="flex items-center space-x-1.5">
                              {getTypeIcon(appointment.type)}
                              <span className="truncate font-semibold">
                                {appointment.title || appointment.client}
                              </span>
                            </div>
                            <div className="text-xs opacity-90 mt-0.5">
                              {appointment.time}
                            </div>
                          </div>
                        ))}
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Visualização Diária */}
      {viewMode === "day" && (
        <Card className="border-0 shadow-xl bg-white/80 backdrop-blur-xl border-purple-100/50 overflow-hidden">
          <CardContent className="p-0">
            <div className="p-4 text-center border-b bg-blue-50">
              <div className="text-lg font-semibold">
                {selectedDate.toLocaleDateString("pt-BR", {
                  weekday: "long",
                  day: "numeric",
                  month: "long",
                })}
              </div>
            </div>

            <div className="max-h-[600px] overflow-y-auto">
              {timeSlots.map((time) => {
                const timeAppointments = getAppointmentsForTimeSlot(
                  selectedDate,
                  time
                );
                return (
                  <div key={time} className="flex border-b hover:bg-gray-50">
                    <div className="p-3 border-r bg-gray-50 text-sm font-medium text-gray-600 w-24">
                      {time}
                    </div>
                    <div
                      className="flex-1 p-1 min-h-[60px] cursor-pointer hover:bg-blue-50 transition-colors"
                      onClick={() => createQuickMeeting(selectedDate, time)}
                    >
                      {timeAppointments.map((appointment) => (
                        <div
                          key={appointment.id}
                          className="bg-gradient-to-r from-purple-600 to-pink-600 text-white text-sm p-3 rounded-xl mb-2 cursor-pointer hover:from-purple-700 hover:to-pink-700 shadow-md hover:shadow-lg transition-all duration-300 transform hover:scale-[1.02]"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedAppointment(appointment);
                          }}
                        >
                          <div className="flex items-center space-x-2 mb-1">
                            {getTypeIcon(appointment.type)}
                            <span className="font-semibold">{appointment.title || appointment.client}</span>
                          </div>
                          <div className="text-xs opacity-90 mt-1">
                            {appointment.description}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Modal Nova Reunião */}
      {showNewMeeting && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <Card className="w-full max-w-2xl max-h-[90vh] overflow-y-auto border-0 shadow-2xl bg-white/95 backdrop-blur-xl">
            <CardHeader className="pb-4 border-b border-purple-100/50">
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-2xl font-bold bg-gradient-to-r from-purple-600 via-pink-600 to-purple-600 bg-clip-text text-transparent">
                    Nova Reunião Google Meet
                  </CardTitle>
                  <p className="text-sm text-gray-600 mt-1">Preencha os dados da reunião</p>
                </div>
                <Button
                  variant="ghost"
                  onClick={() => setShowNewMeeting(false)}
                  className="h-8 w-8 p-0 rounded-lg hover:bg-red-50 hover:text-red-600"
                >
                  ×
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-2">
                <Label htmlFor="meeting-title">Título da Reunião</Label>
                <Input
                  id="meeting-title"
                  placeholder="Ex: Reunião com cliente"
                  value={meetingForm.title}
                  onChange={(e) =>
                    setMeetingForm({ ...meetingForm, title: e.target.value })
                  }
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="meeting-date">Data</Label>
                  <Input
                    id="meeting-date"
                    type="date"
                    value={
                      meetingForm.date ||
                      selectedDate.toISOString().split("T")[0]
                    }
                    onChange={(e) =>
                      setMeetingForm({ ...meetingForm, date: e.target.value })
                    }
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="meeting-time">Horário</Label>
                  <Input
                    id="meeting-time"
                    type="time"
                    value={meetingForm.time || selectedTimeSlot}
                    onChange={(e) =>
                      setMeetingForm({ ...meetingForm, time: e.target.value })
                    }
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Duração</Label>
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
                      <SelectItem value="15">15 minutos</SelectItem>
                      <SelectItem value="30">30 minutos</SelectItem>
                      <SelectItem value="45">45 minutos</SelectItem>
                      <SelectItem value="60">1 hora</SelectItem>
                      <SelectItem value="90">1h 30min</SelectItem>
                      <SelectItem value="120">2 horas</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Tipo de Reunião</Label>
                  <Select
                    value={meetingForm.type}
                    onValueChange={(value) =>
                      setMeetingForm({ ...meetingForm, type: value })
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="meet">
                        <div className="flex items-center gap-2">
                          <Video className="h-4 w-4 text-blue-600" />
                          Google Meet
                        </div>
                      </SelectItem>
                      <SelectItem value="call">
                        <div className="flex items-center gap-2">
                          <Phone className="h-4 w-4 text-green-600" />
                          Ligação
                        </div>
                      </SelectItem>
                      <SelectItem value="presential">
                        <div className="flex items-center gap-2">
                          <MapPin className="h-4 w-4 text-purple-600" />
                          Presencial
                        </div>
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="attendees">Participantes (e-mails)</Label>
                <Input
                  id="attendees"
                  placeholder="cliente@email.com, outro@email.com"
                  value={meetingForm.attendees}
                  onChange={(e) =>
                    setMeetingForm({
                      ...meetingForm,
                      attendees: e.target.value,
                    })
                  }
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="meeting-description">Descrição</Label>
                <Textarea
                  id="meeting-description"
                  placeholder="Descreva o objetivo da reunião..."
                  rows={3}
                  value={meetingForm.description}
                  onChange={(e) =>
                    setMeetingForm({
                      ...meetingForm,
                      description: e.target.value,
                    })
                  }
                />
              </div>

              <div className="bg-gradient-to-r from-purple-50 to-pink-50 p-4 rounded-xl border border-purple-100/50">
                <div className="flex items-center space-x-2 mb-2">
                  <div className="p-1.5 rounded-lg bg-gradient-to-br from-purple-500 to-pink-500">
                    <Video className="h-4 w-4 text-white" />
                  </div>
                  <span className="font-semibold text-gray-800">Link do Google Meet</span>
                </div>
                <div className="flex items-center space-x-2">
                  <Input
                    value={generateMeetLink()}
                    readOnly
                    className="bg-white border-purple-200/50"
                  />
                  <Button 
                    variant="outline" 
                    size="sm"
                    onClick={() => copyMeetLink(generateMeetLink())}
                    className="border-purple-200/50 hover:bg-purple-50"
                  >
                    <Copy className="h-4 w-4" />
                  </Button>
                </div>
                <p className="text-xs text-gray-600 mt-2 font-medium">
                  Link será gerado automaticamente ao criar a reunião
                </p>
              </div>

              <div className="space-y-4">
                <div className="flex items-center space-x-2">
                  <Switch
                    id="send-invites"
                    checked={meetingForm.sendInvites}
                    onCheckedChange={(checked) =>
                      setMeetingForm({ ...meetingForm, sendInvites: checked })
                    }
                  />
                  <Label htmlFor="send-invites">
                    Enviar convites por e-mail
                  </Label>
                </div>
                <div className="flex items-center space-x-2">
                  <Switch
                    id="add-to-calendar"
                    checked={meetingForm.addToCalendar}
                    onCheckedChange={(checked) =>
                      setMeetingForm({ ...meetingForm, addToCalendar: checked })
                    }
                  />
                  <Label htmlFor="add-to-calendar">
                    Adicionar ao Google Calendar
                  </Label>
                </div>
                <div className="flex items-center space-x-2">
                  <Switch
                    id="reminder"
                    checked={meetingForm.reminder}
                    onCheckedChange={(checked) =>
                      setMeetingForm({ ...meetingForm, reminder: checked })
                    }
                  />
                  <Label htmlFor="reminder">Lembrete 15 minutos antes</Label>
                </div>
              </div>

              <div className="flex space-x-3">
                <Button
                  onClick={() => setShowNewMeeting(false)}
                  variant="outline"
                  className="flex-1"
                >
                  Cancelar
                </Button>
                <Button
                  className="flex-1 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white shadow-lg hover:shadow-purple-500/50 transition-all duration-300 rounded-xl font-semibold"
                  onClick={createGoogleEvent}
                  disabled={isLoading || !googleStatus.isConnected}
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Criando...
                    </>
                  ) : (
                    <>
                  <Video className="mr-2 h-4 w-4" />
                      Criar Reunião
                    </>
                  )}
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Modal Detalhes da Reunião */}
      {selectedAppointment && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <Card className="w-full max-w-2xl max-h-[90vh] overflow-y-auto border-0 shadow-2xl bg-white/95 backdrop-blur-xl">
            <CardHeader className="pb-4 border-b border-purple-100/50">
              <div className="flex items-center justify-between">
                <CardTitle className="text-2xl font-bold bg-gradient-to-r from-purple-600 via-pink-600 to-purple-600 bg-clip-text text-transparent">
                  {selectedAppointment.title || selectedAppointment.client}
                </CardTitle>
                <div className="flex items-center space-x-2">
                  <Button variant="ghost" size="sm">
                    <Edit className="h-4 w-4" />
                  </Button>
                  <Button variant="ghost" size="sm">
                    <Trash2 className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    onClick={() => setSelectedAppointment(null)}
                  >
                    ×
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center space-x-4">
                <div className="p-3 rounded-full bg-blue-100">
                  {getTypeIcon(selectedAppointment.type)}
                </div>
                <div>
                  <h3 className="text-lg font-semibold">
                    {selectedAppointment.client}
                  </h3>
                  <p className="text-muted-foreground">
                    {selectedAppointment.description}
                  </p>
                  {getStatusBadge(selectedAppointment.status)}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium">Data e Hora</label>
                  <p className="text-sm text-muted-foreground">
                    {new Date(selectedAppointment.date).toLocaleDateString(
                      "pt-BR"
                    )}{" "}
                    às {selectedAppointment.time}
                  </p>
                </div>
                <div>
                  <label className="text-sm font-medium">Duração</label>
                  <p className="text-sm text-muted-foreground">
                    {selectedAppointment.duration} minutos
                  </p>
                </div>
              </div>

              {selectedAppointment.meetLink && (
                <div className="bg-gradient-to-r from-purple-50 to-pink-50 p-4 rounded-xl border border-purple-100/50">
                  <div className="flex items-center space-x-2 mb-2">
                    <div className="p-1.5 rounded-lg bg-gradient-to-br from-purple-500 to-pink-500">
                      <Video className="h-4 w-4 text-white" />
                    </div>
                    <span className="font-semibold text-gray-800">Link do Google Meet</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Input
                      value={selectedAppointment.meetLink}
                      readOnly
                      className="bg-white border-purple-200/50"
                    />
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => copyMeetLink(selectedAppointment.meetLink)}
                      className="border-purple-200/50 hover:bg-purple-50"
                    >
                      <Copy className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              )}

              <div>
                <label className="text-sm font-medium">Participantes</label>
                <div className="space-y-1 mt-1">
                  {selectedAppointment.attendees?.map((email: string) => (
                    <p key={email} className="text-sm text-muted-foreground">
                      {email}
                    </p>
                  ))}
                </div>
              </div>

              <div className="flex space-x-2">
                <Button
                  className="flex-1 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white shadow-lg hover:shadow-purple-500/50 transition-all duration-300 rounded-xl font-semibold"
                  onClick={() => openMeetLink(selectedAppointment.meetLink)}
                  disabled={!selectedAppointment.meetLink}
                >
                  <Video className="mr-2 h-4 w-4" />
                  Entrar na Reunião
                </Button>
                <Button
                  variant="outline"
                  className="flex-1 border-purple-200/50 hover:bg-purple-50 rounded-xl font-semibold"
                  onClick={() => copyMeetLink(selectedAppointment.meetLink)}
                  disabled={!selectedAppointment.meetLink}
                >
                  <Copy className="mr-2 h-4 w-4" />
                  Copiar Link
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
