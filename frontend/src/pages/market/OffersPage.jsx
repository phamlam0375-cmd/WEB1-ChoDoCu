import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { toast } from 'react-toastify'
import { ArrowRight, BadgePercent } from 'lucide-react'
import { Card, ConfirmDialog, ErrorState, Loading, PageHeader, Pagination, StatusBadge } from '../../components/admin/AdminUi'
import { btn } from '../../components/admin/styles'
import { ListingThumb } from '../../components/market/ListingGrid'
import MarketEmpty from '../../components/market/MarketEmpty'
import OfferDialog from '../../components/market/OfferDialog'
import RoleTabs from '../../components/market/RoleTabs'
import { useApi, useMutation } from '../../hooks/useApi'
import { errorMessage } from '../../lib/api'
import { formatMoney } from '../../lib/format'
import { OFFER_STATUS, timeLeft } from '../../lib/market'

const CONFIRMS = {
  ACCEPT: { title: 'Đồng ý giá này?', text: (offer) => `Giá bán của tin đổi thành ${formatMoney(offer.Amount)} trong 48 giờ để người mua đặt hàng. Trong thời gian này người khác cũng mua được với giá đó. Hết hạn mà chưa bán, giá cũ tự trở lại.`, button: 'Đồng ý giá' },
  REJECT: { title: 'Từ chối giá này?', text: (offer) => `Người mua sẽ được báo rằng giá ${formatMoney(offer.Amount)} không được chấp nhận.`, button: 'Từ chối', tone: 'danger' },
  ACCEPT_COUNTER: { title: 'Đồng ý giá người bán báo lại?', text: (offer) => `Giá được chốt ở ${formatMoney(offer.CounterAmount)} trong 48 giờ. Hãy đặt mua sớm vì người khác cũng có thể mua với giá này.`, button: 'Đồng ý giá' },
  REJECT_COUNTER: { title: 'Từ chối giá báo lại?', text: () => 'Bạn vẫn có thể gửi một giá khác sau đó.', button: 'Từ chối', tone: 'danger' },
  WITHDRAW: { title: 'Rút đề nghị giá?', text: () => 'Người bán sẽ không trả lời được đề nghị này nữa.', button: 'Rút đề nghị', tone: 'danger' },
}

function OfferCard({ offer, asSeller, onAction }) {
  const live = ['PENDING', 'COUNTERED', 'ACCEPTED'].includes(offer.Status) && new Date(offer.ExpiresAt) > new Date()
  const canBuy = !asSeller && offer.Status === 'ACCEPTED' && live && offer.Listing?.Status === 'ACTIVE'
  const button = (action, label, style = btn.secondary) => (
    <button type="button" className={style} onClick={() => onAction(action, offer)}>{label}</button>
  )
  return (
    <Card className="p-4 sm:p-5">
      <div className="flex gap-4">
        <ListingThumb listing={offer.Listing} className="size-20 sm:size-24" />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <Link to={`/products/${offer.ListingId}`} className="min-w-0 font-semibold text-slate-900 hover:underline">{offer.Listing?.Title || 'Sản phẩm không còn hiển thị'}</Link>
            <StatusBadge map={asSeller ? { ...OFFER_STATUS, PENDING: { label: 'Chờ bạn trả lời', tone: 'amber' }, COUNTERED: { label: 'Đã báo giá lại', tone: 'blue' } } : OFFER_STATUS} value={offer.Status} />
          </div>
          <p className="mt-0.5 text-sm text-slate-500">{asSeller ? 'Người mua' : 'Người bán'} {offer.PartnerName}{live && `, ${timeLeft(offer.ExpiresAt)}`}</p>
          <div className="b-num mt-3 flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className="text-sm text-slate-500 line-through">{formatMoney(offer.OriginalPrice)}</span>
            <ArrowRight size={14} className="text-slate-400" />
            <span className={`text-xl font-bold ${offer.CounterAmount || offer.AgreedAmount ? 'text-slate-400' : 'text-slate-900'}`}>{formatMoney(offer.Amount)}</span>
            {offer.CounterAmount && (
              <>
                <ArrowRight size={14} className="text-slate-400" />
                <span className="text-xl font-bold text-slate-900">{formatMoney(offer.CounterAmount)}</span>
              </>
            )}
            {!offer.CounterAmount && offer.AgreedAmount && <span className="text-sm font-semibold text-emerald-700">Chốt {formatMoney(offer.AgreedAmount)}</span>}
          </div>
          {offer.Message && <p className="mt-2 break-words text-sm text-slate-600">"{offer.Message}"</p>}
        </div>
      </div>
      {live && (
        <div className="mt-4 flex flex-wrap justify-end gap-2 empty:hidden">
          {asSeller && offer.Status === 'PENDING' && <>{button('REJECT', 'Từ chối')}{button('COUNTER', 'Báo giá lại')}{button('ACCEPT', 'Đồng ý giá', btn.primary)}</>}
          {!asSeller && offer.Status === 'PENDING' && button('WITHDRAW', 'Rút đề nghị')}
          {!asSeller && offer.Status === 'COUNTERED' && <>{button('REJECT_COUNTER', 'Từ chối')}{button('ACCEPT_COUNTER', 'Đồng ý giá', btn.primary)}</>}
          {canBuy && <Link to={`/orders/create/${offer.ListingId}`} className={btn.primary}>Đặt mua giá {formatMoney(offer.AgreedAmount)}</Link>}
        </div>
      )}
    </Card>
  )
}

