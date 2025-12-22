import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

/**
 * Script para verificar se uma compra recente foi salva no banco
 */
async function main() {
  console.log("🔍 Verificando compras recentes no banco de dados...\n");
  console.log("=".repeat(70));

  // 1. Verificar todas as assinaturas (ordenadas por data de criação - mais recentes primeiro)
  console.log("\n1️⃣ VERIFICANDO ASSINATURAS RECENTES:\n");
  
  const recentSubscriptions = await prisma.subscription.findMany({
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
    orderBy: {
      createdAt: "desc", // Mais recentes primeiro
    },
    take: 10, // Últimas 10
  });

  if (recentSubscriptions.length === 0) {
    console.log("❌ NENHUMA ASSINATURA ENCONTRADA NO BANCO!");
    console.log("\n💡 Possíveis causas:");
    console.log("   1. O webhook da Kiwify ainda não foi chamado");
    console.log("   2. O webhook foi chamado mas falhou ao processar");
    console.log("   3. O email usado no pagamento não corresponde a nenhum usuário cadastrado");
    console.log("   4. A compra ainda está sendo processada\n");
  } else {
    console.log(`✅ Encontradas ${recentSubscriptions.length} assinatura(s) recente(s):\n`);

    recentSubscriptions.forEach((sub, idx) => {
      const createdMinutesAgo = Math.floor(
        (Date.now() - sub.createdAt.getTime()) / (1000 * 60)
      );
      
      console.log(`${idx + 1}. Assinatura criada há ${createdMinutesAgo} minuto(s)`);
      console.log(`   ┌─ ID da Assinatura: ${sub.id}`);
      console.log(`   ├─ Status: ${sub.status}`);
      console.log(`   ├─ Usuário: ${sub.team.name} (${sub.team.email})`);
      console.log(`   ├─ Plano: ${sub.plan.name} - R$ ${(sub.plan.price / 100).toFixed(2)}/${sub.plan.interval}`);
      console.log(`   ├─ Order ID (Kiwify): ${sub.kiwifyOrderId}`);
      console.log(`   ├─ Email no webhook: ${sub.kiwifyCustomerEmail}`);
      console.log(`   ├─ Data de início: ${sub.startedAt.toLocaleString("pt-BR")}`);
      if (sub.endedAt) {
        console.log(`   ├─ Data de término: ${sub.endedAt.toLocaleString("pt-BR")}`);
      }
      console.log(`   └─ Criada em: ${sub.createdAt.toLocaleString("pt-BR")}`);
      console.log("");
    });
  }

  // 2. Verificar especificamente por admin@loop.com
  console.log("\n2️⃣ VERIFICANDO USUÁRIO: admin@loop.com\n");
  
  const adminUser = await prisma.team.findUnique({
    where: { email: "admin@loop.com" },
    include: {
      subscriptions: {
        include: {
          plan: true,
        },
        orderBy: {
          createdAt: "desc",
        },
      },
    },
  });

  if (!adminUser) {
    console.log("❌ Usuário admin@loop.com não encontrado no banco!");
  } else {
    console.log(`✅ Usuário encontrado: ${adminUser.name}`);
    console.log(`   - ID: ${adminUser.id}`);
    console.log(`   - Email: ${adminUser.email}`);
    console.log(`   - Status: ${adminUser.accessStatus}`);
    console.log(`   - Total de assinaturas: ${adminUser.subscriptions.length}\n`);

    if (adminUser.subscriptions.length > 0) {
      console.log("📦 Assinaturas deste usuário:\n");
      adminUser.subscriptions.forEach((sub, idx) => {
        const createdMinutesAgo = Math.floor(
          (Date.now() - sub.createdAt.getTime()) / (1000 * 60)
        );
        
        console.log(`${idx + 1}. Assinatura criada há ${createdMinutesAgo} minuto(s)`);
        console.log(`   - ID: ${sub.id}`);
        console.log(`   - Status: ${sub.status}`);
        console.log(`   - Plano: ${sub.plan.name}`);
        console.log(`   - Order ID: ${sub.kiwifyOrderId}`);
        console.log(`   - Início: ${sub.startedAt.toLocaleString("pt-BR")}`);
        if (sub.endedAt) {
          console.log(`   - Término: ${sub.endedAt.toLocaleString("pt-BR")}`);
        }
        console.log(`   - Criada em: ${sub.createdAt.toLocaleString("pt-BR")}\n`);
      });
    } else {
      console.log("⚠️ Nenhuma assinatura encontrada para este usuário.\n");
    }
  }

  // 3. Verificar também jefaoodev@gmail.com (caso tenha sido mapeado)
  console.log("\n3️⃣ VERIFICANDO USUÁRIO: jefaoodev@gmail.com\n");
  
  const jefaoUser = await prisma.team.findUnique({
    where: { email: "jefaoodev@gmail.com" },
    include: {
      subscriptions: {
        include: {
          plan: true,
        },
        orderBy: {
          createdAt: "desc",
        },
      },
    },
  });

  if (jefaoUser && jefaoUser.subscriptions.length > 0) {
    console.log(`✅ Usuário encontrado com ${jefaoUser.subscriptions.length} assinatura(s)\n`);
    jefaoUser.subscriptions.forEach((sub, idx) => {
      const createdMinutesAgo = Math.floor(
        (Date.now() - sub.createdAt.getTime()) / (1000 * 60)
      );
      console.log(`${idx + 1}. Assinatura criada há ${createdMinutesAgo} minuto(s)`);
      console.log(`   - Plano: ${sub.plan.name}`);
      console.log(`   - Status: ${sub.status}\n`);
    });
  }

  // 4. Explicar onde foi salvo
  console.log("\n" + "=".repeat(70));
  console.log("📊 ONDE OS DADOS FORAM SALVOS:\n");
  console.log("✅ TABELA: Subscription");
  console.log("   Esta é a tabela principal onde as assinaturas são salvas.");
  console.log("   Campos principais:");
  console.log("   - id: ID único da assinatura");
  console.log("   - teamId: Referência ao usuário (tabela Team)");
  console.log("   - planId: Referência ao plano (tabela Plan)");
  console.log("   - status: Status da assinatura (ACTIVE, CANCELED, PAST_DUE)");
  console.log("   - startedAt: Data de início da assinatura");
  console.log("   - endedAt: Data de término da assinatura");
  console.log("   - kiwifyOrderId: ID do pedido na Kiwify");
  console.log("   - kiwifyCustomerEmail: Email usado no pagamento");
  console.log("   - createdAt: Data de criação no banco");
  console.log("\n✅ TABELA: Plan");
  console.log("   Contém os dados do plano (Essencial, Profissional, Gestor)");
  console.log("   - id, name, price, interval, maxUsers, maxWhatsapps");
  console.log("\n✅ TABELA: Team");
  console.log("   Contém os dados do usuário");
  console.log("   - id, name, email, accessStatus");
  console.log("\n" + "=".repeat(70));
}

main()
  .catch((e) => {
    console.error("❌ Erro:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

