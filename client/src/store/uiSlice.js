import { createSlice } from '@reduxjs/toolkit'

const uiSlice = createSlice({
	name: 'ui',
	initialState: { authModal: null, cartOpen: false, toast: null },
	reducers: {
		openAuth(state, action) {
			state.authModal = action.payload || 'login'
		},
		closeAuth(state) {
			state.authModal = null
		},
		toggleCart(state, action) {
			state.cartOpen = action.payload ?? !state.cartOpen
		},
		showToast(state, action) {
			state.toast = {
				message: action.payload.message,
				type: action.payload.type || 'success',
			}
		},
		clearToast(state) {
			state.toast = null
		},
	},
})

export const { openAuth, closeAuth, toggleCart, showToast, clearToast } =
	uiSlice.actions
export default uiSlice.reducer
