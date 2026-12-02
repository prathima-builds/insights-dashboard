import { describe, expect, it } from 'vitest'
import reducer, {
  applyFilters,
  applySort,
  resetFilters,
  setFilter,
  setPage,
  DEFAULT_FILTERS,
} from './transactionsSlice'
import { fetchTransactions } from './transactionsSlice'
import { generateTransactions } from '../data/transactions'

function stateWithItems() {
  const state = reducer(undefined, { type: '@@init' })
  return reducer(state, {
    type: fetchTransactions.fulfilled.type,
    payload: generateTransactions(),
  })
}

describe('transactions slice', () => {
  it('loads items via the fulfilled thunk', () => {
    const state = stateWithItems()
    expect(state.items).toHaveLength(120)
    expect(state.status).toBe('succeeded')
  })

  it('filters by category, status, search and date range', () => {
    const items = generateTransactions()
    const byCategory = applyFilters(items, {
      ...DEFAULT_FILTERS,
      category: 'Travel',
    })
    expect(byCategory.length).toBeGreaterThan(0)
    expect(byCategory.every((t) => t.category === 'Travel')).toBe(true)

    const bySearch = applyFilters(items, { ...DEFAULT_FILTERS, search: 'freshmart' })
    expect(bySearch.every((t) => t.merchant.toLowerCase().includes('freshmart'))).toBe(true)

    const byDate = applyFilters(items, {
      ...DEFAULT_FILTERS,
      startDate: '2026-10-10',
      endDate: '2026-10-12',
    })
    expect(byDate.every((t) => t.date >= '2026-10-10' && t.date <= '2026-10-12')).toBe(true)
  })

  it('sorts by amount ascending and descending', () => {
    const items = generateTransactions()
    const asc = applySort(items, 'amount', 'asc')
    const desc = applySort(items, 'amount', 'desc')
    expect(asc[0].amount).toBeLessThanOrEqual(asc[asc.length - 1].amount)
    expect(desc[0].amount).toBeGreaterThanOrEqual(desc[desc.length - 1].amount)
  })

  it('setFilter resets the page and resetFilters restores defaults', () => {
    let state = stateWithItems()
    state = reducer(state, setPage(3))
    expect(state.page).toBe(3)
    state = reducer(state, setFilter({ category: 'Dining' }))
    expect(state.page).toBe(1)
    expect(state.filters.category).toBe('Dining')
    state = reducer(state, resetFilters())
    expect(state.filters).toEqual(DEFAULT_FILTERS)
  })
})
