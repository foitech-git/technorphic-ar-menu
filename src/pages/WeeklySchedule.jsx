import { useEffect, useMemo, useState } from 'react'
import { doc, getDoc, serverTimestamp, updateDoc } from 'firebase/firestore'
import { useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import { db } from '../lib/firebase.js'
import { useAuth } from '../context/AuthContext.jsx'

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']

const DEFAULT_WEEKLY_SCHEDULE = {
  Monday: { open: true, openTime: '11:00 AM', closeTime: '11:00 PM' },
  Tuesday: { open: true, openTime: '11:00 AM', closeTime: '11:00 PM' },
  Wednesday: { open: true, openTime: '11:00 AM', closeTime: '11:00 PM' },
  Thursday: { open: true, openTime: '11:00 AM', closeTime: '11:00 PM' },
  Friday: { open: true, openTime: '11:00 AM', closeTime: '11:00 PM' },
  Saturday: { open: false, openTime: '11:00 AM', closeTime: '11:00 PM' },
  Sunday: { open: false, openTime: '11:00 AM', closeTime: '11:00 PM' },
}

function toInputTime(value) {
  const match = String(value || '').match(/^(\d{1,2}):(\d{2})\s?(AM|PM)$/i)

  if (!match) {
    return '11:00'
  }

  let hours = Number(match[1])
  const minutes = match[2]
  const period = match[3].toUpperCase()

  if (period === 'AM' && hours === 12) {
    hours = 0
  } else if (period === 'PM' && hours !== 12) {
    hours += 12
  }

  return `${String(hours).padStart(2, '0')}:${minutes}`
}

function toDisplayTime(value) {
  const match = String(value || '').match(/^(\d{2}):(\d{2})$/)

  if (!match) {
    return '11:00 AM'
  }

  let hours = Number(match[1])
  const minutes = match[2]
  const period = hours >= 12 ? 'PM' : 'AM'

  if (hours === 0) {
    hours = 12
  } else if (hours > 12) {
    hours -= 12
  }

  return `${hours}:${minutes} ${period}`
}

function normalizeWeeklySchedule(restaurant = {}) {
  const source = restaurant.weeklySchedule || restaurant.hours?.weeklySchedule || DEFAULT_WEEKLY_SCHEDULE

  return DAYS.reduce((accumulator, day) => {
    const current = source[day] || DEFAULT_WEEKLY_SCHEDULE[day]
    accumulator[day] = {
      open: typeof current.open === 'boolean' ? current.open : DEFAULT_WEEKLY_SCHEDULE[day].open,
      openTime: current.openTime || DEFAULT_WEEKLY_SCHEDULE[day].openTime,
      closeTime: current.closeTime || DEFAULT_WEEKLY_SCHEDULE[day].closeTime,
    }
    return accumulator
  }, {})
}

function ChevronLeftIcon() {
  return (
    <svg aria-hidden="true" className="h-6 w-6 text-[#1c1b1b]" fill="none" viewBox="0 0 24 24">
      <path
        d="m15 18-6-6 6-6"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="2"
      />
    </svg>
  )
}

function SpinnerIcon({ className = 'h-5 w-5 animate-spin' }) {
  return (
    <svg aria-hidden="true" className={className} fill="none" viewBox="0 0 24 24">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" />
      <path
        className="opacity-90"
        d="M22 12a10 10 0 0 0-10-10"
        stroke="currentColor"
        strokeLinecap="round"
        strokeWidth="3"
      />
    </svg>
  )
}

function LoadingView() {
  return (
    <main className="min-h-screen bg-[#f8f9fa] px-4 pt-20">
      <div className="mx-auto max-w-[390px]">
        <div className="h-10 animate-pulse rounded bg-[#e5e2e1]" />
        <div className="mt-6 h-[440px] animate-pulse rounded-xl bg-white" />
      </div>
    </main>
  )
}

function WeeklySchedule() {
  const navigate = useNavigate()
  const { currentUser } = useAuth()
  const [schedule, setSchedule] = useState(DEFAULT_WEEKLY_SCHEDULE)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [activePicker, setActivePicker] = useState('')

  useEffect(() => {
    if (!currentUser?.uid) {
      setLoading(false)
      return
    }

    let isMounted = true

    async function loadSchedule() {
      try {
        setLoading(true)
        const restaurantSnapshot = await getDoc(doc(db, 'restaurants', currentUser.uid))
        const restaurantData = restaurantSnapshot.exists() ? restaurantSnapshot.data() : {}

        if (isMounted) {
          setSchedule(normalizeWeeklySchedule(restaurantData))
        }
      } catch {
        if (isMounted) {
          toast.error('Unable to load schedule right now.')
        }
      } finally {
        if (isMounted) {
          setLoading(false)
        }
      }
    }

    loadSchedule()

    return () => {
      isMounted = false
    }
  }, [currentUser?.uid])

  const mondayTimes = useMemo(() => schedule.Monday, [schedule])

  const toggleDay = (day) => {
    setSchedule((current) => ({
      ...current,
      [day]: {
        ...current[day],
        open: !current[day].open,
      },
    }))
  }

  const updateDayTime = (day, field, value) => {
    setSchedule((current) => ({
      ...current,
      [day]: {
        ...current[day],
        [field]: toDisplayTime(value),
      },
    }))
  }

  const copyMondayToOpenDays = () => {
    setSchedule((current) =>
      DAYS.reduce((accumulator, day) => {
        accumulator[day] = current[day].open
          ? {
              ...current[day],
              openTime: mondayTimes.openTime,
              closeTime: mondayTimes.closeTime,
            }
          : current[day]
        return accumulator
      }, {}),
    )
    toast.success("Copied Monday's hours")
  }

  const handleSave = async () => {
    try {
      setSaving(true)
      await updateDoc(doc(db, 'restaurants', currentUser.uid), {
        weeklySchedule: schedule,
        hours: {
          weeklySchedule: schedule,
        },
        updatedAt: serverTimestamp(),
      })
      toast.success('Schedule saved!')
      navigate('/settings')
    } catch {
      toast.error('Unable to save the schedule right now.')
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return <LoadingView />
  }

  return (
    <main className="min-h-screen bg-[#f8f9fa] text-[#1c1b1b]">
      <header className="fixed left-0 right-0 top-0 z-50 flex h-[56px] items-center justify-between border-b border-[#bccac1] bg-white px-4">
        <button
          type="button"
          onClick={() => navigate('/settings')}
          className="flex h-10 w-10 items-center justify-start transition-opacity active:opacity-60"
        >
          <ChevronLeftIcon />
        </button>
        <h1 className="text-[17px] font-semibold text-[#1c1b1b]">Weekly Schedule</h1>
        <button
          type="button"
          onClick={handleSave}
          disabled={saving}
          className="px-2 py-1 text-[15px] font-semibold text-[#00694c] transition-opacity active:opacity-60 disabled:opacity-70"
        >
          {saving ? '...' : 'Save'}
        </button>
      </header>

      <main className="mt-[56px] flex-grow pb-10">
        <section className="mx-4 mt-4">
          <div className="flex items-start gap-2 rounded-[12px] border border-[#9fe1cb] bg-[#e1f5ee] p-3">
            <svg aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-[#00694c]" fill="none" viewBox="0 0 24 24">
              <path
                d="M8 2v3M16 2v3M3.5 8h17M5.75 5h12.5A2.25 2.25 0 0 1 20.5 7.25v10A2.25 2.25 0 0 1 18.25 19.5H5.75A2.25 2.25 0 0 1 3.5 17.25v-10A2.25 2.25 0 0 1 5.75 5Z"
                stroke="currentColor"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="1.8"
              />
            </svg>
            <p className="text-[13px] leading-[1.4] text-[#085041]">
              Set different hours for each day. Toggle off days you're closed.
            </p>
          </div>
        </section>

        <section className="mx-4 mt-3 overflow-hidden rounded-xl border border-[#e5e2e1] bg-white shadow-sm">
          {DAYS.map((day, index) => {
            const dayState = schedule[day]
            const isOpen = dayState.open

            return (
              <div
                key={day}
                className={`px-4 transition-colors ${index !== DAYS.length - 1 ? 'border-b border-[#f5f5f5]' : ''} ${
                  isOpen ? 'bg-white' : 'bg-[#f6f3f2]/30'
                }`}
              >
                <div className={`flex items-center ${isOpen ? 'min-h-[72px]' : 'min-h-[56px]'}`}>
                  <div className="w-[72px] shrink-0">
                    <span className={`text-[15px] ${isOpen ? 'font-semibold text-[#1c1b1b]' : 'text-[#9ca3a0]'}`}>
                      {day}
                    </span>
                  </div>

                  <div className="flex-grow">
                    {isOpen ? (
                      <div className="flex items-center justify-center gap-1.5">
                        {(['openTime', 'closeTime']).map((fieldKey, pillIndex) => (
                          <div key={fieldKey} className="relative">
                            <button
                              type="button"
                              onClick={() =>
                                setActivePicker((current) =>
                                  current === `${day}-${fieldKey}` ? '' : `${day}-${fieldKey}`,
                                )
                              }
                              className="rounded-lg border border-[#9fe1cb] bg-[#f0faf6] px-[10px] py-[5px] text-[13px] font-semibold text-[#00694c]"
                            >
                              {dayState[fieldKey]}
                            </button>
                            {activePicker === `${day}-${fieldKey}` ? (
                              <input
                                type="time"
                                autoFocus
                                value={toInputTime(dayState[fieldKey])}
                                onChange={(event) => updateDayTime(day, fieldKey, event.target.value)}
                                onBlur={() => setActivePicker('')}
                                className={`absolute top-full z-10 mt-2 h-10 rounded-lg border border-[#9fe1cb] bg-white px-2 text-[13px] text-[#1c1b1b] shadow-lg outline-none ${
                                  pillIndex === 0 ? 'left-0' : 'right-0'
                                }`}
                              />
                            ) : null}
                          </div>
                        ))}
                        <span className="text-[12px] text-[#9ca3a0]">—</span>
                      </div>
                    ) : (
                      <span className="text-[13px] text-[#9ca3a0]">Closed</span>
                    )}
                  </div>

                  <div className="ml-2">
                    <button
                      type="button"
                      role="switch"
                      aria-checked={isOpen}
                      onClick={() => toggleDay(day)}
                      className={`relative h-6 w-11 rounded-full transition-colors ${
                        isOpen ? 'bg-[#00694c]' : 'bg-[#e5e2e1]'
                      }`}
                    >
                      <span
                        className={`absolute bottom-[3px] left-[3px] h-[18px] w-[18px] rounded-full bg-white shadow-[0_2px_4px_rgba(0,0,0,0.1)] transition-transform ${
                          isOpen ? 'translate-x-5' : 'translate-x-0'
                        }`}
                      />
                    </button>
                  </div>
                </div>
              </div>
            )
          })}
        </section>

        <section className="mx-4 mt-3">
          <button
            type="button"
            onClick={copyMondayToOpenDays}
            className="flex w-full items-center justify-between rounded-[12px] border border-[#e5e2e1] bg-white p-4 shadow-sm transition-colors active:bg-[#f6f3f2]"
          >
            <div className="flex items-center gap-3">
              <svg aria-hidden="true" className="h-[18px] w-[18px] text-[#00694c]" fill="none" viewBox="0 0 24 24">
                <path
                  d="M9.75 9.75h8.5v8.5h-8.5zM5.75 5.75h8.5v8.5h-8.5z"
                  stroke="currentColor"
                  strokeLinejoin="round"
                  strokeWidth="1.8"
                />
              </svg>
              <span className="text-[14px] font-semibold text-[#00694c]">
                Copy Monday&apos;s hours to all open days
              </span>
            </div>
            <svg aria-hidden="true" className="h-4 w-4 text-[#bccac1]" fill="none" viewBox="0 0 24 24">
              <path
                d="m9 6 6 6-6 6"
                stroke="currentColor"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
              />
            </svg>
          </button>
        </section>

        <section className="mx-4 mb-10 mt-5">
          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="flex h-[56px] w-full items-center justify-center rounded-xl bg-[#00694c] shadow-[0_4px_20px_rgba(0,104,76,0.28)] transition-transform active:scale-[0.98] disabled:opacity-70"
          >
            {saving ? (
              <SpinnerIcon className="h-5 w-5 animate-spin text-white" />
            ) : (
              <span className="text-[17px] font-semibold text-white">Save Schedule</span>
            )}
          </button>
        </section>
      </main>
    </main>
  )
}

export default WeeklySchedule
