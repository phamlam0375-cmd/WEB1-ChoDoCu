import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { toast } from 'react-toastify'
import { BadgePercent, Ellipsis, Flag, Heart, MessageCircleQuestion, Share2, Store, UserCheck, UserPlus } from 'lucide-react'
import OfferDialog from './OfferDialog'
import QuestionsDialog from './QuestionsDialog'
import { useApi, useMutation } from '../../hooks/useApi'
import { api, errorMessage } from '../../lib/api'
import { rememberPostLoginUrl } from '../../lib/auth'
import { formatMoney } from '../../lib/format'
import { isSignedIn, OFFER_STATUS } from '../../lib/market'
import { copyText } from '../../lib/vietqr'
import { useSavedSync } from './savedSync'

const itemClass =
  'inline-flex h-11 items-center gap-2 rounded-xl px-3 text-sm font-semibold transition focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-emerald-600 disabled:opacity-50'

// Thanh tiện ích nổi ở trang sản phẩm: lưu tin, trả giá, hỏi đáp, theo dõi, chia sẻ, báo cáo.
export default function ListingDock({ listingId }) {
  const navigate = useNavigate()
  const { data: context, reload } = useApi(`/market/listings/${listingId}`)
  const { busy, run } = useMutation()
  const [dialog, setDialog] = useState(null)
  const [menuOpen, setMenuOpen] = useState(false)
  const box = useRef(null)
  const pullSaved = useSavedSync()

  // Ghi lại tin đã xem để hiện ở mục Đã xem gần đây.
  useEffect(() => {
    if (isSignedIn()) api.post(`/listing-views/${listingId}`).catch(() => {})
  }, [listingId])

  useEffect(() => {
    if (!menuOpen) return undefined
    const close = (event) => {
      if (event.key === 'Escape' || (event.type === 'mousedown' && !box.current?.contains(event.target))) setMenuOpen(false)
    }
    document.addEventListener('mousedown', close)
    document.addEventListener('keydown', close)
    return () => {
      document.removeEventListener('mousedown', close)
      document.removeEventListener('keydown', close)
    }
  }, [menuOpen])

  if (!context || String(context.listing.ListingId) !== String(listingId)) return null
  const { listing, saved, following, isOwner, offer, me } = context
  const price = Number(listing.Price)

  const login = () => {
    const returnTo = `/products/${listingId}`
    rememberPostLoginUrl(returnTo)
    navigate(`/login?returnTo=${encodeURIComponent(returnTo)}`)
  }
  const needLogin = (action) => () => (me ? action() : login())

  const toggle = async (active, url) => {
    try {
      const result = await run(active ? 'delete' : 'put', url)
      toast.success(result.message)
      reload()
      return true
    } catch (err) {
      toast.error(errorMessage(err))
      return false
    }
  }
  const toggleSaved = async () => {
    if (await toggle(saved, `/favorites/${listingId}`)) pullSaved()
  }

  const share = async () => {
    setMenuOpen(false)
    const url = `${window.location.origin}/products/${listingId}`
    if (navigator.share) {
      try {
        await navigator.share({ title: listing.Title, url })
      } catch {
        // Người dùng đóng bảng chia sẻ.
      }
      return
    }
    copyText(url)
  }

  const offerAction = () => {
    if (offer) navigate('/my/offers')
    else setDialog('offer')
  }
  const canOffer = !isOwner && (offer || (listing.Status === 'ACTIVE' && price > 1))

  return (
    <>
      <div ref={box} className="fixed bottom-5 left-4 z-40 sm:left-6">
        {menuOpen && (
          <div className="b-rise absolute bottom-full left-0 mb-2 w-60 rounded-2xl border border-slate-900/[0.07] bg-white p-1.5 shadow-[0_24px_48px_-16px_rgb(15_23_42/0.35)]">
            {!isOwner && context.store && (
              <button type="button" disabled={busy} className={`${itemClass} w-full text-slate-700 hover:bg-slate-50`} onClick={needLogin(() => toggle(following, `/follows/${listing.SellerId}`))}>
                {following ? <UserCheck size={17} className="text-emerald-700" /> : <UserPlus size={17} />} {following ? 'Đang theo dõi người bán' : 'Theo dõi người bán'}
              </button>
            )}
            {context.store && (
              <button type="button" className={`${itemClass} w-full text-slate-700 hover:bg-slate-50`} onClick={() => navigate(`/store/${listing.SellerId}`)}>
                <Store size={17} /> Xem gian hàng
              </button>
            )}
            <button type="button" className={`${itemClass} w-full text-slate-700 hover:bg-slate-50`} onClick={share}>
              <Share2 size={17} /> Chia sẻ tin
            </button>
            {!isOwner && (
              <button type="button" className={`${itemClass} w-full text-red-700 hover:bg-red-50`} onClick={() => navigate(`/reports/new?targetType=LISTING&targetId=${listingId}`)}>
                <Flag size={17} /> Báo cáo tin này
              </button>
            )}
          </div>
        )}
        <div className="flex items-center gap-0.5 rounded-2xl border border-slate-900/[0.07] bg-white/95 p-1 shadow-[0_18px_40px_-14px_rgb(15_23_42/0.4)] backdrop-blur" role="toolbar" aria-label="Tiện ích cho sản phẩm này">
          {!isOwner && (
            <button type="button" disabled={busy} aria-pressed={Boolean(saved)} aria-label={saved ? 'Bỏ lưu tin' : 'Lưu tin'} onClick={needLogin(toggleSaved)} className={`${itemClass} ${saved ? 'bg-rose-50 text-rose-700' : 'text-slate-700 hover:bg-slate-50'}`}>
              <Heart size={18} fill={saved ? 'currentColor' : 'none'} /> <span className="hidden md:inline">{saved ? 'Đã lưu' : 'Lưu tin'}</span>
            </button>
          )}
          {canOffer && (
            <button type="button" aria-label="Trả giá" onClick={needLogin(offerAction)} className={`${itemClass} bg-emerald-700 text-white hover:bg-emerald-800`}>
              <BadgePercent size={18} /> <span className="hidden md:inline">{offer ? OFFER_STATUS[offer.Status].label : 'Trả giá'}</span>
            </button>
          )}
          <button type="button" aria-label={`Hỏi đáp, ${context.questionCount} câu hỏi`} onClick={() => setDialog('questions')} className={`${itemClass} text-slate-700 hover:bg-slate-50`}>
            <MessageCircleQuestion size={18} /> <span className="hidden md:inline">Hỏi đáp</span>
            {context.questionCount > 0 && <span className="b-num text-emerald-700">{context.questionCount}</span>}
          </button>
          <button type="button" aria-label="Thêm tiện ích" aria-expanded={menuOpen} onClick={() => setMenuOpen((open) => !open)} className={`${itemClass} text-slate-700 hover:bg-slate-50`}>
            <Ellipsis size={18} />
          </button>
        </div>
      </div>

      {dialog === 'offer' && (
        <OfferDialog
          title="Trả giá sản phẩm"
          intro={`Người bán đang bán "${listing.Title}" với giá ${formatMoney(price)}. Nếu người bán đồng ý, giá được giữ trong 48 giờ để bạn đặt mua.`}
          price={price}
          min={context.minOffer}
          max={Math.ceil(price) - 1}
          withMessage
          submitText="Gửi giá đề nghị"
          request={{ method: 'post', url: `/market/listings/${listingId}/offers`, body: (amount, message) => ({ amount, message: message || undefined }) }}
          onClose={() => setDialog(null)}
          onDone={() => {
            setDialog(null)
            reload()
          }}
        />
      )}
      {dialog === 'questions' && <QuestionsDialog context={context} onClose={() => setDialog(null)} onChanged={reload} onLogin={login} />}
    </>
  )
}
