import { useNavigate, useLocation } from 'react-router-dom'

function MenuIcon({ active, disabled = false }) {
  const color = disabled ? '#bccac1' : active ? '#00694c' : '#6d7a73'

  return (
    <svg aria-hidden="true" className="h-5 w-5" fill="none" viewBox="0 0 24 24">
      <path
        d="M5 4.5v6.25a2.75 2.75 0 0 0 2.75 2.75V20M9 4.5v6.25a2.75 2.75 0 0 1-2.75 2.75M13.5 4.5v6.75M13.5 8.25h5.5V20"
        stroke={color}
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.8"
      />
    </svg>
  )
}

function QrCodeIcon({ active, disabled = false }) {
  const color = disabled ? '#bccac1' : active ? '#00694c' : '#6d7a73'

  return (
    <svg aria-hidden="true" className="h-5 w-5" fill="none" viewBox="0 0 24 24">
      <path
        d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM15 15h2v2h-2zM18 14h2v2h-2zM18 18h2v2h-2zM14 18h2v2h-2z"
        stroke={color}
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.8"
      />
    </svg>
  )
}

function AnalyticsIcon({ active, disabled = false }) {
  const color = disabled ? '#bccac1' : active ? '#00694c' : '#6d7a73'

  return (
    <svg aria-hidden="true" className="h-5 w-5" fill="none" viewBox="0 0 24 24">
      <path
        d="M5 19V9M12 19V5M19 19v-7"
        stroke={color}
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.8"
      />
      <path d="M3.5 19.5h17" stroke={color} strokeLinecap="round" strokeWidth="1.8" />
    </svg>
  )
}

function SettingsIcon({ active, disabled = false }) {
  const color = disabled ? '#bccac1' : active ? '#00694c' : '#6d7a73'

  return (
    <svg aria-hidden="true" className="h-5 w-5" fill="none" viewBox="0 0 24 24">
      <path
        d="M12 8.75A3.25 3.25 0 1 0 12 15.25 3.25 3.25 0 0 0 12 8.75Z"
        stroke={color}
        strokeWidth="1.8"
      />
      <path
        d="M19.4 13.5a1.12 1.12 0 0 0 .23 1.24l.04.04a1.35 1.35 0 1 1-1.91 1.91l-.04-.04a1.12 1.12 0 0 0-1.24-.23 1.12 1.12 0 0 0-.68 1.03V17.5a1.35 1.35 0 1 1-2.7 0v-.06a1.12 1.12 0 0 0-.68-1.03 1.12 1.12 0 0 0-1.24.23l-.04.04a1.35 1.35 0 1 1-1.91-1.91l.04-.04a1.12 1.12 0 0 0 .23-1.24 1.12 1.12 0 0 0-1.03-.68H6.5a1.35 1.35 0 1 1 0-2.7h.06a1.12 1.12 0 0 0 1.03-.68 1.12 1.12 0 0 0-.23-1.24l-.04-.04a1.35 1.35 0 1 1 1.91-1.91l.04.04a1.12 1.12 0 0 0 1.24.23h0a1.12 1.12 0 0 0 .68-1.03V6.5a1.35 1.35 0 1 1 2.7 0v.06a1.12 1.12 0 0 0 .68 1.03h0a1.12 1.12 0 0 0 1.24-.23l.04-.04a1.35 1.35 0 1 1 1.91 1.91l-.04.04a1.12 1.12 0 0 0-.23 1.24v0a1.12 1.12 0 0 0 1.03.68h.06a1.35 1.35 0 1 1 0 2.7h-.06a1.12 1.12 0 0 0-1.03.68Z"
        stroke={color}
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.4"
      />
    </svg>
  )
}

const tabs = [
  { key: 'dashboard', label: 'Menu', path: '/dashboard', icon: MenuIcon },
  { key: 'qr', label: 'QR Code', path: '/qr-code', icon: QrCodeIcon },
  { key: 'analytics', label: 'Analytics', path: '/analytics', icon: AnalyticsIcon },
  { key: 'settings', label: 'Settings', path: '/settings', icon: SettingsIcon },
]

function getActiveKey(pathname) {
  if (pathname.startsWith('/qr-code')) {
    return 'qr'
  }

  if (pathname.startsWith('/analytics')) {
    return 'analytics'
  }

  if (pathname.startsWith('/settings')) {
    return 'settings'
  }

  return 'dashboard'
}

function BottomNav() {
  const navigate = useNavigate()
  const location = useLocation()
  const activeKey = getActiveKey(location.pathname)

  const handlePress = (tab) => {
    if (location.pathname !== tab.path) {
      navigate(tab.path)
    }
  }

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 border-t border-[#E6E1DE] bg-white">
      <div className="mx-auto flex w-full max-w-[420px] items-start justify-between px-3 pb-[calc(10px+env(safe-area-inset-bottom))] pt-2">
        {tabs.map((tab) => {
          const isActive = activeKey === tab.key
          const activeColor = '#00694c'
          const inactiveColor = '#6d7a73'
          const color = isActive ? activeColor : inactiveColor
          const Icon = tab.icon

          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => handlePress(tab)}
              className="flex min-w-0 flex-1 flex-col items-center justify-start gap-1 rounded-xl px-1 py-1"
            >
              <div className="relative flex h-6 items-center justify-center">
                <Icon active={isActive} />
              </div>

              <span className="text-[11px] font-medium leading-4" style={{ color }}>
                {tab.label}
              </span>

              <span
                className={`h-1.5 w-1.5 rounded-full transition-opacity ${
                  isActive ? 'opacity-100' : 'opacity-0'
                }`}
                style={{ backgroundColor: activeColor }}
              />
            </button>
          )
        })}
      </div>
    </nav>
  )
}

export default BottomNav
