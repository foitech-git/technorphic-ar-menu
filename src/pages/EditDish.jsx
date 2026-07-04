import { useEffect, useMemo, useState } from 'react'
import { doc, getDoc } from 'firebase/firestore'
import { useNavigate, useParams } from 'react-router-dom'
import toast from 'react-hot-toast'
import { updateDish, deleteDish } from '../lib/dishes.js'
import { uploadPhoto } from '../lib/uploadService.js'
import { generateDishModel } from '../lib/generate3D.js'
import { useAuth } from '../context/AuthContext.jsx'
import { db } from '../lib/firebase.js'

const CATEGORY_OPTIONS = ['Starters', 'Mains', 'Breads', 'Desserts', 'Drinks']
const SPICE_OPTIONS = ['Mild', 'Medium', 'Hot']
const DIET_OPTIONS = ['Veg', 'Non-veg', 'Vegan']

const initialFormData = {
  name: '',
  description: '',
  price: '',
  category: 'Mains',
  spice: '',
  diet: '',
  allergens: '',
  photo_url: '',
  glb_url: '',
}

function CloseIcon() {
  return (
    <svg aria-hidden="true" className="h-6 w-6" fill="none" viewBox="0 0 24 24">
      <path
        d="m6 6 12 12M18 6 6 18"
        stroke="currentColor"
        strokeLinecap="round"
        strokeWidth="2.2"
      />
    </svg>
  )
}

function CameraIcon() {
  return (
    <svg aria-hidden="true" className="h-[18px] w-[18px]" fill="none" viewBox="0 0 24 24">
      <path
        d="M4.75 7.75h4l1.3-2h3.9l1.3 2h4a1.75 1.75 0 0 1 1.75 1.75v7.75A1.75 1.75 0 0 1 19.25 19H4.75A1.75 1.75 0 0 1 3 17.25V9.5a1.75 1.75 0 0 1 1.75-1.75Z"
        stroke="currentColor"
        strokeLinejoin="round"
        strokeWidth="1.8"
      />
      <circle cx="12" cy="13" r="3" stroke="currentColor" strokeWidth="1.8" />
    </svg>
  )
}

function CheckIcon() {
  return (
    <svg aria-hidden="true" className="h-5 w-5" fill="none" viewBox="0 0 24 24">
      <path
        d="m5 12 4.2 4.2L19 6.5"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="2.1"
      />
    </svg>
  )
}

function DeleteIcon() {
  return (
    <svg aria-hidden="true" className="h-5 w-5" fill="none" viewBox="0 0 24 24">
      <path
        d="M5 7h14M9 7V5.75A1.75 1.75 0 0 1 10.75 4h2.5A1.75 1.75 0 0 1 15 5.75V7m-7.5 0 1 11.25A1.75 1.75 0 0 0 10.25 20h3.5a1.75 1.75 0 0 0 1.75-1.75L16.5 7M10 10.5v5M14 10.5v5"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.8"
      />
    </svg>
  )
}

function CubeIcon() {
  return (
    <svg aria-hidden="true" className="h-5 w-5" fill="none" viewBox="0 0 24 24">
      <path
        d="m12 3.75 7 4v8.5l-7 4-7-4v-8.5l7-4Z"
        stroke="currentColor"
        strokeLinejoin="round"
        strokeWidth="1.8"
      />
      <path d="M12 8.25v12M5.25 7.75 12 12l6.75-4.25" stroke="currentColor" strokeWidth="1.8" />
    </svg>
  )
}

function FireIcon() {
  return (
    <svg aria-hidden="true" className="h-[14px] w-[14px]" fill="none" viewBox="0 0 24 24">
      <path
        d="M12.5 3.5c1 2.7-.8 4.2-.8 4.2s-.7-1-1.8-1.7c-.4 1.9-3.6 4.5-3.6 8 0 3.6 2.6 6 6.1 6 3.8 0 6.6-2.7 6.6-6.6 0-4.5-3.8-6.8-6.5-9.9Z"
        fill="#00694C"
      />
    </svg>
  )
}

function LeafIcon() {
  return (
    <svg aria-hidden="true" className="h-[14px] w-[14px]" fill="none" viewBox="0 0 24 24">
      <path
        d="M18.5 5.5c-4.8.1-8.7 1.7-10.8 4.3-1.6 2-2 4.1-1.2 6 .4 1 1.2 1.7 2.2 2.2 1.9.8 4 .4 6-1.2 2.6-2.1 4.2-6 4.3-10.8 0-.3-.2-.5-.5-.5Z"
        stroke="#27AE60"
        strokeLinejoin="round"
        strokeWidth="2"
      />
    </svg>
  )
}

