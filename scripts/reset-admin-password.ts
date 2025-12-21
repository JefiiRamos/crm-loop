import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("🔍 Procurando usuário admin@loop.com...\n");
  
  const admin = await prisma.team.findUnique({
    where: { email: "admin@loop.com" },
  });

  if (!admin) {
    console.error("❌ Usuário admin@loop.com não encontrado!");
    return;
  }

  console.log("📋 Usuário encontrado:");
  console.log(`   - Nome: ${admin.name}`);
  console.log(`   - Email: ${admin.email}`);
  console.log(`   - AccessStatus: ${admin.accessStatus || "null"}\n`);

  // Nova senha padrão
  const newPassword = "admin123";
  const hashedPassword = await bcrypt.hash(newPassword, 12);

  console.log("🔄 Redefinindo senha...");
  
  const updated = await prisma.team.update({
    where: { id: admin.id },
    data: {
      password: hashedPassword,
      accessStatus: "approved", // Garantir que está aprovado
      approvedAt: new Date(),
    },
  });

  console.log("✅ Senha redefinida com sucesso!\n");
  console.log("📝 Credenciais de acesso:");
  console.log(`   - Email: ${updated.email}`);
  console.log(`   - Senha: ${newPassword}`);
  console.log(`   - AccessStatus: ${updated.accessStatus}\n`);
  console.log("⚠️  IMPORTANTE: Altere esta senha após o primeiro login!");
}

main()
  .catch((e) => {
    console.error("❌ Erro:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

