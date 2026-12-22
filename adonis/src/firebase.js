import { initializeApp } from 'firebase/app'
import {
  browserLocalPersistence,
  applyActionCode,
  getAuth,
  createUserWithEmailAndPassword,
  sendEmailVerification,
  sendPasswordResetEmail,
  setPersistence,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  updateProfile,
} from 'firebase/auth'

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID,
}

const requiredConfig = ['apiKey', 'authDomain', 'projectId', 'appId']
const missingConfig = requiredConfig.filter((key) => !firebaseConfig[key])

if (missingConfig.length) {
  throw new Error(
    `Configuração Firebase ausente: ${missingConfig.join(', ')}. Preencha o .env.local.`,
  )
}

const app = initializeApp(firebaseConfig)
export const auth = getAuth(app)

// Persistência local: o usuário continua logado mesmo depois de fechar a aba. -by yuma
const persistenceReady = setPersistence(auth, browserLocalPersistence)

const esperarPersistencia = async () => {
  await persistenceReady
}

// A URL vem do .env.local, mas o fallback usa o domínio atual do site. -BY yuma
const obterUrlAcaoEmail = () => {
  const urlConfigurada = import.meta.env.VITE_EMAIL_ACTION_URL?.trim()
  const urlPadrao = `${import.meta.env.BASE_URL || '/'}verificar`

  return new URL(urlConfigurada || urlPadrao, window.location.origin).href
}

const configuracaoAcaoEmail = () => ({
  url: obterUrlAcaoEmail(),
  handleCodeInApp: false,
})

export const cadastrar = async (email, senha, nome) => {
  await esperarPersistencia()
  const { user } = await createUserWithEmailAndPassword(auth, email, senha)

  if (nome) {
    await updateProfile(user, { displayName: nome })
  }

  await sendEmailVerification(user, configuracaoAcaoEmail())
  await signOut(auth)
  return user
}

export const entrar = async (email, senha) => {
  await esperarPersistencia()
  const { user } = await signInWithEmailAndPassword(auth, email, senha)
  await user.reload()

  if (!user.emailVerified) {
    await signOut(auth)
    const error = new Error('Verifique seu e-mail antes de entrar.')
    error.code = 'auth/email-not-verified'
    throw error
  }

  return user
}

export const concluirVerificacaoEmail = async (codigo) => {
  await esperarPersistencia()
  await applyActionCode(auth, codigo)
}

export const reenviarVerificacao = async (email, senha) => {
  await esperarPersistencia()
  const { user } = await signInWithEmailAndPassword(auth, email, senha)
  await user.reload()

  if (user.emailVerified) {
    await signOut(auth)
    const error = new Error('Este e-mail já está verificado.')
    error.code = 'auth/email-already-verified'
    throw error
  }

  await sendEmailVerification(user, configuracaoAcaoEmail())
  await signOut(auth)
}

export const recuperarSenha = async (email) => {
  await esperarPersistencia()
  await sendPasswordResetEmail(auth, email)
}

export const sair = async () => {
  await esperarPersistencia()
  await signOut(auth)
}

export const observarUsuario = (callback) =>
  onAuthStateChanged(auth, (user) => callback(user?.emailVerified ? user : null))

export const aguardarUsuario = () =>
  new Promise((resolve) => {
    let unsubscribe = () => {}
    unsubscribe = onAuthStateChanged(auth, (user) => {
      unsubscribe()
      resolve(user?.emailVerified ? user : null)
    })
  })

// Tradução simples dos códigos do Firebase, porque erro em inglês não é vibe. -by yuma
export const traduzirErroFirebase = (error) => {
  const mensagens = {
    'auth/email-already-in-use': 'Este e-mail já está cadastrado.',
    'auth/email-already-verified': 'Este e-mail já está verificado.',
    'auth/email-not-verified': 'Verifique seu e-mail antes de entrar.',
    'auth/expired-action-code': 'Este link expirou. Solicite um novo e-mail.',
    'auth/invalid-action-code': 'Este link é inválido ou já foi usado.',
    'auth/configuration-not-found': 'Ative o provedor E-mail/senha no Console do Firebase.',
    'auth/invalid-email': 'Informe um e-mail válido.',
    'auth/invalid-credential': 'E-mail ou senha incorretos.',
    'auth/invalid-login-credentials': 'E-mail ou senha incorretos.',
    'auth/missing-password': 'Informe sua senha.',
    'auth/network-request-failed': 'Falha de conexão. Verifique sua internet.',
    'auth/operation-not-allowed': 'Este tipo de login não está habilitado.',
    'auth/too-many-requests': 'Muitas tentativas. Aguarde um pouco e tente novamente.',
    'auth/user-disabled': 'Esta conta foi desativada.',
    'auth/user-not-found': 'E-mail ou senha incorretos.',
    'auth/weak-password': 'A senha deve ter pelo menos 8 caracteres.',
    'auth/wrong-password': 'E-mail ou senha incorretos.',
  }

  return mensagens[error?.code] || 'Não foi possível concluir. Tente novamente.'
}