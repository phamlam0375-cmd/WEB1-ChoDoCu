import { useCallback, useEffect, useRef } from 'react'
import { api } from '../../lib/api'
import { isSignedIn, savedChanges } from '../../lib/market'

// Nút tim ở trang chủ lưu trong trình duyệt (useSavedListings). Phần này đưa danh sách đó lên tài khoản
// và lấy tin đã lưu ở máy khác về, không cần sửa trang chủ.
const PREFIX = 'cho-do-cu:saved-listings'

const ownerId = () => {
  try {
    const user = JSON.parse(localStorage.getItem('user') || 'null')
    return String(user?.UserId ?? user?.userId ?? '') || 'guest'
  } catch {
    return 'guest'
  }
}

const read = (key) => {
  try {
    const list = JSON.parse(localStorage.getItem(key) || '[]')
    return Array.isArray(list) ? list : []
  } catch {
    return []
  }
}

let queue = Promise.resolve()

async function syncOnce(force) {
  if (!isSignedIn()) return
  const owner = ownerId()
  // Danh tính thử nghiệm dùng chung một danh sách trong trình duyệt: không đồng bộ để tin của người này không lẫn sang người khác.
  if (owner === 'guest') return
  const key = `${PREFIX}:${owner}`
  const syncedKey = `${PREFIX}-synced:${owner}`
  const before = read(key)
  const changes = savedChanges(before, read(syncedKey))
  if (!force && !changes.added.length && !changes.removed.length) return
  const { data } = await api.post('/favorites/sync', changes)
  if (ownerId() !== owner) return
  // Giữ lại thao tác bấm tim xảy ra trong lúc đang gửi.
  const during = savedChanges(read(key), before)
  const next = [...new Set([...data.data.filter((id) => !during.removed.includes(id)), ...during.added])]
  const value = JSON.stringify(next)
  localStorage.setItem(syncedKey, JSON.stringify(data.data))
  if (localStorage.getItem(key) === value) return
  localStorage.setItem(key, value)
  window.dispatchEvent(new StorageEvent('storage', { key, newValue: value }))
}

const enqueue = (force) => {
  queue = queue.then(() => syncOnce(force)).catch(() => {})
  return queue
}

// auto: theo dõi liên tục (chỉ bật ở một nơi trong App). Trả về hàm tải lại danh sách từ tài khoản.
export function useSavedSync({ auto = false } = {}) {
  const pull = useCallback(() => enqueue(true), [])
  const started = useRef(false)
  useEffect(() => {
    if (!auto) return undefined
    if (!started.current) {
      started.current = true
      enqueue(true)
    }
    const timer = setInterval(() => document.visibilityState === 'visible' && enqueue(false), 2000)
    window.addEventListener('auth-session-changed', pull)
    return () => {
      clearInterval(timer)
      window.removeEventListener('auth-session-changed', pull)
    }
  }, [auto, pull])
  return pull
}
