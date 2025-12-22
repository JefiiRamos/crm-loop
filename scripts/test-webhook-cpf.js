const { PrismaClient } = require('@prisma/client');
const https = require('https');
const http = require('http');

const prisma = new PrismaClient();

async function testWebhookWithCPF() {
  try {
    console.log('🧪 Testando webhook com CPF...\n');
    
    const testCPF = '14852414998';
    const planId = '50d65896-df39-11f0-a89b-c66cfcf6e97e'; // Plano Essencial
    const kiwifyProductId = 'b6556490-de8d-11f0-92f4-d56fc4dfa786';
    
    // 1. Buscar o plano Essencial
    console.log('1️⃣ Buscando plano Essencial...');
    const plan = await prisma.plan.findUnique({
      where: { id: planId }
    });
    
    if (!plan) {
      console.error('❌ Plano Essencial não encontrado!');
      return;
    }
    
    console.log('✅ Plano encontrado:');
    console.log(`   Nome: ${plan.name}`);
    console.log(`   ID: ${plan.id}`);
    console.log(`   Kiwify Product ID: ${plan.kiwifyProductId}\n`);
    
    // 2. Buscar team pelo CPF
    console.log('2️⃣ Buscando team pelo CPF:', testCPF);
    
    // Normalizar CPF (remover pontos, traços e espaços)
    const normalizedCpf = testCPF.replace(/[.\-\s]/g, '');
    
    const userTeam = await prisma.team.findFirst({
      where: {
        OR: [
          { cpf: testCPF },
          { cpf: normalizedCpf },
        ],
      },
    });
    
    if (!userTeam) {
      console.error('❌ Team não encontrado para CPF:', testCPF);
      console.log('   Tentou buscar com CPF formatado:', testCPF);
      console.log('   Tentou buscar com CPF normalizado:', normalizedCpf);
      console.log('\n💡 Vou usar um email de teste genérico...');
      
      // Usar um email de teste - você pode precisar criar um team com esse CPF primeiro
      const testEmail = 'test@example.com';
      console.log(`   Email de teste: ${testEmail}\n`);
      
      // Verificar se existe um team com esse email
      const testTeam = await prisma.team.findUnique({
        where: { email: testEmail }
      });
      
      if (!testTeam) {
        console.error('❌ Team não encontrado para email de teste também!');
        console.log('💡 Por favor, crie um team com o CPF:', testCPF);
        return;
      }
      
      await sendWebhookRequest(testTeam.email, testCPF, kiwifyProductId);
      return;
    }
    
    console.log('✅ Team encontrado pelo CPF:');
    console.log(`   ID: ${userTeam.id}`);
    console.log(`   Nome: ${userTeam.name}`);
    console.log(`   Email: ${userTeam.email}`);
    console.log(`   CPF: ${userTeam.cpf}\n`);
    
    // 3. Buscar team pelo email (para o teamId da subscription)
    // O webhook precisa de um team com email para criar a subscription
    // Vamos usar o email do userTeam encontrado pelo CPF
    const teamByEmail = await prisma.team.findUnique({
      where: { email: userTeam.email }
    });
    
    if (!teamByEmail) {
      console.error('❌ Team não encontrado para email:', userTeam.email);
      return;
    }
    
    console.log('✅ Team encontrado para email (teamId):');
    console.log(`   ID: ${teamByEmail.id}`);
    console.log(`   Email: ${teamByEmail.email}\n`);
    
    // 4. Enviar requisição para o webhook
    await sendWebhookRequest(teamByEmail.email, testCPF, kiwifyProductId);
    
  } catch (error) {
    console.error('❌ Erro:', error);
  } finally {
    await prisma.$disconnect();
  }
}

