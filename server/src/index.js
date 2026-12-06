import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import morgan from 'morgan'
import path from 'node:path'
import fs from 'node:fs'
import os from 'node:os'
import { fileURLToPath } from 'node:url'

import { env } from './config/env.js'
import { query } from './config/db.js'
import { notFound, errorHandler } from './middleware/error.js'
import authRoutes from './routes/auth.routes.js'
import productsRoutes from './routes/products.routes.js'
import ordersRoutes from './routes/orders.routes.js'
import usersRoutes from './routes/users.routes.js'
import reportsRoutes from './routes/reports.routes.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const app = express()

app.use(
	helmet({ contentSecurityPolicy: false, crossOriginEmbedderPolicy: false }),
)
app.use(
	cors({ origin: env.corsOrigin === '*' ? true : env.corsOrigin.split(',') }),
)
app.use(express.json({ limit: '1mb' }))
app.use(morgan('dev'))

app.get('/api/health', async (req, res) => {
	try {
		await query('SELECT 1')
		res.json({ status: 'ok', db: 'connected', time: new Date().toISOString() })
	} catch {
		res.status(503).json({ status: 'error', db: 'disconnected' })
	}
})

app.use('/api/auth', authRoutes)
app.use('/api/products', productsRoutes)
app.use('/api/orders', ordersRoutes)
app.use('/api/users', usersRoutes)
app.use('/api/reports', reportsRoutes)
app.use('/api', notFound)

// Раздача собранного клиента: сайт доступен в локальной сети по http://<IP>:PORT
const clientDist = path.resolve(__dirname, '../../client/dist')
if (fs.existsSync(clientDist)) {
	app.use(express.static(clientDist))
	app.get('*', (req, res) => res.sendFile(path.join(clientDist, 'index.html')))
} else {
	app.get('/', (req, res) =>
		res
			.status(200)
			.send(
				'API запущен. Соберите клиент: cd client && npm run build (или используйте npm run dev).',
			),
	)
}

app.use(errorHandler)

const lanAddresses = Object.values(os.networkInterfaces())
	.flat()
	.filter(i => i && i.family === 'IPv4' && !i.internal)
	.map(i => i.address)

app.listen(env.port, '0.0.0.0', () => {
	console.log(`\nИС «Интернет-магазин» (ИС-ИМ-2026) запущена:`)
	console.log(`  Локально:      http://localhost:${env.port}`)
	lanAddresses.forEach(ip =>
		console.log(
			`  Локальная сеть: http://${ip}:${env.port}  (открыть на смартфоне)`,
		),
	)
	console.log('')
})
