import { httpError } from './errors.js'

export const cleanStr = (value, max = 255) =>
	typeof value === 'string' ? value.trim().slice(0, max) : ''

export const isEmail = value =>
	typeof value === 'string' &&
	/^[^\s@]+@[^\s@]+\.[A-Za-zА-Яа-я]{2,}$/.test(value)

export const parseId = value => {
	const id = Number(value)
	if (!Number.isInteger(id) || id <= 0)
		throw httpError(400, 'Некорректный идентификатор')
	return id
}

export const parsePrice = value => {
	const price = Number(value)
	if (!Number.isFinite(price) || price < 0)
		throw httpError(400, 'Цена должна быть неотрицательным числом')
	return Math.round(price * 100) / 100
}

export const parseStock = value => {
	const stock = Number(value)
	if (!Number.isInteger(stock) || stock < 0)
		throw httpError(400, 'Остаток должен быть целым числом ≥ 0')
	return stock
}

export const round2 = value => Math.round(value * 100) / 100
