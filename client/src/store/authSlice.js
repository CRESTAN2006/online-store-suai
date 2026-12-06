import { createSlice, createAsyncThunk } from '@reduxjs/toolkit'
import api, { getErrorMessage, TOKEN_KEY } from '../api/client'

export const login = createAsyncThunk(
	'auth/login',
	async (payload, { rejectWithValue }) => {
		try {
			const { data } = await api.post('/auth/login', payload)
			localStorage.setItem(TOKEN_KEY, data.token)
			return data.user
		} catch (e) {
			return rejectWithValue(getErrorMessage(e))
		}
	},
)

export const register = createAsyncThunk(
	'auth/register',
	async (payload, { rejectWithValue }) => {
		try {
			const { data } = await api.post('/auth/register', payload)
			localStorage.setItem(TOKEN_KEY, data.token)
			return data.user
		} catch (e) {
			return rejectWithValue(getErrorMessage(e))
		}
	},
)

export const loadMe = createAsyncThunk(
	'auth/me',
	async (_, { rejectWithValue }) => {
		try {
			const { data } = await api.get('/auth/me')
			return data.user
		} catch (e) {
			localStorage.removeItem(TOKEN_KEY)
			return rejectWithValue(getErrorMessage(e))
		}
	},
)

const initialState = { user: null, initialized: false, loading: false }

const authSlice = createSlice({
	name: 'auth',
	initialState,
	reducers: {
		logout(state) {
			localStorage.removeItem(TOKEN_KEY)
			state.user = null
			state.initialized = true
		},
		markInitialized(state) {
			state.initialized = true
		},
	},
	extraReducers: builder => {
		builder
			.addCase(loadMe.fulfilled, (state, action) => {
				state.user = action.payload
				state.initialized = true
			})
			.addCase(loadMe.rejected, state => {
				state.user = null
				state.initialized = true
			})
			.addCase(login.fulfilled, (state, action) => {
				state.user = action.payload
				state.initialized = true
			})
			.addCase(register.fulfilled, (state, action) => {
				state.user = action.payload
				state.initialized = true
			})
	},
})

export const { logout, markInitialized } = authSlice.actions
export default authSlice.reducer
