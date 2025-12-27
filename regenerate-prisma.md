# Regenerar Prisma Client

Para corrigir o erro do modo IA, você precisa regenerar o Prisma Client:

1. **Pare o servidor Next.js** (Ctrl+C no terminal onde está rodando)

2. **Execute o comando:**
   ```bash
   npx prisma generate
   ```

3. **Reinicie o servidor:**
   ```bash
   npm run dev
   ```

O campo `aiModeEnabled` já foi adicionado ao schema e ao banco de dados, mas o Prisma Client precisa ser regenerado para reconhecer o novo campo.

