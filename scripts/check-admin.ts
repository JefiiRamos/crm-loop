import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("🔍 Verificando usuário admin@loop.com...\n");
  
  const admin = await prisma.team.findUnique({
    where: { email: "admin@loop.com" },
  });

  if (!admin) {
    console.error("❌ Usuário admin@loop.com não encontrado!");
    return;
  }

  console.log("📋 Informações do usuário:");
  console.log(`   - ID: ${admin.id}`);
  console.log(`   - Nome: ${admin.name}`);
  console.log(`   - Email: ${admin.email}`);
  console.log(`   - Position: ${admin.position}`);
  console.log(`   - AccessStatus: ${admin.accessStatus || "null"}`);
  console.log(`   - Tem senha: ${admin.password ? "Sim" : "Não"}`);
  console.log(`   - Tipo de senha: ${admin.password?.startsWith("$2") ? "Hash bcrypt" : "Texto plano"}`);
  
  if (admin.password) {
    console.log(`   - Primeiros caracteres da senha: ${admin.password.substring(0, 20)}...`);
  }

  console.log("\n✅ Verificações:");
  console.log(`   - AccessStatus é "approved": ${admin.accessStatus === "approved" ? "✅ Sim" : "❌ Não"}`);
  console.log(`   - Tem senha: ${admin.password ? "✅ Sim" : "❌ Não"}`);
  
  if (admin.accessStatus !== "approved") {
    console.log("\n⚠️  ATENÇÃO: O usuário precisa estar com accessStatus = 'approved' para fazer login!");
  }
  
  if (!admin.password) {
    console.log("\n⚠️  ATENÇÃO: O usuário não tem senha cadastrada!");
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

