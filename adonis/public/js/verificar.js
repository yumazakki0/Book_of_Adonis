import {
  concluirVerificacaoEmail,
  traduzirErroFirebase,
} from '../../src/firebase.js'

const title = document.querySelector('#verify-title')
const message = document.querySelector('#verify-message')
const loginLink = document.querySelector('#verify-login')
const params = new URLSearchParams(window.location.search)
const actionLink = params.get('link')
const actionLinkParams = actionLink
  ? new URL(actionLink, window.location.origin).searchParams
  : null
const mode = params.get('mode') || actionLinkParams?.get('mode')
const code = params.get('oobCode')

const mostrarMensagem = (texto, ok = false) => {
  message.textContent = texto
  message.classList.toggle('is-ok', ok)
}

// O Firebase envia mode e oobCode; o link do template também pode trazê-los em link. -BY yuma
const verificar = async () => {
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
