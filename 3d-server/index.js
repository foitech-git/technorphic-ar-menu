import express from 'express'
import cors from 'cors'
import { Client } from '@gradio/client'
import { v2 as cloudinary } from 'cloudinary'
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

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
})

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

  if (!photoUrl || !dishId || !restaurantId) {
    return res.status(400).json({ error: 'Missing required fields' })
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

    const uploadResult = await new Promise((resolve, reject) => {
      const uploadStream = cloudinary.uploader.upload_stream(
        {
          resource_type: 'raw',
          folder: 'technorphic/models',
          public_id: `dish-${dishId}`,
          format: 'glb',
        },
        (error, result) => {
          if (error) reject(error)
          else resolve(result)
        },
      )

      uploadStream.end(glbBuffer)
    })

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
