import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import { analyzeFoodPhoto } from '../lib/aiService.js'
import { addDish } from '../lib/dishes.js'
import { generateDishModel } from '../lib/generate3D.js'
import { uploadPhoto } from '../lib/uploadService.js'
import { useAuth } from '../context/AuthContext.jsx'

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
}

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

function CameraPlusIcon() {
  return (
    <svg aria-hidden="true" className="h-12 w-12" fill="none" viewBox="0 0 48 48">
      <path
        d="M16 17.5 18.8 13h10.4l2.8 4.5H36a4 4 0 0 1 4 4V31a4 4 0 0 1-4 4H12a4 4 0 0 1-4-4v-9.5a4 4 0 0 1 4-4h4Z"
        stroke="#00694C"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="2.2"
      />
      <circle cx="24" cy="26" r="6" stroke="#00694C" strokeWidth="2.2" />
      <path
        d="M36.5 10v7M33 13.5h7"
        stroke="#00694C"
        strokeLinecap="round"
        strokeWidth="2.2"
      />
    </svg>
  )
}

function SparkleIcon() {
  return <span className="text-[20px] leading-none text-[#E2B600]">✨</span>
}

function AiChipIcon() {
  return (
    <svg aria-hidden="true" className="h-4 w-4" fill="none" viewBox="0 0 24 24">
      <path
        d="m12 3 1.4 4.1L17.5 8.5l-4.1 1.4L12 14l-1.4-4.1L6.5 8.5l4.1-1.4L12 3ZM18.5 14l.9 2.6 2.6.9-2.6.9-.9 2.6-.9-2.6-2.6-.9 2.6-.9.9-2.6ZM6.5 14l.9 2.6 2.6.9-2.6.9-.9 2.6-.9-2.6-2.6-.9 2.6-.9.9-2.6Z"
        fill="#00694C"
      />
    </svg>
  )
}

