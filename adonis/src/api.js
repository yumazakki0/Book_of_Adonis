import { auth } from './firebase.js'

export class ApiError extends Error {
  constructor(message, status, code) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
  }
}

export const apiFetch = async (path, options = {}) => {
  const user = auth.currentUser
  if (!user) {
    throw new ApiError('Faça login para continuar.', 401, 'authentication_required')
  }

  const token = await user.getIdToken()
  const headers = new Headers(options.headers || {})
  headers.set('Authorization', `Bearer ${token}`)

  if (!(options.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json')
  }

  const response = await fetch(path, {
    ...options,
    headers,
  })

  let payload
  try {
    payload = await response.json()
  } catch (error) {
    if (!(error instanceof SyntaxError)) throw error
    payload = null
  }

  if (!response.ok) {
    const error = payload?.error
    throw new ApiError(
      error?.message || 'Não foi possível concluir a solicitação.',
      response.status,
      error?.code || 'request_failed',
    )
  }

  return payload
}
