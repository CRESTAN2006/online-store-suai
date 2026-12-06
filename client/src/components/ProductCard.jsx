import { useDispatch, useSelector } from 'react-redux'
import { addItem } from '../store/cartSlice'
import { showToast, toggleCart } from '../store/uiSlice'
import { formatMoney } from '../utils/format'

export default function ProductCard({ product }) {
	const dispatch = useDispatch()
	const inCart = useSelector(
		s => s.cart.items.find(i => i.id === product.id)?.quantity || 0,
	)
	const available = product.stock - inCart

	const onAdd = () => {
		dispatch(addItem(product))
		dispatch(showToast({ message: `«${product.name}» добавлен в корзину` }))
	}

	return (
		<article className='card'>
			<div className='card__img'>
				<span>{product.name.slice(0, 2).toUpperCase()}</span>
			</div>
			<div className='card__body'>
				<h3 className='card__title'>{product.name}</h3>
				<div className={`stock ${product.stock === 0 ? 'stock--out' : ''}`}>
					{product.stock === 0
						? 'Нет в наличии'
						: `В наличии: ${product.stock} шт.`}
				</div>
				<div className='card__foot'>
					<span className='price'>{formatMoney(product.price)}</span>
					{product.stock === 0 ? (
						<button className='btn btn--outline btn--sm' disabled>
							Нет товара
						</button>
					) : available <= 0 ? (
						<button
							className='btn btn--outline btn--sm'
							onClick={() => dispatch(toggleCart(true))}
						>
							В корзине ({inCart})
						</button>
					) : (
						<button className='btn btn--primary btn--sm' onClick={onAdd}>
							В корзину{inCart ? ` (${inCart})` : ''}
						</button>
					)}
				</div>
			</div>
		</article>
	)
}
