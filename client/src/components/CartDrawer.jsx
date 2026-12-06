import { useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { useNavigate } from 'react-router-dom'
import {
	checkout,
	removeItem,
	setQuantity,
	selectCartTotal,
} from '../store/cartSlice'
import { openAuth, showToast, toggleCart } from '../store/uiSlice'
import { formatMoney } from '../utils/format'

export default function CartDrawer() {
	const open = useSelector(s => s.ui.cartOpen)
	const { items, submitting } = useSelector(s => s.cart)
	const total = useSelector(selectCartTotal)
	const user = useSelector(s => s.auth.user)
	const dispatch = useDispatch()
	const navigate = useNavigate()
	const [address, setAddress] = useState('')
	const [comment, setComment] = useState('')
	const [error, setError] = useState('')

	useEffect(() => {
		if (!open) setError('')
	}, [open])
	useEffect(() => {
		document.body.style.overflow = open ? 'hidden' : ''
	}, [open])

	const close = () => dispatch(toggleCart(false))

	const submit = async e => {
		e.preventDefault()
		setError('')
		if (!user) {
			close()
			dispatch(openAuth('login'))
			dispatch(
				showToast({
					message: 'Для оформления заказа войдите в систему',
					type: 'error',
				}),
			)
			return
		}
		if (user.role !== 'user') {
			setError('Заказ оформляется под учётной записью клиента (роль user).')
			return
		}
		try {
			const order = await dispatch(
				checkout({
					items: items.map(i => ({ product_id: i.id, quantity: i.quantity })),
					address,
					comment,
				}),
			).unwrap()
			dispatch(
				showToast({
					message: `Заказ №${order.id} оформлен на сумму ${formatMoney(order.total)}`,
				}),
			)
			setAddress('')
			setComment('')
			close()
			navigate('/account')
		} catch (err) {
			setError(typeof err === 'string' ? err : 'Не удалось оформить заказ')
		}
	}

	if (!open) return null

	return (
		<div
			className='overlay'
			onMouseDown={e => e.target === e.currentTarget && close()}
		>
			<aside className='drawer'>
				<div className='drawer__head'>
					<h3>Корзина</h3>
					<button className='modal__close' onClick={close}>
						✕
					</button>
				</div>

				<div className='drawer__body'>
					{items.length === 0 && (
						<p className='empty'>Корзина пуста. Добавьте товары из каталога.</p>
					)}

					{items.map(item => (
						<div className='cart-item' key={item.id}>
							<div className='cart-item__info'>
								<div className='cart-item__name'>{item.name}</div>
								<div className='muted'>
									{formatMoney(item.price)} · в наличии {item.stock} шт.
								</div>
							</div>
							<div className='qty'>
								<button
									onClick={() =>
										dispatch(
											setQuantity({ id: item.id, quantity: item.quantity - 1 }),
										)
									}
								>
									−
								</button>
								<span>{item.quantity}</span>
								<button
									onClick={() =>
										dispatch(
											setQuantity({ id: item.id, quantity: item.quantity + 1 }),
										)
									}
								>
									+
								</button>
							</div>
							<div className='cart-item__sum'>
								{formatMoney(item.price * item.quantity)}
							</div>
							<button
								className='modal__close'
								onClick={() => dispatch(removeItem(item.id))}
								title='Удалить'
							>
								🗑
							</button>
						</div>
					))}
				</div>

				<form className='drawer__foot' onSubmit={submit}>
					<div className='row between'>
						<span>Итого:</span>
						<strong className='price'>{formatMoney(total)}</strong>
					</div>

					{items.length > 0 && (
						<>
							<label className='label'>
								Адрес доставки *
								<input
									className='input'
									value={address}
									onChange={e => setAddress(e.target.value)}
									required
									minLength={5}
									maxLength={255}
									placeholder='г. Москва, ул. Ленина, д. 1, кв. 2'
								/>
							</label>
							<label className='label'>
								Комментарий к заказу
								<textarea
									className='input'
									rows={2}
									value={comment}
									maxLength={1000}
									onChange={e => setComment(e.target.value)}
									placeholder='Например: позвонить за час'
								/>
							</label>
						</>
					)}

					{error && <div className='alert alert--error'>{error}</div>}

					<button
						className='btn btn--primary btn--block'
						disabled={!items.length || submitting}
					>
						{submitting ? 'Оформление…' : 'Оформить заказ'}
					</button>
				</form>
			</aside>
		</div>
	)
}
