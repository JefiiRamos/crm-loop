"use client";

import {
  Award,
  Bot,
  Calculator,
  Calendar,
  FileText,
  Home,
  LogOut,
  MessageCircle,
  Send,
  Settings,
  Shield,
  TrendingUp,
  UserCog,
  Users,
} from "lucide-react";

import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar";
import { PermissoesPorRole, podeAcessar, Role } from "@/lib/permissions"; // <-- ADICIONE isso
import { signOut, useSession } from "next-auth/react";
import Link from "next/link";
import { usePathname } from "next/navigation";

// Permissões mockadas (substitua por dados reais do banco depois)
const permissoes: PermissoesPorRole = {
  usuario: {
    dashboard: true,
    whatsapp: true,
    propostas: true,
    simuladores: true,
    relatorios: true,
    campanhas: true,
    equipe: false,
    configuracoes: false,
  },
  gerente: {
    dashboard: true,
    whatsapp: true,
    propostas: true,
    simuladores: true,
    relatorios: true,
    campanhas: true,
    equipe: true,
    configuracoes: true,
  },
};

type MenuItem = {
  title: string;
  url: string;
  icon: any;
  badge: string | null;
  permissao: string | null | "";
  match?: "exact" | "segment"; // <-- novo
};

// 2) Helper para checar ativo
const isRouteActive = (pathname: string, item: MenuItem) => {
  const clean = (s: string) => s.replace(/\/+$/, "");
  const p = clean(pathname);
  const u = clean(item.url);

  if (item.match === "exact") {
    return p === u; // só exatamente /dashboard
  }
  // default: 'segment' (igual ou subrota)
  return p === u || p.startsWith(u + "/");
};

const menuItems: MenuItem[] = [
  {
    title: "Início",
    url: "/dashboard/dashboard",
    icon: Home,
    badge: null,
    permissao: "",
    match: "exact",
  },
  {
    title: "Atendimento",
    url: "/dashboard/whatsapp",
    icon: MessageCircle,
    badge: null,
    permissao: "whatsapp",
    match: "segment",
  },
  {
    title: "Campanhas Ativas", // 👈 novo item
    url: "/dashboard/active-page",
    icon: Send, // ou outro ícone que preferir
    badge: null,
    permissao: "campanhas",
    match: "segment",
  },
  {
    title: "IA (Agnes)",
    url: "/dashboard/agnes",
    icon: Bot,
    badge: null,
    permissao: null,
    match: "segment",
  },
  {
    title: "Leads & Contatos",
    url: "/dashboard/leads",
    icon: Users,
    badge: null,
    permissao: null,
    match: "segment",
  },
  {
    title: "Propostas",
    url: "/dashboard/propostas",
    icon: TrendingUp,
    badge: null,
    permissao: "propostas",
    match: "segment",
  },
  {
    title: "Propostas Recebidas",
    url: "/admin/propostas-recebidas",
    icon: FileText,
    badge: null,
    permissao: "admin",
    match: "segment",
  },
  {
    title: "Propostas Enviadas",
    url: "/dashboard/propostas/enviadas",
    icon: FileText,
    badge: null,
    permissao: "propostas_enviadas",
    match: "segment",
  },
  {
    title: "Simulador",
    url: "/dashboard/simulador",
    icon: Calculator,
    badge: null,
    permissao: "simuladores",
    match: "segment",
  },
  {
    title: "Conexões",
    url: "/dashboard/conexoes",
    icon: Send,
    badge: null,
    permissao: null,
    match: "segment",
  },
  {
    title: "Minha Conta",
    url: "/dashboard/conta",
    icon: Settings,
    badge: null,
    permissao: null,
    match: "segment",
  },
  {
    title: "Gestão de equipe",
    url: "/dashboard/team",
    icon: UserCog,
    badge: null,
    permissao: null,
    match: "segment",
  },
  {
    title: "Agenda",
    url: "/dashboard/agenda",
    icon: Calendar,
    badge: null,
    permissao: null,
    match: "segment",
  },
  // {
  //   title: "Diretores",
  //   url: "/dashboard/diretores",
  //   icon: Award,
  //   badge: null,
  //   permissao: "equipe",
  //   match: "segment",
  // },
];

