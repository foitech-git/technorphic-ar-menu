import { useEffect, useMemo, useRef, useState } from 'react'
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore'
import { Navigate, useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import { useAuth } from '../context/AuthContext.jsx'
import { db } from '../lib/firebase.js'
import { uploadPhoto } from '../lib/uploadService.js'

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

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
const DAY_LABELS = {
  Monday: 'Mon',
  Tuesday: 'Tue',
  Wednesday: 'Wed',
  Thursday: 'Thu',
  Friday: 'Fri',
  Saturday: 'Sat',
  Sunday: 'Sun',
}

const DEFAULT_FORM_DATA = {
  name: '',
  cuisine: '',
  phone: '',
  address: '',
  mapsLink: '',
  sameHoursDaily: true,
  openTime: '11:00 AM',
  closeTime: '11:00 PM',
  closedDays: ['Saturday', 'Sunday'],
  weeklySchedule: {
    Monday: { open: true, openTime: '11:00 AM', closeTime: '11:00 PM' },
    Tuesday: { open: true, openTime: '11:00 AM', closeTime: '11:00 PM' },
    Wednesday: { open: true, openTime: '11:00 AM', closeTime: '11:00 PM' },
    Thursday: { open: true, openTime: '11:00 AM', closeTime: '11:00 PM' },
    Friday: { open: true, openTime: '11:00 AM', closeTime: '11:00 PM' },
    Saturday: { open: false, openTime: '11:00 AM', closeTime: '11:00 PM' },
    Sunday: { open: false, openTime: '11:00 AM', closeTime: '11:00 PM' },
  },
  logo_url: '',
}

function toInputTime(twelveHourValue) {
  const [timePart, meridiem] = String(twelveHourValue).split(' ')
  const [hourText = '11', minuteText = '00'] = (timePart || '11:00').split(':')
  let hours = Number(hourText)
  const minutes = Number(minuteText)

  if (meridiem === 'PM' && hours !== 12) {
    hours += 12
  }

  if (meridiem === 'AM' && hours === 12) {
    hours = 0
  }

  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`
}

function toDisplayTime(twentyFourHourValue) {
  const [hourText = '11', minuteText = '00'] = String(twentyFourHourValue).split(':')
  const hours = Number(hourText)
  const minutes = String(minuteText).padStart(2, '0')
  const meridiem = hours >= 12 ? 'PM' : 'AM'
  const normalizedHour = hours % 12 || 12

  return `${String(normalizedHour).padStart(2, '0')}:${minutes} ${meridiem}`
}

function mergeWithDefaults(source = {}) {
  const mergedSchedule = { ...DEFAULT_FORM_DATA.weeklySchedule, ...(source.weeklySchedule || {}) }
  const closedDays = Array.isArray(source.closedDays)
    ? source.closedDays
    : DAYS.filter((day) => mergedSchedule[day]?.open === false)

  return {
    ...DEFAULT_FORM_DATA,
    ...source,
    closedDays,
    weeklySchedule: DAYS.reduce((accumulator, day) => {
      const schedule = mergedSchedule[day] || DEFAULT_FORM_DATA.weeklySchedule[day]

      accumulator[day] = {
        open: schedule.open ?? !closedDays.includes(day),
        openTime: schedule.openTime || DEFAULT_FORM_DATA.openTime,
        closeTime: schedule.closeTime || DEFAULT_FORM_DATA.closeTime,
      }

      return accumulator
    }, {}),
  }
}

function ChevronIcon({ className = 'h-5 w-5' }) {
  return (
    <svg aria-hidden="true" className={className} fill="none" viewBox="0 0 24 24">
      <path
        d="m9 6 6 6-6 6"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="2"
      />
    </svg>
  )
}

function ArrowBackIcon({ className = 'h-5 w-5' }) {
  return (
    <svg aria-hidden="true" className={className} fill="none" viewBox="0 0 24 24">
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

function RestaurantIcon() {
  return (
    <svg aria-hidden="true" className="h-5 w-5" fill="none" viewBox="0 0 24 24">
      <path
        d="M7.5 3.75v7.5M10.5 3.75v7.5M4.5 3.75v4.75a3 3 0 0 0 3 3h0v8"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.8"
      />
      <path
        d="M14.75 3.75v16.25M14.75 11.75h4.75V7.25a3.5 3.5 0 1 0-7 0v4.5h2.25"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.8"
      />
    </svg>
  )
}

function LocationIcon() {
  return (
    <svg aria-hidden="true" className="h-5 w-5" fill="none" viewBox="0 0 24 24">
      <path
        d="M12 20s6-4.35 6-10a6 6 0 1 0-12 0c0 5.65 6 10 6 10Z"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.8"
      />
      <circle cx="12" cy="10" r="2.2" stroke="currentColor" strokeWidth="1.8" />
    </svg>
  )
}

function MapIcon() {
  return (
    <svg aria-hidden="true" className="h-5 w-5" fill="none" viewBox="0 0 24 24">
      <path
        d="M3.75 6.75 9 4.5l6 2.25 5.25-2.25v12.75L15 19.5 9 17.25l-5.25 2.25V6.75Z"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.8"
      />
      <path d="M9 4.5v12.75M15 6.75V19.5" stroke="currentColor" strokeWidth="1.8" />
    </svg>
  )
}

function ScheduleIcon() {
  return (
    <svg aria-hidden="true" className="h-10 w-10" fill="none" viewBox="0 0 24 24">
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.8" />
      <path
        d="M12 7.5v5l3 3"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.8"
      />
    </svg>
  )
}

function CalendarIcon() {
  return (
    <svg aria-hidden="true" className="h-[18px] w-[18px]" fill="none" viewBox="0 0 24 24">
      <rect x="4" y="5.5" width="16" height="14" rx="2" stroke="currentColor" strokeWidth="1.8" />
      <path d="M8 3.75v3.5M16 3.75v3.5M4 9.25h16" stroke="currentColor" strokeWidth="1.8" />
    </svg>
  )
}

function PhotoIcon() {
  return (
    <svg aria-hidden="true" className="h-10 w-10" fill="none" viewBox="0 0 24 24">
      <path
        d="M4.75 7.75h4l1.3-2h3.9l1.3 2h4a1.75 1.75 0 0 1 1.75 1.75v7.75A1.75 1.75 0 0 1 19.25 19H4.75A1.75 1.75 0 0 1 3 17.25V9.5a1.75 1.75 0 0 1 1.75-1.75Z"
        stroke="currentColor"
        strokeLinejoin="round"
        strokeWidth="1.8"
      />
      <circle cx="12" cy="13" r="3" stroke="currentColor" strokeWidth="1.8" />
      <path d="M19 4.75v3.5M17.25 6.5h3.5" stroke="currentColor" strokeLinecap="round" strokeWidth="1.8" />
    </svg>
  )
}

function StarIcon() {
  return (
    <svg aria-hidden="true" className="h-[14px] w-[14px]" fill="none" viewBox="0 0 24 24">
      <path
        d="m12 4 2.47 5 5.53.8-4 3.9.94 5.5L12 16.6l-4.94 2.6.94-5.5-4-3.9 5.53-.8L12 4Z"
        stroke="currentColor"
        strokeLinejoin="round"
        strokeWidth="1.8"
      />
    </svg>
  )
}

function InfoIcon() {
  return (
    <svg aria-hidden="true" className="h-[18px] w-[18px]" fill="none" viewBox="0 0 24 24">
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.8" />
      <path d="M12 10.5v5M12 8h.01" stroke="currentColor" strokeLinecap="round" strokeWidth="1.8" />
    </svg>
  )
}

function CelebrationIcon() {
  return (
    <svg aria-hidden="true" className="h-5 w-5" fill="none" viewBox="0 0 24 24">
      <path
        d="m4 20 5.75-15L20 14.5 4 20ZM11.5 8.75l3.75 3.75"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.8"
      />
      <path
        d="M15 4.25v2.5M19.25 6l-1.8 1.8M18.5 10.25H21"
        stroke="currentColor"
        strokeLinecap="round"
        strokeWidth="1.8"
      />
    </svg>
  )
}

function CheckCircleIcon() {
  return (
    <svg aria-hidden="true" className="h-6 w-6" fill="none" viewBox="0 0 24 24">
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

function Onboarding() {
  const navigate = useNavigate()
  const { currentUser, loading } = useAuth()
  const [currentStep, setCurrentStep] = useState(1)
  const [formData, setFormData] = useState(DEFAULT_FORM_DATA)
  const [stepOneErrors, setStepOneErrors] = useState({})
  const [isProfileLoading, setIsProfileLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [isUploadingLogo, setIsUploadingLogo] = useState(false)

  const dayTimeInputRefs = useRef({})
  const logoInputRef = useRef(null)

  useEffect(() => {
    if (!currentUser) {
      return
    }

    let isMounted = true

    async function loadRestaurantProfile() {
      try {
        setIsProfileLoading(true)
        const restaurantSnapshot = await getDoc(doc(db, 'restaurants', currentUser.uid))

        if (!isMounted) {
          return
        }

        if (restaurantSnapshot.exists()) {
          const restaurantData = restaurantSnapshot.data()

          if (restaurantData.onboardingComplete === true) {
            navigate('/dashboard', { replace: true })
            return
          }

          setFormData(mergeWithDefaults(restaurantData))
        }
      } catch {
        toast.error('Unable to load your onboarding details right now.')
      } finally {
        if (isMounted) {
          setIsProfileLoading(false)
        }
      }
    }

    loadRestaurantProfile()

    return () => {
      isMounted = false
    }
  }, [currentUser, navigate])

  const progressWidth = currentStep === 1 ? '33%' : currentStep === 2 ? '66%' : '100%'

  const previewCity = useMemo(() => {
    const parts = formData.address
      .split(',')
      .map((part) => part.trim())
      .filter(Boolean)

    return parts.at(-1) || 'Your City'
  }, [formData.address])

  if (!loading && !currentUser) {
    return <Navigate to="/login" replace />
  }

  if (loading || isProfileLoading) {
    return (
      <main className="flex min-h-[max(884px,100dvh)] items-center justify-center bg-[#f8f9fa]">
        <div className="flex items-center gap-3 text-[#00694c]">
          <SpinnerIcon />
          <span className="text-sm font-medium">Loading onboarding...</span>
        </div>
      </main>
    )
  }

  const updateFormData = (field, value) => {
    setFormData((current) => ({
      ...current,
      [field]: value,
    }))
  }

  const updateStepOneError = (field) => {
    setStepOneErrors((current) => ({
      ...current,
      [field]: '',
    }))
  }

  const handleStepOneNext = () => {
    const errors = {
      name: formData.name.trim() ? '' : 'Restaurant name is required',
      cuisine: formData.cuisine.trim() ? '' : 'Cuisine type is required',
      phone: formData.phone.trim() ? '' : 'Phone number is required',
      address: formData.address.trim() ? '' : 'Address is required',
    }

    setStepOneErrors(errors)

    if (Object.values(errors).some(Boolean)) {
      return
    }

    setCurrentStep(2)
  }

  const syncGlobalHoursToSchedule = (baseData) => {
    return DAYS.reduce((accumulator, day) => {
      accumulator[day] = {
        open: !baseData.closedDays.includes(day),
        openTime: baseData.openTime,
        closeTime: baseData.closeTime,
      }

      return accumulator
    }, {})
  }

  const handleSameHoursToggle = () => {
    setFormData((current) => {
      const sameHoursDaily = !current.sameHoursDaily

      if (!sameHoursDaily) {
        return { ...current, sameHoursDaily }
      }

      return {
        ...current,
        sameHoursDaily,
        weeklySchedule: syncGlobalHoursToSchedule(current),
      }
    })
  }

  const handleClosedDayToggle = (day) => {
    setFormData((current) => {
      const isCurrentlyClosed = current.closedDays.includes(day)
      const closedDays = isCurrentlyClosed
        ? current.closedDays.filter((item) => item !== day)
        : [...current.closedDays, day]

      return {
        ...current,
        closedDays,
        weeklySchedule: {
          ...current.weeklySchedule,
          [day]: {
            ...current.weeklySchedule[day],
            open: isCurrentlyClosed,
            openTime: current.sameHoursDaily ? current.openTime : current.weeklySchedule[day].openTime,
            closeTime: current.sameHoursDaily ? current.closeTime : current.weeklySchedule[day].closeTime,
          },
        },
      }
    })
  }

  const openTimePicker = (key) => {
    const input = dayTimeInputRefs.current[key]

    if (!input) {
      return
    }

    if (typeof input.showPicker === 'function') {
      input.showPicker()
      return
    }

    input.click()
  }

  const handleGlobalTimeChange = (field, value) => {
    const displayTime = toDisplayTime(value)

    setFormData((current) => {
      const nextData = {
        ...current,
        [field]: displayTime,
      }

      if (current.sameHoursDaily) {
        nextData.weeklySchedule = DAYS.reduce((accumulator, day) => {
          accumulator[day] = {
            ...current.weeklySchedule[day],
            open: !current.closedDays.includes(day),
            openTime: field === 'openTime' ? displayTime : current.openTime,
            closeTime: field === 'closeTime' ? displayTime : current.closeTime,
          }

          return accumulator
        }, {})
      }

      return nextData
    })
  }

  const handleWeeklyTimeChange = (day, field, value) => {
    const displayTime = toDisplayTime(value)

    setFormData((current) => ({
      ...current,
      weeklySchedule: {
        ...current.weeklySchedule,
        [day]: {
          ...current.weeklySchedule[day],
          [field]: displayTime,
        },
      },
    }))
  }

  const handleLogoUpload = async (event) => {
    const file = event.target.files?.[0]

    if (!file) {
      return
    }

    try {
      setIsUploadingLogo(true)
      const logoUrl = await uploadPhoto(file)
      setFormData((current) => ({
        ...current,
        logo_url: logoUrl,
      }))
      toast.success('Logo uploaded successfully')
    } catch (error) {
      toast.error(error.message || 'Unable to upload logo right now.')
    } finally {
      setIsUploadingLogo(false)
      event.target.value = ''
    }
  }

  const saveOnboarding = async (logoUrlOverride) => {
    if (!currentUser) {
      return
    }

    const payload = {
      ...formData,
      logo_url: logoUrlOverride ?? formData.logo_url,
      onboardingComplete: true,
      updatedAt: serverTimestamp(),
    }

    try {
      setIsSaving(true)
      await setDoc(doc(db, 'restaurants', currentUser.uid), payload, { merge: true })
      navigate('/dashboard', { replace: true })
    } catch {
      toast.error('Unable to complete setup right now. Please try again.')
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <main className="flex min-h-[max(884px,100dvh)] justify-center bg-[#f8f9fa] font-sans text-[#1c1b1b] antialiased">
      <div className="relative flex min-h-screen w-full max-w-[390px] flex-col bg-[#f8f9fa]">
        <header
          className={`top-0 z-50 flex h-14 w-full items-center border-b border-[#bccac1] bg-white px-4 ${
            currentStep === 1 ? 'justify-between' : 'fixed justify-between'
          }`}
        >
          {currentStep === 1 ? (
            <div className="flex items-center gap-3">
              <div className="flex h-7 w-7 items-center justify-center rounded-md bg-[#00694c]">
                <span className="text-[16px] font-bold leading-none text-white">T</span>
              </div>
              <h1 className="text-[15px] font-semibold text-[#1c1b1b]">Set Up Your Restaurant</h1>
            </div>
          ) : (
            <>
              <div className="flex h-7 w-7 items-center justify-center rounded-md bg-[#00694c]">
                <span className="text-[14px] font-bold leading-none text-white">T</span>
              </div>
              <div className="absolute left-1/2 -translate-x-1/2 text-[15px] font-semibold text-[#1c1b1b]">
                Set Up Your Restaurant
              </div>
            </>
          )}
          <span className="text-[13px] font-medium text-[#6d7a73]">{currentStep} of 3</span>
        </header>

        <div
          className={`h-1 w-full bg-[#e5e2e1] ${currentStep === 1 ? '' : 'fixed top-14 z-50 max-w-[390px]'}`}
        >
          <div
            className="h-full bg-[#00694c] transition-all duration-700 ease-out"
            style={{ width: progressWidth }}
          />
        </div>

        {currentStep === 1 ? (
          <>
            <main className="px-6 pb-28 pt-6">
              <section className="mb-6">
                <h2 className="mb-1 text-[22px] font-semibold tracking-[-0.01em] text-[#1c1b1b]">
                  Tell us about your restaurant
                </h2>
                <p className="text-[14px] text-[#6d7a73]">
                  This information appears on your public menu page
                </p>
              </section>

              <section className="rounded-xl border border-[#e5e2e1] bg-white p-5 shadow-[0px_2px_12px_rgba(0,0,0,0.08)]">
                <div className="flex flex-col gap-5">
                  <div className="flex flex-col gap-2">
                    <label className="text-[13px] font-semibold text-[#1c1b1b]">
                      Restaurant Name <span className="text-[#E24B4A]">*</span>
                    </label>
                    <div className="group relative transition-transform focus-within:scale-[1.01]">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[#6d7a73] group-focus-within:text-[#00694c]">
                        <StorefrontIcon />
                      </span>
                      <input
                        type="text"
                        value={formData.name}
                        onChange={(event) => {
                          updateFormData('name', event.target.value)
                          updateStepOneError('name')
                        }}
                        className="h-[52px] w-full rounded-xl border-[1.5px] border-[#bccac1] bg-transparent pl-10 pr-4 text-[15px] font-medium text-[#1c1b1b] transition-all focus:border-[#00694c] focus:outline-none"
                      />
                    </div>
                    {stepOneErrors.name ? (
                      <p className="text-[11px] font-medium text-[#ba1a1a]">{stepOneErrors.name}</p>
                    ) : null}
                  </div>

                  <div className="flex flex-col gap-2">
                    <label className="text-[13px] font-semibold text-[#1c1b1b]">
                      Cuisine Type <span className="text-[#E24B4A]">*</span>
                    </label>
                    <div className="group relative transition-transform focus-within:scale-[1.01]">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[#6d7a73]">
                        <RestaurantIcon />
                      </span>
                      <select
                        value={formData.cuisine}
                        onChange={(event) => {
                          updateFormData('cuisine', event.target.value)
                          updateStepOneError('cuisine')
                        }}
                        className="h-[52px] w-full appearance-none rounded-xl border-[1.5px] border-[#bccac1] bg-transparent pl-10 pr-10 text-[15px] font-medium text-[#1c1b1b] transition-all focus:border-[#00694c] focus:outline-none"
                      >
                        <option value="">Select cuisine</option>
                        {CUISINE_OPTIONS.map((option) => (
                          <option key={option} value={option}>
                            {option}
                          </option>
                        ))}
                      </select>
                      <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[#6d7a73]">
                        <ChevronIcon />
                      </span>
                    </div>
                    {stepOneErrors.cuisine ? (
                      <p className="text-[11px] font-medium text-[#ba1a1a]">{stepOneErrors.cuisine}</p>
                    ) : null}
                  </div>

                  <div className="flex flex-col gap-2">
                    <label className="text-[13px] font-semibold text-[#1c1b1b]">
                      Phone Number <span className="text-[#E24B4A]">*</span>
                    </label>
                    <div className="flex h-[52px] gap-2">
                      <div className="flex w-14 items-center justify-center rounded-xl border-[1.5px] border-[#bccac1] bg-[#f5f5f5]">
                        <span className="text-[14px] font-semibold text-[#1c1b1b]">+91</span>
                      </div>
                      <input
                        type="tel"
                        value={formData.phone}
                        onChange={(event) => {
                          updateFormData('phone', event.target.value.replace(/\D/g, '').slice(0, 10))
                          updateStepOneError('phone')
                        }}
                        placeholder="Mobile number"
                        className="flex-1 rounded-xl border-[1.5px] border-[#bccac1] bg-transparent px-4 text-[15px] font-medium text-[#1c1b1b] transition-all focus:border-[#00694c] focus:outline-none"
                      />
                    </div>
                    {stepOneErrors.phone ? (
                      <p className="text-[11px] font-medium text-[#ba1a1a]">{stepOneErrors.phone}</p>
                    ) : null}
                  </div>

                  <div className="flex flex-col gap-2">
                    <label className="text-[13px] font-semibold text-[#1c1b1b]">
                      Address <span className="text-[#E24B4A]">*</span>
                    </label>
                    <div className="group relative transition-transform focus-within:scale-[1.01]">
                      <span className="absolute left-3 top-4 text-[#6d7a73] group-focus-within:text-[#00694c]">
                        <LocationIcon />
                      </span>
                      <textarea
                        value={formData.address}
                        onChange={(event) => {
                          updateFormData('address', event.target.value)
                          updateStepOneError('address')
                        }}
                        placeholder="Shop no., Street, Area, City, Pincode"
                        className="h-[88px] w-full resize-none rounded-xl border-[1.5px] border-[#bccac1] bg-transparent pl-10 pr-4 pt-3 text-[14px] leading-relaxed text-[#1c1b1b] transition-all focus:border-[#00694c] focus:outline-none"
                      />
                    </div>
                    {stepOneErrors.address ? (
                      <p className="text-[11px] font-medium text-[#ba1a1a]">{stepOneErrors.address}</p>
                    ) : null}
                  </div>

                  <div className="flex flex-col gap-2">
                    <label className="text-[13px] font-semibold text-[#1c1b1b]">
                      Google Maps Link <span className="font-normal text-[#9ca3a0]">(optional)</span>
                    </label>
                    <div className="group relative transition-transform focus-within:scale-[1.01]">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[#6d7a73] group-focus-within:text-[#00694c]">
                        <MapIcon />
                      </span>
                      <input
                        type="url"
                        value={formData.mapsLink}
                        onChange={(event) => updateFormData('mapsLink', event.target.value)}
                        placeholder="Paste your maps location link"
                        className="h-[52px] w-full rounded-xl border-[1.5px] border-[#bccac1] bg-transparent pl-10 pr-4 text-[14px] text-[#1c1b1b] transition-all focus:border-[#00694c] focus:outline-none"
                      />
                    </div>
                  </div>
                </div>
              </section>

              <div className="mt-8 flex justify-center opacity-40 grayscale">
                <div className="aspect-[16/9] w-full overflow-hidden rounded-2xl bg-[#e5e2e1]/30">
                  <img
                    src="https://lh3.googleusercontent.com/aida-public/AB6AXuDZ4srJH2fffgsFJ1v9JariK7Aa11OYW2DnEvxpag05F5W2yv5LIAkVOJBBVLm8GEghb24ec_IcoHo3PfRih20vNCWeMnFNvBbT_Pns69CfKb7uv2Fq3nc2QWYRXwkfrUwyvKr10KfAsPuxt9qTcAZst4Xdz8o2N60MyCWwaexn59VmnIbrKamxFwVBwa8huejks9HG4MY02koia_coOWiTQiPoLnj1Ehhqa_i2HadJoko-3LljABqoCfDQ13zyKpeAW6KRrts3xw-s"
                    alt="Restaurant interior"
                    className="h-full w-full object-cover"
                  />
                </div>
              </div>
            </main>

            <div className="fixed bottom-0 left-0 right-0 z-40 mx-auto w-full max-w-[390px] bg-[#f8f9fa] px-6 py-4">
              <button
                type="button"
                onClick={handleStepOneNext}
                className="group flex h-14 w-full items-center justify-center gap-2 rounded-2xl bg-[#00694c] shadow-[0_4px_20px_rgba(0,104,76,0.28)] transition-all duration-200 active:scale-95"
              >
                <span className="text-[16px] font-semibold text-white">Next: Opening Hours</span>
                <span className="text-white transition-transform group-hover:translate-x-1">
                  <ChevronIcon />
                </span>
              </button>
            </div>
          </>
        ) : null}

        {currentStep === 2 ? (
          <main className="mt-[60px] flex-1 overflow-y-auto px-6 py-6 pb-8">
            <section className="mb-6">
              <h2 className="text-[22px] font-bold text-[#1c1b1b]">When are you open?</h2>
              <p className="text-[14px] text-[#6d7a73]">Customers see this on your public menu page</p>
            </section>

            <div className="mb-3 flex items-center justify-between rounded-xl border border-[#e5e2e1] bg-white p-4 shadow-[0px_2px_12px_rgba(0,0,0,0.08)]">
              <div className="flex flex-col gap-0.5">
                <span className="text-[15px] font-semibold text-[#1c1b1b]">Same hours every day?</span>
                <span className="text-[13px] text-[#6d7a73]">Apply one schedule to all days</span>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={formData.sameHoursDaily}
                onClick={handleSameHoursToggle}
                className={`relative inline-flex h-[31px] w-[51px] items-center rounded-full transition-colors ${
                  formData.sameHoursDaily ? 'bg-[#00694c]' : 'bg-[#e5e2e1]'
                }`}
              >
                <span
                  className={`inline-block h-[27px] w-[27px] transform rounded-full bg-white shadow-[0_2px_4px_rgba(0,0,0,0.1)] transition-transform ${
                    formData.sameHoursDaily ? 'translate-x-[22px]' : 'translate-x-[2px]'
                  }`}
                />
              </button>
            </div>

            <div className="mb-3 rounded-xl border border-[#e5e2e1] bg-white p-5 shadow-[0px_2px_12px_rgba(0,0,0,0.08)]">
              <h3 className="mb-4 text-[12px] font-semibold uppercase tracking-[0.24em] text-[#6d7a73]">
                {formData.sameHoursDaily ? 'Daily Hours' : 'Weekly Hours'}
              </h3>

              {formData.sameHoursDaily ? (
                <div className="flex items-center gap-3">
                  <div className="flex-1">
                    <span className="mb-1 block text-[12px] font-medium text-[#6d7a73]">Opens at</span>
                    <button
                      type="button"
                      onClick={() => openTimePicker('global-open')}
                      className="relative flex w-full items-center justify-between rounded-lg border border-[#bccac1] bg-[#f5f5f5] px-3 py-2.5"
                    >
                      <span className="text-[15px] font-semibold text-[#1c1b1b]">{formData.openTime}</span>
                      <span className="text-[#3d4943]">
                        <ChevronIcon className="h-[18px] w-[18px] rotate-90" />
                      </span>
                      <input
                        ref={(element) => {
                          dayTimeInputRefs.current['global-open'] = element
                        }}
                        type="time"
                        value={toInputTime(formData.openTime)}
                        onChange={(event) => handleGlobalTimeChange('openTime', event.target.value)}
                        className="pointer-events-none absolute inset-0 opacity-0"
                        tabIndex={-1}
                      />
                    </button>
                  </div>
                  <div className="mt-5 font-bold text-[#bccac1]">-</div>
                  <div className="flex-1">
                    <span className="mb-1 block text-[12px] font-medium text-[#6d7a73]">Closes at</span>
                    <button
                      type="button"
                      onClick={() => openTimePicker('global-close')}
                      className="relative flex w-full items-center justify-between rounded-lg border border-[#bccac1] bg-[#f5f5f5] px-3 py-2.5"
                    >
                      <span className="text-[15px] font-semibold text-[#1c1b1b]">{formData.closeTime}</span>
                      <span className="text-[#3d4943]">
                        <ChevronIcon className="h-[18px] w-[18px] rotate-90" />
                      </span>
                      <input
                        ref={(element) => {
                          dayTimeInputRefs.current['global-close'] = element
                        }}
                        type="time"
                        value={toInputTime(formData.closeTime)}
                        onChange={(event) => handleGlobalTimeChange('closeTime', event.target.value)}
                        className="pointer-events-none absolute inset-0 opacity-0"
                        tabIndex={-1}
                      />
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  {DAYS.map((day) => (
                    <div
                      key={day}
                      className="rounded-xl border border-[#f0eded] bg-[#fcf9f8] p-3"
                    >
                      <div className="mb-3 flex items-center justify-between">
                        <span className="text-[14px] font-semibold text-[#1c1b1b]">{day}</span>
                        <button
                          type="button"
                          onClick={() => handleClosedDayToggle(day)}
                          className={`rounded-full px-3 py-1 text-[12px] font-semibold ${
                            formData.closedDays.includes(day)
                              ? 'border border-[#e5e2e1] bg-[#f5f5f5] text-[#9ca3a0]'
                              : 'border border-[#00694c] bg-[#e1f5ee] text-[#00694c]'
                          }`}
                        >
                          {formData.closedDays.includes(day) ? 'Closed' : 'Open'}
                        </button>
                      </div>

                      {!formData.closedDays.includes(day) ? (
                        <div className="flex items-center gap-3">
                          <button
                            type="button"
                            onClick={() => openTimePicker(`${day}-open`)}
                            className="relative flex flex-1 items-center justify-between rounded-lg border border-[#bccac1] bg-white px-3 py-2.5"
                          >
                            <span className="text-[14px] font-semibold text-[#1c1b1b]">
                              {formData.weeklySchedule[day].openTime}
                            </span>
                            <span className="text-[#3d4943]">
                              <ChevronIcon className="h-[18px] w-[18px] rotate-90" />
                            </span>
                            <input
                              ref={(element) => {
                                dayTimeInputRefs.current[`${day}-open`] = element
                              }}
                              type="time"
                              value={toInputTime(formData.weeklySchedule[day].openTime)}
                              onChange={(event) =>
                                handleWeeklyTimeChange(day, 'openTime', event.target.value)
                              }
                              className="pointer-events-none absolute inset-0 opacity-0"
                              tabIndex={-1}
                            />
                          </button>
                          <div className="font-bold text-[#bccac1]">-</div>
                          <button
                            type="button"
                            onClick={() => openTimePicker(`${day}-close`)}
                            className="relative flex flex-1 items-center justify-between rounded-lg border border-[#bccac1] bg-white px-3 py-2.5"
                          >
                            <span className="text-[14px] font-semibold text-[#1c1b1b]">
                              {formData.weeklySchedule[day].closeTime}
                            </span>
                            <span className="text-[#3d4943]">
                              <ChevronIcon className="h-[18px] w-[18px] rotate-90" />
                            </span>
                            <input
                              ref={(element) => {
                                dayTimeInputRefs.current[`${day}-close`] = element
                              }}
                              type="time"
                              value={toInputTime(formData.weeklySchedule[day].closeTime)}
                              onChange={(event) =>
                                handleWeeklyTimeChange(day, 'closeTime', event.target.value)
                              }
                              className="pointer-events-none absolute inset-0 opacity-0"
                              tabIndex={-1}
                            />
                          </button>
                        </div>
                      ) : null}
                    </div>
                  ))}
                </div>
              )}

              <div className="mt-5 border-t border-[#f5f5f5] pt-4">
                <p className="mb-3 text-[14px] font-semibold text-[#1c1b1b]">Mark days you&apos;re closed</p>
                <div className="mb-4 flex flex-wrap gap-2">
                  {DAYS.map((day) => {
                    const isClosed = formData.closedDays.includes(day)

                    return (
                      <button
                        key={day}
                        type="button"
                        onClick={() => handleClosedDayToggle(day)}
                        className={`rounded-full border-[1.5px] px-3 py-1.5 text-[13px] font-semibold ${
                          isClosed
                            ? 'border-[#e5e2e1] bg-[#f5f5f5] text-[#9ca3a0]'
                            : 'border-[#00694c] bg-[#e1f5ee] text-[#00694c]'
                        }`}
                      >
                        {DAY_LABELS[day]}
                      </button>
                    )
                  })}
                </div>
                <div className="flex items-center gap-2 text-[13px] text-[#6d7a73]">
                  <CalendarIcon />
                  <span>
                    {formData.closedDays.length
                      ? `Closed on ${formData.closedDays.join(', ')}`
                      : 'Open all week'}
                  </span>
                </div>
              </div>
            </div>

            <div className="mt-4 opacity-10">
              <div className="flex h-24 w-full items-center justify-center rounded-2xl border-2 border-dashed border-[#00694c]">
                <span className="text-[#6d7a73]">
                  <ScheduleIcon />
                </span>
              </div>
            </div>

            <div className="mt-6 flex flex-col gap-[10px]">
              <button
                type="button"
                onClick={() => setCurrentStep(1)}
                className="flex h-[48px] w-full items-center justify-center rounded-xl border-[1.5px] border-[#bccac1] bg-white text-[15px] font-semibold text-[#1c1b1b] transition-all duration-150 active:scale-95"
              >
                <ArrowBackIcon className="mr-2 h-[18px] w-[18px]" /> Back
              </button>
              <button
                type="button"
                onClick={() => setCurrentStep(3)}
                className="flex h-[56px] w-full items-center justify-center rounded-xl bg-[#00694c] text-[17px] font-semibold text-white shadow-[0_4px_20px_rgba(0,104,76,0.28)] transition-all duration-200 active:scale-[0.98]"
              >
                Next: Add Logo <span className="ml-2"><ChevronIcon /></span>
              </button>
            </div>

            <div className="h-8" />
          </main>
        ) : null}

        {currentStep === 3 ? (
          <>
            <main className="flex-1 space-y-8 bg-[#f8f9fa] p-6 pb-32 pt-6">
              <section className="space-y-1">
                <h2 className="text-[22px] font-bold text-[#1c1b1b]">Add your logo</h2>
                <p className="text-[14px] leading-tight text-[#6d7a73]">
                  Shows on your menu page and QR code card
                </p>
              </section>

              <div className="flex flex-col items-center justify-center space-y-4">
                <button
                  type="button"
                  onClick={() => logoInputRef.current?.click()}
                  className="group relative cursor-pointer"
                >
                  <div
                    className={`flex h-[140px] w-[140px] flex-col items-center justify-center space-y-1 overflow-hidden rounded-full border-[3px] border-dashed border-[#00694c] bg-[#f0faf6] transition-all duration-150 group-hover:bg-[#00694c]/5 active:scale-95 ${
                      formData.logo_url ? 'border-solid' : ''
                    }`}
                  >
                    {formData.logo_url ? (
                      <img src={formData.logo_url} alt="Restaurant logo" className="h-full w-full object-cover" />
                    ) : isUploadingLogo ? (
                      <div className="flex flex-col items-center gap-2 text-[#00694c]">
                        <SpinnerIcon />
                        <span className="text-[12px] font-semibold uppercase tracking-wide">Uploading</span>
                      </div>
                    ) : (
                      <>
                        <span className="text-[#00694c]">
                          <PhotoIcon />
                        </span>
                        <span className="text-[12px] font-semibold uppercase tracking-wide text-[#00694c]">
                          Upload Logo
                        </span>
                      </>
                    )}
                  </div>
                  <input
                    ref={logoInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handleLogoUpload}
                  />
                </button>

                <div className="text-center">
                  <p className="text-[12px] text-[#6d7a73]">Square image works best</p>
                  <button
                    type="button"
                    onClick={() => saveOnboarding('')}
                    disabled={isSaving}
                    className="mt-1 text-[13px] font-medium text-[#00694c] underline transition-colors hover:text-[#008560] disabled:opacity-60"
                  >
                    Skip for now
                  </button>
                </div>
              </div>

              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-[0.24em] text-[#6d7a73]">Preview</span>
                  <span className="text-[#6d7a73]">
                    <InfoIcon />
                  </span>
                </div>

                <div className="rounded-xl border border-[#e5e2e1] bg-white p-5 shadow-[0px_2px_12px_rgba(0,0,0,0.08)]">
                  <div className="flex items-center space-x-4">
                    <div className="flex h-[52px] w-[52px] items-center justify-center overflow-hidden rounded-full border-2 border-white bg-[#7bf8a1] shadow-sm">
                      {formData.logo_url ? (
                        <img src={formData.logo_url} alt="Preview logo" className="h-full w-full object-cover" />
                      ) : (
                        <span className="text-xl font-bold text-[#007239]">
                          {(formData.name.trim()[0] || 'S').toUpperCase()}
                        </span>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <h3 className="truncate text-[17px] font-bold text-[#1c1b1b]">
                        {formData.name.trim() || 'Spice Garden'}
                      </h3>
                      <p className="truncate text-[13px] text-[#6d7a73]">
                        {(formData.cuisine || 'Indian Cuisine') + ' • ' + previewCity}
                      </p>
                    </div>
                  </div>

                  <div className="mt-4 flex flex-wrap gap-2">
                    <div className="flex items-center space-x-1 rounded-full border border-[#7bf8a1]/20 bg-[#7bf8a1]/10 px-3 py-1 text-[#007239]">
                      <StarIcon />
                      <span className="text-[12px] font-semibold">4.8</span>
                    </div>
                    <div className="flex items-center space-x-1 rounded-full border border-[#00694c]/20 bg-[#00694c]/10 px-3 py-1 text-[#00694c]">
                      <span className="text-[12px] font-semibold">Open Now</span>
                    </div>
                    <div className="rounded-full bg-[#eae7e7] px-3 py-1 text-[#3d4943]">
                      <span className="text-[12px] font-medium">Authentic</span>
                    </div>
                  </div>

                  <div className="mt-5 flex items-center justify-between border-t border-[#F0F0F0] pt-4">
                    <div className="flex -space-x-2">
                      <div className="h-6 w-6 rounded-full border-2 border-white bg-[#dcd9d9]" />
                      <div className="h-6 w-6 rounded-full border-2 border-white bg-[#e5e2e1]" />
                      <div className="flex h-6 w-6 items-center justify-center rounded-full border-2 border-white bg-[#bccac1]">
                        <span className="text-[8px] font-bold text-white">+12</span>
                      </div>
                    </div>
                    <span className="text-[12px] text-[#6d7a73]">120+ Recommendations</span>
                  </div>
                </div>
              </div>

              <div className="flex justify-center pt-4">
                <div className="flex animate-[bounce_2s_infinite_ease-in-out] items-center space-x-2 rounded-lg border border-[#00694c]/10 bg-[#00694c]/5 px-4 py-2">
                  <span className="text-[#00694c]">
                    <CelebrationIcon />
                  </span>
                  <span className="text-[13px] font-medium text-[#00513a]">Almost there, Chef!</span>
                </div>
              </div>
            </main>

            <footer className="fixed bottom-0 left-0 right-0 z-50 mx-auto max-w-[390px] space-y-3 border-t border-[#e5e2e1] bg-white p-4">
              <button
                type="button"
                onClick={() => saveOnboarding()}
                disabled={isSaving || isUploadingLogo}
                className="flex h-14 w-full items-center justify-center space-x-3 rounded-xl bg-[#00694c] text-white shadow-[0px_8px_24px_rgba(0,105,76,0.15)] transition-all duration-150 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-80"
              >
                {isSaving ? <SpinnerIcon /> : <CheckCircleIcon />}
                <span className="text-[16px] font-semibold">
                  {isSaving ? 'Completing setup...' : 'Complete Setup & Go to Dashboard'}
                </span>
              </button>
              <button
                type="button"
                onClick={() => setCurrentStep(2)}
                disabled={isSaving}
                className="flex h-12 w-full items-center justify-center space-x-2 rounded-xl border border-[#bccac1] bg-white text-[#1c1b1b] transition-colors active:bg-[#f6f3f2] disabled:opacity-70"
              >
                <ArrowBackIcon />
                <span className="text-[14px] font-medium">Back</span>
              </button>
            </footer>
          </>
        ) : null}
      </div>
    </main>
  )
}

export default Onboarding
