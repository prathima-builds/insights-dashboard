import { describe, expect, it } from 'vitest'
import { MockProvider, PromptCache, routeModel } from './provider'
import { computeAggregates, generateTransactions } from '../data/transactions'

describe('MockProvider', () => {
  it('summarises aggregates deterministically', async () => {
    const provider = new MockProvider()
    const transactions = generateTransactions()
    const aggregates = computeAggregates(transactions)
    const first = await provider.summarise({ prompt: 'Summarise', aggregates })
    const second = await provider.summarise({ prompt: 'Summarise', aggregates })
    expect(first.text).toBe(second.text)
    expect(first.text).toContain(`Summary of ${aggregates.count} transactions`)
    expect(first.text).toContain(aggregates.topCategory)
    expect(first.text).toContain('Approval rate')
  })

  it('routes short prompts to the small mock model', () => {
    expect(routeModel(50)).toBe('mock-summary-small')
    expect(routeModel(500)).toBe('mock-summary-large')
  })
})

describe('PromptCache', () => {
  it('returns cached results for exact keys', () => {
    const cache = new PromptCache()
    expect(cache.has('a')).toBe(false)
    cache.set('a', { text: 'hello', model: 'mock-summary-small' })
    expect(cache.has('a')).toBe(true)
    expect(cache.get('a')?.text).toBe('hello')
    expect(cache.size).toBe(1)
  })
})
