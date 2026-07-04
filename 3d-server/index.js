import express from 'express'
import cors from 'cors'
import { Client } from '@gradio/client'
import admin from 'firebase-admin'
import dotenv from 'dotenv'

dotenv.config()

const app = express()
app.use(cors())
app.use(express.json())

const serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT || '{}')

if (!admin.apps.length) {
  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount),
  })
}

const db = admin.firestore()

function getFileReference(value) {
  if (!value) {
    return null
  }

  if (typeof value === 'string') {
    return value
  }

  if (Array.isArray(value)) {
    for (const entry of value) {
      const nested = getFileReference(entry)
      if (nested) {
        return nested
      }
    }
  }

  if (typeof value === 'object') {
    if (typeof value.url === 'string' && value.url) {
      return value.url
    }

    if (typeof value.path === 'string' && value.path) {
      return value.path
    }
  }

  return null
}

app.get('/health', (_req, res) => res.json({ status: 'ok' }))

app.post('/generate-3d', async (req, res) => {
  const { photoUrl, dishId, restaurantId } = req.body
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME
  const uploadPreset = process.env.CLOUDINARY_UPLOAD_PRESET

  if (!photoUrl || !dishId || !restaurantId) {
    return res.status(400).json({ error: 'Missing required fields' })
  }

  if (!cloudName || !uploadPreset) {
    return res.status(500).json({ error: 'Cloudinary env vars are missing' })
  }

  res.json({ status: 'generating', message: '3D model generation started' })

  try {
    const imageResponse = await fetch(photoUrl)
    if (!imageResponse.ok) throw new Error('Image fetch failed')
    const imageBlob = await imageResponse.blob()
    const imageFile = new File([imageBlob], `dish-${dishId}.png`, {
      type: imageBlob.type || 'image/png',
    })

    const client = await Client.connect('microsoft/TRELLIS.2')

    await client.predict('/start_session', {})

    const preprocessResult = await client.predict('/preprocess_image', {
      input: imageFile,
    })

    await client.predict('/image_to_3d', {
      image: preprocessResult?.data?.[0] || imageFile,
      seed: 0,
      resolution: '1024',
      ss_guidance_strength: 7.5,
      ss_guidance_rescale: 0.7,
      ss_sampling_steps: 12,
      ss_rescale_t: 5,
      shape_slat_guidance_strength: 7.5,
      shape_slat_guidance_rescale: 0.5,
      shape_slat_sampling_steps: 12,
      shape_slat_rescale_t: 3,
      tex_slat_guidance_strength: 1,
      tex_slat_guidance_rescale: 0,
      tex_slat_sampling_steps: 12,
      tex_slat_rescale_t: 3,
    })

    const glbResult = await client.predict('/extract_glb', {
      decimation_target: 300000,
      texture_size: 1024,
    })

    const glbData = glbResult?.data?.[1] || glbResult?.data?.[0]
    const glbReference = getFileReference(glbData)
    if (!glbReference) {
      throw new Error('No GLB returned')
    }

    const glbResponse = await fetch(glbReference)
    if (!glbResponse.ok) {
      throw new Error('GLB fetch failed')
    }

    const glbBuffer = Buffer.from(await glbResponse.arrayBuffer())

    const uploadBlob = new Blob([glbBuffer], { type: 'model/gltf-binary' })
    const formData = new FormData()
    formData.append('file', uploadBlob, `dish-${dishId}.glb`)
    formData.append('upload_preset', uploadPreset)
    formData.append('resource_type', 'raw')
    formData.append('folder', 'technorphic/models')
    formData.append('public_id', `dish-${dishId}`)

    const uploadResponse = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/raw/upload`, {
      method: 'POST',
      body: formData,
    })

    if (!uploadResponse.ok) {
      const uploadBody = await uploadResponse.text()
      throw new Error(`Cloudinary upload failed: ${uploadBody}`)
    }

    const uploadResult = await uploadResponse.json()
    const glbUrl = uploadResult?.secure_url
    if (!glbUrl) throw new Error('No Cloudinary URL returned')

    await db.collection('restaurants').doc(restaurantId).collection('dishes').doc(dishId).update({
      glb_url: glbUrl,
    })

    console.log(`GLB saved for dish ${dishId}: ${glbUrl}`)
  } catch (error) {
    console.error(`3D generation failed for dish ${dishId}:`, error.message)
  }
})

const PORT = process.env.PORT || 3001
app.listen(PORT, () => console.log(`3D server running on port ${PORT}`))
