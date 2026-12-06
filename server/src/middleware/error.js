export const notFound = (req, res) => {
	res
		.status(404)
		.json({ message: `Ресурс не найден: ${req.method} ${req.originalUrl}` })
}

// eslint-disable-next-line no-unused-vars
export const errorHandler = (err, req, res, next) => {
	let status = err.status || 500
	let message = err.message || 'Внутренняя ошибка сервера'

	// Типовые ошибки PostgreSQL
	if (err.code === '23505') {
		status = 409
		message = 'Запись с такими данными уже существует'
	}
	if (err.code === '23503') {
		status = 409
		message = 'Нарушение ссылочной целостности данных'
	}
	if (err.code === '23514') {
		status = 400
		message = 'Данные не прошли проверку ограничений БД'
	}
	if (err.code === 'ECONNREFUSED') {
		status = 503
		message = 'База данных недоступна'
	}

	if (status >= 500) console.error('[ERROR]', err)

	res
		.status(status)
		.json({ message: status >= 500 ? 'Внутренняя ошибка сервера' : message })
}
