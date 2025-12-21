"use client";

import { useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Check,
  Sparkles,
  Zap,
  Crown,
  Building2,
  ArrowRight,
  Users,
  MessageCircle,
  TrendingUp,
  Calculator,
  Calendar,
  Send,
  Shield,
  BarChart3,
  Star,
  CheckCircle2,
} from "lucide-react";

const plans = [
  {
    id: "essencial",
    name: "Essencial",
    description: "Para autônomos e pequenos times começarem com estrutura",
    price: 197,
    priceUnit: "mês",
    popular: false,
    paymentUrl: "https://pay.kiwify.com.br/2DAJp6n",
    features: [
      "2 WhatsApps conectados",
      "1 usuário",
      "Dashboard completo",
      "Funis básicos",
      "Simuladores",
      "Propostas",
      "Agenda",
      "Automações simples",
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
      "3 usuários",
      "Até 5 Whats por usuário",
      "IA básica personalizada",
      "Funis profissionais",
      "Relatórios automáticos",
      "Todos os recursos do Essencial",
    ],
    icon: Zap,
    color: "from-purple-500 to-pink-500",
  },
  {
    id: "gestor",
    name: "Gestor",
    description: "Para gestores que lideram equipes comerciais",
    price: 750,
    priceUnit: "mês",
    popular: false,
    paymentUrl: "https://pay.kiwify.com.br/jUTnHAd",
    features: [
      "Consultores ilimitados",
      "Até 10 Whats por consultor",
      "Módulo gestor completo",
      "Performance e relatórios",
      "Visão 360 da operação",
      "Todos os recursos do Profissional",
    ],
    icon: Crown,
    color: "from-amber-500 to-orange-500",
  },
  {
    id: "empresarial",
    name: "Empresarial",
    description: "Para operações estruturadas com até 10 pessoas",
    price: null,
    priceText: "Sob consulta",
    popular: false,
    features: [
      "Até 10 pessoas na equipe",
      "Até 10 Whats por usuário",
      "Loop completo",
      "Gestão centralizada",
      "Relatórios avançados",
      "Suporte priorizado",
    ],
    icon: Building2,
    color: "from-indigo-500 to-purple-500",
  },
];

const features = [
  {
    icon: MessageCircle,
    title: "WhatsApp Integrado",
    description: "Gerencie conversas, envie mensagens em massa e automatize atendimentos diretamente do CRM.",
    color: "from-green-500 to-emerald-500",
  },
  {
    icon: TrendingUp,
    title: "Pipeline Inteligente",
    description: "Visualize todo o funil de vendas, acompanhe leads e feche mais negócios com eficiência.",
    color: "from-blue-500 to-cyan-500",
  },
  {
    icon: Calculator,
    title: "Simuladores",
    description: "Crie e envie simulações personalizadas para seus clientes de forma rápida e profissional.",
    color: "from-purple-500 to-pink-500",
  },
  {
    icon: Calendar,
    title: "Agenda Google",
    description: "Integração completa com Google Calendar para gerenciar reuniões e eventos.",
    color: "from-orange-500 to-red-500",
  },
  {
    icon: Send,
    title: "Campanhas",
    description: "Crie e gerencie campanhas de marketing com segmentação avançada e automações.",
    color: "from-indigo-500 to-purple-500",
  },
  {
    icon: BarChart3,
    title: "Relatórios",
    description: "Acompanhe métricas, performance da equipe e resultados com relatórios detalhados.",
    color: "from-pink-500 to-rose-500",
  },
];

const testimonials = [
  {
    name: "Carlos Silva",
    role: "Diretor Comercial",
    company: "Empresa XYZ",
    text: "O Loop transformou nossa operação. Aumentamos as vendas em 40% no primeiro mês.",
    avatar: "CS",
  },
  {
    name: "Maria Santos",
    role: "Gerente de Vendas",
    company: "Comércio ABC",
    text: "A integração com WhatsApp é incrível. Atendemos mais clientes em menos tempo.",
    avatar: "MS",
  },
  {
    name: "João Oliveira",
    role: "CEO",
    company: "Startup Tech",
    text: "O melhor CRM que já usamos. Interface intuitiva e funcionalidades poderosas.",
    avatar: "JO",
  },
];

