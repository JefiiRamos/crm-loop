const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function checkPayment() {
  try {
    console.log('🔍 Verificando pagamentos processados...\n');
    
    // Buscar todas as assinaturas recentes (últimas 24 horas)
    const recentSubscriptions = await prisma.subscription.findMany({
      where: {
        createdAt: {
          gte: new Date(Date.now() - 24 * 60 * 60 * 1000) // Últimas 24 horas
        }
      },
      include: {
        plan: true,
        team: {
          select: {
            id: true,
            name: true,
            email: true,
          }
        }
      },
      orderBy: {
        createdAt: 'desc'
      }
    });

    if (recentSubscriptions.length === 0) {
      console.log('⚠️  Nenhuma assinatura encontrada nas últimas 24 horas.\n');
      console.log('💡 Verificando todas as assinaturas...\n');
      
      // Buscar todas as assinaturas
      const allSubscriptions = await prisma.subscription.findMany({
        include: {
          plan: true,
          team: {
            select: {
              id: true,
              name: true,
              email: true,
            }
          }
        },
        orderBy: {
          createdAt: 'desc'
        },
        take: 10 // Últimas 10
      });

      if (allSubscriptions.length === 0) {
        console.log('❌ Nenhuma assinatura encontrada no banco de dados.');
        return;
      }

      console.log(`📋 Últimas ${allSubscriptions.length} assinaturas:\n`);
      allSubscriptions.forEach((sub, index) => {
        console.log(`\n${index + 1}. Assinatura ID: ${sub.id}`);
        console.log(`   Status: ${sub.status}`);
        console.log(`   Email do cliente: ${sub.kiwifyCustomerEmail}`);
        console.log(`   Order ID (Kiwify): ${sub.kiwifyOrderId}`);
        console.log(`   Plano: ${sub.plan.name} (R$ ${(sub.plan.price / 100).toFixed(2)}/${sub.plan.interval === 'monthly' ? 'mês' : 'ano'})`);
        console.log(`   Usuário: ${sub.team.name} (${sub.team.email})`);
        console.log(`   Início: ${sub.startedAt.toLocaleString('pt-BR')}`);
        console.log(`   Término: ${sub.endedAt ? sub.endedAt.toLocaleString('pt-BR') : 'Não definido'}`);
        console.log(`   Criado em: ${sub.createdAt.toLocaleString('pt-BR')}`);
      });
    } else {
      console.log(`✅ Encontradas ${recentSubscriptions.length} assinatura(s) nas últimas 24 horas:\n`);
      
      recentSubscriptions.forEach((sub, index) => {
        console.log(`\n${index + 1}. Assinatura ID: ${sub.id}`);
        console.log(`   Status: ${sub.status}`);
        console.log(`   Email do cliente: ${sub.kiwifyCustomerEmail}`);
        console.log(`   Order ID (Kiwify): ${sub.kiwifyOrderId}`);
        console.log(`   Plano: ${sub.plan.name} (R$ ${(sub.plan.price / 100).toFixed(2)}/${sub.plan.interval === 'monthly' ? 'mês' : 'ano'})`);
        console.log(`   Usuário: ${sub.team.name} (${sub.team.email})`);
        console.log(`   Início: ${sub.startedAt.toLocaleString('pt-BR')}`);
        console.log(`   Término: ${sub.endedAt ? sub.endedAt.toLocaleString('pt-BR') : 'Não definido'}`);
        console.log(`   Criado em: ${sub.createdAt.toLocaleString('pt-BR')}`);
      });
    }

    // Buscar especificamente pelo email mencionado
    console.log('\n\n🔍 Buscando por email específico: guilhermedoloop@gmail.com\n');
    const emailSubscriptions = await prisma.subscription.findMany({
      where: {
        kiwifyCustomerEmail: 'guilhermedoloop@gmail.com'
      },
      include: {
        plan: true,
        team: {
          select: {
            id: true,
            name: true,
            email: true,
          }
        }
      },
      orderBy: {
        createdAt: 'desc'
      }
    });

    if (emailSubscriptions.length > 0) {
      console.log(`✅ Encontrada(s) ${emailSubscriptions.length} assinatura(s) para este email:\n`);
      emailSubscriptions.forEach((sub, index) => {
        console.log(`\n${index + 1}. Assinatura ID: ${sub.id}`);
        console.log(`   Status: ${sub.status} ${sub.status === 'ACTIVE' ? '✅' : '⚠️'}`);
        console.log(`   Order ID (Kiwify): ${sub.kiwifyOrderId}`);
        console.log(`   Plano: ${sub.plan.name}`);
        console.log(`   Preço: R$ ${(sub.plan.price / 100).toFixed(2)}/${sub.plan.interval === 'monthly' ? 'mês' : 'ano'}`);
        console.log(`   Usuário vinculado: ${sub.team.name} (${sub.team.email})`);
        console.log(`   Início: ${sub.startedAt.toLocaleString('pt-BR')}`);
        console.log(`   Término: ${sub.endedAt ? sub.endedAt.toLocaleString('pt-BR') : 'Não definido'}`);
        console.log(`   Criado em: ${sub.createdAt.toLocaleString('pt-BR')}`);
      });
    } else {
      console.log('⚠️  Nenhuma assinatura encontrada para o email guilhermedoloop@gmail.com');
      console.log('\n💡 Possíveis motivos:');
      console.log('   1. O webhook ainda não foi recebido pela Kiwify');
      console.log('   2. O email no webhook é diferente');
      console.log('   3. O usuário não está cadastrado no sistema');
      console.log('   4. Verifique os logs do terminal onde o servidor está rodando');
    }

  } catch (error) {
    console.error('❌ Erro ao verificar pagamentos:', error);
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

checkPayment();

