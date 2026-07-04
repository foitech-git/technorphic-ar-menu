import { useMemo, useState } from 'react'
import { createUserWithEmailAndPassword } from 'firebase/auth'
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore'
import { useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import { useAuth } from '../context/AuthContext.jsx'
import { auth, db } from '../lib/firebase.js'

function ChevronLeftIcon() {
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

function StorefrontIcon() {
  return (
    <svg aria-hidden="true" className="h-5 w-5" fill="none" viewBox="0 0 24 24">
      <path
        d="M4 9.5 5.4 5h13.2L20 9.5M5 10.5V19h14v-8.5M9 19v-5h6v5"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.8"
      />
    </svg>
  )
}

function MailIcon() {
  return (
    <svg aria-hidden="true" className="h-5 w-5" fill="none" viewBox="0 0 24 24">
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
    <svg aria-hidden="true" className="h-5 w-5" fill="none" viewBox="0 0 24 24">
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
      <path d="M12 14.75v1.75" stroke="currentColor" strokeLinecap="round" strokeWidth="1.8" />
    </svg>
  )
}

function LockResetIcon() {
  return (
    <svg aria-hidden="true" className="h-5 w-5" fill="none" viewBox="0 0 24 24">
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
        d="M9.5 16.25a2.5 2.5 0 1 0 4.76-1.07"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.8"
      />
      <path
        d="M15.25 13.75v2.25H13"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.8"
      />
    </svg>
  )
}

function EyeIcon() {
  return (
    <svg aria-hidden="true" className="h-5 w-5" fill="none" viewBox="0 0 24 24">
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
    <svg aria-hidden="true" className="h-5 w-5" fill="none" viewBox="0 0 24 24">
      <path d="M3 3 21 21" stroke="currentColor" strokeLinecap="round" strokeWidth="1.8" />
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

function CheckCircleIcon() {
  return (
    <svg aria-hidden="true" className="h-5 w-5" fill="none" viewBox="0 0 24 24">
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="2" />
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

function CheckIcon() {
  return (
    <svg aria-hidden="true" className="h-[14px] w-[14px]" fill="none" viewBox="0 0 24 24">
      <path
        d="m5.5 12.5 4 4 9-9"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="2.2"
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

function GoogleIcon() {
  return (
    <svg aria-hidden="true" className="h-[18px] w-[18px]" viewBox="0 0 48 48">
      <path
        d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65Z"
        fill="#4285F4"
      />
      <path
        d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48Z"
        fill="#34A853"
      />
      <path
        d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19Z"
        fill="#FBBC05"
      />
      <path
        d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5Z"
        fill="#EA4335"
      />
    </svg>
  )
}

function getPasswordStrength(password) {
  let score = 0

  if (password.length >= 8) {
    score = 1
  }

  if (score >= 1 && /\d/.test(password)) {
    score = 2
  }

  if (score >= 2 && /[^A-Za-z0-9]/.test(password)) {
    score = 3
  }

  if (score >= 3 && /[A-Z]/.test(password)) {
    score = 4
  }

  return score
}

function getStrengthMeta(score) {
  if (score >= 4) {
    return { label: 'Strong', color: '#20a16c' }
  }

  if (score === 3) {
    return { label: 'Good', color: '#e2b600' }
  }

  if (score === 2) {
    return { label: 'Fair', color: '#f59e0b' }
  }

  return { label: 'Weak', color: '#ba1a1a' }
}

function Signup() {
  const { loginWithGoogle } = useAuth()
  const navigate = useNavigate()
  const [restaurantName, setRestaurantName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [acceptedTerms, setAcceptedTerms] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isGoogleLoading, setIsGoogleLoading] = useState(false)
  const [errors, setErrors] = useState({})

  const passwordStrength = useMemo(() => getPasswordStrength(password), [password])
  const strengthMeta = useMemo(() => getStrengthMeta(passwordStrength), [passwordStrength])
  const passwordsMatch = password.trim() !== '' && confirmPassword.trim() !== '' && password === confirmPassword

  const setFieldError = (field) => {
    setErrors((current) => ({
      ...current,
      [field]: '',
    }))
  }

  const getFirebaseMessage = (error) => {
    const code = String(error?.code || '')

    if (!code) {
      return error?.message || 'Something went wrong'
    }

    return code.replace('auth/', '').replace(/-/g, ' ')
  }

  const handleSubmit = async (event) => {
    event.preventDefault()

    const nextErrors = {
      restaurantName: restaurantName.trim() ? '' : 'Restaurant name is required',
      email: email.trim() ? '' : 'Email is required',
      password: password ? '' : 'Password is required',
      confirmPassword: confirmPassword ? '' : 'Please confirm your password',
      terms: acceptedTerms ? '' : 'You must agree to the terms',
    }

    if (password && confirmPassword && password !== confirmPassword) {
      nextErrors.confirmPassword = 'Passwords do not match'
    }

    setErrors(nextErrors)

    if (Object.values(nextErrors).some(Boolean)) {
      return
    }

    try {
      setIsSubmitting(true)
      const userCredential = await createUserWithEmailAndPassword(auth, email.trim(), password)
      const { user } = userCredential

      await setDoc(doc(db, 'restaurants', user.uid), {
        name: restaurantName.trim(),
        email: email.trim(),
        phone: '',
        address: '',
        cuisine: '',
        logo_url: '',
        hours: {},
        onboardingComplete: false,
        createdAt: serverTimestamp(),
        ownerId: user.uid,
      })

      toast.success('Account created successfully')
      navigate('/onboarding')
    } catch (error) {
      toast.error(getFirebaseMessage(error))
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleGoogleSignup = async () => {
    try {
      setIsGoogleLoading(true)
      const userCredential = await loginWithGoogle()
      const restaurantSnapshot = await getDoc(doc(db, 'restaurants', userCredential.user.uid))
      const onboardingComplete =
        restaurantSnapshot.exists() && restaurantSnapshot.data().onboardingComplete === true

      navigate(onboardingComplete ? '/dashboard' : '/onboarding')
    } catch (error) {
      toast.error(getFirebaseMessage(error))
    } finally {
      setIsGoogleLoading(false)
    }
  }

  return (
    <main className="relative min-h-[max(884px,100dvh)] overflow-hidden bg-[#fcf9f8] text-[#1c1b1b]">
      <div className="pointer-events-none fixed left-[-10%] top-[-10%] h-[300px] w-[300px] rounded-full bg-[#00694c]/5 blur-[120px]" />
      <div className="pointer-events-none fixed bottom-[-10%] left-[-10%] h-[300px] w-[300px] rounded-full bg-[#00694c]/5 blur-[120px]" />

      <header className="px-6 pt-[56px]">
        <div className="mb-8 flex items-center justify-between">
          <button
            type="button"
            onClick={() => navigate('/login')}
            className="flex h-[36px] w-[36px] items-center justify-center rounded-full bg-[#f5f5f5] text-[#1c1b1b] transition-transform active:scale-90"
          >
            <ChevronLeftIcon />
          </button>
        </div>

        <div className="flex flex-col gap-4">
          <div className="ambient-card flex h-[48px] w-[48px] items-center justify-center rounded-xl bg-[#00694c] text-[22px] font-bold text-white">
            T
          </div>
          <div className="space-y-1">
            <h1 className="text-[22px] font-semibold leading-7 tracking-[-0.01em] text-[#1c1b1b]">
              Create your account
            </h1>
            <p className="text-[14px] font-normal leading-5 text-[#6d7a73]">
              Start showcasing your menu in AR
            </p>
          </div>
        </div>
      </header>

      <main className="mt-8 px-6 pb-12">
        <form className="flex flex-col gap-5" onSubmit={handleSubmit}>
          <div className="flex flex-col gap-1.5">
            <label className="px-1 text-[13px] font-semibold text-[#3d4943]">Restaurant Name</label>
            <div className="relative flex items-center transition-transform focus-within:scale-[1.02]">
              <span className="absolute left-4 text-[#6d7a73]">
                <StorefrontIcon />
              </span>
              <input
                type="text"
                value={restaurantName}
                onChange={(event) => {
                  setRestaurantName(event.target.value)
                  setFieldError('restaurantName')
                }}
                placeholder="e.g. Spice Garden"
                className="h-[52px] w-full rounded-xl border-[1.5px] border-[#bccac1] bg-[#f6f3f2] pl-[48px] pr-4 text-[14px] text-[#1c1b1b] placeholder:text-[#6d7a73]/60 focus:border-[#00694c] focus:outline-none focus:ring-4 focus:ring-[#00694c]/10"
              />
            </div>
            {errors.restaurantName ? (
              <p className="px-1 text-[11px] font-medium text-[#ba1a1a]">{errors.restaurantName}</p>
            ) : null}
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="px-1 text-[13px] font-semibold text-[#3d4943]">Email</label>
            <div className="relative flex items-center transition-transform focus-within:scale-[1.02]">
              <span className="absolute left-4 text-[#6d7a73]">
                <MailIcon />
              </span>
              <input
                type="email"
                value={email}
                onChange={(event) => {
                  setEmail(event.target.value)
                  setFieldError('email')
                }}
                placeholder="owner@restaurant.com"
                className="h-[52px] w-full rounded-xl border-[1.5px] border-[#bccac1] bg-[#f6f3f2] pl-[48px] pr-4 text-[14px] text-[#1c1b1b] placeholder:text-[#6d7a73]/60 focus:border-[#00694c] focus:outline-none focus:ring-4 focus:ring-[#00694c]/10"
              />
            </div>
            {errors.email ? <p className="px-1 text-[11px] font-medium text-[#ba1a1a]">{errors.email}</p> : null}
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="px-1 text-[13px] font-semibold text-[#3d4943]">Password</label>
            <div className="relative flex items-center transition-transform focus-within:scale-[1.02]">
              <span className="absolute left-4 text-[#6d7a73]">
                <LockIcon />
              </span>
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(event) => {
                  setPassword(event.target.value)
                  setFieldError('password')
                  setFieldError('confirmPassword')
                }}
                placeholder="Min. 8 characters"
                className="h-[52px] w-full rounded-xl border-[1.5px] border-[#bccac1] bg-[#f6f3f2] pl-[48px] pr-[48px] text-[14px] text-[#1c1b1b] placeholder:text-[#6d7a73]/60 focus:border-[#00694c] focus:outline-none focus:ring-4 focus:ring-[#00694c]/10"
              />
              <button
                type="button"
                onClick={() => setShowPassword((current) => !current)}
                className="absolute right-4 flex items-center justify-center text-[#6d7a73]"
              >
                {showPassword ? <EyeOffIcon /> : <EyeIcon />}
              </button>
            </div>

            <div className="mt-1 flex flex-col gap-1">
              <div className="flex items-center justify-between">
                <div className="flex w-2/3 gap-1.5">
                  {[1, 2, 3, 4].map((bar) => (
                    <div
                      key={bar}
                      className="h-1 flex-1 rounded-full"
                      style={{
                        backgroundColor: passwordStrength >= bar ? strengthMeta.color : '#e5e2e1',
                      }}
                    />
                  ))}
                </div>
                <span className="text-[11px] font-medium" style={{ color: strengthMeta.color }}>
                  {strengthMeta.label}
                </span>
              </div>
            </div>
            {errors.password ? (
              <p className="px-1 text-[11px] font-medium text-[#ba1a1a]">{errors.password}</p>
            ) : null}
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="px-1 text-[13px] font-semibold text-[#3d4943]">Confirm Password</label>
            <div className="relative flex items-center transition-transform focus-within:scale-[1.02]">
              <span className={`absolute left-4 ${passwordsMatch ? 'text-[#00694c]' : 'text-[#6d7a73]'}`}>
                <LockResetIcon />
              </span>
              <input
                type={showPassword ? 'text' : 'password'}
                value={confirmPassword}
                onChange={(event) => {
                  setConfirmPassword(event.target.value)
                  setFieldError('confirmPassword')
                }}
                className={`h-[52px] w-full rounded-xl border-[1.5px] bg-[#f6f3f2] pl-[48px] pr-[48px] text-[14px] text-[#1c1b1b] focus:outline-none focus:ring-4 focus:ring-[#00694c]/10 ${
                  passwordsMatch ? 'border-[#00694c]' : 'border-[#bccac1]'
                }`}
              />
              {passwordsMatch ? (
                <div className="absolute right-4 text-[#00694c]">
                  <CheckCircleIcon />
                </div>
              ) : null}
            </div>
            {errors.confirmPassword ? (
              <p className="px-1 text-[11px] font-medium text-[#ba1a1a]">{errors.confirmPassword}</p>
            ) : null}
          </div>

          <div className="mt-1 flex items-start gap-3 px-1">
            <button
              type="button"
              onClick={() => {
                setAcceptedTerms((current) => !current)
                setFieldError('terms')
              }}
              className={`mt-0.5 flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-[4px] ${
                acceptedTerms ? 'bg-[#00694c] text-white' : 'border border-[#bccac1] bg-[#f6f3f2] text-transparent'
              }`}
            >
              <CheckIcon />
            </button>
            <p className="text-[13px] leading-tight text-[#6d7a73]">
              I agree to the{' '}
              <button type="button" className="font-semibold text-[#00694c]">
                Terms of Service
              </button>{' '}
              and{' '}
              <button type="button" className="font-semibold text-[#00694c]">
                Privacy Policy
              </button>
            </p>
          </div>
          {errors.terms ? <p className="px-1 text-[11px] font-medium text-[#ba1a1a]">{errors.terms}</p> : null}

          <button
            type="submit"
            disabled={isSubmitting || isGoogleLoading}
            className="btn-shadow mt-4 flex h-[56px] w-full items-center justify-center rounded-xl bg-[#00694c] text-[17px] font-semibold text-white transition-transform active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-80"
          >
            {isSubmitting ? (
              <span className="flex items-center gap-2">
                <SpinnerIcon />
                Creating account...
              </span>
            ) : (
              'Create Account'
            )}
          </button>

          <div className="my-2 flex items-center gap-4">
            <div className="h-px flex-1 bg-[#bccac1]/40" />
            <span className="text-[13px] text-[#9ca3a0]">or</span>
            <div className="h-px flex-1 bg-[#bccac1]/40" />
          </div>

          <button
            type="button"
            onClick={handleGoogleSignup}
            disabled={isSubmitting || isGoogleLoading}
            className="flex h-[52px] w-full items-center justify-center gap-3 rounded-xl border-[1.5px] border-[#bccac1] bg-white transition-colors active:bg-[#f6f3f2] disabled:cursor-not-allowed disabled:opacity-80"
          >
            {isGoogleLoading ? <SpinnerIcon /> : <GoogleIcon />}
            <span className="text-[15px] font-semibold text-[#1c1b1b]">Sign up with Google</span>
          </button>

          <div className="mt-6 text-center">
            <p className="text-[14px] text-[#6d7a73]">
              Already have an account?
              <button
                type="button"
                onClick={() => navigate('/login')}
                className="ml-1 font-bold text-[#00694c]"
              >
                Log in
              </button>
            </p>
          </div>
        </form>
      </main>
    </main>
  )
}

export default Signup
