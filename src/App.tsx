import { lazy, Suspense, useEffect, useMemo } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { CATEGORIES, computeAggregates } from './data/transactions'
import {
  fetchTransactions,
  resetFilters,
  selectFilteredTransactions,
  setFilter,
  setPage,
  setSort,
  type SortKey,
} from './store/transactionsSlice'
import type { AppDispatch, RootState } from './store/store'
import { Card } from './components/Card'
import { Button } from './components/Button'
import { DataTable } from './components/DataTable'
import { BarChart, LineChart } from './components/Charts'

const AiInsightsPanel = lazy(() =>
  import('./components/AiInsightsPanel').then((m) => ({
    default: m.AiInsightsPanel,
  })),
)

const PAGE_SIZE = 10

export default function App() {
  const dispatch = useDispatch<AppDispatch>()
  const items = useSelector((s: RootState) => s.transactions.items)
  const status = useSelector((s: RootState) => s.transactions.status)
  const filters = useSelector((s: RootState) => s.transactions.filters)
  const sortKey = useSelector((s: RootState) => s.transactions.sortKey)
  const sortDirection = useSelector((s: RootState) => s.transactions.sortDirection)
  const page = useSelector((s: RootState) => s.transactions.page)
  const filtered = useSelector(selectFilteredTransactions)

  useEffect(() => {
    if (status === 'idle') dispatch(fetchTransactions())
  }, [dispatch, status])

  const aggregates = useMemo(() => computeAggregates(filtered), [filtered])

  const byCategory = useMemo(() => {
    const map = new Map<string, number>()
    for (const t of filtered) {
      map.set(t.category, (map.get(t.category) ?? 0) + t.amount)
    }
    return CATEGORIES.map((c) => ({
      label: c,
      value: Math.round((map.get(c) ?? 0) * 100) / 100,
    }))
  }, [filtered])

  const byDay = useMemo(() => {
    const map = new Map<string, number>()
    for (const t of filtered) {
      map.set(t.date, (map.get(t.date) ?? 0) + t.amount)
    }
    return [...map.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([label, value]) => ({ label, value: Math.round(value * 100) / 100 }))
  }, [filtered])

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const pageRows = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)

  function handleSort(key: SortKey) {
    const direction =
      sortKey === key && sortDirection === 'asc' ? 'desc' : 'asc'
    dispatch(setSort({ key, direction }))
  }

  return (
    <main className="layout">
      <header>
        <h1>Insights Dashboard</h1>
        <p>
          Portfolio demo — all data is synthetic and generated in code. No real
          merchants, people, or payment data.
        </p>
      </header>

      {status === 'loading' ? <p>Loading demo data…</p> : null}
      {status === 'failed' ? <p role="alert">Failed to load demo data.</p> : null}

      <div className="grid">
        <Card title="Total volume">
          <p className="stat">${aggregates.totalVolume.toFixed(2)}</p>
        </Card>
        <Card title="Transactions">
          <p className="stat">{aggregates.count}</p>
        </Card>
        <Card title="Approval rate">
          <p className="stat">{(aggregates.approvalRate * 100).toFixed(1)}%</p>
        </Card>
        <Card title="Average amount">
          <p className="stat">${aggregates.averageAmount.toFixed(2)}</p>
        </Card>
      </div>

      <Card title="Filters">
        <div className="row">
          <label>
            Category
            <select
              value={filters.category}
              onChange={(e) => dispatch(setFilter({ category: e.target.value }))}
            >
              <option>All</option>
              {CATEGORIES.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </label>
          <label>
            Status
            <select
              value={filters.status}
              onChange={(e) => dispatch(setFilter({ status: e.target.value }))}
            >
              <option>All</option>
              <option value="approved">approved</option>
              <option value="declined">declined</option>
              <option value="pending">pending</option>
            </select>
          </label>
          <label>
            Search merchant
            <input
              type="search"
              value={filters.search}
              onChange={(e) => dispatch(setFilter({ search: e.target.value }))}
              placeholder="e.g. FreshMart"
            />
          </label>
          <label>
            From
            <input
              type="date"
              value={filters.startDate}
              onChange={(e) => dispatch(setFilter({ startDate: e.target.value }))}
            />
          </label>
          <label>
            To
            <input
              type="date"
              value={filters.endDate}
              onChange={(e) => dispatch(setFilter({ endDate: e.target.value }))}
            />
          </label>
          <Button variant="secondary" onClick={() => dispatch(resetFilters())}>
            Reset filters
          </Button>
        </div>
      </Card>

      <div className="grid-2">
        <Card title="Volume by category">
          <BarChart data={byCategory} label="Volume by category" />
        </Card>
        <Card title="Volume by day">
          <LineChart data={byDay} label="Volume by day" />
        </Card>
      </div>

      <Card title={`Transactions (${filtered.length} of ${items.length})`}>
        <DataTable
          rows={pageRows}
          page={page}
          pageSize={PAGE_SIZE}
          totalPages={totalPages}
          onPageChange={(p) => dispatch(setPage(p))}
          onSort={handleSort}
          sortKey={sortKey}
          sortDirection={sortDirection}
        />
      </Card>

      <Suspense fallback={<p>Loading AI insights panel…</p>}>
        <AiInsightsPanel transactions={filtered} />
      </Suspense>
    </main>
  )
}
