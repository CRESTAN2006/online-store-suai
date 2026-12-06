export const formatMoney = value =>
	new Intl.NumberFormat('ru-RU', {
		style: 'currency',
		currency: 'RUB',
		maximumFractionDigits: 2,
	}).format(Number(value) || 0)

export const formatDate = value =>
	value
		? new Date(value).toLocaleString('ru-RU', {
				dateStyle: 'short',
				timeStyle: 'short',
			})
		: '—'

export const ORDER_STATUS_LABELS = {
	new: 'Новый',
	processing: 'В обработке',
	shipped: 'Отправлен',
	completed: 'Выполнен',
	cancelled: 'Отменён',
}

export const NEXT_STATUSES = {
	new: ['processing', 'cancelled'],
	processing: ['shipped', 'cancelled'],
	shipped: ['completed'],
	completed: [],
	cancelled: [],
}

export const downloadBlob = (data, filename) => {
	const url = URL.createObjectURL(
		new Blob([data], { type: 'text/csv;charset=utf-8' }),
	)
	const link = document.createElement('a')
	link.href = url
	link.download = filename
	document.body.appendChild(link)
	link.click()
	document.body.removeChild(link)
	URL.revokeObjectURL(url)
}
