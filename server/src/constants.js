export const ROLES = { ADMIN: 'admin', USER: 'user' }

export const ORDER_STATUSES = [
	'new',
	'processing',
	'shipped',
	'completed',
	'cancelled',
]

// Разрешённые переходы статусов заказа (бизнес-правило обработки заказа)
export const STATUS_TRANSITIONS = {
	new: ['processing', 'cancelled'],
	processing: ['shipped', 'cancelled'],
	shipped: ['completed'],
	completed: [],
	cancelled: [],
}
