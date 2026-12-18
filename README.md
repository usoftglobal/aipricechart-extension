# AI API Cost Calculator by AIPriceChart (Chrome Extension)

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Manifest V3](https://img.shields.io/badge/Chrome-Manifest%20V3-brightgreen.svg)](manifest.json)
[![Permissions: None](https://img.shields.io/badge/Permissions-None-success.svg)](manifest.json)

A lightweight, zero-permission Manifest V3 Chrome extension to estimate and compare **LLM token API costs** (with prompt caching) and **AI video API costs** directly from your browser toolbar.

Powered by the verified pricing index at **[aipricechart.com](https://aipricechart.com/)**.

## Features

- **LLM Token & Prompt Cache Calculator**: Compare Claude Opus 4.7 / Sonnet 4.6 / Haiku 4.5, GPT-5.4 / Mini / Nano / o3, Gemini 4 Neon / 3.8 Flash / 3.1 Flash Lite, and DeepSeek V4 Pro / R1 / V3.2 / V4.1 Flash side-by-side.
- **AI Video API Cost Estimator**: Estimate per-clip and monthly budgets for Google Veo 3.1 / Fast, OpenAI Sora 2 / Pro, Kling 4.0 / 3.0 Pro / 2.6 Pro, Runway Gen-4.5, Seedance 2.5, and MiniMax Hailuo H3.
- **Zero Permissions (`permissions: []`)**: 100% offline local calculation, zero remote JS, zero tracking.
- **Live Price Tables**: Direct links to [AIPriceChart LLM Models](https://aipricechart.com/models) and [AI Video Prices](https://aipricechart.com/video).

## Formulas

**LLM Monthly Cost (with Prompt Caching):**
```text
uncachedInput = inputTokens × (1 - cacheHitRate)
cachedInput   = inputTokens × cacheHitRate
costPerReq    = (uncachedInput / 1e6) × inputPer1M
              + (cachedInput   / 1e6) × cacheReadPer1M
              + (outputTokens  / 1e6) × outputPer1M
monthlyCost   = costPerReq × requestsPerDay × 30
```

**AI Video Monthly Cost:**
```text
costPerClip = pricePerSecUsd × secondsPerClip
monthlyCost = costPerClip × clipsPerDay × 30
```

## Build & Test Locally

Requires Node.js >= 20 and `zip`/`unzip`.

```bash
npm run build   # Builds dist/ and release/aipricechart-extension-v1.0.0.zip
npm test        # Runs unit tests + MV3 manifest & zip verification
```

### Load Unpacked in Chrome / Edge
1. Run `npm run build`.
2. Open `chrome://extensions` and enable **Developer mode**.
3. Click **Load unpacked** and select the `dist/` directory.

## Links

- Live 270+ Model API Price Tracker: [https://aipricechart.com/](https://aipricechart.com/)
- Privacy Policy: [https://aipricechart.com/privacy](https://aipricechart.com/privacy)
- License: [MIT](LICENSE)
