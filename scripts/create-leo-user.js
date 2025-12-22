const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function createLeoUser() {
  try {
    console.log('🔍 Verificando se o usuário já existe...');
    
    // Verificar se já existe usuário com este email
    const existingUser = await prisma.team.findUnique({
      where: { email: 'leo@loop.com' }
    });
    
    if (existingUser) {
      console.log('⚠️  Usuário com email leo@loop.com já existe!');
      console.log(`   ID: ${existingUser.id}`);
      console.log(`   Nome: ${existingUser.name}`);
      console.log(`   Cargo: ${existingUser.position}`);
      return;
    }

    console.log('\n📝 Criando usuário leo@loop.com...');
    
    // Criar hash da senha
    const password = 'admin123';
    const hashedPassword = await bcrypt.hash(password, 12);
    
    // Criar usuário com todas as informações necessárias
    const newUser = await prisma.team.create({
      data: {
        name: 'Leo',
        email: 'leo@loop.com',
        position: 'Diretor', // Diretor tem todas as permissões
        password: hashedPassword,
        cpf: '', // Opcional, pode preencher depois
        phone: '', // Opcional, pode preencher depois
        accessStatus: 'approved', // Aprovado automaticamente
      },
    });

    console.log('\n✅ Usuário criado com sucesso!');
    console.log(`   ID: ${newUser.id}`);
    console.log(`   Nome: ${newUser.name}`);
    console.log(`   Email: ${newUser.email}`);
    console.log(`   Cargo: ${newUser.position}`);
    console.log(`   Senha: ${password}`);
    
    // Criar permissões de Diretor (todas as permissões)
    await prisma.teamPermission.create({
      data: {
        teamId: newUser.id,
        role: 'diretor',
        dashboard: true,
        whatsapp: true,
        propostas: true,
        simuladores: true,
        relatorios: true,
        campanhas: true,
        equipe: true,
        configuracoes: true, // Diretor tem acesso a configurações
      },
    });

    console.log('✅ Permissões de Diretor criadas com sucesso!');
    console.log('\n📋 Resumo:');
    console.log('   - Acesso completo ao sistema');
    console.log('   - Pode gerenciar equipe');
    console.log('   - Pode acessar configurações');
    console.log('   - Todas as funcionalidades habilitadas');
    
  } catch (error) {
    console.error('❌ Erro ao criar usuário:', error);
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

createLeoUser();

