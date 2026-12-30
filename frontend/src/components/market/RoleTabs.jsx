// Chuyển giữa góc nhìn người mua và người bán.
export default function RoleTabs({ value, onChange, buyer = 'Tôi mua', seller = 'Tôi bán' }) {
  return (
    <div className="mb-5 flex w-fit gap-1 rounded-xl bg-slate-900/[0.05] p-1" role="tablist">
      {[['buyer', buyer], ['seller', seller]].map(([key, label]) => (
        <button
          key={key}
          type="button"
          role="tab"
          aria-selected={value === key}
          onClick={() => onChange(key)}
          className={`rounded-lg px-4 py-1.5 text-sm font-medium transition ${value === key ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}
        >
          {label}
        </button>
      ))}
    </div>
  )
}
