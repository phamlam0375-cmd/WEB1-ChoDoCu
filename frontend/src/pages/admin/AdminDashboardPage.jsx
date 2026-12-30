import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowUpRight, Banknote, FileSpreadsheet, PackageCheck, RotateCcw, Table2 } from 'lucide-react'
import { ErrorState, Loading, PageHeader, Section, StatCard } from '../../components/admin/AdminUi'
import { btn, input } from '../../components/admin/styles'
import TimeSeriesChart from '../../components/admin/TimeSeriesChart'
import { useApi } from '../../hooks/useApi'
import { formatCompactMoney, formatMoney, formatNumber, toDateInput } from '../../lib/format'

const SERIES_BLUE = '#2a78d6'
const SERIES_ORANGE = '#eb6834'

const PRESETS = [
  { label: '7 ngày', days: 7 },
  { label: '30 ngày', days: 30 },
  { label: '90 ngày', days: 90 },
  { label: '12 tháng', days: 365, groupBy: 'month' },
]

// Xuất thống kê ra file Excel: tách cột bằng tab, mã UTF-16 có BOM để Excel mở đúng
// tiếng Việt và đúng cột ở mọi cài đặt vùng (dấu phân cách "," hay ";").
function exportStatistics(data) {
  const { summary, range } = data
  const periodLabel = range.groupBy === 'month' ? 'Tháng' : 'Ngày'
  const rows = [
    ['Thống kê hoạt động và doanh thu — Chợ Đồ Cũ'],
    ['Từ ngày', range.from, 'Đến ngày', range.to],
    [],
    ['Tổng hợp', 'Giá trị'],
    ['Doanh thu website (đồng)', summary.revenue],
    ['Hoa hồng đã thu (đồng)', summary.commissionCollected],
    ['Phí tin VIP (đồng)', summary.vipFees],
    ['Giá trị giao dịch (đồng)', summary.gmv],
    ['Hoa hồng phải thu (đồng)', summary.commissionDue],
    ['Hoàn tiền (đồng)', summary.refundAmount],
    ['Đơn hoàn tất', summary.completedOrders],
    ['Đơn hủy', summary.cancelledOrders],
    ['Tài khoản mới', summary.newUsers],
    ['Tin đăng mới', summary.newListings],
    [],
    [periodLabel, 'Đơn hoàn tất', 'Đơn hủy', 'Giá trị giao dịch', 'Hoa hồng phải thu', 'Hoa hồng đã thu', 'Phí VIP', 'Hoàn tiền'],
    ...data.series.map((row) => [row.period, row.completedOrders, row.cancelledOrders, row.gmv, row.commissionDue, row.commissionCollected, row.vipFees, row.refundAmount]),
    [],
    ['Người bán có giá trị giao dịch cao nhất', 'Số đơn', 'Giá trị giao dịch'],
    ...data.topSellers.map((seller) => [seller.FullName, seller.orders, seller.gmv]),
  ]
  const cell = (value) => String(value ?? '').replace(/[\t\r\n]+/g, ' ')
  const text = rows.map((row) => row.map(cell).join('\t')).join('\r\n')
  const codes = new Uint16Array(text.length + 1)
  codes[0] = 0xfeff
  for (let i = 0; i < text.length; i += 1) codes[i + 1] = text.charCodeAt(i)
  const url = URL.createObjectURL(new Blob([codes], { type: 'text/csv;charset=utf-16le' }))
  const link = document.createElement('a')
  link.href = url
  link.download = `thong-ke_${range.from}_${range.to}.csv`
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}

const rangeOf = (days) => ({ from: toDateInput(new Date(Date.now() - (days - 1) * 86400000)), to: toDateInput(new Date()) })

