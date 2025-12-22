import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  console.log("🔍 Buscando todas as assinaturas no banco...\n");
  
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
    console.log("⚠️ Nenhuma assinatura encontrada no banco de dados.");
    console.log("\n💡 Possíveis causas:");
    console.log("   1. O webhook ainda não foi chamado pela Kiwify");
    console.log("   2. O webhook falhou ao processar");
    console.log("   3. O email usado no pagamento não corresponde a nenhum usuário cadastrado");
    return;
  }
  
  console.log(`📦 Total de assinaturas encontradas: ${subscriptions.length}\n`);
  
  subscriptions.forEach((sub, idx) => {
    console.log(`${idx + 1}. Assinatura:`);
    console.log(`   - ID: ${sub.id}`);
    console.log(`   - Usuário: ${sub.team.name} (${sub.team.email})`);
    console.log(`   - Plano: ${sub.plan.name}`);
    console.log(`   - Status: ${sub.status}`);
    console.log(`   - Order ID: ${sub.kiwifyOrderId}`);
    console.log(`   - Email no webhook: ${sub.kiwifyCustomerEmail}`);
    console.log(`   - Criada em: ${sub.startedAt}`);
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

