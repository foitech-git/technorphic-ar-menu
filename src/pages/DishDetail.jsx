import { useEffect, useMemo, useState } from 'react'
import { doc, getDoc } from 'firebase/firestore'
import { useNavigate, useParams } from 'react-router-dom'
import toast from 'react-hot-toast'
import { trackARView, trackDishDetail } from '../lib/analytics.js'
import { db } from '../lib/firebase.js'

function getDishImage(dish) {
  return (
    dish?.photo_url ||
    dish?.photoUrl ||
    dish?.imageUrl ||
    dish?.image ||
    'https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=1200&q=80'
  )
}

function formatPrice(price) {
  const value = String(price || '').trim()

  if (!value) {
    return '₹--'
  }

  return value.startsWith('₹') ? value : `₹${value}`
}

function titleize(value, fallback) {
  const text = String(value || '').trim()

  if (!text) {
    return fallback
  }

  return text
    .split(/[\s_-]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ')
}

function getSpiceText(dish) {
  return titleize(dish?.spice || dish?.spiceLevel, 'Not specified')
}

function getDietText(dish) {
  const diet = String(dish?.diet || '').trim()

  if (!diet) {
    return 'Not specified'
  }

  const lower = diet.toLowerCase()

  if (lower === 'veg') return 'Vegetarian'
  if (lower === 'non-veg') return 'Non-vegetarian'
  if (lower === 'vegan') return 'Vegan'

  return titleize(diet, 'Not specified')
}

function getDietBadge(dish) {
  const diet = String(dish?.diet || '').toLowerCase()

  if (diet.includes('veg') && !diet.includes('non')) {
    return {
      label: diet.includes('vegan') ? 'Vegan' : 'Veg',
      dotClassName: 'bg-[#0f9d58]',
      chipClassName: 'bg-[#f0faf6] text-[#00694c]',
    }
  }

  return {
    label: diet ? titleize(diet, 'Non-veg') : 'Non-veg',
    dotClassName: 'bg-[#E24B4A]',
    chipClassName: 'bg-[#f6f3f2] text-[#3d4943]',
  }
}

function getSpiceBadge(dish) {
  const spice = getSpiceText(dish)
  const lower = spice.toLowerCase()

  if (lower.includes('mild')) {
    return 'bg-[#eef9f2] text-[#0c8b54]'
  }

  if (lower.includes('hot') || lower.includes('spicy')) {
    return 'bg-[#fff1ec] text-[#c65a1a]'
  }

  return 'bg-[#fff7e6] text-[#cc7a00]'
}

function LoadingView() {
  return (
    <main className="min-h-screen bg-[#fcf9f8]">
      <div className="h-[260px] animate-pulse bg-[#dcd9d9]" />
      <div className="-mt-5 rounded-t-[24px] bg-white px-4 pb-28 pt-6">
        <div className="h-8 w-2/3 animate-pulse rounded bg-[#ece9e8]" />
        <div className="mt-4 flex gap-2">
          <div className="h-8 w-24 animate-pulse rounded-full bg-[#f1efee]" />
          <div className="h-8 w-20 animate-pulse rounded-full bg-[#f1efee]" />
          <div className="h-8 w-24 animate-pulse rounded-full bg-[#f1efee]" />
        </div>
        <div className="mt-8 h-5 w-32 animate-pulse rounded bg-[#ece9e8]" />
        <div className="mt-3 h-4 w-full animate-pulse rounded bg-[#f1efee]" />
        <div className="mt-2 h-4 w-5/6 animate-pulse rounded bg-[#f1efee]" />
        <div className="mt-8 h-44 animate-pulse rounded-xl bg-[#f8f6f5]" />
      </div>
      <div className="fixed bottom-0 left-0 right-0 px-4 pb-8">
        <div className="mx-auto h-[56px] max-w-[390px] animate-pulse rounded-[16px] bg-[#d7efe6]" />
      </div>
    </main>
  )
}

function DetailRow({ icon, iconClassName, label, value }) {
  return (
    <div className="flex items-center gap-4 p-5">
      <span className={iconClassName}>{icon}</span>
      <div>
        <p className="text-[11px] font-medium text-[#6d7a73]">{label}</p>
        <p className="text-[12px] font-semibold text-[#1c1b1b]">{value}</p>
      </div>
    </div>
  )
}

function DishDetail() {
  const navigate = useNavigate()
  const { restaurantId, dishId } = useParams()
  const [dish, setDish] = useState(null)
  const [loading, setLoading] = useState(true)
  const [notFound, setNotFound] = useState(false)
  const [scrolled, setScrolled] = useState(false)

  useEffect(() => {
    function handleScroll() {
      setScrolled(window.scrollY > 40)
    }

    handleScroll()
    window.addEventListener('scroll', handleScroll)

    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  useEffect(() => {
    if (!restaurantId || !dishId) {
      setLoading(false)
      setNotFound(true)
      return
    }

    let isMounted = true

    async function loadDish() {
      try {
        setLoading(true)
        setNotFound(false)

        const dishSnapshot = await getDoc(doc(db, 'restaurants', restaurantId, 'dishes', dishId))

        if (!isMounted) {
          return
        }

        if (!dishSnapshot.exists()) {
          setDish(null)
          setNotFound(true)
          return
        }

        setDish({
          id: dishSnapshot.id,
          ...dishSnapshot.data(),
        })
      } catch {
        if (isMounted) {
          toast.error('Unable to load this dish right now.')
          setNotFound(true)
        }
      } finally {
        if (isMounted) {
          setLoading(false)
        }
      }
    }

    loadDish()

    return () => {
      isMounted = false
    }
  }, [restaurantId, dishId])

  useEffect(() => {
    if (!restaurantId || !dishId || !dish) {
      return
    }

    trackDishDetail(restaurantId, dishId, dish.name || '').catch(() => {})
  }, [dish, dishId, restaurantId])

  const shareUrl = typeof window !== 'undefined' ? window.location.href : ''

  const metadata = useMemo(() => {
    const spiceText = getSpiceText(dish)
    const dietText = getDietText(dish)
    const dietBadge = getDietBadge(dish)

    return {
      spiceText,
      dietText,
      dietBadge,
      category: titleize(dish?.category, 'Main Course'),
      description: dish?.description || 'No description added for this dish yet.',
      allergens: titleize(dish?.allergens, 'Not specified'),
    }
  }, [dish])

  const openAiWaiter = () => {
    if (!restaurantId || !dish) {
      return
    }

    navigate(`/menu/${restaurantId}`, {
      state: {
        openChatbot: true,
        prefillMessage: `Tell me about ${dish.name || 'this dish'}`,
      },
    })
  }

  const handleShare = async () => {
    try {
      if (navigator.share) {
        await navigator.share({
          title: dish?.name || 'Dish detail',
          text: `Check out ${dish?.name || 'this dish'} on the menu`,
          url: shareUrl,
        })
        return
      }

      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareUrl)
        toast.success('Link copied!')
        return
      }

      throw new Error('Clipboard unavailable')
    } catch (error) {
      if (error?.name === 'AbortError') {
        return
      }

      toast.error('Unable to share right now.')
    }
  }

  if (loading) {
    return <LoadingView />
  }

  if (notFound || !dish) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#fcf9f8] px-6 text-center">
        <div className="max-w-[320px]">
          <h1 className="text-[28px] font-bold leading-[34px] tracking-[-0.02em] text-[#1c1b1b]">
            Dish not found
          </h1>
          <p className="mt-3 text-[15px] leading-6 text-[#6d7a73]">
            We could not find this dish in the restaurant menu.
          </p>
          <button
            type="button"
            onClick={() => navigate(`/menu/${restaurantId}`)}
            className="mt-6 inline-flex h-11 items-center justify-center rounded-[12px] bg-[#00694c] px-5 text-[15px] font-semibold text-white"
          >
            Back to menu
          </button>
        </div>
      </main>
    )
  }

  return (
    <main className="min-h-screen bg-[#fcf9f8] pb-28 text-[#1c1b1b]">
      <header
        className={`fixed left-0 top-0 z-[60] flex h-16 w-full items-center justify-between px-4 transition-all duration-300 ${
          scrolled ? 'bg-[#fcf9f8]/95 shadow-[0_1px_3px_rgba(0,0,0,0.12)] backdrop-blur' : 'bg-transparent'
        }`}
      >
        <button
          type="button"
          onClick={() => navigate(-1)}
          className={`flex h-10 w-10 items-center justify-center rounded-full transition-transform active:scale-95 ${
            scrolled ? 'bg-white text-[#1c1b1b]' : 'bg-black/30 text-white backdrop-blur-sm'
          }`}
        >
          <span className="text-[22px]">‹</span>
        </button>

        <button
          type="button"
          onClick={handleShare}
          className={`flex h-10 w-10 items-center justify-center rounded-full transition-transform active:scale-95 ${
            scrolled ? 'bg-white text-[#1c1b1b]' : 'bg-black/30 text-white backdrop-blur-sm'
          }`}
        >
          <svg aria-hidden="true" className="h-5 w-5" fill="none" viewBox="0 0 24 24">
            <path
              d="M14 5 19 9.5 14 14M18.5 9.5H10a4.5 4.5 0 0 0-4.5 4.5v5"
              stroke="currentColor"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="1.8"
            />
          </svg>
        </button>
      </header>

      <section className="relative h-[260px] w-full overflow-hidden">
        <img src={getDishImage(dish)} alt={dish.name || 'Dish'} className="h-full w-full object-cover" />

        <button
          type="button"
          onClick={() => {
            trackARView(restaurantId, dishId, dish.name || '').catch(() => {})
            navigate(`/ar/${restaurantId}/${dishId}`, {
              state: {
                dish,
                trackedARView: true,
                fromDishDetail: true,
              },
            })
          }}
          className="absolute bottom-10 right-4 z-10 flex items-center gap-2 rounded-full bg-[#7f77dd] px-4 py-2 text-[12px] font-semibold text-white shadow-lg transition-transform active:scale-95"
        >
          <svg aria-hidden="true" className="h-[18px] w-[18px]" fill="none" viewBox="0 0 24 24">
            <path
              d="M8 4.75 4.75 6.5v11L8 19.25m0-14.5 4-1.75m-4 1.75v14.5m4-16.25 4 1.75m-4-1.75v14.5m4-12.75 3.25 1.75v11L16 19.25m0-14.5v14.5"
              stroke="currentColor"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="1.6"
            />
          </svg>
          <span>View in AR ✨</span>
        </button>
      </section>

      <div className="relative -mt-5 rounded-t-[24px] bg-white px-4 pt-6 shadow-[0_-6px_18px_rgba(0,0,0,0.05)]">
        <div className="mb-2 flex items-start justify-between gap-4">
          <h1 className="text-[22px] font-semibold leading-7 text-[#1c1b1b]">{dish.name || 'Untitled Dish'}</h1>
          <span className="shrink-0 text-[22px] font-semibold leading-7 text-[#00694c]">{formatPrice(dish.price)}</span>
        </div>

        <div className="mb-6 flex flex-wrap items-center gap-2">
          <div
            className={`flex items-center gap-1 rounded-full px-3 py-1 text-[12px] font-semibold ${getSpiceBadge(dish)}`}
          >
            <span>🌶</span>
            <span>{metadata.spiceText}</span>
          </div>
          <div
            className={`flex items-center gap-1.5 rounded-full px-3 py-1 text-[12px] font-semibold ${metadata.dietBadge.chipClassName}`}
          >
            <span className={`h-2 w-2 rounded-full ${metadata.dietBadge.dotClassName}`} />
            <span>{metadata.dietBadge.label}</span>
          </div>
          <div className="rounded-full bg-[#f0eded] px-3 py-1 text-[12px] font-semibold text-[#3d4943]">
            {metadata.category}
          </div>
        </div>

        <section className="mb-8">
          <h2 className="mb-2 text-[18px] font-semibold text-[#1c1b1b]">About this dish</h2>
          <p className="text-[14px] leading-6 text-[#3d4943]">{metadata.description}</p>
        </section>

        <div className="mb-8 overflow-hidden rounded-xl border border-[#bccac1] bg-white">
          <div className="border-b border-[#bccac1]">
            <DetailRow
              icon="🔥"
              iconClassName="text-[20px]"
              label="Spice Level"
              value={metadata.spiceText}
            />
          </div>
          <div className="border-b border-[#bccac1]">
            <DetailRow
              icon="●"
              iconClassName={metadata.dietBadge.dotClassName}
              label="Diet"
              value={metadata.dietText}
            />
          </div>
          <DetailRow
            icon="i"
            iconClassName="flex h-6 w-6 items-center justify-center rounded-full bg-[#ffdad6] text-[14px] font-bold text-[#ba1a1a]"
            label="Allergens"
            value={metadata.allergens}
          />
        </div>

        <button
          type="button"
          onClick={openAiWaiter}
          className="mb-10 flex w-full items-center gap-4 rounded-2xl bg-[#f0faf6] p-4 text-left transition-transform active:scale-[0.98]"
        >
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#00694c] text-white">
            <span className="text-[20px]">🤖</span>
          </div>
          <div className="flex-1">
            <h3 className="text-[12px] font-semibold text-[#1c1b1b]">Have a question about this dish?</h3>
            <p className="text-[12px] font-bold text-[#00694c]">Ask the AI waiter →</p>
          </div>
        </button>
      </div>

      <div className="fixed bottom-0 left-0 right-0 z-50 bg-gradient-to-t from-[#fcf9f8] via-[#fcf9f8] to-transparent px-4 pb-8 pt-6">
        <button
          type="button"
          onClick={openAiWaiter}
          className="mx-auto flex h-[56px] w-full max-w-[390px] items-center justify-center gap-2 rounded-[16px] bg-[#00694c] shadow-[0_4px_20px_rgba(0,104,76,0.28)] transition-transform active:scale-95"
        >
          <svg aria-hidden="true" className="h-5 w-5 text-white" fill="none" viewBox="0 0 24 24">
            <path
              d="M5 5.75h14a1.25 1.25 0 0 1 1.25 1.25v9.25A1.25 1.25 0 0 1 19 17.5H9.2l-4.45 3.1V7A1.25 1.25 0 0 1 5 5.75Z"
              fill="currentColor"
            />
          </svg>
          <span className="text-[16px] font-semibold text-white">Ask AI Waiter about this dish</span>
        </button>
      </div>
    </main>
  )
}

export default DishDetail
