# Token Calculator

A zen-like, high-precision tool for calculating LLM costs based on Cursor's pricing models.

![Interface Preview](assets/20260313-example.png)

## What is this?
This tool provides a clear, real-time overview of token costs across different AI models. It is designed specifically for engineers and researchers who need to estimate expenses for large-scale LLM operations.

## How it works
1. **Input Tokens**: Enter your usage in Millions (M) for Input, Cache Write, Cache Read, and Output.
2. **Toggle Models**: Use the pill buttons to enable or disable specific models for comparison.
3. **Live Calculation**: The table updates instantly, showing the breakdown and total cost per model.
4. **Stay Current**: Click **"Grab Latest Pricing"** to dynamically scrape the most recent data from Cursor's official documentation.

## Setup & Development
- **Serve Locally**: Run `npx serve .` to view the app in your browser.
- **Refresh Data**: Run `node tools/refresh.mjs` to update `data/models.json` with the latest pricing.
- **Tests**: Run `npm run test:e2e` to verify functionality via Playwright.

---
Built with simplicity and precision in mind. | 2026
