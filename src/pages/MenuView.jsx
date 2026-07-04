import { useEffect, useMemo, useState } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router-dom'
import Chatbot from '../components/Chatbot.jsx'
import { trackDishView, trackMenuScan } from '../lib/analytics.js'
import { getPublicMenu } from '../lib/dishes.js'

const CATEGORY_TABS = ['All', 'Starters', 'Mains', 'Breads', 'Desserts', 'Drinks']

function UserIcon() {
  return (
    <svg aria-hidden="true" className="h-5 w-5" fill="none" viewBox="0 0 24 24">
      <circle cx="12" cy="8" r="3.25" stroke="currentColor" strokeWidth="1.8" />
      <path
        d="M6.75 18.25c.72-2.63 2.8-4.25 5.25-4.25s4.53 1.62 5.25 4.25"
        stroke="currentColor"
        strokeLinecap="round"
        strokeWidth="1.8"
      />
    </svg>
  )
}

function SparkleIcon() {
  return <span className="text-[22px] leading-none text-[#1B1036]">✦</span>
}

function ChatIcon() {
  return (
    <svg aria-hidden="true" className="h-7 w-7" fill="none" viewBox="0 0 24 24">
      <path
        d="M5 5.75h14a1.25 1.25 0 0 1 1.25 1.25v9.25A1.25 1.25 0 0 1 19 17.5H9.2l-4.45 3.1V7A1.25 1.25 0 0 1 5 5.75Z"
        fill="#FFFFFF"
      />
      <path
        d="M8 10h8M8 13h5"
        stroke="#14A36F"
        strokeLinecap="round"
        strokeWidth="1.8"
      />
    </svg>
  )
}

function getDishImage(dish) {
  return (
    dish.photo_url ||
    dish.photoUrl ||
    dish.imageUrl ||
    dish.image ||
    'https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=300&q=80'
  )
}

function getRestaurantInitial(name) {
  return String(name || 'R').trim().charAt(0).toUpperCase() || 'R'
}

function normalizeCategory(category) {
  const value = String(category || '').trim()

  if (!value) {
    return 'Mains'
  }

  if (value === 'Main Course') {
    return 'Mains'
  }

  return CATEGORY_TABS.includes(value) ? value : value
}

function getSpiceBadge(dish) {
  const spice = String(dish.spice || dish.spiceLevel || '').toLowerCase()

  if (spice.includes('medium')) {
    return { label: 'MEDIUM', className: 'bg-[#F6E2D1] text-[#C36D1D]', dot: '#E28A3B' }
  }

  if (spice.includes('mild')) {
    return { label: 'MILD', className: 'bg-[#DCF3E2] text-[#3AA25D]', dot: '#21A24F' }
  }

  if (spice.includes('hot')) {
    return { label: 'HOT', className: 'bg-[#F8D9D7] text-[#C03B36]', dot: '#E34A44' }
  }

  if (spice.includes('spicy')) {
    return { label: 'HOT', className: 'bg-[#F8D9D7] text-[#C03B36]', dot: '#E34A44' }
  }

  return { label: 'MEDIUM', className: 'bg-[#F6E2D1] text-[#C36D1D]', dot: '#E28A3B' }
}

function getDietTypeLabel(dish) {
  const diet = String(dish.diet || '').trim()
  return diet ? diet.toUpperCase() : 'NON-VEG'
}

