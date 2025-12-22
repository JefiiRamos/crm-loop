import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

/**
 * Script completo para listar todas as assinaturas do sistema
 * com informações detalhadas de planos e usuários
 */
async function main() {
  console.log("=".repeat(60));
  console.log("📦 RELATÓRIO COMPLETO DE ASSINATURAS");
  console.log("=".repeat(60));
  console.log("");

  // 1. Verificar planos disponíveis
  console.log("1️⃣ PLANOS DISPONÍVEIS NO SISTEMA:");
  console.log("-".repeat(60));
  const plans = await prisma.plan.findMany({
    orderBy: { price: "asc" },
  });

  if (plans.length === 0) {
    console.log("❌ Nenhum plano encontrado!");
    console.log("   Execute: npx prisma db seed");
  } else {
    plans.forEach((plan, idx) => {
      console.log(`\n${idx + 1}. ${plan.name}`);
      console.log(`   - ID: ${plan.id}`);
      console.log(`   - Preço: R$ ${(plan.price / 100).toFixed(2)}/${plan.interval}`);
      console.log(`   - Max Usuários: ${plan.maxUsers}`);
      console.log(`   - Max WhatsApps: ${plan.maxWhatsapps}`);
      console.log(`   - Product ID (Kiwify): ${plan.kiwifyProductId}`);
      console.log(`   - Ativo: ${plan.isActive ? "Sim" : "Não"}`);
    });
  }

  // 2. Verificar todas as assinaturas
  console.log("\n\n2️⃣ TODAS AS ASSINATURAS NO SISTEMA:");
  console.log("-".repeat(60));
  
  const subscriptions = await prisma.subscription.findMany({
    include: {
      plan: true,
      team: {
        select: {
          id: true,
          name: true,
          email: true,
          accessStatus: true,
        },
      },
    },
    orderBy: {
      startedAt: "desc",
    },
  });

  if (subscriptions.length === 0) {
    console.log("⚠️ Nenhuma assinatura encontrada no banco de dados.");
    console.log("\n💡 Possíveis causas:");
    console.log("   1. O webhook ainda não foi chamado pela Kiwify");
    console.log("   2. O webhook falhou ao processar");
    console.log("   3. O email usado no pagamento não corresponde a nenhum usuário cadastrado");
  } else {
    console.log(`\n📊 Total: ${subscriptions.length} assinatura(s)\n`);

    subscriptions.forEach((sub, idx) => {
      console.log(`${idx + 1}. Assinatura ID: ${sub.id}`);
      console.log(`   ┌─ Status: ${sub.status}`);
      console.log(`   ├─ Usuário: ${sub.team.name} (${sub.team.email})`);
      console.log(`   ├─ Plano: ${sub.plan.name} - R$ ${(sub.plan.price / 100).toFixed(2)}/${sub.plan.interval}`);
      console.log(`   ├─ Order ID (Kiwify): ${sub.kiwifyOrderId}`);
      console.log(`   ├─ Email no webhook: ${sub.kiwifyCustomerEmail}`);
      console.log(`   ├─ Criada em: ${sub.startedAt.toLocaleString("pt-BR")}`);
      if (sub.endedAt) {
        console.log(`   ├─ Finalizada em: ${sub.endedAt.toLocaleString("pt-BR")}`);
      }
      console.log(`   └─ Limites: ${sub.plan.maxUsers} usuários, ${sub.plan.maxWhatsapps} WhatsApps`);
      console.log("");
    });

    // Estatísticas
    const active = subscriptions.filter(s => s.status === "ACTIVE").length;
    const canceled = subscriptions.filter(s => s.status === "CANCELED").length;
    const pastDue = subscriptions.filter(s => s.status === "PAST_DUE").length;

    console.log("\n📈 ESTATÍSTICAS:");
    console.log(`   - Ativas: ${active}`);
    console.log(`   - Canceladas: ${canceled}`);
    console.log(`   - Em atraso: ${pastDue}`);

    // Por tipo de plano
    const byPlan = subscriptions.reduce((acc, sub) => {
      const planName = sub.plan.name;
      if (!acc[planName]) {
        acc[planName] = { total: 0, active: 0 };
      }
      acc[planName].total++;
      if (sub.status === "ACTIVE") {
        acc[planName].active++;
      }
      return acc;
    }, {} as Record<string, { total: number; active: number }>);

    console.log("\n📊 DISTRIBUIÇÃO POR PLANO:");
    Object.entries(byPlan).forEach(([plan, stats]) => {
      console.log(`   - ${plan}: ${stats.total} total (${stats.active} ativas)`);
    });
  }

  // 3. Verificar usuários com assinaturas
  console.log("\n\n3️⃣ USUÁRIOS COM ASSINATURAS:");
  console.log("-".repeat(60));
  
  const usersWithSubs = await prisma.team.findMany({
    where: {
      subscriptions: {
        some: {},
      },
    },
    include: {
      subscriptions: {
        include: {
          plan: true,
        },
        orderBy: {
          startedAt: "desc",
        },
      },
    },
  });

  if (usersWithSubs.length === 0) {
    console.log("⚠️ Nenhum usuário com assinatura encontrado.");
  } else {
    usersWithSubs.forEach((user, idx) => {
      const activeSub = user.subscriptions.find(s => s.status === "ACTIVE");
      console.log(`\n${idx + 1}. ${user.name} (${user.email})`);
      console.log(`   - Status de acesso: ${user.accessStatus}`);
      console.log(`   - Total de assinaturas: ${user.subscriptions.length}`);
      if (activeSub) {
        console.log(`   - Assinatura ativa: ${activeSub.plan.name}`);
        console.log(`   - Limites: ${activeSub.plan.maxUsers} usuários, ${activeSub.plan.maxWhatsapps} WhatsApps`);
      } else {
        console.log(`   - ⚠️ Nenhuma assinatura ativa`);
      }
    });
  }

  // 4. Verificar usuário específico
  console.log("\n\n4️⃣ VERIFICAÇÃO DO USUÁRIO: jefaoodev@gmail.com");
  console.log("-".repeat(60));
  
  const specificUser = await prisma.team.findUnique({
    where: { email: "jefaoodev@gmail.com" },
    include: {
      subscriptions: {
        include: {
          plan: true,
        },
        orderBy: {
          startedAt: "desc",
        },
      },
    },
  });

  if (!specificUser) {
    console.log("❌ Usuário não encontrado!");
  } else {
    console.log(`✅ Usuário encontrado: ${specificUser.name}`);
    console.log(`   - ID: ${specificUser.id}`);
    console.log(`   - Email: ${specificUser.email}`);
    console.log(`   - Status: ${specificUser.accessStatus}`);
    console.log(`   - Assinaturas: ${specificUser.subscriptions.length}`);

    if (specificUser.subscriptions.length > 0) {
      console.log("\n   📦 Assinaturas:");
      specificUser.subscriptions.forEach((sub, idx) => {
        console.log(`   ${idx + 1}. ${sub.plan.name} - ${sub.status}`);
        console.log(`      - Order ID: ${sub.kiwifyOrderId}`);
        console.log(`      - Criada em: ${sub.startedAt.toLocaleString("pt-BR")}`);
      });
    } else {
      console.log("\n   ⚠️ Nenhuma assinatura encontrada para este usuário.");
      console.log("   💡 Aguardando processamento do webhook da Kiwify...");
    }
  }

  console.log("\n" + "=".repeat(60));
  console.log("✅ Relatório concluído!");
  console.log("=".repeat(60));
}

main()
  .catch((e) => {
    console.error("❌ Erro:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