export default function LandingPage() {
  const scrollToPlans = () => {
    const element = document.getElementById("planos");
    element?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <div className="min-h-screen bg-white">
      {/* Navigation Bar */}
      <nav className="fixed top-0 w-full z-50 bg-white/90 backdrop-blur-xl border-b border-purple-100/50 shadow-sm">
        <div className="container mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="h-10 w-auto relative">
              <div className="absolute inset-0 bg-gradient-to-r from-purple-600/20 to-pink-600/20 rounded-2xl blur-xl -z-10"></div>
              <img
                src="/images/loop-logo-gradient (1).png"
                alt="Loop"
                className="h-full w-auto object-contain drop-shadow-lg"
              />
            </div>
            <div className="flex items-center gap-4">
              <Button
                variant="ghost"
                onClick={scrollToPlans}
                className="text-gray-700 hover:text-purple-600 font-medium"
              >
                Planos
              </Button>
              <Link href="/login">
                <Button
                  variant="outline"
                  className="border-purple-200 text-purple-700 hover:bg-purple-50 font-medium"
                >
                  Entrar
                </Button>
              </Link>
              <Link href="/login">
                <Button className="bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white shadow-lg hover:shadow-purple-500/50 transition-all duration-300 font-semibold">
                  Começar agora
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="pt-32 pb-20 px-6 relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-purple-50/50 via-white to-pink-50/50"></div>
        <div className="container mx-auto max-w-6xl relative z-10">
          <div className="text-center space-y-8">
            <div className="inline-block">
              <Badge className="bg-gradient-to-r from-purple-100 to-pink-100 text-purple-700 border-purple-200 px-4 py-2 text-sm font-semibold mb-6">
                🚀 A solução completa para seu negócio
              </Badge>
            </div>
            <h1 className="text-6xl md:text-7xl font-bold tracking-tight">
              <span className="bg-gradient-to-r from-purple-600 via-pink-600 to-purple-600 bg-clip-text text-transparent animate-gradient">
                Gerencie seu negócio
              </span>
              <br />
              <span className="text-gray-900">com inteligência e eficiência</span>
            </h1>
            <p className="text-xl md:text-2xl text-gray-600 max-w-3xl mx-auto font-medium">
              CRM completo com WhatsApp integrado, pipeline de vendas, simuladores,
              agenda Google e muito mais. Tudo em um só lugar para acelerar seus resultados.
            </p>
            <div className="flex items-center justify-center gap-4 pt-4">
              <Link href="/login">
                <Button
                  size="lg"
                  className="bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white shadow-lg hover:shadow-purple-500/50 transition-all duration-300 text-lg px-8 py-6 font-semibold rounded-xl"
                >
                  Começar gratuitamente
                  <ArrowRight className="ml-2 h-5 w-5" />
                </Button>
              </Link>
              <Button
                size="lg"
                variant="outline"
                onClick={scrollToPlans}
                className="border-2 border-purple-200 text-purple-700 hover:bg-purple-50 text-lg px-8 py-6 font-semibold rounded-xl"
              >
                Ver planos
              </Button>
            </div>
            <div className="pt-8">
              <div className="inline-flex items-center gap-2 text-sm text-gray-600">
                <CheckCircle2 className="h-5 w-5 text-green-500" />
                <span>Teste grátis por 7 dias</span>
                <span className="mx-2">•</span>
                <CheckCircle2 className="h-5 w-5 text-green-500" />
                <span>Sem cartão de crédito</span>
                <span className="mx-2">•</span>
                <CheckCircle2 className="h-5 w-5 text-green-500" />
                <span>Cancele quando quiser</span>
              </div>
            </div>
          </div>

          {/* Hero Image/Demo */}
          <div className="mt-16 rounded-2xl overflow-hidden shadow-2xl border border-purple-100/50 hover:shadow-purple-500/20 transition-shadow duration-500">
            <div className="bg-gradient-to-br from-purple-50 via-white to-pink-50 p-8">
              <div className="bg-white rounded-xl p-6 shadow-lg border border-purple-100/50">
                <div className="space-y-4">
                  {/* Browser Window */}
                  <div className="flex gap-2 mb-4">
                    <div className="w-3 h-3 rounded-full bg-red-500"></div>
                    <div className="w-3 h-3 rounded-full bg-yellow-500"></div>
                    <div className="w-3 h-3 rounded-full bg-green-500"></div>
                    <div className="ml-4 flex-1 bg-gray-100 rounded-full h-6 px-4 text-xs text-gray-500 flex items-center">
                      loop.com/dashboard
                    </div>
                  </div>
                  {/* Dashboard Preview */}
                  <div className="space-y-3">
                    <div className="grid grid-cols-3 gap-3">
                      <div className="h-24 bg-gradient-to-br from-purple-500 to-pink-500 rounded-lg shadow-md flex items-center justify-center">
                        <MessageCircle className="h-8 w-8 text-white" />
                      </div>
                      <div className="h-24 bg-gradient-to-br from-blue-500 to-cyan-500 rounded-lg shadow-md flex items-center justify-center">
                        <TrendingUp className="h-8 w-8 text-white" />
                      </div>
                      <div className="h-24 bg-gradient-to-br from-green-500 to-emerald-500 rounded-lg shadow-md flex items-center justify-center">
                        <Users className="h-8 w-8 text-white" />
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div className="h-20 bg-gradient-to-r from-indigo-100 to-purple-100 rounded-lg border border-purple-200/50 flex items-center justify-center">
                        <Calculator className="h-6 w-6 text-purple-600" />
                      </div>
                      <div className="h-20 bg-gradient-to-r from-pink-100 to-rose-100 rounded-lg border border-pink-200/50 flex items-center justify-center">
                        <Calendar className="h-6 w-6 text-pink-600" />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20 px-6 bg-gradient-to-b from-white to-purple-50/30">
        <div className="container mx-auto max-w-6xl">
          <div className="text-center mb-16">
            <h2 className="text-4xl md:text-5xl font-bold mb-4">
              <span className="bg-gradient-to-r from-purple-600 via-pink-600 to-purple-600 bg-clip-text text-transparent">
                Tudo que você precisa
              </span>
              <br />
              <span className="text-gray-900">para vender mais</span>
            </h2>
            <p className="text-xl text-gray-600 max-w-2xl mx-auto">
              Funcionalidades poderosas desenvolvidas para transformar sua operação comercial
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map((feature, index) => {
              const Icon = feature.icon;
              return (
                <Card
                  key={index}
                  className="border-0 shadow-lg bg-white/80 backdrop-blur-xl border-purple-100/50 hover:shadow-2xl transition-all duration-500 transform hover:scale-[1.02] hover:-translate-y-1 group"
                >
                  <CardHeader>
                    <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${feature.color} p-3 mb-4 shadow-lg group-hover:scale-110 transition-transform duration-300`}>
                      <Icon className="h-6 w-6 text-white" />
                    </div>
                    <CardTitle className="text-xl font-bold text-gray-900">
                      {feature.title}
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-gray-600 leading-relaxed">{feature.description}</p>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>
      </section>

      {/* Plans Section */}
      <section id="planos" className="py-20 px-6 bg-white">
        <div className="container mx-auto max-w-7xl">
          <div className="text-center mb-16">
            <h2 className="text-4xl md:text-5xl font-bold mb-4">
              <span className="bg-gradient-to-r from-purple-600 via-pink-600 to-purple-600 bg-clip-text text-transparent">
                Escolha o plano ideal
              </span>
              <br />
              <span className="text-gray-900">para sua operação</span>
            </h2>
            <p className="text-xl text-gray-600 max-w-2xl mx-auto">
              De autônomos a equipes comerciais completas. Escale conforme seu negócio cresce.
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            {plans.map((plan) => {
              const Icon = plan.icon;
              const isPopular = plan.popular;

              return (
                <Card
                  key={plan.id}
                  className={`relative overflow-hidden border-0 shadow-xl bg-white/80 backdrop-blur-xl border-purple-100/50 hover:shadow-2xl transition-all duration-500 transform hover:scale-[1.02] ${
                    isPopular
                      ? "ring-2 ring-purple-500 ring-offset-2 ring-offset-white"
                      : ""
                  }`}
                >
                  {isPopular && (
                    <div className="absolute top-0 right-0 z-10">
                      <Badge className="bg-gradient-to-r from-purple-600 to-pink-600 text-white border-0 shadow-lg rounded-bl-lg rounded-tr-none rounded-tl-none px-4 py-1 font-semibold">
                        Mais Popular
                      </Badge>
                    </div>
                  )}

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

                    <ul className="space-y-3 mb-6">
                      {plan.features.map((feature, index) => (
                        <li key={index} className="flex items-start gap-2 text-gray-700">
                          <div className="p-0.5 rounded-full bg-green-500 mt-1">
                            <Check className="h-3 w-3 text-white" />
                          </div>
                          <span className="text-sm leading-relaxed">{feature}</span>
                        </li>
                      ))}
                    </ul>

                    {plan.id === "empresarial" ? (
                      <Link href="/login">
                        <Button
                          className={`w-full font-semibold rounded-xl transition-all duration-300 ${
                            isPopular
                              ? "bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white shadow-lg hover:shadow-purple-500/50"
                              : "bg-white border-2 border-purple-200 text-purple-700 hover:bg-purple-50 hover:border-purple-400"
                          }`}
                        >
                          Entrar em contato
                        </Button>
                      </Link>
                    ) : plan.paymentUrl ? (
                      <a href={plan.paymentUrl} target="_blank" rel="noopener noreferrer">
                        <Button
                          className={`w-full font-semibold rounded-xl transition-all duration-300 ${
                            isPopular
                              ? "bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white shadow-lg hover:shadow-purple-500/50"
                              : "bg-white border-2 border-purple-200 text-purple-700 hover:bg-purple-50 hover:border-purple-400"
                          }`}
                        >
                          Começar agora
                        </Button>
                      </a>
                    ) : (
                      <Link href="/login">
                        <Button
                          className={`w-full font-semibold rounded-xl transition-all duration-300 ${
                            isPopular
                              ? "bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white shadow-lg hover:shadow-purple-500/50"
                              : "bg-white border-2 border-purple-200 text-purple-700 hover:bg-purple-50 hover:border-purple-400"
                          }`}
                        >
                          Começar agora
                        </Button>
                      </Link>
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>
      </section>

      {/* Testimonials Section */}
      <section className="py-20 px-6 bg-gradient-to-br from-purple-50/50 via-white to-pink-50/50">
        <div className="container mx-auto max-w-6xl">
          <div className="text-center mb-16">
            <h2 className="text-4xl md:text-5xl font-bold mb-4">
              <span className="text-gray-900">O que nossos clientes</span>
              <br />
              <span className="bg-gradient-to-r from-purple-600 via-pink-600 to-purple-600 bg-clip-text text-transparent">
                estão falando
              </span>
            </h2>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            {testimonials.map((testimonial, index) => (
              <Card
                key={index}
                className="border-0 shadow-lg bg-white/80 backdrop-blur-xl border-purple-100/50 hover:shadow-xl transition-all duration-300"
              >
                <CardContent className="p-6">
                  <div className="flex items-center gap-1 mb-4">
                    {[...Array(5)].map((_, i) => (
                      <Star key={i} className="h-4 w-4 fill-yellow-400 text-yellow-400" />
                    ))}
                  </div>
                  <p className="text-gray-700 mb-6 leading-relaxed italic">
                    "{testimonial.text}"
                  </p>
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-full bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center text-white font-bold">
                      {testimonial.avatar}
                    </div>
                    <div>
                      <p className="font-semibold text-gray-900">{testimonial.name}</p>
                      <p className="text-sm text-gray-600">
                        {testimonial.role} • {testimonial.company}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 px-6 bg-gradient-to-r from-purple-600 via-pink-600 to-purple-600 relative overflow-hidden">
        <div className="absolute inset-0 opacity-20">
          <div className="absolute inset-0" style={{
            backgroundImage: `radial-gradient(circle at 2px 2px, white 1px, transparent 0)`,
            backgroundSize: '40px 40px'
          }}></div>
        </div>
        <div className="container mx-auto max-w-4xl text-center relative z-10">
          <h2 className="text-4xl md:text-5xl font-bold text-white mb-6">
            Pronto para transformar seu negócio?
          </h2>
          <p className="text-xl text-white/90 mb-8 max-w-2xl mx-auto">
            Comece hoje mesmo e veja a diferença que um CRM completo faz na sua operação comercial.
          </p>
          <div className="flex items-center justify-center gap-4 flex-wrap">
            <Link href="/login">
              <Button
                size="lg"
                className="bg-white text-purple-600 hover:bg-gray-50 shadow-xl hover:shadow-2xl transition-all duration-300 text-lg px-8 py-6 font-semibold rounded-xl"
              >
                Começar gratuitamente
                <ArrowRight className="ml-2 h-5 w-5" />
              </Button>
            </Link>
            <Link href="/login">
              <Button
                size="lg"
                variant="outline"
                className="border-2 border-white text-white hover:bg-white/10 text-lg px-8 py-6 font-semibold rounded-xl"
              >
                Falar com vendas
              </Button>
            </Link>
          </div>
          <div className="mt-8 flex items-center justify-center gap-6 text-white/80 text-sm">
            <div className="flex items-center gap-2">
              <Shield className="h-4 w-4" />
              <span>Pagamento 100% seguro</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4" />
              <span>Suporte dedicado</span>
            </div>
            <div className="flex items-center gap-2">
              <Users className="h-4 w-4" />
              <span>Mais de 1000+ clientes</span>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-gray-900 text-white py-12 px-6">
        <div className="container mx-auto max-w-6xl">
          <div className="grid md:grid-cols-4 gap-8 mb-8">
            <div>
              <div className="h-8 w-auto mb-4">
                <img
                  src="/images/loop-logo-gradient (1).png"
                  alt="Loop"
                  className="h-full w-auto object-contain brightness-0 invert"
                />
              </div>
              <p className="text-gray-400 text-sm">
                O CRM completo para transformar sua operação comercial.
              </p>
            </div>
            <div>
              <h3 className="font-semibold mb-4">Produto</h3>
              <ul className="space-y-2 text-sm text-gray-400">
                <li>
                  <a href="#planos" className="hover:text-white transition-colors">
                    Planos
                  </a>
                </li>
                <li>
                  <a href="#" className="hover:text-white transition-colors">
                    Funcionalidades
                  </a>
                </li>
                <li>
                  <a href="#" className="hover:text-white transition-colors">
                    Integrações
                  </a>
                </li>
              </ul>
            </div>
            <div>
              <h3 className="font-semibold mb-4">Empresa</h3>
              <ul className="space-y-2 text-sm text-gray-400">
                <li>
                  <a href="#" className="hover:text-white transition-colors">
                    Sobre nós
                  </a>
                </li>
                <li>
                  <a href="#" className="hover:text-white transition-colors">
                    Blog
                  </a>
                </li>
                <li>
                  <a href="#" className="hover:text-white transition-colors">
                    Contato
                  </a>
                </li>
              </ul>
            </div>
            <div>
              <h3 className="font-semibold mb-4">Suporte</h3>
              <ul className="space-y-2 text-sm text-gray-400">
                <li>
                  <a href="#" className="hover:text-white transition-colors">
                    Central de Ajuda
                  </a>
                </li>
                <li>
                  <a href="#" className="hover:text-white transition-colors">
                    Documentação
                  </a>
                </li>
                <li>
                  <a href="#" className="hover:text-white transition-colors">
                    Status
                  </a>
                </li>
              </ul>
            </div>
          </div>
          <div className="border-t border-gray-800 pt-8 text-center text-sm text-gray-400">
            <p>© 2025 Loop. Todos os direitos reservados.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}

