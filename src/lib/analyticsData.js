import { Timestamp, collection, getDocs, orderBy, query, where } from 'firebase/firestore'
import { db } from './firebase.js'

const DAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

function getStartDate(range) {
  const now = new Date()

  if (range === 'today') {
    return new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0)
  }

  if (range === '30days') {
    return new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000)
  }

  return new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)
}

function createEmptyScansByDay() {
  return {
    Mon: 0,
    Tue: 0,
    Wed: 0,
    Thu: 0,
    Fri: 0,
    Sat: 0,
    Sun: 0,
  }
}

async function getAnalytics(restaurantId, range) {
  try {
    if (!restaurantId) {
      return null
    }

    const startDate = getStartDate(range)
    const startTimestamp = Timestamp.fromDate(startDate)

    const q = query(
      collection(db, 'analytics', restaurantId, 'events'),
      where('timestamp', '>=', startTimestamp),
      orderBy('timestamp', 'desc'),
    )

    const snap = await getDocs(q)
    const events = snap.docs.map((d) => ({ id: d.id, ...d.data() }))

    const topDishMap = new Map()
    const topQuestionMap = new Map()
    const scansByDay = createEmptyScansByDay()

    let menuScans = 0
    let dishViews = 0
    let aiChats = 0
    let arViews = 0

    events.forEach((event) => {
      if (event.type === 'menu_scan') {
        menuScans += 1

        const eventDate = typeof event.timestamp?.toDate === 'function' ? event.timestamp.toDate() : null
        if (eventDate) {
          const label = DAY_LABELS[eventDate.getDay()]
          scansByDay[label] = (scansByDay[label] || 0) + 1
        }
      }

      if (event.type === 'dish_view') {
        dishViews += 1

        const key = String(event.dishId || '').trim()
        if (key) {
          const existing = topDishMap.get(key) || {
            dishId: event.dishId,
            dishName: event.dishName || 'Unnamed Dish',
            views: 0,
          }

          existing.views += 1

          if (!existing.dishName && event.dishName) {
            existing.dishName = event.dishName
          }

          topDishMap.set(key, existing)
        }
      }

      if (event.type === 'chat_open') {
        aiChats += 1
      }

      if (event.type === 'ar_view') {
        arViews += 1
      }

      if (event.type === 'chat_message') {
        const normalizedMessage = String(event.message || '').trim().toLowerCase()

        if (!normalizedMessage) {
          return
        }

        const existing = topQuestionMap.get(normalizedMessage) || {
          message: String(event.message || '').trim(),
          count: 0,
        }

        existing.count += 1

        if (!existing.message) {
          existing.message = normalizedMessage
        }

        topQuestionMap.set(normalizedMessage, existing)
      }
    })

    const topDishes = Array.from(topDishMap.values())
      .sort((a, b) => b.views - a.views)
      .slice(0, 5)

    const topQuestions = Array.from(topQuestionMap.values())
      .sort((a, b) => b.count - a.count)
      .slice(0, 10)

    return {
      menuScans,
      dishViews,
      aiChats,
      arViews,
      topDishes,
      scansByDay,
      topQuestions,
    }
  } catch {
    return null
  }
}

export { getAnalytics }
