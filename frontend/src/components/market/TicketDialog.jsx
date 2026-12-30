import { useState } from 'react'
import { toast } from 'react-toastify'
import { Send } from 'lucide-react'
import { ConfirmDialog, ErrorState, Loading, Modal, StatusBadge } from '../admin/AdminUi'
import { btn, input } from '../admin/styles'
import { useApi, useMutation } from '../../hooks/useApi'
import { errorMessage } from '../../lib/api'
import { formatDateTime } from '../../lib/format'
import { TICKET_STATUS, TICKET_TOPICS } from '../../lib/market'

// Cuộc trao đổi của một yêu cầu hỗ trợ, dùng chung cho người dùng và quản trị viên.
export default function TicketDialog({ id, admin = false, onClose, onChanged }) {
  const base = `${admin ? '/admin' : ''}/support-tickets/${id}`
  const { data, error, reload } = useApi(base)
  const { busy, run } = useMutation()
  const [content, setContent] = useState('')
  const [closing, setClosing] = useState(false)

  const send = async (path, body) => {
    try {
      const result = await run('post', `${base}/${path}`, body)
      toast.success(result.message)
      setContent('')
      setClosing(false)
      reload()
      onChanged()
    } catch (err) {
      toast.error(errorMessage(err))
    }
  }

  return (
    <Modal
      open
      title={data?.Subject || 'Yêu cầu hỗ trợ'}
      onClose={onClose}
      size="max-w-2xl"
      footer={data && data.Status !== 'CLOSED' && (
        <form className="w-full space-y-3" onSubmit={(event) => { event.preventDefault(); send('messages', { content }) }}>
          <textarea rows={3} maxLength={2000} value={content} onChange={(event) => setContent(event.target.value)} className={input} placeholder={admin ? 'Trả lời người dùng' : 'Nhắn thêm cho bộ phận hỗ trợ'} aria-label="Nội dung" />
          <div className="flex justify-end gap-2">
            <button type="button" className={btn.secondary} onClick={() => setClosing(true)}>Đóng yêu cầu</button>
            <button type="submit" className={btn.primary} disabled={busy || content.trim().length < 2}><Send size={15} /> Gửi</button>
          </div>
        </form>
      )}
    >
      {error ? <ErrorState message={error} onRetry={reload} /> : !data ? <Loading /> : (
        <>
          <div className="mb-5 flex flex-wrap items-center gap-x-3 gap-y-2 text-sm text-slate-600">
            <StatusBadge map={TICKET_STATUS} value={data.Status} />
            <span>{TICKET_TOPICS[data.Topic]}</span>
            {admin && <span>{data.User?.FullName} ({data.User?.Email})</span>}
          </div>
          <ul className="space-y-4">
            {data.Messages.map((message) => {
              const staff = Boolean(message.IsStaff)
              const mine = staff === admin
              return (
                <li key={message.MessageId} className={`flex flex-col ${mine ? 'items-end' : 'items-start'}`}>
                  <p className={`max-w-[85%] whitespace-pre-wrap break-words rounded-2xl px-4 py-3 text-sm leading-6 ${mine ? 'rounded-br-md bg-emerald-800 text-white' : 'rounded-bl-md bg-slate-100 text-slate-900'}`}>{message.Content}</p>
                  <p className="mt-1 text-xs text-slate-500">{staff ? 'Bộ phận hỗ trợ' : admin ? data.User?.FullName : 'Bạn'}, {formatDateTime(message.CreatedAt)}</p>
                </li>
              )
            })}
          </ul>
        </>
      )}
      <ConfirmDialog open={closing} title="Đóng yêu cầu này?" message="Sau khi đóng, hai bên không nhắn thêm được. Nếu còn vấn đề, hãy tạo yêu cầu mới." confirmText="Đóng yêu cầu" busy={busy} onConfirm={() => send('close')} onClose={() => setClosing(false)} />
    </Modal>
  )
}
