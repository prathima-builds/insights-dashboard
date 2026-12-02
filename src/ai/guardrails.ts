// Demo heuristics only — not production security controls. Patterns are
// deliberately simple so behaviour is explainable and testable offline.

export interface PiiFinding {
  type: 'email' | 'card' | 'ssn' | 'phone'
  count: number
}

export interface MaskResult {
  maskedText: string
  findings: PiiFinding[]
}

const PATTERNS: { type: PiiFinding['type']; regex: RegExp; label: string }[] = [
  { type: 'ssn', regex: /\b\d{3}-\d{2}-\d{4}\b/g, label: '[SSN]' },
  {
    type: 'email',
    regex: /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g,
    label: '[EMAIL]',
  },
  {
    type: 'card',
    regex: /\b(?:\d{4}[- ]){3}\d{4}\b|\b\d{15,16}\b/g,
    label: '[CARD]',
  },
  {
    type: 'phone',
    regex: /\b(?:\+1[-. ]?)?\(?\d{3}\)?[-. ]\d{3}[-. ]\d{4}\b/g,
    label: '[PHONE]',
  },
]

export function maskPII(text: string): MaskResult {
  const findings: PiiFinding[] = []
  let maskedText = text
  for (const { type, regex, label } of PATTERNS) {
    // Fresh regex per pass: global patterns keep lastIndex state.
    const re = new RegExp(regex.source, regex.flags)
    const matches = maskedText.match(re)
    if (matches && matches.length > 0) {
      findings.push({ type, count: matches.length })
      maskedText = maskedText.replace(new RegExp(regex.source, regex.flags), label)
    }
  }
  return { maskedText, findings }
}

/** Rough token estimate used for budgeting demos: ~4 characters per token. */
export function estimateTokens(text: string): number {
  if (text.length === 0) return 0
  return Math.ceil(text.length / 4)
}

export const DEFAULT_TOKEN_BUDGET = 4000

export interface BudgetCheck {
  tokens: number
  budget: number
  within: boolean
  overBy: number
}

export function checkTokenBudget(
  tokens: number,
  budget: number = DEFAULT_TOKEN_BUDGET,
): BudgetCheck {
  return {
    tokens,
    budget,
    within: tokens <= budget,
    overBy: Math.max(0, tokens - budget),
  }
}
