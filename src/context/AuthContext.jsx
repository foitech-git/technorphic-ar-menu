import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
} from 'firebase/auth'
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore'
import { auth, db, googleProvider } from '../lib/firebase.js'

const AuthContext = createContext(null)

function AuthProvider({ children }) {
  const [currentUser, setCurrentUser] = useState(null)
  const [loading, setLoading] = useState(true)

  const ensureRestaurantDocument = async (user, extraData = {}) => {
    const restaurantRef = doc(db, 'restaurants', user.uid)
    const restaurantSnapshot = await getDoc(restaurantRef)

    if (restaurantSnapshot.exists()) {
      return
    }

    await setDoc(restaurantRef, {
      name: '',
      address: '',
      cuisine: '',
      phone: '',
      logo_url: '',
      mapsLink: '',
      maps_link: '',
      hours: {},
      onboardingComplete: false,
      createdAt: serverTimestamp(),
      ownerId: user.uid,
      ...extraData,
    })
  }

  const signup = async (email, password) => {
    const userCredential = await createUserWithEmailAndPassword(auth, email, password)
    await ensureRestaurantDocument(userCredential.user)

    return userCredential
  }

  const loginWithGoogle = async () => {
    const userCredential = await signInWithPopup(auth, googleProvider)

    await ensureRestaurantDocument(userCredential.user, {
      email: userCredential.user.email || '',
    })

    return userCredential
  }

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setCurrentUser(user)
      setLoading(false)
    })

    return unsubscribe
  }, [])

  const value = useMemo(
    () => ({
      currentUser,
      loading,
      login: (email, password) => signInWithEmailAndPassword(auth, email, password),
      signup,
      loginWithGoogle,
      logout: () => signOut(auth),
    }),
    [currentUser, loading],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

function useAuth() {
  const context = useContext(AuthContext)

  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider')
  }

  return context
}

export { AuthProvider, useAuth }
