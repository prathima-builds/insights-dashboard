import type { Aggregates } from '../data/transactions'

export interface SummaryInput {
  prompt: string
  aggregates: Aggregates
}

export interface SummaryOutput {
  text: string
  model: string
}

/**
 * Pluggable LLM provider interface. Swap MockProvider for a real provider
 * implementation that reads its API key from an environment variable — never
 * commit keys. The UI and tests only ever depend on this interface.
 */
export interface LLMProvider {
  readonly name: string
  summarise(input: SummaryInput): Promise<SummaryOutput>
}

export function routeModel(promptLength: number, task = 'summarise'): string {
  if (task !== 'summarise') return 'mock-general'
  return promptLength < 300 ? 'mock-summary-small' : 'mock-summary-large'
}

function money(n: number): string {
  return `$${n.toLocaleString('en-US', { maximumFractionDigits: 2, minimumFractionDigits: 2 })}`
}

/**
 * Deterministic offline mock. It summarises only the aggregates computed
 * from the synthetic dataset — it never calls a network API and never
 * sees unmasked prompt text (the panel masks before calling it).
 */
export class MockProvider implements LLMProvider {
  readonly name = 'mock'

  async summarise(input: SummaryInput): Promise<SummaryOutput> {
    const a = input.aggregates
    const topShare =
      a.totalVolume === 0 ? 0 : (a.topCategoryVolume / a.totalVolume) * 100
    const largest = a.largest
      ? `Largest transaction: ${money(a.largest.amount)} at ${a.largest.merchant} (${a.largest.date}).`
      : 'No transactions in the current filter.'
    const text =
      `Summary of ${a.count} transactions totalling ${money(a.totalVolume)}. ` +
      `Top category: ${a.topCategory} (${money(a.topCategoryVolume)}, ${topShare.toFixed(1)}% of volume). ` +
      `Approval rate: ${(a.approvalRate * 100).toFixed(1)}%. ` +
      `Average amount: ${money(a.averageAmount)}. ${largest}`
    return { text, model: routeModel(input.prompt.length) }
  }
}

/** Exact-prompt cache: identical masked prompts return the cached result. */
export class PromptCache {
  private store = new Map<string, SummaryOutput>()

  get(key: string): SummaryOutput | undefined {
    return this.store.get(key)
  }

  set(key: string, value: SummaryOutput): void {
    this.store.set(key, value)
  }

  has(key: string): boolean {
    return this.store.has(key)
  }

  get size(): number {
    return this.store.size
  }
}
