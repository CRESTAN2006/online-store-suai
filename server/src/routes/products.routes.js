import { Router } from 'express'
import { query } from '../config/db.js'
import { asyncHandler, httpError } from '../utils/errors.js'
import { authRequired, requireRole } from '../middleware/auth.js'
import { cleanStr, parseId, parsePrice, parseStock } from '../utils/validate.js'
import { ROLES } from '../constants.js'

const router = Router()

const SORT_MAP = {
	new: 'id DESC',
	name: 'name ASC',
	price_asc: 'price ASC',
	price_desc: 'price DESC',
}

/** GET /api/products — каталог */
router.get(
	'/',
	asyncHandler(async (req, res) => {
		const search = cleanStr(req.query.search, 100)
		const sort = SORT_MAP[req.query.sort] ? req.query.sort : 'new'
		const onlyAvailable = req.query.available === 'true'

		const conditions = []
		const params = []
		if (search) {
			params.push(`%${search}%`)
			conditions.push(`name ILIKE $${params.length}`)
		}
		if (onlyAvailable) conditions.push('stock > 0')

		const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : ''
		const { rows } = await query(
			`SELECT * FROM products ${where} ORDER BY ${SORT_MAP[sort]}`,
			params,
		)
		res.json({ products: rows })
	}),
)

/** GET /api/products/:id */
router.get(
	'/:id',
	asyncHandler(async (req, res) => {
		const id = parseId(req.params.id)
		const { rows } = await query('SELECT * FROM products WHERE id = $1', [id])
		if (!rows.length) throw httpError(404, 'Товар не найден')
		res.json({ product: rows[0] })
	}),
)

const readProductBody = body => {
	const name = cleanStr(body.name, 200)
	if (name.length < 2)
		throw httpError(400, 'Название товара должно содержать не менее 2 символов')
	return {
		name,
		price: parsePrice(body.price),
		stock: parseStock(body.stock),
	}
}

/** POST /api/products */
router.post(
	'/',
	authRequired,
	requireRole(ROLES.ADMIN),
	asyncHandler(async (req, res) => {
		const p = readProductBody(req.body)
		const { rows } = await query(
			`INSERT INTO products (name, price, stock)
       VALUES ($1, $2, $3) RETURNING *`,
			[p.name, p.price, p.stock],
		)
		res.status(201).json({ product: rows[0] })
	}),
)

/** PATCH /api/products/:id */
router.patch(
	'/:id',
	authRequired,
	requireRole(ROLES.ADMIN),
	asyncHandler(async (req, res) => {
		const id = parseId(req.params.id)
		const p = readProductBody(req.body)
		const { rows } = await query(
			`UPDATE products SET name=$1, price=$2, stock=$3
       WHERE id=$4 RETURNING *`,
			[p.name, p.price, p.stock, id],
		)
		if (!rows.length) throw httpError(404, 'Товар не найден')
		res.json({ product: rows[0] })
	}),
)

/** DELETE /api/products/:id */
router.delete(
	'/:id',
	authRequired,
	requireRole(ROLES.ADMIN),
	asyncHandler(async (req, res) => {
		const id = parseId(req.params.id)
		const { rowCount } = await query('DELETE FROM products WHERE id = $1', [id])
		if (!rowCount) throw httpError(404, 'Товар не найден')
		res.json({ message: 'Товар удалён', id })
	}),
)

export default router
