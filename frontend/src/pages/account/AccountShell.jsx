import { Outlet } from 'react-router-dom'
import Header from '../../components/Header'
import DevAccountSwitcher from '../../components/DevAccountSwitcher'
import DevAccountError from '../../components/DevAccountError'
import { Loading } from '../../components/admin/AdminUi'
import { useDevAccount } from '../../hooks/useDevAccount'
import AccountNavigation from './AccountNavigation'
import MarketNavigation from '../../components/market/MarketNavigation'

// Khung cho các trang phân hệ B phía người dùng: báo cáo vi phạm, hoàn tiền, phí người bán.
export default function AccountShell({ hideNavigation = false, allowGuest = false }) {
  const { userId, me, loading, error } = useDevAccount()

  return (
    <div className="b-canvas flex min-h-screen flex-col">
      <Header savedCount={0} onShowSaved={() => {}} onUnavailable={() => {}} />
      <div className="mx-auto w-full max-w-6xl flex-1 px-4 pb-24 pt-6 sm:px-6">
        {!hideNavigation && (
          <div className="mb-7 border-b border-slate-900/[0.07] pb-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <AccountNavigation />
              <DevAccountSwitcher compact />
            </div>
            <MarketNavigation />
          </div>
        )}
        {userId && loading ? (
          <Loading />
        ) : me || allowGuest ? (
          <Outlet />
        ) : (
          <div className="mx-auto max-w-md rounded-3xl border border-slate-900/[0.07] bg-white p-8 text-center shadow-[0_24px_64px_-32px_rgb(15_23_42/0.25)]">
            <p className="font-semibold text-slate-900">Vui lòng đăng nhập</p>
            <p className="mt-1 text-sm text-slate-500">Đăng nhập bằng tài khoản của bạn để tiếp tục.</p>
            <div className="mt-4 flex justify-center">
              <DevAccountSwitcher />
            </div>
            <DevAccountError error={error} />
          </div>
        )}
      </div>
    </div>
  )
}
