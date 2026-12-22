import axios from 'axios'

let csrfToken

const api = axios.create({
  baseURL: '/api',
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
})

api.interceptors.request.use(async (config) => {
  const token =
    localStorage.getItem('koravault_token') ||
    sessionStorage.getItem('koravault_token')

  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }

  if (config.data instanceof FormData) {
    delete config.headers['Content-Type']
  }

  if (!['GET', 'HEAD', 'OPTIONS'].includes(config.method?.toUpperCase())) {
    if (!csrfToken) {
      const response = await axios.get('/api/auth/csrf-token', {
        withCredentials: true,
      })
      csrfToken = response.data.csrfToken
    }

    config.headers['X-CSRF-Token'] = csrfToken
  }

  return config
})

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config

    if (
      error.response?.status === 401 &&
      originalRequest &&
      !originalRequest._retry &&
      !originalRequest.url?.includes('/auth/login') &&
      !originalRequest.url?.includes('/auth/register') &&
      !originalRequest.url?.includes('/auth/refresh')
    ) {
      originalRequest._retry = true

      try {
        const refreshResponse = await axios.post(
          '/api/auth/refresh',
          {},
          { withCredentials: true },
        )
        const storage = localStorage.getItem('koravault_token')
          ? localStorage
          : sessionStorage

        storage.setItem('koravault_token', refreshResponse.data.token)
        storage.setItem(
          'koravault_user',
          JSON.stringify(refreshResponse.data.user),
        )

        originalRequest.headers.Authorization =
          `Bearer ${refreshResponse.data.token}`

        return api(originalRequest)
      } catch {
        localStorage.removeItem('koravault_token')
        localStorage.removeItem('koravault_user')
        sessionStorage.removeItem('koravault_token')
        sessionStorage.removeItem('koravault_user')
        window.location.href = '/login'
      }
    }

    const message =
      error.response?.data?.message ||
      error.message ||
      'Unable to reach the server'

    return Promise.reject(new Error(message))
  },
)

export default api
