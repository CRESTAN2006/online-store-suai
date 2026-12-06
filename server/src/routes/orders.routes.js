import { Router } from 'express'
import { query, getConnection } from '../config/db.js'
import { asyncHandler, httpError } from '../utils/errors.js'
import { authRequired, requireRole } from '../middleware/auth.js'
import { parseId, round2 } from '../utils/validate.js'
import { ORDER_STATUSES, STATUS_TRANSITIONS, ROLES } from '../constants.js'

const router = Router()

const loadOrderItems = async (orderId, executor = { query }) => {
	const { rows } = await executor.query(
		`SELECT oi.id, oi.product_id, oi.quantity, oi.price, p.name AS product_name
       FROM order_items oi
       LEFT JOIN products p ON p.id = oi.product_id
      WHERE oi.order_id = $1
      ORDER BY oi.id`,
		[orderId],
	)
	return rows
}

/** POST /api/orders — оформление заказа */
router.post(
	'/',
	authRequired,
	asyncHandler(async (req, res) => {
		if (req.user.role !== ROLES.USER)
			throw httpError(403, 'Заказ может оформить только клиент')

		const rawItems = Array.isArray(req.body.items) ? req.body.items : []
		if (!rawItems.length) throw httpError(400, 'Корзина пуста')

		const merged = new Map()
		for (const item of rawItems) {
			const productId = Number(item.product_id)
			const quantity = Number(item.quantity)
			if (!Number.isInteger(productId) || productId <= 0)
				throw httpError(400, 'Некорректный товар в корзине')
			if (!Number.isInteger(quantity) || quantity < 1 || quantity > 100)
				throw httpError(400, 'Количество товара должно быть от 1 до 100')
			merged.set(productId, (merged.get(productId) || 0) + quantity)
		}
		const ids = [...merged.keys()]

		const client = await getConnection()
		try {
			await client.query('BEGIN')

			const { rows: products } = await client.query(
				'SELECT id, name, price, stock FROM products WHERE id = ANY($1::int[]) FOR UPDATE',
				[ids],
			)
			const byId = new Map(products.map(p => [p.id, p]))

			let total = 0
			for (const [id, quantity] of merged) {
				const product = byId.get(id)
				if (!product) throw httpError(404, `Товар с кодом ${id} не найден`)
				if (product.stock < quantity)
					throw httpError(
						409,
						`Товара «${product.name}» осталось ${product.stock} шт.`,
					)
				total += Number(product.price) * quantity
			}
			total = round2(total)

			const { rows: orderRows } = await client.query(
				`INSERT INTO orders (user_id, status, total_price)
         VALUES ($1, 'new', $2) RETURNING *`,
				[req.user.id, total],
			)
			const order = orderRows[0]

			for (const [id, quantity] of merged) {
				const product = byId.get(id)
				await client.query(
					`INSERT INTO order_items (order_id, product_id, quantity, price)
           VALUES ($1, $2, $3, $4)`,
					[order.id, product.id, quantity, product.price],
				)
				await client.query(
					'UPDATE products SET stock = stock - $1 WHERE id = $2',
					[quantity, id],
				)
			}

			await client.query('COMMIT')
			const items = await loadOrderItems(order.id)
			res.status(201).json({ order: { ...order, items } })
		} catch (err) {
			await client.query('ROLLBACK')
			throw err
		} finally {
			client.release()
		}
	}),
)

/** GET /api/orders/my */
router.get(
	'/my',
	authRequired,
	asyncHandler(async (req, res) => {
		const { rows } = await query(
			`SELECT o.*, COALESCE(SUM(oi.quantity), 0)::int AS items_count
         FROM orders o LEFT JOIN order_items oi ON oi.order_id = o.id
        WHERE o.user_id = $1
        GROUP BY o.id
        ORDER BY o.id DESC`,
			[req.user.id],
		)
		res.json({ orders: rows })
	}),
)

/** GET /api/orders — все заказы (admin) */
router.get(
	'/',
	authRequired,
	requireRole(ROLES.ADMIN),
	asyncHandler(async (req, res) => {
		const status = ORDER_STATUSES.includes(req.query.status)
			? req.query.status
			: null
		const params = []
		let where = ''
		if (status) {
			params.push(status)
			where = 'WHERE o.status = $1'
		}
		const { rows } = await query(
			`SELECT o.*, u.login, COALESCE(SUM(oi.quantity), 0)::int AS items_count
         FROM orders o
         JOIN users u ON u.id = o.user_id
         LEFT JOIN order_items oi ON oi.order_id = o.id
         ${where}
        GROUP BY o.id, u.login
        ORDER BY o.id DESC`,
			params,
		)
		res.json({ orders: rows })
	}),
)

/** GET /api/orders/:id */
router.get(
	'/:id',
	authRequired,
	asyncHandler(async (req, res) => {
		const id = parseId(req.params.id)
		const { rows } = await query(
			`SELECT o.*, u.login
         FROM orders o JOIN users u ON u.id = o.user_id
        WHERE o.id = $1`,
			[id],
		)
		const order = rows[0]
		if (!order) throw httpError(404, 'Заказ не найден')
		if (req.user.role !== ROLES.ADMIN && order.user_id !== req.user.id)
			throw httpError(403, 'Доступ к чужому заказу запрещён')

		order.items = await loadOrderItems(id)
		res.json({ order })
	}),
)

/** PATCH /api/orders/:id/status */
router.patch(
	'/:id/status',
	authRequired,
	requireRole(ROLES.ADMIN),
	asyncHandler(async (req, res) => {
		const id = parseId(req.params.id)
		const nextStatus = cleanStr(req.body.status, 20)
		if (!ORDER_STATUSES.includes(nextStatus))
			throw httpError(400, 'Недопустимый статус заказа')

		const client = await getConnection()
		try {
			await client.query('BEGIN')
			const { rows } = await client.query(
				'SELECT * FROM orders WHERE id = $1 FOR UPDATE',
				[id],
			)
			const order = rows[0]
			if (!order) throw httpError(404, 'Заказ не найден')

			if (order.status === nextStatus)
				throw httpError(400, 'Заказ уже имеет этот статус')
			if (!STATUS_TRANSITIONS[order.status].includes(nextStatus))
				throw httpError(
					409,
					`Переход «${order.status}» → «${nextStatus}» запрещён`,
				)

			if (nextStatus === 'cancelled') {
				const { rows: items } = await client.query(
					'SELECT product_id, quantity FROM order_items WHERE order_id = $1 AND product_id IS NOT NULL',
					[id],
				)
				for (const item of items) {
					await client.query(
						'UPDATE products SET stock = stock + $1 WHERE id = $2',
						[item.quantity, item.product_id],
					)
				}
			}

			const { rows: updated } = await client.query(
				'UPDATE orders SET status = $1 WHERE id = $2 RETURNING *',
				[nextStatus, id],
			)
			await client.query('COMMIT')
			res.json({ order: updated[0] })
		} catch (err) {
			await client.query('ROLLBACK')
			throw err
		} finally {
			client.release()
		}
	}),
)

function cleanStr(value, max = 255) {
	return typeof value === 'string' ? value.trim().slice(0, max) : ''
}

export default router
