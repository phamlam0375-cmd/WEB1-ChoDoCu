import { Link } from 'react-router-dom'
import { toast } from 'react-toastify'
import { Store } from 'lucide-react'
import { Card, ErrorState, Loading, PageHeader } from '../../components/admin/AdminUi'
import { btn } from '../../components/admin/styles'
import UserAvatar from '../../components/UserAvatar'
import ListingGrid from '../../components/market/ListingGrid'
import MarketEmpty from '../../components/market/MarketEmpty'
import { useApi, useMutation } from '../../hooks/useApi'
import { errorMessage } from '../../lib/api'

export default function FollowingPage() {
  const { data, error, reload } = useApi('/follows')
  const { busy, run } = useMutation()
  const unfollow = async (sellerId) => {
    try {
      const result = await run('delete', `/follows/${sellerId}`)
      toast.success(result.message)
      reload()
    } catch (err) {
      toast.error(errorMessage(err))
    }
  }

  return (
    <>
      <PageHeader title="Người bán đang theo dõi" description="Bạn nhận thông báo mỗi khi người bán có tin mới được duyệt." />
      {error ? <ErrorState message={error} onRetry={reload} /> : !data ? <Loading /> : !data.sellers.length ? (
        <MarketEmpty icon={Store} title="Bạn chưa theo dõi ai" text="Mở gian hàng hoặc sản phẩm của người bán rồi bấm Theo dõi." />
      ) : (
        <>
          <Card className="divide-y divide-slate-100">
            {data.sellers.map((seller) => (
              <div key={seller.SellerId} className="flex items-center gap-4 px-4 py-4 sm:px-5">
                <UserAvatar user={seller} className="size-12" />
                <div className="min-w-0 flex-1">
                  <Link to={`/store/${seller.SellerId}`} className="block truncate font-semibold text-slate-900 hover:underline">{seller.StoreName || seller.FullName}</Link>
                  <p className="truncate text-sm text-slate-500">{seller.FullName}, {seller.ActiveListings} tin đang bán</p>
                </div>
                <button type="button" className={btn.secondary} disabled={busy} onClick={() => unfollow(seller.SellerId)}>Bỏ theo dõi</button>
              </div>
            ))}
          </Card>
          {data.latest.length > 0 && (
            <section className="mt-9">
              <h2 className="mb-4 text-lg font-semibold tracking-tight text-slate-900">Tin mới từ những người này</h2>
              <ListingGrid listings={data.latest} />
            </section>
          )}
        </>
      )}
    </>
  )
}
