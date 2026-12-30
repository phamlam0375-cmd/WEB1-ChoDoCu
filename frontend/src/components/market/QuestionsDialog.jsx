import { useState } from 'react'
import { toast } from 'react-toastify'
import { MessageCircleQuestion, Send, Trash2 } from 'lucide-react'
import { ErrorState, Loading, Modal, Pagination } from '../admin/AdminUi'
import { btn, input } from '../admin/styles'
import { useApi, useMutation } from '../../hooks/useApi'
import { errorMessage } from '../../lib/api'
import { formatDate } from '../../lib/format'

// Hỏi đáp công khai của một tin: ai cũng xem được, người bán trả lời ngay tại đây.
export default function QuestionsDialog({ context, onClose, onChanged, onLogin }) {
  const { listing, me, isOwner, isAdmin } = context
  const base = `/market/listings/${listing.ListingId}/questions`
  const [page, setPage] = useState(1)
  const { response, data, loading, error, reload } = useApi(base, { page })
  const { busy, run } = useMutation()
  const [question, setQuestion] = useState('')
  const [replying, setReplying] = useState(null)
  const [answer, setAnswer] = useState('')

  const send = async (method, url, body) => {
    try {
      const result = await run(method, url, body)
      toast.success(result.message)
      reload()
      onChanged()
      return true
    } catch (err) {
      toast.error(errorMessage(err))
      return false
    }
  }

  const ask = async (event) => {
    event.preventDefault()
    if (await send('post', base, { question })) setQuestion('')
  }
  const reply = async (event) => {
    event.preventDefault()
    if (await send('patch', `/questions/${replying}/answer`, { answer })) setReplying(null)
  }

  return (
    <Modal
      open
      title="Hỏi đáp về sản phẩm"
      onClose={onClose}
      footer={
        isOwner ? null : me ? (
          <form onSubmit={ask} className="flex w-full gap-2">
            <input value={question} onChange={(event) => setQuestion(event.target.value)} maxLength={500} className={input} placeholder="Hỏi người bán về tình trạng, bảo hành, phụ kiện" aria-label="Câu hỏi của bạn" />
            <button type="submit" className={`${btn.primary} shrink-0`} disabled={busy || question.trim().length < 5}>
              <Send size={15} /> Gửi
            </button>
          </form>
        ) : (
          <button type="button" className={btn.primary} onClick={onLogin}>Đăng nhập để hỏi</button>
        )
      }
    >
      <p className="mb-4 text-sm text-slate-600">{listing.Title}</p>
      {error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : loading && !data ? (
        <Loading />
      ) : !data?.length ? (
        <div className="py-10 text-center text-sm text-slate-500">
          <MessageCircleQuestion size={26} className="mx-auto mb-3 text-slate-400" />
          Chưa có câu hỏi nào cho sản phẩm này.
        </div>
      ) : (
        <ul className="space-y-5">
          {data.map((item) => (
            <li key={item.QuestionId} className="text-sm">
              <div className="flex items-start justify-between gap-3">
                <p className="min-w-0 break-words font-medium leading-6 text-slate-900">{item.Question}</p>
                {(item.AskerId === me || isAdmin) && (
                  <button type="button" disabled={busy} onClick={() => send('delete', `/questions/${item.QuestionId}`)} className="shrink-0 rounded-full p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600" aria-label="Xóa câu hỏi">
                    <Trash2 size={15} />
                  </button>
                )}
              </div>
              <p className="text-xs text-slate-500">{item.AskerName}, {formatDate(item.CreatedAt)}</p>
              {item.Answer && (
                <div className="mt-2 rounded-2xl rounded-tl-md bg-emerald-50 px-4 py-3">
                  <p className="text-xs font-semibold text-emerald-800">Người bán trả lời</p>
                  <p className="mt-0.5 whitespace-pre-wrap break-words leading-6 text-slate-800">{item.Answer}</p>
                </div>
              )}
              {isOwner && replying !== item.QuestionId && (
                <button type="button" className={`${btn.ghost} mt-1 !px-0`} onClick={() => { setReplying(item.QuestionId); setAnswer(item.Answer || '') }}>
                  {item.Answer ? 'Sửa trả lời' : 'Trả lời'}
                </button>
              )}
              {isOwner && replying === item.QuestionId && (
                <form onSubmit={reply} className="mt-2 space-y-2">
                  <textarea autoFocus rows={2} maxLength={1000} value={answer} onChange={(event) => setAnswer(event.target.value)} className={input} aria-label="Câu trả lời" />
                  <div className="flex justify-end gap-2">
                    <button type="button" className={btn.secondary} onClick={() => setReplying(null)}>Hủy</button>
                    <button type="submit" className={btn.primary} disabled={busy || answer.trim().length < 2}>Gửi trả lời</button>
                  </div>
                </form>
              )}
            </li>
          ))}
        </ul>
      )}
      {response?.pagination?.totalPages > 1 && <Pagination pagination={response.pagination} onPage={setPage} />}
    </Modal>
  )
}
