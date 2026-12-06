import bcrypt from 'bcryptjs'
import { query, pool } from './src/config/db.js'
;(async () => {
	try {
		// 1. Генерируем хеш пароля
		const password = 'Admin123!'
		const hash = await bcrypt.hash(password, 10)
		console.log('Сгенерирован хеш:', hash)

		// 2. Проверяем, что роли существуют
		await query(
			"INSERT INTO roles (name) VALUES ('admin'), ('user') ON CONFLICT (name) DO NOTHING",
		)
		const adminRole = (await query("SELECT id FROM roles WHERE name = 'admin'"))
			.rows[0].id

		// 3. Удаляем старого админа (если есть)
		await query("DELETE FROM users WHERE login = 'admin'")
		console.log('Старый админ удалён.')

		// 4. Создаём нового админа
		await query(
			'INSERT INTO users (role_id, login, password_hash) VALUES ($1, $2, $3)',
			[adminRole, 'admin', hash],
		)
		console.log('✅ Администратор создан: admin / Admin123!')

		// 5. Проверяем, что пользователь есть
		const { rows } = await query(
			'SELECT id, login, role_id FROM users WHERE login = $1',
			['admin'],
		)
		console.log('Пользователь в БД:', rows)
	} catch (err) {
		console.error('❌ Ошибка:', err.message)
	} finally {
		await pool.end()
	}
})()
