import { Router } from 'express'
import { query } from '../config/db.js'
import { asyncHandler, httpError } from '../utils/errors.js'
import { authRequired, requireRole } from '../middleware/auth.js'
import { cleanStr, parseId } from '../utils/validate.js'
import { ROLES } from '../constants.js'

const router = Router()

router.use(authRequired, requireRole(ROLES.ADMIN))

/** GET /api/users */
router.get(
	'/',
	asyncHandler(async (req, res) => {
		const { rows } = await query(
			`SELECT u.id, u.login, r.name AS role,
              COUNT(o.id)::int AS orders_count
         FROM users u
         JOIN roles r ON r.id = u.role_id
         LEFT JOIN orders o ON o.user_id = u.id
        GROUP BY u.id, r.name
        ORDER BY u.id`,
		)
		res.json({ users: rows })
	}),
)

const countAdmins = async () => {
	const { rows } = await query(
		"SELECT COUNT(*)::int AS count FROM users u JOIN roles r ON r.id = u.role_id WHERE r.name = 'admin'",
	)
	return rows[0].count
}

/** PATCH /api/users/:id/role */
router.patch(
	'/:id/role',
	asyncHandler(async (req, res) => {
		const id = parseId(req.params.id)
		const role = cleanStr(req.body.role, 20)
		if (![ROLES.ADMIN, ROLES.USER].includes(role))
			throw httpError(400, 'Допустимые роли: admin, user')
		if (id === req.user.id)
			throw httpError(400, 'Нельзя изменить собственную роль')

		const target = await query(
			'SELECT u.id, r.name AS role FROM users u JOIN roles r ON r.id = u.role_id WHERE u.id = $1',
			[id],
		)
		if (!target.rowCount) throw httpError(404, 'Пользователь не найден')
		if (
			target.rows[0].role === ROLES.ADMIN &&
			role === ROLES.USER &&
			(await countAdmins()) <= 1
		)
			throw httpError(
				409,
				'В системе должен остаться хотя бы один администратор',
			)

		const { rows } = await query(
			`UPDATE users SET role_id = (SELECT id FROM roles WHERE name = $1)
       WHERE id = $2
       RETURNING id, login`,
			[role, id],
		)
		res.json({ user: { ...rows[0], role } })
	}),
)

/** DELETE /api/users/:id */
router.delete(
	'/:id',
	asyncHandler(async (req, res) => {
		const id = parseId(req.params.id)
		if (id === req.user.id)
			throw httpError(400, 'Нельзя удалить собственную учётную запись')

		const target = await query(
			'SELECT u.id, r.name AS role FROM users u JOIN roles r ON r.id = u.role_id WHERE u.id = $1',
			[id],
		)
		if (!target.rowCount) throw httpError(404, 'Пользователь не найден')
		if (target.rows[0].role === ROLES.ADMIN && (await countAdmins()) <= 1)
			throw httpError(409, 'Нельзя удалить последнего администратора')

		await query('DELETE FROM users WHERE id = $1', [id])
		res.json({ message: 'Пользователь удалён', id })
	}),
)

export default router
