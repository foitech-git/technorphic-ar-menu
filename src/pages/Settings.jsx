import { useEffect, useMemo, useRef, useState } from 'react'
import {
  EmailAuthProvider,
  deleteUser,
  reauthenticateWithCredential,
  updatePassword,
} from 'firebase/auth'
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  serverTimestamp,
  updateDoc,
} from 'firebase/firestore'
import { useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import BottomNav from '../components/BottomNav.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { auth, db } from '../lib/firebase.js'
import { uploadPhoto } from '../lib/uploadService.js'

const DEFAULT_HOURS = {
  sameHoursDaily: true,
  openTime: '11:00 AM',
  closeTime: '11:00 PM',
  weeklySchedule: {
    Monday: { open: true, openTime: '11:00 AM', closeTime: '11:00 PM' },
    Tuesday: { open: true, openTime: '11:00 AM', closeTime: '11:00 PM' },
    Wednesday: { open: true, openTime: '11:00 AM', closeTime: '11:00 PM' },
    Thursday: { open: true, openTime: '11:00 AM', closeTime: '11:00 PM' },
    Friday: { open: true, openTime: '11:00 AM', closeTime: '11:00 PM' },
    Saturday: { open: false, openTime: '11:00 AM', closeTime: '11:00 PM' },
    Sunday: { open: false, openTime: '11:00 AM', closeTime: '11:00 PM' },
  },
}

function normalizeHours(restaurant = {}) {
  const hours = restaurant.hours || {}
  const weeklySchedule = hours.weeklySchedule || restaurant.weeklySchedule || DEFAULT_HOURS.weeklySchedule

  return {
    sameHoursDaily:
      typeof hours.sameHoursDaily === 'boolean'
        ? hours.sameHoursDaily
        : typeof restaurant.sameHoursDaily === 'boolean'
          ? restaurant.sameHoursDaily
          : DEFAULT_HOURS.sameHoursDaily,
    openTime: hours.openTime || restaurant.openTime || DEFAULT_HOURS.openTime,
    closeTime: hours.closeTime || restaurant.closeTime || DEFAULT_HOURS.closeTime,
    weeklySchedule,
  }
}

function getInitials(name) {
  const parts = String(name || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)

  if (!parts.length) {
    return 'R'
  }

  return parts.map((part) => part[0].toUpperCase()).join('')
}

function formatPhone(phone) {
  const digits = String(phone || '').replace(/\D/g, '')

  if (!digits) {
    return 'Not added'
  }

  if (digits.length === 10) {
    return `+91 ${digits.slice(0, 5)} ${digits.slice(5)}`
  }

  return phone
}

function getHoursSubtitle(hours) {
  if (hours.sameHoursDaily) {
    return `Mon – Sun, ${hours.openTime} – ${hours.closeTime}`
  }

  return 'Custom weekly schedule'
}

function getOpenCloseText(hours) {
  if (hours.sameHoursDaily) {
    return `${hours.openTime} — ${hours.closeTime}`
  }

  return 'Varies by day'
}

function snapshotRestaurant(data) {
  return JSON.stringify({
    name: data.name || '',
    cuisine: data.cuisine || '',
    phone: data.phone || '',
    address: data.address || '',
    mapsLink: data.mapsLink || '',
    logo_url: data.logo_url || '',
    hours: data.hours || DEFAULT_HOURS,
  })
}

function ChevronRightIcon() {
  return (
    <svg aria-hidden="true" className="h-5 w-5 text-[#bccac1]" fill="none" viewBox="0 0 24 24">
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

function VisibilityIcon() {
  return (
    <svg aria-hidden="true" className="h-5 w-5" fill="none" viewBox="0 0 24 24">
      <path
        d="M2.25 12s3.75-6 9.75-6 9.75 6 9.75 6-3.75 6-9.75 6-9.75-6-9.75-6Z"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.8"
      />
      <circle cx="12" cy="12" r="3.25" stroke="currentColor" strokeWidth="1.8" />
    </svg>
  )
}

function LogoutIcon() {
  return (
    <svg aria-hidden="true" className="h-5 w-5" fill="none" viewBox="0 0 24 24">
      <path
        d="M15 16.5 19.5 12 15 7.5M19.5 12H9M10 4.75H6.75A1.75 1.75 0 0 0 5 6.5v11a1.75 1.75 0 0 0 1.75 1.75H10"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.8"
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

function ModalShell({ title, children, onClose }) {
  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/45 px-4">
      <div className="w-full max-w-[360px] rounded-2xl bg-white p-5 shadow-[0_12px_32px_rgba(0,0,0,0.2)]">
        <div className="flex items-center justify-between">
          <h2 className="text-[18px] font-semibold text-[#1c1b1b]">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            className="text-[14px] font-medium text-[#6d7a73]"
          >
            Close
          </button>
        </div>
        {children}
      </div>
    </div>
  )
}

function Settings() {
  const navigate = useNavigate()
  const fileInputRef = useRef(null)
  const { currentUser, logout } = useAuth()
  const [restaurant, setRestaurant] = useState({
    name: '',
    cuisine: '',
    phone: '',
    address: '',
    mapsLink: '',
    logo_url: '',
    hours: DEFAULT_HOURS,
  })
  const [savedSnapshot, setSavedSnapshot] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [uploadingLogo, setUploadingLogo] = useState(false)
  const [showPasswordModal, setShowPasswordModal] = useState(false)
  const [showDeleteModal, setShowDeleteModal] = useState(false)
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  })
  const [changingPassword, setChangingPassword] = useState(false)
  const [deleteConfirmation, setDeleteConfirmation] = useState('')
  const [deletingAccount, setDeletingAccount] = useState(false)

  useEffect(() => {
    if (!currentUser?.uid) {
      return
    }

    let isMounted = true

    async function loadRestaurant() {
      try {
        setLoading(true)
        const restaurantSnapshot = await getDoc(doc(db, 'restaurants', currentUser.uid))
        const restaurantData = restaurantSnapshot.exists() ? restaurantSnapshot.data() : {}
        const normalized = {
          name: restaurantData.name || '',
          cuisine: restaurantData.cuisine || '',
          phone: restaurantData.phone || '',
          address: restaurantData.address || '',
          mapsLink: restaurantData.mapsLink || restaurantData.maps_link || '',
          logo_url: restaurantData.logo_url || '',
          hours: normalizeHours(restaurantData),
        }

        if (!isMounted) {
          return
        }

        setRestaurant(normalized)
        setSavedSnapshot(snapshotRestaurant(normalized))
      } catch {
        if (isMounted) {
          toast.error('Unable to load settings right now.')
        }
      } finally {
        if (isMounted) {
          setLoading(false)
        }
      }
    }

    loadRestaurant()

    return () => {
      isMounted = false
    }
  }, [currentUser?.uid])

  const isDirty = useMemo(() => snapshotRestaurant(restaurant) !== savedSnapshot, [restaurant, savedSnapshot])

  const persistRestaurant = async (nextRestaurant, successMessage) => {
    if (!currentUser?.uid) {
      return
    }

    try {
      setSaving(true)
      await updateDoc(doc(db, 'restaurants', currentUser.uid), {
        name: nextRestaurant.name,
        cuisine: nextRestaurant.cuisine,
        phone: nextRestaurant.phone,
        address: nextRestaurant.address,
        mapsLink: nextRestaurant.mapsLink,
        logo_url: nextRestaurant.logo_url,
        hours: nextRestaurant.hours,
        sameHoursDaily: nextRestaurant.hours.sameHoursDaily,
        openTime: nextRestaurant.hours.openTime,
        closeTime: nextRestaurant.hours.closeTime,
        weeklySchedule: nextRestaurant.hours.weeklySchedule,
        updatedAt: serverTimestamp(),
      })
      setSavedSnapshot(snapshotRestaurant(nextRestaurant))
      if (successMessage) {
        toast.success(successMessage)
      }
    } catch {
      toast.error('Unable to save settings right now.')
    } finally {
      setSaving(false)
    }
  }

  const handleLogout = async () => {
    try {
      await logout()
      toast.success('Logged out')
      navigate('/login', { replace: true })
    } catch {
      toast.error('Unable to log out right now.')
    }
  }

  const handleSave = async () => {
    if (!isDirty) {
      return
    }

    await persistRestaurant(restaurant, 'Settings saved')
  }

  const handleLogoPick = () => {
    fileInputRef.current?.click()
  }

  const handleLogoUpload = async (event) => {
    const file = event.target.files?.[0]

    if (!file) {
      return
    }

    try {
      setUploadingLogo(true)
      const logoUrl = await uploadPhoto(file)
      const nextRestaurant = {
        ...restaurant,
        logo_url: logoUrl,
      }
      setRestaurant(nextRestaurant)
      await persistRestaurant(nextRestaurant, 'Logo updated')
    } catch (error) {
      toast.error(error.message || 'Unable to update the logo right now.')
    } finally {
      setUploadingLogo(false)
      event.target.value = ''
    }
  }

  const handleSameHoursToggle = async () => {
    const nextRestaurant = {
      ...restaurant,
      hours: {
        ...restaurant.hours,
        sameHoursDaily: !restaurant.hours.sameHoursDaily,
      },
    }

    setRestaurant(nextRestaurant)
    await persistRestaurant(nextRestaurant, 'Hours updated')
  }

  const handlePreviewMenu = () => {
    if (!currentUser?.uid) {
      return
    }

    window.open(`/menu/${currentUser.uid}`, '_blank', 'noopener,noreferrer')
  }

  const handlePasswordChange = async () => {
    if (!currentUser?.email) {
      toast.error('Password change is not available for this account.')
      return
    }

    if (!passwordForm.currentPassword || !passwordForm.newPassword || !passwordForm.confirmPassword) {
      toast.error('Fill in all password fields')
      return
    }

    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      toast.error('New passwords do not match')
      return
    }

    try {
      setChangingPassword(true)
      const credential = EmailAuthProvider.credential(currentUser.email, passwordForm.currentPassword)
      await reauthenticateWithCredential(currentUser, credential)
      await updatePassword(currentUser, passwordForm.newPassword)
      toast.success('Password updated')
      setPasswordForm({
        currentPassword: '',
        newPassword: '',
        confirmPassword: '',
      })
      setShowPasswordModal(false)
    } catch (error) {
      toast.error(error?.message || 'Unable to change password right now.')
    } finally {
      setChangingPassword(false)
    }
  }

  const handleDeleteAccount = async () => {
    if (deleteConfirmation !== 'DELETE' || !currentUser?.uid) {
      return
    }

    try {
      setDeletingAccount(true)

      const dishesSnapshot = await getDocs(collection(db, 'restaurants', currentUser.uid, 'dishes'))
      await Promise.all(dishesSnapshot.docs.map((dishDoc) => deleteDoc(dishDoc.ref)))
      await deleteDoc(doc(db, 'restaurants', currentUser.uid))
      await deleteUser(currentUser)

      toast.success('Account deleted')
      navigate('/login', { replace: true })
    } catch (error) {
      toast.error(error?.message || 'Unable to delete the account right now.')
    } finally {
      setDeletingAccount(false)
    }
  }

  const renderValue = (value, fallback = 'Not added') => {
    return value ? value : fallback
  }

  if (loading) {
    return (
      <main className="min-h-screen bg-[#f8f9fa]">
        <div className="mx-auto max-w-[390px] px-4 pb-28 pt-20">
          <div className="h-10 animate-pulse rounded bg-[#e5e2e1]" />
          <div className="mt-6 h-64 animate-pulse rounded-xl bg-[#e5e2e1]" />
        </div>
        <BottomNav />
      </main>
    )
  }

  return (
    <main className="min-h-screen bg-[#f8f9fa] pb-24 text-[#1c1b1b]">
      <input ref={fileInputRef} type="file" accept="image/*" className="sr-only" onChange={handleLogoUpload} />

      <header className="fixed top-0 z-50 flex h-14 w-full items-center justify-between border-b border-[#bccac1] bg-white px-4">
        <div className="w-10" />
        <h1 className="text-[17px] font-semibold text-[#1c1b1b]">Settings</h1>
        <button
          type="button"
          onClick={handleSave}
          disabled={!isDirty || saving}
          className={`w-10 text-[15px] font-semibold transition-opacity ${
            isDirty ? 'text-[#00694c] opacity-100' : 'pointer-events-none text-[#9ca3a0] opacity-0'
          }`}
        >
          {saving ? '...' : 'Save'}
        </button>
      </header>

      <main className="pt-14">
        <div className="px-4 pt-8 pb-2 text-[12px] font-semibold uppercase tracking-wider text-[#3d4943]">
          Restaurant Profile
        </div>
        <div className="bg-white px-4">
          <button
            type="button"
            onClick={handleLogoPick}
            className="flex w-full items-center justify-between border-b border-[#F0F0F0] py-4 text-left transition-colors active:bg-[#e5e2e1]/20"
          >
            <div className="flex items-center gap-4">
              <div className="flex h-14 w-14 items-center justify-center overflow-hidden rounded-full bg-[#7bf8a1] text-xl font-bold text-[#007239]">
                {uploadingLogo ? (
                  <SpinnerIcon className="h-5 w-5 animate-spin text-[#00694c]" />
                ) : restaurant.logo_url ? (
                  <img src={restaurant.logo_url} alt="Restaurant logo" className="h-full w-full object-cover" />
                ) : (
                  <span>{getInitials(restaurant.name)}</span>
                )}
              </div>
              <div className="flex flex-col">
                <span className="text-[16px] text-[#1c1b1b]">Restaurant Logo</span>
                <span className="text-[12px] font-semibold text-[#3d4943]/70">Tap to change photo</span>
              </div>
            </div>
            <ChevronRightIcon />
          </button>

          {[
            ['Name', renderValue(restaurant.name), '/settings/edit/name'],
            ['Cuisine', renderValue(restaurant.cuisine), '/settings/edit/cuisine'],
            ['Phone', formatPhone(restaurant.phone), '/settings/edit/phone'],
            ['Address', renderValue(restaurant.address), '/settings/edit/address'],
          ].map(([label, value, path]) => (
            <button
              key={label}
              type="button"
              onClick={() => navigate(path)}
              className="flex w-full items-center justify-between border-b border-[#F0F0F0] py-4 text-left transition-colors active:bg-[#e5e2e1]/20"
            >
              <span className="text-[14px] text-[#1c1b1b]">{label}</span>
              <div className="flex max-w-[60%] items-center gap-2 text-right">
                <span className="truncate text-[14px] text-[#3d4943]">{value}</span>
                <ChevronRightIcon />
              </div>
            </button>
          ))}

          <button
            type="button"
            onClick={() => navigate('/settings/edit/maps')}
            className="flex w-full items-center justify-between py-4 text-left transition-colors active:bg-[#e5e2e1]/20"
          >
            <span className="text-[14px] text-[#1c1b1b]">Maps Link</span>
            <div className="flex items-center gap-2">
              <span className={`text-[12px] font-semibold ${restaurant.mapsLink ? 'text-[#00694c]' : 'text-[#6d7a73]'}`}>
                {restaurant.mapsLink ? 'Added ✓' : 'Not added'}
              </span>
              <ChevronRightIcon />
            </div>
          </button>
        </div>

        <div className="px-4 pt-8 pb-2 text-[12px] font-semibold uppercase tracking-wider text-[#3d4943]">
          Opening Hours
        </div>
        <div className="bg-white px-4">
          <div className="flex items-center justify-between border-b border-[#F0F0F0] py-4">
            <div className="flex flex-col">
              <span className="text-[14px] text-[#1c1b1b]">Same hours daily</span>
              <span className="text-[12px] font-semibold text-[#3d4943]/70">{getHoursSubtitle(restaurant.hours)}</span>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={restaurant.hours.sameHoursDaily}
              onClick={handleSameHoursToggle}
              className={`relative h-[31px] w-[51px] rounded-full transition-colors ${
                restaurant.hours.sameHoursDaily ? 'bg-[#00694c]' : 'bg-[#e9e9ea]'
              }`}
            >
              <span
                className={`absolute top-[2px] h-[27px] w-[27px] rounded-full bg-white shadow-[0_3px_8px_rgba(0,0,0,0.15)] transition-transform ${
                  restaurant.hours.sameHoursDaily ? 'translate-x-[22px]' : 'translate-x-[2px]'
                }`}
              />
            </button>
          </div>

          <div className="flex items-center justify-between border-b border-[#F0F0F0] py-4">
            <span className="text-[14px] text-[#1c1b1b]">Open / Close</span>
            <span className="text-[14px] text-[#3d4943]">{getOpenCloseText(restaurant.hours)}</span>
          </div>

          <div className="flex justify-center py-4">
            <button
              type="button"
              onClick={() => navigate('/settings/schedule')}
              className="text-[12px] font-semibold text-[#00694c] hover:underline"
            >
              Edit full weekly schedule →
            </button>
          </div>
        </div>

        <div className="px-4 pt-8 pb-2 text-[12px] font-semibold uppercase tracking-wider text-[#3d4943]">
          Account
        </div>
        <div className="bg-white px-4">
          <div className="flex items-center justify-between border-b border-[#F0F0F0] py-4">
            <span className="text-[14px] text-[#1c1b1b]">Email</span>
            <span className="text-[14px] text-[#3d4943]">{currentUser?.email || 'No email'}</span>
          </div>

          <button
            type="button"
            onClick={() => setShowPasswordModal(true)}
            className="flex w-full items-center justify-between border-b border-[#F0F0F0] py-4 text-left transition-colors active:bg-[#e5e2e1]/20"
          >
            <span className="text-[14px] text-[#1c1b1b]">Change Password</span>
            <ChevronRightIcon />
          </button>

          <button
            type="button"
            onClick={handlePreviewMenu}
            className="flex w-full items-center justify-between border-b border-[#F0F0F0] py-4 text-left transition-colors active:bg-[#e5e2e1]/20"
          >
            <div className="flex items-center gap-3">
              <span className="text-[#00694c]">
                <VisibilityIcon />
              </span>
              <span className="text-[14px] text-[#1c1b1b]">Preview My Menu</span>
            </div>
            <span className="text-[18px] text-[#00694c]">↗</span>
          </button>

          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center gap-3 py-4 text-left transition-colors active:bg-[#e5e2e1]/20"
          >
            <span className="text-[#E24B4A]">
              <LogoutIcon />
            </span>
            <span className="text-[14px] text-[#E24B4A]">Log Out</span>
          </button>
        </div>

        <div className="px-4 pt-8 pb-2 text-[12px] font-semibold uppercase tracking-wider text-[#3d4943]">
          Danger Zone
        </div>
        <div className="px-4 pb-8">
          <button
            type="button"
            onClick={() => setShowDeleteModal(true)}
            className="w-full rounded-xl border border-[#ffcfcf] bg-[#fff1f1] p-5 text-left shadow-[0px_2px_12px_rgba(0,0,0,0.04)] transition-opacity active:opacity-90"
          >
            <span className="mb-1 block text-[18px] font-semibold text-[#E24B4A]">Delete Account</span>
            <span className="text-[14px] leading-5 text-[#b26a6a]">
              Permanently deletes your menu and all data. This action cannot be undone.
            </span>
          </button>
        </div>

        <footer className="py-6 text-center">
          <p className="text-[11px] text-[#6d7a73]">v2.4.0 (Build 882)</p>
          <p className="mt-1 text-[11px] text-[#6d7a73]">Technorphic Admin © 2024</p>
        </footer>
      </main>

      <BottomNav />

      {showPasswordModal ? (
        <ModalShell title="Change Password" onClose={() => setShowPasswordModal(false)}>
          <div className="mt-4 space-y-3">
            <input
              type="password"
              placeholder="Current password"
              value={passwordForm.currentPassword}
              onChange={(event) =>
                setPasswordForm((current) => ({ ...current, currentPassword: event.target.value }))
              }
              className="h-12 w-full rounded-xl border border-[#bccac1] px-4 text-[14px] focus:border-[#00694c] focus:outline-none"
            />
            <input
              type="password"
              placeholder="New password"
              value={passwordForm.newPassword}
              onChange={(event) =>
                setPasswordForm((current) => ({ ...current, newPassword: event.target.value }))
              }
              className="h-12 w-full rounded-xl border border-[#bccac1] px-4 text-[14px] focus:border-[#00694c] focus:outline-none"
            />
            <input
              type="password"
              placeholder="Confirm new password"
              value={passwordForm.confirmPassword}
              onChange={(event) =>
                setPasswordForm((current) => ({ ...current, confirmPassword: event.target.value }))
              }
              className="h-12 w-full rounded-xl border border-[#bccac1] px-4 text-[14px] focus:border-[#00694c] focus:outline-none"
            />
          </div>
          <button
            type="button"
            onClick={handlePasswordChange}
            disabled={changingPassword}
            className="mt-5 flex h-11 w-full items-center justify-center rounded-[12px] bg-[#00694c] text-[14px] font-semibold text-white disabled:opacity-70"
          >
            {changingPassword ? <SpinnerIcon className="h-5 w-5 animate-spin text-white" /> : 'Update Password'}
          </button>
        </ModalShell>
      ) : null}

      {showDeleteModal ? (
        <ModalShell title="Delete Account" onClose={() => setShowDeleteModal(false)}>
          <p className="mt-3 text-[14px] leading-5 text-[#6d7a73]">Type DELETE to confirm.</p>
          <input
            type="text"
            value={deleteConfirmation}
            onChange={(event) => setDeleteConfirmation(event.target.value)}
            className="mt-4 h-12 w-full rounded-xl border border-[#ffcfcf] px-4 text-[14px] focus:border-[#BA1A1A] focus:outline-none"
            placeholder="DELETE"
          />
          <button
            type="button"
            onClick={handleDeleteAccount}
            disabled={deleteConfirmation !== 'DELETE' || deletingAccount}
            className="mt-5 flex h-11 w-full items-center justify-center rounded-[12px] bg-[#BA1A1A] text-[14px] font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50"
          >
            {deletingAccount ? <SpinnerIcon className="h-5 w-5 animate-spin text-white" /> : 'Delete Account'}
          </button>
        </ModalShell>
      ) : null}
    </main>
  )
}

export default Settings
