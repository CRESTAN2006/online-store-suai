import { useEffect, useState } from 'react'
import { useSelector } from 'react-redux'
import api, { getErrorMessage } from '../api/client'
import Modal from '../components/Modal'
import { formatDate, formatMoney, ORDER_STATUS_LABELS } from '../utils/format'

export default function Account() {
	const user = useSelector(s => s.auth.user)
	const [orders, setOrders] = useState([])
	const [loading, setLoading] = useState(true)
	const [error, setError] = useState('')
	const [detail, setDetail] = useState(null)

	useEffect(() => {
		;(async () => {
			try {
				const { data } = await api.get('/orders/my')
				setOrders(data.orders)
			} catch (e) {
				setError(getErrorMessage(e))
			} finally {
				setLoading(false)
			}
		})()
	}, [])

	const openDetail = async id => {
		try {
			const { data } = await api.get(`/orders/${id}`)
			setDetail(data.order)
		} catch (e) {
			setError(getErrorMessage(e))
		}
	}

	return (
		<section className='section'>
			<div className='container'>
				<div className='section__head'>
					<h2 className='section__title'>Личный кабинет</h2>
					<p className='section__subtitle'>
						{user.login}
						{user.phone ? `· ${user.phone}` : ''}
					</p>
				</div>

				{error && <div className='alert alert--error'>{error}</div>}
				{loading ? (
					<p className='empty'>Загрузка заказов…</p>
				) : orders.length === 0 ? (
					<p className='empty'>
						У вас пока нет заказов. Перейдите в каталог и оформите первый заказ.
					</p>
				) : (
					<div className='table-wrap'>
						<table className='table'>
							<thead>
								<tr>
									<th>№</th>
									<th>Дата</th>
									<th>Позиций</th>
									<th>Сумма</th>
									<th>Статус</th>
									<th></th>
								</tr>
							</thead>
							<tbody>
								{orders.map(o => (
									<tr key={o.id}>
										<td>#{o.id}</td>
										<td>{formatDate(o.created_at)}</td>
										<td>{o.items_count} шт.</td>
										<td>{formatMoney(o.total)}</td>
										<td>
											<span className={`status status--${o.status}`}>
												{ORDER_STATUS_LABELS[o.status]}
											</span>
										</td>
										<td>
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
			</div>

			<Modal
				open={Boolean(detail)}
				title={detail ? `Заказ №${detail.id}` : ''}
				onClose={() => setDetail(null)}
				wide
			>
				{detail && (
					<div className='print-area'>
						<p className='muted'>
							Дата: {formatDate(detail.created_at)} · Статус:{' '}
							<span className={`status status--${detail.status}`}>
								{ORDER_STATUS_LABELS[detail.status]}
							</span>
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
							Печать заказа
						</button>
					</div>
				)}
			</Modal>
		</section>
	)
}
