import { useCallback, useEffect, useState } from 'react'
import { useDispatch } from 'react-redux'
import api, { getErrorMessage } from '../api/client'
import Modal from '../components/Modal'
import { showToast } from '../store/uiSlice'
import { downloadBlob, formatMoney } from '../utils/format'

const EMPTY = { name: '', price: '', stock: '' }

export default function AdminProducts() {
	const dispatch = useDispatch()
	const [products, setProducts] = useState([])
	const [loading, setLoading] = useState(true)
	const [error, setError] = useState('')
	const [editing, setEditing] = useState(null) // null | {id?, ...form}
	const [form, setForm] = useState(EMPTY)
	const [busy, setBusy] = useState(false)

	const load = useCallback(async () => {
		setLoading(true)
		try {
			const { data } = await api.get('/products', { params: { sort: 'name' } })
			setProducts(data.products)
			setError('')
		} catch (e) {
			setError(getErrorMessage(e))
		} finally {
			setLoading(false)
		}
	}, [])

	useEffect(() => {
		load()
	}, [load])

	const openForm = product => {
		setEditing(product || {})
		setForm(
			product
				? {
						name: product.name,
						price: String(product.price),
						stock: String(product.stock),
					}
				: EMPTY,
		)
	}

	const submit = async e => {
		e.preventDefault()
		setBusy(true)
		try {
			const payload = {
				...form,
				price: Number(form.price),
				stock: Number(form.stock),
			}
			if (editing?.id) await api.patch(`/products/${editing.id}`, payload)
			else await api.post('/products', payload)
			dispatch(
				showToast({
					message: editing?.id ? 'Товар обновлён' : 'Товар добавлен',
				}),
			)
			setEditing(null)
			await load()
		} catch (err) {
			dispatch(showToast({ message: getErrorMessage(err), type: 'error' }))
		} finally {
			setBusy(false)
		}
	}

	const remove = async product => {
		if (!window.confirm(`Удалить товар «${product.name}»?`)) return
		try {
			await api.delete(`/products/${product.id}`)
			dispatch(showToast({ message: 'Товар удалён' }))
			await load()
		} catch (err) {
			dispatch(showToast({ message: getErrorMessage(err), type: 'error' }))
		}
	}

	const downloadReport = async () => {
		try {
			const { data } = await api.get('/reports/products-stock.csv', {
				responseType: 'blob',
			})
			downloadBlob(data, 'products-stock.csv')
		} catch (err) {
			dispatch(showToast({ message: getErrorMessage(err), type: 'error' }))
		}
	}

	return (
		<div>
			<div className='toolbar'>
				<button
					className='btn btn--primary btn--sm'
					onClick={() => openForm(null)}
				>
					+ Добавить товар
				</button>
				<button className='btn btn--outline btn--sm' onClick={downloadReport}>
					Отчёт об остатках (CSV)
				</button>
				<button className='btn btn--ghost btn--sm' onClick={load}>
					Обновить
				</button>
			</div>

			{error && <div className='alert alert--error'>{error}</div>}
			{loading ? (
				<p className='empty'>Загрузка…</p>
			) : (
				<div className='table-wrap'>
					<table className='table'>
						<thead>
							<tr>
								<th>Код</th>
								<th>Наименование</th>
								<th>Цена</th>
								<th>Остаток</th>
								<th>Действия</th>
							</tr>
						</thead>
						<tbody>
							{products.map(p => (
								<tr key={p.id}>
									<td>{p.id}</td>
									<td>
										{p.name}
										<div className='muted small'>{p.description}</div>
									</td>
									<td>{formatMoney(p.price)}</td>
									<td className={p.stock === 0 ? 'danger' : ''}>{p.stock}</td>
									<td className='row'>
										<button
											className='btn btn--outline btn--sm'
											onClick={() => openForm(p)}
										>
											Изменить
										</button>
										<button
											className='btn btn--danger btn--sm'
											onClick={() => remove(p)}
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

			<Modal
				open={Boolean(editing)}
				title={editing?.id ? `Товар №${editing.id}` : 'Новый товар'}
				onClose={() => setEditing(null)}
			>
				<form className='form' onSubmit={submit}>
					<label className='label'>
						Наименование *
						<input
							className='input'
							value={form.name}
							required
							minLength={2}
							maxLength={200}
							onChange={e => setForm({ ...form, name: e.target.value })}
						/>
					</label>
					<div className='grid grid--2'>
						<label className='label'>
							Цена, ₽ *
							<input
								className='input'
								type='number'
								step='0.01'
								min='0'
								value={form.price}
								required
								onChange={e => setForm({ ...form, price: e.target.value })}
							/>
						</label>
						<label className='label'>
							Остаток, шт. *
							<input
								className='input'
								type='number'
								step='1'
								min='0'
								value={form.stock}
								required
								onChange={e => setForm({ ...form, stock: e.target.value })}
							/>
						</label>
					</div>
					<button className='btn btn--primary btn--block' disabled={busy}>
						{busy ? 'Сохранение…' : 'Сохранить'}
					</button>
				</form>
			</Modal>
		</div>
	)
}