function CheckCircleIcon() {
  return (
    <svg aria-hidden="true" className="h-5 w-5" fill="none" viewBox="0 0 24 24">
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

function LeafIcon({ color = '#27AE60' }) {
  return (
    <svg aria-hidden="true" className="h-[14px] w-[14px]" fill="none" viewBox="0 0 24 24">
      <path
        d="M18.5 5.5c-4.8.1-8.7 1.7-10.8 4.3-1.6 2-2 4.1-1.2 6 .4 1 1.2 1.7 2.2 2.2 1.9.8 4 .4 6-1.2 2.6-2.1 4.2-6 4.3-10.8 0-.3-.2-.5-.5-.5Z"
        stroke={color}
        strokeWidth="2"
        strokeLinejoin="round"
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

function SpinnerIcon() {
  return (
    <svg aria-hidden="true" className="h-5 w-5 animate-spin" fill="none" viewBox="0 0 24 24">
      <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" className="opacity-25" />
      <path
        d="M22 12a10 10 0 0 0-10-10"
        stroke="currentColor"
        strokeLinecap="round"
        strokeWidth="3"
        className="opacity-90"
      />
    </svg>
  )
}

function AddDish() {
  const { currentUser } = useAuth()
  const navigate = useNavigate()
  const [formData, setFormData] = useState(initialFormData)
  const [selectedFile, setSelectedFile] = useState(null)
  const [previewUrl, setPreviewUrl] = useState('')
  const [isAnalyzing, setIsAnalyzing] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [autoFilledFields, setAutoFilledFields] = useState({})
  const [validationErrors, setValidationErrors] = useState({})

  useEffect(() => {
    if (!selectedFile) {
      return undefined
    }

    const nextPreviewUrl = URL.createObjectURL(selectedFile)
    setPreviewUrl(nextPreviewUrl)

    return () => URL.revokeObjectURL(nextPreviewUrl)
  }, [selectedFile])

  const descriptionCount = useMemo(() => formData.description.length, [formData.description])

  const setManualField = (field, value) => {
    setFormData((current) => ({
      ...current,
      [field]: value,
    }))
    setAutoFilledFields((current) => ({
      ...current,
      [field]: false,
    }))
    setValidationErrors((current) => ({
      ...current,
      [field]: '',
    }))
  }

  const applyAiAnalysis = (result) => {
    setFormData((current) => ({
      ...current,
      name: result.name || '',
      description: result.description || '',
      category: CATEGORY_OPTIONS.includes(result.category) ? result.category : current.category,
      spice: SPICE_OPTIONS.includes(result.spice) ? result.spice : '',
      diet: DIET_OPTIONS.includes(result.diet) ? result.diet : '',
    }))

    setAutoFilledFields((current) => ({
      ...current,
      name: Boolean(result.name),
      description: Boolean(result.description),
      category: CATEGORY_OPTIONS.includes(result.category),
      spice: SPICE_OPTIONS.includes(result.spice),
      diet: DIET_OPTIONS.includes(result.diet),
    }))
  }

  const handleFileChange = async (event) => {
    const file = event.target.files?.[0]

    if (!file) {
      return
    }

    setSelectedFile(file)
    setValidationErrors((current) => ({
      ...current,
      photo: '',
    }))

    try {
      setIsAnalyzing(true)
      const result = await analyzeFoodPhoto(file)
      applyAiAnalysis(result)
      toast.success('AI suggestions added')
    } catch (error) {
      toast.error(error.message || 'Unable to analyze the selected image')
    } finally {
      setIsAnalyzing(false)
    }
  }

  const handleSaveDish = async () => {
    const nextErrors = {
      name: formData.name.trim() ? '' : 'Dish name is required.',
      price: formData.price.trim() ? '' : 'Price is required.',
    }

    setValidationErrors(nextErrors)

    if (nextErrors.name || nextErrors.price) {
      toast.error('Dish name and price are required')
      return
    }

    if (!currentUser?.uid) {
      toast.error('You must be logged in to save a dish')
      return
    }

    if (!selectedFile) {
      toast.error('Please upload a dish photo')
      return
    }

    try {
      setIsSaving(true)

      const restaurantId = currentUser.uid
      const photoUrl = await uploadPhoto(selectedFile)
      const dishData = {
        name: formData.name.trim(),
        description: formData.description.trim(),
        price: formData.price.trim(),
        category: formData.category,
        spice: formData.spice,
        spiceLevel: formData.spice,
        diet: formData.diet,
        photo_url: photoUrl,
        available: true,
        ownerId: restaurantId,
      }

      const dishRef = await addDish(restaurantId, dishData)
      const dishId = dishRef.id

      generateDishModel(photoUrl, dishId, restaurantId)
        .then((status) => {
          if (status === 'pending') {
            toast('3D model generating... AR view activates in ~2 mins ⏳', {
              duration: 6000,
              icon: '🎲',
            })
          }
        })
        .catch(() => {})

      toast.success('Dish saved successfully')
      navigate('/dashboard')
    } catch (error) {
      toast.error('Unable to save dish right now. Please try again.')
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <main className="mx-auto min-h-[max(884px,100dvh)] w-full max-w-[390px] overflow-x-hidden bg-[#F8F9FA] pb-24 text-[#1C1B1B]">
      <header className="sticky top-0 z-50 flex h-14 items-center justify-between bg-[#FCF9F8] px-4 shadow-[0px_2px_12px_rgba(0,0,0,0.08)]">
        <button
          type="button"
          onClick={() => navigate('/dashboard')}
          className="-ml-2 flex items-center justify-center rounded-full p-2 text-[#1C1B1B] transition-colors active:scale-95 hover:bg-[#E5E2E1]/50"
        >
          <ArrowLeftIcon />
        </button>
        <h1 className="text-[18px] font-semibold leading-6 text-[#1C1B1B]">Add New Dish</h1>
        <div className="w-10" />
      </header>

      <main className="flex flex-col gap-2 px-4 pt-6">
        <label className="block cursor-pointer">
          <input
            type="file"
            accept="image/*"
            className="sr-only"
            onChange={handleFileChange}
          />

          <div className="relative flex h-[180px] w-full flex-col items-center justify-center overflow-hidden rounded-xl border-2 border-dashed border-[#86F8C9] bg-[#0085600D] transition-colors hover:bg-[#00856014]">
            {previewUrl ? (
              <img
                src={previewUrl}
                alt="Dish preview"
                className={`absolute inset-0 h-full w-full object-cover ${isAnalyzing ? 'opacity-40' : ''}`}
              />
            ) : (
              <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(0,105,76,0.07),transparent_60%)]" />
            )}

            <div className="relative z-10 flex flex-col items-center">
              {isAnalyzing ? (
                <>
                  <SpinnerIcon />
                  <span className="mt-3 text-[12px] font-semibold leading-4 tracking-[0.01em] text-[#00694C]">
                    AI is analyzing...
                  </span>
                </>
              ) : (
                <>
                  <CameraPlusIcon />
                  <span className="mt-2 text-[12px] font-semibold leading-4 tracking-[0.01em] text-[#00694C]">
                    Tap to upload photo
                  </span>
                </>
              )}
            </div>
          </div>
        </label>

        <div className="mb-4 mt-2 flex items-center gap-2 rounded-xl bg-[#7BF8A44D] px-4 py-3 text-[#007239]">
          <AiChipIcon />
          <span className="text-[12px] font-semibold leading-4 tracking-[0.01em] text-[#00694C]">
            AI will auto-fill all dish details from your photo
          </span>
        </div>

        <section className="flex flex-col gap-6 rounded-xl bg-[#FCF9F8] p-5 shadow-[0px_2px_12px_rgba(0,0,0,0.08)]">
          <div className="flex flex-col gap-1">
            <label className="flex items-center gap-1 text-[12px] font-semibold leading-4 tracking-[0.01em] text-[#3D4943]">
              Dish Name
            </label>
            <div className="relative">
              <input
                type="text"
                value={formData.name}
                onChange={(event) => setManualField('name', event.target.value)}
                className="w-full rounded-xl border border-[#F0F0F0] bg-[#FCF9F8] px-4 py-3 pr-10 text-[14px] font-normal leading-5 text-[#1C1B1B] transition-colors focus:border-[#00694C] focus:outline-none focus:ring-1 focus:ring-[#00694C]"
              />
              {autoFilledFields.name ? (
                <span className="absolute right-3 top-1/2 -translate-y-1/2">
                  <SparkleIcon />
                </span>
              ) : null}
            </div>
            {validationErrors.name ? (
              <p className="text-[11px] font-medium leading-4 text-[#BA1A1A]">{validationErrors.name}</p>
            ) : null}
          </div>

          <div className="flex flex-col gap-1">
            <label className="flex w-full items-center justify-between text-[12px] font-semibold leading-4 tracking-[0.01em] text-[#3D4943]">
              <span>Description</span>
              <span className="font-normal text-[#3D494399]">{descriptionCount}/200</span>
            </label>
            <div className="relative">
              <textarea
                rows="4"
                maxLength={200}
                value={formData.description}
                onChange={(event) => setManualField('description', event.target.value)}
                className="w-full resize-none rounded-xl border border-[#F0F0F0] bg-[#FCF9F8] px-4 py-3 pr-10 text-[14px] font-normal leading-8 text-[#1C1B1B] transition-colors focus:border-[#00694C] focus:outline-none focus:ring-1 focus:ring-[#00694C]"
              />
              {autoFilledFields.description ? (
                <span className="absolute right-3 top-3">
                  <SparkleIcon />
                </span>
              ) : null}
            </div>
          </div>

          <div className="flex gap-4">
            <div className="flex flex-1 flex-col gap-1">
              <label className="text-[12px] font-semibold leading-4 tracking-[0.01em] text-[#3D4943]">
                Price
              </label>
              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-[14px] leading-5 text-[#3D4943]">
                  ₹
                </span>
                <input
                  type="number"
                  value={formData.price}
                  onChange={(event) => setManualField('price', event.target.value)}
                  className="w-full rounded-xl border border-[#F0F0F0] bg-[#FCF9F8] py-3 pl-8 pr-4 text-[14px] font-normal leading-5 text-[#1C1B1B] transition-colors focus:border-[#00694C] focus:outline-none focus:ring-1 focus:ring-[#00694C]"
                />
              </div>
              {validationErrors.price ? (
                <p className="text-[11px] font-medium leading-4 text-[#BA1A1A]">{validationErrors.price}</p>
              ) : null}
            </div>

            <div className="flex flex-1 flex-col gap-1">
              <label className="flex items-center gap-1 text-[12px] font-semibold leading-4 tracking-[0.01em] text-[#3D4943]">
                Category
                {autoFilledFields.category ? <SparkleIcon /> : null}
              </label>
              <div className="relative">
                <select
                  value={formData.category}
                  onChange={(event) => setManualField('category', event.target.value)}
                  className="w-full appearance-none rounded-xl border border-[#F0F0F0] bg-[#FCF9F8] px-4 py-3 pr-10 text-[14px] font-normal leading-5 text-[#1C1B1B] transition-colors focus:border-[#00694C] focus:outline-none focus:ring-1 focus:ring-[#00694C]"
                >
                  {CATEGORY_OPTIONS.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
                <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[#3D4943]">
                  <svg aria-hidden="true" className="h-5 w-5" fill="none" viewBox="0 0 24 24">
                    <path
                      d="m7 10 5 5 5-5"
                      stroke="currentColor"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth="2"
                    />
                  </svg>
                </span>
              </div>
            </div>
          </div>

          <div className="my-2 h-px w-full bg-[#F0F0F0]" />

          <div className="flex flex-col gap-3">
            <label className="flex items-center gap-1 text-[12px] font-semibold leading-4 tracking-[0.01em] text-[#3D4943]">
              Spice Level
              {autoFilledFields.spice ? <SparkleIcon /> : null}
            </label>
            <div className="flex gap-2">
              {SPICE_OPTIONS.map((option) => {
                const isSelected = formData.spice === option
                return (
                  <button
                    key={option}
                    type="button"
                    onClick={() => setManualField('spice', option)}
                    className={
                      isSelected
                        ? 'flex items-center gap-1 rounded-full border border-[#00694C] bg-[#0085601A] px-4 py-2 text-[12px] font-semibold leading-4 tracking-[0.01em] text-[#00694C]'
                        : 'rounded-full border border-[#F0F0F0] bg-[#FCF9F8] px-4 py-2 text-[12px] font-semibold leading-4 tracking-[0.01em] text-[#1C1B1B] transition-colors hover:bg-[#E5E2E1]/50'
                    }
                  >
                    {option}
                    {isSelected && option === 'Medium' ? <FireIcon /> : null}
                  </button>
                )
              })}
            </div>
          </div>

          <div className="flex flex-col gap-3">
            <label className="flex items-center gap-1 text-[12px] font-semibold leading-4 tracking-[0.01em] text-[#3D4943]">
              Diet Type
              {autoFilledFields.diet ? <SparkleIcon /> : null}
            </label>
            <div className="flex gap-2">
              {DIET_OPTIONS.map((option) => {
                const isSelected = formData.diet === option
                const isVeg = option === 'Veg' || option === 'Vegan'

                return (
                  <button
                    key={option}
                    type="button"
                    onClick={() => setManualField('diet', option)}
                    className={
                      isSelected
                        ? `flex items-center gap-1 rounded-full border px-4 py-2 text-[12px] font-semibold leading-4 tracking-[0.01em] ${
                            isVeg
                              ? 'border-[#27AE60] bg-[#27AE601A] text-[#27AE60]'
                              : 'border-[#BA1A1A] bg-[#BA1A1A0D] text-[#1C1B1B]'
                          }`
                        : 'flex items-center gap-1 rounded-full border border-[#F0F0F0] bg-[#FCF9F8] px-4 py-2 text-[12px] font-semibold leading-4 tracking-[0.01em] text-[#1C1B1B] transition-colors hover:bg-[#E5E2E1]/50'
                    }
                  >
                    {option === 'Non-veg' ? (
                      <NonVegIcon />
                    ) : (
                      <LeafIcon color={isSelected ? '#27AE60' : '#27AE60'} />
                    )}
                    {option}
                  </button>
                )
              })}
            </div>
          </div>
        </section>
      </main>

      <div className="fixed bottom-0 left-0 right-0 z-40 mx-auto w-full max-w-[390px] rounded-t-xl border-t border-[#F0F0F0] bg-[#FCF9F8] px-4 pb-6 pt-4 shadow-[0px_-4px_16px_rgba(0,0,0,0.04)]">
        <button
          type="button"
          onClick={handleSaveDish}
          disabled={isSaving}
          className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#00694C] text-[12px] font-semibold leading-4 tracking-[0.01em] text-white shadow-[0px_4px_12px_rgba(0,105,76,0.2)] transition-colors duration-150 hover:bg-[#006D37] active:scale-95 disabled:cursor-not-allowed disabled:opacity-70"
        >
          {isSaving ? <SpinnerIcon /> : <CheckCircleIcon />}
          {isSaving ? 'Saving Dish...' : 'Save Dish'}
        </button>
      </div>
    </main>
  )
}

export default AddDish
