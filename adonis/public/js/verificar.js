import {
  concluirVerificacaoEmail,
  traduzirErroFirebase,
} from '../../src/firebase.js'

const title = document.querySelector('#verify-title')
const message = document.querySelector('#verify-message')
const loginLink = document.querySelector('#verify-login')
const params = new URLSearchParams(window.location.search)
const mode = params.get('mode')
const code = params.get('oobCode')
const verified = params.get('verified') === '1'

const mostrarMensagem = (texto, ok = false) => {
  message.textContent = texto
  message.classList.toggle('is-ok', ok)
}

// O handler padrão verifica o código e volta para esta página com verified=1. -BY yuma
const verificar = async () => {
  if (verified) {
    title.textContent = 'E-mail confirmado'
    mostrarMensagem('Pronto! Seu e-mail foi verificado. Agora você pode entrar.', true)
    loginLink.hidden = false
    return
  }

  if (mode !== 'verifyEmail' || !code) {
    title.textContent = 'Link inválido'
    mostrarMensagem('Este link não contém uma verificação válida.')
    return
  }

  try {
    await concluirVerificacaoEmail(code)
    title.textContent = 'E-mail confirmado'
    mostrarMensagem('Pronto! Seu e-mail foi verificado. Agora você pode entrar.', true)
    loginLink.hidden = false
  } catch (error) {
    title.textContent = 'Não foi possível confirmar'
    mostrarMensagem(traduzirErroFirebase(error))
  }
}

verificar()
