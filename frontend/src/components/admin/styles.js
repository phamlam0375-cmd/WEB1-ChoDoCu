// Class Tailwind dùng chung cho giao diện phân hệ B (tông emerald giống trang chủ).
const focus = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600'
const button = `inline-flex items-center justify-center rounded-xl text-sm font-semibold transition active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 disabled:active:scale-100 ${focus}`

export const btn = {
  primary: `${button} gap-2 bg-emerald-700 px-4 py-2 text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.18),0_1px_2px_rgb(15_23_42/0.12)] hover:bg-emerald-800`,
  secondary: `${button} gap-2 border border-slate-200 bg-white px-4 py-2 text-slate-700 shadow-[0_1px_2px_rgb(15_23_42/0.04)] hover:border-slate-300 hover:bg-slate-50`,
  danger: `${button} gap-2 bg-red-600 px-4 py-2 text-white hover:bg-red-700`,
  ghost: `${button} gap-1.5 px-2.5 py-1.5 text-emerald-800 hover:bg-emerald-50`,
}

export const input =
  'w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder-slate-400 outline-none transition hover:border-slate-300 focus:border-emerald-600 focus:ring-3 focus:ring-emerald-600/15 disabled:bg-slate-50 disabled:text-slate-500'

export const label = 'mb-1.5 block text-xs font-semibold text-slate-600'

export const card = 'rounded-2xl border border-slate-900/[0.07] bg-white shadow-[0_1px_2px_rgb(15_23_42/0.03),0_8px_24px_-16px_rgb(15_23_42/0.12)]'

export const tones = {
  green: 'bg-emerald-50 text-emerald-800',
  red: 'bg-red-50 text-red-700',
  amber: 'bg-amber-50 text-amber-800',
  blue: 'bg-sky-50 text-sky-800',
  violet: 'bg-violet-50 text-violet-700',
  slate: 'bg-slate-100 text-slate-700',
}
