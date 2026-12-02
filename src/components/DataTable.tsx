import type { Transaction } from '../data/transactions'
import type { SortDirection, SortKey } from '../store/transactionsSlice'
import { Badge } from './Badge'
import { Button } from './Button'

export function DataTable({
  rows,
  page,
  pageSize,
  totalPages,
  onPageChange,
  onSort,
  sortKey,
  sortDirection,
}: {
  rows: Transaction[]
  page: number
  pageSize: number
  totalPages: number
  onPageChange: (page: number) => void
  onSort: (key: SortKey) => void
  sortKey: SortKey
  sortDirection: SortDirection
}) {
  const arrow = (key: SortKey) =>
    sortKey === key ? (sortDirection === 'asc' ? ' ↑' : ' ↓') : ''
  return (
    <div>
      <table className="table">
        <thead>
          <tr>
            <th>
              <button type="button" className="th-btn" onClick={() => onSort('date')}>
                Date{arrow('date')}
              </button>
            </th>
            <th>Merchant</th>
            <th>Category</th>
            <th>
              <button type="button" className="th-btn" onClick={() => onSort('amount')}>
                Amount{arrow('amount')}
              </button>
            </th>
            <th>Status</th>
            <th>Channel</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((t) => (
            <tr key={t.id}>
              <td>{t.date}</td>
              <td>{t.merchant}</td>
              <td>{t.category}</td>
              <td>${t.amount.toFixed(2)}</td>
              <td>
                <Badge status={t.status} />
              </td>
              <td>{t.channel}</td>
            </tr>
          ))}
          {rows.length === 0 ? (
            <tr>
              <td colSpan={6}>No transactions match the current filters.</td>
            </tr>
          ) : null}
        </tbody>
      </table>
      <div className="pager">
        <Button
          variant="secondary"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
        >
          Previous
        </Button>
        <span>
          Page {page} of {Math.max(totalPages, 1)} · {pageSize} per page
        </span>
        <Button
          variant="secondary"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
        >
          Next
        </Button>
      </div>
    </div>
  )
}
