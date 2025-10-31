# Portal HQ (Node + MySQL)

## Requisitos
- Node 18+
- MySQL 8+

## Passos
1. Crie o banco e tabelas:
   ```sql
   CREATE DATABASE hq_portal DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
   USE hq_portal;
   SOURCE schema.sql;
   ```
2. Copie `.env.example` para `.env` e ajuste as credenciais do MySQL.
3. Instale dependências:
   ```bash
   npm install
   ```
4. Rode o servidor:
   ```bash
   npm run dev
   ```
5. Acesse `http://localhost:3000`.

- `/signup` cria conta
- `/downloads` exige login
- `/subscriber` exige ser assinante
- Em `/account` você pode ativar a assinatura (demo)
