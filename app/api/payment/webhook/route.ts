import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"

export async function POST(req: NextRequest) {
  try {
    // 🔐 Validação do token do webhook
    // Kiwify pode enviar via Authorization header OU via query parameter (signature)
    const authHeader = req.headers.get("authorization")
    const signature = req.nextUrl.searchParams.get("signature")
    const expectedToken = process.env.KIWIFY_WEBHOOK_TOKEN || 'jrilsx4iw0m'
    // O signature pode ser diferente do token - configure KIWIFY_WEBHOOK_SIGNATURE se necessário
    const expectedSignature = process.env.KIWIFY_WEBHOOK_SIGNATURE
    
    // Verificar Authorization header (Bearer token)
    const isValidAuthHeader = authHeader === `Bearer ${expectedToken}`
    
    // Verificar signature na query string
    // Aceita: token direto OU signature específico OU desabilita validação em dev
    const isValidSignature = signature === expectedToken || 
                            (expectedSignature && signature === expectedSignature) ||
                            (!expectedSignature && process.env.NODE_ENV !== 'production')
    
    // Logs para debug
    console.log("🔍 Validação webhook:", {
      hasAuthHeader: !!authHeader,
      hasSignature: !!signature,
      signatureReceived: signature || null,
      expectedToken: expectedToken.substring(0, 10) + "...",
      expectedSignature: expectedSignature ? expectedSignature.substring(0, 20) + "..." : "não configurado",
      isValidAuthHeader,
      isValidSignature,
      nodeEnv: process.env.NODE_ENV,
    })

    if (!isValidAuthHeader && !isValidSignature) {
      console.error("Webhook Kiwify: token inválido", {
        authHeader: authHeader ? authHeader.substring(0, 30) + "..." : null,
        signature: signature || null,
        expectedToken: expectedToken,
        expectedSignature: expectedSignature || "não configurado",
        hint: "Configure KIWIFY_WEBHOOK_SIGNATURE com o signature que a Kiwify está enviando",
      })
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }
    
    if (isValidSignature && !expectedSignature && process.env.NODE_ENV !== 'production') {
      console.log("⚠️ Modo desenvolvimento: aceitando signature sem validação estrita")
    }

    

    
    const body = await req.json()

    console.log("📦 PAYLOAD COMPLETO KIWIIFY:", JSON.stringify(body, null, 2))
    const event = body.webhook_event_type


    console.log("📩 Webhook Kiwify recebido:", {
      event,
      orderId: body.order_id,
    })

    switch (event) {
      case "order_approved":
        try {
          await handlePaymentApproved(body)
        } catch (error: any) {
          console.error("❌ Erro ao processar order_approved:", error)
          // Não retorna erro para não quebrar o webhook, mas loga tudo
        }
        break

      case "order_rejected":
      case "order_refunded":
        try {
          await handlePaymentCancelled(body)
        } catch (error: any) {
          console.error("❌ Erro ao processar pagamento cancelado:", error)
        }
        break

      case "subscription_canceled":
        try {
          await handleSubscriptionCancelled(body)
        } catch (error: any) {
          console.error("❌ Erro ao processar cancelamento:", error)
        }
        break

      default:
        console.log("⚠️ Evento não tratado:", event)
        console.log("   Payload completo:", JSON.stringify(body, null, 2))
    }

    // ✅ A Kiwify exige resposta 200
    return NextResponse.json({ received: true })
  } catch (error) {
    console.error("❌ Erro no webhook Kiwify:", error)
    return NextResponse.json(
      { error: "Erro interno no webhook" },
      { status: 500 }
    )
  }
}

/* ============================
   HANDLERS
============================ */

