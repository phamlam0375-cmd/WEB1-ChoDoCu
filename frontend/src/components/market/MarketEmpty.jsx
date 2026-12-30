import { Link } from 'react-router-dom'
import { btn } from '../admin/styles'

// Trạng thái trống có hướng dẫn bước tiếp theo.
export default function MarketEmpty({ icon: Icon, title, text, action = { to: '/', label: 'Xem sản phẩm' } }) {
  return (
    <div className="rounded-2xl border border-dashed border-slate-300 px-6 py-16 text-center">
      <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-emerald-50 text-emerald-700">
        <Icon size={24} />
      </span>
      <p className="mt-4 text-base font-semibold text-slate-900">{title}</p>
      <p className="mx-auto mt-1 max-w-md text-sm leading-6 text-slate-600">{text}</p>
      {action && (
        <Link to={action.to} className={`${btn.primary} mt-5`}>
          {action.label}
        </Link>
      )}
    </div>
  )
}
