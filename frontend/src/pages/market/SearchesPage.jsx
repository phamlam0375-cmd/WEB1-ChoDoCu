import { useState } from 'react'
import { toast } from 'react-toastify'
import { BellPlus, SearchX, Trash2 } from 'lucide-react'
import { Card, ErrorState, Field, Loading, PageHeader, Pagination } from '../../components/admin/AdminUi'
import { btn, input } from '../../components/admin/styles'
import ListingGrid from '../../components/market/ListingGrid'
import { useApi, useMutation } from '../../hooks/useApi'
import { errorMessage } from '../../lib/api'
import { formatMoney } from '../../lib/format'

const EMPTY = { keyword: '', categoryId: '', minPrice: '', maxPrice: '', location: '' }

const describe = (search) =>
  [
    search.Keyword && `"${search.Keyword}"`,
    search.CategoryName,
    search.MinPrice !== null && `từ ${formatMoney(search.MinPrice)}`,
    search.MaxPrice !== null && `đến ${formatMoney(search.MaxPrice)}`,
    search.Location && `tại ${search.Location}`,
  ].filter(Boolean).join(', ')

function Results({ search }) {
  const [page, setPage] = useState(1)
  const { response, data, error, reload } = useApi(`/saved-searches/${search.SavedSearchId}/listings`, { page })
  if (error) return <ErrorState message={error} onRetry={reload} />
  if (!data) return <Loading />
  if (!data.length) {
    return (
      <p className="flex items-center gap-2 py-8 text-sm text-slate-600"><SearchX size={18} /> Hiện chưa có sản phẩm phù hợp. Bạn sẽ được báo khi có tin mới.</p>
    )
  }
  return (
    <>
      <ListingGrid listings={data} />
      {response.pagination.totalPages > 1 && <Pagination pagination={response.pagination} onPage={setPage} />}
    </>
  )
}

export default function SearchesPage() {
  const { data, error, reload } = useApi('/saved-searches')
  const { data: categories } = useApi('/categories')
  const { busy, run } = useMutation()
  const [form, setForm] = useState(EMPTY)
  const [openId, setOpenId] = useState(null)
  const set = (key) => (event) => setForm((current) => ({ ...current, [key]: event.target.value }))
  const setPrice = (key) => (event) => setForm((current) => ({ ...current, [key]: event.target.value.replace(/\D/g, '').slice(0, 13) }))
  const active = data?.find((item) => item.SavedSearchId === openId) || data?.[0]

  const create = async (event) => {
    event.preventDefault()
    try {
      const result = await run('post', '/saved-searches', form)
      toast.success(result.message)
      setForm(EMPTY)
      setOpenId(result.data.SavedSearchId)
      reload()
    } catch (err) {
      toast.error(errorMessage(err))
    }
  }
  const remove = async (id) => {
    try {
      const result = await run('delete', `/saved-searches/${id}`)
      toast.success(result.message)
      reload()
    } catch (err) {
      toast.error(errorMessage(err))
    }
  }

  return (
    <>
      <PageHeader title="Tìm kiếm đã lưu" description="Lưu điều bạn đang tìm. Website báo cho bạn ngay khi có tin mới phù hợp." />
      <Card className="mb-7 p-5">
        <form onSubmit={create} className="grid items-end gap-4 sm:grid-cols-2 lg:grid-cols-[1.4fr_1.2fr_1fr_1fr_1fr_auto]">
          <Field label="Từ khóa"><input value={form.keyword} onChange={set('keyword')} maxLength={100} className={input} placeholder="Ví dụ: tai nghe Sony" /></Field>
          <Field label="Danh mục">
            <select value={form.categoryId} onChange={set('categoryId')} className={input}>
              <option value="">Mọi danh mục</option>
              {categories?.map((item) => <option key={item.CategoryId} value={item.CategoryId}>{item.CategoryName}</option>)}
            </select>
          </Field>
          <Field label="Giá từ"><input inputMode="numeric" value={form.minPrice} onChange={setPrice('minPrice')} className={input} placeholder="0" /></Field>
          <Field label="Giá đến"><input inputMode="numeric" value={form.maxPrice} onChange={setPrice('maxPrice')} className={input} placeholder="Không giới hạn" /></Field>
          <Field label="Khu vực"><input value={form.location} onChange={set('location')} maxLength={100} className={input} placeholder="Quận, tỉnh" /></Field>
          <button type="submit" className={btn.primary} disabled={busy}><BellPlus size={16} /> Lưu</button>
        </form>
      </Card>
      {error ? <ErrorState message={error} onRetry={reload} /> : !data ? <Loading /> : data.length > 0 && (
        <div className="grid items-start gap-6 lg:grid-cols-[280px_minmax(0,1fr)]">
          <ul className="space-y-2">
            {data.map((item) => {
              const selected = item.SavedSearchId === active.SavedSearchId
              return (
                <li key={item.SavedSearchId} className={`flex items-start gap-1 rounded-2xl border p-1.5 transition ${selected ? 'border-emerald-700 bg-white' : 'border-transparent bg-slate-900/[0.04] hover:bg-slate-900/[0.07]'}`}>
                  <button type="button" onClick={() => setOpenId(item.SavedSearchId)} aria-pressed={selected} className="min-w-0 flex-1 rounded-xl px-2.5 py-1.5 text-left">
                    <span className="flex items-baseline justify-between gap-2">
                      <span className="truncate text-sm font-semibold text-slate-900">{item.Name}</span>
                      <span className="b-num shrink-0 text-sm font-semibold text-emerald-700">{item.MatchCount}</span>
                    </span>
                    <span className="mt-0.5 block text-xs leading-5 text-slate-600">{describe(item)}</span>
                  </button>
                  <button type="button" disabled={busy} onClick={() => remove(item.SavedSearchId)} className="rounded-full p-2 text-slate-500 hover:bg-red-50 hover:text-red-600" aria-label={`Xóa tìm kiếm ${item.Name}`}><Trash2 size={15} /></button>
                </li>
              )
            })}
          </ul>
          <Results key={active.SavedSearchId} search={active} />
        </div>
      )}
    </>
  )
}
