import { useEffect, useMemo, useState } from 'react'
import { doc, getDoc, serverTimestamp, updateDoc } from 'firebase/firestore'
import { useNavigate, useParams } from 'react-router-dom'
import toast from 'react-hot-toast'
import { db } from '../lib/firebase.js'
import { useAuth } from '../context/AuthContext.jsx'

const CUISINE_OPTIONS = [
  'Indian',
  'Chinese',
  'Italian',
  'Continental',
  'Fast Food',
  'Mughlai',
  'South Indian',
  'Street Food',
  'Multi-Cuisine',
  'Other',
]

const FIELD_CONFIG = {
  name: {
    title: 'Restaurant Name',
    firestoreKey: 'name',
    description: 'This name appears on your public menu page and QR code.',
    placeholder: 'Enter restaurant name',
    maxLength: 60,
    type: 'text',
    saveLabel: 'Save Restaurant Name',
  },
  cuisine: {
    title: 'Cuisine Type',
    firestoreKey: 'cuisine',
    description: 'Choose the cuisine category that best matches your restaurant.',
    placeholder: 'Select cuisine',
    type: 'select',
    saveLabel: 'Save Cuisine Type',
  },
  phone: {
    title: 'Phone Number',
    firestoreKey: 'phone',
    description: 'This phone number helps customers contact your restaurant directly.',
    placeholder: '9876543210',
    type: 'phone',
    saveLabel: 'Save Phone Number',
  },
  address: {
    title: 'Address',
    firestoreKey: 'address',
    description: 'This address is shown on your menu and restaurant profile.',
    placeholder: 'Enter restaurant address',
    maxLength: 200,
    type: 'textarea',
    saveLabel: 'Save Address',
  },
  maps: {
    title: 'Google Maps Link',
    firestoreKey: 'mapsLink',
    description: 'Paste the Google Maps sharing link so customers can find you easily.',
    placeholder: 'https://maps.google.com/...',
    type: 'text',
    saveLabel: 'Save Google Maps Link',
  },
}

function LoadingView() {
  return (
    <main className="flex min-h-screen justify-center bg-[#f8f9fa]">
      <div className="flex min-h-screen w-full max-w-[390px] flex-col bg-[#f8f9fa] px-6 pt-16">
        <div className="h-10 animate-pulse rounded bg-[#e5e2e1]" />
        <div className="mt-6 h-40 animate-pulse rounded-2xl bg-white" />
      </div>
    </main>
  )
}

