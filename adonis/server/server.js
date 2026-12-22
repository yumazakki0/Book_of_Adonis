/**
 * ADONIS – Servidor Node.js
 * ------------------------------------------------------------------
 * Responsabilidades:
 *   1. Servir os arquivos estáticos da pasta /public
 *   2. Oferecer a API de autenticação (cadastro, login, logout, /me)
 *
 * Segurança aplicada (resumo):
 *   - helmet: cabeçalhos HTTP seguros + Content-Security-Policy (CSP)
 *   - bcryptjs: senhas NUNCA são guardadas em texto puro (hash + salt)
 *   - JWT em cookie httpOnly + SameSite=Strict (o JS do navegador não lê o token)
 *   - Proteção CSRF: exige o cabeçalho "X-Requested-With" nas rotas da API
 *   - express-rate-limit: limita tentativas (barra força bruta)
 *   - Validação e sanitização de todas as entradas
 *   - Mensagens de erro genéricas (não revelam se o e-mail existe)
 */
require('dotenv').config();
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const express = require('express');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const cookieParser = require('cookie-parser');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const PORT = process.env.PORT || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';
const JWT_SECRET = process.env.JWT_SECRET;

if (!JWT_SECRET || JWT_SECRET.length < 32) {
  console.error('ERRO: defina JWT_SECRET (mín. 32 caracteres) no arquivo .env');
  process.exit(1);
}

/* ---------- "Banco de dados" simples em arquivo JSON ----------
   Para produção real, troque por PostgreSQL/MongoDB mantendo estas
   três funções como única camada de acesso aos dados. */
const DB_FILE = path.join(__dirname, 'data', 'users.json');
const readUsers = () => {
  try { return JSON.parse(fs.readFileSync(DB_FILE, 'utf8')); } catch { return []; }
};
const writeUsers = (users) => fs.writeFileSync(DB_FILE, JSON.stringify(users, null, 2));
const findUserByEmail = (email) => readUsers().find((u) => u.email === email);
const createUser = (user) => { const all = readUsers(); all.push(user); writeUsers(all); };

/* ---------- App e middlewares globais ---------- */
const app = express();
app.disable('x-powered-by');
if (IS_PROD) app.set('trust proxy', 1);

app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'"],
        styleSrc: ["'self'", 'https://fonts.googleapis.com'],
        fontSrc: ["'self'", 'https://fonts.gstatic.com'],
        imgSrc: ["'self'", 'data:'],
        connectSrc: ["'self'"],
        objectSrc: ["'none'"],
        frameAncestors: ["'none'"],
        formAction: ["'self'"],
        baseUri: ["'self'"],
      },
    },
  })
);
app.use(express.json({ limit: '10kb' }));
app.use(cookieParser());

/* ---------- Utilitários de autenticação ---------- */
const COOKIE_NAME = 'adonis_token';
const cookieOptions = {
  httpOnly: true,
  secure: IS_PROD,            // só HTTPS em produção
  sameSite: 'strict',
  maxAge: 1000 * 60 * 60 * 2, // 2 horas
};
const signToken = (user) =>
  jwt.sign({ sub: user.id, name: user.name }, JWT_SECRET, { expiresIn: '2h' });

const requireCsrfHeader = (req, res, next) => {
  if (req.get('X-Requested-With') !== 'adonis-web') {
    return res.status(403).json({ error: 'Requisição não autorizada.' });
  }
  next();
};

const requireAuth = (req, res, next) => {
  try {
    req.user = jwt.verify(req.cookies[COOKIE_NAME], JWT_SECRET);
    next();
  } catch {
    res.status(401).json({ error: 'Sessão inválida ou expirada.' });
  }
};

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Muitas tentativas. Tente novamente em 15 minutos.' },
});

/* ---------- Validação ---------- */
const EMAIL_RE = /^[^\s@]{1,64}@[^\s@]{1,255}\.[^\s@]{2,}$/;
const cleanText = (s) => String(s || '').replace(/[<>]/g, '').trim();
const strongPassword = (p) =>
  typeof p === 'string' && p.length >= 8 && p.length <= 72 && /[a-z]/i.test(p) && /\d/.test(p);

/* ---------- Rotas da API ---------- */
const api = express.Router();
api.use(requireCsrfHeader);

api.post('/auth/register', authLimiter, async (req, res) => {
  const name = cleanText(req.body.name).slice(0, 60);
  const email = cleanText(req.body.email).toLowerCase();
  const { password } = req.body;

  if (name.length < 2) return res.status(400).json({ error: 'Informe seu nome.' });
  if (!EMAIL_RE.test(email)) return res.status(400).json({ error: 'E-mail inválido.' });
  if (!strongPassword(password))
    return res.status(400).json({ error: 'A senha deve ter 8+ caracteres, com letras e números.' });
  if (findUserByEmail(email))
    return res.status(409).json({ error: 'Não foi possível concluir o cadastro.' });

  const user = {
    id: crypto.randomUUID(),
    name,
    email,
    passwordHash: await bcrypt.hash(password, 12),
    createdAt: new Date().toISOString(),
  };
  createUser(user);
  res.cookie(COOKIE_NAME, signToken(user), cookieOptions);
  res.status(201).json({ user: { name: user.name } });
});

api.post('/auth/login', authLimiter, async (req, res) => {
  const email = cleanText(req.body.email).toLowerCase();
  const { password } = req.body;
  const user = findUserByEmail(email);
  // Sempre compara, mesmo sem usuário, para não vazar informação pelo tempo de resposta
  const hash = user ? user.passwordHash : bcrypt.hashSync('senha-falsa-para-igualar-tempo', 12);
  const ok = typeof password === 'string' && (await bcrypt.compare(password, hash));
  if (!user || !ok) return res.status(401).json({ error: 'E-mail ou senha incorretos.' });

  res.cookie(COOKIE_NAME, signToken(user), cookieOptions);
  res.json({ user: { name: user.name } });
});

api.post('/auth/logout', (req, res) => {
  res.clearCookie(COOKIE_NAME, cookieOptions);
  res.json({ ok: true });
});

api.get('/auth/me', requireAuth, (req, res) => res.json({ user: { name: req.user.name } }));

app.use('/api', api);

/* ---------- Arquivos estáticos ---------- */
const PUBLIC_DIR = path.join(__dirname, '..', 'public');

// Rota direta da URL personalizada que o Firebase usa no e-mail. -BY yuma
app.get('/verificar', (_req, res) =>
  res.sendFile(path.join(PUBLIC_DIR, 'verificar.html'))
);

app.use(express.static(PUBLIC_DIR, { extensions: ['html'], maxAge: IS_PROD ? '7d' : 0 }));
app.use((req, res) => res.status(404).sendFile(path.join(PUBLIC_DIR, 'index.html')));

app.listen(PORT, () => console.log(`ADONIS rodando em http://localhost:${PORT}`));
