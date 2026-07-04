import { useState } from 'react'
import { sendPasswordResetEmail } from 'firebase/auth'
import { useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import { auth } from '../lib/firebase.js'

function ArrowBackIcon() {
  return (
    <svg aria-hidden="true" className="h-[18px] w-[18px]" fill="none" viewBox="0 0 24 24">
      <path
        d="m15 18-6-6 6-6"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="2.2"
      />
    </svg>
  )
}

function MailIcon() {
  return (
    <svg aria-hidden="true" className="h-[18px] w-[18px]" fill="none" viewBox="0 0 24 24">
      <path
        d="M3.75 6.75h16.5v10.5H3.75V6.75Z"
        rx="2"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.8"
      />
      <path
        d="m4.5 7.5 7.5 6 7.5-6"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.8"
      />
    </svg>
  )
}

function SendIcon() {
  return (
    <svg aria-hidden="true" className="h-5 w-5" fill="none" viewBox="0 0 24 24">
      <path
        d="m4 12 15-7-3 14-4.5-5.5L4 12Z"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.8"
      />
      <path
        d="M11.5 13.5 19 5"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.8"
      />
    </svg>
  )
}

function CheckCircleIcon() {
  return (
    <svg aria-hidden="true" className="h-[18px] w-[18px]" fill="none" viewBox="0 0 24 24">
      <circle cx="12" cy="12" r="9" fill="currentColor" opacity="0.12" />
      <path
        d="m8.2 12.2 2.5 2.5 5.1-5.4"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="2"
      />
    </svg>
  )
}

function SpinnerIcon() {
  return (
    <svg aria-hidden="true" className="h-5 w-5 animate-spin" fill="none" viewBox="0 0 24 24">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
      <path
        className="opacity-90"
        d="M22 12a10 10 0 0 0-10-10"
        stroke="currentColor"
        strokeLinecap="round"
        strokeWidth="4"
      />
    </svg>
  )
}

function getResetErrorMessage(error) {
  const code = error?.code || ''

  if (code === 'auth/user-not-found') {
    return 'No account found with this email'
  }

  if (code === 'auth/invalid-email') {
    return 'Enter a valid email address'
  }

  if (code) {
    return code.replace('auth/', '').replace(/-/g, ' ')
  }

  return 'Unable to send reset link'
}

function ForgotPassword() {
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [error, setError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [showSuccess, setShowSuccess] = useState(false)

  const handleSubmit = async (event) => {
    event.preventDefault()

    const trimmedEmail = email.trim()

    if (!trimmedEmail) {
      setError('Email is required')
      return
    }

    const isValidEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)

    if (!isValidEmail) {
      setError('Enter a valid email address')
      return
    }

    try {
      setError('')
      setIsSubmitting(true)
      await sendPasswordResetEmail(auth, trimmedEmail)
      setShowSuccess(true)
    } catch (submitError) {
      toast.error(getResetErrorMessage(submitError))
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <main className="flex min-h-[max(884px,100dvh)] justify-center bg-[#fcf9f8]">
      <div className="flex min-h-screen w-full max-w-[390px] flex-col bg-[#fcf9f8]">
        <header className="w-full px-6 pt-[64px]">
          <button
            type="button"
            onClick={() => navigate('/login')}
            className="mb-[40px] flex h-[36px] w-[36px] items-center justify-center rounded-full bg-[#f5f5f5] text-[#1c1b1b] transition-transform active:scale-95"
          >
            <ArrowBackIcon />
          </button>
        </header>

        <section className="flex flex-1 flex-col items-center px-6">
          <div className="relative mb-[32px] flex h-[96px] w-[96px] items-center justify-center">
            <div className="absolute inset-0 animate-[spin_10s_linear_infinite] rounded-full border-2 border-dashed border-[#bccac1]" />
            <div className="z-10 flex h-[80px] w-[80px] items-center justify-center rounded-full bg-[#f0faf6] text-[#00694c]">
              <svg aria-hidden="true" className="h-9 w-9" fill="none" viewBox="0 0 24 24">
                <path
                  d="M3.75 6.75h16.5v10.5H3.75V6.75Z"
                  rx="2"
                  stroke="currentColor"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="1.8"
                />
                <path
                  d="m4.5 7.5 7.5 6 7.5-6"
                  stroke="currentColor"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="1.8"
                />
              </svg>
            </div>
          </div>

          <div className="mb-[32px] w-full text-left">
            <h1 className="text-[22px] font-semibold leading-7 tracking-[-0.01em] text-[#1c1b1b]">
              Forgot your password?
            </h1>
            <p className="mt-2 text-[14px] leading-[1.5] text-[#6d7a73]">
              No worries! Enter your email and we&apos;ll send you a reset link.
            </p>
          </div>

          <form className="w-full" onSubmit={handleSubmit}>
            <div className="mb-[24px] w-full">
              <label
                htmlFor="forgot-email"
                className="mb-[6px] block text-[13px] font-semibold text-[#1c1b1b]"
              >
                Email address
              </label>
              <div className="relative">
                <div className="absolute left-4 top-1/2 -translate-y-1/2 text-[#6d7a73]">
                  <MailIcon />
                </div>
                <input
                  id="forgot-email"
                  type="email"
                  value={email}
                  onChange={(event) => {
                    setEmail(event.target.value)
                    setError('')
                  }}
                  disabled={showSuccess}
                  placeholder="owner@restaurant.com"
                  className="h-[52px] w-full rounded-[12px] border-[1.5px] border-[#bccac1] bg-white pl-[44px] pr-4 text-[15px] text-[#1c1b1b] transition-colors placeholder:text-[#6d7a73]/70 focus:border-[#00694c] focus:outline-none disabled:cursor-not-allowed disabled:bg-[#f6f3f2] disabled:text-[#6d7a73]"
                />
              </div>
              {error ? <p className="mt-2 text-[11px] font-medium text-[#ba1a1a]">{error}</p> : null}
            </div>

            {!showSuccess ? (
              <button
                type="submit"
                disabled={isSubmitting}
                className="flex h-[56px] w-full items-center justify-center gap-3 rounded-[16px] bg-[#00694c] shadow-[0_4px_20px_rgba(0,104,76,0.28)] transition-all active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-80"
              >
                {isSubmitting ? <SpinnerIcon /> : <SendIcon />}
                <span className="text-[17px] font-semibold text-white">
                  {isSubmitting ? 'Sending...' : 'Send Reset Link'}
                </span>
              </button>
            ) : null}
          </form>

          {showSuccess ? (
            <div className="mt-4 w-full rounded-[12px] border border-[#9fe1cb] bg-[#e1f5ee] p-[14px_16px]">
              <div className="flex items-center gap-2 text-[#00694c]">
                <CheckCircleIcon />
                <span className="text-[14px] font-semibold text-[#085041]">Reset link sent!</span>
              </div>
              <p className="mt-1.5 text-[13px] leading-[1.5] text-[#3d4943]">
                Check your email at {email.trim()}. Link expires in 15 minutes.
              </p>
            </div>
          ) : null}

          <div className="mt-[32px] w-full pb-10">
            <button
              type="button"
              onClick={() => navigate('/login')}
              className="flex items-center gap-[6px] text-[#00694c] transition-transform active:scale-95"
            >
              <span className="text-[#6d7a73]">
                <ArrowBackIcon />
              </span>
              <span className="text-[14px] font-semibold">Back to Login</span>
            </button>
          </div>
        </section>
      </div>
    </main>
  )
}

export default ForgotPassword
