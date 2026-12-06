import pg from 'pg'
import { env } from './env.js'

const { Pool, types } = pg

// NUMERIC(1700) по умолчанию приходит строкой — приводим к числу,
// чтобы цены и суммы корректно считались на клиенте.
types.setTypeParser(1700, value => (value === null ? null : parseFloat(value)))

export const pool = new Pool(
	env.databaseUrl
		? { connectionString: env.databaseUrl, max: 10, idleTimeoutMillis: 30000 }
		: { ...env.db, max: 10, idleTimeoutMillis: 30000 },
)

pool.on('error', err => {
	console.error('[DB] Ошибка пула соединений:', err.message)
})

/** Выполнение параметризованного запроса (защита от SQL-инъекций). */
export const query = (text, params) => pool.query(text, params)

/** Соединение из пула — для транзакций. */
export const getConnection = () => pool.connect()
