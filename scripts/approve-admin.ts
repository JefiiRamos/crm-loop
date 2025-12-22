import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  // Email do usuário a ser aprovado
  const emailToApprove = process.argv[2] || "jefaoodev@gmail.com";
  
  console.log(`🔍 Procurando usuário ${emailToApprove}...`);
  
  const user = await prisma.team.findUnique({
    where: { email: emailToApprove },
  });

  if (!user) {
    console.error(`❌ Usuário ${emailToApprove} não encontrado!`);
    return;
  }

  console.log("📋 Usuário encontrado:");
  console.log(`   - ID: ${user.id}`);
  console.log(`   - Nome: ${user.name}`);
  console.log(`   - Email: ${user.email}`);
  console.log(`   - Position: ${user.position}`);
  console.log(`   - AccessStatus atual: ${user.accessStatus || "null"}`);

  if (user.accessStatus === "approved") {
    console.log("✅ Usuário já está aprovado!");
    return;
  }

  console.log("\n🔄 Aprovando usuário...");
  
  const updated = await prisma.team.update({
    where: { id: user.id },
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