const QUEUES = [
  { key: 'pendingPartnerApplications', label: 'Hồ sơ đối tác chờ duyệt', to: '/admin/partner-applications' },
  { key: 'pendingListings', label: 'Tin đăng chờ duyệt', to: '/admin/listings' },
  { key: 'openReports', label: 'Báo cáo vi phạm đang mở', to: '/admin/reports' },
  { key: 'pendingRefunds', label: 'Yêu cầu hoàn tiền chờ duyệt', to: '/admin/refunds' },
  { key: 'reportedFeePayments', label: 'Khoản phí chờ đối soát', to: '/admin/fee-payments' },
  { key: 'overdueCommissions', label: 'Khoản hoa hồng quá hạn', to: '/admin/commissions' },
]

// Phần trăm thay đổi của doanh thu so với kỳ trước, viết thành câu ngắn.
function revenueChange(current, previous) {
  const now = Number(current || 0)
  const before = Number(previous || 0)
  if (now === before) return 'Không đổi'
  if (!before) return 'Mới phát sinh'
  const percent = Math.round(((now - before) / before) * 1000) / 10
  return `${percent > 0 ? 'Tăng' : 'Giảm'} ${Math.abs(percent).toLocaleString('vi-VN')}%`
}

export default function AdminDashboardPage() {
  const [range, setRange] = useState({ ...rangeOf(30), groupBy: '' })
  const [showTable, setShowTable] = useState(false)
  const { data, loading, error, reload } = useApi('/admin/statistics', range)

  const summary = data?.summary
  // Kỳ liền trước cùng độ dài để so sánh, ví dụ "17/08–15/09".
  const previous = data?.previous
  const shortDate = (key) => (key ? `${key.slice(8, 10)}/${key.slice(5, 7)}` : '')
  const compareLabel = previous ? `${shortDate(previous.from)}–${shortDate(previous.to)}` : 'kỳ trước'
  const period = data?.range.groupBy === 'month' ? 'Tháng' : 'Ngày'

  return (
    <>
      <PageHeader
        title="Thống kê hoạt động và doanh thu"
        description="Tình hình đơn hàng, hoa hồng và phí tin VIP của Chợ Đồ Cũ."
        actions={
          <button type="button" className={btn.secondary} disabled={!data} onClick={() => exportStatistics(data)}>
            <FileSpreadsheet size={16} /> Xuất Excel
          </button>
        }
      />

      <div className="mb-6 flex flex-wrap items-center gap-3">
        <div className="flex max-w-full gap-1 overflow-x-auto rounded-xl bg-slate-900/[0.05] p-1">
          {PRESETS.map((preset) => {
            const next = rangeOf(preset.days)
            const active = range.from === next.from && range.to === next.to
            return (
              <button
                key={preset.label}
                type="button"
                aria-pressed={active}
                onClick={() => setRange({ ...next, groupBy: preset.groupBy || '' })}
                className={`shrink-0 rounded-lg px-3.5 py-1.5 text-sm font-medium transition ${active ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}
              >
                {preset.label}
              </button>
            )
          })}
        </div>
        <div className="flex flex-wrap items-center gap-2 text-sm text-slate-500">
          <input type="date" aria-label="Từ ngày" value={range.from} max={range.to} onChange={(event) => setRange({ ...range, from: event.target.value })} className={`${input} !w-40`} />
          <span>đến</span>
          <input type="date" aria-label="Đến ngày" value={range.to} min={range.from} onChange={(event) => setRange({ ...range, to: event.target.value })} className={`${input} !w-40`} />
          <select aria-label="Gộp theo" value={range.groupBy} onChange={(event) => setRange({ ...range, groupBy: event.target.value })} className={`${input} !w-40`}>
            <option value="">Gộp tự động</option>
            <option value="day">Gộp theo ngày</option>
            <option value="month">Gộp theo tháng</option>
          </select>
        </div>
      </div>

      {error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : !data ? (
        <Loading />
      ) : (
        <div className={`space-y-6 transition-opacity ${loading ? 'opacity-60' : ''}`}>
          <div className="grid gap-6 xl:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
            <section className="b-tag flex flex-col p-6 sm:p-7">
              <p className="text-sm font-medium text-white/75">Doanh thu website</p>
              <p className="b-num mt-2 text-4xl font-bold sm:text-5xl">{formatMoney(summary.revenue)}</p>
              <p className="mt-2 text-sm text-white/75">
                {revenueChange(summary.revenue, previous?.revenue)} so với {compareLabel}
              </p>
              <dl className="b-tag-cut mt-auto grid grid-cols-2 gap-4 pt-5 max-xl:mt-6">
                <div>
                  <dt className="text-xs text-white/70">Hoa hồng đã thu</dt>
                  <dd className="b-num mt-1 text-lg font-semibold">{formatMoney(summary.commissionCollected)}</dd>
                </div>
                <div>
                  <dt className="text-xs text-white/70">Phí tin VIP (nạp credit)</dt>
                  <dd className="b-num mt-1 text-lg font-semibold">{formatMoney(summary.vipFees)}</dd>
                </div>
              </dl>
            </section>

            <Section title="Việc cần xử lý" className="!mb-0" bodyClassName="px-3 pb-3">
              <ul className="grid gap-x-3 sm:grid-cols-2">
                {QUEUES.map((queue) => {
                  const count = data.snapshot[queue.key]
                  return (
                    <li key={queue.key}>
                      <Link to={queue.to} className="group flex items-center gap-3 rounded-xl px-2 py-2.5 transition hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-emerald-600">
                        <span className={`b-num grid h-10 min-w-10 shrink-0 place-items-center rounded-xl px-2 text-base font-bold ${count ? (queue.key === 'overdueCommissions' ? 'bg-red-50 text-red-700' : 'bg-amber-100 text-amber-900') : 'bg-slate-100 text-slate-500'}`}>
                          {formatNumber(count)}
                        </span>
                        <span className="flex-1 text-sm leading-5 text-slate-700 group-hover:text-slate-900">{queue.label}</span>
                        <ArrowUpRight size={15} className="shrink-0 text-slate-300 transition group-hover:text-emerald-700" />
                      </Link>
                    </li>
                  )
                })}
              </ul>
            </Section>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            <StatCard
              label="Giá trị giao dịch"
              value={formatMoney(summary.gmv)}
              hint={`${formatNumber(summary.completedOrders)} đơn hoàn tất, ${formatNumber(summary.cancelledOrders)} đơn hủy`}
              tone="blue"
              icon={PackageCheck}
              compare={{ current: summary.gmv, previous: previous?.gmv, compareLabel }}
            />
            <StatCard
              label="Hoa hồng phải thu"
              value={formatMoney(summary.commissionDue)}
              hint={`Tổng còn nợ hiện tại ${formatMoney(data.snapshot.outstandingCommission)}`}
              tone="amber"
              icon={Banknote}
              compare={{ current: summary.commissionDue, previous: previous?.commissionDue, compareLabel }}
            />
            <StatCard
              label="Hoàn tiền"
              value={formatMoney(summary.refundAmount)}
              hint={`${formatNumber(summary.refundCount)} yêu cầu hoàn tất`}
              tone="red"
              icon={RotateCcw}
              compare={{ current: summary.refundAmount, previous: previous?.refundAmount, compareLabel, goodWhenUp: false }}
            />
          </div>

          <div className="grid gap-6 xl:grid-cols-2">
            <Section title="Doanh thu website" className="!mb-0" bodyClassName="px-5 pb-5">
              <p className="mb-3 text-xs text-slate-500">Hoa hồng đã xác nhận thu và phí tin VIP, theo {period.toLowerCase()}</p>
              <TimeSeriesChart
                type="bar"
                title="Doanh thu website theo thời gian"
                rows={data.series}
                series={[
                  { key: 'commissionCollected', label: 'Hoa hồng đã thu', color: SERIES_BLUE },
                  { key: 'vipFees', label: 'Phí tin VIP', color: SERIES_ORANGE },
                ]}
                formatValue={formatMoney}
                formatAxis={formatCompactMoney}
              />
            </Section>
            <Section title="Đơn hàng" className="!mb-0" bodyClassName="px-5 pb-5">
              <p className="mb-3 text-xs text-slate-500">Số đơn hoàn tất và đơn hủy, theo {period.toLowerCase()}</p>
              <TimeSeriesChart
                type="line"
                title="Số đơn hoàn tất và đơn hủy theo thời gian"
                rows={data.series}
                series={[
                  { key: 'completedOrders', label: 'Hoàn tất', color: SERIES_BLUE },
                  { key: 'cancelledOrders', label: 'Đã hủy', color: SERIES_ORANGE },
                ]}
                formatValue={formatNumber}
                integer
              />
            </Section>
          </div>

            <Section
              title={`Số liệu theo ${period.toLowerCase()}`}
              className="!mb-0"
              flush
              actions={
                <button type="button" className={btn.ghost} onClick={() => setShowTable((value) => !value)}>
                  <Table2 size={15} /> {showTable ? 'Ẩn bảng' : 'Xem bảng'}
                </button>
              }
            >
              {showTable ? (
                <div className="max-h-96 overflow-auto">
                  <table className="min-w-full text-sm">
                    <thead className="sticky top-0 bg-slate-50 text-xs text-slate-500">
                      <tr>
                        {[period, 'Đơn HT', 'Đơn hủy', 'Giá trị GD', 'HH phải thu', 'HH đã thu', 'Phí VIP', 'Hoàn tiền'].map((head) => (
                          <th key={head} className="whitespace-nowrap border-y border-slate-100 px-4 py-2.5 text-right font-semibold first:text-left">{head}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="tabular-nums [&_td]:whitespace-nowrap [&_td]:border-b [&_td]:border-slate-100">
                      {data.series.map((row) => (
                        <tr key={row.period}>
                          <td className="px-4 py-2.5">{row.period}</td>
                          <td className="px-4 py-2.5 text-right">{row.completedOrders}</td>
                          <td className="px-4 py-2.5 text-right">{row.cancelledOrders}</td>
                          <td className="px-4 py-2.5 text-right">{formatMoney(row.gmv)}</td>
                          <td className="px-4 py-2.5 text-right">{formatMoney(row.commissionDue)}</td>
                          <td className="px-4 py-2.5 text-right">{formatMoney(row.commissionCollected)}</td>
                          <td className="px-4 py-2.5 text-right">{formatMoney(row.vipFees)}</td>
                          <td className="px-4 py-2.5 text-right">{formatMoney(row.refundAmount)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="px-5 pb-5">
                  <p className="mb-3 text-sm text-slate-500">Người bán có giá trị giao dịch cao nhất</p>
                  {data.topSellers.length ? (
                    <ol className="grid gap-x-10 gap-y-4 text-sm md:grid-cols-2">
                      {data.topSellers.map((seller, index) => (
                        <li key={seller.SellerId}>
                          <div className="flex items-baseline justify-between gap-3">
                            <span className="min-w-0 truncate font-medium text-slate-900">
                              <span className="b-num mr-2 text-slate-400">{index + 1}</span>
                              {seller.FullName} <span className="font-normal text-slate-500">{seller.orders} đơn</span>
                            </span>
                            <span className="b-num shrink-0 font-semibold">{formatMoney(seller.gmv)}</span>
                          </div>
                          <div className="mt-2 h-1.5 rounded-full bg-slate-100" aria-hidden="true">
                            <div className="h-full rounded-full bg-emerald-600" style={{ width: `${Math.max(2, (Number(seller.gmv) / Math.max(1, Number(data.topSellers[0].gmv))) * 100)}%` }} />
                          </div>
                        </li>
                      ))}
                    </ol>
                  ) : (
                    <p className="text-sm text-slate-500">Chưa có đơn hoàn tất trong khoảng thời gian này.</p>
                  )}
                  <p className="mt-5 border-t border-slate-100 pt-4 text-sm text-slate-600">
                    Trong kỳ có {formatNumber(summary.newUsers)} tài khoản mới, {formatNumber(summary.newListings)} tin đăng mới và {formatNumber(summary.vipCount)} lượt đẩy VIP.
                  </p>
                </div>
              )}
            </Section>
        </div>
      )}
    </>
  )
}
