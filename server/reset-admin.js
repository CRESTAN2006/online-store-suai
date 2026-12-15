import bcrypt from 'bcryptjs'
import { query, pool } from './src/config/db.js'
;(async () => {
	try {
		// 1. Генерируем хеши паролей
		const adminHash = await bcrypt.hash('Admin123!', 10)
		const userHash = await bcrypt.hash('User123!', 10)

		console.log('Хеши сгенерированы.')

		// 2. Убеждаемся, что роли существуют
		await query(
			"INSERT INTO roles (name) VALUES ('admin'), ('user') ON CONFLICT (name) DO NOTHING",
		)

		const adminRole = (await query("SELECT id FROM roles WHERE name = 'admin'"))
			.rows[0].id
		const userRole = (await query("SELECT id FROM roles WHERE name = 'user'"))
			.rows[0].id

		// 3. Удаляем старых пользователей (если есть)
		await query("DELETE FROM users WHERE login IN ('admin', 'user')")
		console.log('Старые пользователи удалены.')

		// 4. Создаём новых
		await query(
			'INSERT INTO users (role_id, login, password_hash) VALUES ($1, $2, $3)',
			[adminRole, 'admin', adminHash],
		)
		await query(
			'INSERT INTO users (role_id, login, password_hash) VALUES ($1, $2, $3)',
			[userRole, 'user', userHash],
		)

		console.log('✅ Готово!')
		console.log('Администратор: admin / Admin123!')
		console.log('Клиент: user / User123!')
	} catch (err) {
		console.error('❌ Ошибка:', err.message)
	} finally {
		await pool.end()
	}
})()
