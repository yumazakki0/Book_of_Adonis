import { apiFetch } from '../../src/api.js'
import { aguardarUsuario, sair, traduzirErroFirebase } from '../../src/firebase.js'

const $ = (selector) => document.querySelector(selector)

const form = $('#profile-form')
const loading = $('#profile-loading')
const status = $('#profile-status')
const avatarPreview = $('#avatar-preview')
const avatarImage = $('#avatar-image')
const avatarInitials = $('#avatar-initials')
const avatarFile = $('#avatar-file')
const saveButton = $('#btn-save')
const logoutButton = $('#btn-logout')

const setStatus = (message, ok = false) => {
  status.textContent = message
  status.classList.toggle('is-ok', ok)
}

const applyPreferences = (preferences) => {
  const root = document.documentElement
  root.dataset.theme = preferences.theme
  root.dataset.accent = preferences.accent
  root.dataset.density = preferences.density
  root.dataset.reduceMotion = String(preferences.accessibility.reduce_motion)
  root.dataset.highContrast = String(preferences.accessibility.high_contrast)
  root.dataset.largeText = String(preferences.accessibility.large_text)

  try {
    localStorage.setItem('adonis-preferences', JSON.stringify(preferences))
  } catch (error) {
    if (!(error instanceof DOMException)) throw error
  }
}

const setAvatar = (profile) => {
  avatarPreview.dataset.style = profile.avatar_style
  avatarInitials.textContent = profile.display_name.charAt(0).toUpperCase()
  avatarImage.hidden = !profile.avatar_url

  if (profile.avatar_url) {
    avatarImage.src = profile.avatar_url
  }
}

const fillForm = (profile) => {
  $('#display-name').value = profile.display_name
  $('#bio').value = profile.bio
  $('#avatar-style').value = profile.avatar_style
  $('#locale').value = profile.locale
  $('#theme').value = profile.preferences.theme
  $('#accent').value = profile.preferences.accent
  $('#density').value = profile.preferences.density
  $('#email-updates').checked = profile.preferences.notifications.email_updates
  $('#new-content').checked = profile.preferences.notifications.new_content
  $('#community').checked = profile.preferences.notifications.community
  $('#public-profile').checked = profile.preferences.privacy.public_profile
  $('#show-activity').checked = profile.preferences.privacy.show_activity
  $('#reduce-motion').checked = profile.preferences.accessibility.reduce_motion
  $('#high-contrast').checked = profile.preferences.accessibility.high_contrast
  $('#large-text').checked = profile.preferences.accessibility.large_text
  setAvatar(profile)
  applyPreferences(profile.preferences)
}

const readPreferences = () => ({
  theme: $('#theme').value,
  accent: $('#accent').value,
  density: $('#density').value,
  notifications: {
    email_updates: $('#email-updates').checked,
    new_content: $('#new-content').checked,
    community: $('#community').checked,
  },
  privacy: {
    public_profile: $('#public-profile').checked,
    show_activity: $('#show-activity').checked,
  },
  accessibility: {
    reduce_motion: $('#reduce-motion').checked,
    high_contrast: $('#high-contrast').checked,
    large_text: $('#large-text').checked,
  },
})

const loadProfile = async () => {
  try {
    const profile = await apiFetch('/api/profile')
    fillForm(profile)
    loading.hidden = true
    form.hidden = false
  } catch (error) {
    loading.textContent = error.message || 'Não foi possível carregar o perfil.'
  }
}

form.addEventListener('submit', async (event) => {
  event.preventDefault()
  if (!form.checkValidity()) {
    form.reportValidity()
    return
  }

  saveButton.disabled = true
  setStatus('Salvando...')

  try {
    const profile = await apiFetch('/api/profile', {
      method: 'PUT',
      body: JSON.stringify({
        display_name: $('#display-name').value,
        bio: $('#bio').value,
        avatar_style: $('#avatar-style').value,
        locale: $('#locale').value,
        preferences: readPreferences(),
      }),
    })
    fillForm(profile)
    setStatus('Perfil atualizado com sucesso.', true)
  } catch (error) {
    setStatus(error.message || 'Não foi possível salvar o perfil.')
  } finally {
    saveButton.disabled = false
  }
})

avatarFile.addEventListener('change', async () => {
  const file = avatarFile.files?.[0]
  if (!file) return

  const upload = new FormData()
  upload.append('file', file)
  setStatus('Enviando foto...')

  try {
    const profile = await apiFetch('/api/profile/avatar', {
      method: 'POST',
      body: upload,
    })
    fillForm(profile)
    setStatus('Foto atualizada com sucesso.', true)
  } catch (error) {
    setStatus(error.message || 'Não foi possível enviar a foto.')
  } finally {
    avatarFile.value = ''
  }
})

logoutButton.addEventListener('click', async () => {
  logoutButton.disabled = true
  try {
    await sair()
    window.location.replace('/login')
  } catch (error) {
    setStatus(traduzirErroFirebase(error))
  } finally {
    logoutButton.disabled = false
  }
})

const start = async () => {
  const user = await aguardarUsuario()
  if (!user) {
    window.location.replace('/login')
    return
  }
  await loadProfile()
}

start()
