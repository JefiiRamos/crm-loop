import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { getServerAuth } from "@/lib/server-auth" 

const KIWIFY_API_URL =
  process.env.KIWIFY_API_URL || "https://api.kiwify.com.br"
const KIWIFY_API_KEY = process.env.KIWIFY_API_KEY

export async function POST(req: NextRequest) {
  try {
    // 🔐 Usuário autenticado (Team)
    console.log("🔍 create-checkout: Verificando autenticação...")
    const team = await getServerAuth()

    if (!team) {
      console.error("❌ create-checkout: Usuário não autenticado")
      console.log("📋 Headers recebidos:", {
        cookie: req.headers.get("cookie") ? "presente" : "ausente",
        authorization: req.headers.get("authorization") ? "presente" : "ausente"
      })
      return NextResponse.json(
        { error: "Usuário não autenticado. Por favor, faça login novamente." },
        { status: 401 }
      )
    }

    console.log("✅ create-checkout: Usuário autenticado:", team.email)

    const body = await req.json()
    console.log("📦 Body recebido:", body)
    const { planId } = body

    if (!planId) {
      console.error("❌ create-checkout: planId não fornecido")
      return NextResponse.json(
        { error: "planId é obrigatório" },
        { status: 400 }
      )
    }

    console.log("🔍 create-checkout: Buscando plano com ID/nome:", planId)

    // 🔎 Buscar plano no banco - primeiro por ID, depois por nome
    let plan = await prisma.plan.findUnique({
      where: { id: planId },
    })

    // Se não encontrou por ID, tenta buscar por nome
    if (!plan) {
      const planNameMap: Record<string, string> = {
        "essencial": "Essencial",
        "profissional": "Profissional",
        "gestor": "Gestor",
      };
      
      const planName = planNameMap[planId.toLowerCase()] || planId;
      
      plan = await prisma.plan.findFirst({
        where: {
          name: planName,
        },
      });
      
      if (plan) {
        console.log("✅ Plano encontrado por nome:", planName);
      }
    }

    console.log("📋 Plano encontrado:", plan ? {
      id: plan.id,
      name: plan.name,
      isActive: plan.isActive,
      kiwifyProductId: plan.kiwifyProductId
    } : "null")

    if (!plan) {
      console.error("❌ create-checkout: Plano não encontrado com ID/nome:", planId)
      return NextResponse.json(
        { error: `Plano "${planId}" não encontrado. Verifique se o plano existe no banco de dados.` },
        { status: 400 }
      )
    }

    if (!plan.isActive) {
      console.error("❌ create-checkout: Plano está inativo:", plan.name)
      return NextResponse.json(
        { error: `Plano "${plan.name}" está inativo` },
        { status: 400 }
      )
    }

    if (!KIWIFY_API_KEY) {
      console.error("KIWIFY_API_KEY não configurada")
      return NextResponse.json(
        { error: "Configuração de pagamento indisponível" },
        { status: 500 }
      )
    }

    // 🧾 Dados do checkout
    // ⚠️ Preço é definido pelo produto na Kiwify
    const checkoutData = {
      product_id: plan.kiwifyProductId,
      customer: {
        email: team.email,
        name: team.name,
      },
      success_url: `${process.env.APP_URL}/payment/success`,
      cancel_url: `${process.env.APP_URL}/payment/cancel`,
    }

    // 🌐 Criar checkout na Kiwify
    const response = await fetch(`${KIWIFY_API_URL}/v1/checkouts`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${KIWIFY_API_KEY}`,
      },
      body: JSON.stringify(checkoutData),
    })

    if (!response.ok) {
      const errorText = await response.text()
      console.error("Erro ao criar checkout Kiwify:", errorText)

      return NextResponse.json(
        { error: "Erro ao criar checkout" },
        { status: 500 }
      )
    }

    const data = await response.json()

    console.log("✅ Checkout criado", {
      teamId: team.id,
      plan: plan.name,
      checkoutId: data.id || data.checkout_id,
    })

    return NextResponse.json({
      checkoutUrl: data.checkout_url || data.url || data.payment_url,
    })
  } catch (error) {
    console.error("Erro create-checkout:", error)
    return NextResponse.json(
      { error: "Erro interno do servidor" },
      { status: 500 }
    )
  }
}
