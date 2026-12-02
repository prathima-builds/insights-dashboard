# Interview guide — Insights Dashboard

Use this file to prepare, not to read out loud. Everything below matches
the code in this repo. Be honest about what is a demo: synthetic data,
an offline mock LLM provider, and simple guardrail heuristics.

## The 60-second pitch

"I built a React + TypeScript analytics dashboard that shows transaction
data with filters, charts, and a paginated table. The interesting part is
the AI insights panel: before any prompt reaches a language model, it is
masked for PII, checked against a token budget, and cached, and every call
is written to a trace log. State lives in Redux Toolkit, the data is
synthetic and generated deterministically in code, and the AI side talks
only to a small provider interface, so a real LLM can be swapped in without
touching the UI. Tests cover the masking, budget, cache, Redux logic, and
components, and CI runs tests and the production build."

## Demo script (2 minutes)

1. `npm install`, then `npm run dev`, open the Vite URL.
2. Point out the four summary cards: total volume, count, approval rate,
   average amount. They recompute from the filtered rows only.
3. Change the category filter and the date range. Note the page resets to
   page 1 whenever a filter changes, and the charts and table update.
4. Sort the table by amount, go to page 2, then reset the filters.
5. Open the AI insights panel (it loads lazily, via `React.lazy`).
6. Type a prompt that includes a fake email, for example
   "Summarise this for ada@example.com", and generate. Show the masked
   prompt that was actually sent, the token count against the 4000 budget,
   and the summary, which only uses aggregates, never raw rows.
7. Generate the same prompt again and point out the "cached" badge.
8. Show the trace log: timestamp, prompt version, model, tokens,
   cached/fresh, and the masked prompt.

## How the data flows

1. `App.tsx` dispatches `fetchTransactions()` once, when status is `idle`.
   The thunk waits 10 ms and returns `generateTransactions()` — a simulated
   fetch, so the UI exercises a real loading state.
2. The Redux slice (`src/store/transactionsSlice.ts`) holds `items`,
   `status`, `filters`, sort key/direction, and `page`.
3. `selectFilteredTransactions` applies filters, then sorting. It is a
   plain function over state, used with `useSelector` in `App.tsx`.
4. `App.tsx` memoises aggregates, volume-by-category, and volume-by-day
   from the filtered rows, and slices page 10 rows for the table.
5. Changing a filter dispatches `setFilter`, which also resets `page` to 1.

## How the AI panel works, step by step

`src/components/AiInsightsPanel.tsx`, `handleGenerate()`:

1. Mask the prompt with `maskPII()` from `src/ai/guardrails.ts`. Emails,
   card-like numbers, SSN-like numbers, and phone numbers are replaced with
   `[EMAIL]`, `[CARD]`, `[SSN]`, `[PHONE]`. Masking happens before the
   provider is ever called, so the provider never sees unmasked text.
2. Estimate tokens as `ceil(characters / 4)` and check the 4000-token
   budget with `checkTokenBudget()`. Over budget, the panel shows an error,
   still writes a trace entry, and returns without calling the provider.
3. Compute aggregates from the currently filtered transactions with
   `computeAggregates()`. The summary is built from aggregates only —
   counts, totals, top category, approval rate, average, largest
   transaction — not from individual rows.
4. Look up the exact-prompt cache. The cache key is
   `masked prompt + aggregate count + total volume`, so a new filter that
   changes the numbers does not return a stale summary.
5. On a miss, call `provider.summarise({ prompt, aggregates })` and store
   the result. On a hit, show the cached text and mark it "cached".
6. Append a trace entry: timestamp, `prompt-v1`, model name, estimated
   tokens, cached/fresh, and the masked prompt.

## Key decisions and trade-offs

- **Redux Toolkit over local state.** Filters, sorting, and pagination are
  shared by the cards, charts, and table. One slice is the single source
  of truth, and the filter/sort helpers are pure functions, which makes
  them easy to unit-test.
- **Selector as a plain function.** `selectFilteredTransactions` does no
  memoisation itself; `App.tsx` uses `useMemo` for the derived aggregates
  and chart series instead, so re-renders stay cheap for 120 rows.
