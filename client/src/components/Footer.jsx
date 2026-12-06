export default function Footer() {
	return (
		<footer className='footer'>
			<div className='container footer__inner'>
				<div>
					<strong>TechZone</strong> — ИС «Интернет-магазин» (ИС-ИМ-2026)
					<div className='muted'>Курсовая работа. Крестьянов Д. В.</div>
				</div>
				<div className='muted'>
					г. Москва, ул. Примерная, 10 · +7 (911) 003-90-16 ·
					support@techzone.local
				</div>
				<div className='muted'>
					© {new Date().getFullYear()} Все права защищены
				</div>
			</div>
		</footer>
	)
}
