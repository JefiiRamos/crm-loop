import { PrismaClient } from "@prisma/client"
const prisma = new PrismaClient()

async function main() {
  console.log("🌱 Criando planos...")
  
  await prisma.plan.createMany({
    data: [
      {
        name: "Essencial",
        price: 19700,
        interval: "monthly",
        maxUsers: 1,
        maxWhatsapps: 2,
        kiwifyProductId: "KIWIFY_ID_ESSENCIAL",
        isActive: true
      },
      {
        name: "Profissional",
        price: 29700,
        interval: "monthly",
        maxUsers: 3,
        maxWhatsapps: 5,
        kiwifyProductId: "KIWIFY_ID_PROFISSIONAL",
        isActive: true
      },
      {
        name: "Gestor",
        price: 75000,
        interval: "monthly",
        maxUsers: 10,
        maxWhatsapps: 10,
        kiwifyProductId: "KIWIFY_ID_GESTOR",
        isActive: true
      }
    ],
    skipDuplicates: true // Não falha se já existir
  })
  
  console.log("✅ Planos criados com sucesso!")
}

main()
  .catch((e) => {
    console.error("❌ Erro ao criar planos:", e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