// Links legais (sempre visíveis, não requerem login)
const legalLinks = [
  {
    title: "Política de Privacidade",
    url: "/politica-privacidade",
    icon: Shield,
    badge: null,
    permissao: null,
    match: "exact" as const,
  },
  {
    title: "Termos de Serviço",
    url: "/termos-servico",
    icon: FileText,
    badge: null,
    permissao: null,
    match: "exact" as const,
  },
];

export function AppSidebar() {
  const pathname = usePathname();
  const { data: session } = useSession();

  return (
    <Sidebar className="border-r bg-white shadow-lg min-w-[16rem]">
      <SidebarHeader className="p-4 border-b bg-white">
        <Link
          href="/dashboard"
          onClick={(e) => e.stopPropagation()}
          className="flex items-center gap-3"
        >
          <div className="h-10 w-10 rounded-lg overflow-hidden">
            <img
              src="/images/zeus-capital-logo.png"
              alt="Dr. Zeus Capital"
              className="h-full w-full object-cover"
            />
          </div>
          <div className="grid flex-1 text-left text-sm leading-tight">
            <span className="truncate font-bold text-lg">Dr. Zeus Capital</span>
            <span className="truncate text-xs text-muted-foreground">
              CRM Profissional
            </span>
          </div>
        </Link>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu>
              {menuItems
                .filter((item) => {
                  if (!item.permissao) return true;
                  if (!session?.user) return false;
                  // Exibir 'Propostas Enviadas' para todos, exceto admin
                  if (item.permissao === "propostas_enviadas") {
                    return (
                      session.user.role &&
                      session.user.role.toLowerCase() !== "administrador" &&
                      session.user.role.toLowerCase() !== "admin"
                    );
                  }
                  // Verificação especial para admin
                  if (item.permissao === "admin") {
                    return (
                      session.user.role === "admin" ||
                      session.user.role === "administrador"
                    );
                  }

                  return podeAcessar(
                    session.user.role as Role,
                    item.permissao as keyof typeof permissoes.usuario,
                    permissoes
                  );
                })
                .map((item) => {
                  const active = isRouteActive(pathname, item);
                  const Icon = item.icon;

                  return (
                    <SidebarMenuItem key={item.title}>
                      <SidebarMenuButton
                        asChild
                        isActive={active}
                        className={`
                                            group relative rounded-md px-3 py-2 transition
                                            hover:bg-muted
                                            data-[active=true]:bg-black data-[active=true]:text-white
                                            data-[active=true]:shadow-inner
                                            before:content-[''] before:absolute before:left-0 before:top-1 before:bottom-1 before:w-1.5
                                            data-[active=true]:before:bg-black
                                          `}
                      >
                        <Link
                          href={item.url}
                          className="flex items-center gap-2"
                        >
                          <Icon className="h-4 w-4 shrink-0 text-muted-foreground group-data-[active=true]:text-white" />
                          <span className="truncate">{item.title}</span>
                          {item.badge && (
                            <span
                              className="ml-auto rounded-full px-2 py-0.5 text-xs font-medium
                                                               bg-primary text-primary-foreground
                                                               group-data-[active=true]:bg-white group-data-[active=true]:text-black"
                            >
                              {item.badge}
                            </span>
                          )}
                        </Link>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  );
                })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter className="p-4">
        <SidebarMenu>
          {/* Links Legais */}
          {legalLinks.map((item) => {
            const active = isRouteActive(pathname, item);
            const Icon = item.icon;

            return (
              <SidebarMenuItem key={item.title}>
                <SidebarMenuButton
                  asChild
                  isActive={active}
                  className="group relative rounded-md px-3 py-2 transition"
                >
                  <Link
                    href={item.url}
                    className="flex items-center gap-2 text-gray-600 hover:text-gray-900 hover:bg-gray-50"
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span className="truncate text-sm">{item.title}</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
            );
          })}

          {/* Botão Sair */}
          <SidebarMenuItem>
            <SidebarMenuButton asChild>
              <button
                onClick={() => signOut({ callbackUrl: "/login" })}
                className="flex items-center gap-2 text-red-600 hover:text-red-700 hover:bg-red-50"
              >
                <LogOut className="h-4 w-4" />
                <span>Sair</span>
              </button>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  );
}
