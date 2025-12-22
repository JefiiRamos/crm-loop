// lib/firebaseAdmin.ts
import admin from 'firebase-admin';

if (!admin.apps.length) {
  let creds: admin.ServiceAccount | null = null;

  if (process.env.FIREBASE_SERVICE_ACCOUNT) {
    try {
      const parsed = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT);
      
      // Garante que project_id está presente (Firebase requer project_id, não projectId)
      const projectId = parsed.project_id || parsed.projectId;
      const clientEmail = parsed.client_email || parsed.clientEmail;
      const privateKey = (parsed.private_key || parsed.privateKey)?.replace(/\\n/g, '\n');
      
      if (!projectId || !clientEmail || !privateKey) {
        console.warn('⚠️ FIREBASE_SERVICE_ACCOUNT incompleto. Firebase Admin não será inicializado.');
      } else {
        creds = {
          projectId: projectId,
          clientEmail: clientEmail,
          privateKey: privateKey,
        };
      }
    } catch (error) {
      console.error('❌ Erro ao parsear FIREBASE_SERVICE_ACCOUNT:', error);
      creds = null;
    }
  } else {
    const privateKey = process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n');
    
    if (process.env.FIREBASE_PROJECT_ID && process.env.FIREBASE_CLIENT_EMAIL && privateKey) {
      creds = {
        projectId: process.env.FIREBASE_PROJECT_ID,
        clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
        privateKey: privateKey,
      };
    } else {
      console.warn('⚠️ Variáveis do Firebase não configuradas. Firebase Admin não será inicializado.');
    }
  }

  // Inicializa apenas se tiver credenciais válidas
  if (creds && creds.projectId && creds.clientEmail && creds.privateKey) {
    try {
      // Valida formato da chave privada
      if (!creds.privateKey.includes('-----BEGIN')) {
        console.error('❌ Chave privada inválida: deve começar com -----BEGIN');
        creds = null;
      } else {
        admin.initializeApp({
          credential: admin.credential.cert(creds),
          storageBucket: process.env.FIREBASE_STORAGE_BUCKET,
        });
        console.log('✅ Firebase Admin inicializado com sucesso');
      }
    } catch (error: any) {
      console.error('❌ Erro ao inicializar Firebase Admin:', error.message);
      creds = null;
    }
  }
}

// Exporta bucket apenas se Firebase foi inicializado
export const bucket = admin.apps.length > 0 ? admin.storage().bucket() : null;
