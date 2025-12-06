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
import { Database, User, Building2, Save, Loader2 } from "lucide-react";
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
    <TabsContent value="settings" className="space-y-4">
      <div className="space-y-6">
        {/* Dados Pessoais */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <User className="w-5 h-5" />
              <span>Dados Pessoais</span>
            </CardTitle>
            <CardDescription>
              Configure suas informações pessoais
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="name">Nome Completo</Label>
                <Input
                  id="name"
                  value={personalData.name}
                  onChange={(e) =>
                    setPersonalData({ ...personalData, name: e.target.value })
                  }
                  placeholder="Seu nome completo"
                />
              </div>
              <div>
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  value={personalData.email}
                  onChange={(e) =>
                    setPersonalData({ ...personalData, email: e.target.value })
                  }
                  placeholder="seu@email.com"
                />
              </div>
              <div>
                <Label htmlFor="position">Cargo/Função</Label>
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
                />
              </div>
              <div>
                <Label htmlFor="phone">Telefone</Label>
                <Input
                  id="phone"
                  value={personalData.phone}
                  onChange={(e) =>
                    setPersonalData({ ...personalData, phone: e.target.value })
                  }
                  placeholder="(11) 99999-9999"
                />
              </div>
              <div>
                <Label htmlFor="cpf">CPF</Label>
                <Input
                  id="cpf"
                  value={personalData.cpf}
                  onChange={(e) =>
                    setPersonalData({ ...personalData, cpf: e.target.value })
                  }
                  placeholder="000.000.000-00"
                />
              </div>
              <div>
                <Label htmlFor="birthDate">Data de Nascimento</Label>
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
                />
              </div>
              <div className="md:col-span-2">
                <Label htmlFor="address">Endereço</Label>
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
                />
              </div>
              <div className="md:col-span-2">
                <Label>Foto de Perfil</Label>
                <AvatarUploader
                  initialUrl={userData?.avatarUrl || user?.avatarUrl || user?.image}
                  name={personalData.name || userData?.name || user?.name}
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Dados da Empresa */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <Building2 className="w-5 h-5" />
              <span>Dados da Empresa</span>
            </CardTitle>
            <CardDescription>
              Configure as informações da sua empresa
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="companyName">Nome da Empresa</Label>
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
                />
              </div>
              <div>
                <Label htmlFor="companyCnpj">CNPJ</Label>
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
                />
              </div>
              <div>
                <Label htmlFor="companyPhone">Telefone da Empresa</Label>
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
                />
              </div>
              <div>
                <Label htmlFor="companyEmail">Email da Empresa</Label>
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
                />
              </div>
              <div className="md:col-span-2">
                <Label htmlFor="companyAddress">Endereço da Empresa</Label>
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
                />
              </div>
              <div>
                <Label htmlFor="companyWebsite">Website</Label>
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
                />
              </div>
              <div>
                <Label htmlFor="companyLogo">Logo da Empresa (URL)</Label>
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
                />
              </div>
              <div>
                <Label htmlFor="companySize">Porte da Empresa</Label>
                <Select
                  value={companyData.companySize}
                  onValueChange={(value) =>
                    setCompanyData({ ...companyData, companySize: value })
                  }
                >
                  <SelectTrigger>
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
              <div>
                <Label htmlFor="companySector">Setor da Empresa</Label>
                <Select
                  value={companyData.companySector}
                  onValueChange={(value) =>
                    setCompanyData({ ...companyData, companySector: value })
                  }
                >
                  <SelectTrigger>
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
              <div>
                <Label htmlFor="companyFounded">Ano de Fundação</Label>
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
                />
              </div>
              <div>
                <Label htmlFor="companyRevenue">Faturamento Anual</Label>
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
                />
              </div>
              <div>
                <Label htmlFor="companyEmployees">Número de Funcionários</Label>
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
                />
              </div>
              <div className="md:col-span-2">
                <Label htmlFor="companyDescription">Descrição da Empresa</Label>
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
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Botão de Salvar */}
        <Card>
          <CardContent className="pt-6">
            <Button
              onClick={saveUserData}
              disabled={loading}
              className="w-full"
              size="lg"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Salvando...
                </>
              ) : (
                <>
                  <Save className="w-4 h-4 mr-2" />
                  Salvar Todas as Configurações
                </>
              )}
            </Button>
          </CardContent>
        </Card>

        {/* Mensagens de Feedback */}
        {success && (
          <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
            <p className="text-green-800 text-sm">
              ✓ Configurações salvas com sucesso!
            </p>
          </div>
        )}

        {error && (
          <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
            <p className="text-red-800 text-sm">❌ {error}</p>
          </div>
        )}
      </div>
    </TabsContent>
  );
}
