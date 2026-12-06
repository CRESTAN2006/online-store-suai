import { useState } from 'react'
import AdminProducts from './AdminProducts'
import AdminOrders from './AdminOrders'
import AdminUsers from './AdminUsers'

const TABS = [
	['products', 'Товары'],
	['orders', 'Заказы'],
	['users', 'Пользователи'],
]

export default function Admin() {
	const [tab, setTab] = useState('products')

	return (
		<section className='section'>
			<div className='container'>
				<div className='section__head'>
					<h2 className='section__title'>Панель администратора</h2>
					<p className='section__subtitle'>
						Управление каталогом, заказами и учётными записями
					</p>
				</div>

				<div className='tabs no-print'>
					{TABS.map(([key, title]) => (
						<button
							key={key}
							className={`tab ${tab === key ? 'tab--active' : ''}`}
							onClick={() => setTab(key)}
						>
							{title}
						</button>
					))}
				</div>

				{tab === 'products' && <AdminProducts />}
				{tab === 'orders' && <AdminOrders />}
				{tab === 'users' && <AdminUsers />}
			</div>
		</section>
	)
}
