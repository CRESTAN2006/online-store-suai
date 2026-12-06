import { createSlice, createAsyncThunk } from '@reduxjs/toolkit'
import api, { getErrorMessage } from '../api/client'

const CART_KEY = 'is_im_cart'

const readCart = () => {
	try {
		const parsed = JSON.parse(localStorage.getItem(CART_KEY) || '[]')
		return Array.isArray(parsed) ? parsed : []
	} catch {
		return []
	}
}

export const checkout = createAsyncThunk(
	'cart/checkout',
	async (payload, { rejectWithValue }) => {
		try {
			const { data } = await api.post('/orders', payload)
			return data.order
		} catch (e) {
			return rejectWithValue(getErrorMessage(e))
		}
	},
)

const cartSlice = createSlice({
	name: 'cart',
	initialState: { items: readCart(), submitting: false },
	reducers: {
		addItem(state, action) {
			const product = action.payload
			const existing = state.items.find(i => i.id === product.id)
			if (existing) {
				existing.quantity = Math.min(existing.quantity + 1, product.stock)
			} else {
				state.items.push({
					id: product.id,
					name: product.name,
					price: Number(product.price),
					stock: Number(product.stock),
					quantity: 1,
				})
			}
		},
		setQuantity(state, action) {
			const { id, quantity } = action.payload
			const item = state.items.find(i => i.id === id)
			if (!item) return
			item.quantity = Math.max(1, Math.min(Number(quantity) || 1, item.stock))
		},
		removeItem(state, action) {
			state.items = state.items.filter(i => i.id !== action.payload)
		},
		clearCart(state) {
			state.items = []
		},
	},
	extraReducers: builder => {
		builder
			.addCase(checkout.pending, state => {
				state.submitting = true
			})
			.addCase(checkout.fulfilled, state => {
				state.submitting = false
				state.items = []
			})
			.addCase(checkout.rejected, state => {
				state.submitting = false
			})
	},
})

export const { addItem, setQuantity, removeItem, clearCart } = cartSlice.actions
export const selectCartCount = state =>
	state.cart.items.reduce((s, i) => s + i.quantity, 0)
export const selectCartTotal = state =>
	Math.round(
		state.cart.items.reduce((s, i) => s + i.price * i.quantity, 0) * 100,
	) / 100
export default cartSlice.reducer
