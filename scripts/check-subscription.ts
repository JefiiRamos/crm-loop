import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const email = process.argv[2] || "jefaoodev@gmail.com";
  
  console.log(`🔍 Verificando assinaturas para: ${email}\n`);
  
  // Buscar usuário
  const team = await prisma.team.findUnique({
    where: { email },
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

  if (!team) {
    console.error(`❌ Usuário ${email} não encontrado!`);
    console.log("\n📋 Verificando se existe com outro email...");
    
    // Verificar se existe jefaoodev2@gmail.com
    const team2 = await prisma.team.findUnique({
      where: { email: "jefaoodev2@gmail.com" },
      include: {
        subscriptions: {
          include: {
            plan: true,
          },
        },
      },
    });
    
    if (team2) {
      console.log(`✅ Encontrado: jefaoodev2@gmail.com`);
      console.log(`   - ID: ${team2.id}`);
      console.log(`   - Nome: ${team2.name}`);
      console.log(`   - Assinaturas: ${team2.subscriptions.length}`);
      
      if (team2.subscriptions.length > 0) {
        console.log("\n📦 Assinaturas encontradas:");
        team2.subscriptions.forEach((sub, idx) => {
          console.log(`\n   ${idx + 1}. Assinatura:`);
          console.log(`      - ID: ${sub.id}`);
          console.log(`      - Status: ${sub.status}`);
          console.log(`      - Plano: ${sub.plan.name}`);
          console.log(`      - Order ID: ${sub.kiwifyOrderId}`);
          console.log(`      - Email: ${sub.kiwifyCustomerEmail}`);
          console.log(`      - Iniciada em: ${sub.startedAt}`);
        });
      }
      
      // Perguntar se quer atualizar o email
      console.log("\n💡 Dica: Se quiser atualizar o email de jefaoodev2@gmail.com para jefaoodev@gmail.com,");
      console.log("   você pode executar um script de atualização ou fazer manualmente no banco.");
    }
    
    return;
  }

  console.log("✅ Usuário encontrado:");
  console.log(`   - ID: ${team.id}`);
  console.log(`   - Nome: ${team.name}`);
  console.log(`   - Email: ${team.email}`);
  console.log(`   - Status: ${team.accessStatus}`);
  console.log(`   - Assinaturas: ${team.subscriptions.length}\n`);

  if (team.subscriptions.length === 0) {
    console.log("⚠️ Nenhuma assinatura encontrada para este usuário.");
    console.log("\n🔍 Verificando todas as assinaturas recentes...\n");
    
    const recentSubs = await prisma.subscription.findMany({
      take: 10,
      orderBy: { startedAt: "desc" },
      include: {
        plan: true,
        team: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    });
    
    if (recentSubs.length > 0) {
      console.log("📦 Últimas 10 assinaturas no sistema:\n");
      recentSubs.forEach((sub, idx) => {
        console.log(`${idx + 1}. ${sub.team.email} - ${sub.plan.name} - ${sub.status}`);
        console.log(`   Order ID: ${sub.kiwifyOrderId}`);
        console.log(`   Criada em: ${sub.startedAt}\n`);
      });
    }
    
    return;
  }

  console.log("📦 Assinaturas encontradas:\n");
  team.subscriptions.forEach((sub, idx) => {
    console.log(`${idx + 1}. Assinatura:`);
    console.log(`   - ID: ${sub.id}`);
    console.log(`   - Status: ${sub.status}`);
    console.log(`   - Plano: ${sub.plan.name} (R$ ${(sub.plan.price / 100).toFixed(2)})`);
    console.log(`   - Order ID: ${sub.kiwifyOrderId}`);
    console.log(`   - Email no webhook: ${sub.kiwifyCustomerEmail}`);
    console.log(`   - Iniciada em: ${sub.startedAt}`);
    if (sub.endedAt) {
      console.log(`   - Finalizada em: ${sub.endedAt}`);
    }
    console.log("");
  });
}

main()
  .catch((e) => {
    console.error("❌ Erro:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

