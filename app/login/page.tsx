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

  const closeAccessModal = () => {
    // Limpar todos os campos do formulário
    setNameReq("");
    setCpfReq("");
    setPhoneReq("");
    setBirthDateReq("");
    setCnpjReq("");
    setAddressReq("");
    setConfirmReq("");
    setPassword("");
    setShowAccessModal(false);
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
        closeAccessModal();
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
    <div className="min-h-screen w-full flex items-center justify-center bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 relative overflow-hidden">
      {/* Background Effects */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute -top-40 -right-40 w-80 h-80 bg-purple-500 rounded-full mix-blend-multiply filter blur-xl opacity-20 animate-blob"></div>
        <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-blue-500 rounded-full mix-blend-multiply filter blur-xl opacity-20 animate-blob animation-delay-2000"></div>
        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-80 h-80 bg-pink-500 rounded-full mix-blend-multiply filter blur-xl opacity-20 animate-blob animation-delay-4000"></div>
      </div>
      
      <div className="w-full max-w-md mx-auto p-8 relative z-10">
        {/* Logo */}
        <div className="text-center mb-10 animate-fade-in">
          <div className="flex justify-center mb-6">
            <div className="relative">
              <div className="absolute inset-0 bg-gradient-to-r from-purple-600 to-pink-600 rounded-2xl blur-2xl opacity-50 animate-pulse"></div>
            <img
                src="/images/loop-logo-gradient (1).png"
                alt="Loop"
                className="h-28 w-auto object-contain relative z-10 drop-shadow-2xl"
            />
            </div>
          </div>
        </div>

        {/* Card de Login */}
        <Card className="shadow-2xl border-0 bg-white/10 backdrop-blur-xl backdrop-saturate-150 rounded-3xl overflow-hidden border border-white/20">
          <div className="absolute inset-0 bg-gradient-to-br from-white/5 to-transparent"></div>
          <CardHeader className="text-center pb-6 relative z-10">
            <CardTitle className="text-2xl font-bold bg-gradient-to-r from-white to-purple-200 bg-clip-text text-transparent">
              Bem-vindo de volta
            </CardTitle>
            <CardDescription className="text-gray-300 mt-2">
              Entre com suas credenciais para acessar o sistema
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-6 px-8 pb-8 relative z-10">
            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="space-y-2">
                <Label
                  htmlFor="email"
                  className="text-sm font-semibold text-white"
                >
                  Email
                </Label>
                <div className="relative group">
                  <div className="absolute inset-0 bg-gradient-to-r from-purple-600 to-pink-600 rounded-lg opacity-0 group-hover:opacity-20 transition-opacity duration-300 blur-sm"></div>
                  <Mail className="absolute left-4 top-1/2 transform -translate-y-1/2 h-5 w-5 text-purple-300 z-10" />
                  <Input
                    id="email"
                    type="email"
                    placeholder="seu@email.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="pl-12 h-14 bg-white/10 border-white/20 text-white placeholder:text-gray-400 focus:border-purple-500 focus:ring-purple-500/50 backdrop-blur-sm transition-all duration-300 relative z-10"
                    required
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label
                  htmlFor="password"
                  className="text-sm font-semibold text-white"
                >
                  Senha
                </Label>
                <div className="relative group">
                  <div className="absolute inset-0 bg-gradient-to-r from-purple-600 to-pink-600 rounded-lg opacity-0 group-hover:opacity-20 transition-opacity duration-300 blur-sm"></div>
                  <Lock className="absolute left-4 top-1/2 transform -translate-y-1/2 h-5 w-5 text-purple-300 z-10" />
                  <Input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    placeholder="Digite sua senha"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="pl-12 pr-12 h-14 bg-white/10 border-white/20 text-white placeholder:text-gray-400 focus:border-purple-500 focus:ring-purple-500/50 backdrop-blur-sm transition-all duration-300 relative z-10"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-4 top-1/2 transform -translate-y-1/2 h-5 w-5 text-purple-300 hover:text-white transition-colors z-10"
                  >
                    {showPassword ? <EyeOff /> : <Eye />}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between">
                <label className="flex items-center space-x-2 cursor-pointer group">
                  <input
                    type="checkbox"
                    className="rounded border-white/30 bg-white/10 text-purple-600 focus:ring-purple-500/50 cursor-pointer"
                  />
                  <span className="text-sm text-gray-300 group-hover:text-white transition-colors">Lembrar de mim</span>
                </label>
              </div>

              <Button
                type="submit"
                className="w-full h-14 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white font-semibold text-base shadow-2xl hover:shadow-purple-500/50 transition-all duration-300 transform hover:scale-[1.02] active:scale-[0.98] rounded-xl"
                disabled={isLoading}
              >
                {isLoading ? (
                  <div className="flex items-center space-x-2">
                    <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                    <span>Entrando...</span>
                  </div>
                ) : (
                  "Entrar"
                )}
              </Button>
            </form>

            <div className="text-center space-y-3 pt-4">
              <p className="text-sm text-gray-300">
                Não tem uma conta?{" "}
                <button
                  onClick={openAccessModal}
                  className="text-purple-300 hover:text-white font-semibold transition-colors underline-offset-4 hover:underline"
                >
                  Solicite acesso
                </button>
              </p>

              <p className="text-sm text-gray-300">
                Esqueceu sua senha?{" "}
                <a
                  href="/esqueci-senha"
                  className="text-purple-300 hover:text-white font-semibold transition-colors underline-offset-4 hover:underline"
                >
                  Redefinir senha
                </a>
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Footer */}
        <div className="text-center mt-8">
          <p className="text-xs text-gray-400">
            © 2024 Loop. Todos os direitos reservados.
          </p>
        </div>
      </div>

      {/* Modal Solicitar Acesso (com todos os campos) */}
      {showAccessModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/70 backdrop-blur-sm"
            onClick={closeAccessModal}
          />
          <div className="relative bg-gradient-to-br from-slate-900 to-purple-900 rounded-3xl w-full max-w-md max-h-[90vh] overflow-y-auto shadow-2xl p-8 border border-white/20 backdrop-blur-xl">
            <h3 className="text-2xl font-bold bg-gradient-to-r from-white to-purple-200 bg-clip-text text-transparent mb-2">Solicitar acesso</h3>
            <p className="text-sm text-gray-300 mt-1 mb-6">
              Preencha seus dados para que possamos analisar seu cadastro.
            </p>

            <form onSubmit={handleRequestAccess} className="grid gap-5">
              <div>
                <Label className="text-white mb-2 block">Nome completo</Label>
                <Input
                  value={nameReq}
                  onChange={(e) => setNameReq(e.target.value)}
                  placeholder="Seu nome"
                  className="bg-white/10 border-white/20 text-white placeholder:text-gray-400 focus:border-purple-500"
                  required
                />
              </div>

              <div>
                <Label className="text-white mb-2 block">Email</Label>
                <div className="relative">
                  <Mail className="absolute left-3 top-3 h-4 w-4 text-purple-300" />
                  <Input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="pl-10 bg-white/10 border-white/20 text-white placeholder:text-gray-400 focus:border-purple-500"
                    placeholder="seu@email.com"
                    required
                  />
                </div>
              </div>

              <div>
                <Label className="text-white mb-2 block">CPF</Label>
                <div className="relative">
                  <IdCard className="absolute left-3 top-3 h-4 w-4 text-purple-300" />
                  <Input
                    value={cpfReq}
                    onChange={(e) => setCpfReq(maskCPF(e.target.value))}
                    className="pl-10 bg-white/10 border-white/20 text-white placeholder:text-gray-400 focus:border-purple-500"
                    inputMode="numeric"
                    maxLength={14}
                    placeholder="000.000.000-00"
                    required
                  />
                </div>
              </div>

              <div>
                <Label className="text-white mb-2 block">Telefone</Label>
                <div className="relative">
                  <Phone className="absolute left-3 top-3 h-4 w-4 text-purple-300" />
                  <Input
                    value={phoneReq}
                    onChange={(e) => setPhoneReq(maskPhone(e.target.value))}
                    className="pl-10 bg-white/10 border-white/20 text-white placeholder:text-gray-400 focus:border-purple-500"
                    inputMode="numeric"
                    maxLength={16}
                    placeholder="(11) 9 9999-9999"
                    required
                  />
                </div>
              </div>

              <div>
                <Label className="text-white mb-2 block">Data de Nascimento (opcional)</Label>
                <Input
                  type="date"
                  value={birthDateReq}
                  onChange={(e) => setBirthDateReq(e.target.value)}
                  className="bg-white/10 border-white/20 text-white focus:border-purple-500"
                />
              </div>

              <div>
                <Label className="text-white mb-2 block">CNPJ (opcional)</Label>
                <div className="relative">
                  <Building2 className="absolute left-3 top-3 h-4 w-4 text-purple-300" />
                  <Input
                    value={cnpjReq}
                    onChange={(e) => setCnpjReq(maskCNPJ(e.target.value))}
                    className="pl-10 bg-white/10 border-white/20 text-white placeholder:text-gray-400 focus:border-purple-500"
                    inputMode="numeric"
                    maxLength={18}
                    placeholder="00.000.000/0000-00"
                  />
                </div>
              </div>

              <div>
                <Label className="text-white mb-2 block">Endereço (opcional)</Label>
                <div className="relative">
                  <Home className="absolute left-3 top-3 h-4 w-4 text-purple-300" />
                  <Input
                    value={addressReq}
                    onChange={(e) => setAddressReq(e.target.value)}
                    className="pl-10 bg-white/10 border-white/20 text-white placeholder:text-gray-400 focus:border-purple-500"
                    placeholder="Rua, número, bairro, cidade/UF"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <Label className="text-white mb-2 block">Senha</Label>
                  <Input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="bg-white/10 border-white/20 text-white placeholder:text-gray-400 focus:border-purple-500"
                    placeholder="Crie uma senha"
                    required
                  />
                </div>
                <div>
                  <Label className="text-white mb-2 block">Confirmar senha</Label>
                  <Input
                    type="password"
                    value={confirmReq}
                    onChange={(e) => setConfirmReq(e.target.value)}
                    className="bg-white/10 border-white/20 text-white placeholder:text-gray-400 focus:border-purple-500"
                    placeholder="Repita a senha"
                    required
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-4">
                <Button
                  type="button"
                  variant="outline"
                  onClick={closeAccessModal}
                  className="bg-white/5 border-white/30 text-white hover:bg-white/20 hover:border-white/40 transition-all duration-200"
                >
                  Cancelar
                </Button>
                <Button 
                  type="submit" 
                  disabled={isRequesting}
                  className="bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white"
                >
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
