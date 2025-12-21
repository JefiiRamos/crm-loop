const fetch = require('node-fetch');

/**
 * Script para testar a API de disparo em massa via HTTP
 * 
 * IMPORTANTE: Este script requer que você esteja logado no sistema
 * e tenha uma sessão ativa. Você precisará:
 * 1. Obter um token de autenticação (cookie de sessão)
 * 2. Ter segmentos, templates e sessões WhatsApp criados
 * 
 * Para usar:
 * 1. Faça login no sistema
 * 2. Abra o DevTools do navegador
 * 3. Vá em Application > Cookies
 * 4. Copie o valor do cookie 'next-auth.session-token'
 * 5. Cole no campo SESSION_TOKEN abaixo
 */

const BASE_URL = process.env.BASE_URL || 'http://localhost:3000';
const SESSION_TOKEN = process.env.SESSION_TOKEN || 'SEU_TOKEN_AQUI';

async function testDisparoAPI() {
  try {
    console.log('🧪 Testando API de disparo em massa...\n');
    console.log(`📍 URL base: ${BASE_URL}\n`);

    if (SESSION_TOKEN === 'SEU_TOKEN_AQUI') {
      console.log('⚠️  ATENÇÃO: Você precisa configurar o SESSION_TOKEN');
      console.log('   Como obter:');
      console.log('   1. Faça login no sistema');
      console.log('   2. Abra DevTools > Application > Cookies');
      console.log('   3. Copie o valor de "next-auth.session-token"');
      console.log('   4. Defina: export SESSION_TOKEN="seu_token"');
      console.log('   5. Ou edite este arquivo e cole o token\n');
      return;
    }

    // 1. Verificar autenticação
    console.log('1️⃣ Verificando autenticação...');
    const authResponse = await fetch(`${BASE_URL}/api/me`, {
      headers: {
        'Cookie': `next-auth.session-token=${SESSION_TOKEN}`
      }
    });

    if (!authResponse.ok) {
      console.log('   ❌ Falha na autenticação');
      console.log('   Status:', authResponse.status);
      return;
    }

    const userData = await authResponse.json();
    console.log(`   ✅ Autenticado como: ${userData.email || userData.name}`);

    // 2. Buscar segmentos disponíveis
    console.log('\n2️⃣ Buscando segmentos...');
    const segmentsResponse = await fetch(`${BASE_URL}/api/segments`, {
      headers: {
        'Cookie': `next-auth.session-token=${SESSION_TOKEN}`
      }
    });

    const segmentsData = await segmentsResponse.json();
    if (!segmentsData.status || segmentsData.segments.length === 0) {
      console.log('   ⚠️  Nenhum segmento encontrado');
      console.log('   💡 Crie um segmento na interface primeiro');
      return;
    }

    const segment = segmentsData.segments[0];
    console.log(`   ✅ Segmento encontrado: ${segment.name} (${segment.contacts?.length || 0} contatos)`);

    // 3. Buscar templates disponíveis
    console.log('\n3️⃣ Buscando templates...');
    const templatesResponse = await fetch(`${BASE_URL}/api/templates`, {
      headers: {
        'Cookie': `next-auth.session-token=${SESSION_TOKEN}`
      }
    });

    const templatesData = await templatesResponse.json();
    if (!templatesData.status || templatesData.templates.length === 0) {
      console.log('   ⚠️  Nenhum template encontrado');
      console.log('   💡 Crie um template na interface primeiro');
      return;
    }

    const template = templatesData.templates[0];
    console.log(`   ✅ Template encontrado: ${template.name} (${template.messages?.length || 0} mensagens)`);

    // 4. Buscar sessões WhatsApp
    console.log('\n4️⃣ Buscando sessões WhatsApp...');
    const sessionsResponse = await fetch(`${BASE_URL}/api/whatsapp/sessions`, {
      headers: {
        'Cookie': `next-auth.session-token=${SESSION_TOKEN}`
      }
    });

    const sessionsData = await sessionsResponse.json();
    if (!sessionsData.status || !sessionsData.sessions) {
      console.log('   ⚠️  Erro ao buscar sessões');
      return;
    }

    const connectedSessions = sessionsData.sessions.filter(
      s => s.connectionStatus === 'CONNECTED'
    );

    if (connectedSessions.length === 0) {
      console.log('   ⚠️  Nenhuma sessão CONECTADA encontrada');
      console.log('   💡 Conecte uma sessão WhatsApp na interface primeiro');
      return;
    }

    const session = connectedSessions[0];
    console.log(`   ✅ Sessão encontrada: ${session.sessionName}`);

    // 5. Testar disparo
    console.log('\n5️⃣ Testando disparo de campanha...');
    const campaignName = `Teste API ${new Date().toISOString()}`;
    
    const disparoResponse = await fetch(`${BASE_URL}/api/campaigns/create-and-send`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Cookie': `next-auth.session-token=${SESSION_TOKEN}`
      },
      body: JSON.stringify({
        campaignName,
        segmentId: segment.id,
        sessionName: session.sessionName,
        scheduledAt: null, // Enviar imediatamente
        delay: 30000, // 30 segundos entre mensagens
        contactDelay: 10000, // 10 segundos entre contatos
        templateIds: [template.id]
      })
    });

    const disparoData = await disparoResponse.json();
    
    if (disparoData.status) {
      console.log('   ✅ Disparo realizado com sucesso!');
      console.log(`   📊 Mensagens enfileiradas: ${disparoData.enqueued}`);
      console.log(`   🆔 ID da campanha: ${disparoData.campaignId}`);
      console.log(`   📱 Sessão: ${disparoData.sessionName}`);
      console.log(`   👥 Segmento: ${disparoData.segmentId}`);
      
      console.log('\n✅ TESTE CONCLUÍDO COM SUCESSO!');
      console.log('\n💡 Próximos passos:');
      console.log('   1. Verifique a campanha em "Campanhas Ativas"');
      console.log('   2. Acompanhe o envio das mensagens');
      console.log('   3. Verifique os logs do dispatcher');
    } else {
      console.log('   ❌ Erro no disparo:', disparoData.error);
      console.log('   Detalhes:', JSON.stringify(disparoData, null, 2));
    }

  } catch (error) {
    console.error('❌ Erro no teste:', error.message);
    console.error('   Stack:', error.stack);
  }
}

// Executar teste
testDisparoAPI();