async function sendWebhookRequest(email, cpf, kiwifyProductId) {
  console.log('3️⃣ Enviando requisição para o webhook...\n');
  
  // URL do webhook (ajuste conforme necessário)
  const webhookUrl = process.env.WEBHOOK_URL || 'http://localhost:3000/api/payment/webhook';
  const webhookToken = process.env.KIWIFY_WEBHOOK_TOKEN || 'jrilsx4iw0m';
  
  // Gerar um order_id único para o teste
  const orderId = `test-order-${Date.now()}`;
  
  // Payload do webhook no formato esperado pela Kiwify
  const payload = {
    webhook_event_type: 'order_approved',
    order_id: orderId,
    Customer: {
      email: email,
      CPF: cpf,
      cpf: cpf,
    },
    Product: {
      product_id: kiwifyProductId,
      productId: kiwifyProductId,
    },
  };
  
  console.log('📦 Payload do webhook:');
  console.log(JSON.stringify(payload, null, 2));
  console.log('');
  
  // Parse da URL
  const url = new URL(webhookUrl);
  const isHttps = url.protocol === 'https:';
  const client = isHttps ? https : http;
  
  const options = {
    hostname: url.hostname,
    port: url.port || (isHttps ? 443 : 80),
    path: url.pathname + '?signature=' + encodeURIComponent(webhookToken),
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${webhookToken}`,
    },
  };
  
  return new Promise((resolve, reject) => {
    const req = client.request(options, (res) => {
      let data = '';
      
      res.on('data', (chunk) => {
        data += chunk;
      });
      
      res.on('end', () => {
        console.log('📥 Resposta do webhook:');
        console.log(`   Status: ${res.statusCode}`);
        console.log(`   Headers:`, res.headers);
        console.log(`   Body:`, data);
        console.log('');
        
        if (res.statusCode === 200) {
          console.log('✅ Webhook processado com sucesso!');
          
          // Verificar se a subscription foi criada
          setTimeout(async () => {
            await verifySubscription(orderId, email, cpf);
          }, 2000);
        } else {
          console.error('❌ Webhook retornou erro:', res.statusCode);
        }
        
        resolve();
      });
    });
    
    req.on('error', (error) => {
      console.error('❌ Erro na requisição:', error);
      reject(error);
    });
    
    req.write(JSON.stringify(payload));
    req.end();
  });
}

async function verifySubscription(orderId, email, cpf) {
  try {
    console.log('4️⃣ Verificando se a subscription foi criada...\n');
    
    const subscription = await prisma.subscription.findUnique({
      where: { kiwifyOrderId: orderId },
      include: {
        plan: true,
        team: {
          select: {
            id: true,
            email: true,
            name: true,
          },
        },
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            cpf: true,
          },
        },
      },
    });
    
    if (!subscription) {
      console.error('❌ Subscription não foi criada!');
      return;
    }
    
    console.log('✅ Subscription criada com sucesso!');
    console.log('');
    console.log('📋 Detalhes da subscription:');
    console.log(`   ID: ${subscription.id}`);
    console.log(`   Status: ${subscription.status}`);
    console.log(`   Order ID: ${subscription.kiwifyOrderId}`);
    console.log(`   Email do cliente: ${subscription.kiwifyCustomerEmail}`);
    console.log('');
    console.log('📦 Plano:');
    console.log(`   Nome: ${subscription.plan.name}`);
    console.log(`   ID: ${subscription.plan.id}`);
    console.log(`   Preço: R$ ${(subscription.plan.price / 100).toFixed(2)}`);
    console.log(`   Intervalo: ${subscription.plan.interval}`);
    console.log('');
    console.log('👥 Team (teamId):');
    console.log(`   ID: ${subscription.team.id}`);
    console.log(`   Nome: ${subscription.team.name}`);
    console.log(`   Email: ${subscription.team.email}`);
    console.log('');
    
    if (subscription.user) {
      console.log('✅ User encontrado pelo CPF (userId):');
      console.log(`   ID: ${subscription.user.id}`);
      console.log(`   Nome: ${subscription.user.name}`);
      console.log(`   Email: ${subscription.user.email}`);
      console.log(`   CPF: ${subscription.user.cpf}`);
      console.log('');
      console.log('🎉 RELAÇÃO PELO CPF FUNCIONOU! ✅');
    } else {
      console.log('⚠️ User não foi encontrado pelo CPF (userId é null)');
      console.log(`   CPF usado: ${cpf}`);
      console.log('');
      console.log('❌ RELAÇÃO PELO CPF NÃO FUNCIONOU');
    }
    
    console.log('');
    console.log('📅 Datas:');
    console.log(`   Início: ${subscription.startedAt.toLocaleString('pt-BR')}`);
    if (subscription.endedAt) {
      console.log(`   Término: ${subscription.endedAt.toLocaleString('pt-BR')}`);
    }
    
  } catch (error) {
    console.error('❌ Erro ao verificar subscription:', error);
  }
}

// Executar o teste
testWebhookWithCPF();