export default function OffersPage() {
  const [params, setParams] = useSearchParams()
  const as = params.get('as') === 'seller' ? 'seller' : 'buyer'
  const [page, setPage] = useState(1)
  const { response, data, error, loading, reload } = useApi('/offers', { as, page })
  const { busy, run } = useMutation()
  const [pending, setPending] = useState(null)
  const confirm = pending && CONFIRMS[pending.action]

  const submit = async () => {
    try {
      const result = await run('patch', `/offers/${pending.offer.OfferId}`, { action: pending.action })
      toast.success(result.message)
    } catch (err) {
      toast.error(errorMessage(err))
    }
    setPending(null)
    reload()
  }

  return (
    <>
      <PageHeader title="Trả giá" description="Thương lượng giá trực tiếp với người mua và người bán. Giá đã chốt được giữ trong 48 giờ." />
      <RoleTabs value={as} buyer="Giá tôi đề nghị" seller="Giá người mua gửi" onChange={(value) => { setPage(1); setParams(value === 'seller' ? { as: value } : {}) }} />
      {error ? <ErrorState message={error} onRetry={reload} /> : !data ? <Loading /> : data.length ? (
        <div className={`space-y-3 transition-opacity ${loading ? 'opacity-60' : ''}`}>
          {data.map((offer) => <OfferCard key={offer.OfferId} offer={offer} asSeller={as === 'seller'} onAction={(action, item) => setPending({ action, offer: item })} />)}
          {response.pagination.totalPages > 1 && <Pagination pagination={response.pagination} onPage={setPage} />}
        </div>
      ) : (
        <MarketEmpty icon={BadgePercent} title={as === 'seller' ? 'Chưa có ai trả giá' : 'Bạn chưa trả giá sản phẩm nào'} text={as === 'seller' ? 'Khi người mua gửi giá cho sản phẩm của bạn, đề nghị sẽ hiện ở đây.' : 'Mở một sản phẩm đang bán và bấm Trả giá để đề nghị mức giá của bạn.'} action={as === 'seller' ? null : undefined} />
      )}
      <ConfirmDialog open={Boolean(confirm)} title={confirm?.title} message={confirm?.text(pending.offer)} confirmText={confirm?.button} tone={confirm?.tone} busy={busy} onConfirm={submit} onClose={() => setPending(null)} />
      {pending?.action === 'COUNTER' && (
        <OfferDialog
          title="Báo giá lại"
          intro={`Người mua đề nghị ${formatMoney(pending.offer.Amount)}. Nhập mức giá bạn chấp nhận, nằm giữa giá này và giá đang bán.`}
          price={Number(pending.offer.Listing?.Price || pending.offer.OriginalPrice)}
          min={Math.floor(Number(pending.offer.Amount)) + 1}
          max={Math.ceil(Number(pending.offer.Listing?.Price || pending.offer.OriginalPrice)) - 1}
          submitText="Gửi giá báo lại"
          request={{ method: 'patch', url: `/offers/${pending.offer.OfferId}`, body: (counterAmount) => ({ action: 'COUNTER', counterAmount }) }}
          onClose={() => setPending(null)}
          onDone={() => { setPending(null); reload() }}
        />
      )}
    </>
  )
}
