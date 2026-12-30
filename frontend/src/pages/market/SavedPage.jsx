import { Heart, HeartOff } from 'lucide-react'
import { toast } from 'react-toastify'
import { ErrorState, Loading, PageHeader } from '../../components/admin/AdminUi'
import ListingGrid from '../../components/market/ListingGrid'
import MarketEmpty from '../../components/market/MarketEmpty'
import { useSavedSync } from '../../components/market/savedSync'
import { useApi, useMutation } from '../../hooks/useApi'
import { errorMessage } from '../../lib/api'

export default function SavedPage() {
  const { data, error, reload } = useApi('/favorites')
  const { busy, run } = useMutation()
  const pullSaved = useSavedSync()

  const remove = async (listing) => {
    try {
      const result = await run('delete', `/favorites/${listing.ListingId}`)
      toast.success(result.message)
      pullSaved()
      reload()
    } catch (err) {
      toast.error(errorMessage(err))
    }
  }

  return (
    <>
      <PageHeader title="Tin đã lưu" description="Tin bạn bấm tim được giữ theo tài khoản. Khi người bán giảm giá, bạn nhận thông báo ngay trên website." />
      {error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : !data ? (
        <Loading />
      ) : data.length ? (
        <ListingGrid
          listings={data}
          action={(listing) => (
            <button type="button" disabled={busy} onClick={() => remove(listing)} className="grid size-9 place-items-center rounded-full bg-white text-rose-600 shadow-md transition hover:scale-105" aria-label={`Bỏ lưu ${listing.Title}`} title="Bỏ lưu">
              <HeartOff size={16} />
            </button>
          )}
        />
      ) : (
        <MarketEmpty icon={Heart} title="Bạn chưa lưu tin nào" text="Bấm hình trái tim ở sản phẩm bạn thích để xem lại và nhận báo giảm giá." />
      )}
    </>
  )
}
