// Synthetic demo data only. No real merchants, people, or payment data.
// The dataset is generated deterministically from a fixed seed so that
// renders, charts and tests are reproducible on every run.

export type TransactionStatus = 'approved' | 'declined' | 'pending'

export interface Transaction {
  id: string
  date: string // YYYY-MM-DD
  merchant: string
  category: string
  amount: number
  status: TransactionStatus
  channel: string
}

export const CATEGORIES = [
  'Groceries',
  'Travel',
  'Dining',
  'Shopping',
  'Utilities',
  'Entertainment',
] as const

const MERCHANTS: Record<string, string[]> = {
  Groceries: ['FreshMart', 'GreenGrocers', 'Daily Pantry', 'Corner Market'],
  Travel: ['SkyLine Air', 'Harbor Rail', 'Sunset Stays', 'RoadTrip Rentals'],
  Dining: ['Blue Fork', 'Noodle House', 'Cafe Alba', 'Burger Barn'],
  Shopping: ['NorthLoop Outfitters', 'Pixel Gadgets', 'Home & Hearth', 'Book Nook'],
  Utilities: ['City Power Co', 'AquaWorks', 'Connect Telecom', 'Metro Gas'],
  Entertainment: ['Starlight Cinema', 'PlayBox Games', 'River Concerts', 'Museum Pass Co'],
}

const CHANNELS = ['online', 'in-store', 'mobile']

/** Deterministic PRNG (mulberry32) so the dataset never changes between runs. */
function mulberry32(seed: number) {
  return function () {
    let t = (seed += 0x6d2b79f5)
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function pad(n: number): string {
  return String(n).padStart(2, '0')
}

export function generateTransactions(count = 120): Transaction[] {
  const rand = mulberry32(42)
  const records: Transaction[] = []
  for (let i = 0; i < count; i++) {
    const category = CATEGORIES[Math.floor(rand() * CATEGORIES.length)]
    const merchants = MERCHANTS[category]
    const merchant = merchants[Math.floor(rand() * merchants.length)]
    const day = 3 + (i % 28) // 2026-10-03 .. 2026-10-30
    const amount = Math.round((5 + rand() * 480) * 100) / 100
    const roll = rand()
    const status: TransactionStatus =
      roll < 0.72 ? 'approved' : roll < 0.88 ? 'declined' : 'pending'
    records.push({
      id: `TXN-${String(i + 1).padStart(4, '0')}`,
      date: `2026-10-${pad(day)}`,
      merchant,
      category,
      amount,
      status,
      channel: CHANNELS[Math.floor(rand() * CHANNELS.length)],
    })
  }
  return records
}

export interface Aggregates {
  count: number
  totalVolume: number
  approvalRate: number
  averageAmount: number
  topCategory: string
  topCategoryVolume: number
  largest: Transaction | null
}

export function computeAggregates(transactions: Transaction[]): Aggregates {
  const count = transactions.length
  const totalVolume = transactions.reduce((sum, t) => sum + t.amount, 0)
  const approved = transactions.filter((t) => t.status === 'approved').length
  const byCategory = new Map<string, number>()
  for (const t of transactions) {
    byCategory.set(t.category, (byCategory.get(t.category) ?? 0) + t.amount)
  }
  let topCategory = '—'
  let topCategoryVolume = 0
  for (const [category, volume] of byCategory) {
    if (volume > topCategoryVolume) {
      topCategory = category
      topCategoryVolume = volume
    }
  }
  const largest = transactions.reduce<Transaction | null>(
    (max, t) => (max === null || t.amount > max.amount ? t : max),
    null,
  )
  return {
    count,
    totalVolume: Math.round(totalVolume * 100) / 100,
    approvalRate: count === 0 ? 0 : approved / count,
    averageAmount: count === 0 ? 0 : Math.round((totalVolume / count) * 100) / 100,
    topCategory,
    topCategoryVolume: Math.round(topCategoryVolume * 100) / 100,
    largest,
  }
}
