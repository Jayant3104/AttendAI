import { useEffect, useState } from 'react'
import { useSearchParams, Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { CheckCircle, XCircle, Loader2, Brain } from 'lucide-react'
import { authApi } from '../../api'

export default function VerifyEmail() {
  const [searchParams] = useSearchParams()
  const [status, setStatus] = useState('loading') // loading | success | error
  const [message, setMessage] = useState('')

  const token = searchParams.get('token')
  const type = searchParams.get('type')

  useEffect(() => {
    if (!token || !type) {
      setStatus('error')
      setMessage('Invalid verification link — missing token or type.')
      return
    }

    authApi.verifyEmail(token, type)
      .then((res) => {
        setStatus('success')
        setMessage(res.data?.message || 'Email verified successfully!')
      })
      .catch((err) => {
        setStatus('error')
        setMessage(
          err.response?.data?.detail ||
          'Verification failed. The link may be expired or already used.'
        )
      })
  }, [token, type])

  const loginPath = type === 'faculty' ? '/faculty/login' : '/student/login'

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary-50 via-white to-secondary-50 flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md"
      >
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center gap-2">
            <div className="w-10 h-10 bg-gradient-to-br from-primary-600 to-secondary-600 rounded-2xl flex items-center justify-center shadow-md">
              <Brain className="w-5 h-5 text-white" />
            </div>
            <span className="font-heading font-black text-2xl text-gradient">AttendAI</span>
          </div>
        </div>

        <div className="card shadow-xl border-0 text-center py-10 px-8 space-y-6">
          {status === 'loading' && (
            <>
              <div className="w-16 h-16 bg-primary-50 rounded-2xl flex items-center justify-center mx-auto">
                <Loader2 className="w-8 h-8 text-primary-600 animate-spin" />
              </div>
              <div>
                <h2 className="text-xl font-heading font-bold text-gray-900">Verifying your email…</h2>
                <p className="text-gray-400 text-sm mt-1">Please wait a moment</p>
              </div>
            </>
          )}

          {status === 'success' && (
            <>
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ type: 'spring', stiffness: 200, damping: 12 }}
                className="w-16 h-16 bg-green-100 rounded-2xl flex items-center justify-center mx-auto"
              >
                <CheckCircle className="w-8 h-8 text-green-600" />
              </motion.div>
              <div>
                <h2 className="text-xl font-heading font-bold text-gray-900">Email Verified!</h2>
                <p className="text-gray-500 text-sm mt-2">{message}</p>
              </div>
              <Link
                to={loginPath}
                className="btn-primary inline-flex justify-center w-full"
              >
                Continue to Login →
              </Link>
            </>
          )}

          {status === 'error' && (
            <>
              <div className="w-16 h-16 bg-red-100 rounded-2xl flex items-center justify-center mx-auto">
                <XCircle className="w-8 h-8 text-red-500" />
              </div>
              <div>
                <h2 className="text-xl font-heading font-bold text-gray-900">Verification Failed</h2>
                <p className="text-gray-500 text-sm mt-2">{message}</p>
              </div>
              <div className="space-y-3">
                <Link
                  to={loginPath}
                  className="btn-primary inline-flex justify-center w-full"
                >
                  Go to Login
                </Link>
                <Link
                  to="/"
                  className="btn-ghost inline-flex justify-center w-full text-sm"
                >
                  Back to Home
                </Link>
              </div>
            </>
          )}
        </div>
      </motion.div>
    </div>
  )
}
