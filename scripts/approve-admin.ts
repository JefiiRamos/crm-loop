import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  console.log("🔍 Procurando usuário admin@loop.com...");
  
  const admin = await prisma.team.findUnique({
    where: { email: "admin@loop.com" },
  });

  if (!admin) {
    console.error("❌ Usuário admin@loop.com não encontrado!");
    return;
  }

  console.log("📋 Usuário encontrado:");
  console.log(`   - ID: ${admin.id}`);
  console.log(`   - Nome: ${admin.name}`);
  console.log(`   - Email: ${admin.email}`);
  console.log(`   - Position: ${admin.position}`);
  console.log(`   - AccessStatus atual: ${admin.accessStatus || "null"}`);

  if (admin.accessStatus === "approved") {
    console.log("✅ Usuário já está aprovado!");
    return;
  }

  console.log("\n🔄 Aprovando usuário...");
  
  const updated = await prisma.team.update({
    where: { id: admin.id },
    data: {
      accessStatus: "approved",
      approvedAt: new Date(),
    },
  });

  console.log("✅ Usuário aprovado com sucesso!");
  console.log(`   - Novo AccessStatus: ${updated.accessStatus}`);
  console.log(`   - Aprovado em: ${updated.approvedAt}`);
}

main()
  .catch((e) => {
    console.error("❌ Erro:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

