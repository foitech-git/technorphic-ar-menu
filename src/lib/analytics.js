import { addDoc, collection, serverTimestamp } from 'firebase/firestore'
import { db } from './firebase.js'

async function writeAnalyticsEvent(restaurantId, payload) {
  if (!restaurantId) {
    return
  }

  await addDoc(collection(db, 'analytics', restaurantId, 'events'), {
    ...payload,
    device: getDeviceInfo(),
    timestamp: serverTimestamp(),
  })
}

async function trackMenuScan(restaurantId) {
  await writeAnalyticsEvent(restaurantId, {
    type: 'menu_scan',
  })
}

async function trackDishView(restaurantId, dishId, dishName) {
  await writeAnalyticsEvent(restaurantId, {
    type: 'dish_view',
    dishId,
    dishName,
  })
}

async function trackARView(restaurantId, dishId, dishName) {
  await writeAnalyticsEvent(restaurantId, {
    type: 'ar_view',
    dishId,
    dishName,
  })
}

async function trackChatOpen(restaurantId) {
  await writeAnalyticsEvent(restaurantId, {
    type: 'chat_open',
  })
}

async function trackChatMessage(restaurantId, message) {
  await writeAnalyticsEvent(restaurantId, {
    type: 'chat_message',
    message: String(message || '').substring(0, 200),
  })
}

async function trackDishDetail(restaurantId, dishId, dishName) {
  await writeAnalyticsEvent(restaurantId, {
    type: 'dish_detail',
    dishId,
    dishName,
  })
}

function getDeviceInfo() {
  if (typeof navigator === 'undefined') {
    return 'Unknown'
  }

  const ua = navigator.userAgent

  if (/iPad|iPhone|iPod/.test(ua)) return 'iOS Safari'
  if (/Android/.test(ua) && /Chrome/.test(ua)) return 'Android Chrome'
  if (/Android/.test(ua)) return 'Android'
  if (/Chrome/.test(ua)) return 'Chrome'
  if (/Safari/.test(ua)) return 'Safari'
  if (/Firefox/.test(ua)) return 'Firefox'

  return 'Unknown'
}

export {
  trackARView,
  trackChatMessage,
  trackChatOpen,
  trackDishDetail,
  trackDishView,
  trackMenuScan,
}
