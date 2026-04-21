import { useState } from 'react'
import { useAuthStore } from '../stores/authStore'
import { useUIStore } from '../stores/uiStore'

export function LoginPage() {
  const [mode, setMode] = useState<'email' | 'phone'>('email')
  const [method, setMethod] = useState<'login' | 'register'>('login')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [password, setPassword] = useState('')
  const [username, setUsername] = useState('')
  const [otp, setOtp] = useState('')
  const [otpSent, setOtpSent] = useState(false)
  const [error, setError] = useState('')
  
  const { loginWithEmail, loginWithPhone, registerWithEmail, registerWithPhone, sendOtp, verifyOtp, isLoading } = useAuthStore()
  const { addToast } = useUIStore()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    
    try {
      if (mode === 'email') {
        if (method === 'login') {
          await loginWithEmail(email, password)
        } else {
          const result = await registerWithEmail(email, password, username || undefined) as { needsEmailVerification?: boolean; message?: string }
          if (result.needsEmailVerification) {
            addToast(result.message || '请查收邮箱验证邮件', 'success')
            setMethod('login')
            setEmail('')
            setPassword('')
            setUsername('')
            return
          }
        }
      } else {
        if (!otpSent) {
          await sendOtp(phone)
          setOtpSent(true)
          return
        } else {
          await verifyOtp(phone, otp)
        }
      }
      addToast('登录成功', 'success')
    } catch (e) {
      setError(String(e))
    }
  }

  const handlePhoneLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    try {
      await loginWithPhone(phone, password)
      addToast('登录成功', 'success')
    } catch (e) {
      setError(String(e))
    }
  }

  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      background: 'var(--bg-main)',
      padding: 'var(--space-4)',
    }}>
      <div style={{
        width: '100%',
        maxWidth: 400,
        background: 'var(--bg-surface)',
        borderRadius: 'var(--radius-xl)',
        padding: 'var(--space-10)',
        boxShadow: '0 4px 24px rgba(0,0,0,0.08)',
      }}>
        <div style={{ textAlign: 'center', marginBottom: 'var(--space-8)' }}>
          <h1 style={{ fontSize: 'var(--text-2xl)', fontWeight: 700, color: 'var(--neutral-900)' }}>
            {method === 'login' ? '登录' : '注册'}
          </h1>
          <p style={{ fontSize: 'var(--text-sm)', color: 'var(--neutral-400)', marginTop: 'var(--space-2)' }}>
            {method === 'login' ? '欢迎回来' : '创建账号'}
          </p>
        </div>

        <div style={{
          display: 'flex',
          background: 'var(--neutral-50)',
          borderRadius: 'var(--radius-lg)',
          padding: 4,
          marginBottom: 'var(--space-6)',
        }}>
          <button
            type="button"
            onClick={() => { setMode('email'); setError(''); setOtpSent(false) }}
            style={{
              flex: 1,
              padding: 'var(--space-2)',
              border: 'none',
              borderRadius: 'var(--radius-md)',
              fontSize: 'var(--text-sm)',
              fontWeight: 500,
              cursor: 'pointer',
              background: mode === 'email' ? 'white' : 'transparent',
              color: mode === 'email' ? 'var(--neutral-900)' : 'var(--neutral-400)',
              boxShadow: mode === 'email' ? '0 1px 3px rgba(0,0,0,0.1)' : 'none',
            }}
          >
            邮箱
          </button>
          <button
            type="button"
            onClick={() => { setMode('phone'); setError(''); setOtpSent(false) }}
            style={{
              flex: 1,
              padding: 'var(--space-2)',
              border: 'none',
              borderRadius: 'var(--radius-md)',
              fontSize: 'var(--text-sm)',
              fontWeight: 500,
              cursor: 'pointer',
              background: mode === 'phone' ? 'white' : 'transparent',
              color: mode === 'phone' ? 'var(--neutral-900)' : 'var(--neutral-400)',
              boxShadow: mode === 'phone' ? '0 1px 3px rgba(0,0,0,0.1)' : 'none',
            }}
          >
            手机号
          </button>
        </div>

        {error && (
          <div style={{
            padding: 'var(--space-3)',
            background: '#fef2f2',
            borderRadius: 'var(--radius-md)',
            color: '#dc2626',
            fontSize: 'var(--text-sm)',
            marginBottom: 'var(--space-4)',
          }}>
            {error}
          </div>
        )}

        <form onSubmit={mode === 'phone' && !otpSent && method === 'login' ? handlePhoneLogin : handleSubmit}>
          {mode === 'email' && method === 'register' && (
            <div style={{ marginBottom: 'var(--space-4)' }}>
              <label style={{ fontSize: 'var(--text-sm)', color: 'var(--neutral-600)', display: 'block', marginBottom: 'var(--space-2)' }}>
                用户名
              </label>
              <input
                type="text"
                value={username}
                onChange={e => setUsername(e.target.value)}
                placeholder="可选"
                style={{
                  width: '100%',
                  padding: 'var(--space-3)',
                  border: '1px solid var(--border)',
                  borderRadius: 'var(--radius-md)',
                  fontSize: 'var(--text-sm)',
                  outline: 'none',
                  boxSizing: 'border-box',
                }}
              />
            </div>
          )}

          {mode === 'email' ? (
            <>
              <div style={{ marginBottom: 'var(--space-4)' }}>
                <label style={{ fontSize: 'var(--text-sm)', color: 'var(--neutral-600)', display: 'block', marginBottom: 'var(--space-2)' }}>
                  邮箱
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  required
                  placeholder="your@email.com"
                  style={{
                    width: '100%',
                    padding: 'var(--space-3)',
                    border: '1px solid var(--border)',
                    borderRadius: 'var(--radius-md)',
                    fontSize: 'var(--text-sm)',
                    outline: 'none',
                    boxSizing: 'border-box',
                  }}
                />
              </div>
              <div style={{ marginBottom: 'var(--space-6)' }}>
                <label style={{ fontSize: 'var(--text-sm)', color: 'var(--neutral-600)', display: 'block', marginBottom: 'var(--space-2)' }}>
                  密码
                </label>
                <input
                  type="password"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  required
                  minLength={6}
                  placeholder="至少6位"
                  style={{
                    width: '100%',
                    padding: 'var(--space-3)',
                    border: '1px solid var(--border)',
                    borderRadius: 'var(--radius-md)',
                    fontSize: 'var(--text-sm)',
                    outline: 'none',
                    boxSizing: 'border-box',
                  }}
                />
              </div>
            </>
          ) : (
            <>
              {!otpSent ? (
                <>
                  <div style={{ marginBottom: 'var(--space-4)' }}>
                    <label style={{ fontSize: 'var(--text-sm)', color: 'var(--neutral-600)', display: 'block', marginBottom: 'var(--space-2)' }}>
                      手机号
                    </label>
                    <input
                      type="tel"
                      value={phone}
                      onChange={e => setPhone(e.target.value)}
                      required
                      pattern="^\+?[1-9]\d{1,14}$"
                      placeholder="+86 138 0000 0000"
                      style={{
                        width: '100%',
                        padding: 'var(--space-3)',
                        border: '1px solid var(--border)',
                        borderRadius: 'var(--radius-md)',
                        fontSize: 'var(--text-sm)',
                        outline: 'none',
                        boxSizing: 'border-box',
                      }}
                    />
                  </div>
                  {method === 'login' && (
                    <div style={{ marginBottom: 'var(--space-6)' }}>
                      <label style={{ fontSize: 'var(--text-sm)', color: 'var(--neutral-600)', display: 'block', marginBottom: 'var(--space-2)' }}>
                        密码
                      </label>
                      <input
                        type="password"
                        value={password}
                        onChange={e => setPassword(e.target.value)}
                        required
                        minLength={6}
                        placeholder="至少6位"
                        style={{
                          width: '100%',
                          padding: 'var(--space-3)',
                          border: '1px solid var(--border)',
                          borderRadius: 'var(--radius-md)',
                          fontSize: 'var(--text-sm)',
                          outline: 'none',
                          boxSizing: 'border-box',
                        }}
                      />
                    </div>
                  )}
                </>
              ) : (
                <div style={{ marginBottom: 'var(--space-6)' }}>
                  <label style={{ fontSize: 'var(--text-sm)', color: 'var(--neutral-600)', display: 'block', marginBottom: 'var(--space-2)' }}>
                    验证码
                  </label>
                  <input
                    type="text"
                    value={otp}
                    onChange={e => setOtp(e.target.value)}
                    required
                    maxLength={6}
                    placeholder="输入6位验证码"
                    style={{
                      width: '100%',
                      padding: 'var(--space-3)',
                      border: '1px solid var(--border)',
                      borderRadius: 'var(--radius-md)',
                      fontSize: 'var(--text-sm)',
                      outline: 'none',
                      boxSizing: 'border-box',
                    }}
                  />
                </div>
              )}
            </>
          )}

          <button
            type="submit"
            disabled={isLoading}
            style={{
              width: '100%',
              padding: 'var(--space-3)',
              background: 'var(--primary-500)',
              color: 'white',
              border: 'none',
              borderRadius: 'var(--radius-md)',
              fontSize: 'var(--text-sm)',
              fontWeight: 600,
              cursor: isLoading ? 'not-allowed' : 'pointer',
              opacity: isLoading ? 0.7 : 1,
            }}
          >
            {isLoading ? '处理中...' : mode === 'phone' && !otpSent && method !== 'login' ? '发送验证码' : (method === 'login' ? '登录' : '注册')}
          </button>
        </form>

        <div style={{ marginTop: 'var(--space-6)', textAlign: 'center' }}>
          <button
            onClick={() => { setMethod(m => m === 'login' ? 'register' : 'login'); setError(''); setOtpSent(false) }}
            style={{
              background: 'none',
              border: 'none',
              fontSize: 'var(--text-sm)',
              color: 'var(--neutral-500)',
              cursor: 'pointer',
            }}
          >
            {method === 'login' ? (
              <>没有账号？<span style={{ color: 'var(--primary-500)', fontWeight: 500 }}>立即注册</span></>
            ) : (
              <>已有账号？<span style={{ color: 'var(--primary-500)', fontWeight: 500 }}>立即登录</span></>
            )}
          </button>
        </div>
      </div>
    </div>
  )
}
