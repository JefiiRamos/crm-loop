const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

/**
 * Script de teste para disparo de mensagens em massa
 * 
 * Este script testa a funcionalidade de disparo de campanhas verificando:
 * 1. Se há segmentos disponíveis
 * 2. Se há templates disponíveis
 * 3. Se há sessões WhatsApp conectadas
 * 4. Cria dados de teste se necessário
 * 5. Testa o disparo da campanha
 */

async function testDisparoMassa() {
  try {
    console.log('🧪 Iniciando teste de disparo em massa...\n');

    // 1. Verificar usuário de teste
    console.log('1️⃣ Verificando usuário de teste...');
    let testUser = await prisma.team.findFirst({
      where: {
        email: { contains: 'teste' }
      }
    });

    if (!testUser) {
      console.log('   ⚠️  Nenhum usuário de teste encontrado. Criando...');
      testUser = await prisma.team.create({
        data: {
          name: 'Usuário Teste',
          email: 'teste@disparo.com',
          position: 'teste',
          password: 'teste123'
        }
      });
      console.log(`   ✅ Usuário criado: ${testUser.email}`);
    } else {
      console.log(`   ✅ Usuário encontrado: ${testUser.email}`);
    }

    // 2. Verificar/Criar segmento de teste
    console.log('\n2️⃣ Verificando segmento de teste...');
    let segment = await prisma.segment.findFirst({
      where: {
        name: { contains: 'Teste Disparo' },
        userId: testUser.id
      },
      include: {
        contacts: true
      }
    });

    if (!segment || segment.contacts.length === 0) {
      console.log('   ⚠️  Segmento não encontrado ou vazio. Criando...');
      
      // Criar segmento
      segment = await prisma.segment.create({
        data: {
          name: 'Segmento Teste Disparo',
          description: 'Segmento criado para teste de disparo em massa',
          userId: testUser.id,
          contacts: {
            create: [
              {
                name: 'Contato Teste 1',
                phone: '5511999999999',
                email: 'contato1@teste.com'
              },
              {
                name: 'Contato Teste 2',
                phone: '5511888888888',
                email: 'contato2@teste.com'
              },
              {
                name: 'Contato Teste 3',
                phone: '5511777777777',
                email: 'contato3@teste.com'
              }
            ]
          }
        },
        include: {
          contacts: true
        }
      });
      console.log(`   ✅ Segmento criado: ${segment.name} com ${segment.contacts.length} contatos`);
    } else {
      console.log(`   ✅ Segmento encontrado: ${segment.name} com ${segment.contacts.length} contatos`);
    }

    // 3. Verificar/Criar template de teste
    console.log('\n3️⃣ Verificando template de teste...');
    let template = await prisma.template.findFirst({
      where: {
        name: { contains: 'Teste Disparo' },
        userId: testUser.id
      },
      include: {
        messages: {
          orderBy: { createdAt: 'asc' }
        }
      }
    });

    if (!template || template.messages.length === 0) {
      console.log('   ⚠️  Template não encontrado ou sem mensagens. Criando...');
      
      template = await prisma.template.create({
        data: {
          name: 'Template Teste Disparo',
          userId: testUser.id,
          messages: {
            create: [
              {
                text: 'Olá! Esta é uma mensagem de teste do disparo em massa.',
                order: 1
              },
              {
                text: 'Esta é a segunda mensagem do template de teste.',
                order: 2
              }
            ]
          }
        },
        include: {
          messages: {
            orderBy: { createdAt: 'asc' }
          }
        }
      });
      console.log(`   ✅ Template criado: ${template.name} com ${template.messages.length} mensagens`);
    } else {
      console.log(`   ✅ Template encontrado: ${template.name} com ${template.messages.length} mensagens`);
    }

    // 4. Verificar sessão WhatsApp conectada
    console.log('\n4️⃣ Verificando sessão WhatsApp...');
    const session = await prisma.whatsAppSession.findFirst({
      where: {
        connectionStatus: 'CONNECTED',
        userId: testUser.id
      }
    });

    if (!session) {
      console.log('   ⚠️  Nenhuma sessão WhatsApp CONECTADA encontrada.');
      console.log('   💡 Para testar o disparo completo, você precisa:');
      console.log('      1. Conectar uma sessão WhatsApp na interface');
      console.log('      2. Ou criar uma sessão de teste (mas ela não enviará mensagens reais)');
      
      // Criar sessão de teste (mas não conectada)
      const testSession = await prisma.whatsAppSession.create({
        data: {
          sessionName: `teste-disparo-${Date.now()}`,
          connectionStatus: 'DISCONNECTED',
          userId: testUser.id
        }
      });
      console.log(`   ⚠️  Sessão de teste criada: ${testSession.sessionName} (DESCONECTADA)`);
      console.log('   ⚠️  O teste não funcionará completamente sem uma sessão CONECTADA');
      
      // Mostrar resumo do que foi preparado
      console.log('\n📊 RESUMO DO TESTE:');
      console.log('   ✅ Segmento preparado:', segment.name);
      console.log('   ✅ Template preparado:', template.name);
      console.log('   ⚠️  Sessão: NÃO CONECTADA (precisa conectar manualmente)');
      console.log('\n💡 PRÓXIMOS PASSOS:');
      console.log('   1. Conecte uma sessão WhatsApp na interface');
      console.log('   2. Execute o teste novamente ou use a interface para disparar');
      console.log('   3. Ou modifique este script para usar uma sessão existente');
      
      await prisma.$disconnect();
      return;
    }

    console.log(`   ✅ Sessão encontrada: ${session.sessionName}`);

    // 5. Simular chamada da API (sem autenticação real)
    console.log('\n5️⃣ Simulando disparo de campanha...');
    console.log('   📋 Dados do disparo:');
    console.log(`      - Nome: Teste Disparo ${new Date().toISOString()}`);
    console.log(`      - Segmento: ${segment.name} (${segment.contacts.length} contatos)`);
    console.log(`      - Template: ${template.name} (${template.messages.length} mensagens)`);
    console.log(`      - Sessão: ${session.sessionName}`);
    console.log(`      - Total de mensagens a enviar: ${segment.contacts.length * template.messages.length}`);

    // Criar campanha diretamente no banco (simulando a API)
    const campaign = await prisma.campaing.create({
      data: {
        name: `Teste Disparo ${new Date().toISOString()}`,
        delay: 30000, // 30 segundos
        contactDelay: 10000, // 10 segundos
        userId: testUser.id,
        templates: {
          create: {
            template: { connect: { id: template.id } }
          }
        }
      },
      include: {
        templates: {
          include: {
            template: {
              include: {
                messages: {
                  orderBy: { createdAt: 'asc' }
                }
              }
            }
          }
        }
      }
    });

    console.log(`   ✅ Campanha criada: ${campaign.id}`);

    // Criar registros de disparo
    const normalizePhone = (p) => p.replace(/[^\d]/g, '');
    const rows = [];

    segment.contacts.forEach((contact, index) => {
      const phone = normalizePhone(contact.phone);
      if (!phone) return;

      let orderCounter = 1;
      template.messages.forEach((message) => {
        const payload = JSON.stringify({
          type: 'text',
          text: message.text
        });

        rows.push({
          campaignId: campaign.id,
          sessionName: session.sessionName,
          contact: phone,
          message: payload,
          status: 'pending',
          scheduledAt: null,
          messageOrder: orderCounter++
        });
      });
    });

    if (rows.length > 0) {
      const batch = await prisma.campaignDispatch.createMany({
        data: rows,
        skipDuplicates: false
      });

      console.log(`   ✅ ${batch.count} mensagens enfileiradas para envio`);
      
      // Verificar status
      const pendingCount = await prisma.campaignDispatch.count({
        where: {
          campaignId: campaign.id,
          status: 'pending'
        }
      });

      const sentCount = await prisma.campaignDispatch.count({
        where: {
          campaignId: campaign.id,
          status: 'sent'
        }
      });

      console.log('\n📊 STATUS DO DISPARO:');
      console.log(`   - Mensagens pendentes: ${pendingCount}`);
      console.log(`   - Mensagens enviadas: ${sentCount}`);
      console.log(`   - Total: ${batch.count}`);
      
      console.log('\n✅ TESTE CONCLUÍDO COM SUCESSO!');
      console.log(`\n💡 Para verificar o envio:`);
      console.log(`   1. Verifique a tabela CampaignDispatch no banco`);
      console.log(`   2. Verifique os logs do dispatcher`);
      console.log(`   3. Acesse a interface e veja a campanha em "Campanhas Ativas"`);
    } else {
      console.log('   ⚠️  Nenhuma mensagem foi enfileirada');
    }

  } catch (error) {
    console.error('❌ Erro no teste:', error);
    console.error('   Detalhes:', error.message);
  } finally {
    await prisma.$disconnect();
  }
}

// Executar teste
testDisparoMassa();

