import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import {
  BarChart3,
  Banknote,
  ClipboardCheck,
  FileClock,
  Flag,
  FolderTree,
  Handshake,
  LifeBuoy,
  Megaphone,
  Menu,
  Percent,
  RotateCcw,
  Settings,
  ShieldCheck,
  Store,
  UserCircle2,
  Users,
  X,
} from 'lucide-react'
import DevAccountSwitcher from '../../components/DevAccountSwitcher'
import DevAccountError from '../../components/DevAccountError'
import { Loading } from '../../components/admin/AdminUi'
import QuickSearch from '../../components/admin/QuickSearch'
import { useApi } from '../../hooks/useApi'
import { useDevAccount } from '../../hooks/useDevAccount'

const NAV_GROUPS = [
  {
    title: 'Tổng quan',
    items: [
      { to: '/admin', end: true, label: 'Thống kê', icon: BarChart3 },
    ],
  },
  {
    title: 'Người dùng',
    items: [
      { to: '/admin/users', label: 'Tài khoản & phân quyền', icon: Users },
      { to: '/admin/partner-applications', countKey: 'pendingPartnerApplications', label: 'Duyệt đối tác', icon: Handshake },
    ],
  },
  {
    title: 'Nội dung',
    items: [
      { to: '/admin/categories', label: 'Danh mục', icon: FolderTree },
      { to: '/admin/listings', countKey: 'pendingListings', label: 'Kiểm duyệt tin', icon: ClipboardCheck },
      { to: '/admin/reports', countKey: 'openReports', label: 'Báo cáo vi phạm', icon: Flag },
    ],
  },
  {
    title: 'Tài chính',
    items: [
      { to: '/admin/refunds', countKey: 'pendingRefunds', label: 'Hoàn tiền', icon: RotateCcw },
      { to: '/admin/commissions', countKey: 'overdueCommissions', label: 'Hoa hồng theo đơn', icon: Percent },
      { to: '/admin/fee-payments', countKey: 'reportedFeePayments', label: 'Thu & đối soát phí', icon: Banknote },
    ],
  },
  {
    title: 'Người dùng cần giúp',
    items: [
      { to: '/admin/support', countKey: 'openSupportTickets', label: 'Yêu cầu hỗ trợ', icon: LifeBuoy },
      { to: '/admin/announcements', label: 'Thông báo chung', icon: Megaphone },
    ],
  },
  {
    title: 'Hệ thống',
    items: [
      { to: '/admin/audit-logs', label: 'Nhật ký thao tác', icon: FileClock },
      { to: '/admin/settings', label: 'Cấu hình quy tắc', icon: Settings },
      { to: '/admin/profile', label: 'Hồ sơ của tôi', icon: UserCircle2 },
    ],
  },
]

// Số việc chờ xử lý trên menu: tải lại khi đổi trang và mỗi phút một lần.
function usePendingCounts() {
  const { me } = useDevAccount()
  const location = useLocation()
  const [tick, setTick] = useState(0)
  useEffect(() => {
    const timer = setInterval(() => setTick((value) => value + 1), 60000)
    return () => clearInterval(timer)
  }, [])
  const isAdmin = Boolean(me?.roles?.includes('ADMIN'))
  const { data } = useApi(isAdmin ? '/admin/pending-counts' : null, { page: location.pathname, tick })
  return data || {}
}

function Brand() {
  return (
    <Link to="/" className="flex items-center gap-2.5 rounded-xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-emerald-300" aria-label="Về trang chủ Chợ Đồ Cũ">
      <span className="grid size-9 place-items-center rounded-xl bg-emerald-500 text-emerald-950">
        <Store size={18} />
      </span>
      <span className="leading-tight">
        <span className="block text-[15px] font-bold tracking-tight text-white">Chợ Đồ Cũ</span>
        <span className="block text-xs text-white/60">Trang quản trị</span>
      </span>
    </Link>
  )
}

