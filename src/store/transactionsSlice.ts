import { createAsyncThunk, createSlice } from '@reduxjs/toolkit'
import type { PayloadAction } from '@reduxjs/toolkit'
import {
  generateTransactions,
  type Transaction,
  type TransactionStatus,
} from '../data/transactions'

export interface Filters {
  category: string
  status: string
  search: string
  startDate: string
  endDate: string
}

export type SortKey = 'date' | 'amount' | 'merchant'
export type SortDirection = 'asc' | 'desc'

export interface TransactionsState {
  items: Transaction[]
  status: 'idle' | 'loading' | 'succeeded' | 'failed'
  filters: Filters
  sortKey: SortKey
  sortDirection: SortDirection
  page: number
}

export const DEFAULT_FILTERS: Filters = {
  category: 'All',
  status: 'All',
  search: '',
  startDate: '',
  endDate: '',
}

const initialState: TransactionsState = {
  items: [],
  status: 'idle',
  filters: { ...DEFAULT_FILTERS },
  sortKey: 'date',
  sortDirection: 'desc',
  page: 1,
}

/** Simulates a fetch so the UI exercises a real loading state. */
export const fetchTransactions = createAsyncThunk('transactions/fetch', async () => {
  await new Promise((resolve) => setTimeout(resolve, 10))
  return generateTransactions()
})

export function applyFilters(
  items: Transaction[],
  filters: Filters,
): Transaction[] {
  const needle = filters.search.trim().toLowerCase()
  return items.filter((t) => {
    if (filters.category !== 'All' && t.category !== filters.category) return false
    if (filters.status !== 'All' && t.status !== filters.status) return false
    if (needle && !t.merchant.toLowerCase().includes(needle)) return false
    if (filters.startDate && t.date < filters.startDate) return false
    if (filters.endDate && t.date > filters.endDate) return false
    return true
  })
}

export function applySort(
  items: Transaction[],
  sortKey: SortKey,
  direction: SortDirection,
): Transaction[] {
  const sorted = [...items]
  const factor = direction === 'asc' ? 1 : -1
  sorted.sort((a, b) => {
    if (sortKey === 'amount') return (a.amount - b.amount) * factor
    if (sortKey === 'merchant') return a.merchant.localeCompare(b.merchant) * factor
    return a.date.localeCompare(b.date) * factor
  })
  return sorted
}

export function selectFilteredTransactions(state: {
  transactions: TransactionsState
}): Transaction[] {
  const { items, filters, sortKey, sortDirection } = state.transactions
  return applySort(applyFilters(items, filters), sortKey, sortDirection)
}

const transactionsSlice = createSlice({
  name: 'transactions',
  initialState,
  reducers: {
    setFilter(state, action: PayloadAction<Partial<Filters>>) {
      state.filters = { ...state.filters, ...action.payload }
      state.page = 1
    },
    resetFilters(state) {
      state.filters = { ...DEFAULT_FILTERS }
      state.page = 1
    },
    setSort(
      state,
      action: PayloadAction<{ key: SortKey; direction: SortDirection }>,
    ) {
      state.sortKey = action.payload.key
      state.sortDirection = action.payload.direction
    },
    setPage(state, action: PayloadAction<number>) {
      state.page = action.payload
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchTransactions.pending, (state) => {
        state.status = 'loading'
      })
      .addCase(fetchTransactions.fulfilled, (state, action) => {
        state.status = 'succeeded'
        state.items = action.payload
      })
      .addCase(fetchTransactions.rejected, (state) => {
        state.status = 'failed'
      })
  },
})

export const { setFilter, resetFilters, setSort, setPage } = transactionsSlice.actions
export default transactionsSlice.reducer
export type { TransactionStatus }
