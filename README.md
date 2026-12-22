# Book of Adonis

Aplicação do livro ADONIS com frontend Vite, API FastAPI e Firebase Authentication.

## Rodar localmente

```powershell
cd adonis
npm install
python -m pip install -r requirements.txt
copy .env.example .env
copy .env.local.example .env.local
npm run dev
```

Abra `http://localhost:8000`.

## Estrutura

- `adonis/public`: páginas e assets do frontend.
- `adonis/src`: integração Firebase e cliente da API.
- `adonis/server`: backend FastAPI organizado por API, serviços, modelos e repositórios.
- `adonis/tests`: testes do backend.
- `adonis/requirements.txt`: dependências Python.

## Comandos

```powershell
npm run build        # build do Vite
npm run api:test     # testes do backend
npm run dev          # FastAPI com reload
npm start            # FastAPI em produção local
```

O backend usa SQLite no desenvolvimento e Firestore em produção. A autenticação
continua sendo feita pelo Firebase Authentication; o backend valida o ID token
enviado pelo navegador.