function Sidebar({ onNavigate, counts = {} }) {
  return (
    <nav className="flex flex-col gap-5 px-3 pb-6 pt-2" aria-label="Điều hướng quản trị">
      {NAV_GROUPS.map((group) => (
        <div key={group.title}>
          <p className="px-3 pb-1.5 text-xs font-medium text-white/50">{group.title}</p>
          <ul className="flex flex-col gap-0.5">
            {group.items.map(({ to, end, label, icon: Icon, countKey }) => (
              <li key={to}>
                <NavLink
                  to={to}
                  end={end}
                  onClick={onNavigate}
                  className={({ isActive }) =>
                    `flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-emerald-300 ${
                      isActive ? 'bg-white text-emerald-950' : 'text-white/75 hover:bg-white/[0.07] hover:text-white'
                    }`
                  }
                >
                  <Icon size={17} className="shrink-0" />
                  <span className="flex-1 truncate">{label}</span>
                  {countKey && counts[countKey] > 0 && (
                    <span
                      className={`min-w-5 rounded-full px-1.5 py-0.5 text-center text-[11px] font-bold leading-none tabular-nums ${
                        countKey === 'overdueCommissions' ? 'bg-red-500 text-white' : 'bg-amber-300 text-amber-950'
                      }`}
                      title={countKey === 'overdueCommissions' ? 'Khoản quá hạn' : 'Đang chờ xử lý'}
                    >
                      {counts[countKey] > 99 ? '99+' : counts[countKey]}
                    </span>
                  )}
                </NavLink>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </nav>
  )
}

function AccessGate({ children }) {
  const { userId, me, loading, error } = useDevAccount()
  if (userId && loading) return <Loading text="Đang kiểm tra quyền truy cập..." />
  if (!me || !me.roles.includes('ADMIN')) {
    return (
      <div className="mx-auto mt-10 max-w-lg rounded-3xl border border-slate-900/[0.07] bg-white p-8 text-center shadow-[0_24px_64px_-32px_rgb(15_23_42/0.25)]">
        <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-emerald-50 text-emerald-700"><ShieldCheck size={26} /></span>
        <h1 className="mt-3 text-lg font-semibold text-slate-900">Khu vực dành cho quản trị viên</h1>
        <p className="mt-1 text-sm text-slate-500">
          {me ? 'Bạn không có quyền truy cập chức năng này. Hãy đăng xuất rồi đăng nhập bằng tài khoản quản trị.' : 'Đăng nhập bằng tài khoản quản trị để tiếp tục.'}
        </p>
        <div className="mt-4 flex justify-center">
          <DevAccountSwitcher />
        </div>
        <DevAccountError error={error} />
      </div>
    )
  }
  return children
}

export default function AdminLayout() {
  const [menuOpen, setMenuOpen] = useState(false)
  const counts = usePendingCounts()
  const { me } = useDevAccount()
  const isAdmin = Boolean(me?.roles?.includes('ADMIN'))
  const location = useLocation()

  return (
    <div className="b-app b-canvas min-h-screen lg:pl-64">
      <aside className="b-scroll-dark fixed inset-y-0 left-0 z-40 hidden w-64 overflow-y-auto bg-emerald-950 lg:block">
        <div className="px-5 pb-4 pt-5"><Brand /></div>
        <Sidebar counts={counts} />
      </aside>

      {menuOpen && (
        <div className="b-fade fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-[2px] lg:hidden" onClick={() => setMenuOpen(false)}>
          <aside className="b-scroll-dark h-full w-72 max-w-[85vw] overflow-y-auto bg-emerald-950 shadow-2xl" onClick={(event) => event.stopPropagation()}>
            <div className="flex items-center justify-between px-5 pb-4 pt-5">
              <Brand />
              <button type="button" onClick={() => setMenuOpen(false)} className="rounded-full p-1.5 text-white/70 hover:bg-white/10 hover:text-white" aria-label="Đóng menu">
                <X size={20} />
              </button>
            </div>
            <div className="mx-3 mb-3 rounded-xl bg-white p-3 md:hidden">
              <DevAccountSwitcher compact />
            </div>
            <Sidebar counts={counts} onNavigate={() => setMenuOpen(false)} />
          </aside>
        </div>
      )}

      <header className="sticky top-0 z-30 border-b border-slate-900/[0.06] bg-[#f5f6f3]/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-[1360px] items-center gap-3 px-4 sm:px-6 lg:px-8">
          <button
            type="button"
            className="grid size-10 shrink-0 place-items-center rounded-xl border border-slate-200 bg-white lg:hidden"
            onClick={() => setMenuOpen(true)}
            aria-label="Mở menu quản trị"
          >
            <Menu size={18} />
          </button>
          <div className="min-w-0 flex-1">{isAdmin && <QuickSearch />}</div>
          <div className="hidden shrink-0 md:block">
            <DevAccountSwitcher compact />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1360px] px-4 pb-24 pt-7 sm:px-6 lg:px-8">
        <AccessGate>
          {/* Mở lại trang khi đổi từ khóa tìm nhanh (?q=) để bộ lọc nhận từ khóa mới. */}
          <Outlet key={`${location.pathname}?${new URLSearchParams(location.search).get('q') || ''}`} />
        </AccessGate>
      </main>
    </div>
  )
}
