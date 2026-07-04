import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
  where,
} from 'firebase/firestore'
import { db } from './firebase.js'

function getDishesCollection(restaurantId) {
  return collection(db, 'restaurants', restaurantId, 'dishes')
}

function getRestaurantDocument(restaurantId) {
  return doc(db, 'restaurants', restaurantId)
}

async function addDish(restaurantId, dishData) {
  const dishesCollection = getDishesCollection(restaurantId)

  const dishRef = await addDoc(dishesCollection, {
    ...dishData,
    available: true,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  })

  return dishRef
}

function getDishes(restaurantId, onUpdate, onError) {
  const dishesQuery = query(getDishesCollection(restaurantId), orderBy('createdAt', 'desc'))

  return onSnapshot(
    dishesQuery,
    (snapshot) => {
      const dishes = snapshot.docs.map((dishDoc) => ({
        id: dishDoc.id,
        ...dishDoc.data(),
      }))

      onUpdate(dishes)
    },
    onError,
  )
}

async function updateDish(restaurantId, dishId, updates) {
  const dishRef = doc(db, 'restaurants', restaurantId, 'dishes', dishId)

  return updateDoc(dishRef, {
    ...updates,
    updatedAt: serverTimestamp(),
  })
}

async function deleteDish(restaurantId, dishId) {
  const dishRef = doc(db, 'restaurants', restaurantId, 'dishes', dishId)

  return deleteDoc(dishRef)
}

async function toggleAvailability(restaurantId, dishId, available) {
  const dishRef = doc(db, 'restaurants', restaurantId, 'dishes', dishId)

  return updateDoc(dishRef, {
    available,
    updatedAt: serverTimestamp(),
  })
}

async function getPublicMenu(restaurantId) {
  const restaurantRef = getRestaurantDocument(restaurantId)
  const dishesQuery = query(getDishesCollection(restaurantId), orderBy('createdAt', 'desc'))

  const [restaurantSnapshot, dishesSnapshot] = await Promise.all([
    getDoc(restaurantRef),
    getDocs(dishesQuery),
  ])

  const restaurant = restaurantSnapshot.exists()
    ? {
        id: restaurantSnapshot.id,
        name: restaurantSnapshot.data().name || '',
        address: restaurantSnapshot.data().address || '',
        cuisine: restaurantSnapshot.data().cuisine || '',
        logo_url: restaurantSnapshot.data().logo_url || '',
      }
    : null

  const dishes = dishesSnapshot.docs
    .map((dishDoc) => ({
      id: dishDoc.id,
      ...dishDoc.data(),
    }))
    .filter((dish) => dish.available === true)

  return { restaurant, dishes }
}

export { addDish, deleteDish, getDishes, getPublicMenu, toggleAvailability, updateDish }
