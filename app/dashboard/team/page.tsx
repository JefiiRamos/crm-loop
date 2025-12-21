"use client";

import { useSession } from "next-auth/react";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { ConfiguracoesTab } from "../conta/ConfiguracoesTab";
import { EquipeTabs } from "../conta/EquipeTabs";
import { MembrosTab } from "../conta/MembrosTab";
import { MeusGerentesTab } from "../conta/MeusGerentesTab";
import { AprovacoesTab } from "../conta/AprovacoesTab";
// import { PermissoesTab } from "./PermissoesTab";

export default function ContaPage() {
  const { data: session, status } = useSession();
  const user = session?.user;

  // Se ainda está carregando, mostrar loading
  if (status === "loading") {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="flex flex-col items-center gap-4">
          <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-purple-600"></div>
          <p className="text-gray-600 font-medium">Carregando...</p>
        </div>
      </div>
    );
  }

  // Se não está autenticado, mostrar mensagem
  if (!session) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">
            Não autenticado
          </h2>
          <p className="text-gray-600">
            Você precisa estar logado para acessar esta página.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 space-y-8 p-6 pt-6">
      {/* Header Section */}
      <div className="flex items-center justify-between space-y-2 relative">
        <div className="relative z-10">
          <div className="absolute -inset-4 bg-gradient-to-r from-purple-600/10 to-pink-600/10 rounded-3xl blur-2xl -z-10"></div>
          <h2 className="text-5xl font-bold tracking-tight bg-gradient-to-r from-purple-600 via-pink-600 to-purple-600 bg-clip-text text-transparent animate-gradient">
            Gestão de Equipe
          </h2>
          <p className="text-gray-600 mt-3 text-lg font-medium">
            Gerencie equipes, membros e hierarquia
          </p>
        </div>
        <div className="relative z-10">
          <Badge 
            variant="outline" 
            className="bg-gradient-to-r from-purple-50 to-pink-50 text-purple-700 border-purple-300/50 shadow-sm px-4 py-1.5 font-semibold"
          >
            {user?.role || "Usuário"}
          </Badge>
        </div>
      </div>

      <div className="bg-gradient-to-r from-purple-50 via-pink-50 to-purple-50 border border-purple-200/50 rounded-xl p-6 mb-6 shadow-lg backdrop-blur-sm">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-bold text-lg text-purple-900 mb-3 flex items-center gap-2">
              <div className="p-2 rounded-lg bg-gradient-to-br from-purple-500 to-pink-500">
                <svg className="h-4 w-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                </svg>
              </div>
          Informações do Usuário
        </h3>
            <div className="space-y-2">
              <div className="flex items-center gap-3">
                <span className="text-purple-700 font-semibold text-sm min-w-[80px]">Nome:</span>
                <span className="text-gray-800 font-medium">{user?.name || "Não informado"}</span>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-purple-700 font-semibold text-sm min-w-[80px]">Email:</span>
                <span className="text-gray-800 font-medium">{user?.email || "Não informado"}</span>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-purple-700 font-semibold text-sm min-w-[80px]">Função:</span>
                <Badge className="bg-gradient-to-r from-purple-600 to-pink-600 text-white border-0">
                  {user?.role || "Não informado"}
                </Badge>
              </div>
            </div>
          </div>
        </div>
      </div>

      <Tabs defaultValue="teams" className="space-y-6">
        <TabsList className="bg-white/80 backdrop-blur-sm border border-purple-100/50 shadow-lg rounded-xl p-1.5 h-12">
          <TabsTrigger 
            value="teams"
            className="rounded-lg px-6 font-semibold data-[state=active]:bg-gradient-to-r data-[state=active]:from-purple-600 data-[state=active]:to-pink-600 data-[state=active]:text-white data-[state=active]:shadow-lg transition-all duration-300"
          >
            Equipes
          </TabsTrigger>
          <TabsTrigger 
            value="team"
            className="rounded-lg px-6 font-semibold data-[state=active]:bg-gradient-to-r data-[state=active]:from-purple-600 data-[state=active]:to-pink-600 data-[state=active]:text-white data-[state=active]:shadow-lg transition-all duration-300"
          >
            Membros
          </TabsTrigger>
          {(user?.role === "Diretor" || user?.role === "administrador") && (
            <TabsTrigger 
              value="my-managers"
              className="rounded-lg px-6 font-semibold data-[state=active]:bg-gradient-to-r data-[state=active]:from-purple-600 data-[state=active]:to-pink-600 data-[state=active]:text-white data-[state=active]:shadow-lg transition-all duration-300"
            >
              Meus Gerentes
            </TabsTrigger>
          )}
          {String(user?.role || "").toLowerCase() === "administrador" && (
            <TabsTrigger 
              value="approvals"
              className="rounded-lg px-6 font-semibold data-[state=active]:bg-gradient-to-r data-[state=active]:from-purple-600 data-[state=active]:to-pink-600 data-[state=active]:text-white data-[state=active]:shadow-lg transition-all duration-300"
            >
              Aprovações
            </TabsTrigger>
          )}
        </TabsList>

        {/* <TabsContent value="profile" className="space-y-4">
          <div className="bg-white rounded-lg border p-6">
            <h3 className="text-lg font-semibold mb-4">Meu Perfil</h3>
            <p className="text-gray-600">
              Aqui você pode gerenciar suas informações pessoais e configurações de conta.
            </p>1
          </div>
        </TabsContent> */}

        {/* <ConfiguracoesTab user={user} /> */}

        <TabsContent value="teams" className="space-y-4">
          <EquipeTabs user={user} />
        </TabsContent>

        <MembrosTab user={user} />

        <MeusGerentesTab user={user} />
        <TabsContent value="approvals" className="space-y-4">
          <AprovacoesTab user={user} />
        </TabsContent>

        {/* <PermissoesTab user={user} /> */}
      </Tabs>
    </div>
  );
}
