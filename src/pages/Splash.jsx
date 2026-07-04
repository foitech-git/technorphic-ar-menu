import { useEffect } from 'react'
import { doc, getDoc } from 'firebase/firestore'
import { onAuthStateChanged } from 'firebase/auth'
import { useNavigate } from 'react-router-dom'
import { auth, db } from '../lib/firebase.js'

function Splash() {
  const navigate = useNavigate()

  useEffect(() => {
    let isActive = true

    const timerPromise = new Promise((resolve) => {
      window.setTimeout(resolve, 2000)
    })

    const authPromise = new Promise((resolve) => {
      const unsubscribe = onAuthStateChanged(auth, (user) => {
        unsubscribe()
        resolve(user)
      })
    })

    async function resolveStartupRoute() {
      const [, user] = await Promise.all([timerPromise, authPromise])

      if (!isActive) {
        return
      }

      if (!user) {
        navigate('/login', { replace: true })
        return
      }

      try {
        const restaurantSnapshot = await getDoc(doc(db, 'restaurants', user.uid))

        if (!isActive) {
          return
        }

        const onboardingComplete =
          restaurantSnapshot.exists() && restaurantSnapshot.data().onboardingComplete === true

        navigate(onboardingComplete ? '/dashboard' : '/onboarding', { replace: true })
      } catch {
        if (isActive) {
          navigate('/onboarding', { replace: true })
        }
      }
    }

    resolveStartupRoute()

    return () => {
      isActive = false
    }
  }, [navigate])

  return (
    <main className="flex min-h-[max(884px,100dvh)] w-full flex-col items-center justify-between bg-[#00694c] py-4">
      <div className="h-10" />

      <div className="splash-logo-entrance flex flex-col items-center justify-center space-y-8">
        <div className="relative flex items-center justify-center">
          <div className="flex h-24 w-24 items-center justify-center rounded-full border-2 border-white/20">
            <div className="flex h-20 w-20 items-center justify-center rounded-[22px] bg-white/15">
              <span className="select-none text-[42px] font-bold leading-none text-white">T</span>
            </div>
          </div>
        </div>

        <div className="space-y-1 text-center">
          <h1 className="text-[26px] font-bold tracking-tight text-white">Technorphic</h1>
          <p className="text-[14px] font-semibold text-white/75">AR Menu for Restaurants</p>
        </div>
      </div>

      <div className="mb-8 flex flex-col items-center space-y-10">
        <div className="flex items-center space-x-3">
          <div className="splash-dot h-2 w-2 rounded-full bg-white [animation-delay:0s]" />
          <div className="splash-dot h-2 w-2 rounded-full bg-white [animation-delay:0.3s]" />
          <div className="splash-dot h-2 w-2 rounded-full bg-white [animation-delay:0.6s]" />
        </div>

        <div className="text-[12px] font-medium uppercase tracking-[0.3em] text-white/40">v1.0.0</div>
      </div>
    </main>
  )
}

export default Splash
