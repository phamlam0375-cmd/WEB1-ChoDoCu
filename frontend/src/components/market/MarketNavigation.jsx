import { NavLink } from 'react-router-dom'
import { BadgePercent, BellRing, Heart, History, LifeBuoy, MessageCircleQuestion, Store } from 'lucide-react'

const LINKS = [
  { to: '/my/saved', label: 'Tin đã lưu', icon: Heart },
  { to: '/my/offers', label: 'Trả giá', icon: BadgePercent },
  { to: '/my/questions', label: 'Hỏi đáp', icon: MessageCircleQuestion },
  { to: '/my/following', label: 'Đang theo dõi', icon: Store },
  { to: '/my/searches', label: 'Tìm kiếm đã lưu', icon: BellRing },
  { to: '/my/history', label: 'Đã xem gần đây', icon: History },
  { to: '/help', label: 'Trợ giúp', icon: LifeBuoy },
]

// Hàng liên kết thứ hai trong khu tài khoản: các tiện ích mua bán của phân hệ B.
export default function MarketNavigation() {
  return (
    <nav className="-mx-1 mt-3 flex gap-1 overflow-x-auto px-1 pb-1" aria-label="Tiện ích mua bán">
      {LINKS.map(({ to, label, icon: Icon }) => (
        <NavLink
          key={to}
          to={to}
          className={({ isActive }) =>
            `inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm font-medium transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 ${
              isActive ? 'border-emerald-900 bg-emerald-900 text-white' : 'border-slate-900/[0.08] bg-white text-slate-700 hover:border-slate-300'
            }`
          }
        >
          <Icon size={15} /> {label}
        </NavLink>
      ))}
    </nav>
  )
}