function NonVegIcon() {
  return (
    <svg aria-hidden="true" className="h-[14px] w-[14px]" fill="none" viewBox="0 0 24 24">
      <circle cx="12" cy="12" r="7" stroke="#BA1A1A" strokeWidth="2" />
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

function LoadingSkeleton() {
  return (
    <main className="mx-auto min-h-[max(884px,100dvh)] w-full max-w-[390px] bg-[#F8F9FA] pb-24">
      <header className="sticky top-0 z-50 flex h-14 items-center justify-between border-b border-[#bccac1] bg-white px-4">
        <div className="h-9 w-9 animate-pulse rounded-full bg-[#e5e2e1]" />
        <div className="h-5 w-24 animate-pulse rounded bg-[#e5e2e1]" />
        <div className="h-5 w-10 animate-pulse rounded bg-[#e5e2e1]" />
      </header>
      <div className="px-4 pt-4">
        <div className="h-[200px] animate-pulse rounded-xl bg-[#e5e2e1]" />
        <div className="mt-4 rounded-xl bg-white p-5 shadow-[0px_2px_12px_rgba(0,0,0,0.08)]">
          <div className="space-y-5">
            <div className="h-16 animate-pulse rounded-xl bg-[#f5f5f5]" />
            <div className="h-28 animate-pulse rounded-xl bg-[#f5f5f5]" />
            <div className="grid grid-cols-2 gap-3">
              <div className="h-16 animate-pulse rounded-xl bg-[#f5f5f5]" />
              <div className="h-16 animate-pulse rounded-xl bg-[#f5f5f5]" />
            </div>
            <div className="h-20 animate-pulse rounded-xl bg-[#f5f5f5]" />
            <div className="h-20 animate-pulse rounded-xl bg-[#f5f5f5]" />
          </div>
        </div>
      </div>
    </main>
  )
}

function ConfirmDeleteDialog({ dishName, deleting, onCancel, onConfirm }) {
  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/45 px-4">
      <div className="w-full max-w-[340px] rounded-2xl bg-white p-5 shadow-[0_12px_32px_rgba(0,0,0,0.2)]">
        <h2 className="text-[18px] font-semibold text-[#1C1B1B]">Delete {dishName || 'this dish'}?</h2>
        <p className="mt-2 text-[14px] leading-5 text-[#6d7a73]">
          This cannot be undone.
        </p>
        <div className="mt-5 flex gap-3">
          <button
            type="button"
            onClick={onCancel}
            disabled={deleting}
            className="flex h-11 flex-1 items-center justify-center rounded-[12px] border border-[#bccac1] bg-white text-[14px] font-semibold text-[#1C1B1B] disabled:opacity-70"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={deleting}
            className="flex h-11 flex-1 items-center justify-center rounded-[12px] bg-[#BA1A1A] text-[14px] font-semibold text-white disabled:opacity-70"
          >
            {deleting ? <SpinnerIcon className="h-5 w-5 animate-spin text-white" /> : 'Delete'}
          </button>
        </div>
      </div>
    </div>
  )
}

function EditDish() {
  const { currentUser } = useAuth()
  const { dishId, restaurantId: routeRestaurantId } = useParams()
  const navigate = useNavigate()
  const restaurantId = routeRestaurantId || currentUser?.uid || ''

  const [formData, setFormData] = useState(initialFormData)
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false)
  const [isGeneratingModel, setIsGeneratingModel] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)
  const [showDeleteDialog, setShowDeleteDialog] = useState(false)
  const [validationErrors, setValidationErrors] = useState({})

  useEffect(() => {
    if (!restaurantId || !dishId) {
      setIsLoading(false)
      return
    }

    let isMounted = true

    async function loadDish() {
      try {
        setIsLoading(true)
        const dishSnapshot = await getDoc(doc(db, 'restaurants', restaurantId, 'dishes', dishId))

        if (!isMounted) {
          return
        }

        if (!dishSnapshot.exists()) {
          toast.error('Dish not found')
          navigate('/dashboard', { replace: true })
          return
        }

        const dish = dishSnapshot.data()
        setFormData({
          name: dish.name || '',
          description: dish.description || '',
          price: String(dish.price || '').replace(/^₹\s*/, ''),
          category: CATEGORY_OPTIONS.includes(dish.category) ? dish.category : 'Mains',
          spice: SPICE_OPTIONS.includes(dish.spice || dish.spiceLevel) ? dish.spice || dish.spiceLevel : '',
          diet: DIET_OPTIONS.includes(dish.diet) ? dish.diet : '',
          allergens: dish.allergens || '',
          photo_url: dish.photo_url || dish.photoUrl || dish.imageUrl || '',
          glb_url: dish.glb_url || '',
        })
      } catch {
        toast.error('Unable to load dish details right now.')
        navigate('/dashboard', { replace: true })
      } finally {
        if (isMounted) {
          setIsLoading(false)
        }
      }
    }

    loadDish()

    return () => {
      isMounted = false
    }
  }, [dishId, navigate, restaurantId])

  const descriptionCount = useMemo(() => formData.description.length, [formData.description])

  const setFieldValue = (field, value) => {
    setFormData((current) => ({
      ...current,
      [field]: value,
    }))
    setValidationErrors((current) => ({
      ...current,
      [field]: '',
    }))
  }

  const validateForm = () => {
    const nextErrors = {
      name: formData.name.trim() ? '' : 'Dish name is required.',
      price: formData.price.trim() ? '' : 'Price is required.',
    }

    setValidationErrors(nextErrors)
    return !nextErrors.name && !nextErrors.price
  }

  const handleChangePhoto = async (event) => {
    const file = event.target.files?.[0]

    if (!file) {
      return
    }

    try {
      setIsUploadingPhoto(true)
      const nextPhotoUrl = await uploadPhoto(file)
      setFormData((current) => ({
        ...current,
        photo_url: nextPhotoUrl,
      }))
      toast.success('Dish photo updated')
    } catch (error) {
      toast.error(error.message || 'Unable to update the dish photo right now.')
    } finally {
      setIsUploadingPhoto(false)
      event.target.value = ''
    }
  }

  const handleSave = async () => {
    if (!validateForm()) {
      toast.error('Dish name and price are required')
      return
    }

    try {
      setIsSaving(true)
      await updateDish(restaurantId, dishId, {
        name: formData.name.trim(),
        description: formData.description.trim(),
        price: formData.price.trim(),
        category: formData.category,
        spice: formData.spice,
        spiceLevel: formData.spice,
        diet: formData.diet,
        allergens: formData.allergens.trim(),
        photo_url: formData.photo_url,
        glb_url: formData.glb_url || '',
      })
      toast.success('Dish updated!')
      navigate('/dashboard')
    } catch {
      toast.error('Unable to update this dish right now.')
    } finally {
      setIsSaving(false)
    }
  }

  const handleDelete = async () => {
    try {
      setIsDeleting(true)
      await deleteDish(restaurantId, dishId)
      toast.success('Dish deleted')
      navigate('/dashboard')
    } catch {
      toast.error('Unable to delete this dish right now.')
    } finally {
      setIsDeleting(false)
      setShowDeleteDialog(false)
    }
  }

  const handleRegenerateModel = async () => {
    if (!formData.photo_url) {
      toast.error('Please add a dish photo first.')
      return
    }

    try {
      setIsGeneratingModel(true)
      const status = await generateDishModel(formData.photo_url, dishId, restaurantId)

      if (status !== 'pending') {
        toast.error('Unable to generate the 3D model right now.')
        return
      }

      toast('3D model generating... AR view activates in ~2 mins ⏳', {
        duration: 6000,
        icon: '🎲',
      })
    } catch (error) {
      toast.error(error.message || 'Unable to regenerate the 3D model right now.')
    } finally {
      setIsGeneratingModel(false)
    }
  }

  if (isLoading) {
    return <LoadingSkeleton />
  }

  return (
    <>
      <main className="mx-auto min-h-[max(884px,100dvh)] w-full max-w-[390px] bg-[#F8F9FA] pb-32 text-[#1C1B1B]">
        <header className="sticky top-0 z-50 flex h-14 w-full items-center justify-between border-b border-[#bccac1] bg-white px-4">
          <button
            type="button"
            onClick={() => navigate('/dashboard')}
            className="flex items-center justify-center rounded-full p-2 text-[#1C1B1B] transition-colors active:scale-95"
          >
            <CloseIcon />
          </button>
          <h1 className="text-[18px] font-semibold leading-6 text-[#1C1B1B]">Edit Dish</h1>
          <button
            type="button"
            onClick={handleSave}
            disabled={isSaving}
            className="px-2 py-1 text-[12px] font-bold tracking-[0.01em] text-[#00694C] disabled:opacity-70"
          >
            {isSaving ? 'Saving...' : 'Save'}
          </button>
        </header>

        <main className="pb-32">
          <section className="relative mx-4 mt-4">
            <div className="relative h-[200px] w-full overflow-hidden rounded-xl shadow-[0px_2px_12px_rgba(0,0,0,0.08)]">
              {formData.photo_url ? (
                <img
                  src={formData.photo_url}
                  alt={formData.name || 'Dish'}
                  className={`h-full w-full object-cover ${isUploadingPhoto ? 'opacity-50' : ''}`}
                />
              ) : (
                <div className="flex h-full items-center justify-center bg-[#e5e2e1] text-[#6d7a73]">
                  No photo uploaded
                </div>
              )}

              <label className="absolute bottom-3 right-3 cursor-pointer">
                <input type="file" accept="image/*" className="sr-only" onChange={handleChangePhoto} />
                <span className="flex items-center gap-2 rounded-full bg-black/55 px-3 py-1.5 text-white backdrop-blur-sm">
                  {isUploadingPhoto ? <SpinnerIcon className="h-[18px] w-[18px] animate-spin text-white" /> : <CameraIcon />}
                  <span className="text-[12px] font-medium">{isUploadingPhoto ? 'Uploading...' : 'Change Photo'}</span>
                </span>
              </label>
            </div>
          </section>

          <section className="mx-4 mt-4 rounded-xl border border-[#e5e2e1] bg-white p-5 shadow-[0px_2px_12px_rgba(0,0,0,0.08)]">
            <div className="flex flex-col gap-5">
              <div className="space-y-1">
                <label className="text-[12px] font-semibold tracking-[0.01em] text-[#3D4943]">Dish Name</label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(event) => setFieldValue('name', event.target.value)}
                  className="h-12 w-full rounded-xl border border-[#bccac1] bg-[#F8F9FA] px-4 text-[14px] text-[#1C1B1B] focus:border-[#00694C] focus:outline-none focus:ring-1 focus:ring-[#00694C]"
                />
                {validationErrors.name ? (
                  <p className="text-[11px] font-medium text-[#BA1A1A]">{validationErrors.name}</p>
                ) : null}
              </div>

              <div className="space-y-1">
                <div className="flex justify-between">
                  <label className="text-[12px] font-semibold tracking-[0.01em] text-[#3D4943]">Description</label>
                  <span className="text-[11px] text-[#6d7a73]">{descriptionCount}/200</span>
                </div>
                <textarea
                  rows="3"
                  maxLength={200}
                  value={formData.description}
                  onChange={(event) => setFieldValue('description', event.target.value)}
                  className="w-full resize-none rounded-xl border border-[#bccac1] bg-[#F8F9FA] px-4 py-3 text-[14px] text-[#1C1B1B] focus:border-[#00694C] focus:outline-none focus:ring-1 focus:ring-[#00694C]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[12px] font-semibold tracking-[0.01em] text-[#3D4943]">Price</label>
                  <div className="relative">
                    <span className="absolute left-4 top-1/2 -translate-y-1/2 text-[14px] text-[#3D4943]">₹</span>
                    <input
                      type="number"
                      value={formData.price}
                      onChange={(event) => setFieldValue('price', event.target.value)}
                      className="h-12 w-full rounded-xl border border-[#bccac1] bg-[#F8F9FA] py-3 pl-8 pr-4 text-[14px] text-[#1C1B1B] focus:border-[#00694C] focus:outline-none focus:ring-1 focus:ring-[#00694C]"
                    />
                  </div>
                  {validationErrors.price ? (
                    <p className="text-[11px] font-medium text-[#BA1A1A]">{validationErrors.price}</p>
                  ) : null}
                </div>
                <div className="space-y-1">
                  <label className="text-[12px] font-semibold tracking-[0.01em] text-[#3D4943]">Category</label>
                  <select
                    value={formData.category}
                    onChange={(event) => setFieldValue('category', event.target.value)}
                    className="h-12 w-full appearance-none rounded-xl border border-[#bccac1] bg-[#F8F9FA] px-4 text-[14px] text-[#1C1B1B] focus:border-[#00694C] focus:outline-none focus:ring-1 focus:ring-[#00694C]"
                  >
                    {CATEGORY_OPTIONS.map((option) => (
                      <option key={option} value={option}>
                        {option}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-[12px] font-semibold tracking-[0.01em] text-[#3D4943]">Spice Level</label>
                <div className="flex gap-2">
                  {SPICE_OPTIONS.map((option) => {
                    const isSelected = formData.spice === option
                    return (
                      <button
                        key={option}
                        type="button"
                        onClick={() => setFieldValue('spice', option)}
                        className={
                          isSelected
                            ? 'flex flex-1 items-center justify-center gap-1 rounded-full border border-[#00694C] bg-[#00694C] px-3 py-2 text-[12px] font-semibold text-white'
                            : 'flex-1 rounded-full border border-[#bccac1] px-3 py-2 text-[12px] font-semibold text-[#3D4943]'
                        }
                      >
                        {option}
                        {isSelected && option === 'Medium' ? <FireIcon /> : null}
                      </button>
                    )
                  })}
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-[12px] font-semibold tracking-[0.01em] text-[#3D4943]">Diet Type</label>
                <div className="flex gap-2">
                  {DIET_OPTIONS.map((option) => {
                    const isSelected = formData.diet === option
                    const isVeg = option !== 'Non-veg'

                    return (
                      <button
                        key={option}
                        type="button"
                        onClick={() => setFieldValue('diet', option)}
                        className={
                          isSelected
                            ? `flex flex-1 items-center justify-center gap-1 rounded-full border px-3 py-2 text-[12px] font-semibold ${
                                isVeg
                                  ? 'border-[#00694C] bg-[#00694C] text-white'
                                  : 'border-[#00694C] bg-[#00694C] text-white'
                              }`
                            : 'flex flex-1 items-center justify-center gap-1 rounded-full border border-[#bccac1] px-3 py-2 text-[12px] font-semibold text-[#3D4943]'
                        }
                      >
                        {option === 'Non-veg' ? <NonVegIcon /> : <LeafIcon />}
                        {option}
                      </button>
                    )
                  })}
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[12px] font-semibold tracking-[0.01em] text-[#3D4943]">Allergens</label>
                <input
                  type="text"
                  value={formData.allergens}
                  onChange={(event) => setFieldValue('allergens', event.target.value)}
                  placeholder="e.g. dairy, nuts"
                  className="h-12 w-full rounded-xl border border-[#bccac1] bg-[#F8F9FA] px-4 text-[14px] text-[#1C1B1B] focus:border-[#00694C] focus:outline-none focus:ring-1 focus:ring-[#00694C]"
                />
              </div>

              <div className="flex items-center justify-between rounded-xl border border-[#d6ede3] bg-[#f1fcf8] px-4 py-3">
                <div className="flex items-center gap-3 text-[#085041]">
                  {isGeneratingModel ? <SpinnerIcon className="h-5 w-5 animate-spin text-[#085041]" /> : <CubeIcon />}
                  <span className="text-[12px] font-semibold tracking-[0.01em]">
                    {formData.glb_url ? '3D model ready ✓' : '⏳ 3D model generating...'}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleRegenerateModel}
                  disabled={isGeneratingModel}
                  className="text-[12px] font-semibold text-[#00694C] underline underline-offset-2 disabled:opacity-60"
                >
                  {isGeneratingModel ? 'Generating...' : 'Re-generate'}
                </button>
              </div>
            </div>
          </section>

          <section className="mx-4 mt-6 flex flex-col gap-3">
            <button
              type="button"
              onClick={handleSave}
              disabled={isSaving}
              className="flex h-14 w-full items-center justify-center gap-2 rounded-xl bg-[#00694C] text-[18px] font-semibold text-white shadow-lg shadow-[#00694C]/20 transition-transform active:scale-95 disabled:opacity-70"
            >
              {isSaving ? <SpinnerIcon className="h-5 w-5 animate-spin text-white" /> : <CheckIcon />}
              {isSaving ? 'Saving Changes...' : 'Save Changes'}
            </button>
            <button
              type="button"
              onClick={() => setShowDeleteDialog(true)}
              className="flex h-[52px] w-full items-center justify-center gap-2 rounded-[14px] border-[1.5px] border-[#f7c1c1] bg-white text-[18px] font-semibold text-[#E24B4A] transition-transform active:scale-95"
            >
              <DeleteIcon />
              Delete Dish
            </button>
          </section>
        </main>
      </main>

      {showDeleteDialog ? (
        <ConfirmDeleteDialog
          dishName={formData.name || 'this dish'}
          deleting={isDeleting}
          onCancel={() => setShowDeleteDialog(false)}
          onConfirm={handleDelete}
        />
      ) : null}
    </>
  )
}

export default EditDish
