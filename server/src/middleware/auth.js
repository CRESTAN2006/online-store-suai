import jwt from 'jsonwebtoken'
import { env } from '../config/env.js'
import { query } from '../config/db.js'
import { asyncHandler, httpError } from '../utils/errors.js'

export const authRequired = asyncHandler(async (req, res, next) => {
	const header = req.headers.authorization || ''
	const token = header.startsWith('Bearer ') ? header.slice(7) : null
	if (!token) throw httpError(401, 'Требуется авторизация')

	let payload
	try {
		payload = jwt.verify(token, env.jwtSecret)
	} catch {
		throw httpError(401, 'Сессия истекла, войдите заново')
	}

	const { rows } = await query(
		`SELECT u.id, u.login, r.name AS role
       FROM users u
       JOIN roles r ON r.id = u.role_id
      WHERE u.id = $1`,
		[payload.id],
	)
	if (!rows.length) throw httpError(401, 'Пользователь не найден')

	req.user = rows[0]
	next()
})

export const requireRole =
	(...roles) =>
	(req, res, next) => {
		if (!req.user) return next(httpError(401, 'Требуется авторизация'))
		if (!roles.includes(req.user.role))
			return next(httpError(403, 'Недостаточно прав доступа'))
		next()
	}
