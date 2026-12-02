import { useRef, useState } from 'react'
import { computeAggregates, type Transaction } from '../data/transactions'
import { checkTokenBudget, estimateTokens, maskPII } from '../ai/guardrails'
import { MockProvider, PromptCache, routeModel } from '../ai/provider'
import { Button } from './Button'
import { Card } from './Card'

interface TraceEntry {
  timestamp: string
  promptVersion: string
  model: string
  tokens: number
  cached: boolean
  maskedPrompt: string
}

const PROMPT_VERSION = 'prompt-v1'

export function AiInsightsPanel({ transactions }: { transactions: Transaction[] }) {
  const [prompt, setPrompt] = useState('Summarise the filtered transactions.')
  const [summary, setSummary] = useState('')
  const [maskedPrompt, setMaskedPrompt] = useState('')
  const [tokens, setTokens] = useState(0)
  const [model, setModel] = useState('')
  const [cached, setCached] = useState(false)
  const [error, setError] = useState('')
  const [traceLog, setTraceLog] = useState<TraceEntry[]>([])
  const cacheRef = useRef(new PromptCache())
  const providerRef = useRef(new MockProvider())

  async function handleGenerate() {
    setError('')
    const { maskedText } = maskPII(prompt)
    const estimated = estimateTokens(maskedText)
    const budget = checkTokenBudget(estimated)
    setMaskedPrompt(maskedText)
    setTokens(estimated)
    if (!budget.within) {
      setError(
        `Prompt exceeds the token budget (${estimated} estimated tokens, budget ${budget.budget}). Shorten the prompt before sending.`,
      )
      setTraceLog((log) => [
        ...log,
        {
          timestamp: new Date().toISOString(),
          promptVersion: PROMPT_VERSION,
          model: routeModel(maskedText.length),
          tokens: estimated,
          cached: false,
          maskedPrompt: maskedText,
        },
      ])
      return
    }
    const aggregates = computeAggregates(transactions)
    const cacheKey = `${maskedText}::${aggregates.count}::${aggregates.totalVolume}`
    const cachedResult = cacheRef.current.get(cacheKey)
    if (cachedResult) {
      setSummary(cachedResult.text)
      setModel(cachedResult.model)
      setCached(true)
      setTraceLog((log) => [
        ...log,
        {
          timestamp: new Date().toISOString(),
          promptVersion: PROMPT_VERSION,
          model: cachedResult.model,
          tokens: estimated,
          cached: true,
          maskedPrompt: maskedText,
        },
      ])
      return
    }
    const result = await providerRef.current.summarise({
      prompt: maskedText,
      aggregates,
    })
    cacheRef.current.set(cacheKey, result)
    setSummary(result.text)
    setModel(result.model)
    setCached(false)
    setTraceLog((log) => [
      ...log,
      {
        timestamp: new Date().toISOString(),
        promptVersion: PROMPT_VERSION,
        model: result.model,
        tokens: estimated,
        cached: false,
        maskedPrompt: maskedText,
      },
    ])
  }

  return (
    <Card title="AI insights (demo — offline mock provider)">
      <p>
        The prompt is masked for PII before it is sent anywhere, and this demo
        uses a local mock provider: no network calls and no real LLM API.
      </p>
      <label>
        Ask for a summary of the filtered transactions
        <textarea
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          rows={3}
        />
      </label>
      <div className="row">
        <Button onClick={handleGenerate}>Generate summary</Button>
        <span>Estimated tokens: {tokens} / 4000 budget</span>
        {cached ? <span className="badge">cached</span> : null}
        {model ? <span>Model: {model}</span> : null}
      </div>
      {error ? (
        <p role="alert" className="error">
          {error}
        </p>
      ) : null}
      {maskedPrompt ? (
        <p>
          <strong>Masked prompt sent:</strong> {maskedPrompt}
        </p>
      ) : null}
      {summary ? <p>{summary}</p> : null}
      {traceLog.length > 0 ? (
        <div>
          <h3>Trace log</h3>
          <ul>
            {traceLog.map((entry, i) => (
              <li key={i}>
                {entry.timestamp} · {entry.promptVersion} · {entry.model} ·{' '}
                {entry.tokens} tokens · {entry.cached ? 'cached' : 'fresh'} · “
                {entry.maskedPrompt}”
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </Card>
  )
}
