import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import { useAuth } from '../context/AuthContext.jsx'
import { getRestaurant } from '../lib/restaurants.js'

function getGoogleLoginErrorMessage(error) {
  const code = error?.code || ''

  if (code === 'auth/unauthorized-domain') {
    return 'Google sign-in is blocked for this domain. Add the current public URL to Firebase Auth authorized domains.'
  }

  if (code === 'auth/popup-blocked') {
    return 'Google popup was blocked by the browser. Allow popups and try again.'
  }

  if (code === 'auth/popup-closed-by-user') {
    return 'Google popup was closed before sign-in finished.'
  }

  if (code === 'auth/cancelled-popup-request') {
    return 'Another Google sign-in popup was already in progress. Try again once.'
  }

  if (code === 'auth/operation-not-allowed') {
    return 'Google sign-in is not enabled in Firebase Authentication.'
  }

  if (code) {
    return `Google login failed: ${code}`
  }

  return 'Unable to continue with Google'
}

function MailIcon() {
  return (
    <svg
      aria-hidden="true"
      className="h-6 w-6"
      fill="none"
      viewBox="0 0 24 24"
      xmlns="http://www.w3.org/2000/svg"
    >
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

function LockIcon() {
  return (
    <svg
      aria-hidden="true"
      className="h-6 w-6"
      fill="none"
      viewBox="0 0 24 24"
      xmlns="http://www.w3.org/2000/svg"
    >
      <path
        d="M7.5 10.5V8.25a4.5 4.5 0 1 1 9 0v2.25"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.8"
      />
      <rect
        x="4.75"
        y="10.5"
        width="14.5"
        height="9.75"
        rx="2"
        stroke="currentColor"
        strokeWidth="1.8"
      />
      <path
        d="M12 14.75v1.75"
        stroke="currentColor"
        strokeLinecap="round"
        strokeWidth="1.8"
      />
    </svg>
  )
}

function EyeIcon() {
  return (
    <svg
      aria-hidden="true"
      className="h-6 w-6"
      fill="none"
      viewBox="0 0 24 24"
      xmlns="http://www.w3.org/2000/svg"
    >
      <path
        d="M2.25 12s3.75-6 9.75-6 9.75 6 9.75 6-3.75 6-9.75 6-9.75-6-9.75-6Z"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.8"
      />
      <circle cx="12" cy="12" r="3.25" stroke="currentColor" strokeWidth="1.8" />
    </svg>
  )
}

function EyeOffIcon() {
  return (
    <svg
      aria-hidden="true"
      className="h-6 w-6"
      fill="none"
      viewBox="0 0 24 24"
      xmlns="http://www.w3.org/2000/svg"
    >
      <path
        d="M3 3 21 21"
        stroke="currentColor"
        strokeLinecap="round"
        strokeWidth="1.8"
      />
      <path
        d="M10.73 5.22A10.95 10.95 0 0 1 12 5.15c6 0 9.75 6 9.75 6a17.7 17.7 0 0 1-3.47 3.93"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.8"
      />
      <path
        d="M6.63 6.64A17.47 17.47 0 0 0 2.25 12s3.75 6 9.75 6c1.38 0 2.65-.25 3.82-.69"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.8"
      />
      <path
        d="M9.88 9.88A3 3 0 1 0 14.12 14.12"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.8"
      />
    </svg>
  )
}

function SpinnerIcon() {
  return (
    <svg
      aria-hidden="true"
      className="h-5 w-5 animate-spin"
      fill="none"
      viewBox="0 0 24 24"
      xmlns="http://www.w3.org/2000/svg"
    >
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

function GoogleIcon() {
  return (
    <svg aria-hidden="true" className="h-5 w-5" viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg">
      <path
        d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5Z"
        fill="#EA4335"
      />
      <path
        d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65Z"
        fill="#4285F4"
      />
      <path
        d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19Z"
        fill="#FBBC05"
      />
      <path
        d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48Z"
        fill="#34A853"
      />
    </svg>
  )
}

function Login() {
  const { currentUser, loading, login, loginWithGoogle } = useAuth()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isGoogleLoading, setIsGoogleLoading] = useState(false)
  const [isRedirecting, setIsRedirecting] = useState(false)

  useEffect(() => {
    if (loading || !currentUser) {
      return
    }

    let isMounted = true

    async function redirectAuthenticatedUser() {
      try {
        setIsRedirecting(true)
        const restaurant = await getRestaurant(currentUser.uid)

        if (!isMounted) {
          return
        }

        navigate(restaurant?.onboardingComplete === true ? '/dashboard' : '/onboarding', {
          replace: true,
        })
      } catch {
        if (isMounted) {
          navigate('/onboarding', { replace: true })
        }
      } finally {
        if (isMounted) {
          setIsRedirecting(false)
        }
      }
    }

    redirectAuthenticatedUser()

    return () => {
      isMounted = false
    }
  }, [currentUser, loading, navigate])

  if (loading || isRedirecting || currentUser) {
    return null
  }

  const handleSubmit = async (event) => {
    event.preventDefault()

    try {
      setIsSubmitting(true)
      const userCredential = await login(email.trim(), password)
      const restaurant = await getRestaurant(userCredential.user.uid)
      navigate(restaurant?.onboardingComplete === true ? '/dashboard' : '/onboarding', { replace: true })
    } catch {
      toast.error('Invalid email or password')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleGoogleLogin = async () => {
    try {
      setIsGoogleLoading(true)
      const userCredential = await loginWithGoogle()
      const restaurant = await getRestaurant(userCredential.user.uid)
      navigate(restaurant?.onboardingComplete === true ? '/dashboard' : '/onboarding', {
        replace: true,
      })
    } catch (error) {
      console.error('Google login failed:', error)
      toast.error(getGoogleLoginErrorMessage(error))
    } finally {
      setIsGoogleLoading(false)
    }
  }

  return (
    <main className="flex min-h-[max(884px,100dvh)] w-full flex-col items-center bg-[#fcf9f8] px-6 font-sans text-[#1c1b1b] antialiased">
      <div className="flex min-h-screen w-full max-w-[390px] flex-col">
        <header className="mt-[80px] flex flex-col items-center text-center">
          <div className="mb-4 flex h-[56px] w-[56px] items-center justify-center rounded-xl bg-[#00694c] shadow-sm">
            <span className="select-none text-[28px] font-bold leading-none text-white">T</span>
          </div>
          <h1 className="mb-1 text-[24px] font-bold leading-[30px] text-[#1c1b1b]">Technorphic</h1>
          <p className="text-[14px] font-normal leading-[20px] text-[#3d4943]">
            AR Menu for Restaurants
          </p>
        </header>

        <section className="mt-[48px]">
          <h2 className="mb-2 text-[22px] font-semibold leading-[28px] tracking-[-0.01em] text-[#1c1b1b]">
            Welcome back 👋
          </h2>
          <p className="text-[14px] font-normal leading-[20px] text-[#3d4943]">
            Log in to manage your digital menu
          </p>
        </section>

        <form className="mt-[32px] flex flex-col gap-6" onSubmit={handleSubmit}>
          <div className="flex flex-col gap-2">
            <label className="text-[12px] font-semibold leading-4 tracking-[0.01em] text-[#1c1b1b]" htmlFor="email">
              Email or Phone
            </label>
            <div className="relative w-full">
              <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-4 text-[#6d7a73]">
                <MailIcon />
              </div>
              <input
                id="email"
                name="email"
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="owner@restaurant.com"
                autoComplete="email"
                required
                className="h-[52px] w-full rounded-[14px] border border-[#bccac1] bg-white pl-[44px] pr-4 text-[14px] font-normal leading-[20px] text-[#1c1b1b] outline-none transition-colors placeholder:text-[#bccac1] focus:border-[#00694c] focus:ring-1 focus:ring-[#00694c]"
              />
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <div className="flex w-full items-center justify-between">
              <label className="text-[12px] font-semibold leading-4 tracking-[0.01em] text-[#1c1b1b]" htmlFor="password">
                Password
              </label>
              <button
                type="button"
                onClick={() => navigate('/forgot-password')}
                className="bg-transparent p-0 text-[12px] font-semibold leading-4 tracking-[0.01em] text-[#00694c] transition-colors hover:text-[#008560]"
              >
                Forgot password?
              </button>
            </div>
            <div className="relative w-full">
              <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-4 text-[#6d7a73]">
                <LockIcon />
              </div>
              <input
                id="password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="••••••••"
                autoComplete="current-password"
                required
                className="h-[52px] w-full rounded-[14px] border border-[#bccac1] bg-white pl-[44px] pr-[44px] text-[14px] font-normal leading-[20px] text-[#1c1b1b] outline-none transition-colors placeholder:text-[#bccac1] focus:border-[#00694c] focus:ring-1 focus:ring-[#00694c]"
              />
              <button
                aria-label="Toggle password visibility"
                className="absolute inset-y-0 right-0 flex items-center pr-4 text-[#6d7a73] transition-colors hover:text-[#1c1b1b]"
                type="button"
                onClick={() => setShowPassword((value) => !value)}
              >
                {showPassword ? <EyeOffIcon /> : <EyeIcon />}
              </button>
            </div>
          </div>

          <button
            className="mt-2 flex h-[56px] w-full items-center justify-center rounded-xl bg-[#00694c] text-[18px] font-semibold leading-6 text-white shadow-[0_4px_16px_rgba(0,105,76,0.25)] transition-all active:scale-[0.98] hover:bg-[#008560] disabled:cursor-not-allowed disabled:opacity-80"
            type="submit"
            disabled={isSubmitting || isGoogleLoading}
          >
            {isSubmitting ? (
              <span className="flex items-center gap-2">
                <SpinnerIcon />
                Logging in...
              </span>
            ) : (
              'Log In'
            )}
          </button>
        </form>

        <div className="mb-8 mt-8 flex w-full items-center justify-center">
          <div className="h-px flex-1 bg-[#e5e2e1]" />
          <span className="relative z-10 px-4 text-[14px] font-normal leading-[20px] text-[#3d4943]">or</span>
          <div className="h-px flex-1 bg-[#e5e2e1]" />
        </div>

        <button
          className="flex h-[52px] w-full items-center justify-center gap-3 rounded-xl border border-[#bccac1] bg-white text-[#1c1b1b] transition-colors active:scale-[0.98] hover:bg-[#f6f3f2] disabled:cursor-not-allowed disabled:opacity-80"
          type="button"
          onClick={handleGoogleLogin}
          disabled={isSubmitting || isGoogleLoading}
        >
          {isGoogleLoading ? <SpinnerIcon /> : <GoogleIcon />}
          <span className="text-[16px] font-medium leading-6">Continue with Google</span>
        </button>

        <div className="flex-grow" />

        <footer className="mt-12 w-full pb-8 text-center">
          <Link
            className="text-[14px] font-normal leading-[20px] text-[#00694c] underline decoration-[#00694c4d] underline-offset-4 transition-all hover:text-[#008560] hover:decoration-[#00694c]"
            to="/signup"
          >
            New restaurant? Create an account
          </Link>
        </footer>
      </div>
    </main>
  )
}

export default Login
