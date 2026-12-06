import { useEffect } from 'react'

export default function Modal({
	open,
	title,
	onClose,
	children,
	wide = false,
}) {
	useEffect(() => {
		if (!open) return undefined
		const onKey = e => e.key === 'Escape' && onClose()
		document.addEventListener('keydown', onKey)
		document.body.style.overflow = 'hidden'
		return () => {
			document.removeEventListener('keydown', onKey)
			document.body.style.overflow = ''
		}
	}, [open, onClose])

	if (!open) return null

	return (
		<div
			className='overlay'
			onMouseDown={e => e.target === e.currentTarget && onClose()}
		>
			<div
				className={`modal ${wide ? 'modal--wide' : ''}`}
				role='dialog'
				aria-modal='true'
			>
				<div className='modal__head'>
					<h3>{title}</h3>
					<button
						className='modal__close'
						onClick={onClose}
						aria-label='Закрыть'
					>
						✕
					</button>
				</div>
				<div className='modal__body'>{children}</div>
			</div>
		</div>
	)
}
