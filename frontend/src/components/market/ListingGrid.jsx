import { Link } from 'react-router-dom'
import { MapPin } from 'lucide-react'
import { StatusBadge } from '../admin/AdminUi'
import { formatMoney } from '../../lib/format'
import { LISTING_STATUS } from '../../lib/labels'
import { listingImage } from '../../lib/market'

const useFallback = (event) => {
  event.currentTarget.onerror = null
  event.currentTarget.src = '/product-placeholder.svg'
}

export function ListingThumb({ listing, className = 'size-16' }) {
  return <img src={listingImage(listing?.ImageUrl)} alt="" loading="lazy" onError={useFallback} className={`${className} shrink-0 rounded-xl bg-slate-100 object-cover`} />
}

// Lưới thẻ tin. action(listing): nút phụ ở góc ảnh (ví dụ bỏ lưu).
export default function ListingGrid({ listings, action }) {
  return (
    <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
      {listings.map((listing) => (
        <li key={listing.ListingId} className="group relative overflow-hidden rounded-2xl border border-slate-900/[0.07] bg-white transition hover:-translate-y-0.5 hover:shadow-[0_18px_36px_-20px_rgb(15_23_42/0.3)]">
          <div className="relative aspect-[4/3] overflow-hidden bg-slate-100">
            <img src={listingImage(listing.ImageUrl)} alt="" loading="lazy" onError={useFallback} className="size-full object-cover transition duration-500 group-hover:scale-[1.03]" />
            {listing.Status !== 'ACTIVE' && (
              <span className="absolute bottom-2 left-2 rounded-full bg-white"><StatusBadge map={LISTING_STATUS} value={listing.Status} /></span>
            )}
          </div>
          <div className="p-3.5">
            <p className="b-num text-lg font-bold text-slate-900">{formatMoney(listing.Price)}</p>
            <h3 className="mt-0.5 line-clamp-2 text-sm leading-5 text-slate-700">
              <Link to={`/products/${listing.ListingId}`} className="after:absolute after:inset-0 focus-visible:outline-none focus-visible:after:rounded-2xl focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-emerald-600">
                {listing.Title}
              </Link>
            </h3>
            <p className="mt-2 flex items-center gap-1 text-xs text-slate-500">
              <MapPin size={12} className="shrink-0" /> <span className="truncate">{listing.Location || 'Chưa ghi khu vực'}</span>
            </p>
          </div>
          {action && <div className="absolute right-2 top-2 z-10">{action(listing)}</div>}
        </li>
      ))}
    </ul>
  )
}
