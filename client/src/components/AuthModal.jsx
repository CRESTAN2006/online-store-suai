import { useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import Modal from './Modal'
import { login, register } from '../store/authSlice'
import { closeAuth, openAuth, showToast } from '../store/uiSlice'

const EMPTY = { login: '', password: '' }

export default function AuthModal() {
	const mode = useSelector(s => s.ui.authModal)
	const dispatch = useDispatch()
	const [form, setForm] = useState(EMPTY)
	const [error, setError] = useState('')
	const [busy, setBusy] = useState(false)

	useEffect(() => {
		setForm(EMPTY)
		setError('')
	}, [mode])

	const change = e => setForm({ ...form, [e.target.name]: e.target.value })

	const submit = async e => {
		e.preventDefault()
		setError('')
		setBusy(true)
		try {
			const action =
				mode === 'login'
					? login({ login: form.login, password: form.password })
					: register({ login: form.login, password: form.password })
			const user = await dispatch(action).unwrap()
			dispatch(closeAuth())
			dispatch(showToast({ message: `Добро пожаловать, ${user.login}!` }))
		} catch (err) {
			setError(typeof err === 'string' ? err : 'Ошибка авторизации')
		} finally {
			setBusy(false)
		}
	}

	return (
		<Modal
			open={Boolean(mode)}
			title={mode === 'login' ? 'Вход в систему' : 'Регистрация клиента'}
			onClose={() => dispatch(closeAuth())}
		>
			<div className='tabs'>
				<button
					className={`tab ${mode === 'login' ? 'tab--active' : ''}`}
					onClick={() => dispatch(openAuth('login'))}
				>
					Вход
				</button>
				<button
					className={`tab ${mode === 'register' ? 'tab--active' : ''}`}
					onClick={() => dispatch(openAuth('register'))}
				>
					Регистрация
				</button>
			</div>

			<form className='form' onSubmit={submit}>
				<label className='label'>
					Логин *
					<input
						className='input'
						name='login'
						value={form.login}
						onChange={change}
						required
						minLength={2}
						maxLength={120}
						placeholder='ivanov'
						autoComplete='username'
					/>
				</label>

				<label className='label'>
					Пароль *
					<input
						className='input'
						type='password'
						name='password'
						value={form.password}
						onChange={change}
						required
						minLength={6}
						maxLength={72}
						placeholder='не менее 6 символов'
						autoComplete={
							mode === 'login' ? 'current-password' : 'new-password'
						}
					/>
				</label>

				{error && <div className='alert alert--error'>{error}</div>}

				<button className='btn btn--primary btn--block' disabled={busy}>
					{busy
						? 'Проверка…'
						: mode === 'login'
							? 'Войти'
							: 'Зарегистрироваться'}
				</button>
			</form>
		</Modal>
	)
}
