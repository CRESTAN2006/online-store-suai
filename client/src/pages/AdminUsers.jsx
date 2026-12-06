import { useCallback, useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import api, { getErrorMessage } from '../api/client'
import { showToast } from '../store/uiSlice'
import { formatDate } from '../utils/format'

export default function AdminUsers() {
	const dispatch = useDispatch()
	const me = useSelector(s => s.auth.user)
	const [users, setUsers] = useState([])
	const [loading, setLoading] = useState(true)

	const load = useCallback(async () => {
		setLoading(true)
		try {
			const { data } = await api.get('/users')
			setUsers(data.users)
		} catch (e) {
			dispatch(showToast({ message: getErrorMessage(e), type: 'error' }))
		} finally {
			setLoading(false)
		}
	}, [dispatch])

	useEffect(() => {
		load()
	}, [load])

	const changeRole = async (user, role) => {
		try {
			await api.patch(`/users/${user.id}/role`, { role })
			dispatch(
				showToast({
					message: `Роль пользователя ${user.email} изменена на ${role}`,
				}),
			)
			await load()
		} catch (e) {
			dispatch(showToast({ message: getErrorMessage(e), type: 'error' }))
		}
	}

	const remove = async user => {
		if (
			!window.confirm(
				`Удалить пользователя ${user.email} вместе с его заказами?`,
			)
		)
			return
		try {
			await api.delete(`/users/${user.id}`)
			dispatch(showToast({ message: 'Пользователь удалён' }))
			await load()
		} catch (e) {
			dispatch(showToast({ message: getErrorMessage(e), type: 'error' }))
		}
	}

	if (loading) return <p className='empty'>Загрузка…</p>

	return (
		<div className='table-wrap'>
			<table className='table'>
				<thead>
					<tr>
						<th>ID</th>
						<th>ФИО</th>
						<th>E-mail</th>
						<th>Телефон</th>
						<th>Заказов</th>
						<th>Роль</th>
						<th>Регистрация</th>
						<th></th>
					</tr>
				</thead>
				<tbody>
					{users.map(u => (
						<tr key={u.id}>
							<td>{u.id}</td>
							<td>{u.login}</td>
							<td>{u.orders_count}</td>
							<td>
								<select
									className='select select--sm'
									value={u.role}
									disabled={u.id === me.id}
									onChange={e => changeRole(u, e.target.value)}
								>
									<option value='user'>user</option>
									<option value='admin'>admin</option>
								</select>
							</td>
							<td>
								<button
									className='btn btn--danger btn--sm'
									disabled={u.id === me.id}
									onClick={() => remove(u)}
								>
									Удалить
								</button>
							</td>
						</tr>
					))}
				</tbody>
			</table>
		</div>
	)
}
