import { Router } from 'express'
import { query } from '../config/db.js'
import { asyncHandler } from '../utils/errors.js'
import { authRequired, requireRole } from '../middleware/auth.js'
import { ROLES } from '../constants.js'

const router = Router()
router.use(authRequired, requireRole(ROLES.ADMIN))

/** GET /api/reports/products-stock */
router.get(
	'/products-stock',
	asyncHandler(async (req, res) => {
		const { rows } = await query(
			`SELECT id, name, price, stock, ROUND(price * stock, 2) AS stock_sum
         FROM products ORDER BY name`,
		)
		const totalSum = rows.reduce((sum, r) => sum + Number(r.stock_sum || 0), 0)
		res.json({ products: rows, total_sum: Math.round(totalSum * 100) / 100 })
	}),
)

/** GET /api/reports/products-stock.csv */
router.get(
	'/products-stock.csv',
	asyncHandler(async (req, res) => {
		const { rows } = await query(
			'SELECT id, name, price, stock, ROUND(price * stock, 2) AS stock_sum FROM products ORDER BY name',
		)
		const esc = v => `"${String(v).replace(/"/g, '""')}"`
		const lines = [
			['Код', 'Наименование', 'Цена', 'Остаток', 'Сумма остатка']
				.map(esc)
				.join(';'),
			...rows.map(r =>
				[r.id, r.name, r.price, r.stock, r.stock_sum].map(esc).join(';'),
			),
		]
		const csv = '\uFEFF' + lines.join('\r\n')
		res.setHeader('Content-Type', 'text/csv; charset=utf-8')
		res.setHeader(
			'Content-Disposition',
			'attachment; filename="products-stock.csv"',
		)
		res.send(csv)
	}),
)

export default router
