import { describe, expect, it } from 'vitest'
import { checkTokenBudget, estimateTokens, maskPII } from '../ai/guardrails'

describe('maskPII', () => {
  it('masks email addresses', () => {
    const result = maskPII('Contact ada@example.com please')
    expect(result.maskedText).toBe('Contact [EMAIL] please')
    expect(result.findings).toContainEqual({ type: 'email', count: 1 })
  })

  it('masks card-like numbers, SSNs and phone numbers', () => {
    const result = maskPII('Card 4111 1111 1111 1111, SSN 123-45-6789, call 555-123-4567')
    expect(result.maskedText).toContain('[CARD]')
    expect(result.maskedText).toContain('[SSN]')
    expect(result.maskedText).toContain('[PHONE]')
    expect(result.maskedText).not.toContain('4111')
    expect(result.maskedText).not.toContain('123-45-6789')
  })

  it('leaves clean text unchanged with no findings', () => {
    const result = maskPII('Summarise the filtered transactions.')
    expect(result.maskedText).toBe('Summarise the filtered transactions.')
    expect(result.findings).toEqual([])
  })
})

describe('token estimation and budget', () => {
  it('estimates roughly chars/4', () => {
    expect(estimateTokens('')).toBe(0)
    expect(estimateTokens('abcd')).toBe(1)
    expect(estimateTokens('abcdefgh')).toBe(2)
  })

  it('flags prompts over budget', () => {
    expect(checkTokenBudget(100).within).toBe(true)
    const over = checkTokenBudget(4500)
    expect(over.within).toBe(false)
    expect(over.overBy).toBe(500)
  })
})
