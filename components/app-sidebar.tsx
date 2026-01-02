"use client";

import {
  Award,
  Bot,
  Calculator,
  Calendar,
  Cog,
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
  CreditCard,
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
    title: "Agnes IA",
    url: "/dashboard/agnes",
    icon: Bot,
    badge: null,
    permissao: null,
    match: "segment",
  },
  {
    title: "Configurações da IA",
    url: "/dashboard/ai-config",
    icon: Cog,
    badge: null,
    permissao: null,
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
  // {
  //   title: "Propostas Enviadas",
  //   url: "/dashboard/propostas/enviadas",
  //   icon: FileText,
  //   badge: null,
  //   permissao: "propostas_enviadas",
  //   match: "segment",
  // },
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
  {
    title: "Planos",
    url: "/dashboard/planos",
    icon: CreditCard,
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
    <Sidebar className="border-r bg-gradient-to-b from-blue-50 to-white shadow-xl min-w-[16rem] backdrop-blur-sm">
      <SidebarHeader className="p-6 bg-gradient-to-r from-blue-600/10 to-blue-500/10 border-b border-blue-200/30">
        <Link
          href="/dashboard"
          onClick={(e) => e.stopPropagation()}
          className="flex items-center justify-center"
        >
          <div className="h-12 w-full">
            <img
              src="/images/loop-logo-gradient (1).png"
              alt="Loop"
              className="h-full w-full object-contain"
            />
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
                                            group relative rounded-xl px-4 py-3 transition-all duration-300
                                            hover:bg-gradient-to-r hover:from-blue-50 hover:to-blue-100
                                            hover:shadow-md hover:scale-[1.02]
                                            data-[active=true]:bg-gradient-to-r data-[active=true]:from-blue-600 data-[active=true]:to-blue-500
                                            data-[active=true]:text-white data-[active=true]:shadow-lg data-[active=true]:shadow-blue-500/50
                                            before:content-[''] before:absolute before:left-0 before:top-1/2 before:-translate-y-1/2 before:w-1 before:h-8 before:rounded-r-full
                                            data-[active=true]:before:bg-white data-[active=true]:before:shadow-lg
                                          `}
                      >
                        <Link
                          href={item.url}
                          className="flex items-center gap-2"
                        >
                          <Icon className="h-5 w-5 shrink-0 text-gray-600 group-hover:text-blue-600 group-data-[active=true]:text-white transition-colors" />
                          <span className="truncate font-medium group-data-[active=true]:font-semibold">
                            {item.title}
                          </span>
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
                    className="flex items-center gap-2 text-gray-600 hover:text-blue-600 hover:bg-blue-50/50 rounded-lg px-3 py-2 transition-all duration-200"
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span className="truncate text-sm font-medium">
                      {item.title}
                    </span>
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
                className="flex items-center gap-2 text-red-600 hover:text-white hover:bg-gradient-to-r hover:from-red-500 hover:to-red-600 rounded-lg px-3 py-2 transition-all duration-200 font-medium w-full"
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
