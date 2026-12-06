import { useEffect } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Routes, Route, Navigate } from 'react-router-dom'

import Header from './components/Header'
import Footer from './components/Footer'
import AuthModal from './components/AuthModal'
import CartDrawer from './components/CartDrawer'
import Toast from './components/Toast'
import ProtectedRoute from './components/ProtectedRoute'
import Landing from './pages/Landing'
import Account from './pages/Account'
import Admin from './pages/Admin'
import { loadMe, logout, markInitialized } from './store/authSlice'
import { clearCart } from './store/cartSlice'
import { showToast } from './store/uiSlice'
import { TOKEN_KEY } from './api/client'

export default function App() {
	const dispatch = useDispatch()
	const initialized = useSelector(s => s.auth.initialized)

	useEffect(() => {
		if (localStorage.getItem(TOKEN_KEY)) dispatch(loadMe())
		else dispatch(markInitialized())
	}, [dispatch])

	useEffect(() => {
		const onExpired = () => {
			dispatch(logout())
			dispatch(clearCart())
			dispatch(
				showToast({
					message: 'Сессия истекла. Войдите заново.',
					type: 'error',
				}),
			)
		}
		window.addEventListener('auth:expired', onExpired)
		return () => window.removeEventListener('auth:expired', onExpired)
	}, [dispatch])

	if (!initialized) return <div className='page-loader'>Загрузка системы…</div>

	return (
		<div className='app'>
			<Header />
			<main>
				<Routes>
					<Route path='/' element={<Landing />} />
					<Route
						path='/account'
						element={
							<ProtectedRoute>
								<Account />
							</ProtectedRoute>
						}
					/>
					<Route
						path='/admin'
						element={
							<ProtectedRoute role='admin'>
								<Admin />
							</ProtectedRoute>
						}
					/>
					<Route path='*' element={<Navigate to='/' replace />} />
				</Routes>
			</main>
			<Footer />
			<AuthModal />
			<CartDrawer />
			<Toast />
		</div>
	)
}