function EditProfileDetail() {
  const navigate = useNavigate()
  const { field } = useParams()
  const { currentUser } = useAuth()
  const config = FIELD_CONFIG[field]

  const [value, setValue] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!config || !currentUser?.uid) {
      setLoading(false)
      return
    }

    let isMounted = true

    async function loadValue() {
      try {
        setLoading(true)
        const restaurantSnapshot = await getDoc(doc(db, 'restaurants', currentUser.uid))
        const restaurantData = restaurantSnapshot.exists() ? restaurantSnapshot.data() : {}
        const nextValue =
          config.firestoreKey === 'mapsLink'
            ? restaurantData.mapsLink || restaurantData.maps_link || ''
            : restaurantData[config.firestoreKey] || ''

        if (isMounted) {
          setValue(String(nextValue))
        }
      } catch {
        if (isMounted) {
          toast.error('Unable to load this setting right now.')
        }
      } finally {
        if (isMounted) {
          setLoading(false)
        }
      }
    }

    loadValue()

    return () => {
      isMounted = false
    }
  }, [config, currentUser?.uid])

  const charCount = useMemo(() => value.length, [value])

  if (!config) {
    return null
  }

  const handleChange = (nextValue) => {
    let normalized = nextValue

    if (config.type === 'phone') {
      normalized = nextValue.replace(/\D/g, '').slice(0, 10)
    }

    if (config.maxLength) {
      normalized = normalized.slice(0, config.maxLength)
    }

    setValue(normalized)
    setError('')
  }

  const handleSave = async () => {
    const trimmedValue = value.trim()

    if (!trimmedValue) {
      setError(`${config.title} is required.`)
      return
    }

    try {
      setSaving(true)
      const updates = {
        [config.firestoreKey]: trimmedValue,
        updatedAt: serverTimestamp(),
      }

      if (config.firestoreKey === 'mapsLink') {
        updates.maps_link = trimmedValue
      }

      await updateDoc(doc(db, 'restaurants', currentUser.uid), updates)
      toast.success('Saved!')
      navigate('/settings')
    } catch {
      toast.error('Unable to save this setting right now.')
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return <LoadingView />
  }

  return (
    <main className="flex min-h-screen justify-center bg-[#f8f9fa]">
      <main className="relative flex min-h-screen w-full max-w-[390px] flex-col bg-[#f8f9fa]">
        <header className="fixed top-0 z-50 flex h-14 w-full max-w-[390px] items-center justify-between border-b border-[#bccac1]/30 bg-[#fcf9f8] px-4">
          <button
            type="button"
            onClick={() => navigate('/settings')}
            className="rounded px-2 py-1 text-[15px] font-normal text-[#6d7a73] transition-colors active:scale-95"
          >
            Cancel
          </button>
          <h1 className="text-[18px] font-semibold text-[#1c1b1b]">{config.title}</h1>
          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="rounded px-2 py-1 text-[15px] font-semibold text-[#00694c] transition-colors active:scale-95 disabled:opacity-70"
          >
            {saving ? '...' : 'Save'}
          </button>
        </header>

        <div className="h-14" />

        <section className="flex-grow p-6 pt-2">
          <p className="mb-5 text-[14px] leading-[1.5] text-[#6d7a73]">{config.description}</p>

          <div className="mb-7 rounded-[16px] border border-[#e5e2e1] bg-white px-5 py-4 shadow-[0px_2px_12px_rgba(0,0,0,0.08)]">
            <label className="mb-2 block text-[13px] font-semibold text-[#1c1b1b]">{config.title}</label>

            {config.type === 'select' ? (
              <select
                value={value}
                onChange={(event) => handleChange(event.target.value)}
                className="h-[52px] w-full rounded-[12px] border-[1.5px] border-[#00694c] bg-white px-4 text-[15px] text-[#1c1b1b] outline-none focus:shadow-[0_0_0_3px_rgba(0,104,76,0.12)]"
              >
                <option value="">Select cuisine</option>
                {CUISINE_OPTIONS.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            ) : config.type === 'textarea' ? (
              <textarea
                value={value}
                onChange={(event) => handleChange(event.target.value)}
                placeholder={config.placeholder}
                className="h-[88px] w-full resize-none rounded-[12px] border-[1.5px] border-[#00694c] bg-white px-4 py-3 text-[15px] text-[#1c1b1b] outline-none focus:shadow-[0_0_0_3px_rgba(0,104,76,0.12)]"
              />
            ) : config.type === 'phone' ? (
              <div className="flex h-[52px] items-center rounded-[12px] border-[1.5px] border-[#00694c] bg-white px-4 focus-within:shadow-[0_0_0_3px_rgba(0,104,76,0.12)]">
                <span className="pr-2 text-[15px] text-[#6d7a73]">+91</span>
                <input
                  type="tel"
                  inputMode="numeric"
                  value={value}
                  onChange={(event) => handleChange(event.target.value)}
                  placeholder={config.placeholder}
                  className="h-full w-full border-0 bg-transparent p-0 text-[15px] text-[#1c1b1b] outline-none focus:ring-0"
                />
              </div>
            ) : (
              <input
                type="text"
                value={value}
                onChange={(event) => handleChange(event.target.value)}
                placeholder={config.placeholder}
                className="h-[52px] w-full rounded-[12px] border-[1.5px] border-[#00694c] bg-white px-4 text-[15px] text-[#1c1b1b] outline-none focus:shadow-[0_0_0_3px_rgba(0,104,76,0.12)]"
              />
            )}

            {config.maxLength ? (
              <div className="mt-[6px] flex justify-end">
                <span className={`text-[11px] ${charCount >= config.maxLength - 5 ? 'text-[#ba1a1a]' : 'text-[#9ca3a0]'}`}>
                  {charCount} / {config.maxLength} characters
                </span>
              </div>
            ) : null}

            {error ? <p className="mt-2 text-[12px] font-medium text-[#ba1a1a]">{error}</p> : null}
          </div>

          <div className="mt-6">
            <h3 className="text-[13px] font-medium text-[#9ca3a0]">Other profile fields you can edit:</h3>
            <div className="mt-[10px] flex flex-wrap gap-2">
              {Object.entries(FIELD_CONFIG)
                .filter(([key]) => key !== field)
                .map(([key, item]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => navigate(`/settings/edit/${key}`)}
                    className="rounded-full bg-[#f5f5f5] px-3 py-[6px] text-[13px] text-[#6d7a73] transition-colors active:scale-95"
                  >
                    {item.title.replace('Google Maps Link', 'Maps Link').replace('Cuisine Type', 'Cuisine')}
                  </button>
                ))}
            </div>
          </div>

          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="mt-7 flex h-[56px] w-full items-center justify-center rounded-[16px] bg-[#00694c] text-[17px] font-semibold text-white shadow-[0_4px_20px_rgba(0,104,76,0.28)] transition-transform active:scale-[0.98] disabled:opacity-70"
          >
            {saving ? 'Saving...' : config.saveLabel}
          </button>
        </section>
      </main>
    </main>
  )
}

export default EditProfileDetail
