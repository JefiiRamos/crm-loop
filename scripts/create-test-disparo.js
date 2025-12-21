const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

/**
 * Script rápido para criar segmento e template de teste
 * Para testar disparo em massa
 */

async function createTestData() {
  try {
    console.log('🚀 Criando dados de teste para disparo...\n');

    // 1. Buscar usuário (pegar o primeiro disponível ou criar um de teste)
    let user = await prisma.team.findFirst({
      orderBy: { createdAt: 'desc' }
    });

    if (!user) {
      console.log('⚠️  Nenhum usuário encontrado. Criando usuário de teste...');
      user = await prisma.team.create({
        data: {
          name: 'Usuário Teste',
          email: 'teste@disparo.com',
          position: 'teste',
          password: 'teste123'
        }
      });
    }

    console.log(`✅ Usuário: ${user.email}\n`);

    // 2. Criar template de teste
    console.log('📝 Criando template de teste...');
    
    // Deletar template antigo se existir
    await prisma.template.deleteMany({
      where: {
        name: 'Template Teste Rápido',
        userId: user.id
      }
    });

    const template = await prisma.template.create({
      data: {
        name: 'Template Teste Rápido',
        userId: user.id,
        messages: {
          create: [
            {
              text: 'Olá {{nome}}! Esta é uma mensagem de teste do disparo em massa.'
            },
            {
              text: 'Esta é a segunda mensagem. Obrigado por testar!'
            }
          ]
        }
      },
      include: {
        messages: true
      }
    });

    console.log(`✅ Template criado: "${template.name}"`);
    console.log(`   ID: ${template.id}`);
    console.log(`   Mensagens: ${template.messages.length}\n`);

    // 3. Criar segmento de teste
    console.log('👥 Criando segmento de teste...');
    
    // Deletar segmento antigo se existir
    await prisma.segment.deleteMany({
      where: {
        name: 'Segmento Teste Rápido',
        userId: user.id
      }
    });

    // Números configurados para teste (normalizados: sem espaços, hífens ou +)
    const contatosParaTeste = [
      {
        name: 'Contato Teste 1',
        phone: '554184877482', // +55 41 8487-7482
        email: 'contato1@teste.com'
      },
      {
        name: 'Contato Teste 2',
        phone: '554198971961', // +55 41 9897-1961
        email: 'contato2@teste.com'
      },
      {
        name: 'Contato Teste 3',
        phone: '554196169164', // +55 41 9616-9164
        email: 'contato3@teste.com'
      }
    ];

    const segment = await prisma.segment.create({
      data: {
        name: 'Segmento Teste Rápido',
        description: 'Segmento criado para teste rápido de disparo',
        userId: user.id,
        contacts: {
          create: contatosParaTeste
        }
      },
      include: {
        contacts: true
      }
    });

    console.log(`✅ Segmento criado: "${segment.name}"`);
    console.log(`   ID: ${segment.id}`);
    console.log(`   Contatos: ${segment.contacts.length}\n`);

    // 4. Resumo
    console.log('📊 RESUMO:');
    console.log('═══════════════════════════════════════');
    console.log('✅ Template criado:');
    console.log(`   Nome: ${template.name}`);
    console.log(`   ID: ${template.id}`);
    console.log(`   Mensagens: ${template.messages.length}`);
    console.log('');
    console.log('✅ Segmento criado:');
    console.log(`   Nome: ${segment.name}`);
    console.log(`   ID: ${segment.id}`);
    console.log(`   Contatos: ${segment.contacts.length}`);
    console.log('');
    console.log('🎯 PRÓXIMOS PASSOS:');
    console.log('   1. Acesse: /dashboard/conexoes');
    console.log('   2. Vá na aba "Envio em Massa"');
    console.log('   3. Selecione:');
    console.log(`      - Template: "${template.name}"`);
    console.log(`      - Segmento: "${segment.name}"`);
    console.log('   4. Clique em "Disparar Mensagens"');
    console.log('');
    console.log('📱 Números configurados:');
    console.log('   - 554184877482');
    console.log('   - 554198971961');
    console.log('   - 554196169164');
    console.log('═══════════════════════════════════════\n');

    console.log('✅ Dados de teste criados com sucesso!');

  } catch (error) {
    console.error('❌ Erro ao criar dados de teste:', error);
    console.error('   Detalhes:', error.message);
  } finally {
    await prisma.$disconnect();
  }
}

// Executar
createTestData();

