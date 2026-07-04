import { useEffect, useMemo, useRef, useState } from 'react'
import toast from 'react-hot-toast'
import BottomNav from '../components/BottomNav.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { getAnalytics } from '../lib/analyticsData.js'

const RANGE_OPTIONS = [
  { value: 'today', label: 'Today' },
  { value: '7days', label: 'Last 7 days' },
  { value: '30days', label: 'Last 30 days' },
]

const DAY_ORDER = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

const EMPTY_ANALYTICS = {
  menuScans: 0,
  dishViews: 0,
  aiChats: 0,
  arViews: 0,
  topDishes: [],
  scansByDay: {
    Mon: 0,
    Tue: 0,
    Wed: 0,
    Thu: 0,
    Fri: 0,
    Sat: 0,
    Sun: 0,
  },
  topQuestions: [],
}

function QrIcon() {
  return (
    <svg aria-hidden="true" className="h-5 w-5" fill="none" viewBox="0 0 24 24">
      <path
        d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM15 15h2v2h-2zM18 14h2v2h-2zM18 18h2v2h-2zM14 18h2v2h-2z"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.8"
      />
    </svg>
  )
}

function DishIcon() {
  return (
    <svg aria-hidden="true" className="h-5 w-5" fill="none" viewBox="0 0 24 24">
      <path
        d="M7.5 4.5v6.25a2.75 2.75 0 0 1-2.75 2.75M7.5 4.5v6.25a2.75 2.75 0 0 0 2.75 2.75V20M14.5 4.5v6.75M14.5 8.25H20V20"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.8"
      />
    </svg>
  )
}

function ChatIcon() {
  return (
    <svg aria-hidden="true" className="h-5 w-5" fill="none" viewBox="0 0 24 24">
      <path
        d="M7 18.25 3.75 20V6.75A1.75 1.75 0 0 1 5.5 5h13A1.75 1.75 0 0 1 20.25 6.75v8.5A1.75 1.75 0 0 1 18.5 17H7Z"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.8"
      />
    </svg>
  )
}

function StarIcon() {
  return (
    <svg aria-hidden="true" className="h-5 w-5" fill="currentColor" viewBox="0 0 24 24">
      <path d="m12 3.75 2.55 5.16 5.7.83-4.12 4.02.98 5.68L12 16.76l-5.11 2.68.98-5.68-4.12-4.02 5.7-.83Z" />
    </svg>
  )
}

function ArIcon() {
  return (
    <svg aria-hidden="true" className="h-5 w-5" fill="none" viewBox="0 0 24 24">
      <path
        d="M8 4.75 4.75 6.5v11L8 19.25m0-14.5 4-1.75m-4 1.75v14.5m4-16.25 4 1.75m-4-1.75v14.5m4-12.75 3.25 1.75v11L16 19.25m0-14.5v14.5"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.6"
      />
    </svg>
  )
}

const STAT_ICONS = {
  scans: QrIcon,
  views: DishIcon,
  chats: ChatIcon,
  ar: ArIcon,
}

