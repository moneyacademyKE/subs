# Bouncer AI Investment Aggregator - Product Roadmap PRD

| Status   | Priority | Owner       | Last Updated |
|----------|----------|-------------|--------------|
| **Active** | P1       | @RichHickey | 2026-03-16   |

---

## Overview

**Bouncer** is an autonomous AI-powered investment idea aggregator. It scrapes
high-signal Substack publications, uses **Gemini 3.1 Flash-Lite** to extract
actionable investment theses, and stores them in S3/R2 for high-performance
rendering via **Bun + Hono**.

---

## 📈 Status: Phase 2 Complete (The "Anemone" Era)

We have successfully de-complected the UI and Scraper logic.

| Phase | Feature | Reality | Status |
|-------|---------|---------|--------|
| **1** | Data Quality | Levenshtein deduplication implemented. | **DONE** |
| **2** | Thesis Deep Dive | Detail pages + Anemone Zola Theme live. | **DONE** |
| **3** | Real-Time Monitor | **Background Scraper Engine** heartbeat active. | **DONE** |
| **4** | Managed Research | Admin Dashboard manual triggers enabled. | **DONE** |
| **5** | Market Intel | Gemini 3.1 Flash-Lite transition complete. | **DONE** |

---

## Current Architecture

### 🧙🏾‍♂️ The "Simple" Heartbeat

The engine select a random seed from `src/seeds.ts` every 5 minutes.

- **Deduplication**: prevents ticker fatigue.
- **Context Preservation**: Post source dates are preserved for historical integrity.

### 🎨 Schematic Aesthetic

The UI uses the **Anemone Zola** theme, a pure-HTML/CSS approach that
prioritizes content over complex state machinery.

---

## Next Steps: Phase 6 & Beyond

### Next Steps: Enrichment Horizons

| Phase | Feature | Utility | Complexity | ROI |
|-------|---------|---------|------------|-----|
| **7** | **Macro Context** (SEC/Linked Data) | 3/5 | 1/5 | **3.0** |
| **8** | **Quantitative Overlay** (Finance Links) | 4/5 | 1/5 | **4.0** |

---

## Phase 7: Macro Context & SEC Linkage (ROI: 3.0)

- **Goal**: Automatically link every ticker to its latest SEC filings
  (10-K, 10-Q).
- **Tech**: Static URL generation for SEC EDGAR `browse-edgar`.

## Phase 8: Quantitative Overlay (ROI: 4.0)

- **Goal**: Show live price charts and performance metrics via embedded links.
- **Tech**: Static link generation to Yahoo Finance, TradingView, and Koyfin.

---

## Autonomous Handoff

State: **STABLE/ACTIVE**.

The Rich Hickey Agent has verified the system integrity.

```bash
/proceed -> verified background heartbeat -> stable.
```
