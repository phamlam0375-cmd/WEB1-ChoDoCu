import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { toast } from 'react-toastify'
import { MessageCircleQuestion } from 'lucide-react'
import { Card, ErrorState, Loading, PageHeader, Pagination } from '../../components/admin/AdminUi'
import { btn, input } from '../../components/admin/styles'
import { ListingThumb } from '../../components/market/ListingGrid'
import MarketEmpty from '../../components/market/MarketEmpty'
import RoleTabs from '../../components/market/RoleTabs'
import { useApi, useMutation } from '../../hooks/useApi'
import { errorMessage } from '../../lib/api'
import { formatDateTime } from '../../lib/format'

function AnswerForm({ question, onDone }) {
  const [answer, setAnswer] = useState('')
  const { busy, run } = useMutation()
  const submit = async (event) => {
    event.preventDefault()
    try {
      const result = await run('patch', `/questions/${question.QuestionId}/answer`, { answer })
      toast.success(result.message)
      onDone()
    } catch (err) {
      toast.error(errorMessage(err))
    }
  }
  return (
    <form onSubmit={submit} className="mt-3 flex flex-col gap-2 sm:flex-row">
      <input value={answer} onChange={(event) => setAnswer(event.target.value)} maxLength={1000} className={input} placeholder="Trả lời công khai cho người mua" aria-label="Câu trả lời" />
      <button type="submit" className={`${btn.primary} shrink-0`} disabled={busy || answer.trim().length < 2}>Trả lời</button>
    </form>
  )
}

export default function QuestionsPage() {
  const [params, setParams] = useSearchParams()
  const as = params.get('as') === 'seller' ? 'seller' : 'buyer'
  const [page, setPage] = useState(1)
  const { response, data, error, loading, reload } = useApi('/questions', { as, page })
  return (
    <>
      <PageHeader title="Hỏi đáp" description="Câu hỏi và câu trả lời hiện công khai ở trang sản phẩm để người mua sau cùng tham khảo." />
      <RoleTabs value={as} buyer="Câu tôi hỏi" seller="Câu hỏi cho tôi" onChange={(value) => { setPage(1); setParams(value === 'seller' ? { as: value } : {}) }} />
      {error ? <ErrorState message={error} onRetry={reload} /> : !data ? <Loading /> : data.length ? (
        <div className={`space-y-3 transition-opacity ${loading ? 'opacity-60' : ''}`}>
          {data.map((item) => (
            <Card key={item.QuestionId} className="flex gap-4 p-4 sm:p-5">
              <ListingThumb listing={item.Listing} />
              <div className="min-w-0 flex-1 text-sm">
                <Link to={`/products/${item.ListingId}`} className="text-slate-500 hover:underline">{item.Listing?.Title || 'Sản phẩm không còn hiển thị'}</Link>
                <p className="mt-1 break-words text-base font-medium leading-6 text-slate-900">{item.Question}</p>
                <p className="mt-0.5 text-xs text-slate-500">{as === 'seller' ? `${item.AskerName}, ` : ''}{formatDateTime(item.CreatedAt)}</p>
                {item.Answer ? (
                  <p className="mt-3 whitespace-pre-wrap break-words rounded-2xl rounded-tl-md bg-emerald-50 px-4 py-3 leading-6 text-slate-800">{item.Answer}</p>
                ) : as === 'seller' ? (
                  <AnswerForm question={item} onDone={reload} />
                ) : (
                  <p className="mt-2 font-medium text-amber-800">Đang chờ người bán trả lời</p>
                )}
              </div>
            </Card>
          ))}
          {response.pagination.totalPages > 1 && <Pagination pagination={response.pagination} onPage={setPage} />}
        </div>
      ) : (
        <MarketEmpty icon={MessageCircleQuestion} title={as === 'seller' ? 'Chưa có câu hỏi nào' : 'Bạn chưa hỏi câu nào'} text={as === 'seller' ? 'Câu hỏi của người mua về sản phẩm của bạn sẽ hiện ở đây.' : 'Mở một sản phẩm và bấm Hỏi đáp để hỏi người bán.'} action={as === 'seller' ? null : undefined} />
      )}
    </>
  )
}
