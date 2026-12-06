import { useEffect } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Navigate } from 'react-router-dom'
import { openAuth, showToast } from '../store/uiSlice'

export default function ProtectedRoute({ children, role }) {
	const user = useSelector(s => s.auth.user)
	const dispatch = useDispatch()
	const denied = !user || (role && user.role !== role)

	useEffect(() => {
		if (!user) {
			dispatch(openAuth('login'))
			dispatch(
				showToast({
					message: 'Раздел доступен только авторизованным пользователям',
					type: 'error',
				}),
			)
		} else if (role && user.role !== role) {
			dispatch(
				showToast({ message: 'Недостаточно прав доступа', type: 'error' }),
			)
		}
	}, [user, role, dispatch])

	if (denied) return <Navigate to='/' replace />
	return children
}
