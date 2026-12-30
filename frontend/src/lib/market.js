import { getDevUserId } from './api.js'
import { getAccessToken } from './auth.js'

// Nhãn và hàm dùng chung cho tiện ích mua bán (phân hệ B).
export const OFFER_STATUS = {
  PENDING: { label: 'Chờ người bán', tone: 'amber' },
  COUNTERED: { label: 'Người bán báo giá lại', tone: 'blue' },
  ACCEPTED: { label: 'Đã chốt giá', tone: 'green' },
  REJECTED: { label: 'Không đồng ý', tone: 'red' },
  WITHDRAWN: { label: 'Đã rút', tone: 'slate' },
  EXPIRED: { label: 'Hết hạn', tone: 'slate' },
  COMPLETED: { label: 'Đã mua', tone: 'green' },
}

export const TICKET_STATUS = {
  OPEN: { label: 'Chờ trả lời', tone: 'amber' },
  ANSWERED: { label: 'Đã trả lời', tone: 'green' },
  CLOSED: { label: 'Đã đóng', tone: 'slate' },
}

export const TICKET_TOPICS = {
  ACCOUNT: 'Tài khoản',
  ORDER: 'Đơn hàng',
  PAYMENT: 'Thanh toán, hoàn tiền',
  LISTING: 'Tin đăng',
  SAFETY: 'An toàn, lừa đảo',
  OTHER: 'Việc khác',
}

export const ANNOUNCEMENT_TONES = {
  INFO: { label: 'Thông tin', tone: 'blue' },
  SUCCESS: { label: 'Tin vui, ưu đãi', tone: 'green' },
  WARNING: { label: 'Cảnh báo', tone: 'amber' },
}

export const isSignedIn = () => Boolean(getAccessToken() || getDevUserId())

// Đường dẫn ảnh trong cơ sở dữ liệu có ba dạng, giống trang chi tiết sản phẩm.
export function listingImage(url) {
  if (!url) return '/product-placeholder.svg'
  if (url.startsWith('/demo/listings/')) return `/api/v1/uploads/listings/${url.slice('/demo/listings/'.length)}`
  if (url.startsWith('/listings/')) return `/api/v1/uploads${url}`
  return url
}

// Còn bao lâu tới hạn: "còn 2 ngày", "còn 5 giờ".
export function timeLeft(value, now = Date.now()) {
  const minutes = Math.floor((new Date(value).getTime() - now) / 60000)
  if (!Number.isFinite(minutes) || minutes <= 0) return 'đã hết hạn'
  if (minutes < 60) return `còn ${minutes} phút`
  if (minutes < 48 * 60) return `còn ${Math.floor(minutes / 60)} giờ`
  return `còn ${Math.floor(minutes / 1440)} ngày`
}

// So danh sách tin đã bấm tim với lần đồng bộ trước để biết tin nào mới thêm, tin nào vừa bỏ.
export function savedChanges(current, synced) {
  const now = new Set(current.map(Number))
  const before = new Set(synced.map(Number))
  return {
    added: [...now].filter((id) => !before.has(id)),
    removed: [...before].filter((id) => !now.has(id)),
  }
}