async function handlePaymentApproved(data: any) {
  try {
    console.log("🔍 [handlePaymentApproved] Iniciando processamento...")
    console.log("📋 [handlePaymentApproved] Dados recebidos:", JSON.stringify(data, null, 2))
    
    // Tentar diferentes formatos de order_id
    const orderId = data.order_id || data.orderId || data.id
    
    // Tentar diferentes formatos de email
    let email = data.Customer?.email || 
                data.customer?.email || 
                data.Customer?.Email ||
                data.customer?.Email ||
                data.email
    
    // Tentar diferentes formatos de product_id
    const kiwifyProductId = data.Product?.product_id || 
                            data.Product?.productId ||
                            data.product?.product_id ||
                            data.product?.productId ||
                            data.product_id ||
                            data.productId
    
    // Tentar diferentes formatos de CPF
    const cpf = data.Customer?.CPF || 
                data.Customer?.cpf ||
                data.customer?.CPF ||
                data.customer?.cpf ||
                data.CPF ||
                data.cpf

    console.log("🔍 [handlePaymentApproved] Dados extraídos:", {
      orderId,
      email,
      kiwifyProductId,
      cpf,
      hasOrderId: !!orderId,
      hasEmail: !!email,
      hasProductId: !!kiwifyProductId,
      hasCpf: !!cpf,
    })

    if (!email || !orderId || !kiwifyProductId) {
      console.error("❌ Dados insuficientes no order_approved:", {
        orderId,
        email,
        kiwifyProductId,
        availableKeys: Object.keys(data),
        customerKeys: data.Customer ? Object.keys(data.Customer) : null,
        productKeys: data.Product ? Object.keys(data.Product) : null,
      })
      return
    }

    // 🛑 IDMPOTÊNCIA — evita webhook duplicado
    const existingSubscription = await prisma.subscription.findUnique({
      where: { kiwifyOrderId: orderId },
    })

    if (existingSubscription) {
      console.log("Webhook duplicado ignorado:", orderId)
      return
    }

    // 🔎 Buscar plano pelo productId da Kiwify
    console.log("🔍 [handlePaymentApproved] Buscando plano com productId:", kiwifyProductId)
    
    const plan = await prisma.plan.findFirst({
      where: { kiwifyProductId },
    })

    if (!plan) {
      console.error("❌ Plano não encontrado para productId:", kiwifyProductId)
      
      // Listar todos os planos disponíveis para debug
      const allPlans = await prisma.plan.findMany({
        select: {
          id: true,
          name: true,
          kiwifyProductId: true,
        },
      })
      console.error("📋 Planos disponíveis no banco:", allPlans)
      return
    }
    
    console.log("✅ [handlePaymentApproved] Plano encontrado:", {
      id: plan.id,
      name: plan.name,
      kiwifyProductId: plan.kiwifyProductId,
    })

    // 🔎 Buscar team pelo email
    // Primeiro tenta o email exato do webhook
    let team = await prisma.team.findUnique({
      where: { email },
    })

    // Se não encontrou, tenta mapear emails alternativos
    if (!team) {
      console.log(`⚠️ Email ${email} não encontrado, tentando mapeamento...`)
      
      // Mapeamento de emails alternativos para o email principal
      const emailMapping: Record<string, string> = {
        "jefaoodev2@gmail.com": "jefaoodev@gmail.com",
        "admin@loop.com": "admin@loop.com", // Manter admin@loop.com como está
        // Adicione outros mapeamentos aqui se necessário
      }
      
      const mappedEmail = emailMapping[email]
      if (mappedEmail) {
        console.log(`🔄 Mapeando ${email} para ${mappedEmail}`)
        team = await prisma.team.findUnique({
          where: { email: mappedEmail },
        })
        
        if (team) {
          console.log(`✅ Usuário encontrado via mapeamento: ${mappedEmail}`)
          // Atualiza o email do webhook para o email correto
          email = mappedEmail
        }
      }
    }

    if (!team) {
      console.error("❌ Team não encontrado para email:", email)
      console.error("   Verifique se o usuário está cadastrado no sistema")
      return
    }

    // 🔍 Buscar Team pelo CPF (se fornecido) para salvar como userId
    let userTeam = null
    if (cpf) {
      console.log("🔍 [handlePaymentApproved] Buscando Team com CPF:", cpf)
      
      // Normalizar CPF (remover pontos, traços e espaços)
      const normalizedCpf = cpf.replace(/[.\-\s]/g, '')
      
      // Tentar buscar primeiro com o CPF exato
      userTeam = await prisma.team.findFirst({
        where: {
          OR: [
            { cpf: cpf },
            { cpf: normalizedCpf },
          ],
        },
      })

      if (userTeam) {
        console.log("✅ [handlePaymentApproved] Team encontrado pelo CPF:", {
          userId: userTeam.id,
          userName: userTeam.name,
          userEmail: userTeam.email,
          cpf: userTeam.cpf,
        })
      } else {
        console.log("⚠️ [handlePaymentApproved] Team não encontrado para CPF:", cpf)
        console.log("   Tentou buscar com CPF formatado:", cpf)
        console.log("   Tentou buscar com CPF normalizado:", normalizedCpf)
        console.log("   A subscription será criada sem userId")
      }
    } else {
      console.log("⚠️ [handlePaymentApproved] CPF não fornecido no webhook")
    }

    // 🔄 Cancelar assinatura ativa anterior (se existir)
    await prisma.subscription.updateMany({
      where: {
        teamId: team.id,
        status: "ACTIVE",
      },
      data: {
        status: "CANCELED",
        endedAt: new Date(),
      },
    })

    // 📅 Calcular datas de início e término
    const startedAt = new Date() // Data atual (quando o pagamento foi aprovado)
    
    // Calcular data de término baseado no intervalo do plano
    let endedAt: Date
    if (plan.interval === "monthly") {
      // Adicionar 1 mês
      endedAt = new Date(startedAt)
      endedAt.setMonth(endedAt.getMonth() + 1)
    } else if (plan.interval === "yearly") {
      // Adicionar 1 ano
      endedAt = new Date(startedAt)
      endedAt.setFullYear(endedAt.getFullYear() + 1)
    } else {
      // Fallback: 1 mês se intervalo desconhecido
      endedAt = new Date(startedAt)
      endedAt.setMonth(endedAt.getMonth() + 1)
      console.warn(`⚠️ Intervalo desconhecido: ${plan.interval}, usando 1 mês como padrão`)
    }

    console.log("🔄 [handlePaymentApproved] Criando assinatura...")
    console.log("📋 [handlePaymentApproved] Dados da assinatura:", {
      teamId: team.id,
      teamEmail: team.email,
      userId: userTeam?.id || null,
      planId: plan.id,
      planName: plan.name,
      planPrice: plan.price,
      planInterval: plan.interval,
      orderId: orderId,
      startedAt: startedAt.toISOString(),
      endedAt: endedAt.toISOString(),
    })
    
    // ✅ Criar nova assinatura com datas calculadas
    const subscription = await prisma.subscription.create({
      data: {
        teamId: team.id,
        planId: plan.id, // ✅ Tipo de assinatura sendo salvo aqui
        userId: userTeam?.id || null, // ✅ Team ID encontrado pelo CPF salvo como userId
        status: "ACTIVE",
        startedAt: startedAt, // ✅ Data de início (quando comprou)
        endedAt: endedAt, // ✅ Data de término (calculada baseado no intervalo)
        kiwifyOrderId: orderId,
        kiwifyCustomerEmail: email,
      },
      include: {
        plan: true, // Incluir dados do plano na resposta
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            cpf: true,
          },
        },
      },
    })

    // ✅ Verificar se foi salvo corretamente
    const verifySubscription = await prisma.subscription.findUnique({
      where: { id: subscription.id },
      include: {
        plan: true,
        team: {
          select: {
            id: true,
            email: true,
            name: true,
          },
        },
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            cpf: true,
          },
        },
      },
    })

    if (!verifySubscription) {
      throw new Error("Erro: Assinatura não foi criada corretamente")
    }

    console.log("✅ ASSINATURA ATIVADA E SALVA COM SUCESSO!", {
      subscriptionId: subscription.id,
      teamId: team.id,
      teamEmail: team.email,
      teamName: team.name,
      userId: verifySubscription.user?.id || null,
      userName: verifySubscription.user?.name || null,
      userEmail: verifySubscription.user?.email || null,
      userCpf: verifySubscription.user?.cpf || null,
      plan: {
        id: verifySubscription.plan.id,
        name: verifySubscription.plan.name,
        price: verifySubscription.plan.price,
        interval: verifySubscription.plan.interval,
        maxUsers: verifySubscription.plan.maxUsers,
        maxWhatsapps: verifySubscription.plan.maxWhatsapps,
      },
      orderId: orderId,
      status: subscription.status,
      startedAt: subscription.startedAt.toISOString(),
      endedAt: subscription.endedAt?.toISOString() || "Não definida",
      kiwifyOrderId: subscription.kiwifyOrderId,
    })
    
    console.log("✅ TIPO DE ASSINATURA SALVO:", verifySubscription.plan.name)
    console.log("📅 DATAS DA ASSINATURA:")
    console.log(`   - Início: ${subscription.startedAt.toLocaleString("pt-BR")}`)
    console.log(`   - Término: ${subscription.endedAt?.toLocaleString("pt-BR") || "Não definida"}`)
    console.log(`   - Duração: ${plan.interval === "monthly" ? "1 mês" : plan.interval === "yearly" ? "1 ano" : "desconhecida"}`)
    
    return subscription
  } catch (error: any) {
    console.error("❌ Erro ao processar order_approved:", error)
    console.error("   Stack:", error?.stack)
    console.error("   Message:", error?.message)
    throw error // Re-throw para que o erro seja logado no nível superior também
  }
}

async function handlePaymentCancelled(data: any) {
  console.log("❌ PAGAMENTO CANCELADO / REEMBOLSADO", {
    orderId: data.order_id,
    email: data.customer?.email,
    event: data.event,
  })

  // 👉 Opcional: marcar assinatura como cancelada
}

async function handleSubscriptionCancelled(data: any) {
  const email = data.customer?.email

  if (!email) return

  const team = await prisma.team.findUnique({
    where: { email },
  })

  if (!team) return

  await prisma.subscription.updateMany({
    where: {
      teamId: team.id,
      status: "ACTIVE",
    },
    data: {
      status: "CANCELED",
      endedAt: new Date(),
    },
  })

  console.log("🔕 ASSINATURA CANCELADA", { teamId: team.id })
}
