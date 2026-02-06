# Bouncer AI Investment Aggregator - Product Roadmap PRD

| Status   | Priority | Owner       | Last Updated |
|----------|----------|-------------|--------------|
| **Draft** | P1       | @RichHickey | 2026-02-06   |

---

## Overview

**Bouncer** is an autonomous AI-powered investment idea aggregator. It scrapes high-signal Substack publications, uses Gemini to extract actionable investment theses, and stores them on Cloudflare R2 for serverless rendering via Hono + JSX.

---

## Value Matrix (Utility vs. Complexity)

This roadmap is sorted by **ROI (Utility / Complexity)** to ensure the most valuable features are delivered with the least friction.

| Phase | Feature | Utility | Complexity | ROI |
|-------|---------|---------|------------|-----|
| **1** | Data Quality & Deduplication | 5/5 | 1/5 | **5.0** |
| **2** | Thesis Deep Dive | 4/5 | 2/5 | **2.0** |
| **3** | Real-Time Alerts | 5/5 | 3/5 | **1.6** |
| **4** | User Personalization | 3/5 | 2/5 | **1.5** |
| **5** | Community & Scoring | 2/5 | 3/5 | **0.6** |

---

## Phase 1: Data Quality & Deduplication (ROI: 5.0)

### User Stories
- **As a user**, I want to see unique investment ideas **so that** I don't waste time reading duplicates.
- **As a user**, I want ideas sorted by relevance/recency **so that** I can prioritize my research.

### Acceptance Criteria
```gherkin
Given the aggregator finds an idea
When a similar idea (same ticker, overlapping thesis) already exists
Then the new idea is merged or discarded
And the index reflects the most recent take
```

### Technical Implementation
- **Deduplication Logic**: Implement fuzzy matching on `ticker` + `thesisSummary` (Levenshtein distance < 0.3).
- **Schema Change**: Add `hash: string` field to `Idea` interface for content fingerprinting.
- **API**: None (internal optimization).

### Pre-Mortem
- **Risk**: False positives could merge distinct ideas.
- **Mitigation**: Use high threshold + manual override flag.

---

## Phase 2: Thesis Deep Dive (ROI: 2.0)

### User Stories
- **As a user**, I want to click on an idea and see the full thesis with key metrics **so that** I can make informed decisions.

### Acceptance Criteria
```gherkin
Given I click on an idea title
When the detail page loads
Then I see the full thesis, original link, and financial metrics
```

### Technical Implementation
- **Route**: `GET /idea/:id`
- **Enrichment**: Fetch live metrics from Finnhub/Polygon.io.
- **Rendering**: New `IdeaDetailPage` JSX component.

### Visual Architecture
```mermaid
sequenceDiagram
    User->>Worker: GET /idea/abc123
    Worker->>R2: Fetch idea JSON
    Worker->>Finnhub: Fetch live metrics
    Worker->>User: Render IdeaDetailPage
```

### Pre-Mortem
- **Risk**: Data staleness in metrics.
- **Mitigation**: Client-side fetch or short TTL cache in KV.

---

## Phase 3: Real-Time Alerts (ROI: 1.6)

### User Stories
- **As a user**, I want to receive email/webhook alerts for new high-confidence ideas **so that** I don't miss opportunities.

### Acceptance Criteria
```gherkin
Given a new idea with confidence >= 9
When it is saved to R2
Then an alert is dispatched to subscribed users
```

### Technical Implementation
- **Stack**: Cloudflare Workers + Queues + Email (Resend/Mailgun).
- **Schema**: New `Subscription` KV namespace for user preferences.
- **Trigger**: `ctx.waitUntil(dispatchAlerts(newIdea))` in `aggregator.server.ts`.

### Pre-Mortem
- **Risk**: Alert fatigue.
- **Mitigation**: Configurable thresholds per user.

---

## Phase 4: User Personalization (ROI: 1.5)

### User Stories
- **As a user**, I want to filter ideas by sector/market cap **so that** I can focus on my domain.
- **As a user**, I want to "star" ideas **so that** I can build a watchlist.

### Acceptance Criteria
```gherkin
Given I am on the homepage
When I select "Tech" from the sector filter
Then only ideas with tech-related tickers are shown
```

### Technical Implementation
- **Database**: Add `sector: string`, `marketCap: string` to `Idea` schema.
- **API**: `GET /?sector=tech&cap=small`
- **Data Enrichment**: Use external API (e.g., Finnhub) to enrich ticker metadata.

### Pre-Mortem
- **Risk**: External API rate limits.
- **Mitigation**: Cache enrichment data in R2 with TTL.

---

## Phase 5: Community & Scoring (ROI: 0.6)

### User Stories
- **As a user**, I want to see community votes on ideas **so that** I can gauge sentiment.

### Technical Implementation
- **Stack**: D1 for vote storage (simple counter).
- **Schema**: `votes: { ideaId: string, upvotes: number, downvotes: number }`.
- **API**: `POST /idea/:id/vote { direction: 'up' | 'down' }`.

### Pre-Mortem
- **Risk**: Sybil attacks (vote manipulation).
- **Mitigation**: Rate limiting by IP or simple Auth requirement.

---

## Security & Validation

| Aspect | Implementation |
|--------|----------------|
| **AuthZ** | API Key for `/sync` endpoint |
| **Input Validation** | Zod schemas for all API payloads |
| **Rate Limiting** | Cloudflare WAF rules |

---

## Pre-Mortem Analysis

| Failure Mode | Likelihood | Mitigation |
|--------------|------------|------------|
| Gemini API quota exceeded | Medium | Implement exponential backoff + caching |
| R2 storage costs spike | Low | Enforce 500-idea cap in index |
| Data staleness | Medium | Increase `syncBatch` frequency on high-traffic days |

---

## Autonomous Handoff

PRD Drafted. 

Initiate the Autonomous Pipeline:
```
/proceed docs/specs/roadmap.md -> /test -> /refactor -> /test
```
