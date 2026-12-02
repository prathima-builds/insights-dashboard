# Insights Dashboard — portfolio demo

A Vite + React + TypeScript dashboard built as a portfolio demo. It shows
Redux Toolkit state management, reusable components, hand-rolled SVG charts,
and an AI insights panel that runs entirely offline through a pluggable
provider interface.

**Demo data only.** Every transaction is generated deterministically in code
(`src/data/transactions.ts`). There are no real merchants, people, or payment
data, and nothing in this repo is employer work.

## What it demonstrates

- **React + TypeScript + Redux Toolkit** — async thunk that simulates fetching
  the dataset, filters/sort/pagination in a slice, memoised selectors.
- **Reusable components** — `Card`, `Button`, `Badge`, `DataTable`,
  `BarChart`, `LineChart` (hand-rolled SVG, no charting library).
- **AI insights panel** (loaded with `React.lazy`) — prompt PII masking,
  token estimation and a 4000-token budget, exact-prompt caching, model
  routing, and a trace log. The panel talks only to a `LLMProvider`
  interface; the included `MockProvider` summarises the filtered aggregates
  deterministically with **no network calls**.
- **Tests** — Vitest + Testing Library covering PII masking, token budget,
  prompt cache, mock summariser, Redux filter/sort logic, and components.

## Run it

```bash
npm install
npm run dev     # Vite dev server
npm test        # Vitest (run mode)
npm run build   # TypeScript + production build
npm run preview # Serve the production build
```

## Architecture

```
src/
  data/transactions.ts      deterministic synthetic dataset + aggregates
  store/transactionsSlice.ts Redux slice, thunk, filter/sort helpers
  ai/provider.ts            LLMProvider interface + MockProvider + PromptCache
  ai/guardrails.ts          PII masking, token estimate, budget check
  components/               Card, Button, Badge, DataTable, Charts, AiInsightsPanel
  App.tsx                   dashboard layout, filters, charts, table
```

## Swapping the mock provider for a real one

Implement `LLMProvider` in `src/ai/provider.ts` (or a new file) and pass it
to the insights panel. Read the API key from an environment variable at
runtime (for example `import.meta.env.VITE_LLM_API_KEY`) and **never commit
a key**. The panel already masks PII and enforces the token budget before
any provider is called, so a real implementation inherits those guards.

## Demo-data disclaimer

This is a portfolio demonstration of frontend and GenAI-integration skills.
It does not claim any employment, client work, or access to real data.
