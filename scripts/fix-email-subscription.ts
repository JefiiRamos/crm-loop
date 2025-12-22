import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const oldEmail = "jefaoodev2@gmail.com";
  const newEmail = "jefaoodev@gmail.com";
  
  console.log(`🔄 Atualizando email de ${oldEmail} para ${newEmail}\n`);
  
  // Verificar se o email antigo existe
  const oldTeam = await prisma.team.findUnique({
    where: { email: oldEmail },
    include: {
      subscriptions: true,
    },
  });
  
  if (!oldTeam) {
    console.log(`❌ Usuário ${oldEmail} não encontrado.`);
    return;
  }
  
  // Verificar se o novo email já existe
  const newTeam = await prisma.team.findUnique({
    where: { email: newEmail },
  });
  
  if (newTeam) {
    console.log(`⚠️ O email ${newEmail} já existe!`);
    console.log(`   - ID: ${newTeam.id}`);
    console.log(`   - Nome: ${newTeam.name}`);
    console.log(`\n💡 Opções:`);
    console.log(`   1. Mover assinaturas do ${oldEmail} para ${newEmail}`);
    console.log(`   2. Atualizar o email do usuário ${oldEmail}`);
    console.log(`\n📋 Assinaturas do ${oldEmail}: ${oldTeam.subscriptions.length}`);
    
    if (oldTeam.subscriptions.length > 0) {
      console.log("\n🔄 Movendo assinaturas...");
      
      // Mover assinaturas para o novo usuário
      await prisma.subscription.updateMany({
        where: {
          teamId: oldTeam.id,
        },
        data: {
          teamId: newTeam.id,
          kiwifyCustomerEmail: newEmail,
        },
      });
      
      console.log(`✅ ${oldTeam.subscriptions.length} assinatura(s) movida(s) para ${newEmail}`);
    }
    
    // Deletar o usuário antigo (opcional)
    console.log(`\n🗑️ Deletando usuário antigo...`);
    await prisma.team.delete({
      where: { id: oldTeam.id },
    });
    console.log(`✅ Usuário ${oldEmail} deletado.`);
    
  } else {
    // Simplesmente atualizar o email
    console.log(`📝 Atualizando email do usuário...`);
    
    const updated = await prisma.team.update({
      where: { id: oldTeam.id },
      data: {
        email: newEmail,
      },
    });
    
    // Atualizar email nas assinaturas
    if (oldTeam.subscriptions.length > 0) {
      await prisma.subscription.updateMany({
        where: {
          teamId: oldTeam.id,
        },
        data: {
          kiwifyCustomerEmail: newEmail,
        },
      });
      console.log(`✅ ${oldTeam.subscriptions.length} assinatura(s) atualizada(s)`);
    }
    
    console.log(`✅ Email atualizado com sucesso!`);
    console.log(`   - Novo email: ${updated.email}`);
    console.log(`   - Nome: ${updated.name}`);
  }
  
  // Mostrar resultado final
  const finalTeam = await prisma.team.findUnique({
    where: { email: newEmail },
    include: {
      subscriptions: {
        include: {
          plan: true,
        },
      },
    },
  });
  
  if (finalTeam) {
    console.log(`\n📦 Assinaturas finais:`);
    finalTeam.subscriptions.forEach((sub, idx) => {
      console.log(`   ${idx + 1}. ${sub.plan.name} - ${sub.status} - Order: ${sub.kiwifyOrderId}`);
    });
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

