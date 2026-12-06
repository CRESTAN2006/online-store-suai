import { Router } from 'express'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import rateLimit from 'express-rate-limit'
import { query } from '../config/db.js'
import { env } from '../config/env.js'
import { asyncHandler, httpError } from '../utils/errors.js'
import { cleanStr } from '../utils/validate.js'
import { authRequired } from '../middleware/auth.js'
import { ROLES } from '../constants.js'

const router = Router()

const authLimiter = rateLimit({
	windowMs: 15 * 60 * 1000,
	limit: 60,
	standardHeaders: true,
	legacyHeaders: false,
	message: { message: 'Слишком много попыток. Повторите через 15 минут.' },
})

const signToken = user =>
	jwt.sign({ id: user.id, role: user.role }, env.jwtSecret, {
		expiresIn: env.jwtExpiresIn,
	})

/** POST /api/auth/register — регистрация клиента */
router.post(
	'/register',
	authLimiter,
	asyncHandler(async (req, res) => {
		const login = cleanStr(req.body.login, 120).toLowerCase()
		const password = String(req.body.password ?? '')

		if (!login) throw httpError(400, 'Укажите логин')
		if (password.length < 6)
			throw httpError(400, 'Пароль должен содержать не менее 6 символов')

		const exists = await query('SELECT id FROM users WHERE login = $1', [login])
		if (exists.rowCount)
			throw httpError(409, 'Пользователь с таким логином уже зарегистрирован')

		const roleRes = await query('SELECT id FROM roles WHERE name = $1', [
			ROLES.USER,
		])
		if (!roleRes.rowCount)
			throw httpError(
				500,
				'В БД отсутствует роль "user". Добавьте её в таблицу roles.',
			)

		const hash = await bcrypt.hash(password, 10)
		const inserted = await query(
			`INSERT INTO users (role_id, login, password_hash)
       VALUES ($1, $2, $3)
       RETURNING id, login`,
			[roleRes.rows[0].id, login, hash],
		)

		const user = { ...inserted.rows[0], role: ROLES.USER }
		res.status(201).json({ token: signToken(user), user })
	}),
)

/** POST /api/auth/login — авторизация */
router.post(
	'/login',
	authLimiter,
	asyncHandler(async (req, res) => {
		const login = cleanStr(req.body.login, 120).toLowerCase()
		const password = String(req.body.password ?? '')
		if (!login || !password) throw httpError(400, 'Введите логин и пароль')

		const { rows } = await query(
			'SELECT u.id, u.login, u.password_hash, r.name AS role FROM users u JOIN roles r ON r.id = u.role_id WHERE u.login = $1',
			[login],
		)
		const account = rows[0]
		const ok = account
			? await bcrypt.compare(password, account.password_hash)
			: false
		if (!ok) throw httpError(401, 'Неверный логин или пароль')

		const user = {
			id: account.id,
			login: account.login,
			role: account.role,
		}
		res.json({ token: signToken(user), user })
	}),
)

/** GET /api/auth/me */
router.get('/me', authRequired, (req, res) => {
	res.json({ user: req.user })
})

export default router
