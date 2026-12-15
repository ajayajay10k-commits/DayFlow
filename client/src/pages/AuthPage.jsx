import { useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { ArrowRight, Check, Sprout } from 'lucide-react'
import { useAuth } from '../auth/useAuth.js'

export function AuthPage({ mode = 'login' }) {
  const isRegister = mode === 'register'
  const { user, signIn, signUp } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({ name: '', email: '', password: '' })
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  if (user) return <Navigate to="/" replace />

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      if (isRegister) await signUp(form)
      else await signIn({ email: form.email, password: form.password })
      navigate('/', { replace: true })
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className="auth-page">
      <section className="auth-story"><div className="auth-brand"><span className="brand-icon"><Sprout size={19} /></span>dayflow</div><div className="story-content"><span className="eyebrow light-eyebrow">A LITTLE BETTER, EVERY DAY</span><h1>Build a life<br />you feel good in.</h1><p>Make space for the habits that matter. Progress starts with showing up.</p><div className="story-checks"><span><Check size={15} /> A calmer kind of consistency</span><span><Check size={15} /> Your progress, all in one place</span><span><Check size={15} /> Made for real life, not perfection</span></div></div><div className="story-footer">A thoughtful space for your everyday.</div><div className="story-orb orb-one" /><div className="story-orb orb-two" /></section>
      <section className="auth-form-side"><div className="auth-form-wrap"><span className="eyebrow">YOUR DAILY RESET</span><h2>{isRegister ? 'Create your account' : 'Welcome back'}</h2><p className="auth-subtitle">{isRegister ? 'Start with one small habit. Build from there.' : 'Pick up where you left off.'}</p>
        <form onSubmit={handleSubmit} className="auth-form">
          {isRegister && <label>Your name<input required minLength={2} maxLength={60} autoComplete="name" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} placeholder="Alex Morgan" /></label>}
          <label>Email address<input required type="email" autoComplete="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} placeholder="you@example.com" /></label>
          <label>Password<input required type="password" minLength={isRegister ? 12 : 1} maxLength={72} autoComplete={isRegister ? 'new-password' : 'current-password'} value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} placeholder={isRegister ? 'At least 12 characters' : 'Your password'} />{isRegister && <span className="field-hint">Use at least 12 characters.</span>}</label>
          {error && <div className="error-message" role="alert">{error}</div>}
          <button className="primary-button auth-submit" disabled={submitting}>{submitting ? 'Please wait…' : isRegister ? 'Create account' : 'Sign in'}<ArrowRight size={17} /></button>
        </form>
        <p className="auth-switch">{isRegister ? 'Already have an account?' : 'New to Dayflow?'} <Link to={isRegister ? '/login' : '/register'}>{isRegister ? 'Sign in' : 'Create an account'}</Link></p>
        <p className="auth-privacy">Your personal progress stays yours.</p>
      </div></section>
    </main>
  )
}
