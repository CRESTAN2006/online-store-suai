import React, { useEffect, useMemo, useState } from 'react'
import './styles.css'
import {
	initDb,
	login,
	register,
	logout,
	getSession,
	getProducts,
	saveProduct,
	deleteProduct,
	getCart,
	saveCart,
	createOrder,
	getOrdersForUser,
	changeOrderStatus,
	getUsers,
	updateUserRole,
	deleteUser,
	exportProductsCsv,
	STATUS_MATRIX,
	STATUS_LABELS,
} from './localDb'

const STATUS_CLASS = {
	new: 'status--new',
	processing: 'status--processing',
	shipped: 'status--shipped',
	completed: 'status--completed',
	cancelled: 'status--cancelled',
}

export default function App() {
	const [session, setSession] = useState(null)
	const [products, setProducts] = useState([])
	const [cart, setCart] = useState([])
	const [view, setView] = useState('catalog') // catalog | orders | admin
	const [navOpen, setNavOpen] = useState(false)
	const [cartOpen, setCartOpen] = useState(false)
	const [authOpen, setAuthOpen] = useState(false)
	const [authMode, setAuthMode] = useState('login')
	const [loginValue, setLoginValue] = useState('')
	const [passwordValue, setPasswordValue] = useState('')
	const [authError, setAuthError] = useState('')
	const [search, setSearch] = useState('')
	const [sort, setSort] = useState('none')
	const [onlyInStock, setOnlyInStock] = useState(false)
	const [address, setAddress] = useState('')
	const [orders, setOrders] = useState([])
	const [users, setUsers] = useState([])
	const [adminTab, setAdminTab] = useState('products')
	const [productForm, setProductForm] = useState({
		id: null,
		name: '',
		price: '',
		stock: '',
	})
	const [formError, setFormError] = useState('')
	const [detailOrder, setDetailOrder] = useState(null)
	const [toast, setToast] = useState(null)

	const showToast = (message, type = 'success') => {
		setToast({ message, type })
		setTimeout(() => setToast(null), 3000)
	}

	const refresh = () => {
		setProducts(getProducts())
		setCart(getCart())
		const s = getSession()
		setSession(s)
		if (s) setOrders(getOrdersForUser(s))
		if (s?.role === 'admin') setUsers(getUsers())
	}

	useEffect(() => {
		initDb()
		refresh()
	}, [])

	const addToCart = product => {
		if (product.stock <= 0) return
		const existing = cart.find(c => c.id === product.id)
		let next
		if (existing) {
			if (existing.quantity >= product.stock) {
				showToast('Достигнут лимит остатка на складе', 'error')
				return
			}
			next = cart.map(c =>
				c.id === product.id ? { ...c, quantity: c.quantity + 1 } : c,
			)
		} else {
			next = [
				...cart,
				{
					id: product.id,
					name: product.name,
					price: product.price,
					quantity: 1,
				},
			]
		}
		saveCart(next)
		setCart(next)
		showToast(`«${product.name}» добавлен в корзину`)
	}

	const updateCartQty = (id, delta) => {
		const prod = products.find(p => p.id === id)
		const next = cart
			.map(c => {
				if (c.id !== id) return c
				const newQty = c.quantity + delta
				if (newQty <= 0) return null
				if (prod && newQty > prod.stock) return c
				return { ...c, quantity: newQty }
			})
			.filter(Boolean)
		saveCart(next)
		setCart(next)
	}

	const handleAuthSubmit = e => {
		e.preventDefault()
		setAuthError('')
		try {
			if (authMode === 'login') {
				login(loginValue, passwordValue)
				showToast('Вы успешно вошли')
			} else {
				register(loginValue, passwordValue)
				showToast('Регистрация выполнена')
			}
			setAuthOpen(false)
			setLoginValue('')
			setPasswordValue('')
			refresh()
		} catch (err) {
			setAuthError(err.message)
		}
	}

	const handleLogout = () => {
		logout()
		setView('catalog')
		setNavOpen(false)
		refresh()
		showToast('Вы вышли из аккаунта')
	}

	const handleCheckout = e => {
		e.preventDefault()
		setAuthError('')
		try {
			createOrder(session.id, cart, address)
			setAddress('')
			setCartOpen(false)
			setView('orders')
			refresh()
			showToast('Заказ успешно оформлен')
		} catch (err) {
			setAuthError(err.message)
		}
	}

	const handleSaveProduct = e => {
		e.preventDefault()
		setFormError('')
		try {
			saveProduct(productForm)
			setProductForm({ id: null, name: '', price: '', stock: '' })
			refresh()
			showToast('Товар сохранён')
		} catch (err) {
			setFormError(err.message)
		}
	}

	const filteredProducts = useMemo(() => {
		let list = [...products]
		if (search.trim()) {
			const q = search.trim().toLowerCase()
			list = list.filter(p => p.name.toLowerCase().includes(q))
		}
		if (onlyInStock) list = list.filter(p => p.stock > 0)
		if (sort === 'priceAsc') list.sort((a, b) => a.price - b.price)
		if (sort === 'priceDesc') list.sort((a, b) => b.price - a.price)
		if (sort === 'name') list.sort((a, b) => a.name.localeCompare(b.name))
		return list
	}, [products, search, sort, onlyInStock])

	const cartCount = cart.reduce((sum, i) => sum + i.quantity, 0)
	const cartTotal = cart.reduce((sum, i) => sum + i.price * i.quantity, 0)

	const scrollTo = id => {
		setView('catalog')
		setNavOpen(false)
		setTimeout(() => {
			const el = document.getElementById(id)
			if (el) el.scrollIntoView({ behavior: 'smooth' })
		}, 50)
	}

	return (
		<div className='app'>
			{/* ШАПКА */}
			<header className='header'>
				<div className='container header__inner'>
					<a
						className='logo'
						href='#top'
						onClick={e => {
							e.preventDefault()
							setView('catalog')
						}}
					>
						<div className='logo__mark'>TZ</div>
						<div className='logo__text'>
							TechZone
							<small>электроника и аксессуары</small>
						</div>
					</a>

					<nav className={`nav ${navOpen ? 'nav--open' : ''}`}>
						<button className='nav__link' onClick={() => scrollTo('catalog')}>
							Каталог
						</button>
						<button className='nav__link' onClick={() => scrollTo('features')}>
							Преимущества
						</button>
						<button className='nav__link' onClick={() => scrollTo('delivery')}>
							Доставка
						</button>
						<button className='nav__link' onClick={() => scrollTo('contacts')}>
							Контакты
						</button>
						{session && (
							<button
								className='nav__link'
								onClick={() => {
									setView('orders')
									setNavOpen(false)
								}}
							>
								{session.role === 'admin' ? 'Все заказы' : 'Мои заказы'}
							</button>
						)}
						{session?.role === 'admin' && (
							<button
								className='nav__link'
								onClick={() => {
									setView('admin')
									setNavOpen(false)
								}}
							>
								Админ-панель
							</button>
						)}
					</nav>

					<div className='header__actions'>
						<button
							className='cart-btn'
							onClick={() => setCartOpen(true)}
							title='Корзина'
						>
							🛒
							{cartCount > 0 && (
								<span className='cart-btn__count'>{cartCount}</span>
							)}
						</button>

						{session ? (
							<div className='user-box'>
								<div className='user-box__name'>
									{session.login}
									<span
										className={`chip ${session.role === 'admin' ? 'chip--admin' : 'chip--user'}`}
									>
										{session.role}
									</span>
								</div>
								<button
									className='btn btn--outline btn--sm'
									onClick={handleLogout}
								>
									Выйти
								</button>
							</div>
						) : (
							<button
								className='btn btn--primary btn--sm'
								onClick={() => {
									setAuthMode('login')
									setAuthOpen(true)
								}}
							>
								Вход / Регистрация
							</button>
						)}

						<button className='burger' onClick={() => setNavOpen(!navOpen)}>
							☰
						</button>
					</div>
				</div>
			</header>

			{/* ГЛАВНАЯ / КАТАЛОГ */}
			{view === 'catalog' && (
				<>
					<section className='hero' id='top'>
						<div className='container hero__inner'>
							<div>
								<span className='chip chip--light'>
									Работаем с 2014 года · 12 000+ заказов
								</span>
								<h1 className='hero__title'>
									Электроника, которая <span>работает на вас</span>
								</h1>
								<p className='hero__text'>
									Смартфоны, ноутбуки, аудио и аксессуары с официальной
									гарантией. Оформляйте заказ за 2 минуты — с компьютера или
									смартфона.
								</p>
								<div className='hero__actions'>
									<button
										className='btn btn--primary'
										onClick={() => scrollTo('catalog')}
									>
										Перейти в каталог
									</button>
									{!session && (
										<button
											className='btn btn--outline'
											onClick={() => {
												setAuthMode('register')
												setAuthOpen(true)
											}}
										>
											Создать аккаунт
										</button>
									)}
								</div>
								<div className='hero__stats'>
									<div className='stat'>
										<b>10+</b>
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
									Демонстрационные данные хранятся в браузере (localStorage)
								</div>
							</div>
						</div>
					</section>

					{/* Преимущества */}
					<section className='section' id='features'>
						<div className='container'>
							<div className='section__head'>
								<h2 className='section__title'>Почему выбирают TechZone</h2>
								<p className='section__subtitle'>
									Полный цикл от подбора техники до сервисного обслуживания
								</p>
							</div>
							<div className='grid grid--4'>
								<div className='feature'>
									<div className='feature__icon'>🚚</div>
									<h3>Быстрая доставка</h3>
									<p className='muted'>
										Отправляем заказ в день оформления, доставка по городу — 1
										день.
									</p>
								</div>
								<div className='feature'>
									<div className='feature__icon'>🛡️</div>
									<h3>Гарантия 24 месяца</h3>
									<p className='muted'>
										Официальная гарантия производителя и собственный сервисный
										центр.
									</p>
								</div>
								<div className='feature'>
									<div className='feature__icon'>💳</div>
									<h3>Удобная оплата</h3>
									<p className='muted'>
										Оплата картой онлайн, наличными или по счёту для
										организаций.
									</p>
								</div>
								<div className='feature'>
									<div className='feature__icon'>📱</div>
									<h3>Заказ со смартфона</h3>
									<p className='muted'>
										Адаптивный сайт работает в локальной сети и на любом
										мобильном браузере.
									</p>
								</div>
							</div>
						</div>
					</section>

					{/* Каталог */}
					<section className='section section--alt' id='catalog'>
						<div className='container'>
							<div className='section__head'>
								<h2 className='section__title'>Каталог товаров</h2>
								<p className='section__subtitle'>
									Выберите технику и добавьте её в корзину
								</p>
							</div>

							<div className='catalog__tools'>
								<input
									className='input'
									placeholder='Поиск по названию...'
									value={search}
									onChange={e => setSearch(e.target.value)}
								/>
								<select
									className='select'
									value={sort}
									onChange={e => setSort(e.target.value)}
								>
									<option value='none'>Сортировка: по умолчанию</option>
									<option value='priceAsc'>Цена: сначала дешёвые</option>
									<option value='priceDesc'>Цена: сначала дорогие</option>
									<option value='name'>По названию (А–Я)</option>
								</select>
								<label className='checkbox'>
									<input
										type='checkbox'
										checked={onlyInStock}
										onChange={e => setOnlyInStock(e.target.checked)}
									/>
									Только в наличии
								</label>
							</div>

							{!filteredProducts.length ? (
								<div className='empty'>Товары не найдены</div>
							) : (
								<div className='products'>
									{filteredProducts.map(p => (
										<article className='card' key={p.id}>
											<div className='card__img'>
												{p.name.slice(0, 2).toUpperCase()}
											</div>
											<div className='card__body'>
												<h3 className='card__title'>{p.name}</h3>
												<p className='card__desc'>
													Официальная гарантия 24 месяца, проверка при
													получении.
												</p>
												<div className='card__foot'>
													<div>
														<div className='price'>
															{p.price.toLocaleString('ru-RU')} ₽
														</div>
														<div
															className={`stock ${p.stock <= 0 ? 'stock--out' : ''}`}
														>
															{p.stock > 0
																? `В наличии: ${p.stock} шт.`
																: 'Нет в наличии'}
														</div>
													</div>
													<button
														className='btn btn--primary btn--sm'
														disabled={p.stock <= 0}
														onClick={() => addToCart(p)}
													>
														В корзину
													</button>
												</div>
											</div>
										</article>
									))}
								</div>
							)}
						</div>
					</section>

					{/* Доставка и шаги */}
					<section className='section' id='delivery'>
						<div className='container'>
							<div className='section__head'>
								<h2 className='section__title'>Оформление и доставка</h2>
								<p className='section__subtitle'>
									Четыре простых шага от выбора до получения
								</p>
							</div>
							<div className='steps'>
								<div className='step'>
									<div className='step__num'>1</div>
									<h3>Регистрация</h3>
									<p className='muted'>
										Создайте аккаунт клиента или войдите в существующий.
									</p>
								</div>
								<div className='step'>
									<div className='step__num'>2</div>
									<h3>Корзина</h3>
									<p className='muted'>
										Добавьте нужные товары и проверьте остатки на складе.
									</p>
								</div>
								<div className='step'>
									<div className='step__num'>3</div>
									<h3>Адрес доставки</h3>
									<p className='muted'>
										Укажите адрес при оформлении заказа в корзине.
									</p>
								</div>
								<div className='step'>
									<div className='step__num'>4</div>
									<h3>Статус заказа</h3>
									<p className='muted'>
										Отслеживайте статус в разделе «Мои заказы».
									</p>
								</div>
							</div>
						</div>
					</section>
				</>
			)}

			{/* МОИ ЗАКАЗЫ / ВСЕ ЗАКАЗЫ */}
			{view === 'orders' && session && (
				<main className='section'>
					<div className='container'>
						<div className='row between' style={{ marginBottom: '1rem' }}>
							<h2 className='section__title'>
								{session.role === 'admin' ? 'Все заказы' : 'Мои заказы'}
							</h2>
							<button
								className='btn btn--outline btn--sm'
								onClick={() => setView('catalog')}
							>
								← В каталог
							</button>
						</div>

						{!orders.length ? (
							<div className='empty'>Заказов пока нет</div>
						) : (
							<div className='table-wrap'>
								<table className='table'>
									<thead>
										<tr>
											<th>№</th>
											<th>Дата</th>
											{session.role === 'admin' && <th>Клиент</th>}
											<th>Сумма</th>
											<th>Статус</th>
											<th>Действия</th>
										</tr>
									</thead>
									<tbody>
										{orders.map(o => (
											<tr key={o.id}>
												<td>#{o.id}</td>
												<td>
													{new Date(o.created_at).toLocaleString('ru-RU')}
												</td>
												{session.role === 'admin' && <td>{o.user_login}</td>}
												<td>
													<strong>
														{o.total_price.toLocaleString('ru-RU')} ₽
													</strong>
												</td>
												<td>
													{session.role === 'admin' ? (
														<select
															className='select select--sm'
															value={o.status}
															onChange={e => {
																try {
																	changeOrderStatus(o.id, e.target.value)
																	refresh()
																	showToast('Статус заказа обновлён')
																} catch (err) {
																	showToast(err.message, 'error')
																}
															}}
														>
															<option value={o.status}>
																{STATUS_LABELS[o.status]}
															</option>
															{(STATUS_MATRIX[o.status] || []).map(st => (
																<option key={st} value={st}>
																	{STATUS_LABELS[st]}
																</option>
															))}
														</select>
													) : (
														<span
															className={`status ${STATUS_CLASS[o.status] || ''}`}
														>
															{STATUS_LABELS[o.status]}
														</span>
													)}
												</td>
												<td>
													<button
														className='btn btn--outline btn--sm'
														onClick={() => setDetailOrder(o)}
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
				</main>
			)}

			{/* АДМИН-ПАНЕЛЬ */}
			{view === 'admin' && session?.role === 'admin' && (
				<main className='section'>
					<div className='container'>
						<div className='row between' style={{ marginBottom: '1rem' }}>
							<h2 className='section__title'>Панель администратора</h2>
							<button
								className='btn btn--outline btn--sm'
								onClick={() => setView('catalog')}
							>
								← В каталог
							</button>
						</div>

						<div className='tabs'>
							<button
								className={`tab ${adminTab === 'products' ? 'tab--active' : ''}`}
								onClick={() => setAdminTab('products')}
							>
								Товары
							</button>
							<button
								className={`tab ${adminTab === 'orders' ? 'tab--active' : ''}`}
								onClick={() => setAdminTab('orders')}
							>
								Заказы
							</button>
							<button
								className={`tab ${adminTab === 'users' ? 'tab--active' : ''}`}
								onClick={() => setAdminTab('users')}
							>
								Пользователи
							</button>
							<button
								className={`tab ${adminTab === 'report' ? 'tab--active' : ''}`}
								onClick={() => setAdminTab('report')}
							>
								Отчёт
							</button>
						</div>

						{adminTab === 'products' && (
							<>
								<form
									className='form'
									style={{ maxWidth: 600, marginBottom: '1.5rem' }}
									onSubmit={handleSaveProduct}
								>
									<div className='row'>
										<input
											className='input'
											placeholder='Название товара'
											value={productForm.name}
											onChange={e =>
												setProductForm({ ...productForm, name: e.target.value })
											}
										/>
										<input
											className='input'
											type='number'
											placeholder='Цена, ₽'
											value={productForm.price}
											onChange={e =>
												setProductForm({
													...productForm,
													price: e.target.value,
												})
											}
										/>
										<input
											className='input'
											type='number'
											placeholder='Остаток, шт.'
											value={productForm.stock}
											onChange={e =>
												setProductForm({
													...productForm,
													stock: e.target.value,
												})
											}
										/>
									</div>
									{formError && (
										<div className='alert alert--error'>{formError}</div>
									)}
									<div className='row'>
										<button className='btn btn--primary' type='submit'>
											{productForm.id
												? 'Сохранить изменения'
												: 'Добавить товар'}
										</button>
										{productForm.id && (
											<button
												className='btn btn--outline'
												type='button'
												onClick={() =>
													setProductForm({
														id: null,
														name: '',
														price: '',
														stock: '',
													})
												}
											>
												Отмена
											</button>
										)}
									</div>
								</form>

								<div className='table-wrap'>
									<table className='table'>
										<thead>
											<tr>
												<th>ID</th>
												<th>Название</th>
												<th>Цена</th>
												<th>Остаток</th>
												<th>Действия</th>
											</tr>
										</thead>
										<tbody>
											{products.map(p => (
												<tr key={p.id}>
													<td>{p.id}</td>
													<td>{p.name}</td>
													<td>{p.price.toLocaleString('ru-RU')} ₽</td>
													<td>{p.stock}</td>
													<td>
														<div className='row'>
															<button
																className='btn btn--outline btn--sm'
																onClick={() =>
																	setProductForm({
																		id: p.id,
																		name: p.name,
																		price: p.price,
																		stock: p.stock,
																	})
																}
															>
																Изменить
															</button>
															<button
																className='btn btn--danger btn--sm'
																onClick={() => {
																	if (
																		window.confirm(`Удалить товар «${p.name}»?`)
																	) {
																		deleteProduct(p.id)
																		refresh()
																		showToast('Товар удалён')
																	}
																}}
															>
																Удалить
															</button>
														</div>
													</td>
												</tr>
											))}
										</tbody>
									</table>
								</div>
							</>
						)}

						{adminTab === 'orders' && (
							<div className='empty'>
								<p>Все заказы и смена статусов доступны в разделе заказов.</p>
								<button
									className='btn btn--primary'
									onClick={() => setView('orders')}
								>
									Перейти к заказам
								</button>
							</div>
						)}

						{adminTab === 'users' && (
							<div className='table-wrap'>
								<table className='table'>
									<thead>
										<tr>
											<th>ID</th>
											<th>Логин</th>
											<th>Роль</th>
											<th>Действия</th>
										</tr>
									</thead>
									<tbody>
										{users.map(u => (
											<tr key={u.id}>
												<td>{u.id}</td>
												<td>{u.login}</td>
												<td>
													<select
														className='select select--sm'
														value={u.role_id}
														onChange={e => {
															try {
																updateUserRole(u.id, e.target.value)
																refresh()
																showToast('Роль пользователя обновлена')
															} catch (err) {
																showToast(err.message, 'error')
															}
														}}
													>
														<option value={1}>admin</option>
														<option value={2}>user</option>
													</select>
												</td>
												<td>
													<button
														className='btn btn--danger btn--sm'
														onClick={() => {
															try {
																deleteUser(u.id)
																refresh()
																showToast('Пользователь удалён')
															} catch (err) {
																showToast(err.message, 'error')
															}
														}}
													>
														Удалить
													</button>
												</td>
											</tr>
										))}
									</tbody>
								</table>
							</div>
						)}

						{adminTab === 'report' && (
							<>
								<div className='table-wrap' style={{ marginBottom: '1rem' }}>
									<table className='table'>
										<thead>
											<tr>
												<th>ID</th>
												<th>Товар</th>
												<th>Цена</th>
												<th>Остаток</th>
											</tr>
										</thead>
										<tbody>
											{products.map(p => (
												<tr key={p.id}>
													<td>{p.id}</td>
													<td>{p.name}</td>
													<td>{p.price.toLocaleString('ru-RU')} ₽</td>
													<td>{p.stock} шт.</td>
												</tr>
											))}
										</tbody>
									</table>
								</div>
								<button
									className='btn btn--primary'
									onClick={exportProductsCsv}
								>
									Скачать отчёт CSV
								</button>
							</>
						)}
					</div>
				</main>
			)}

			{/* ПОДВАЛ */}
			<footer className='footer' id='contacts'>
				<div className='container footer__inner'>
					<div>
						<strong>TechZone</strong> — учебный проект ИС «Интернет-магазин»
						(ИС-ИМ-2026)
						<div className='muted small'>
							Санкт-Петербург, ГУАП, кафедра № 82
						</div>
					</div>
					<div className='muted small'>
						Контакты: support@techzone.local · +7 (812) 000-00-00
					</div>
				</div>
			</footer>

			{/* КОРЗИНА (DRAWER) */}
			{cartOpen && (
				<div className='overlay' onClick={() => setCartOpen(false)}>
					<aside className='drawer' onClick={e => e.stopPropagation()}>
						<div className='drawer__head'>
							<h3>Корзина ({cartCount})</h3>
							<button
								className='modal__close'
								onClick={() => setCartOpen(false)}
							>
								✕
							</button>
						</div>
						<div className='drawer__body'>
							{!cart.length ? (
								<div className='empty'>Корзина пуста</div>
							) : (
								cart.map(i => (
									<div className='cart-item' key={i.id}>
										<div className='cart-item__info'>
											<div className='cart-item__name'>{i.name}</div>
											<div className='muted small'>
												{i.price.toLocaleString('ru-RU')} ₽ / шт.
											</div>
										</div>
										<div className='qty'>
											<button onClick={() => updateCartQty(i.id, -1)}>−</button>
											<span>{i.quantity}</span>
											<button onClick={() => updateCartQty(i.id, 1)}>+</button>
										</div>
										<div className='cart-item__sum'>
											{(i.price * i.quantity).toLocaleString('ru-RU')} ₽
										</div>
									</div>
								))
							)}
						</div>
						{cart.length > 0 && (
							<div className='drawer__foot'>
								<div className='row between'>
									<strong>Итого:</strong>
									<strong>{cartTotal.toLocaleString('ru-RU')} ₽</strong>
								</div>
								{session ? (
									<form className='form' onSubmit={handleCheckout}>
										<label className='label'>
											Адрес доставки *
											<input
												className='input'
												placeholder='Город, улица, дом, квартира'
												value={address}
												onChange={e => setAddress(e.target.value)}
											/>
										</label>
										{authError && (
											<div className='alert alert--error'>{authError}</div>
										)}
										<button
											className='btn btn--primary btn--block'
											type='submit'
										>
											Оформить заказ
										</button>
									</form>
								) : (
									<>
										<p className='hint'>
											Для оформления заказа необходимо войти в аккаунт.
										</p>
										<button
											className='btn btn--primary btn--block'
											onClick={() => {
												setCartOpen(false)
												setAuthMode('login')
												setAuthOpen(true)
											}}
										>
											Войти
										</button>
									</>
								)}
							</div>
						)}
					</aside>
				</div>
			)}

			{/* МОДАЛКА АВТОРИЗАЦИИ */}
			{authOpen && (
				<div className='overlay' onClick={() => setAuthOpen(false)}>
					<div className='modal' onClick={e => e.stopPropagation()}>
						<div className='modal__head'>
							<h3>
								{authMode === 'login'
									? 'Вход в систему'
									: 'Регистрация клиента'}
							</h3>
							<button
								className='modal__close'
								onClick={() => setAuthOpen(false)}
							>
								✕
							</button>
						</div>
						<div className='modal__body'>
							<div className='tabs'>
								<button
									className={`tab ${authMode === 'login' ? 'tab--active' : ''}`}
									onClick={() => {
										setAuthMode('login')
										setAuthError('')
									}}
								>
									Вход
								</button>
								<button
									className={`tab ${authMode === 'register' ? 'tab--active' : ''}`}
									onClick={() => {
										setAuthMode('register')
										setAuthError('')
									}}
								>
									Регистрация
								</button>
							</div>
							<form className='form' onSubmit={handleAuthSubmit}>
								<label className='label'>
									Логин *
									<input
										className='input'
										value={loginValue}
										onChange={e => setLoginValue(e.target.value)}
										placeholder='admin или student'
									/>
								</label>
								<label className='label'>
									Пароль *
									<input
										className='input'
										type='password'
										value={passwordValue}
										onChange={e => setPasswordValue(e.target.value)}
										placeholder='не менее 6 символов'
									/>
								</label>
								{authError && (
									<div className='alert alert--error'>{authError}</div>
								)}
								<button className='btn btn--primary btn--block' type='submit'>
									{authMode === 'login' ? 'Войти' : 'Зарегистрироваться'}
								</button>
							</form>
							<p className='hint'>
								Тестовые аккаунты: admin / admin123, student / 123456
							</p>
						</div>
					</div>
				</div>
			)}

			{/* МОДАЛКА ДЕТАЛИЗАЦИИ ЗАКАЗА */}
			{detailOrder && (
				<div className='overlay' onClick={() => setDetailOrder(null)}>
					<div className='modal modal--wide' onClick={e => e.stopPropagation()}>
						<div className='modal__head no-print'>
							<h3>Детализация заказа #{detailOrder.id}</h3>
							<button
								className='modal__close'
								onClick={() => setDetailOrder(null)}
							>
								✕
							</button>
						</div>
						<div className='modal__body print-area'>
							<p>
								<strong>Клиент:</strong> {detailOrder.user_login}
							</p>
							<p>
								<strong>Дата:</strong>{' '}
								{new Date(detailOrder.created_at).toLocaleString('ru-RU')}
							</p>
							<p>
								<strong>Адрес доставки:</strong> {detailOrder.address}
							</p>
							<p>
								<strong>Статус:</strong>{' '}
								<span
									className={`status ${STATUS_CLASS[detailOrder.status] || ''}`}
								>
									{STATUS_LABELS[detailOrder.status]}
								</span>
							</p>
							<div className='table-wrap' style={{ marginTop: '1rem' }}>
								<table className='table'>
									<thead>
										<tr>
											<th>Товар</th>
											<th>Количество</th>
											<th>Цена</th>
											<th>Сумма</th>
										</tr>
									</thead>
									<tbody>
										{detailOrder.items.map(it => (
											<tr key={it.id}>
												<td>{it.name}</td>
												<td>{it.quantity} шт.</td>
												<td>{it.price.toLocaleString('ru-RU')} ₽</td>
												<td>
													{(it.price * it.quantity).toLocaleString('ru-RU')} ₽
												</td>
											</tr>
										))}
									</tbody>
								</table>
							</div>
							<p
								style={{
									marginTop: '1rem',
									textAlign: 'right',
									fontSize: '1.1rem',
								}}
							>
								<strong>
									Итого: {detailOrder.total_price.toLocaleString('ru-RU')} ₽
								</strong>
							</p>
							<div className='row no-print' style={{ marginTop: '1rem' }}>
								<button
									className='btn btn--primary'
									onClick={() => window.print()}
								>
									Печать
								</button>
								<button
									className='btn btn--outline'
									onClick={() => setDetailOrder(null)}
								>
									Закрыть
								</button>
							</div>
						</div>
					</div>
				</div>
			)}

			{/* УВЕДОМЛЕНИЕ */}
			{toast && (
				<div
					className={`toast ${toast.type === 'error' ? 'toast--error' : 'toast--success'}`}
				>
					{toast.message}
				</div>
			)}
		</div>
	)
}
