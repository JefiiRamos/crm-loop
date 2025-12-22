import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

/**
 * Script para testar manualmente o processamento de um webhook
 * ou verificar se há dados faltando
 */
async function main() {
  console.log("🔍 Verificando configuração do webhook...\n");
  
  // 1. Verificar planos
  console.log("1️⃣ Verificando planos no banco...");
  const plans = await prisma.plan.findMany({
    select: {
      id: true,
      name: true,
      kiwifyProductId: true,
      price: true,
      interval: true,
    },
  });
  
  if (plans.length === 0) {
    console.error("❌ Nenhum plano encontrado no banco!");
    console.log("   Execute: npx prisma db seed");
    return;
  }
  
  console.log(`✅ ${plans.length} plano(s) encontrado(s):`);
  plans.forEach((plan, idx) => {
    console.log(`   ${idx + 1}. ${plan.name} - Product ID: ${plan.kiwifyProductId}`);
  });
  
  // 2. Verificar usuário
  console.log("\n2️⃣ Verificando usuário jefaoodev@gmail.com...");
  const user = await prisma.team.findUnique({
    where: { email: "jefaoodev@gmail.com" },
    include: {
      subscriptions: {
        include: {
          plan: true,
        },
      },
    },
  });
  
  if (!user) {
    console.error("❌ Usuário não encontrado!");
    return;
  }
  
  console.log(`✅ Usuário encontrado:`);
  console.log(`   - ID: ${user.id}`);
  console.log(`   - Nome: ${user.name}`);
  console.log(`   - Email: ${user.email}`);
  console.log(`   - Status: ${user.accessStatus}`);
  console.log(`   - Assinaturas: ${user.subscriptions.length}`);
  
  if (user.subscriptions.length > 0) {
    console.log("\n📦 Assinaturas existentes:");
    user.subscriptions.forEach((sub, idx) => {
      console.log(`   ${idx + 1}. ${sub.plan.name} - ${sub.status} - Order: ${sub.kiwifyOrderId}`);
    });
  }
  
  // 3. Verificar todas as assinaturas
  console.log("\n3️⃣ Verificando todas as assinaturas no sistema...");
  const allSubs = await prisma.subscription.findMany({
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
  
  console.log(`📊 Total de assinaturas: ${allSubs.length}`);
  
  if (allSubs.length > 0) {
    console.log("\n📋 Últimas 5 assinaturas:");
    allSubs.slice(0, 5).forEach((sub, idx) => {
      console.log(`   ${idx + 1}. ${sub.team.email} - ${sub.plan.name} - ${sub.status}`);
      console.log(`      Order ID: ${sub.kiwifyOrderId}`);
      console.log(`      Criada em: ${sub.startedAt}`);
    });
  }
  
  // 4. Instruções
  console.log("\n💡 Próximos passos:");
  console.log("   1. Verifique os logs do servidor para ver se o webhook foi chamado");
  console.log("   2. Procure por '📦 PAYLOAD COMPLETO KIWIIFY' nos logs");
  console.log("   3. Se o webhook não foi chamado, verifique a configuração na Kiwify");
  console.log("   4. Se o webhook foi chamado mas falhou, verifique os erros nos logs");
}

main()
  .catch((e) => {
    console.error("❌ Erro:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

