import { PrismaClient } from "@prisma/client"

const prisma = new PrismaClient()

async function main() {
  console.log("🌱 Criando planos...")

  const KIWIFY_PRODUCT_ID = "b6556490-de8d-11f0-92f4-d56fc4dfa786" 
  // ⬆️ ID do PRODUTO da Kiwify (o mesmo para todos os planos)

  await prisma.plan.createMany({
    data: [
      {
        name: "Essencial",
        price: 19700,
        interval: "monthly",
        maxUsers: 1,
        maxWhatsapps: 2,
        kiwifyProductId: KIWIFY_PRODUCT_ID,
        isActive: true,
      },
      {
        name: "Profissional",
        price: 29700,
        interval: "monthly",
        maxUsers: 3,
        maxWhatsapps: 5,
        kiwifyProductId: KIWIFY_PRODUCT_ID,
        isActive: true,
      },
      {
        name: "Gestor",
        price: 75000,
        interval: "monthly",
        maxUsers: 10,
        maxWhatsapps: 10,
        kiwifyProductId: KIWIFY_PRODUCT_ID,
        isActive: true,
      },
    ],
    skipDuplicates: true,
  })

  console.log("✅ Planos criados com sucesso!")
}

main()
  .catch((error) => {
    console.error("❌ Erro ao criar planos:", error)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
