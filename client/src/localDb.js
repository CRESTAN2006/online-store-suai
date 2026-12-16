// Простая синхронная хеш-функция (имитация bcrypt для localStorage)
function hashPassword(str) {
	let h1 = 0xdeadbeef ^ str.length,
		h2 = 0x41c6ce57 ^ str.length
	for (let i = 0, ch; i < str.length; i++) {
		ch = str.charCodeAt(i)
		h1 = Math.imul(h1 ^ ch, 2654435761)
		h2 = Math.imul(h2 ^ ch, 1597334677)
	}
	h1 =
		Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^
		Math.imul(h2 ^ (h2 >>> 13), 3266489909)
	h2 =
		Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^
		Math.imul(h1 ^ (h1 >>> 13), 3266489909)
	return 'h$' + (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(16)
}

const KEYS = {
	roles: 'tz_roles',
	users: 'tz_users',
	products: 'tz_products',
	orders: 'tz_orders',
	orderItems: 'tz_order_items',
	cart: 'tz_cart',
	session: 'tz_session',
}

function read(key, fallback = []) {
	try {
		const raw = localStorage.getItem(key)
		return raw ? JSON.parse(raw) : fallback
	} catch {
		return fallback
	}
}

function write(key, value) {
	localStorage.setItem(key, JSON.stringify(value))
}

export const STATUS_MATRIX = {
	new: ['processing', 'cancelled'],
	processing: ['shipped', 'cancelled'],
	shipped: ['completed'],
	completed: [],
	cancelled: [],
}

export const STATUS_LABELS = {
	new: 'Новый',
	processing: 'В обработке',
	shipped: 'Отправлен',
	completed: 'Выполнен',
	cancelled: 'Отменён',
}

export function initDb(force = false) {
	if (!force && localStorage.getItem(KEYS.roles)) return

	write(KEYS.roles, [
		{ id: 1, name: 'admin' },
		{ id: 2, name: 'user' },
	])

	write(KEYS.users, [
		{
			id: 1,
			login: 'admin',
			password_hash: hashPassword('admin123'),
			role_id: 1,
		},
		{
			id: 2,
			login: 'student',
			password_hash: hashPassword('123456'),
			role_id: 2,
		},
	])

	write(KEYS.products, [
		{ id: 1, name: 'Смартфон TechPhone X', price: 49990, stock: 12 },
		{ id: 2, name: 'Ноутбук TechBook Pro 14', price: 89990, stock: 7 },
		{ id: 3, name: 'Наушники SoundMax', price: 12990, stock: 25 },
		{ id: 4, name: 'Смарт-часы Pulse S2', price: 18990, stock: 15 },
		{ id: 5, name: 'Powerbank 20000 mAh', price: 3490, stock: 40 },
		{ id: 6, name: 'Клавиатура Mechanic K1', price: 7490, stock: 18 },
		{ id: 7, name: 'Мышь Wireless M3', price: 2490, stock: 30 },
		{ id: 8, name: 'Монитор View 27"', price: 27990, stock: 6 },
		{ id: 9, name: 'Колонка BoomBox', price: 5990, stock: 20 },
		{ id: 10, name: 'Веб-камера HD C1', price: 4990, stock: 14 },
	])

	write(KEYS.orders, [])
	write(KEYS.orderItems, [])
}

// --- AUTH ---
export function login(loginStr, password) {
	const users = read(KEYS.users)
	const user = users.find(
		u => u.login.toLowerCase() === loginStr.trim().toLowerCase(),
	)
	if (!user || user.password_hash !== hashPassword(password)) {
		throw new Error('Неверный логин или пароль')
	}
	const roles = read(KEYS.roles)
	const role = roles.find(r => r.id === user.role_id)
	const session = {
		id: user.id,
		login: user.login,
		role: role ? role.name : 'user',
	}
	write(KEYS.session, session)
	return session
}

export function register(loginStr, password) {
	const cleanLogin = loginStr.trim()
	if (cleanLogin.length < 3)
		throw new Error('Логин должен быть не короче 3 символов')
	if (password.length < 6)
		throw new Error('Пароль должен быть не короче 6 символов')

	const users = read(KEYS.users)
	if (users.some(u => u.login.toLowerCase() === cleanLogin.toLowerCase())) {
		throw new Error('Пользователь с таким логином уже зарегистрирован')
	}
	const newUser = {
		id: users.length ? Math.max(...users.map(u => u.id)) + 1 : 1,
		login: cleanLogin,
		password_hash: hashPassword(password),
		role_id: 2,
	}
	users.push(newUser)
	write(KEYS.users, users)
	return login(cleanLogin, password)
}

export function getSession() {
	return read(KEYS.session, null)
}

export function logout() {
	localStorage.removeItem(KEYS.session)
}

// --- PRODUCTS ---
export function getProducts() {
	return read(KEYS.products)
}

export function saveProduct(product) {
	const products = read(KEYS.products)
	if (!product.name?.trim()) throw new Error('Укажите название товара')
	if (Number(product.price) <= 0) throw new Error('Цена должна быть больше 0')
	if (Number(product.stock) < 0)
		throw new Error('Остаток не может быть отрицательным')

	if (product.id) {
		const idx = products.findIndex(p => p.id === product.id)
		if (idx === -1) throw new Error('Товар не найден')
		products[idx] = {
			...products[idx],
			name: product.name.trim(),
			price: Number(product.price),
			stock: Number(product.stock),
		}
	} else {
		products.push({
			id: products.length ? Math.max(...products.map(p => p.id)) + 1 : 1,
			name: product.name.trim(),
			price: Number(product.price),
			stock: Number(product.stock),
		})
	}
	write(KEYS.products, products)
}

export function deleteProduct(id) {
	const products = read(KEYS.products).filter(p => p.id !== id)
	write(KEYS.products, products)
}

// --- CART (клиентская корзина) ---
export function getCart() {
	return read(KEYS.cart)
}

export function saveCart(cart) {
	write(KEYS.cart, cart)
}

// --- ORDERS ---
export function createOrder(userId, cart, address) {
	if (!cart.length) throw new Error('Корзина пуста')
	if (!address.trim()) throw new Error('Укажите адрес доставки')

	const products = read(KEYS.products)
	const orders = read(KEYS.orders)
	const orderItems = read(KEYS.orderItems)

	// Проверка остатков
	const merged = {}
	for (const item of cart) {
		merged[item.id] = (merged[item.id] || 0) + item.quantity
	}

	let total = 0
	const preparedItems = []

	for (const [prodIdStr, qty] of Object.entries(merged)) {
		const prodId = Number(prodIdStr)
		const prod = products.find(p => p.id === prodId)
		if (!prod) throw new Error('Товар не найден в каталоге')
		if (prod.stock < qty) {
			throw new Error(
				`Недостаточно товара «${prod.name}» на складе (осталось ${prod.stock})`,
			)
		}
		total += prod.price * qty
		preparedItems.push({
			product_id: prod.id,
			quantity: qty,
			price: prod.price,
		})
	}

	// Уменьшаем остатки
	for (const pi of preparedItems) {
		const prod = products.find(p => p.id === pi.product_id)
		prod.stock -= pi.quantity
	}
	write(KEYS.products, products)

	const orderId = orders.length ? Math.max(...orders.map(o => o.id)) + 1 : 1
	const newOrder = {
		id: orderId,
		user_id: userId,
		status: 'new',
		total_price: total,
		address: address.trim(),
		created_at: new Date().toISOString(),
	}
	orders.push(newOrder)
	write(KEYS.orders, orders)

	let maxItemId = orderItems.length ? Math.max(...orderItems.map(i => i.id)) : 0
	for (const pi of preparedItems) {
		maxItemId += 1
		orderItems.push({
			id: maxItemId,
			order_id: orderId,
			product_id: pi.product_id,
			quantity: pi.quantity,
			price: pi.price,
		})
	}
	write(KEYS.orderItems, orderItems)
	saveCart([])
	return newOrder
}

export function getOrdersForUser(user) {
	const orders = read(KEYS.orders)
	const users = read(KEYS.users)
	const products = read(KEYS.products)
	const items = read(KEYS.orderItems)

	const list =
		user.role === 'admin' ? orders : orders.filter(o => o.user_id === user.id)

	return list
		.slice()
		.sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
		.map(o => {
			const owner = users.find(u => u.id === o.user_id)
			const oItems = items
				.filter(i => i.order_id === o.id)
				.map(i => {
					const p = products.find(pr => pr.id === i.product_id)
					return {
						...i,
						name: p ? p.name : 'Товар удалён',
					}
				})
			return {
				...o,
				user_login: owner ? owner.login : 'Неизвестно',
				items: oItems,
			}
		})
}

export function changeOrderStatus(orderId, newStatus) {
	const orders = read(KEYS.orders)
	const order = orders.find(o => o.id === orderId)
	if (!order) throw new Error('Заказ не найден')

	const allowed = STATUS_MATRIX[order.status] || []
	if (!allowed.includes(newStatus)) {
		throw new Error(
			`Переход «${STATUS_LABELS[order.status]}» → «${STATUS_LABELS[newStatus]}» запрещён`,
		)
	}

	if (newStatus === 'cancelled') {
		const orderItems = read(KEYS.orderItems).filter(i => i.order_id === orderId)
		const products = read(KEYS.products)
		for (const item of orderItems) {
			const prod = products.find(p => p.id === item.product_id)
			if (prod) prod.stock += item.quantity
		}
		write(KEYS.products, products)
	}

	order.status = newStatus
	write(KEYS.orders, orders)
	return order
}

// --- USERS (ADMIN) ---
export function getUsers() {
	const users = read(KEYS.users)
	const roles = read(KEYS.roles)
	return users.map(u => {
		const r = roles.find(x => x.id === u.role_id)
		return {
			id: u.id,
			login: u.login,
			role_id: u.role_id,
			role: r ? r.name : 'user',
		}
	})
}

export function updateUserRole(userId, roleId) {
	const users = read(KEYS.users)
	const user = users.find(u => u.id === userId)
	if (!user) throw new Error('Пользователь не найден')
	user.role_id = Number(roleId)
	write(KEYS.users, users)
}

export function deleteUser(userId) {
	const users = read(KEYS.users)
	const session = getSession()
	if (session && session.id === userId)
		throw new Error('Нельзя удалить самого себя')
	write(
		KEYS.users,
		users.filter(u => u.id !== userId),
	)
}

// --- REPORT CSV ---
export function exportProductsCsv() {
	const products = getProducts()
	const rows = [
		['ID', 'Название', 'Цена', 'Остаток'],
		...products.map(p => [
			p.id,
			`"${p.name.replace(/"/g, '""')}"`,
			p.price,
			p.stock,
		]),
	]
	const csv = '\uFEFF' + rows.map(r => r.join(';')).join('\n')
	const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
	const url = URL.createObjectURL(blob)
	const a = document.createElement('a')
	a.href = url
	a.download = 'products_report.csv'
	a.click()
	URL.revokeObjectURL(url)
}
