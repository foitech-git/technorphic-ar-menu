import { doc, getDoc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore'
import { db } from './firebase.js'

function getRestaurantRef(restaurantId) {
  return doc(db, 'restaurants', restaurantId)
}

async function getRestaurant(restaurantId) {
  if (!restaurantId) {
    return null
  }

  const restaurantSnapshot = await getDoc(getRestaurantRef(restaurantId))

  if (!restaurantSnapshot.exists()) {
    return null
  }

  return {
    id: restaurantSnapshot.id,
    ...restaurantSnapshot.data(),
  }
}

async function updateRestaurant(uid, data) {
  if (!uid) {
    throw new Error('Restaurant uid is required.')
  }

  await updateDoc(getRestaurantRef(uid), {
    ...data,
    updatedAt: serverTimestamp(),
  })
}

async function upsertRestaurant(uid, data) {
  if (!uid) {
    throw new Error('Restaurant uid is required.')
  }

  await setDoc(
    getRestaurantRef(uid),
    {
      ...data,
      updatedAt: serverTimestamp(),
    },
    { merge: true },
  )
}

export { getRestaurant, updateRestaurant, upsertRestaurant }
