import { useState } from 'react'
import { toast } from 'react-toastify'
import { ChevronDown, Search, ShieldCheck } from 'lucide-react'
import { Card, Field, PageHeader, StatusBadge } from '../../components/admin/AdminUi'
import { btn, input } from '../../components/admin/styles'
import DevAccountSwitcher from '../../components/DevAccountSwitcher'
import TicketDialog from '../../components/market/TicketDialog'
import { useApi, useMutation } from '../../hooks/useApi'
import { useDevAccount } from '../../hooks/useDevAccount'
import { errorMessage } from '../../lib/api'
import { formatDateTime } from '../../lib/format'
import { TICKET_STATUS, TICKET_TOPICS } from '../../lib/market'
import { HELP_TOPICS, SAFETY_TIPS } from './helpContent'

const EMPTY = { topic: 'ORDER', subject: '', content: '' }
// Bỏ dấu để gõ "hoan tien" vẫn tìm ra "hoàn tiền".
const plain = (value) => value.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd')

function SupportPanel() {
  const { data, reload } = useApi('/support-tickets')
  const { busy, run } = useMutation()
  const [form, setForm] = useState(EMPTY)
  const [errors, setErrors] = useState({})
  const [openId, setOpenId] = useState(null)
  const set = (key) => (event) => setForm((current) => ({ ...current, [key]: event.target.value }))

  const submit = async (event) => {
    event.preventDefault()
    const next = {}
    if (form.subject.trim().length < 5) next.subject = 'Vui lòng nhập ít nhất 5 ký tự'
    if (form.content.trim().length < 10) next.content = 'Vui lòng mô tả ít nhất 10 ký tự'
    setErrors(next)
    if (Object.keys(next).length) return
    try {
      const result = await run('post', '/support-tickets', form)
      toast.success(result.message)
      setForm(EMPTY)
      reload()
    } catch (err) {
      toast.error(errorMessage(err))
    }
  }

  return (
    <>
      {data?.length > 0 && (
        <Card className="mb-5 overflow-hidden">
          <h2 className="px-5 pb-2 pt-4 text-base font-semibold tracking-tight text-slate-900">Yêu cầu của tôi</h2>
          <ul className="divide-y divide-slate-100">
            {data.map((ticket) => (
              <li key={ticket.TicketId}>
                <button type="button" onClick={() => setOpenId(ticket.TicketId)} className="flex w-full items-center justify-between gap-3 px-5 py-3 text-left transition hover:bg-slate-50">
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-medium text-slate-900">{ticket.Subject}</span>
                    <span className="text-xs text-slate-500">{formatDateTime(ticket.UpdatedAt)}</span>
                  </span>
                  <StatusBadge map={TICKET_STATUS} value={ticket.Status} />
                </button>
              </li>
            ))}
          </ul>
        </Card>
      )}
      <Card className="p-5">
        <h2 className="text-base font-semibold tracking-tight text-slate-900">Gửi yêu cầu hỗ trợ</h2>
        <p className="mb-4 mt-1 text-sm leading-6 text-slate-600">Không tìm thấy câu trả lời? Quản trị viên sẽ trả lời bạn tại đây.</p>
        <form onSubmit={submit} className="space-y-4" noValidate>
          <Field label="Chủ đề">
            <select value={form.topic} onChange={set('topic')} className={input}>
              {Object.entries(TICKET_TOPICS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </Field>
          <Field label="Tiêu đề" error={errors.subject}><input value={form.subject} onChange={set('subject')} maxLength={150} className={input} /></Field>
          <Field label="Nội dung" error={errors.content}><textarea rows={4} value={form.content} onChange={set('content')} maxLength={2000} className={input} placeholder="Ghi mã đơn hoặc mã tin nếu có" /></Field>
          <button type="submit" className={`${btn.primary} w-full`} disabled={busy}>Gửi yêu cầu</button>
        </form>
      </Card>
      {openId && <TicketDialog id={openId} onClose={() => setOpenId(null)} onChanged={reload} />}
    </>
  )
}

export default function HelpPage() {
  const { me } = useDevAccount()
  const [query, setQuery] = useState('')
  const words = plain(query).split(/\s+/).filter(Boolean)
  const topics = HELP_TOPICS
    .map((topic) => ({ ...topic, items: topic.items.filter((item) => words.every((word) => plain(item.join(' ')).includes(word))) }))
    .filter((topic) => topic.items.length)

  return (
    <>
      <PageHeader title="Trung tâm trợ giúp" description="Cách mua bán, trả giá, hoàn tiền và giữ an toàn trên Chợ Đồ Cũ." />
      <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div>
          <div className="relative mb-7">
            <Search size={18} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
            <input type="search" value={query} onChange={(event) => setQuery(event.target.value)} className={`${input} !rounded-2xl !py-3.5 !pl-11 !text-base`} placeholder="Tìm câu trả lời, ví dụ: hoàn tiền" aria-label="Tìm trong trợ giúp" />
          </div>
          {!topics.length && <p className="py-8 text-sm text-slate-600">Không có câu trả lời cho "{query}". Hãy gửi yêu cầu hỗ trợ.</p>}
          {topics.map((topic) => (
            <section key={topic.title} className="mb-8">
              <h2 className="mb-2 text-lg font-semibold tracking-tight text-slate-900">{topic.title}</h2>
              <div className="divide-y divide-slate-900/[0.08] border-y border-slate-900/[0.08]">
                {topic.items.map(([question, answer]) => (
                  <details key={question} open={words.length > 0 || undefined} className="group">
                    <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-4 text-[15px] font-medium text-slate-900 focus-visible:outline-2 focus-visible:outline-emerald-600 [&::-webkit-details-marker]:hidden">
                      {question}
                      <ChevronDown size={18} className="shrink-0 text-slate-400 transition group-open:rotate-180" />
                    </summary>
                    <p className="max-w-2xl pb-5 text-sm leading-7 text-slate-600">{answer}</p>
                  </details>
                ))}
              </div>
            </section>
          ))}
          <section className="rounded-3xl bg-emerald-950 p-6 text-white sm:p-8">
            <h2 className="flex items-center gap-2 text-lg font-semibold tracking-tight"><ShieldCheck size={20} className="text-emerald-400" /> Mua bán an toàn</h2>
            <dl className="mt-5 grid gap-x-8 gap-y-5 sm:grid-cols-2">
              {SAFETY_TIPS.map(([title, text]) => (
                <div key={title}>
                  <dt className="text-sm font-semibold">{title}</dt>
                  <dd className="mt-1 text-sm leading-6 text-white/75">{text}</dd>
                </div>
              ))}
            </dl>
          </section>
        </div>
        <aside>
          {me ? <SupportPanel /> : (
            <Card className="p-5">
              <h2 className="mb-1 text-base font-semibold tracking-tight text-slate-900">Cần hỗ trợ thêm?</h2>
              <p className="mb-4 text-sm leading-6 text-slate-600">Đăng nhập để gửi yêu cầu và xem câu trả lời.</p>
              <DevAccountSwitcher />
            </Card>
          )}
        </aside>
      </div>
    </>
  )
}
