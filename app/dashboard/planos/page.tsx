"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Check, Sparkles, Zap, Crown, Building2, Loader2 } from "lucide-react";
import { toast } from "sonner";

const plans = [
  {
    id: "essencial",
    name: "Essencial",
    description: "Para autônomos e pequenos times começarem com estrutura",
    price: 197,
    priceUnit: "mês",
    popular: false,
    paymentUrl: "https://pay.kiwify.com.br/02SNAcR",
    features: [
      { text: "WHATSAPPS CONECTADOS: 2 inclusos", highlight: true },
      { text: "USUÁRIOS: 1 usuário", highlight: true },
      { text: "EXTRAS: +R$35/mês por WhatsApp, +R$95/mês por usuário", highlight: true },
      { text: "Dashboard completo" },
      { text: "Funis básicos" },
      { text: "Simuladores" },
      { text: "Propostas" },
      { text: "Agenda" },
      { text: "Automações simples" },
    ],
    icon: Sparkles,
    color: "from-blue-500 to-cyan-500",
  },
  {
    id: "profissional",
    name: "Profissional",
    description: "Para quem já tem volume e precisa escalar com previsibilidade",
    price: 297,
    priceUnit: "mês",
    popular: true,
    paymentUrl: "https://pay.kiwify.com.br/G3I5OD2",
    features: [
      { text: "USUÁRIOS: 3 usuários", highlight: true },
      { text: "WHATS POR USUÁRIO: até 5 por usuário (até 10)", highlight: true },
      { text: "EXTRAS: +R$20/mês por WhatsApp, +R$65/mês por usuário", highlight: true },
      { text: "IA básica personalizada" },
      { text: "Funis profissionais" },
      { text: "Relatórios automáticos" },
      { text: "Todos os recursos do Essencial" },
    ],
    icon: Zap,
    color: "from-purple-500 to-pink-500",
  },
  {
    id: "gestor",
    name: "Gestor",
    description: "Para gestores que lideram equipes comerciais e querem controle total",
    price: 750,
    priceUnit: "mês",
    popular: false,
    paymentUrl: "https://pay.kiwify.com.br/jUTnHAd",
    features: [
      { text: "CONSULTORES: Consultores com até 10 Whats cada", highlight: true },
      { text: "MÓDULO GESTOR: Monitoramento completo de equipe", highlight: true },
      { text: "Todos os recursos de gestão" },
      { text: "Performance e relatórios" },
      { text: "Visão 360 da operação" },
      { text: "Todos os recursos do Profissional" },
    ],
    icon: Crown,
    color: "from-amber-500 to-orange-500",
  },
  {
    id: "empresarial",
    name: "Empresarial",
    description: "Para operações estruturadas com até 10 pessoas no time",
    price: null,
    priceText: "Negociar valor",
    popular: false,
    features: [
      { text: "EQUIPE: até 10 pessoas", highlight: true },
      { text: "WHATS POR PESSOA: até 10 por usuário", highlight: true },
      { text: "Loop completo" },
      { text: "Gestão centralizada" },
      { text: "Relatórios avançados" },
      { text: "Suporte priorizado" },
      { text: "Todos os recursos do Gestor" },
    ],
    icon: Building2,
    color: "from-indigo-500 to-purple-500",
  },
];

