import { createSlice } from '@reduxjs/toolkit'

const initialState = {
  user: null,
  userType: null, // 'faculty' | 'student'
  isLoggedIn: false,
  isLoading: false,
}

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    setUser(state, action) {
      state.user = action.payload.user
      state.userType = action.payload.userType
      state.isLoggedIn = true
    },
    clearUser(state) {
      state.user = null
      state.userType = null
      state.isLoggedIn = false
    },
    setLoading(state, action) {
      state.isLoading = action.payload
    },
    updateUser(state, action) {
      if (state.user) {
        state.user = { ...state.user, ...action.payload }
      }
    },
  },
})

export const { setUser, clearUser, setLoading, updateUser } = authSlice.actions
export default authSlice.reducer
