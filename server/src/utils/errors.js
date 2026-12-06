/** Создание ошибки с HTTP-статусом. */
export const httpError = (status, message) =>
	Object.assign(new Error(message), { status })

/** Обёртка для async-обработчиков Express: пробрасывает ошибки в errorHandler. */
export const asyncHandler = fn => (req, res, next) =>
	Promise.resolve(fn(req, res, next)).catch(next)
