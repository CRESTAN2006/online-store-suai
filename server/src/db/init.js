import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import bcrypt from 'bcryptjs'
import { pool, query } from '../config/db.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

const DEMO_PRODUCTS = [
	['Смартфон Nova X5 128 ГБ', 42990, 15],
	['Ноутбук ProBook Air 14', 89990, 7],
	['Наушники SoundWave Pro', 12490, 30],
	['Умные часы FitTime 3', 9990, 25],
	['Планшет TabPad 11', 34990, 10],
	['Клавиатура MechKey RGB', 6490, 40],
	['Мышь GlidePro Wireless', 4290, 50],
	['Монитор ViewLine 27 QHD', 27990, 12],
	['PowerBank 20000 мА·ч', 3990, 60],
	['Портативная колонка BoomBox', 7990, 0],
]

async function ensureUser(login, password, roleId) {
	const exists = await query('SELECT id FROM users WHERE login = $1', [login])
	if (exists.rowCount) {
		console.log(`= пользователь ${login} уже существует`)
		return
	}
	const hash = await bcrypt.hash(password, 10)
	await query(
		'INSERT INTO users (role_id, login, password_hash) VALUES ($1, $2, $3)',
		[roleId, login, hash],
	)
	console.log(`+ создан пользователь ${login} / пароль: ${password}`)
}

async function run() {
	console.log('Инициализация БД ИС-ИМ...')

	await query(
		"INSERT INTO roles (name) VALUES ('admin'), ('user') ON CONFLICT (name) DO NOTHING",
	)
	const adminRole = (await query("SELECT id FROM roles WHERE name = 'admin'"))
		.rows[0].id
	const userRole = (await query("SELECT id FROM roles WHERE name = 'user'"))
		.rows[0].id

	await ensureUser('admin', 'Admin123!', adminRole)
	await ensureUser('user', 'User123!', userRole)

	const { rows } = await query('SELECT COUNT(*)::int AS count FROM products')
	if (rows[0].count === 0) {
		for (const [name, price, stock] of DEMO_PRODUCTS) {
			await query(
				'INSERT INTO products (name, price, stock) VALUES ($1, $2, $3)',
				[name, price, stock],
			)
		}
		console.log(`+ добавлено демо-товаров: ${DEMO_PRODUCTS.length}`)
	} else {
		console.log('= товары уже есть в БД, демо-данные пропущены')
	}

	console.log('Готово.')
	await pool.end()
}

run().catch(async err => {
	console.error('Ошибка инициализации:', err.message)
	await pool.end()
	process.exit(1)
})
