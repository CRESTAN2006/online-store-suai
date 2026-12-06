import { useCallback, useEffect, useState } from 'react'
import { useDispatch } from 'react-redux'
import api, { getErrorMessage } from '../api/client'
import Modal from '../components/Modal'
import { showToast } from '../store/uiSlice'
import {
	formatDate,
	formatMoney,
	NEXT_STATUSES,
	ORDER_STATUS_LABELS,
} from '../utils/format'

export default function AdminOrders() {
	const dispatch = useDispatch()
	const [orders, setOrders] = useState([])
	const [filter, setFilter] = useState('')
	const [loading, setLoading] = useState(true)
	const [detail, setDetail] = useState(null)

	const load = useCallback(async () => {
		setLoading(true)
		try {
			const { data } = await api.get('/orders', {
				params: filter ? { status: filter } : {},
			})
			setOrders(data.orders)
		} catch (e) {
			dispatch(showToast({ message: getErrorMessage(e), type: 'error' }))
		} finally {
			setLoading(false)
		}
	}, [filter, dispatch])

	useEffect(() => {
		load()
	}, [load])

	const changeStatus = async (order, status) => {
		if (!status) return
		try {
			await api.patch(`/orders/${order.id}/status`, { status })
			dispatch(
				showToast({
					message: `Заказ №${order.id}: ${ORDER_STATUS_LABELS[status]}`,
				}),
			)
			await load()
		} catch (e) {
			dispatch(showToast({ message: getErrorMessage(e), type: 'error' }))
		}
	}

	const openDetail = async id => {
		try {
			const { data } = await api.get(`/orders/${id}`)
			setDetail(data.order)
		} catch (e) {
			dispatch(showToast({ message: getErrorMessage(e), type: 'error' }))
		}
	}

	return (
		<div>
			<div className='toolbar'>
				<select
					className='select'
					value={filter}
					onChange={e => setFilter(e.target.value)}
				>
					<option value=''>Все статусы</option>
					{Object.entries(ORDER_STATUS_LABELS).map(([k, v]) => (
						<option key={k} value={k}>
							{v}
						</option>
					))}
				</select>
				<button className='btn btn--ghost btn--sm' onClick={load}>
					Обновить
				</button>
			</div>

			{loading ? (
				<p className='empty'>Загрузка…</p>
			) : orders.length === 0 ? (
				<p className='empty'>Заказы не найдены.</p>
			) : (
				<div className='table-wrap'>
					<table className='table'>
						<thead>
							<tr>
								<th>№</th>
								<th>Дата</th>
								<th>Клиент</th>
								<th>Позиций</th>
								<th>Сумма</th>
								<th>Статус</th>
								<th>Действия</th>
							</tr>
						</thead>
						<tbody>
							{orders.map(o => (
								<tr key={o.id}>
									<td>#{o.id}</td>
									<td>{formatDate(o.created_at)}</td>
									<td>{o.login}</td>
									<td>{o.items_count} шт.</td>
									<td>{formatMoney(o.total)}</td>
									<td>
										<span className={`status status--${o.status}`}>
											{ORDER_STATUS_LABELS[o.status]}
										</span>
									</td>
									<td className='row'>
										<select
											className='select select--sm'
											value=''
											onChange={e => changeStatus(o, e.target.value)}
											disabled={NEXT_STATUSES[o.status].length === 0}
										>
											<option value=''>Сменить…</option>
											{NEXT_STATUSES[o.status].map(s => (
												<option key={s} value={s}>
													{ORDER_STATUS_LABELS[s]}
												</option>
											))}
										</select>
										<button
											className='btn btn--outline btn--sm'
											onClick={() => openDetail(o.id)}
										>
											Состав
										</button>
									</td>
								</tr>
							))}
						</tbody>
					</table>
				</div>
			)}

			<Modal
				open={Boolean(detail)}
				title={detail ? `Заказ №${detail.id}` : ''}
				onClose={() => setDetail(null)}
				wide
			>
				{detail && (
					<div className='print-area'>
						<p>
							<b>Клиент:</b> {detail.login}
						</p>
						<p>
							<b>Дата:</b> {formatDate(detail.date)} · <b>Статус:</b>{' '}
							{ORDER_STATUS_LABELS[detail.status]}
						</p>
						<p>
							<b>Адрес доставки:</b> {detail.address || '—'}
						</p>
						<p>
							<b>Комментарий:</b> {detail.comment || '—'}
						</p>
						<div className='table-wrap'>
							<table className='table'>
								<thead>
									<tr>
										<th>Товар</th>
										<th>Цена</th>
										<th>Кол-во</th>
										<th>Сумма</th>
									</tr>
								</thead>
								<tbody>
									{detail.items.map(i => (
										<tr key={i.id}>
											<td>{i.product_name}</td>
											<td>{formatMoney(i.price)}</td>
											<td>{i.quantity}</td>
											<td>{formatMoney(i.price * i.quantity)}</td>
										</tr>
									))}
								</tbody>
								<tfoot>
									<tr>
										<td colSpan={3}>
											<b>Итого</b>
										</td>
										<td>
											<b>{formatMoney(detail.total)}</b>
										</td>
									</tr>
								</tfoot>
							</table>
						</div>
						<button
							className='btn btn--outline btn--sm no-print'
							onClick={() => window.print()}
						>
							Печать
						</button>
					</div>
				)}
			</Modal>
		</div>
	)
}
