// lib/firebaseAdmin.ts
import admin from 'firebase-admin';

// Função para normalizar e validar a chave privada
function normalizePrivateKey(key: string | undefined): string | null {
  if (!key || typeof key !== 'string') return null;
  
  // Remove espaços extras e normaliza quebras de linha
  let normalized = key.trim();
  
  // Se estiver vazio após trim, retorna null
  if (!normalized) return null;
  
  // Substitui \\n por quebras de linha reais
  normalized = normalized.replace(/\\n/g, '\n');
  
  // Remove espaços extras entre linhas
  normalized = normalized.replace(/\n\s+/g, '\n');
  
  // Valida formato PEM básico ANTES de tentar corrigir
  const hasBegin = normalized.includes('-----BEGIN') || normalized.includes('BEGIN');
  const hasEnd = normalized.includes('-----END') || normalized.includes('END');
  
  if (!hasBegin || !hasEnd) {
    console.warn('⚠️ Chave privada não está no formato PEM válido');
    return null;
  }
  
  // Garante que tenha os delimitadores corretos
  if (!normalized.includes('-----BEGIN')) {
    // Tenta adicionar delimitadores se necessário
    if (normalized.includes('BEGIN PRIVATE KEY')) {
      normalized = normalized.replace(/BEGIN PRIVATE KEY/, '-----BEGIN PRIVATE KEY-----');
      normalized = normalized.replace(/END PRIVATE KEY/, '-----END PRIVATE KEY-----');
    } else if (normalized.includes('BEGIN RSA PRIVATE KEY')) {
      normalized = normalized.replace(/BEGIN RSA PRIVATE KEY/, '-----BEGIN RSA PRIVATE KEY-----');
      normalized = normalized.replace(/END RSA PRIVATE KEY/, '-----END RSA PRIVATE KEY-----');
    } else {
      // Se não conseguir identificar o tipo, retorna null
      console.warn('⚠️ Não foi possível identificar o tipo da chave privada');
      return null;
    }
  }
  
  // Validação final: deve começar e terminar com -----
  if (!normalized.startsWith('-----BEGIN') || !normalized.includes('-----END')) {
    console.warn('⚠️ Chave privada não está no formato PEM válido (falta delimitadores)');
    return null;
  }
  
  return normalized;
}

if (!admin.apps.length) {
  let creds: admin.ServiceAccount | null = null;

  try {
    if (process.env.FIREBASE_SERVICE_ACCOUNT) {
      try {
        const parsed = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT);
        
        // Garante que project_id está presente (Firebase requer project_id, não projectId)
        const projectId = parsed.project_id || parsed.projectId;
        const clientEmail = parsed.client_email || parsed.clientEmail;
        const rawPrivateKey = parsed.private_key || parsed.privateKey;
        const privateKey = normalizePrivateKey(rawPrivateKey);
        
        if (!projectId || !clientEmail || !privateKey) {
          console.warn('⚠️ FIREBASE_SERVICE_ACCOUNT incompleto ou chave privada inválida. Firebase Admin não será inicializado.');
          console.warn('   Verifique se project_id, client_email e private_key estão presentes e válidos.');
        } else {
          creds = {
            projectId: projectId,
            clientEmail: clientEmail,
            privateKey: privateKey,
          };
        }
      } catch (error: any) {
        console.error('❌ Erro ao parsear FIREBASE_SERVICE_ACCOUNT:', error.message);
        creds = null;
      }
    } else {
      const projectId = process.env.FIREBASE_PROJECT_ID;
      const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
      const rawPrivateKey = process.env.FIREBASE_PRIVATE_KEY;
      const privateKey = normalizePrivateKey(rawPrivateKey);
      
      if (!projectId || !clientEmail || !privateKey) {
        console.warn('⚠️ Variáveis do Firebase não configuradas ou chave privada inválida. Firebase Admin não será inicializado.');
        console.warn('   Configure FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL e FIREBASE_PRIVATE_KEY ou use FIREBASE_SERVICE_ACCOUNT.');
      } else {
        creds = {
          projectId: projectId,
          clientEmail: clientEmail,
          privateKey: privateKey,
        };
      }
    }

    // Inicializa apenas se tiver credenciais válidas
    if (creds && creds.projectId && creds.clientEmail && creds.privateKey) {
      try {
        // Validação adicional antes de inicializar
        if (!creds.privateKey.startsWith('-----BEGIN')) {
          throw new Error('Chave privada não começa com -----BEGIN');
        }
        
        if (!creds.privateKey.includes('-----END')) {
          throw new Error('Chave privada não contém -----END');
        }
        
        admin.initializeApp({
          credential: admin.credential.cert(creds),
          storageBucket: process.env.FIREBASE_STORAGE_BUCKET,
        });
        console.log('✅ Firebase Admin inicializado com sucesso');
      } catch (error: any) {
        console.error('❌ Erro ao inicializar Firebase Admin:', error.message);
        console.error('   Verifique se as credenciais estão corretas e a chave privada está no formato PEM válido.');
        console.error('   A chave privada deve começar com "-----BEGIN" e terminar com "-----END"');
        // Não inicializa o Firebase, mas não quebra a aplicação
        creds = null;
      }
    }
  } catch (error: any) {
    console.error('❌ Erro geral ao configurar Firebase Admin:', error.message);
    // Não quebra a aplicação, apenas loga o erro
  }
}

// Exporta bucket apenas se Firebase foi inicializado
export const bucket = admin.apps.length > 0 ? admin.storage().bucket() : null;
