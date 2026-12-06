import { configureStore } from '@reduxjs/toolkit'
import auth from './authSlice'
import cart from './cartSlice'
import ui from './uiSlice'

export const store = configureStore({ reducer: { auth, cart, ui } })

store.subscribe(() => {
	localStorage.setItem(
		'is_im_cart',
		JSON.stringify(store.getState().cart.items),
	)
})