function Analytics() {
  const { currentUser } = useAuth()
  const [range, setRange] = useState('7days')
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [dropdownOpen, setDropdownOpen] = useState(false)
  const dropdownRef = useRef(null)

  // Firebase Console → Firestore → Indexes → Add index:
  // Collection: events
  // Fields: timestamp (Ascending), type (Ascending)
  useEffect(() => {
    if (!currentUser?.uid) {
      setData(EMPTY_ANALYTICS)
      setLoading(false)
      return
    }

    let isMounted = true

    async function load() {
      try {
        setLoading(true)
        setData(null)
        const result = await getAnalytics(currentUser.uid, range)

        if (isMounted) {
          setData(result || EMPTY_ANALYTICS)
        }
      } catch {
        if (isMounted) {
          toast.error('Unable to load analytics right now.')
          setData(EMPTY_ANALYTICS)
        }
      } finally {
        if (isMounted) {
          setLoading(false)
        }
      }
    }

    load()

    return () => {
      isMounted = false
    }
  }, [currentUser?.uid, range])

  useEffect(() => {
    if (!dropdownOpen) {
      return undefined
    }

    function handleClickOutside(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setDropdownOpen(false)
      }
    }

    window.addEventListener('mousedown', handleClickOutside)

    return () => {
      window.removeEventListener('mousedown', handleClickOutside)
    }
  }, [dropdownOpen])

  const selectedRangeLabel = useMemo(
    () => RANGE_OPTIONS.find((option) => option.value === range)?.label || 'Last 7 days',
    [range],
  )

  const stats = useMemo(
    () => [
      {
        key: 'scans',
        label: 'Menu Scans',
        value: data?.menuScans ?? 0,
        accent: 'bg-[#00694c]/10 text-[#00694c]',
      },
      {
        key: 'views',
        label: 'Dish Views',
        value: data?.dishViews ?? 0,
        accent: 'bg-[#ffdcc5] text-[#904800]',
      },
      {
        key: 'chats',
        label: 'AI Chats',
        value: data?.aiChats ?? 0,
        accent: 'bg-[#e1f5ee] text-[#00694c]',
      },
      {
        key: 'ar',
        label: 'AR Views',
        value: data?.arViews ?? 0,
        accent: 'bg-[#fff4d6] text-[#9a6700]',
      },
    ],
    [data],
  )

  const chartData = useMemo(() => {
    const scansByDay = data?.scansByDay || EMPTY_ANALYTICS.scansByDay
    const maxCount = Math.max(...DAY_ORDER.map((day) => scansByDay[day] || 0), 0)
    let tallestHighlighted = false

    return DAY_ORDER.map((day) => {
      const count = scansByDay[day] || 0
      const height = maxCount > 0 ? Math.max((count / maxCount) * 100, 8) : 10
      const showTooltip = !tallestHighlighted && maxCount > 0 && count === maxCount

      if (showTooltip) {
        tallestHighlighted = true
      }

      return {
        day,
        count,
        height: `${height}%`,
        showTooltip,
      }
    })
  }, [data])

  const topDishes = useMemo(() => {
    const dishes = data?.topDishes || []
    const topViews = dishes[0]?.views || 0

    return dishes.slice(0, 5).map((dish, index) => ({
      ...dish,
      rank: index + 1,
      progress: topViews > 0 ? `${(dish.views / topViews) * 100}%` : '0%',
    }))
  }, [data])

  const topQuestions = useMemo(() => (data?.topQuestions || []).slice(0, 5), [data])

  const showEmptyState =
    !loading &&
    (data?.menuScans ?? 0) === 0 &&
    (data?.dishViews ?? 0) === 0 &&
    (data?.aiChats ?? 0) === 0 &&
    (data?.arViews ?? 0) === 0

  const handleCopyMenuLink = async () => {
    if (!currentUser?.uid) {
      return
    }

    try {
      await navigator.clipboard.writeText(`${window.location.origin}/menu/${currentUser.uid}`)
      toast.success('Menu link copied!')
    } catch {
      toast.error('Unable to copy the menu link.')
    }
  }

  return (
    <main className="min-h-screen bg-[#fcf9f8] pb-24 text-[#1c1b1b]">
      <header className="sticky top-0 z-40 border-b border-[#e5e2e1] bg-[#fcf9f8]/95 backdrop-blur">
        <div className="mx-auto flex h-14 w-full max-w-[420px] items-center justify-between px-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#e1f5ee] text-[#00694c]">
              <svg aria-hidden="true" className="h-5 w-5" fill="none" viewBox="0 0 24 24">
                <path
                  d="M5 19V9M12 19V5M19 19v-7M3.5 19.5h17"
                  stroke="currentColor"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="1.8"
                />
              </svg>
            </div>
            <div>
              <h1 className="text-[20px] font-bold leading-6 text-[#00694c]">Analytics</h1>
              <p className="text-[11px] text-[#6d7a73]">Overview and engagement snapshot</p>
            </div>
          </div>

          <div ref={dropdownRef} className="relative">
            <button
              type="button"
              onClick={() => setDropdownOpen((current) => !current)}
              className="rounded-xl bg-[#f0eded] px-3 py-2 text-[12px] font-semibold text-[#00694c] transition-transform active:scale-95"
            >
              {selectedRangeLabel} ▾
            </button>

            {dropdownOpen ? (
              <div className="absolute right-0 top-[calc(100%+8px)] z-50 min-w-[150px] overflow-hidden rounded-xl border border-[#e5e2e1] bg-white shadow-[0_8px_24px_rgba(0,0,0,0.12)]">
                {RANGE_OPTIONS.map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => {
                      setRange(option.value)
                      setDropdownOpen(false)
                    }}
                    className={`flex w-full items-center justify-between px-3 py-2 text-left text-[13px] ${
                      range === option.value ? 'bg-[#f0faf6] font-semibold text-[#00694c]' : 'text-[#1c1b1b]'
                    }`}
                  >
                    <span>{option.label}</span>
                    {range === option.value ? <span>✓</span> : null}
                  </button>
                ))}
              </div>
            ) : null}
          </div>
        </div>
      </header>

      <div className="mx-auto w-full max-w-[420px] pb-28">
        <main className="space-y-6 px-4 pt-3">
          <section>
            <div className="mb-4">
              <h2 className="text-[24px] font-bold leading-[30px] text-[#1c1b1b]">Overview</h2>
              <p className="mt-1 text-[14px] text-[#6d7a73]">Live restaurant engagement data</p>
            </div>

            {showEmptyState ? (
              <div className="mb-4 rounded-xl border border-[#f0f0f0] bg-white px-6 py-8 text-center shadow-[0px_2px_12px_rgba(0,0,0,0.08)]">
                <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-[#e1f5ee] text-[#00694c]">
                  <svg aria-hidden="true" className="h-7 w-7" fill="none" viewBox="0 0 24 24">
                    <path
                      d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM15 15h2v2h-2zM18 14h2v2h-2zM18 18h2v2h-2zM14 18h2v2h-2z"
                      stroke="currentColor"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth="1.8"
                    />
                  </svg>
                </div>
                <h3 className="text-[18px] font-bold text-[#1c1b1b]">No data yet</h3>
                <p className="mx-auto mt-2 max-w-[270px] text-[14px] leading-6 text-[#6d7a73]">
                  Share your QR code with customers to start seeing real analytics here.
                </p>
                <button
                  type="button"
                  onClick={handleCopyMenuLink}
                  className="mt-5 inline-flex h-11 items-center justify-center rounded-[12px] bg-[#00694c] px-5 text-[14px] font-semibold text-white transition-transform active:scale-95"
                >
                  Copy menu link
                </button>
              </div>
            ) : null}

            <div className="grid grid-cols-2 gap-3">
              {loading
                ? Array.from({ length: 4 }).map((_, index) => (
                    <div
                      key={`stat-skeleton-${index}`}
                      className="flex h-32 flex-col justify-between rounded-xl border border-[#f0f0f0] bg-white p-5 shadow-[0px_2px_12px_rgba(0,0,0,0.08)]"
                    >
                      <div className="h-10 w-10 animate-pulse rounded-lg bg-[#ece9e8]" />
                      <div className="space-y-3">
                        <div className="h-3 w-20 animate-pulse rounded bg-[#f1efee]" />
                        <div className="h-8 w-24 animate-pulse rounded bg-[#ece9e8]" />
                      </div>
                    </div>
                  ))
                : stats.map((stat) => {
                const Icon = STAT_ICONS[stat.key]

                return (
                  <div
                    key={stat.key}
                    className="flex h-32 flex-col justify-between rounded-xl border border-[#f0f0f0] bg-white p-5 shadow-[0px_2px_12px_rgba(0,0,0,0.08)]"
                  >
                    <div className="flex items-start">
                      <div className={`rounded-lg p-2 ${stat.accent}`}>
                        <Icon />
                      </div>
                    </div>

                    <div className="text-center">
                      <p className="text-[12px] font-semibold text-[#6d7a73]">{stat.label}</p>
                      <p className="mt-2 text-[24px] font-semibold leading-7 text-[#1c1b1b]">{stat.value}</p>
                    </div>
                  </div>
                )
              })}
            </div>
          </section>

          <section className="rounded-xl border border-[#f0f0f0] bg-white p-5 shadow-[0px_2px_12px_rgba(0,0,0,0.08)]">
            <div className="mb-6 flex items-center justify-between">
              <div>
                <h3 className="text-[18px] font-semibold text-[#1c1b1b]">Scan Activity</h3>
                <p className="mt-1 text-[12px] text-[#6d7a73]">Menu scans grouped by day</p>
              </div>
              <span className="rounded-full bg-[#f6f3f2] px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide text-[#6d7a73]">
                CSS Chart
              </span>
            </div>

            {loading ? (
              <div className="flex h-40 items-end justify-between gap-2 px-1">
                {Array.from({ length: 7 }).map((_, index) => (
                  <div key={`bar-skeleton-${index}`} className="flex h-full flex-1 flex-col items-center justify-end gap-2">
                    <div className="flex h-full w-full items-end overflow-hidden rounded-t-[14px] bg-[#f6f3f2]">
                      <div
                        className="w-full animate-pulse rounded-t-[14px] bg-[#dcd9d9]"
                        style={{ height: `${20 + index * 8}%` }}
                      />
                    </div>
                    <span className="h-3 w-6 animate-pulse rounded bg-[#ece9e8]" />
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex h-40 items-end justify-between gap-2 px-1">
                {chartData.map((bar) => (
                  <div key={bar.day} className="flex h-full flex-1 flex-col items-center justify-end gap-2">
                    <div className="relative flex h-full w-full items-end overflow-hidden rounded-t-[14px] bg-[#f6f3f2]">
                      {bar.showTooltip ? (
                        <div className="absolute left-1/2 top-3 -translate-x-1/2 rounded-full bg-[#1c1b1b] px-2.5 py-1 text-[10px] font-semibold text-white">
                          {bar.count}
                        </div>
                      ) : null}
                      <div
                        className="w-full rounded-t-[14px] bg-[#00694c] transition-all duration-300"
                        style={{ height: bar.height }}
                      />
                    </div>
                    <span className="text-[10px] font-medium uppercase tracking-wide text-[#6d7a73]">{bar.day}</span>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section>
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h3 className="text-[18px] font-semibold text-[#1c1b1b]">Top Dishes</h3>
                <p className="mt-1 text-[12px] text-[#6d7a73]">Most viewed dishes from menu visits</p>
              </div>
            </div>

            <div className="space-y-3">
              {loading ? (
                <div className="rounded-xl border border-[#f0f0f0] bg-white p-4 shadow-[0px_2px_12px_rgba(0,0,0,0.08)]">
                  <div className="flex items-center gap-4">
                    <div className="h-12 w-12 animate-pulse rounded-full bg-[#ece9e8]" />
                    <div className="min-w-0 flex-1 space-y-3">
                      <div className="h-4 w-32 animate-pulse rounded bg-[#ece9e8]" />
                      <div className="h-1.5 w-28 animate-pulse rounded-full bg-[#f0eded]" />
                    </div>
                  </div>
                </div>
              ) : topDishes.length ? (
                topDishes.map((dish) => (
                  <div
                    key={dish.dishId}
                    className="flex items-center gap-4 rounded-xl border border-[#f0f0f0] bg-white p-4 shadow-[0px_2px_12px_rgba(0,0,0,0.08)]"
                  >
                    <div
                      className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-[18px] font-semibold ${
                        dish.rank === 1 ? 'bg-[#ffdcc5] text-[#904800]' : 'bg-[#f0eded] text-[#6d7a73]'
                      }`}
                    >
                      {dish.rank}
                    </div>

                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[14px] font-semibold text-[#1c1b1b]">{dish.dishName}</p>
                      <div className="mt-2 flex items-center gap-2">
                        <div className="h-1.5 w-24 overflow-hidden rounded-full bg-[#f0eded]">
                          <div className="h-full rounded-full bg-[#00694c]" style={{ width: dish.progress }} />
                        </div>
                        <span className="text-[10px] text-[#6d7a73]">{dish.views} views</span>
                      </div>
                    </div>
                  </div>
                ))
              ) : (
                <div className="rounded-xl border border-dashed border-[#d7d1cd] bg-white px-5 py-8 text-center text-[14px] text-[#6d7a73]">
                  No dish views yet — share your QR code to get started!
                </div>
              )}
            </div>
          </section>

          <section className="relative overflow-hidden rounded-2xl bg-[#00694c] p-5 shadow-[0px_2px_12px_rgba(0,0,0,0.08)]">
            <div className="absolute -right-10 -top-10 h-28 w-28 rounded-full bg-[#86f8c9]/15 blur-2xl" />
            <div className="relative z-10">
              <div className="mb-4 flex items-center gap-2">
                <span className="rounded-full bg-white/15 p-2 text-white">
                  <ChatIcon />
                </span>
                <div>
                  <h3 className="text-[18px] font-semibold text-white">AI Questions</h3>
                  <p className="text-[12px] text-[#dff8ec]">Most common customer questions</p>
                </div>
              </div>

              <div className="space-y-2.5">
                {loading ? (
                  <>
                    <div className="rounded-xl border border-white/10 bg-white/10 p-3">
                      <div className="h-4 w-4/5 animate-pulse rounded bg-white/20" />
                    </div>
                    <div className="rounded-xl border border-white/10 bg-white/10 p-3">
                      <div className="h-4 w-3/5 animate-pulse rounded bg-white/20" />
                    </div>
                  </>
                ) : topQuestions.length ? (
                  topQuestions.map((question) => (
                    <div
                      key={question.message}
                      className="flex items-center justify-between rounded-xl border border-white/10 bg-white/10 p-3"
                    >
                      <p className="pr-3 text-[13px] text-white">{question.message}</p>
                      <span className="shrink-0 rounded-full bg-white/20 px-2 py-1 text-[10px] font-semibold text-white">
                        {question.count}
                      </span>
                    </div>
                  ))
                ) : (
                  <div className="rounded-xl border border-white/10 bg-white/10 px-4 py-6 text-center text-[13px] text-[#dff8ec]">
                    No questions yet — customers will ask the AI waiter soon!
                  </div>
                )}
              </div>
            </div>
          </section>
        </main>
      </div>

      <BottomNav />
    </main>
  )
}

export default Analytics