function LoadingCard() {
  return (
    <div className="rounded-[20px] bg-white p-4 shadow-[0px_2px_12px_rgba(0,0,0,0.08)]">
      <div className="flex gap-4">
        <div className="h-[100px] w-[100px] animate-pulse rounded-[12px] bg-[#E6E6E6]" />
        <div className="flex-1">
          <div className="h-6 w-2/3 animate-pulse rounded bg-[#E6E6E6]" />
          <div className="mt-3 h-4 w-full animate-pulse rounded bg-[#ECECEC]" />
          <div className="mt-2 h-4 w-5/6 animate-pulse rounded bg-[#ECECEC]" />
          <div className="mt-4 flex gap-2">
            <div className="h-6 w-20 animate-pulse rounded-full bg-[#ECECEC]" />
            <div className="h-6 w-20 animate-pulse rounded-full bg-[#ECECEC]" />
          </div>
          <div className="mt-4 h-11 w-full animate-pulse rounded-[12px] bg-[#ECE9FB]" />
        </div>
      </div>
    </div>
  )
}

function MenuView() {
  const navigate = useNavigate()
  const location = useLocation()
  const { restaurantId } = useParams()
  const [restaurant, setRestaurant] = useState(null)
  const [dishes, setDishes] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notFound, setNotFound] = useState(false)
  const [selectedCategory, setSelectedCategory] = useState('All')
  const [retryKey, setRetryKey] = useState(0)
  const [chatOpen, setChatOpen] = useState(false)
  const [prefillMessage, setPrefillMessage] = useState('')

  useEffect(() => {
    let isMounted = true

    async function loadMenu() {
      if (!restaurantId) {
        setRestaurant(null)
        setDishes([])
        setError('')
        setNotFound(true)
        setLoading(false)
        return
      }

      try {
        setLoading(true)
        setError('')
        setNotFound(false)
        const result = await getPublicMenu(restaurantId)

        if (!isMounted) {
          return
        }

        if (!result?.restaurant) {
          setRestaurant(null)
          setDishes([])
          setNotFound(true)
          return
        }

        setRestaurant(result.restaurant)
        setDishes(result.dishes || [])
      } catch (loadError) {
        if (!isMounted) {
          return
        }

        console.error('Failed to load public menu:', loadError)
        setRestaurant(null)
        setDishes([])
        setNotFound(false)
        setError('Something went wrong loading this menu. Please try again.')
      } finally {
        if (isMounted) {
          setLoading(false)
        }
      }
    }

    loadMenu()

    return () => {
      isMounted = false
    }
  }, [restaurantId, retryKey])

  useEffect(() => {
    if (!restaurantId || loading || !restaurant) {
      return
    }

    trackMenuScan(restaurantId).catch(() => {})
  }, [loading, restaurant, restaurantId])

  useEffect(() => {
    if (!location.state?.openChatbot) {
      return
    }

    setPrefillMessage(location.state.prefillMessage || '')
    setChatOpen(true)
    navigate(location.pathname, { replace: true, state: {} })
  }, [location.pathname, location.state, navigate])

  const filteredDishes = useMemo(() => {
    if (selectedCategory === 'All') {
      return dishes
    }

    return dishes.filter((dish) => normalizeCategory(dish.category) === selectedCategory)
  }, [dishes, selectedCategory])

  const openChatbot = (prefill = '') => {
    setPrefillMessage(prefill)
    setChatOpen(true)
  }

  const handleDishNavigation = (dish) => {
    trackDishView(restaurantId, dish.id, dish.name || '').catch(() => {})
    navigate(`/dish/${restaurantId}/${dish.id}`)
  }

  if (!loading && error) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#F8F9FA] px-6 text-center">
        <div className="max-w-[320px]">
          <h1 className="text-[28px] font-bold leading-[34px] tracking-[-0.02em] text-[#1C1B1B]">
            Something went wrong loading this menu. Please try again.
          </h1>
          <button
            type="button"
            onClick={() => setRetryKey((current) => current + 1)}
            className="mt-6 inline-flex h-11 items-center justify-center rounded-[12px] bg-[#17A569] px-5 text-[15px] font-semibold text-white"
          >
            Retry
          </button>
        </div>
      </main>
    )
  }

  if (!loading && notFound) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#F8F9FA] px-6 text-center">
        <div>
          <h1 className="text-[28px] font-bold leading-[34px] tracking-[-0.02em] text-[#1C1B1B]">
            Restaurant not found
          </h1>
          <p className="mt-3 text-[16px] leading-6 text-[#5B625E]">
            We could not find a menu for this restaurant.
          </p>
        </div>
      </main>
    )
  }

  return (
    <main className="min-h-screen bg-[#F8F9FA] pb-10 text-[#1C1B1B]">
      <div className="mx-auto w-full max-w-[390px]">
        <header className="flex items-center justify-between px-4 pb-[10px] pt-4">
          <h1 className="text-[18px] font-bold leading-7 text-[#00694C]">Technorphic AR</h1>
          <div className="flex h-10 w-10 items-center justify-center rounded-full border border-[#BCCAC1] bg-[#F1F2F1] text-[#5D625F]">
            <UserIcon />
          </div>
        </header>

        <section
          className="relative min-h-[210px] overflow-hidden px-4 pb-6 pt-[92px] text-white"
          style={{
            backgroundImage: `linear-gradient(180deg, rgba(20, 8, 0, 0.35) 0%, rgba(20, 8, 0, 0.55) 100%), url(${restaurant?.logo_url || 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=1200&q=80'})`,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
          }}
        >
          <div className="mb-4 flex h-14 w-14 items-center justify-center overflow-hidden rounded-full border border-white/25 bg-white/15 text-[18px] font-bold text-white shadow-[0_6px_20px_rgba(0,0,0,0.15)] backdrop-blur-sm">
            {restaurant?.logo_url ? (
              <img src={restaurant.logo_url} alt={`${restaurant?.name || 'Restaurant'} logo`} className="h-full w-full object-cover" />
            ) : (
              getRestaurantInitial(restaurant?.name)
            )}
          </div>
          <h2 className="text-[24px] font-bold leading-[30px] tracking-[-0.02em]">
            {restaurant?.name || 'Restaurant'}
          </h2>
          <p className="mt-2 text-[14px] font-medium leading-5 text-white/95">
            {(restaurant?.cuisine || 'Cuisine') + (restaurant?.address ? ` • ${restaurant.address}` : '')}
          </p>

          <div className="mt-4 flex gap-2">
            <div className="inline-flex items-center gap-1 rounded-full bg-white px-3 py-1.5 text-[14px] font-semibold leading-5 text-[#1C1B1B]">
              <span className="text-[#E3AF21]">★</span>
              4.6
            </div>
            <div className="inline-flex items-center gap-1 rounded-full bg-[#18A664] px-3 py-1.5 text-[14px] font-semibold leading-5 text-white">
              <span className="h-2.5 w-2.5 rounded-[2px] border border-white bg-[#0B8F55]" />
              Open until 11 PM
            </div>
          </div>
        </section>

        <div className="hide-scrollbar overflow-x-auto border-b border-[#E3E3E3] bg-white px-4">
          <div className="flex min-w-max gap-7">
            {CATEGORY_TABS.map((tab) => {
              const selected = selectedCategory === tab
              return (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setSelectedCategory(tab)}
                  className={`border-b-[3px] pb-3 pt-3 text-[16px] leading-6 transition-colors ${
                    selected
                      ? 'border-[#17A569] font-semibold text-[#17A569]'
                      : 'border-transparent font-normal text-[#7A7E7C]'
                  }`}
                >
                  {tab}
                </button>
              )
            })}
          </div>
        </div>

        <section className="space-y-3 px-4 pt-4">
          {loading ? (
            <>
              <LoadingCard />
              <LoadingCard />
              <LoadingCard />
            </>
          ) : null}

          {!loading && dishes.length === 0 ? (
            <div className="rounded-[20px] bg-white px-6 py-12 text-center shadow-[0px_2px_12px_rgba(0,0,0,0.08)]">
              <p className="text-[16px] font-medium leading-6 text-[#5B625E]">
                This restaurant hasn&apos;t added their menu yet. Check back soon!
              </p>
            </div>
          ) : null}

          {!loading && dishes.length > 0 && filteredDishes.length === 0 ? (
            <div className="rounded-[20px] bg-white px-6 py-10 text-center shadow-[0px_2px_12px_rgba(0,0,0,0.08)]">
              <p className="text-[15px] font-medium leading-6 text-[#5B625E]">
                No dishes in this category yet.
              </p>
            </div>
          ) : null}

          {!loading &&
            filteredDishes.map((dish) => {
              const spiceBadge = getSpiceBadge(dish)
              const dietType = getDietTypeLabel(dish)

              return (
                <article
                  key={dish.id}
                  role="button"
                  tabIndex={0}
                  onClick={() => handleDishNavigation(dish)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter' || event.key === ' ') {
                      event.preventDefault()
                      handleDishNavigation(dish)
                    }
                  }}
                  className="rounded-[20px] bg-white p-4 shadow-[0px_2px_12px_rgba(0,0,0,0.08)] transition-transform active:scale-[0.99]"
                >
                  <div className="flex gap-4">
                    <img
                      src={getDishImage(dish)}
                      alt={dish.name || 'Dish'}
                      className="h-[100px] w-[100px] rounded-[12px] object-cover"
                    />

                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-3">
                        <h3 className="truncate pr-2 text-[18px] font-medium leading-7 text-[#292929]">
                          {dish.name || 'Untitled Dish'}
                        </h3>
                        <p className="shrink-0 text-[18px] font-medium leading-7 text-[#292929]">
                          {dish.price ? `₹${dish.price}` : '₹--'}
                        </p>
                      </div>

                      <p className="mt-1 max-h-[56px] overflow-hidden text-[14px] leading-7 text-[#5A605D]">
                        {dish.description || 'Freshly prepared dish from this restaurant.'}
                      </p>

                      <div className="mt-3 flex flex-wrap items-center gap-2">
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-semibold tracking-[0.03em] ${spiceBadge.className}`}
                        >
                          <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: spiceBadge.dot }} />
                          {spiceBadge.label}
                        </span>
                        <span className="inline-flex items-center gap-1 text-[11px] font-medium uppercase tracking-[0.03em] text-[#5A605D]">
                          <span className="h-2 w-2 rounded-full bg-[#D52F2F]" />
                          {dietType}
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={(event) => {
                          event.stopPropagation()
                          navigate(`/ar/${restaurantId}/${dish.id}`, {
                            state: { dish },
                          })
                        }}
                        className="mt-4 flex h-[44px] w-full items-center justify-center gap-2 rounded-[10px] border border-[#CCC7F7] bg-[#EEEAFD] text-[16px] font-medium leading-6 text-[#6E61D9]"
                      >
                        View in AR
                        <SparkleIcon />
                      </button>
                    </div>
                  </div>
                </article>
              )
            })}
        </section>

        <div className="fixed bottom-7 left-1/2 z-30 flex w-full max-w-[390px] -translate-x-1/2 justify-end px-4">
          <button
            type="button"
            onClick={() => openChatbot()}
            className="flex items-end gap-2"
          >
            <div className="rounded-full bg-[#1D1C21] px-4 py-3 text-[16px] font-semibold leading-6 text-white shadow-lg">
              Ask AI Waiter
            </div>
            <span className="flex h-[64px] w-[64px] items-center justify-center rounded-full bg-[#18A664] shadow-[0px_10px_24px_rgba(24,166,100,0.28)]">
              <ChatIcon />
            </span>
          </button>
        </div>

        <Chatbot
          isOpen={chatOpen}
          onClose={() => setChatOpen(false)}
          restaurantId={restaurantId}
          menuData={dishes}
          restaurantName={restaurant?.name || 'Restaurant'}
          prefillMessage={prefillMessage}
        />
      </div>
    </main>
  )
}

export default MenuView
