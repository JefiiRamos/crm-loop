"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { TabsContent } from "@/components/ui/tabs";
import { Switch } from "@/components/ui/switch";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Database, User, Building2, Save } from "lucide-react";
import { LoadingButton } from "@/components/ui/loading";
import { AvatarUploader } from "@/components/account/AvatarUploader";
import React from "react";

export function ConfiguracoesTab({ user }: { user: any }) {
  // Estados para dados pessoais
  const [personalData, setPersonalData] = React.useState({
    name: "",
    email: "",
    position: "",
    phone: "",
    cpf: "",
    birthDate: "",
    address: "",
  });

  // Estados para dados da empresa
  const [companyData, setCompanyData] = React.useState({
    companyName: "",
    companyCnpj: "",
    companyPhone: "",
    companyEmail: "",
    companyAddress: "",
    companyWebsite: "",
    companyDescription: "",
    companyLogo: "",
    companySize: "",
    companySector: "",
    companyFounded: "",
    companyRevenue: "",
    companyEmployees: "",
  });

  const [loading, setLoading] = React.useState(false);
  const [initialLoading, setInitialLoading] = React.useState(true);
  const [success, setSuccess] = React.useState(false);
  const [error, setError] = React.useState("");
  const [userData, setUserData] = React.useState<any>(null);

  // Buscar dados do usuário ao montar
  React.useEffect(() => {
    fetchUserData();
  }, []);

  async function fetchUserData() {
    try {
      setInitialLoading(true);
      const res = await fetch("/api/account/edit");
      if (res.ok) {
        const data = await res.json();
        if (data.user) {
          const userData = data.user;
          setUserData(userData);

          // Dados pessoais
          setPersonalData({
            name: userData.name || "",
            email: userData.email || "",
            position: userData.position || "",
            phone: userData.phone || "",
            cpf: userData.cpf || "",
            birthDate: userData.birthDate || "",
            address: userData.address || "",
          });

          // Dados da empresa
          setCompanyData({
            companyName: userData.companyName || "",
            companyCnpj: userData.companyCnpj || "",
            companyPhone: userData.companyPhone || "",
            companyEmail: userData.companyEmail || "",
            companyAddress: userData.companyAddress || "",
            companyWebsite: userData.companyWebsite || "",
            companyDescription: userData.companyDescription || "",
            companyLogo: userData.companyLogo || "",
            companySize: userData.companySize || "",
            companySector: userData.companySector || "",
            companyFounded: userData.companyFounded || "",
            companyRevenue: userData.companyRevenue || "",
            companyEmployees: userData.companyEmployees || "",
          });
        }
      }
    } catch (error) {
      console.error("Erro ao buscar dados do usuário:", error);
    } finally {
      setInitialLoading(false);
    }
  }

  async function saveUserData() {
    setLoading(true);
    setError("");

    try {
      const res = await fetch("/api/account/edit", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...personalData,
          ...companyData,
        }),
      });

      if (res.ok) {
        setSuccess(true);
        setTimeout(() => setSuccess(false), 3000);
      } else {
        const errorData = await res.json();
        setError(errorData.error || "Erro ao salvar dados");
      }
    } catch (error) {
      console.error("Erro ao salvar dados:", error);
      setError("Erro ao salvar dados");
    } finally {
      setLoading(false);
    }
  }

  // Se ainda não carregou os dados, mostrar loading
  if (initialLoading) {
    return (
      <TabsContent value="settings" className="space-y-4">
        <div className="flex items-center justify-center py-8">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          <span className="ml-2">Carregando dados...</span>
        </div>
      </TabsContent>
    );
  }

  return (
    <TabsContent value="settings" className="space-y-6">
      <div className="space-y-8">
        {/* Dados Pessoais */}
        <Card className="border-0 shadow-xl hover:shadow-2xl transition-all duration-500 bg-white/80 backdrop-blur-xl overflow-hidden relative group border border-purple-100/50">
          {/* Animated Background Gradient */}
          <div className="absolute inset-0 bg-gradient-to-br from-purple-600/0 via-pink-600/0 to-purple-600/0 group-hover:from-purple-600/5 group-hover:via-pink-600/5 group-hover:to-purple-600/5 transition-all duration-500"></div>
          
          {/* Glow Effect */}
          <div className="absolute -inset-1 bg-gradient-to-r from-purple-600 to-pink-600 rounded-2xl opacity-0 group-hover:opacity-20 blur-xl transition-opacity duration-500 -z-10"></div>
          
          <CardHeader className="relative z-10 pt-6 px-6 pb-4 border-b border-purple-100/50">
            <div className="flex items-center space-x-3">
              <div className="p-2 rounded-xl bg-gradient-to-br from-purple-500 to-pink-500 group-hover:from-purple-600 group-hover:to-pink-600 transition-all duration-300 shadow-lg group-hover:shadow-purple-500/50 transform group-hover:rotate-6">
                <User className="w-5 h-5 text-white" />
              </div>
              <div>
                <CardTitle className="text-xl font-bold text-gray-900">
                  Dados Pessoais
                </CardTitle>
                <CardDescription className="text-gray-600 mt-1">
                  Configure suas informações pessoais
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-6 relative z-10 px-6 pb-6 pt-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <Label htmlFor="name" className="text-sm font-semibold text-gray-700">Nome Completo</Label>
                <Input
                  id="name"
                  value={personalData.name}
                  onChange={(e) =>
                    setPersonalData({ ...personalData, name: e.target.value })
                  }
                  placeholder="Seu nome completo"
                  className="h-11 border-purple-200/50 focus:border-purple-500 focus:ring-purple-500/20 bg-white/80 backdrop-blur-sm transition-all duration-300"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="email" className="text-sm font-semibold text-gray-700">Email</Label>
                <Input
                  id="email"
                  type="email"
                  value={personalData.email}
                  onChange={(e) =>
                    setPersonalData({ ...personalData, email: e.target.value })
                  }
                  placeholder="seu@email.com"
                  className="h-11 border-purple-200/50 focus:border-purple-500 focus:ring-purple-500/20 bg-white/80 backdrop-blur-sm transition-all duration-300"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="position" className="text-sm font-semibold text-gray-700">Cargo/Função</Label>
                <Input
                  id="position"
                  value={personalData.position}
                  onChange={(e) =>
                    setPersonalData({
                      ...personalData,
                      position: e.target.value,
                    })
                  }
                  placeholder="Seu cargo na empresa"
                  className="h-11 border-purple-200/50 focus:border-purple-500 focus:ring-purple-500/20 bg-white/80 backdrop-blur-sm transition-all duration-300"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="phone" className="text-sm font-semibold text-gray-700">Telefone</Label>
                <Input
                  id="phone"
                  value={personalData.phone}
                  onChange={(e) =>
                    setPersonalData({ ...personalData, phone: e.target.value })
                  }
                  placeholder="(11) 99999-9999"
                  className="h-11 border-purple-200/50 focus:border-purple-500 focus:ring-purple-500/20 bg-white/80 backdrop-blur-sm transition-all duration-300"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="cpf" className="text-sm font-semibold text-gray-700">CPF</Label>
                <Input
                  id="cpf"
                  value={personalData.cpf}
                  onChange={(e) =>
                    setPersonalData({ ...personalData, cpf: e.target.value })
                  }
                  placeholder="000.000.000-00"
                  className="h-11 border-purple-200/50 focus:border-purple-500 focus:ring-purple-500/20 bg-white/80 backdrop-blur-sm transition-all duration-300"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="birthDate" className="text-sm font-semibold text-gray-700">Data de Nascimento</Label>
                <Input
                  id="birthDate"
                  type="date"
                  value={personalData.birthDate}
                  onChange={(e) =>
                    setPersonalData({
                      ...personalData,
                      birthDate: e.target.value,
                    })
                  }
                  className="h-11 border-purple-200/50 focus:border-purple-500 focus:ring-purple-500/20 bg-white/80 backdrop-blur-sm transition-all duration-300"
                />
              </div>
              <div className="md:col-span-2 space-y-2">
                <Label htmlFor="address" className="text-sm font-semibold text-gray-700">Endereço</Label>
                <Input
                  id="address"
                  value={personalData.address}
                  onChange={(e) =>
                    setPersonalData({
                      ...personalData,
                      address: e.target.value,
                    })
                  }
                  placeholder="Seu endereço completo"
                  className="h-11 border-purple-200/50 focus:border-purple-500 focus:ring-purple-500/20 bg-white/80 backdrop-blur-sm transition-all duration-300"
                />
              </div>
              <div className="md:col-span-2 space-y-2">
                <Label className="text-sm font-semibold text-gray-700">Foto de Perfil</Label>
                <div className="bg-purple-50/50 rounded-xl p-4 border border-purple-100/50">
                  <AvatarUploader
                    initialUrl={userData?.avatarUrl || user?.avatarUrl || user?.image}
                    name={personalData.name || userData?.name || user?.name}
                  />
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Dados da Empresa */}
        <Card className="border-0 shadow-xl hover:shadow-2xl transition-all duration-500 bg-white/80 backdrop-blur-xl overflow-hidden relative group border border-purple-100/50">
          {/* Animated Background Gradient */}
          <div className="absolute inset-0 bg-gradient-to-br from-blue-600/0 via-indigo-600/0 to-blue-600/0 group-hover:from-blue-600/5 group-hover:via-indigo-600/5 group-hover:to-blue-600/5 transition-all duration-500"></div>
          
          {/* Glow Effect */}
          <div className="absolute -inset-1 bg-gradient-to-r from-blue-600 to-indigo-600 rounded-2xl opacity-0 group-hover:opacity-20 blur-xl transition-opacity duration-500 -z-10"></div>
          
          <CardHeader className="relative z-10 pt-6 px-6 pb-4 border-b border-blue-100/50">
            <div className="flex items-center space-x-3">
              <div className="p-2 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-500 group-hover:from-blue-600 group-hover:to-indigo-600 transition-all duration-300 shadow-lg group-hover:shadow-blue-500/50 transform group-hover:rotate-6">
                <Building2 className="w-5 h-5 text-white" />
              </div>
              <div>
                <CardTitle className="text-xl font-bold text-gray-900">
                  Dados da Empresa
                </CardTitle>
                <CardDescription className="text-gray-600 mt-1">
                  Configure as informações da sua empresa
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-6 relative z-10 px-6 pb-6 pt-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <Label htmlFor="companyName" className="text-sm font-semibold text-gray-700">Nome da Empresa</Label>
                <Input
                  id="companyName"
                  value={companyData.companyName}
                  onChange={(e) =>
                    setCompanyData({
                      ...companyData,
                      companyName: e.target.value,
                    })
                  }
                  placeholder="Nome da empresa"
                  className="h-11 border-blue-200/50 focus:border-blue-500 focus:ring-blue-500/20 bg-white/80 backdrop-blur-sm transition-all duration-300"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="companyCnpj" className="text-sm font-semibold text-gray-700">CNPJ</Label>
                <Input
                  id="companyCnpj"
                  value={companyData.companyCnpj}
                  onChange={(e) =>
                    setCompanyData({
                      ...companyData,
                      companyCnpj: e.target.value,
                    })
                  }
                  placeholder="00.000.000/0000-00"
                  className="h-11 border-blue-200/50 focus:border-blue-500 focus:ring-blue-500/20 bg-white/80 backdrop-blur-sm transition-all duration-300"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="companyPhone" className="text-sm font-semibold text-gray-700">Telefone da Empresa</Label>
                <Input
                  id="companyPhone"
                  value={companyData.companyPhone}
                  onChange={(e) =>
                    setCompanyData({
                      ...companyData,
                      companyPhone: e.target.value,
                    })
                  }
                  placeholder="(11) 99999-9999"
                  className="h-11 border-blue-200/50 focus:border-blue-500 focus:ring-blue-500/20 bg-white/80 backdrop-blur-sm transition-all duration-300"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="companyEmail" className="text-sm font-semibold text-gray-700">Email da Empresa</Label>
                <Input
                  id="companyEmail"
                  type="email"
                  value={companyData.companyEmail}
                  onChange={(e) =>
                    setCompanyData({
                      ...companyData,
                      companyEmail: e.target.value,
                    })
                  }
                  placeholder="contato@empresa.com"
                  className="h-11 border-blue-200/50 focus:border-blue-500 focus:ring-blue-500/20 bg-white/80 backdrop-blur-sm transition-all duration-300"
                />
              </div>
              <div className="md:col-span-2 space-y-2">
                <Label htmlFor="companyAddress" className="text-sm font-semibold text-gray-700">Endereço da Empresa</Label>
                <Input
                  id="companyAddress"
                  value={companyData.companyAddress}
                  onChange={(e) =>
                    setCompanyData({
                      ...companyData,
                      companyAddress: e.target.value,
                    })
                  }
                  placeholder="Endereço completo da empresa"
                  className="h-11 border-blue-200/50 focus:border-blue-500 focus:ring-blue-500/20 bg-white/80 backdrop-blur-sm transition-all duration-300"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="companyWebsite" className="text-sm font-semibold text-gray-700">Website</Label>
                <Input
                  id="companyWebsite"
                  value={companyData.companyWebsite}
                  onChange={(e) =>
                    setCompanyData({
                      ...companyData,
                      companyWebsite: e.target.value,
                    })
                  }
                  placeholder="https://www.empresa.com"
                  className="h-11 border-blue-200/50 focus:border-blue-500 focus:ring-blue-500/20 bg-white/80 backdrop-blur-sm transition-all duration-300"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="companyLogo" className="text-sm font-semibold text-gray-700">Logo da Empresa (URL)</Label>
                <Input
                  id="companyLogo"
                  value={companyData.companyLogo}
                  onChange={(e) =>
                    setCompanyData({
                      ...companyData,
                      companyLogo: e.target.value,
                    })
                  }
                  placeholder="https://exemplo.com/logo.png"
                  className="h-11 border-blue-200/50 focus:border-blue-500 focus:ring-blue-500/20 bg-white/80 backdrop-blur-sm transition-all duration-300"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="companySize" className="text-sm font-semibold text-gray-700">Porte da Empresa</Label>
                <Select
                  value={companyData.companySize}
                  onValueChange={(value) =>
                    setCompanyData({ ...companyData, companySize: value })
                  }
                >
                  <SelectTrigger className="h-11 border-blue-200/50 focus:border-blue-500 focus:ring-blue-500/20 bg-white/80 backdrop-blur-sm">
                    <SelectValue placeholder="Selecione o porte" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="micro">Microempresa</SelectItem>
                    <SelectItem value="pequena">Pequena Empresa</SelectItem>
                    <SelectItem value="media">Média Empresa</SelectItem>
                    <SelectItem value="grande">Grande Empresa</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="companySector" className="text-sm font-semibold text-gray-700">Setor da Empresa</Label>
                <Select
                  value={companyData.companySector}
                  onValueChange={(value) =>
                    setCompanyData({ ...companyData, companySector: value })
                  }
                >
                  <SelectTrigger className="h-11 border-blue-200/50 focus:border-blue-500 focus:ring-blue-500/20 bg-white/80 backdrop-blur-sm">
                    <SelectValue placeholder="Selecione o setor" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="tecnologia">Tecnologia</SelectItem>
                    <SelectItem value="financeiro">Financeiro</SelectItem>
                    <SelectItem value="saude">Saúde</SelectItem>
                    <SelectItem value="educacao">Educação</SelectItem>
                    <SelectItem value="outros">Outros</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="companyFounded" className="text-sm font-semibold text-gray-700">Ano de Fundação</Label>
                <Input
                  id="companyFounded"
                  value={companyData.companyFounded}
                  onChange={(e) =>
                    setCompanyData({
                      ...companyData,
                      companyFounded: e.target.value,
                    })
                  }
                  placeholder="2020"
                  className="h-11 border-blue-200/50 focus:border-blue-500 focus:ring-blue-500/20 bg-white/80 backdrop-blur-sm transition-all duration-300"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="companyRevenue" className="text-sm font-semibold text-gray-700">Faturamento Anual</Label>
                <Input
                  id="companyRevenue"
                  value={companyData.companyRevenue}
                  onChange={(e) =>
                    setCompanyData({
                      ...companyData,
                      companyRevenue: e.target.value,
                    })
                  }
                  placeholder="R$ 1.000.000,00"
                  className="h-11 border-blue-200/50 focus:border-blue-500 focus:ring-blue-500/20 bg-white/80 backdrop-blur-sm transition-all duration-300"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="companyEmployees" className="text-sm font-semibold text-gray-700">Número de Funcionários</Label>
                <Input
                  id="companyEmployees"
                  value={companyData.companyEmployees}
                  onChange={(e) =>
                    setCompanyData({
                      ...companyData,
                      companyEmployees: e.target.value,
                    })
                  }
                  placeholder="50"
                  className="h-11 border-blue-200/50 focus:border-blue-500 focus:ring-blue-500/20 bg-white/80 backdrop-blur-sm transition-all duration-300"
                />
              </div>
              <div className="md:col-span-2 space-y-2">
                <Label htmlFor="companyDescription" className="text-sm font-semibold text-gray-700">Descrição da Empresa</Label>
                <Textarea
                  id="companyDescription"
                  value={companyData.companyDescription}
                  onChange={(e) =>
                    setCompanyData({
                      ...companyData,
                      companyDescription: e.target.value,
                    })
                  }
                  placeholder="Descreva sua empresa..."
                  rows={3}
                  className="border-blue-200/50 focus:border-blue-500 focus:ring-blue-500/20 bg-white/80 backdrop-blur-sm transition-all duration-300"
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Botão de Salvar */}
        <Card className="border-0 shadow-xl bg-white/80 backdrop-blur-xl overflow-hidden relative border border-purple-100/50">
          <CardContent className="pt-6 px-6 pb-6">
            <Button
              onClick={saveUserData}
              disabled={loading}
              className="w-full bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white shadow-lg hover:shadow-purple-500/50 transition-all duration-300 rounded-xl h-12 text-base font-semibold"
              size="lg"
            >
              {loading ? (
                <>
                  <LoadingButton size="sm" variant="white" />
                  <span className="ml-2">Salvando...</span>
                </>
              ) : (
                <>
                  <Save className="w-5 h-5 mr-2" />
                  Salvar Todas as Configurações
                </>
              )}
            </Button>
          </CardContent>
        </Card>

        {/* Mensagens de Feedback */}
        {success && (
          <div className="p-4 bg-gradient-to-r from-green-50 to-emerald-50 border border-green-200/80 rounded-xl shadow-sm backdrop-blur-sm">
            <p className="text-green-800 text-sm font-semibold flex items-center gap-2">
              <span className="text-green-600">✓</span>
              Configurações salvas com sucesso!
            </p>
          </div>
        )}

        {error && (
          <div className="p-4 bg-gradient-to-r from-red-50 to-rose-50 border border-red-200/80 rounded-xl shadow-sm backdrop-blur-sm">
            <p className="text-red-800 text-sm font-semibold flex items-center gap-2">
              <span className="text-red-600">❌</span>
              {error}
            </p>
          </div>
        )}
      </div>
    </TabsContent>
  );
}