export default function PlanosPage() {
  const [loadingPlan, setLoadingPlan] = useState<string | null>(null);

  // Verificar parâmetros da URL para mensagens de sucesso/cancelamento
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const success = urlParams.get("success");
    const canceled = urlParams.get("canceled");

    if (success === "true") {
      toast.success("Pagamento processado!", {
        description: "Seu plano foi ativado com sucesso. Aproveite!",
      });
      // Limpar parâmetros da URL
      window.history.replaceState({}, document.title, window.location.pathname);
    }

    if (canceled === "true") {
      toast.info("Pagamento cancelado", {
        description: "Você pode tentar novamente quando desejar.",
      });
      // Limpar parâmetros da URL
      window.history.replaceState({}, document.title, window.location.pathname);
    }
  }, []);

  const handleSelectPlan = async (planId: string) => {
    if (planId === "empresarial") {
      toast.info("Plano Empresarial", {
        description: "Entre em contato conosco para negociar o plano empresarial personalizado.",
        duration: 5000,
      });
      return;
    }

    // Encontrar o plano e redirecionar diretamente para o link de pagamento
    const plan = plans.find((p) => p.id === planId);
    if (plan && plan.paymentUrl) {
      window.location.href = plan.paymentUrl;
      return;
    }

    // Fallback para o método antigo se não houver paymentUrl
    setLoadingPlan(planId);
    try {
      // Chamar API para criar checkout Kiwifi
      const response = await fetch("/api/payment/create-checkout", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          planId,
        }),
      });

      const data = await response.json();

      if (data.success) {
        if (data.redirectToContact) {
          toast.info("Plano Empresarial", {
            description: "Entre em contato conosco para negociar o plano empresarial.",
          });
          return;
        }

        if (data.checkoutUrl) {
          // Redirecionar para o checkout da Kiwifi
          window.location.href = data.checkoutUrl;
        } else {
          toast.error("Erro ao processar pagamento", {
            description: "URL de checkout não disponível. Tente novamente.",
          });
        }
      } else {
        toast.error("Erro ao processar pagamento", {
          description: data.error || "Não foi possível criar o checkout. Tente novamente.",
        });
      }
    } catch (error) {
      console.error("Erro ao criar checkout:", error);
      toast.error("Erro ao processar pagamento", {
        description: "Ocorreu um erro ao iniciar o pagamento. Tente novamente.",
      });
    } finally {
      setLoadingPlan(null);
    }
  };

  return (
    <div className="flex-1 space-y-8 p-6 pt-6">
      {/* Header Section */}
      <div className="flex items-center justify-between space-y-2 relative">
        <div className="relative z-10">
          <div className="absolute -inset-4 bg-gradient-to-r from-purple-600/10 to-pink-600/10 rounded-3xl blur-2xl -z-10"></div>
          <h2 className="text-5xl font-bold tracking-tight bg-gradient-to-r from-purple-600 via-pink-600 to-purple-600 bg-clip-text text-transparent animate-gradient">
            Escolha o plano ideal para sua operação
          </h2>
          <p className="text-gray-600 mt-3 text-lg font-medium">
            De autônomos a equipes comerciais completas. Escale conforme seu negócio cresce.
          </p>
        </div>
      </div>

      {/* Plans Grid */}
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4 mt-8">
        {plans.map((plan) => {
          const Icon = plan.icon;
          const isPopular = plan.popular;
          const isLoading = loadingPlan === plan.id;

          return (
            <Card
              key={plan.id}
              className={`relative overflow-hidden border-0 shadow-xl bg-white/80 backdrop-blur-xl border-purple-100/50 hover:shadow-2xl transition-all duration-500 transform hover:scale-[1.02] ${
                isPopular
                  ? "ring-2 ring-purple-500 ring-offset-2 ring-offset-white"
                  : ""
              }`}
            >
              {/* Popular Badge */}
              {isPopular && (
                <div className="absolute top-0 right-0 z-10">
                  <Badge className="bg-gradient-to-r from-purple-600 to-pink-600 text-white border-0 shadow-lg rounded-bl-lg rounded-tr-none rounded-tl-none px-4 py-1 font-semibold">
                    Mais Popular
                  </Badge>
                </div>
              )}

              {/* Animated Background Gradient */}
              <div className="absolute inset-0 bg-gradient-to-br from-purple-600/0 via-pink-600/0 to-purple-600/0 group-hover:from-purple-600/5 group-hover:via-pink-600/5 group-hover:to-purple-600/5 transition-all duration-500"></div>

              {/* Glow Effect */}
              <div className={`absolute -inset-1 bg-gradient-to-r ${plan.color} rounded-2xl opacity-0 hover:opacity-10 blur-xl transition-opacity duration-500 -z-10`}></div>

              <CardHeader className="relative z-10 pb-4 border-b border-purple-100/50">
                <div className="flex items-center gap-3 mb-2">
                  <div className={`p-3 rounded-xl bg-gradient-to-br ${plan.color} shadow-lg`}>
                    <Icon className="h-6 w-6 text-white" />
                  </div>
                  <CardTitle className="text-2xl font-bold text-gray-900">
                    {plan.name}
                  </CardTitle>
                </div>
                <p className="text-sm text-gray-600 mt-2">{plan.description}</p>
              </CardHeader>

              <CardContent className="relative z-10 pt-6">
                {/* Price */}
                <div className="mb-6">
                  {plan.price ? (
                    <div className="flex items-baseline gap-1">
                      <span className="text-4xl font-bold bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent">
                        R${plan.price}
                      </span>
                      <span className="text-gray-600 font-medium">/{plan.priceUnit}</span>
                    </div>
                  ) : (
                    <div className="text-3xl font-bold bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent">
                      {plan.priceText}
                    </div>
                  )}
                </div>

                {/* Features */}
                <ul className="space-y-3 mb-6">Começar agora
                  {plan.features.map((feature, index) => (
                    <li
                      key={index}
                      className={`flex items-start gap-2 ${
                        feature.highlight
                          ? "font-semibold text-purple-900"
                          : "text-gray-700"
                      }`}
                    >
                      <div className={`p-0.5 rounded-full mt-1 ${
                        feature.highlight
                          ? "bg-gradient-to-r from-purple-500 to-pink-500"
                          : "bg-green-500"
                      }`}>
                        <Check className="h-3 w-3 text-white" />
                      </div>
                      <span className="text-sm leading-relaxed">{feature.text}</span>
                    </li>
                  ))}
                </ul>

                {/* CTA Button */}
                <Button
                  onClick={() => handleSelectPlan(plan.id)}
                  disabled={isLoading}
                  className={`w-full font-semibold rounded-xl transition-all duration-300 ${
                    isPopular
                      ? "bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white shadow-lg hover:shadow-purple-500/50"
                      : "bg-white border-2 border-purple-200 text-purple-700 hover:bg-purple-50 hover:border-purple-400"
                  }`}
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Processando...
                    </>
                  ) : plan.id === "empresarial" ? (
                    "Entrar em contato"
                  ) : (
                    "Começar agora"
                  )}
                </Button>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Additional Info */}
      <div className="mt-8 p-6 bg-gradient-to-r from-purple-50 to-pink-50 rounded-xl border border-purple-100/50">
        <h3 className="text-lg font-semibold text-gray-900 mb-2">
          💳 Pagamento seguro via Kiwifi
        </h3>
        <p className="text-sm text-gray-600">
          Todos os planos incluem pagamento recorrente mensal. Você pode cancelar a qualquer momento.
          Aceitamos cartão de crédito, débito e PIX.
        </p>
      </div>
    </div>
  );
}

