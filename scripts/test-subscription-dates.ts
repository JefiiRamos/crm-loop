import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

/**
 * Script para testar o cálculo de datas de assinatura
 */
async function main() {
  console.log("🧪 Testando cálculo de datas de assinatura\n");

  // Buscar planos
  const plans = await prisma.plan.findMany();
  
  console.log("📋 Planos disponíveis:\n");
  plans.forEach((plan) => {
    const now = new Date();
    let endDate: Date;
    
    if (plan.interval === "monthly") {
      endDate = new Date(now);
      endDate.setMonth(endDate.getMonth() + 1);
    } else if (plan.interval === "yearly") {
      endDate = new Date(now);
      endDate.setFullYear(endDate.getFullYear() + 1);
    } else {
      endDate = new Date(now);
      endDate.setMonth(endDate.getMonth() + 1);
    }

    console.log(`${plan.name}:`);
    console.log(`   - Intervalo: ${plan.interval}`);
    console.log(`   - Data de início: ${now.toLocaleString("pt-BR")}`);
    console.log(`   - Data de término: ${endDate.toLocaleString("pt-BR")}`);
    console.log(`   - Duração: ${plan.interval === "monthly" ? "1 mês" : "1 ano"}\n`);
  });

  // Verificar assinaturas existentes
  console.log("📦 Assinaturas existentes:\n");
  const subscriptions = await prisma.subscription.findMany({
    include: {
      plan: true,
      team: {
        select: {
          email: true,
          name: true,
        },
      },
    },
    orderBy: {
      startedAt: "desc",
    },
  });

  if (subscriptions.length === 0) {
    console.log("⚠️ Nenhuma assinatura encontrada.\n");
  } else {
    subscriptions.forEach((sub, idx) => {
      console.log(`${idx + 1}. ${sub.team.name} (${sub.team.email})`);
      console.log(`   - Plano: ${sub.plan.name} (${sub.plan.interval})`);
      console.log(`   - Status: ${sub.status}`);
      console.log(`   - Início: ${sub.startedAt.toLocaleString("pt-BR")}`);
      if (sub.endedAt) {
        const daysRemaining = Math.ceil(
          (sub.endedAt.getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24)
        );
        console.log(`   - Término: ${sub.endedAt.toLocaleString("pt-BR")}`);
        console.log(`   - Dias restantes: ${daysRemaining} dias`);
      } else {
        console.log(`   - Término: Não definida ⚠️`);
      }
      console.log("");
    });
  }
}

main()
  .catch((e) => {
    console.error("❌ Erro:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

