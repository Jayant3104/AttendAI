import { useSelector, useDispatch } from 'react-redux'
import { setUser, clearUser } from '../store/authSlice'
import { authApi } from '../api'
import { useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import { useEffect, useRef, useCallback, useState } from 'react'
import { updateCurrentSession } from '../store/attendanceSlice'

// ─── useAuth ─────────────────────────────────────────────────────────────────

export function useAuth() {
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const { user, userType, isLoggedIn } = useSelector((s) => s.auth)

  const logout = async () => {
    try {
      await authApi.logout()
    } catch {}
    dispatch(clearUser())
    navigate('/')
    toast.success('Logged out successfully')
  }

  const loginFaculty = async (credentials) => {
    const { data } = await authApi.facultyLogin(credentials)
    dispatch(setUser({ user: data.user, userType: 'faculty' }))
    return data
  }

  const loginStudent = async (credentials) => {
    const { data } = await authApi.studentLogin(credentials)
    dispatch(setUser({ user: data.user, userType: 'student' }))
    return data
  }

  return { user, userType, isLoggedIn, logout, loginFaculty, loginStudent }
}

// ─── useWebSocket ─────────────────────────────────────────────────────────────

export function useWebSocket(sessionId, onMessage) {
  const wsRef = useRef(null)
  const [connected, setConnected] = useState(false)
  const [status, setStatus] = useState(null)

  useEffect(() => {
    if (!sessionId) return

    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:'
    const wsUrl = `${protocol}//${window.location.host}/api/v1/ws/session/${sessionId}`

    const connect = () => {
      const ws = new WebSocket(wsUrl)
      wsRef.current = ws

      ws.onopen = () => {
        setConnected(true)
        setStatus('connected')
      }

      ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data)
          if (data.type === 'session_update') {
            onMessage?.(data)
            setStatus(data.status)
          }
        } catch {}
      }

      ws.onclose = () => {
        setConnected(false)
        setStatus('disconnected')
        setTimeout(connect, 3000)
      }

      ws.onerror = () => {
        ws.close()
      }
    }

    connect()

    return () => {
      wsRef.current?.close()
    }
  }, [sessionId])

  const send = useCallback((msg) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(typeof msg === 'string' ? msg : JSON.stringify(msg))
    }
  }, [])

  return { connected, status, send }
}

// ─── useWebcam ────────────────────────────────────────────────────────────────

export function useWebcam() {
  const webcamRef = useRef(null)
  const [screenshot, setScreenshot] = useState(null)
  const [facingMode, setFacingMode] = useState('user')

  const capture = useCallback(() => {
    if (!webcamRef.current) return null
    const imageSrc = webcamRef.current.getScreenshot()
    setScreenshot(imageSrc)
    return imageSrc
  }, [])

  const reset = useCallback(() => setScreenshot(null), [])

  const toggleCamera = useCallback(() => {
    setFacingMode((prev) => (prev === 'user' ? 'environment' : 'user'))
  }, [])

  return { webcamRef, screenshot, capture, reset, facingMode, toggleCamera }
}

// ─── useDebounce ──────────────────────────────────────────────────────────────

export function useDebounce(value, delay = 400) {
  const [debounced, setDebounced] = useState(value)
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay)
    return () => clearTimeout(t)
  }, [value, delay])
  return debounced
}
