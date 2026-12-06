import { useEffect } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { clearToast } from '../store/uiSlice'

export default function Toast() {
	const toast = useSelector(s => s.ui.toast)
	const dispatch = useDispatch()

	useEffect(() => {
		if (!toast) return undefined
		const timer = setTimeout(() => dispatch(clearToast()), 4000)
		return () => clearTimeout(timer)
	}, [toast, dispatch])

	if (!toast) return null
	return <div className={`toast toast--${toast.type}`}>{toast.message}</div>
}
