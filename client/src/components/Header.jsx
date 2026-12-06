import { useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { logout } from '../store/authSlice'
import { clearCart, selectCartCount } from '../store/cartSlice'
import { openAuth, toggleCart, showToast } from '../store/uiSlice'

const SECTIONS = [
	['catalog', 'Каталог'],
	['features', 'Преимущества'],
	['delivery', 'Доставка'],
	['contacts', 'Контакты'],
]

export default function Header() {
	const [menuOpen, setMenuOpen] = useState(false)
	const dispatch = useDispatch()
	const navigate = useNavigate()
	const location = useLocation()
	const user = useSelector(s => s.auth.user)
	const count = useSelector(selectCartCount)

	const goSection = id => {
		setMenuOpen(false)
		if (location.pathname !== '/') navigate('/', { state: { scrollTo: id } })
		else document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' })
	}

	const onLogout = () => {
		dispatch(logout())
		dispatch(clearCart())
		dispatch(showToast({ message: 'Вы вышли из системы' }))
		setMenuOpen(false)
		navigate('/')
	}

	return (
		<header className='header'>
			<div className='container header__inner'>
				<Link to='/' className='logo' onClick={() => setMenuOpen(false)}>
					<span className='logo__mark'>TZ</span>
					<span className='logo__text'>
						TechZone<small>интернет-магазин электроники</small>
					</span>
				</Link>

				<nav className={`nav ${menuOpen ? 'nav--open' : ''}`}>
					{SECTIONS.map(([id, title]) => (
						<button
							key={id}
							className='nav__link'
							onClick={() => goSection(id)}
						>
							{title}
						</button>
					))}
					{user && (
						<Link
							className='nav__link'
							to='/account'
							onClick={() => setMenuOpen(false)}
						>
							Мои заказы
						</Link>
					)}
					{user?.role === 'admin' && (
						<Link
							className='nav__link'
							to='/admin'
							onClick={() => setMenuOpen(false)}
						>
							Админ-панель
						</Link>
					)}
				</nav>

				<div className='header__actions'>
					<button
						className='cart-btn'
						onClick={() => dispatch(toggleCart(true))}
						title='Корзина'
					>
						🛒<span className='cart-btn__count'>{count}</span>
					</button>

					{user ? (
						<div className='user-box'>
							<span className='user-box__name'>
								{user.login}
								<span className={`chip chip--${user.role}`}>
									{user.role === 'admin' ? 'админ' : 'клиент'}
								</span>
							</span>
							<button className='btn btn--outline btn--sm' onClick={onLogout}>
								Выйти
							</button>
						</div>
					) : (
						<div className='user-box'>
							<button
								className='btn btn--ghost btn--sm'
								onClick={() => dispatch(openAuth('login'))}
							>
								Вход
							</button>
							<button
								className='btn btn--primary btn--sm'
								onClick={() => dispatch(openAuth('register'))}
							>
								Регистрация
							</button>
						</div>
					)}

					<button
						className='burger'
						onClick={() => setMenuOpen(v => !v)}
						aria-label='Меню'
					>
						{menuOpen ? '✕' : '☰'}
					</button>
				</div>
			</div>
		</header>
	)
}
