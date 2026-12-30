import { useEffect, useId, useState } from 'react'
import { AlertCircle, ArrowDown, ArrowUp, ArrowUpDown, ChevronLeft, ChevronRight, Inbox, Loader2, Search, X } from 'lucide-react'
import { btn, card, input, label as labelClass, tones } from './styles'
import './admin.css'

export function PageHeader({ code, title, description, actions }) {
  return (
    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        {code && <p className="mb-1 text-xs font-semibold text-emerald-700">{code}</p>}
        <h1 className="text-balance text-2xl font-bold tracking-tight text-slate-900 sm:text-[1.75rem] sm:leading-9">{title}</h1>
        {description && <p className="mt-1.5 max-w-2xl text-sm leading-6 text-slate-600">{description}</p>}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap gap-2">{actions}</div>}
    </div>
  )
}

// Một phần của trang trong khung riêng. flush: nội dung sát viền (bảng).
// toolbar: thanh tab trạng thái và bộ lọc nằm ngay trên danh sách.
export function Section({ title, meta, actions, toolbar, children, flush = false, bodyClassName = 'px-5 pb-5 pt-1', className = '' }) {
  return (
    <section className={`${card} mb-6 overflow-hidden ${className}`}>
      {(title || actions) && (
        <header className="flex flex-wrap items-center justify-between gap-2 px-5 pb-3 pt-4">
          <h2 className="text-base font-semibold tracking-tight text-slate-900">
            {title}
            {meta && <span className="ml-2 text-sm font-normal tracking-normal text-slate-500">{meta}</span>}
          </h2>
          {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
        </header>
      )}
      {toolbar && <div className="border-b border-slate-100 px-5 pt-1">{toolbar}</div>}
      <div className={flush ? '' : bodyClassName}>{children}</div>
    </section>
  )
}

export function Card({ className = '', children }) {
  return <div className={`${card} ${className}`}>{children}</div>
}

export function Badge({ tone = 'slate', children }) {
  return (
    <span className={`inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold leading-none ${tones[tone] || tones.slate}`}>
      {children}
    </span>
  )
}

// Hiển thị trạng thái theo bảng nhãn { VALUE: { label, tone } }.
export function StatusBadge({ map, value }) {
  const item = map[value]
  return (
    <Badge tone={item?.tone}>
      <span className="mr-1.5 size-1.5 rounded-full bg-current opacity-70" aria-hidden="true" />
      {item?.label || value || '—'}
    </Badge>
  )
}

// Thanh chọn trạng thái kèm số lượng (counts từ API).
export function StatusTabs({ map, value, onChange, counts = {}, allLabel = 'Tất cả' }) {
  const items = [['', { label: allLabel }], ...Object.entries(map)]
  const total = Object.values(counts).reduce((sum, count) => sum + count, 0)
  return (
    <div className="mb-4 flex w-fit max-w-full gap-1 overflow-x-auto rounded-xl bg-slate-100/80 p-1" role="tablist">
      {items.map(([key, item]) => {
        const active = value === key
        const count = key ? counts[key] : total
        return (
          <button
            key={key || 'all'}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(key)}
            className={`flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-emerald-600 ${
              active ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {item.label}
            {count !== undefined && (
              <span className={`text-xs tabular-nums ${active ? 'font-semibold text-emerald-700' : 'text-slate-500'}`}>
                {count}
              </span>
            )}
          </button>
        )
      })}
    </div>
  )
}

export function FilterBar({ children, onReset }) {
  return (
    <div className="mb-4 flex flex-wrap items-end gap-3">
      {children}
      {onReset && (
        <button type="button" onClick={onReset} className={btn.ghost}>
          Xóa lọc
        </button>
      )}
    </div>
  )
}

export function Field({ label, hint, error, children, className = '' }) {
  return (
    <label className={`block ${className}`}>
      {label && <span className={labelClass}>{label}</span>}
      {children}
      {hint && !error && <span className="mt-1 block text-xs text-slate-500">{hint}</span>}
      {error && <span className="mt-1 block text-xs font-medium text-red-600">{error}</span>}
    </label>
  )
}

// Ô tìm kiếm: nhập từ khóa rồi bấm Tìm (hoặc Enter). Xóa trắng ô thì tự bỏ lọc.
export function SearchInput({ value, onChange, placeholder = 'Tìm kiếm...', className = 'w-full sm:w-80' }) {
  const [draft, setDraft] = useState(value)
  const [synced, setSynced] = useState(value)
  // Giá trị bên ngoài đổi (ví dụ bấm "Xóa lọc") thì cập nhật ô nhập theo.
  if (value !== synced) {
    setSynced(value)
    setDraft(value)
  }
  return (
    <form
      role="search"
      className={`flex ${className}`}
      onSubmit={(event) => {
        event.preventDefault()
        onChange(draft.trim())
      }}
    >
      <input
        type="search"
        value={draft}
        onChange={(event) => {
          setDraft(event.target.value)
          if (!event.target.value && value) onChange('')
        }}
        placeholder={placeholder}
        className={`${input} rounded-r-none border-r-0`}
        aria-label={placeholder}
      />
      <button type="submit" className={`${btn.secondary} rounded-l-none shadow-none`}>
        <Search size={16} /> Tìm
      </button>
    </form>
  )
}

export function Loading({ text = 'Đang tải...' }) {
  return (
    <div className="flex items-center justify-center gap-2 py-16 text-sm text-slate-500" role="status">
      <Loader2 size={18} className="animate-spin text-emerald-600" /> {text}
    </div>
  )
}

export function ErrorState({ message, onRetry }) {
  return (
    <div className="flex flex-col items-center gap-3 px-4 py-14 text-center" role="alert">
      <span className="grid size-12 place-items-center rounded-2xl bg-red-50 text-red-600"><AlertCircle size={22} /></span>
      <p className="text-sm text-slate-600">{message}</p>
      {onRetry && (
        <button type="button" className={btn.secondary} onClick={onRetry}>
          Thử lại
        </button>
      )}
    </div>
  )
}

export function EmptyState({ text = 'Không có dữ liệu phù hợp' }) {
  return (
    <div className="flex flex-col items-center gap-3 px-4 py-14 text-center text-sm text-slate-500">
      <span className="grid size-12 place-items-center rounded-2xl bg-slate-100 text-slate-400"><Inbox size={22} /></span> {text}
    </div>
  )
}

// Bảng dữ liệu: columns = [{ key, title, render(row), className }]
// Giá trị dùng để sắp xếp một ô: sortValue(row) nếu có, không thì row[key]; chuỗi số được so như số.
const sortValueOf = (column, row) => {
  const value = column.sortValue ? column.sortValue(row) : row[column.key]
  if (value === null || value === undefined || value === '') return null
  if (typeof value === 'number') return value
  const number = Number(value)
  if (typeof value === 'string' && value.trim() !== '' && Number.isFinite(number)) return number
  const time = typeof value === 'string' && /^\d{4}-\d{2}-\d{2}/.test(value) ? Date.parse(value) : NaN
  return Number.isFinite(time) ? time : String(value).toLocaleLowerCase('vi')
}

// Bảng danh sách. Cột có sortable (hoặc sortValue) bấm tiêu đề để sắp tăng → giảm → bỏ sắp xếp;
// sắp xếp trên các dòng đang hiển thị (trang hiện tại).
export function DataTable({ columns, rows, rowKey, onRowClick, loading, error, onRetry, empty }) {
  const [sort, setSort] = useState(null) // { key, dir: 'asc' | 'desc' }
  if (loading && !rows?.length)
    return (
      <div className="space-y-3 px-5 py-5" role="status" aria-label="Đang tải">
        {[92, 78, 86, 70, 82].map((width) => (
          <div key={width} className="b-skeleton h-9" style={{ width: `${width}%` }} />
        ))}
      </div>
    )
  if (error) return <ErrorState message={error} onRetry={onRetry} />
  if (!rows?.length) return <EmptyState text={empty} />

  const sortColumn = sort && columns.find((column) => column.key === sort.key)
  const shownRows = sortColumn
    ? [...rows].sort((a, b) => {
        const left = sortValueOf(sortColumn, a)
        const right = sortValueOf(sortColumn, b)
        if (left === right) return 0
        if (left === null) return 1
        if (right === null) return -1
        const order = left < right ? -1 : 1
        return sort.dir === 'asc' ? order : -order
      })
    : rows
  const nextSort = (key) =>
    setSort((current) => (current?.key !== key ? { key, dir: 'asc' } : current.dir === 'asc' ? { key, dir: 'desc' } : null))
  return (
    <div className={`overflow-x-auto transition-opacity ${loading ? 'opacity-60' : ''}`}>
      <table role="table" className="b-table min-w-full border-collapse text-sm">
        <thead className="bg-slate-50/80">
          <tr>
            {columns.map((column) => (
              <th
                key={column.key}
                scope="col"
                aria-sort={sort?.key === column.key ? (sort.dir === 'asc' ? 'ascending' : 'descending') : undefined}
                className={`whitespace-nowrap border-y border-slate-100 px-3 py-2.5 text-left text-xs font-semibold text-slate-500 first:pl-5 last:pr-5 ${column.className || ''}`}
              >
                {column.sortable || column.sortValue ? (
                  <button
                    type="button"
                    onClick={() => nextSort(column.key)}
                    className="inline-flex items-center gap-1 rounded hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600"
                    title="Bấm để sắp xếp"
                  >
                    {column.title}
                    {sort?.key !== column.key ? (
                      <ArrowUpDown size={12} className="text-slate-300" />
                    ) : sort.dir === 'asc' ? (
                      <ArrowUp size={13} />
                    ) : (
                      <ArrowDown size={13} />
                    )}
                  </button>
                ) : (
                  column.title
                )}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {shownRows.map((row) => (
            <tr
              key={rowKey(row)}
              role="row"
              onClick={onRowClick ? () => onRowClick(row) : undefined}
              className={`group ${onRowClick ? 'cursor-pointer transition-colors hover:bg-emerald-50/50' : ''}`}
            >
              {columns.map((column) => (
                <td
                  key={column.key}
                  role="cell"
                  data-label={typeof column.title === 'string' ? column.title : ''}
                  className={`border-b border-slate-100 px-3 py-3.5 align-middle text-slate-700 group-last:border-b-0 first:pl-5 last:pr-5 ${column.className || ''}`}
                >
                  {column.render ? column.render(row) : row[column.key]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export function Pagination({ pagination, onPage }) {
  if (!pagination || pagination.totalPages <= 1) {
    return pagination ? <p className="border-t border-slate-100 px-5 py-3 text-xs text-slate-500">{pagination.total} dòng</p> : null
  }
  const { page, totalPages, total } = pagination
  return (
    <div className="flex items-center justify-between gap-3 border-t border-slate-100 px-5 py-3 text-sm text-slate-600">
      <span className="text-xs text-slate-500">
        Trang {page}/{totalPages} · {total} dòng
      </span>
      <div className="flex gap-1">
        <button type="button" className={`${btn.secondary} !px-2.5`} disabled={page <= 1} onClick={() => onPage(page - 1)} aria-label="Trang trước">
          <ChevronLeft size={16} />
        </button>
        <button type="button" className={`${btn.secondary} !px-2.5`} disabled={page >= totalPages} onClick={() => onPage(page + 1)} aria-label="Trang sau">
          <ChevronRight size={16} />
        </button>
      </div>
    </div>
  )
}

export function Modal({ open, title, onClose, children, footer, size = 'max-w-lg' }) {
  const titleId = useId()
  useEffect(() => {
    if (!open) return undefined
    const onKey = (event) => event.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open) return null
  return (
    <div className="fixed inset-0 z-[1100] flex items-end justify-center bg-slate-950/45 p-0 backdrop-blur-[3px] b-fade sm:items-center sm:p-4" onMouseDown={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className={`flex max-h-[92vh] w-full ${size} flex-col rounded-t-3xl bg-white shadow-[0_24px_64px_-16px_rgb(15_23_42/0.35)] b-rise sm:rounded-3xl`}
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 px-6 pb-3 pt-5">
          <h2 id={titleId} className="text-lg font-semibold tracking-tight text-slate-900">
            {title}
          </h2>
          <button type="button" onClick={onClose} className="-mr-1.5 rounded-full p-1.5 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-emerald-600" aria-label="Đóng">
            <X size={18} />
          </button>
        </div>
        <div className="overflow-y-auto px-6 pb-6 pt-1">{children}</div>
        {footer && (!Array.isArray(footer) || footer.length > 0) && (
          <div className="flex flex-wrap justify-end gap-2 border-t border-slate-100 px-6 py-4">{footer}</div>
        )}
      </div>
    </div>
  )
}

// Hộp xác nhận trước khi lưu, tùy chọn bắt buộc nhập lý do.
// Chỉ mount khi mở để ô lý do luôn trống ở mỗi lần mở.
export function ConfirmDialog({ open, ...props }) {
  return open ? <ConfirmDialogBody {...props} /> : null
}

function ConfirmDialogBody({
  title,
  message,
  confirmText = 'Xác nhận',
  tone = 'primary',
  reasonLabel,
  reasonRequired = false,
  reasonMin = 1,
  reasonEmptyMessage = 'Vui lòng nhập lý do',
  reasonPresets = [],
  busy = false,
  onConfirm,
  onClose,
  children,
}) {
  const [reason, setReason] = useState('')
  const [touched, setTouched] = useState(false)

  const trimmed = reason.trim()
  const invalid = reasonRequired ? trimmed.length < reasonMin : trimmed.length > 0 && trimmed.length < reasonMin
  const submit = () => {
    setTouched(true)
    if (!invalid) onConfirm(trimmed)
  }
  // Bấm một lý do soạn sẵn: thêm vào ô lý do (bấm lại thì bỏ ra).
  const togglePreset = (text) => {
    const lines = reason.split('\n').map((line) => line.trim()).filter(Boolean)
    const next = lines.includes(text) ? lines.filter((line) => line !== text) : [...lines, text]
    setReason(next.join('\n').slice(0, 500))
  }

  return (
    <Modal
      open
      title={title}
      onClose={busy ? () => {} : onClose}
      footer={
        <>
          <button type="button" className={btn.secondary} onClick={onClose} disabled={busy}>
            Hủy
          </button>
          <button type="button" className={tone === 'danger' ? btn.danger : btn.primary} onClick={submit} disabled={busy}>
            {busy && <Loader2 size={16} className="animate-spin" />} {confirmText}
          </button>
        </>
      }
    >
      {message && <div className="text-sm text-slate-600">{message}</div>}
      {children}
      {reasonLabel && (
        <Field
          className="mt-4"
          label={`${reasonLabel}${reasonRequired ? ' *' : ''}`}
          error={touched && invalid ? (trimmed ? `Vui lòng nhập ít nhất ${reasonMin} ký tự` : reasonEmptyMessage) : null}
        >
          {reasonPresets.length > 0 && (
            <div className="mb-2 flex flex-wrap gap-1.5">
              {reasonPresets.map((preset) => {
                const active = reason.split('\n').map((line) => line.trim()).includes(preset.text)
                return (
                  <button
                    key={preset.label}
                    type="button"
                    title={preset.text}
                    onClick={() => togglePreset(preset.text)}
                    className={`rounded-full border px-2.5 py-1 text-xs font-medium transition ${active ? 'border-emerald-600 bg-emerald-50 text-emerald-800' : 'border-slate-200 text-slate-600 hover:border-slate-400 hover:bg-slate-50'}`}
                  >
                    {preset.label}
                  </button>
                )
              })}
            </div>
          )}
          <textarea rows={reasonPresets.length ? 4 : 3} value={reason} onChange={(event) => setReason(event.target.value)} className={input} maxLength={500} />
        </Field>
      )}
    </Modal>
  )
}

// Cặp nhãn - giá trị trong trang chi tiết.
export function InfoRow({ label, children }) {
  return (
    <div className="grid grid-cols-3 gap-3 px-4 py-2.5 text-sm">
      <dt className="text-slate-500">{label}</dt>
      <dd className="col-span-2 break-words font-medium text-slate-900">{children ?? '—'}</dd>
    </div>
  )
}

// So sánh với kỳ liền trước: ▲/▼ phần trăm. goodWhenUp = false khi tăng là xấu (ví dụ hoàn tiền).
function ChangeLine({ current, previous, goodWhenUp, compareLabel }) {
  const now = Number(current || 0)
  const before = Number(previous || 0)
  let text
  let tone = 'text-slate-500'
  if (before === 0 && now === 0) text = 'Không đổi'
  else if (before === 0) {
    text = 'Mới phát sinh'
    tone = goodWhenUp ? 'text-emerald-700' : 'text-red-600'
  } else {
    const percent = ((now - before) / before) * 100
    const rounded = Math.round(Math.abs(percent) * 10) / 10
    if (rounded === 0) text = 'Không đổi'
    else {
      const up = percent > 0
      text = `${up ? '▲' : '▼'} ${rounded.toLocaleString('vi-VN')}%`
      tone = up === goodWhenUp ? 'text-emerald-700' : 'text-red-600'
    }
  }
  return (
    <p className="mt-1 text-xs">
      <span className={`font-semibold ${tone}`}>{text}</span>
      <span className="text-slate-500"> so với {compareLabel || 'kỳ trước'}</span>
    </p>
  )
}

export function StatCard({ label, value, hint, tone = 'slate', icon: Icon, compare }) {
  const iconTone = {
    green: 'bg-emerald-100 text-emerald-700',
    amber: 'bg-amber-100 text-amber-700',
    red: 'bg-red-100 text-red-700',
    blue: 'bg-sky-100 text-sky-700',
    slate: 'bg-slate-100 text-slate-600',
  }[tone]
  return (
    <Card className="p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-medium text-slate-600">{label}</p>
          <p className="b-num mt-2 truncate text-2xl font-bold text-slate-900">{value}</p>
          {compare && <ChangeLine goodWhenUp {...compare} />}
          {hint && <p className="mt-2 text-xs leading-5 text-slate-500">{hint}</p>}
        </div>
        {Icon && (
          <span className={`grid size-9 shrink-0 place-items-center rounded-xl ${iconTone}`}>
            <Icon size={18} />
          </span>
        )}
      </div>
    </Card>
  )
}
