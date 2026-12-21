import {
  cadastrar,
  entrar,
  observarUsuario,
  recuperarSenha,
  reenviarVerificacao,
  sair,
  traduzirErroFirebase,
} from '../../src/firebase.js'

// Atalhozinho para não repetir document.querySelector o tempo todo. -by yuma
const $ = (selector, root = document) => root.querySelector(selector)

const title = $('#auth-title')
const authPanel = $('#auth-panel')
const accountPanel = $('#account-panel')
const accountName = $('#account-name')
const formLogin = $('#form-login')
const formRegister = $('#form-register')
const formRecover = $('#form-recover')
const message = $('#auth-msg')
const logoutButton = $('#btn-logout')

const forms = {
  login: formLogin,
  register: formRegister,
  recover: formRecover,
}

// Mensagens usam textContent: nada de HTML estranho entrando por aí. -by yuma
const showMessage = (text, ok = false) => {
  message.textContent = text
  message.classList.toggle('is-ok', ok)
}

const showMode = (mode) => {
  for (const [name, form] of Object.entries(forms)) {
    form.hidden = name !== mode
  }

  title.textContent = mode === 'login'
    ? 'Entrar'
    : mode === 'register'
      ? 'Criar conta'
      : 'Recuperar senha'
  showMessage('')
}

// A página troca entre formulário de acesso e painel da conta. -by yuma
const setUser = (user) => {
  const loggedIn = Boolean(user)
  authPanel.hidden = loggedIn
  accountPanel.hidden = !loggedIn

  if (loggedIn) {
    accountName.textContent = user.displayName || user.email
  }
}

// Um clique muda o modo sem recarregar a página. -by yuma
document.addEventListener('click', (event) => {
  const modeButton = event.target.closest('[data-mode]')
  if (modeButton) showMode(modeButton.dataset.mode)
})

// Login: valida, chama o Firebase e mostra o retorno em português. -by yuma
formLogin.addEventListener('submit', async (event) => {
  event.preventDefault()
  if (!formLogin.checkValidity()) {
    formLogin.reportValidity()
    return
  }

  const body = Object.fromEntries(new FormData(formLogin))
  const button = $('button[type="submit"]', formLogin)
  button.disabled = true

  try {
    const user = await entrar(body.email, body.password)
    formLogin.reset()
    setUser(user)
    showMessage(`Bem-vindo, ${user.displayName || user.email}!`, true)
  } catch (error) {
    showMessage(traduzirErroFirebase(error))
  } finally {
    button.disabled = false
  }
})

// Cadastro: cria a conta e pede verificação por e-mail. -by yuma
formRegister.addEventListener('submit', async (event) => {
  event.preventDefault()
  if (!formRegister.checkValidity()) {
    formRegister.reportValidity()
    return
  }

  const body = Object.fromEntries(new FormData(formRegister))
  const button = $('button[type="submit"]', formRegister)
  button.disabled = true

  try {
    await cadastrar(body.email, body.password, body.name)
    formRegister.reset()
    showMode('login')
    showMessage('Conta criada! Confira seu e-mail para verificar a conta.', true)
  } catch (error) {
    showMessage(traduzirErroFirebase(error))
  } finally {
    button.disabled = false
  }
})

// Recuperação: manda o e-mail e não expõe segredo nenhum. -by yuma
formRecover.addEventListener('submit', async (event) => {
  event.preventDefault()
  if (!formRecover.checkValidity()) {
    formRecover.reportValidity()
    return
  }

  const body = Object.fromEntries(new FormData(formRecover))
  const button = $('button[type="submit"]', formRecover)
  button.disabled = true

  try {
    await recuperarSenha(body.email)
    formRecover.reset()
    showMessage('E-mail de recuperação enviado. Confira sua caixa de entrada.', true)
  } catch (error) {
    showMessage(traduzirErroFirebase(error))
  } finally {
    button.disabled = false
  }
})

// Reenvio só funciona com e-mail e senha válidos no formulário. -by yuma
const resendButton = $('[data-resend]', formLogin)
resendButton.addEventListener('click', async () => {
  if (!formLogin.checkValidity()) {
    formLogin.reportValidity()
    return
  }

  const body = Object.fromEntries(new FormData(formLogin))
  resendButton.disabled = true

  try {
    await reenviarVerificacao(body.email, body.password)
    showMessage('Novo e-mail de verificação enviado.', true)
  } catch (error) {
    showMessage(traduzirErroFirebase(error))
  } finally {
    resendButton.disabled = false
  }
})

// Logout fecha a sessão e volta o painel para o modo login. -by yuma
logoutButton.addEventListener('click', async () => {
  logoutButton.disabled = true

  try {
    await sair()
    setUser(null)
    showMode('login')
  } catch (error) {
    showMessage(traduzirErroFirebase(error))
  } finally {
    logoutButton.disabled = false
  }
})

// A sessão persiste no navegador e só aparece aqui depois da verificação. -by yuma
observarUsuario(setUser)
