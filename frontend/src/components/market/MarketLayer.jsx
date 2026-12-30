import { useEffect, useState } from 'react'
import { Link, matchPath, useLocation, useNavigate } from 'react-router-dom'
import { toast } from 'react-toastify'
import { BadgeCheck, Heart, Info, TriangleAlert, UserCheck, UserPlus, X } from 'lucide-react'
import ListingDock from './ListingDock'
import { useSavedSync } from './savedSync'
import { useApi, useMutation } from '../../hooks/useApi'
import { errorMessage } from '../../lib/api'
import { rememberPostLoginUrl } from '../../lib/auth'
import { isSignedIn } from '../../lib/market'

const DISMISSED_KEY = 'cho-do-cu:dismissed-announcements'
const TONES = {
  INFO: { className: 'bg-emerald-950 text-white', icon: Info },
  SUCCESS: { className: 'bg-emerald-700 text-white', icon: BadgeCheck },
  WARNING: { className: 'bg-amber-300 text-amber-950', icon: TriangleAlert },
}

const announcementKey = (item) => `${item.AnnouncementId}:${item.UpdatedAt || ''}`
const readDismissed = () => {
  try {
    const list = JSON.parse(localStorage.getItem(DISMISSED_KEY) || '[]')
    return Array.isArray(list) ? list : []
  } catch {
    return []
  }
}

// Thông báo chung của website, nằm trên đầu trang. Người xem đóng được từng thông báo.
export function AnnouncementBar() {
  const { pathname } = useLocation()
  const { data } = useApi('/announcements')
  const [dismissed, setDismissed] = useState(readDismissed)
  if (pathname.startsWith('/admin') || pathname === '/payment') return null
  const item = data?.find((row) => !dismissed.includes(announcementKey(row)))
  if (!item) return null
  const { className, icon: Icon } = TONES[item.Tone] || TONES.INFO

  const dismiss = () => {
    const next = [...dismissed, announcementKey(item)].slice(-30)
    setDismissed(next)
    try {
      localStorage.setItem(DISMISSED_KEY, JSON.stringify(next))
    } catch {
      // Trình duyệt chặn lưu trữ: chỉ ẩn trong lần xem này.
    }
  }
  const linkClass = 'ml-2 font-semibold underline underline-offset-4'
  return (
    <div className={`${className} px-4 py-2.5`} role="region" aria-label="Thông báo của website">
      <div className="mx-auto flex max-w-6xl items-start gap-3 text-sm leading-6">
        <Icon size={18} className="mt-0.5 shrink-0" />
        <p className="min-w-0 flex-1">
          <b className="font-semibold">{item.Title}.</b> {item.Message}
          {item.LinkUrl && (item.LinkUrl.startsWith('/')
            ? <Link to={item.LinkUrl} className={linkClass}>Xem chi tiết</Link>
            : <a href={item.LinkUrl} target="_blank" rel="noreferrer" className={linkClass}>Xem chi tiết</a>)}
        </p>
        <button type="button" onClick={dismiss} className="shrink-0 rounded-full p-1 opacity-80 transition hover:bg-black/10 hover:opacity-100" aria-label="Đóng thông báo">
          <X size={16} />
        </button>
      </div>
    </div>
  )
}

const pill =
  'inline-flex h-12 items-center gap-2 rounded-2xl border border-slate-900/[0.07] bg-white/95 px-4 text-sm font-semibold text-slate-800 shadow-[0_18px_40px_-14px_rgb(15_23_42/0.4)] backdrop-blur transition hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600'

// Lối vào khu tiện ích mua bán, kèm số trả giá và câu hỏi đang chờ.
function MarketLauncher() {
  const signedIn = isSignedIn()
  const { data } = useApi(signedIn ? '/market/summary' : null)
  const waiting = signedIn && data ? data.offers + data.questions : 0
  return (
    <Link to={waiting ? (data.offers ? '/my/offers' : '/my/questions?as=seller') : '/my/saved'} className={pill}>
      <Heart size={18} className="text-emerald-700" /> Khu của tôi
      {waiting > 0 && (
        <span className="b-num grid h-5 min-w-5 place-items-center rounded-full bg-red-600 px-1.5 text-xs font-bold text-white" title="Trả giá và câu hỏi đang chờ bạn">
          {waiting}
        </span>
      )}
    </Link>
  )
}

function FollowButton({ sellerId }) {
  const navigate = useNavigate()
  const { data, reload } = useApi(`/follows/${sellerId}`)
  const { busy, run } = useMutation()
  if (!data || data.isOwner) return null
  const toggle = async () => {
    if (!isSignedIn()) {
      const returnTo = `/store/${sellerId}`
      rememberPostLoginUrl(returnTo)
      navigate(`/login?returnTo=${encodeURIComponent(returnTo)}`)
      return
    }
    try {
      const result = await run(data.following ? 'delete' : 'put', `/follows/${sellerId}`)
      toast.success(result.message)
      reload()
    } catch (err) {
      toast.error(errorMessage(err))
    }
  }
  return (
    <button type="button" className={pill} onClick={toggle} disabled={busy} aria-pressed={data.following}>
      {data.following ? <UserCheck size={18} className="text-emerald-700" /> : <UserPlus size={18} className="text-emerald-700" />}
      {data.following ? 'Đang theo dõi' : 'Theo dõi'}
      <span className="b-num font-medium text-slate-500">{data.followers}</span>
    </button>
  )
}

// Các tiện ích nổi theo từng trang công khai, gắn một lần trong App.
export default function MarketLayer() {
  const { pathname } = useLocation()
  useSavedSync({ auto: true })
  // Danh tính thử nghiệm đổi mà không có sự kiện: đọc lại khi đổi trang hoặc đăng nhập, đăng xuất.
  const [, refresh] = useState(0)
  useEffect(() => {
    const update = () => refresh((value) => value + 1)
    window.addEventListener('auth-session-changed', update)
    return () => window.removeEventListener('auth-session-changed', update)
  }, [])

  const product = matchPath('/products/:listingId', pathname)
  if (product && /^\d+$/.test(product.params.listingId)) return <ListingDock key={product.params.listingId} listingId={product.params.listingId} />
  const store = matchPath('/store/:ownerId', pathname)
  if (pathname !== '/' && !store) return null
  return (
    <div className="fixed bottom-5 left-4 z-40 flex items-center gap-2 sm:left-6">
      {store && /^\d+$/.test(store.params.ownerId) ? <FollowButton key={store.params.ownerId} sellerId={store.params.ownerId} /> : <MarketLauncher />}
    </div>
  )
}
