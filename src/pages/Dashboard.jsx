import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import BottomNav from '../components/BottomNav.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { getDishes, toggleAvailability } from '../lib/dishes.js'
import { getRestaurant } from '../lib/restaurants.js'

function PlusIcon() {
  return (
    <svg aria-hidden="true" className="h-6 w-6" fill="none" viewBox="0 0 24 24">
      <path
        d="M12 5v14M5 12h14"
        stroke="currentColor"
        strokeLinecap="round"
        strokeWidth="2.2"
      />
    </svg>
  )
}

function ChevronRightIcon() {
  return (
    <svg aria-hidden="true" className="h-5 w-5" fill="none" viewBox="0 0 24 24">
      <path
        d="m9 6 6 6-6 6"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="2.2"
      />
    </svg>
  )
}

function QrCodeIcon() {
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

function ToggleOnIcon() {
  return (
    <svg aria-hidden="true" className="h-8 w-12" viewBox="0 0 48 32" fill="none">
      <rect x="4" y="6" width="40" height="20" rx="10" fill="#00694c" />
      <circle cx="30" cy="16" r="8" fill="#FFFFFF" />
    </svg>
  )
}

function ToggleOffIcon() {
  return (
    <svg aria-hidden="true" className="h-8 w-12" viewBox="0 0 48 32" fill="none">
      <rect x="4" y="6" width="40" height="20" rx="10" fill="#D9D9D9" />
      <circle cx="18" cy="16" r="8" fill="#8E9792" />
    </svg>
  )
}

function getDietBadge(dish) {
  const cuisineText = `${dish.category || ''} ${dish.type || ''} ${dish.tags || ''}`.toLowerCase()

  if (dish.spice) {
    const spiceText = String(dish.spice).toLowerCase()

    if (spiceText.includes('mild')) {
      return {
        label: 'Mild',
        className: 'bg-[#DDEFE4] text-[#4BA36D]',
      }
    }

    if (spiceText.includes('medium')) {
      return {
        label: 'Medium',
        className: 'bg-[#F4E2D2] text-[#C97B28]',
      }
    }

    if (spiceText.includes('hot') || spiceText.includes('spicy')) {
      return {
        label: 'Hot',
        className: 'bg-[#F9DAD8] text-[#C44A42]',
      }
    }
  }

  if (cuisineText.includes('veg') || cuisineText.includes('vegetarian')) {
    return {
      label: 'Veg',
      className: 'bg-[#DDEFE4] text-[#4BA36D]',
    }
  }

  return {
    label: 'Menu Item',
    className: 'bg-[#F4E2D2] text-[#C97B28]',
  }
}

function getCategoryBadge(dish) {
  return dish.category || dish.course || dish.cuisine || 'Main Course'
}

function getDishImage(dish) {
  return (
    dish.imageUrl ||
    dish.image ||
    dish.photo_url ||
    dish.photoUrl ||
    'https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=300&q=80'
  )
}

function Dashboard() {
  const { currentUser, logout } = useAuth()
  const navigate = useNavigate()
  const [restaurantName, setRestaurantName] = useState('Your Restaurant')
  const [restaurantMeta, setRestaurantMeta] = useState('')
  const [restaurantLogoUrl, setRestaurantLogoUrl] = useState('')
  const [dishes, setDishes] = useState([])
  const [loadingDishes, setLoadingDishes] = useState(true)
  const [busyDishId, setBusyDishId] = useState(null)
  const firstDishWithGlb = dishes.find((dish) => dish?.glb_url)

  useEffect(() => {
    if (!currentUser?.uid) {
      return undefined
    }

    const unsubscribe = getDishes(
      currentUser.uid,
      (nextDishes) => {
        setDishes(nextDishes)
        setLoadingDishes(false)
      },
      () => {
        setLoadingDishes(false)
        toast.error('Unable to load dishes')
      },
    )

    return unsubscribe
  }, [currentUser?.uid])

  useEffect(() => {
    if (!currentUser?.uid) {
      return
    }

    async function loadRestaurant() {
      try {
        const restaurant = await getRestaurant(currentUser.uid)

        if (!restaurant) {
          return
        }

        setRestaurantName(restaurant.name || 'Your Restaurant')
        setRestaurantLogoUrl(restaurant.logo_url || '')

        const meta = [restaurant.address, restaurant.cuisine].filter(Boolean).join(' • ')
        setRestaurantMeta(meta)
      } catch {
        toast.error('Unable to load restaurant details')
      }
    }

    loadRestaurant()
  }, [currentUser?.uid])

  const handleLogout = async () => {
    await logout()
    toast.success('Logged out')
    navigate('/login')
  }

  const handleToggleAvailability = async (dishId, available) => {
    if (!currentUser?.uid) {
      return
    }

    try {
      setBusyDishId(dishId)
      await toggleAvailability(currentUser.uid, dishId, !available)
    } catch {
      toast.error('Unable to update availability')
    } finally {
      setBusyDishId(null)
    }
  }

  const handlePreviewMenu = () => {
    if (!currentUser?.uid) {
      return
    }

    window.open(`/menu/${currentUser.uid}`, '_blank', 'noopener,noreferrer')
  }

  const handleOpenQrCode = () => {
    navigate('/qr-code')
  }

  const handleTestArView = () => {
    if (!currentUser?.uid || !firstDishWithGlb?.id) {
      return
    }

    window.open(`/ar/${currentUser.uid}/${firstDishWithGlb.id}`, '_blank', 'noopener,noreferrer')
  }

  const handleOpenDish = (dishId) => {
    navigate(`/edit-dish/${dishId}`)
  }

  return (
    <main className="min-h-screen bg-[#fcf9f8] text-[#222222]">
      <header className="border-b border-[#E6E1DE] bg-[#fcf9f8]">
        <div className="mx-auto flex h-16 w-full max-w-[420px] items-center justify-between px-4">
          <div className="flex items-center gap-2.5">
            <span className="h-3.5 w-3.5 bg-[#20A16C]" />
            <span className="text-[15px] font-semibold leading-6 text-[#242424]">Technorphic</span>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="flex h-9 w-9 items-center justify-center rounded-full bg-[#0C8C67] text-[13px] font-medium text-[#BDEBD9]"
          >
            {currentUser?.email?.slice(0, 2).toUpperCase() || 'SG'}
          </button>
        </div>
      </header>

      <div className="mx-auto flex w-full max-w-[420px] flex-col px-4 pb-28 pt-[18px]">
        <section className="rounded-[18px] bg-[#F5F1EF] px-5 py-5 shadow-[0_1px_1px_rgba(0,0,0,0.02),0_2px_8px_rgba(0,0,0,0.03)]">
          <div className="flex items-center justify-between gap-4">
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-[#E8F8F2] text-[18px] font-bold text-[#00694c]">
                {restaurantLogoUrl ? (
                  <img src={restaurantLogoUrl} alt={`${restaurantName} logo`} className="h-full w-full object-cover" />
                ) : (
                  (restaurantName.trim()[0] || 'R').toUpperCase()
                )}
              </div>
              <div className="min-w-0">
                <h1 className="truncate text-[24px] font-semibold leading-[32px] tracking-[-0.02em] text-[#242424]">
                  {restaurantName}
                </h1>
                <p className="mt-1 truncate text-[14px] font-normal leading-6 text-[#5E635F]">
                  {restaurantMeta || currentUser?.email || 'Restaurant dashboard'}
                </p>
              </div>
            </div>
            <div className="inline-flex h-7 items-center rounded-full border border-[#C7D8CE] bg-[#EEF6F1] px-3 text-[14px] font-medium text-[#16936A]">
              <span className="mr-2 h-2.5 w-2.5 rounded-full bg-[#20A16C]" />
              Open
            </div>
          </div>
        </section>

        <button
          type="button"
          onClick={handlePreviewMenu}
          className="mt-4 inline-flex h-11 items-center justify-center self-start rounded-[12px] border border-[#C7D8CE] bg-[#EEF6F1] px-4 text-[14px] font-semibold leading-5 text-[#16936A] transition-colors hover:bg-[#E2F1E8]"
        >
          Preview My Menu
        </button>

        {firstDishWithGlb ? (
          <button
            type="button"
            onClick={handleTestArView}
            className="mt-3 inline-flex h-11 items-center justify-center self-start rounded-[12px] border border-[#CCC7F7] bg-[#EEEAFD] px-4 text-[14px] font-semibold leading-5 text-[#6E61D9] transition-colors hover:bg-[#e4defc]"
          >
            Test AR View
          </button>
        ) : null}

        <button
          type="button"
          onClick={handleOpenQrCode}
          className="mt-3 inline-flex h-11 items-center justify-center gap-2 self-start rounded-[12px] border border-[#C7D8CE] bg-[#FCF9F8] px-4 text-[14px] font-semibold leading-5 text-[#242424] transition-colors hover:bg-[#F2ECE9]"
        >
          <QrCodeIcon />
          My QR Code
        </button>

        <button
          type="button"
          onClick={() => navigate('/add-dish')}
          className="mt-6 flex h-12 w-full items-center justify-between rounded-[14px] bg-[#20A16C] px-5 text-white shadow-sm transition-colors hover:bg-[#179364]"
        >
          <span className="flex items-center gap-2.5 text-[16px] font-semibold leading-6">
            <PlusIcon />
            Add New Dish
          </span>
          <ChevronRightIcon />
        </button>

        <section className="mt-11">
          <div className="flex items-center justify-between">
            <h2 className="text-[24px] font-semibold leading-8 tracking-[-0.02em] text-[#242424]">
              My Menu
            </h2>
            <div className="inline-flex min-h-8 items-center rounded-full bg-[#ECE8E5] px-4 text-[14px] font-medium leading-5 text-[#5D605E]">
              {dishes.length} {dishes.length === 1 ? 'dish' : 'dishes'}
            </div>
          </div>
          <div className="mt-[14px] h-px w-full bg-[#DED9D5]" />

          <div className="mt-6 flex flex-col gap-3">
            {!loadingDishes && dishes.length === 0 ? (
              <div className="rounded-[18px] border border-dashed border-[#D7D1CD] bg-[#F7F3F1] px-5 py-10 text-center">
                <p className="text-[16px] font-medium leading-6 text-[#3D4641]">
                  No dishes yet — tap Add New Dish to get started
                </p>
              </div>
            ) : null}

            {loadingDishes ? (
              <div className="rounded-[18px] bg-[#F5F1EF] px-5 py-8 text-center text-[15px] text-[#5E635F] shadow-[0_1px_1px_rgba(0,0,0,0.02),0_2px_8px_rgba(0,0,0,0.03)]">
                Loading dishes...
              </div>
            ) : null}

            {dishes.map((dish) => {
              const dietBadge = getDietBadge(dish)
              const categoryBadge = getCategoryBadge(dish)
              const available = dish.available !== false

              return (
                <article
                  key={dish.id}
                  onClick={() => handleOpenDish(dish.id)}
                  className="cursor-pointer rounded-[18px] bg-[#F5F1EF] px-4 py-4 shadow-[0_1px_1px_rgba(0,0,0,0.02),0_2px_8px_rgba(0,0,0,0.03)] transition-transform hover:scale-[1.01]"
                >
                  <div className="flex items-start gap-4">
                    <img
                      src={getDishImage(dish)}
                      alt={dish.name || 'Dish'}
                      className="h-20 w-20 rounded-[12px] object-cover"
                    />

                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <h3 className="truncate text-[18px] font-semibold leading-6 text-[#242424]">
                            {dish.name || 'Untitled Dish'}
                          </h3>
                          <p className="mt-1 text-[14px] font-normal leading-5 text-[#5E635F]">
                            {dish.price ? `₹${dish.price}` : 'Price not set'}
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={(event) => {
                            event.stopPropagation()
                            handleToggleAvailability(dish.id, available)
                          }}
                          disabled={busyDishId === dish.id}
                          className="shrink-0 disabled:opacity-60"
                          aria-label={available ? 'Mark dish unavailable' : 'Mark dish available'}
                        >
                          {available ? <ToggleOnIcon /> : <ToggleOffIcon />}
                        </button>
                      </div>

                      <div className="mt-3 flex flex-wrap gap-2">
                        <span
                          className={`inline-flex min-h-7 items-center rounded-full px-3 text-[13px] font-medium leading-5 ${dietBadge.className}`}
                        >
                          {dietBadge.label}
                        </span>
                        <span className="inline-flex min-h-7 items-center rounded-full border border-[#C9CDCA] bg-[#E8EBE8] px-3 text-[13px] font-medium leading-5 text-[#5D605E]">
                          {categoryBadge}
                        </span>
                      </div>
                    </div>
                  </div>
                </article>
              )
            })}
          </div>
        </section>
      </div>

      <BottomNav />
    </main>
  )
}

export default Dashboard
