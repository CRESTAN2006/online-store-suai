import { useCallback, useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { useLocation } from 'react-router-dom'
import api, { getErrorMessage } from '../api/client'
import ProductCard from '../components/ProductCard'
import { openAuth, toggleCart } from '../store/uiSlice'

const FEATURES = [
	[
		'🚚',
		'Быстрая доставка',
		'Отправляем заказ в день оформления, доставка по городу — 1 день.',
	],
	[
		'🛡',
		'Гарантия 24 месяца',
		'Официальная гарантия производителя и собственный сервисный центр.',
	],
	[
		'💳',
		'Удобная оплата',
		'Оплата картой онлайн, наличными или по счёту для организаций.',
	],
	[
		'📱',
		'Заказ со смартфона',
		'Адаптивный сайт работает в локальной сети и на любом мобильном браузере.',
	],
]

const STEPS = [
	['1', 'Регистрация', 'Создайте учётную запись клиента за 30 секунд.'],
	['2', 'Выбор товара', 'Добавьте товары в корзину прямо из каталога.'],
	['3', 'Оформление', 'Укажите адрес доставки и подтвердите заказ.'],
	['4', 'Отслеживание', 'Следите за статусом заказа в личном кабинете.'],
]

export default function Landing() {
	const dispatch = useDispatch()
	const location = useLocation()
	const user = useSelector(s => s.auth.user)

	const [products, setProducts] = useState([])
	const [loading, setLoading] = useState(true)
	const [error, setError] = useState('')
	const [search, setSearch] = useState('')
	const [sort, setSort] = useState('new')
	const [available, setAvailable] = useState(false)

	const load = useCallback(async () => {
		setLoading(true)
		setError('')
		try {
			const { data } = await api.get('/products', {
				params: { search, sort, available },
			})
			setProducts(data.products)
		} catch (e) {
			setError(getErrorMessage(e))
		} finally {
			setLoading(false)
		}
	}, [search, sort, available])

	useEffect(() => {
		const timer = setTimeout(load, 300)
		return () => clearTimeout(timer)
	}, [load])

	useEffect(() => {
		const id = location.state?.scrollTo
		if (id)
			setTimeout(
				() =>
					document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' }),
				60,
			)
	}, [location.state])

	const scrollTo = id =>
		document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' })

	return (
		<>
			<section className='hero'>
				<div className='container hero__inner'>
					<div className='hero__content'>
						<span className='chip chip--light'>
							Работаем с 2014 года · 12 000+ заказов
						</span>
						<h1 className='hero__title'>
							Электроника, которая <span>работает на вас</span>
						</h1>
						<p className='hero__text'>
							Смартфоны, ноутбуки, аудио и аксессуары с официальной гарантией.
							Оформляйте заказ за 2 минуты — с компьютера или смартфона.
						</p>
						<div className='hero__actions'>
							<button
								className='btn btn--primary'
								onClick={() => scrollTo('catalog')}
							>
								Перейти в каталог
							</button>
							{user ? (
								<button
									className='btn btn--outline'
									onClick={() => dispatch(toggleCart(true))}
								>
									Открыть корзину
								</button>
							) : (
								<button
									className='btn btn--outline'
									onClick={() => dispatch(openAuth('register'))}
								>
									Создать аккаунт
								</button>
							)}
						</div>
						<div className='hero__stats'>
							<div className='stat'>
								<b>{products.length || '10'}+</b>
								<span>товаров в каталоге</span>
							</div>
							<div className='stat'>
								<b>24 мес.</b>
								<span>гарантия</span>
							</div>
							<div className='stat'>
								<b>1 день</b>
								<span>доставка</span>
							</div>
						</div>
					</div>
					<div className='hero__card'>
						<div className='hero__card-title'>Как оформить заказ</div>
						<ol>
							<li>Зарегистрируйтесь или войдите</li>
							<li>Добавьте товары в корзину</li>
							<li>Укажите адрес доставки</li>
							<li>Следите за статусом в кабинете</li>
						</ol>
						<div className='hero__card-note'>
							Заказ доступен только клиентам (роль user)
						</div>
					</div>
				</div>
			</section>

			<section className='section' id='features'>
				<div className='container'>
					<div className='section__head'>
						<h2 className='section__title'>Почему выбирают TechZone</h2>
						<p className='section__subtitle'>
							Полный цикл: от подбора техники до сервисного обслуживания
						</p>
					</div>
					<div className='grid grid--4'>
						{FEATURES.map(([icon, title, text]) => (
							<div className='feature' key={title}>
								<div className='feature__icon'>{icon}</div>
								<h3>{title}</h3>
								<p className='muted'>{text}</p>
							</div>
						))}
					</div>
				</div>
			</section>

			<section className='section section--alt' id='catalog'>
				<div className='container'>
					<div className='section__head'>
						<h2 className='section__title'>Каталог товаров</h2>
						<p className='section__subtitle'>
							Актуальные остатки обновляются в реальном времени
						</p>
					</div>

					<div className='catalog__tools'>
						<input
							className='input'
							placeholder='Поиск по названию или описанию…'
							value={search}
							onChange={e => setSearch(e.target.value)}
						/>
						<select
							className='select'
							value={sort}
							onChange={e => setSort(e.target.value)}
						>
							<option value='new'>Сначала новинки</option>
							<option value='price_asc'>Цена: по возрастанию</option>
							<option value='price_desc'>Цена: по убыванию</option>
							<option value='name'>По названию</option>
						</select>
						<label className='checkbox'>
							<input
								type='checkbox'
								checked={available}
								onChange={e => setAvailable(e.target.checked)}
							/>
							Только в наличии
						</label>
					</div>

					{error && <div className='alert alert--error'>{error}</div>}
					{loading ? (
						<p className='empty'>Загрузка каталога…</p>
					) : products.length === 0 ? (
						<p className='empty'>По вашему запросу товары не найдены.</p>
					) : (
						<div className='products'>
							{products.map(p => (
								<ProductCard key={p.id} product={p} />
							))}
						</div>
					)}
				</div>
			</section>

			<section className='section' id='delivery'>
				<div className='container'>
					<div className='section__head'>
						<h2 className='section__title'>Как это работает</h2>
						<p className='section__subtitle'>
							Четыре шага от выбора до получения заказа
						</p>
					</div>
					<div className='steps'>
						{STEPS.map(([num, title, text]) => (
							<div className='step' key={num}>
								<div className='step__num'>{num}</div>
								<h3>{title}</h3>
								<p className='muted'>{text}</p>
							</div>
						))}
					</div>
				</div>
			</section>

			<section className='section section--alt' id='contacts'>
				<div className='container'>
					<div className='section__head'>
						<h2 className='section__title'>Контакты</h2>
						<p className='section__subtitle'>
							Мы на связи ежедневно с 9:00 до 21:00
						</p>
					</div>
					<div className='grid grid--4'>
						<div className='feature'>
							<div className='feature__icon'>📍</div>
							<h3>Адрес</h3>
							<p className='muted'>
								г. Санкт-Петербург, ул. Большая морская, д. 67
							</p>
						</div>
						<div className='feature'>
							<div className='feature__icon'>📞</div>
							<h3>Телефон</h3>
							<p className='muted'>+7 (911) 003-90-16</p>
						</div>
						<div className='feature'>
							<div className='feature__icon'>✉️</div>
							<h3>E-mail</h3>
							<p className='muted'>support@techzone.local</p>
						</div>
						<div className='feature'>
							<div className='feature__icon'>🕘</div>
							<h3>Режим работы</h3>
							<p className='muted'>Ежедневно, 9:00 — 21:00</p>
						</div>
					</div>
				</div>
			</section>
		</>
	)
}
