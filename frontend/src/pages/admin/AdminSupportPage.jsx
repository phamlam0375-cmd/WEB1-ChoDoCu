import { useState } from 'react'
import { DataTable, PageHeader, Pagination, Section, StatusBadge, StatusTabs } from '../../components/admin/AdminUi'
import TicketDialog from '../../components/market/TicketDialog'
import { useApi } from '../../hooks/useApi'
import { formatDateTime } from '../../lib/format'
import { TICKET_STATUS, TICKET_TOPICS } from '../../lib/market'

export default function AdminSupportPage() {
  const [filters, setFilters] = useState({ status: '', page: 1 })
  const [selected, setSelected] = useState(null)
  const { response, loading, error, reload } = useApi('/admin/support-tickets', filters)
  const columns = [
    { key: 'TicketId', title: 'Mã', render: (row) => <span className="font-mono text-xs text-slate-500">#{row.TicketId}</span> },
    { key: 'Subject', title: 'Yêu cầu', render: (row) => <div className="max-w-md"><p className="font-medium text-slate-900">{row.Subject}</p><p className="text-xs text-slate-500">{TICKET_TOPICS[row.Topic]}</p></div> },
    { key: 'User', title: 'Người gửi', render: (row) => <div><p>{row.User?.FullName}</p><p className="text-xs text-slate-500">{row.User?.Email}</p></div> },
    { key: 'Status', title: 'Trạng thái', render: (row) => <StatusBadge map={TICKET_STATUS} value={row.Status} /> },
    { key: 'UpdatedAt', title: 'Cập nhật', sortable: true, render: (row) => formatDateTime(row.UpdatedAt), className: 'whitespace-nowrap' },
  ]
  return (
    <>
      <PageHeader title="Yêu cầu hỗ trợ" description="Câu hỏi người dùng gửi từ Trung tâm trợ giúp. Yêu cầu chờ trả lời hiện trước." />
      <Section title="Danh sách yêu cầu" meta={response?.pagination ? `${response.pagination.total} kết quả` : null} flush toolbar={<StatusTabs map={TICKET_STATUS} value={filters.status} onChange={(status) => setFilters({ status, page: 1 })} counts={response?.counts} />}>
        <DataTable columns={columns} rows={response?.data} rowKey={(row) => row.TicketId} onRowClick={(row) => setSelected(row.TicketId)} loading={loading} error={error} onRetry={reload} empty="Chưa có yêu cầu hỗ trợ nào" />
        <Pagination pagination={response?.pagination} onPage={(page) => setFilters((current) => ({ ...current, page }))} />
      </Section>
      {selected && <TicketDialog id={selected} admin onClose={() => setSelected(null)} onChanged={reload} />}
    </>
  )
}
