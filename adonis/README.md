# ADONIS

Frontend Vite estático com API FastAPI e autenticação Firebase.

## Instalação

```powershell
cd adonis
npm install
python -m pip install -r requirements.txt
```

Copie `.env.example` para `.env` e `.env.local.example` para `.env.local`.
Preencha o Firebase Web no `.env.local` e, somente em produção, configure uma credencial
Admin no `.env`.

## Desenvolvimento

```powershell
npm run dev
```

O FastAPI roda em `http://localhost:8000`. O frontend estático é servido pelo próprio
backend. Para rebuild do Vite:

```powershell
npm run build
```

## Backend

- `server/app.py`: aplicação FastAPI, middlewares e arquivos estáticos.
- `server/api`: rotas HTTP e dependências.
- `server/integrations`: Firebase Auth e armazenamento de avatar.
- `server/services`: regras de negócio do perfil.
- `server/repositories`: SQLite local ou Firestore.
- `server/models`: schemas Pydantic.

O frontend envia o ID token do Firebase no cabeçalho `Authorization: Bearer`.
O backend verifica o token e nunca recebe a senha do usuário.

### Persistência

Desenvolvimento:

```env
PROFILE_STORAGE=sqlite
AVATAR_STORAGE=local
```

Produção:

```env
PROFILE_STORAGE=firestore
AVATAR_STORAGE=firebase
FIREBASE_PROJECT_ID=adonis-book
FIREBASE_SERVICE_ACCOUNT_PATH=C:\caminho\service-account.json
FIREBASE_STORAGE_BUCKET=adonis-book.firebasestorage.app
```

Nunca envie o arquivo da conta de serviço ao Git.

## Perfil

Rotas autenticadas:

- `GET /api/profile`
- `PUT /api/profile`
- `PATCH /api/profile`
- `POST /api/profile/avatar`
- `GET /api/auth/me`

A página `/profile` permite editar nome, biografia, foto, avatar, tema, cores,
densidade, notificações, privacidade e acessibilidade.

## Testes

```powershell
npm run api:test
```

Os testes usam SQLite temporário e não dependem de credenciais reais do Firebase.
