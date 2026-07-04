import { useEffect, useMemo, useState } from 'react'
import { doc, getDoc } from 'firebase/firestore'
import { useNavigate } from 'react-router-dom'
import QRCodeLib from 'qrcode'
import toast from 'react-hot-toast'
import BottomNav from '../components/BottomNav.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { db } from '../lib/firebase.js'

function ArrowLeftIcon() {
  return (
    <svg aria-hidden="true" className="h-6 w-6" fill="none" viewBox="0 0 24 24">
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

function ShareHeaderIcon() {
  return (
    <svg aria-hidden="true" className="h-6 w-6" fill="none" viewBox="0 0 24 24">
      <path
        d="M12 5v9m0-9 3.5 3.5M12 5 8.5 8.5M5 19.25h14"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.8"
      />
    </svg>
  )
}

function DownloadIcon() {
  return (
    <svg aria-hidden="true" className="h-5 w-5" fill="none" viewBox="0 0 24 24">
      <path
        d="M12 4v10m0 0 4-4m-4 4-4-4M5 20h14"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.8"
      />
    </svg>
  )
}

function ShareIcon() {
  return (
    <svg aria-hidden="true" className="h-5 w-5" fill="none" viewBox="0 0 24 24">
      <path
        d="M14 5a3 3 0 1 0 0 6 3 3 0 0 0 0-6ZM6 10a3 3 0 1 0 0 6 3 3 0 0 0 0-6ZM18 13a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.8"
      />
      <path
        d="m8.6 11.4 4.8-2.8m-4.5 6.7 6.2 2.5"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.8"
      />
    </svg>
  )
}

function CopyIcon() {
  return (
    <svg aria-hidden="true" className="h-5 w-5" fill="none" viewBox="0 0 24 24">
      <rect x="9" y="9" width="10" height="10" rx="2" stroke="currentColor" strokeWidth="1.8" />
      <path
        d="M7 15H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h7a2 2 0 0 1 2 2v1"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.8"
      />
    </svg>
  )
}

function SpinnerIcon() {
  return (
    <svg aria-hidden="true" className="h-8 w-8 animate-spin text-[#00694c]" fill="none" viewBox="0 0 24 24">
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

function sanitizeFileSegment(value) {
  return String(value || 'restaurant')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '-')
    .replace(/[^a-z0-9-]/g, '')
}

function QRCode() {
  const { currentUser } = useAuth()
  const navigate = useNavigate()
  const [qrDataUrl, setQrDataUrl] = useState('')
  const [restaurantName, setRestaurantName] = useState('Your Restaurant')
  const [loading, setLoading] = useState(true)
  const [restaurantSubtitle, setRestaurantSubtitle] = useState('Table QR')
  const [restaurantLogoUrl, setRestaurantLogoUrl] = useState('')

  const restaurantId = currentUser?.uid || ''
  const menuUrl = useMemo(
    () => (restaurantId ? `${window.location.origin}/menu/${restaurantId}` : ''),
    [restaurantId],
  )

  useEffect(() => {
    if (!restaurantId) {
      setLoading(false)
      return
    }

    let isMounted = true

    async function loadQrPage() {
      try {
        setLoading(true)

        const [restaurantSnapshot, nextQrDataUrl] = await Promise.all([
          getDoc(doc(db, 'restaurants', restaurantId)),
          QRCodeLib.toDataURL(menuUrl, {
            width: 400,
            margin: 2,
            color: { dark: '#00694c', light: '#ffffff' },
          }),
        ])

        if (!isMounted) {
          return
        }

        if (restaurantSnapshot.exists()) {
          const restaurant = restaurantSnapshot.data()
          setRestaurantName(restaurant.name || 'Your Restaurant')
          setRestaurantLogoUrl(restaurant.logo_url || '')
          const subtitleParts = ['Table QR', restaurant.address || ''].filter(Boolean)
          setRestaurantSubtitle(subtitleParts.join(' • '))
        } else {
          setRestaurantName('Your Restaurant')
          setRestaurantSubtitle('Table QR')
          setRestaurantLogoUrl('')
        }

        setQrDataUrl(nextQrDataUrl)
      } catch {
        if (isMounted) {
          toast.error('Unable to generate your QR code right now.')
        }
      } finally {
        if (isMounted) {
          setLoading(false)
        }
      }
    }

    loadQrPage()

    return () => {
      isMounted = false
    }
  }, [menuUrl, restaurantId])

  const handleDownload = () => {
    if (!qrDataUrl) {
      return
    }

    const link = document.createElement('a')
    link.href = qrDataUrl
    link.download = `technorphic-qr-${sanitizeFileSegment(restaurantName)}.png`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  const handleShareWhatsApp = () => {
    if (!menuUrl) {
      return
    }

    const text = `Scan to view our AR menu: ${menuUrl}`
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener,noreferrer')
  }

  const handleCopyLink = async () => {
    if (!menuUrl) {
      return
    }

    try {
      await navigator.clipboard.writeText(menuUrl)
      toast.success('Link copied! ✓')
    } catch {
      toast.error('Unable to copy the menu link.')
    }
  }

  return (
    <main className="flex min-h-screen flex-col items-center bg-[#fcf9f8] text-[#1c1b1b] antialiased">
      <div className="relative flex min-h-screen w-full max-w-[390px] flex-col bg-[#fcf9f8]">
        <header className="sticky top-0 z-50 flex h-14 items-center justify-between border-b border-[#e5e2e1] bg-[#fcf9f8] px-4">
          <button
            type="button"
            onClick={() => navigate('/dashboard')}
            className="-ml-2 flex h-10 w-10 items-center justify-center transition-opacity active:opacity-70"
          >
            <ArrowLeftIcon />
          </button>
          <h1 className="flex-1 truncate px-2 text-center text-[18px] font-semibold leading-6 text-[#1c1b1b]">
            My QR Code
          </h1>
          <button
            type="button"
            onClick={handleShareWhatsApp}
            className="-mr-2 flex h-10 w-10 items-center justify-center text-[#1D9E75] transition-opacity active:opacity-70"
          >
            <ShareHeaderIcon />
          </button>
        </header>

        <main className="flex-1 overflow-y-auto pb-24">
          <div className="m-4 flex items-start gap-3 rounded-xl border border-[#C6EBDC] bg-[#E8F8F2] p-4 shadow-sm">
            <div className="mt-0.5 shrink-0 text-[#1D9E75]">
              <svg aria-hidden="true" className="h-5 w-5" fill="none" viewBox="0 0 24 24">
                <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.8" />
                <path d="M12 10.5v5M12 8h.01" stroke="currentColor" strokeLinecap="round" strokeWidth="1.8" />
              </svg>
            </div>
            <p className="text-[13px] leading-snug text-[#085041]">
              Place this QR on every table. Customers scan it to instantly view your full AR menu - no app needed.
            </p>
          </div>

          <div className="mx-4 mb-6 flex flex-col overflow-hidden rounded-[20px] border border-[#e5e2e1] bg-white shadow-[0_4px_24px_rgba(0,0,0,0.1)]">
            <div className="border-b border-[#e5e2e1] py-4 text-center">
              <span className="text-[14px] font-bold tracking-tight text-[#1D9E75]">TECHNORPHIC AR</span>
            </div>

            <div className="flex flex-col items-center justify-center bg-[#fcf9f8] px-6 py-8">
              <div className="relative h-[220px] w-[220px] rounded-lg border border-[#e5e2e1] bg-white p-2 shadow-inner">
                {loading ? (
                  <div className="flex h-full w-full flex-col items-center justify-center gap-3 rounded border-4 border-[#f5f5f5]">
                    <SpinnerIcon />
                    <span className="text-[13px] font-medium text-[#6d7a73]">Generating QR...</span>
                  </div>
                ) : qrDataUrl ? (
                  <img
                    src={qrDataUrl}
                    alt={`QR code for ${restaurantName}`}
                    className="h-full w-full rounded object-contain"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center rounded border-4 border-black text-[14px] text-[#6d7a73]">
                    QR unavailable
                  </div>
                )}
              </div>
            </div>

            <div className="border-b border-[#e5e2e1] bg-[#fcf9f8] px-6 pb-6 pt-2 text-center">
              <div className="mb-3 flex justify-center">
                <div className="flex h-14 w-14 items-center justify-center overflow-hidden rounded-full border border-[#e5e2e1] bg-[#E8F8F2] text-[18px] font-bold text-[#00694c] shadow-sm">
                  {restaurantLogoUrl ? (
                    <img src={restaurantLogoUrl} alt={`${restaurantName} logo`} className="h-full w-full object-cover" />
                  ) : (
                    (restaurantName.trim()[0] || 'R').toUpperCase()
                  )}
                </div>
              </div>
              <h2 className="mb-1 text-[18px] font-bold text-[#1c1b1b]">{restaurantName}</h2>
              <p className="text-[12px] text-[#6d7a73]">{restaurantSubtitle}</p>
            </div>

            <div className="flex items-center justify-between bg-[#f6f3f2] px-4 py-3 text-[10px] uppercase tracking-wider text-[#6d7a73]">
              <span>Scan to view AR Menu</span>
              <span>Powered by Technorphic</span>
            </div>
          </div>

          <div className="px-4">
            <div className="flex flex-col gap-3">
              <button
                type="button"
                onClick={handleDownload}
                disabled={!qrDataUrl || loading}
                className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#1D9E75] text-[14px] font-semibold text-white shadow-sm transition-all active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-70"
              >
                <DownloadIcon />
                Download QR Code (PNG)
              </button>

              <button
                type="button"
                onClick={handleShareWhatsApp}
                disabled={!menuUrl || loading}
                className="flex h-12 w-full items-center justify-center gap-2 rounded-xl border border-[#25D366] bg-white text-[14px] font-semibold text-[#25D366] shadow-sm transition-all active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-70"
              >
                <ShareIcon />
                Share via WhatsApp
              </button>

              <button
                type="button"
                onClick={handleCopyLink}
                disabled={!menuUrl || loading}
                className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#f0eded] text-[14px] font-semibold text-[#1c1b1b] transition-all active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-70"
              >
                <CopyIcon />
                Copy menu link
              </button>
            </div>

            <div className="m-4 mt-6 flex gap-3 rounded-xl border border-[#FDE68A] bg-[#FFF9E6] p-4 shadow-sm">
              <div className="mt-0.5 shrink-0 text-[#D97706]">
                <svg aria-hidden="true" className="h-5 w-5" fill="none" viewBox="0 0 24 24">
                  <path
                    d="M9 18h6M10 14h4M12 3a6 6 0 0 0-3.8 10.64c.87.72 1.55 1.74 1.8 2.86h4c.25-1.12.93-2.14 1.8-2.86A6 6 0 0 0 12 3Z"
                    stroke="currentColor"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="1.8"
                  />
                </svg>
              </div>
              <div>
                <h3 className="mb-1 text-[13px] font-bold text-[#92400E]">Pro Tip</h3>
                <p className="text-[12px] leading-relaxed text-[#92400E] opacity-90">
                  Print on glossy paper and laminate for durability. A6 size acrylic stands work best for standard restaurant tables.
                </p>
              </div>
            </div>
          </div>
        </main>

        <BottomNav />
      </div>
    </main>
  )
}

export default QRCode
