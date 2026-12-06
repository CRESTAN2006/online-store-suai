import axios from 'axios'

export const TOKEN_KEY = 'is_im_token'

const api = axios.create({ baseURL: '/api', timeout: 15000 })

api.interceptors.request.use(config => {
	const token = localStorage.getItem(TOKEN_KEY)
	if (token) config.headers.Authorization = `Bearer ${token}`
	return config
})

api.interceptors.response.use(
	response => response,
	error => {
		if (error.response?.status === 401) {
			localStorage.removeItem(TOKEN_KEY)
			window.dispatchEvent(new Event('auth:expired'))
		}
		return Promise.reject(error)
	},
)

export const getErrorMessage = error =>
	error?.response?.data?.message ||
	(error?.code === 'ECONNABORTED'
		? 'Превышено время ожидания ответа сервера'
		: null) ||
	error?.message ||
	'Ошибка сети'

export default api
