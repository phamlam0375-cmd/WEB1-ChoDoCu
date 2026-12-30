import { useState } from 'react'
import { toast } from 'react-toastify'
import { Pencil, Plus, Trash2 } from 'lucide-react'
import { Badge, ConfirmDialog, DataTable, Field, Modal, PageHeader, Pagination, Section, StatusBadge } from '../../components/admin/AdminUi'
import { btn, input } from '../../components/admin/styles'
import { useApi, useMutation } from '../../hooks/useApi'
import { errorMessage } from '../../lib/api'
import { formatDate, toDateInput } from '../../lib/format'
import { ANNOUNCEMENT_TONES } from '../../lib/market'

const dateValue = (value) => (value ? toDateInput(new Date(value)) : '')

function stateOf(row) {
  const now = new Date()
  if (!row.IsActive) return ['Đang tắt', 'slate']
  if (row.EndsAt && new Date(row.EndsAt) < now) return ['Đã hết hạn', 'slate']
  if (row.StartsAt && new Date(row.StartsAt) > now) return ['Chờ tới ngày', 'amber']
  return ['Đang hiện', 'green']
}

function AnnouncementForm({ row, onClose, onSaved }) {
  const [form, setForm] = useState({
    title: row?.Title || '', message: row?.Message || '', linkUrl: row?.LinkUrl || '', tone: row?.Tone || 'INFO',
    startsAt: dateValue(row?.StartsAt), endsAt: dateValue(row?.EndsAt), isActive: row ? Boolean(row.IsActive) : true,
  })
  const [error, setError] = useState('')
  const { busy, run } = useMutation()
  const set = (key) => (event) => setForm((current) => ({ ...current, [key]: event.target.value }))
  const submit = async (event) => {
    event.preventDefault()
    try {
      const result = await run(row ? 'patch' : 'post', `/admin/announcements${row ? `/${row.AnnouncementId}` : ''}`, form)
      toast.success(result.message)
      onSaved()
    } catch (err) {
      setError(errorMessage(err))
    }
  }
  return (
    <Modal
      open
      title={row ? 'Sửa thông báo' : 'Đăng thông báo mới'}
      onClose={onClose}
      footer={
        <>
          <button type="button" className={btn.secondary} onClick={onClose}>Hủy</button>
          <button type="submit" form="announcement-form" className={btn.primary} disabled={busy}>{row ? 'Lưu' : 'Đăng thông báo'}</button>
        </>
      }
    >
      <form id="announcement-form" onSubmit={submit} className="space-y-4" noValidate>
        {error && <p className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">{error}</p>}
        <Field label="Tiêu đề *"><input value={form.title} onChange={set('title')} maxLength={120} className={input} placeholder="Ví dụ: Bảo trì hệ thống" /></Field>
        <Field label="Nội dung *" hint={`${form.message.length}/500`}><textarea rows={3} value={form.message} onChange={set('message')} maxLength={500} className={input} /></Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Kiểu">
            <select value={form.tone} onChange={set('tone')} className={input}>
              {Object.entries(ANNOUNCEMENT_TONES).map(([value, item]) => <option key={value} value={value}>{item.label}</option>)}
            </select>
          </Field>
          <Field label="Đường dẫn (không bắt buộc)"><input value={form.linkUrl} onChange={set('linkUrl')} className={input} placeholder="/help hoặc https://" /></Field>
          <Field label="Hiện từ ngày" hint="Để trống là hiện ngay"><input type="date" value={form.startsAt} onChange={set('startsAt')} className={input} /></Field>
          <Field label="Đến hết ngày" hint="Để trống là không hết hạn"><input type="date" value={form.endsAt} min={form.startsAt || undefined} onChange={set('endsAt')} className={input} /></Field>
        </div>
        <label className="flex items-center gap-2 text-sm text-slate-700">
          <input type="checkbox" className="size-4 accent-emerald-700" checked={form.isActive} onChange={(event) => setForm((current) => ({ ...current, isActive: event.target.checked }))} /> Bật thông báo này
        </label>
      </form>
    </Modal>
  )
}

export default function AdminAnnouncementsPage() {
  const [page, setPage] = useState(1)
  const { response, loading, error, reload } = useApi('/admin/announcements', { page })
  const { busy, run } = useMutation()
  const [editing, setEditing] = useState(null)
  const [deleting, setDeleting] = useState(null)

  const remove = async () => {
    try {
      const result = await run('delete', `/admin/announcements/${deleting.AnnouncementId}`)
      toast.success(result.message)
      setDeleting(null)
      reload()
    } catch (err) {
      toast.error(errorMessage(err))
    }
  }
  const columns = [
    { key: 'Title', title: 'Thông báo', render: (row) => <div className="max-w-md"><p className="font-medium text-slate-900">{row.Title}</p><p className="line-clamp-2 text-xs leading-5 text-slate-500">{row.Message}</p></div> },
    { key: 'Tone', title: 'Kiểu', render: (row) => <StatusBadge map={ANNOUNCEMENT_TONES} value={row.Tone} /> },
    { key: 'Time', title: 'Thời gian hiện', render: (row) => `${row.StartsAt ? formatDate(row.StartsAt) : 'Ngay'} đến ${row.EndsAt ? formatDate(row.EndsAt) : 'khi tắt'}` },
    { key: 'IsActive', title: 'Trạng thái', render: (row) => { const [label, tone] = stateOf(row); return <Badge tone={tone}>{label}</Badge> } },
    {
      key: 'actions', title: '', className: 'whitespace-nowrap', render: (row) => (
        <>
          <button type="button" className={btn.ghost} onClick={() => setEditing(row)}><Pencil size={15} /> Sửa</button>
          <button type="button" className={`${btn.ghost} !text-red-700 hover:!bg-red-50`} onClick={() => setDeleting(row)}><Trash2 size={15} /> Xóa</button>
        </>
      ),
    },
  ]
  return (
    <>
      <PageHeader title="Thông báo chung" description="Dải thông báo hiện trên đầu mọi trang của người dùng. Dùng cho bảo trì, ưu đãi hoặc cảnh báo lừa đảo." actions={<button type="button" className={btn.primary} onClick={() => setEditing({})}><Plus size={16} /> Đăng thông báo</button>} />
      <Section title="Danh sách thông báo" meta={response?.pagination ? `${response.pagination.total} thông báo` : null} flush>
        <DataTable columns={columns} rows={response?.data} rowKey={(row) => row.AnnouncementId} loading={loading} error={error} onRetry={reload} empty="Chưa có thông báo nào" />
        <Pagination pagination={response?.pagination} onPage={setPage} />
      </Section>
      {editing && <AnnouncementForm row={editing.AnnouncementId ? editing : null} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); reload() }} />}
      <ConfirmDialog open={Boolean(deleting)} title="Xóa thông báo?" message={deleting && `"${deleting.Title}" sẽ bị xóa khỏi website.`} confirmText="Xóa" tone="danger" busy={busy} onConfirm={remove} onClose={() => setDeleting(null)} />
    </>
  )
}
