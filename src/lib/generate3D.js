async function generateDishModel(photoUrl, dishId, restaurantId) {
  if (!photoUrl || !dishId || !restaurantId) return null

  const proxyUrl = import.meta.env.VITE_3D_PROXY_URL
  if (!proxyUrl) return null

  try {
    await fetch(`${proxyUrl}/generate-3d`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ photoUrl, dishId, restaurantId }),
    })
    return 'pending'
  } catch (error) {
    console.error('3D generation request failed:', error)
    return null
  }
}

export { generateDishModel }
