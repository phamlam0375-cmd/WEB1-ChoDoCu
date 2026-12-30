import { useState } from 'react'
import { History, Trash2 } from 'lucide-react'
import { toast } from 'react-toastify'
import { ConfirmDialog, ErrorState, Loading, PageHeader } from '../../components/admin/AdminUi'
import { btn } from '../../components/admin/styles'
import ListingGrid from '../../components/market/ListingGrid'
import MarketEmpty from '../../components/market/MarketEmpty'
import { useApi, useMutation } from '../../hooks/useApi'
import { errorMessage } from '../../lib/api'

export default function HistoryPage() {
  const { data, error, reload } = useApi('/listing-views')
  const { busy, run } = useMutation()
  const [confirming, setConfirming] = useState(false)

  const clear = async () => {
    try {
      const result = await run('delete', '/listing-views')
      toast.success(result.message)
      setConfirming(false)
      reload()
    } catch (err) {
      toast.error(errorMessage(err))
    }
  }

  return (
    <>
      <PageHeader
        title="Đã xem gần đây"
        description="60 sản phẩm bạn mở gần nhất, chỉ mình bạn xem được."
        actions={data?.length > 0 && (
          <button type="button" className={btn.secondary} onClick={() => setConfirming(true)}>
            <Trash2 size={16} /> Xóa lịch sử
          </button>
        )}
      />
      {error ? <ErrorState message={error} onRetry={reload} /> : !data ? <Loading /> : data.length ? <ListingGrid listings={data} /> : (
        <MarketEmpty icon={History} title="Chưa có sản phẩm nào" text="Sản phẩm bạn mở xem sẽ xuất hiện ở đây để dễ tìm lại." />
      )}
      <ConfirmDialog open={confirming} title="Xóa lịch sử xem?" message="Danh sách sản phẩm đã xem sẽ bị xóa và không lấy lại được." confirmText="Xóa lịch sử" tone="danger" busy={busy} onConfirm={clear} onClose={() => setConfirming(false)} />
    </>
  )
}