- **Hand-rolled SVG charts, no charting library.** The bar and line charts
  are simple enough that a dependency would add weight without adding
  behaviour. For a larger app, a charting library would be the better call.
- **Provider interface + mock, no real LLM.** The UI depends only on the
  `LLMProvider` interface in `src/ai/provider.ts`. `MockProvider` builds
  its summary deterministically from the aggregates, with no network calls
  and no API key. A real provider implements the same interface and reads
  its key from an environment variable at runtime; keys are never committed.
  Say this plainly in an interview: the AI integration pattern is real,
  the model call itself is mocked for an offline demo.
- **Model routing is deliberately tiny.** `routeModel()` picks
  `mock-summary-small` or `mock-summary-large` by prompt length, and
  `mock-general` for anything that is not a summary task. In production
  this would consider cost, latency, and task type.
- **Token estimate is rough.** Characters / 4 is an approximation, good
  enough for a demo budget. A real implementation would use the model's
  own tokenizer.
- **Guardrails are demo heuristics, not security controls.** The regex
  patterns catch common shapes; they do not guarantee no PII leaks and
  they do not detect prompt injection. The point to make is ordering:
  mask and budget-check before the provider call, and keep a trace.
- **Lazy-loaded panel.** The AI panel is loaded with `React.lazy` inside
  `Suspense`, so its code is split out of the main bundle and only loads
  when the dashboard renders it.
- **Deterministic synthetic data.** `generateTransactions()` uses a seeded
  generator, so the dataset is identical on every load. That makes demos
  and tests reproducible. Nothing here is real merchant, person, or
  payment data, and nothing is employer work.

## Testing

16 tests, 5 files, Vitest + Testing Library (`npm test`):

- `guardrails.test.ts` — PII masking and token budget checks.
- `provider.test.ts` — mock summariser output and prompt cache behaviour.
- `transactions.test.ts` — dataset generation and aggregates.
- `transactionsSlice.test.ts` — filter/sort logic.
- `Card.test.tsx` — component rendering.

CI (`.github/workflows/ci.yml`) runs `npm ci`, `npm test`, and
`npm run build` on Node 24.

## Likely interview questions

**"Walk me through a user action end to end."**
Filter change → `setFilter` dispatch → slice updates filters and resets
page → selector recomputes filtered + sorted rows → memoised aggregates
and chart series recompute → cards, charts, and table re-render.

**"Why Redux instead of useState?"**
The filter/sort/page state is consumed by several parts of the page. One
slice avoids prop-drilling and keeps the pure filter/sort logic testable
outside React.

**"How do you stop PII reaching the model?"**
Mask first, in the panel, before the provider call, and only send the
masked prompt plus aggregates. The trace log also records the masked
prompt, never the original.

**"What happens over the token budget?"**
The panel errors, logs the attempt in the trace, and never calls the
provider. The user shortens the prompt and retries.

**"Why is the cache key more than the prompt?"**
The same prompt over different filtered data must not return the old
numbers, so the key includes the aggregate count and total volume.

**"Is this a real LLM integration?"**
No — honestly, no. The interface, masking, budgeting, caching, routing,
and tracing are the real pattern; `MockProvider` stands in for the model
so the demo runs offline with no key. Swapping in a real provider means
implementing one interface method.

**"What would you do differently in production?"**
Real API with pagination instead of a generated dataset, the model's own
tokenizer, a server-side guardrail/PII service, persisted traces, cache
with TTL and size limits, auth, error retries, and loading/error states
for the AI call itself.

**"What was the hardest bug or decision?"**
Keeping the cache correct: keying it on prompt alone would have served
stale numbers after a filter change, so the key includes the aggregates
it summarises.

## If you want to extend it

- Add a real provider behind `LLMProvider` using an env-var key.
- Add a backend (for example Spring Boot or Node) that serves the dataset
  and enforces masking/budget server-side.
- Persist the trace log, add cache TTL, and add tests for the panel's
  over-budget path.

## Run it

```bash
npm install
npm run dev     # Vite dev server
npm test        # Vitest (run mode)
npm run build   # TypeScript + production build
```
