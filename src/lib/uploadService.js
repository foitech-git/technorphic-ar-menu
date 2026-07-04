const CLOUDINARY_BASE_URL = 'https://api.cloudinary.com/v1_1'

async function uploadPhoto(file) {
  try {
    if (!(file instanceof File)) {
      throw new Error('Please select a valid image file.')
    }

    const cloudName = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME || ''
    const uploadPreset = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET || ''

    if (!cloudName || !uploadPreset) {
      throw new Error('Cloudinary is not configured.')
    }

    const formData = new FormData()
    formData.append('file', file)
    formData.append('upload_preset', uploadPreset)

    const response = await fetch(
      `${CLOUDINARY_BASE_URL}/${encodeURIComponent(cloudName)}/image/upload`,
      {
        method: 'POST',
        body: formData,
      },
    )

    const payload = await response.json().catch(() => ({}))

    if (!response.ok || !payload?.secure_url) {
      throw new Error(payload?.error?.message || 'Cloudinary upload failed.')
    }

    return payload.secure_url
  } catch {
    throw new Error('Unable to upload the dish photo right now. Please try again.')
  }
}

export { uploadPhoto }
