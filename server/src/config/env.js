import dotenv from 'dotenv'

dotenv.config()

export const env = {
	port: Number(process.env.PORT || 5000),
	jwtSecret: process.env.JWT_SECRET || 'dev-secret-change-me',
	jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
	corsOrigin: process.env.CORS_ORIGIN || '*',
	databaseUrl: process.env.DATABASE_URL || '',
	db: {
		host: process.env.DB_HOST || 'localhost',
		port: Number(process.env.DB_PORT || 5432),
		database: process.env.DB_NAME || 'internet_shop',
		user: process.env.DB_USER || 'postgres',
		password: process.env.DB_PASSWORD || 'postgres',
	},
}
