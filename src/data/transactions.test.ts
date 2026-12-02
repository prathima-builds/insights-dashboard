import { describe, expect, it } from 'vitest'
import { computeAggregates, generateTransactions } from './transactions'

describe('generateTransactions', () => {
  it('generates 120 deterministic records', () => {
    const a = generateTransactions()
    const b = generateTransactions()
    expect(a).toHaveLength(120)
    expect(a).toEqual(b)
    for (const t of a) {
      expect(t.amount).toBeGreaterThan(0)
      expect(['approved', 'declined', 'pending']).toContain(t.status)
      expect(t.date).toMatch(/^2026-10-\d{2}$/)
    }
  })
})

describe('computeAggregates', () => {
  it('computes totals from the synthetic dataset', () => {
    const aggregates = computeAggregates(generateTransactions())
    expect(aggregates.count).toBe(120)
    expect(aggregates.totalVolume).toBeGreaterThan(0)
    expect(aggregates.approvalRate).toBeGreaterThan(0)
    expect(aggregates.approvalRate).toBeLessThanOrEqual(1)
    expect(aggregates.largest).not.toBeNull()
  })

  it('handles an empty list', () => {
    const aggregates = computeAggregates([])
    expect(aggregates.count).toBe(0)
    expect(aggregates.totalVolume).toBe(0)
    expect(aggregates.largest).toBeNull()
  })
})
