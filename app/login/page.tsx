"use client";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import {
  Eye,
  EyeOff,
  Lock,
  Mail,
  Phone,
  IdCard,
  Building2,
  Home,
} from "lucide-react";
import { signIn, useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import React, { useState } from "react";

// utilitários e máscaras
const onlyDigits = (s: string) => s.replace(/\D/g, "");

const maskCPF = (v: string) => {
  const d = onlyDigits(v).slice(0, 11);
  return d
    .replace(/(\d{3})(\d)/, "$1.$2")
    .replace(/(\d{3})(\d)/, "$1.$2")
    .replace(/(\d{3})(\d{1,2})$/, "$1-$2");
};

const maskPhone = (v: string) => {
  const d = onlyDigits(v).slice(0, 11);
  if (d.length <= 10) {
    return d
      .replace(/^(\d{2})(\d)/g, "($1) $2")
      .replace(/(\d{4})(\d)/, "$1-$2");
  }
  return d
    .replace(/^(\d{2})(\d)/g, "($1) $2")
    .replace(/(\d{5})(\d{1,4})$/, "$1-$2");
};

const maskCNPJ = (v: string) => {
  const d = onlyDigits(v).slice(0, 14);
  return d
    .replace(/^(\d{2})(\d)/, "$1.$2")
    .replace(/^(\d{2})\.(\d{3})(\d)/, "$1.$2.$3")
    .replace(/\.(\d{3})(\d)/, ".$1/$2")
    .replace(/(\d{4})(\d)/, "$1-$2");
};

function cpfIsValid(v: string) {
  const s = onlyDigits(v);
  if (s.length !== 11 || /^(\d)\1{10}$/.test(s)) return false;
  let sum = 0;
  for (let i = 0; i < 9; i++) sum += parseInt(s[i]) * (10 - i);
  let d1 = 11 - (sum % 11);
  if (d1 >= 10) d1 = 0;
  sum = 0;
  for (let i = 0; i < 10; i++) sum += parseInt(s[i]) * (11 - i);
  let d2 = 11 - (sum % 11);
  if (d2 >= 10) d2 = 0;
  return s[9] === String(d1) && s[10] === String(d2);
}

export default function LoginPage() {
  // login
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  // solicitar acesso
  const [showAccessModal, setShowAccessModal] = useState(false);
  const [nameReq, setNameReq] = useState("");
  const [cpfReq, setCpfReq] = useState("");
  const [phoneReq, setPhoneReq] = useState("");
  const [birthDateReq, setBirthDateReq] = useState(""); // YYYY-MM-DD (opcional)
  const [cnpjReq, setCnpjReq] = useState(""); // opcional
  const [addressReq, setAddressReq] = useState(""); // opcional
  const [confirmReq, setConfirmReq] = useState(""); // confirmação de senha
  const [isRequesting, setIsRequesting] = useState(false);

  const { toast } = useToast();
  const { data: session, status } = useSession();
  const router = useRouter();

  React.useEffect(() => {
    if (session) {
      router.push("/dashboard");
    }
  }, [session, router]);

  if (status === "loading" || session) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-gray-50 via-white to-gray-100 w-full">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Carregando...</p>
        </div>
      </div>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      if (!email || !password) {
        toast({
          title: "Erro",
          description: "Por favor, preencha todos os campos",
          variant: "destructive",
        });
        return;
      }

      const result = await signIn("credentials", {
        email,
        password,
        redirect: false,
      });

      if (result?.error) {
        if (result.error === "PENDING_REVIEW") {
          toast({
            title: "Em análise",
            description:
              "Sua solicitação de acesso ainda não foi aprovada. Aguarde a liberação do administrador.",
          });
        } else {
          toast({
            title: "Erro",
            description: "Credenciais inválidas. Tente novamente.",
            variant: "destructive",
          });
        }
        return;
      }

      toast({
        title: "Sucesso",
        description: "Login realizado com sucesso!",
      });
      router.push("/dashboard");
    } catch {
      toast({
        title: "Erro",
        description: "Erro ao fazer login. Tente novamente.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const openAccessModal = () => {
    // mantém e-mail/senha já digitados no form de login
    setShowAccessModal(true);
  };

  const handleRequestAccess = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsRequesting(true);
    try {
      if (!nameReq || !email || !password || !cpfReq || !phoneReq) {
        toast({
          title: "Erro",
          description: "Preencha nome, e-mail, senha, CPF e telefone.",
          variant: "destructive",
        });
        return;
      }

      if (password !== confirmReq) {
        toast({
          title: "Atenção",
          description: "A confirmação de senha não confere.",
          variant: "destructive",
        });
        return;
      }

      if (!cpfIsValid(cpfReq)) {
        toast({
          title: "Atenção",
          description: "Informe um CPF válido.",
          variant: "destructive",
        });
        return;
      }

      const res = await fetch("/api/access-request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: nameReq,
          email,
          password,
          cpf: onlyDigits(cpfReq),
          phone: onlyDigits(phoneReq),
          birthDate: birthDateReq || undefined, // opcional
          cnpj: onlyDigits(cnpjReq) || undefined, // opcional
          address: addressReq || undefined, // opcional
        }),
      });

      if (res.ok) {
        toast({
          title: "Solicitação enviada",
          description:
            "Recebemos sua solicitação. Assim que for aprovada, você poderá acessar o sistema.",
        });
        setShowAccessModal(false);
      } else {
        const { error } = await res.json();
        toast({
          title: "Não foi possível solicitar",
          description: error || "Tente novamente mais tarde.",
          variant: "destructive",
        });
      }
    } catch {
      toast({
        title: "Erro",
        description: "Erro ao enviar solicitação. Tente novamente.",
        variant: "destructive",
      });
    } finally {
      setIsRequesting(false);
    }
  };

  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-gradient-to-br from-gray-50 via-white to-gray-100">
      <div className="w-full max-w-md mx-auto p-8">
        {/* Logo e Header */}
        <div className="text-center mb-8">
          <div className="flex justify-center mb-6">
            <img
              src="/images/zeus-capital-logo.png"
              alt="Dr. Zeus Capital"
              className="h-16 w-auto object-contain"
            />
          </div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            Dr. Zeus Capital
          </h1>
          <p className="text-gray-600 text-lg">CRM Profissional</p>
        </div>

        {/* Card de Login */}
        <Card className="shadow-lg border-0 bg-white">
          <CardHeader className="text-center pb-6">
            <CardTitle className="text-xl font-semibold text-gray-800">
              Acesse sua conta
            </CardTitle>
            <CardDescription className="text-gray-500">
              Entre com suas credenciais para acessar o sistema
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-6 px-8 pb-8">
            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="space-y-2">
                <Label
                  htmlFor="email"
                  className="text-sm font-medium text-gray-700"
                >
                  Email
                </Label>
                <div className="relative">
                  <Mail className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                  <Input
                    id="email"
                    type="email"
                    placeholder="seu@email.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="pl-10 h-12 border-gray-200 focus:border-black focus:ring-black transition-colors"
                    required
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label
                  htmlFor="password"
                  className="text-sm font-medium text-gray-700"
                >
                  Senha
                </Label>
                <div className="relative">
                  <Lock className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                  <Input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    placeholder="Digite sua senha"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="pl-10 pr-10 h-12 border-gray-200 focus:border-black focus:ring-black transition-colors"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-3 h-4 w-4 text-gray-400 hover:text-gray-600 transition-colors"
                  >
                    {showPassword ? <EyeOff /> : <Eye />}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between">
                <label className="flex items-center space-x-2">
                  <input
                    type="checkbox"
                    className="rounded border-gray-300 text-black focus:ring-black"
                  />
                  <span className="text-sm text-gray-600">Lembrar de mim</span>
                </label>
              </div>

              <Button
                type="submit"
                className="w-full h-12 bg-black hover:bg-gray-800 text-white font-medium text-base shadow-lg hover:shadow-xl transition-all duration-200"
                disabled={isLoading}
              >
                {isLoading ? (
                  <div className="flex items-center space-x-2">
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                    <span>Entrando...</span>
                  </div>
                ) : (
                  "Entrar"
                )}
              </Button>
            </form>

            <div className="text-center space-y-2">
              <p className="text-sm text-gray-600">
                Não tem uma conta?{" "}
                <button
                  onClick={openAccessModal}
                  className="text-black hover:text-gray-800 font-medium transition-colors underline-offset-4 hover:underline"
                >
                  Solicite acesso
                </button>
              </p>

              <p className="text-sm text-gray-600">
                Esqueceu sua senha?{" "}
                <a
                  href="/esqueci-senha"
                  className="text-blue-600 hover:text-blue-800 font-medium transition-colors underline-offset-4 hover:underline"
                >
                  Redefinir senha
                </a>
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Footer */}
        <div className="text-center mt-8">
          <p className="text-xs text-gray-500">
            © 2024 Dr. Zeus Capital. Todos os direitos reservados.
          </p>
        </div>
      </div>

      {/* Modal Solicitar Acesso (com todos os campos) */}
      {showAccessModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div
            className="absolute inset-0 bg-black/50"
            onClick={() => setShowAccessModal(false)}
          />
          <div className="relative bg-white rounded-xl w-full max-w-md max-h-[90vh] overflow-y-auto shadow-2xl p-6">
            <h3 className="text-lg font-semibold">Solicitar acesso</h3>
            <p className="text-sm text-gray-500 mt-1 mb-4">
              Preencha seus dados para que possamos analisar seu cadastro.
            </p>

            <form onSubmit={handleRequestAccess} className="grid gap-4">
              <div>
                <Label>Nome completo</Label>
                <Input
                  value={nameReq}
                  onChange={(e) => setNameReq(e.target.value)}
                  placeholder="Seu nome"
                  required
                />
              </div>

              <div>
                <Label>Email</Label>
                <div className="relative">
                  <Mail className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                  <Input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="pl-10"
                    placeholder="seu@email.com"
                    required
                  />
                </div>
              </div>

              <div>
                <Label>CPF</Label>
                <div className="relative">
                  <IdCard className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                  <Input
                    value={cpfReq}
                    onChange={(e) => setCpfReq(maskCPF(e.target.value))}
                    className="pl-10"
                    inputMode="numeric"
                    maxLength={14}
                    placeholder="000.000.000-00"
                    required
                  />
                </div>
              </div>

              <div>
                <Label>Telefone</Label>
                <div className="relative">
                  <Phone className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                  <Input
                    value={phoneReq}
                    onChange={(e) => setPhoneReq(maskPhone(e.target.value))}
                    className="pl-10"
                    inputMode="numeric"
                    maxLength={16}
                    placeholder="(11) 9 9999-9999"
                    required
                  />
                </div>
              </div>

              <div>
                <Label>Data de Nascimento (opcional)</Label>
                <Input
                  type="date"
                  value={birthDateReq}
                  onChange={(e) => setBirthDateReq(e.target.value)}
                />
              </div>

              <div>
                <Label>CNPJ (opcional)</Label>
                <div className="relative">
                  <Building2 className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                  <Input
                    value={cnpjReq}
                    onChange={(e) => setCnpjReq(maskCNPJ(e.target.value))}
                    className="pl-10"
                    inputMode="numeric"
                    maxLength={18}
                    placeholder="00.000.000/0000-00"
                  />
                </div>
              </div>

              <div>
                <Label>Endereço (opcional)</Label>
                <div className="relative">
                  <Home className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                  <Input
                    value={addressReq}
                    onChange={(e) => setAddressReq(e.target.value)}
                    className="pl-10"
                    placeholder="Rua, número, bairro, cidade/UF"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <Label>Senha</Label>
                  <Input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Crie uma senha"
                    required
                  />
                </div>
                <div>
                  <Label>Confirmar senha</Label>
                  <Input
                    type="password"
                    value={confirmReq}
                    onChange={(e) => setConfirmReq(e.target.value)}
                    placeholder="Repita a senha"
                    required
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setShowAccessModal(false)}
                >
                  Cancelar
                </Button>
                <Button type="submit" disabled={isRequesting}>
                  {isRequesting ? "Enviando..." : "Enviar solicitação"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
