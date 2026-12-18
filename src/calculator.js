import { LLM_MODELS, VIDEO_MODELS } from "./data.js";

export function clampNumber(value, min, max, fallback) {
  const num = Number(value);
  if (!Number.isFinite(num)) return fallback;
  return Math.min(max, Math.max(min, num));
}

export function calculateLlmModelCost(model, input) {
  const inputTokens = clampNumber(input.inputTokens, 0, 10_000_000, 2000);
  const outputTokens = clampNumber(input.outputTokens, 0, 10_000_000, 800);
  const requestsPerDay = clampNumber(input.requestsPerDay, 1, 10_000_000, 500);
  const cacheHitRate = clampNumber(input.cacheHitPct, 0, 95, 0) / 100;
  const daysPerMonth = clampNumber(input.daysPerMonth ?? 30, 1, 31, 30);

  const uncachedInputTokens = inputTokens * (1 - cacheHitRate);
  const cachedInputTokens = inputTokens * cacheHitRate;

  const inputCostPerReq =
    (uncachedInputTokens / 1_000_000) * model.inputPer1M +
    (cachedInputTokens / 1_000_000) * model.cacheReadPer1M;
  const uncachedOnlyInputCostPerReq = (inputTokens / 1_000_000) * model.inputPer1M;
  const outputCostPerReq = (outputTokens / 1_000_000) * model.outputPer1M;

  const costPerRequest = inputCostPerReq + outputCostPerReq;
  const dailyCost = costPerRequest * requestsPerDay;
  const monthlyCost = dailyCost * daysPerMonth;
  const monthlyWithoutCache =
    (uncachedOnlyInputCostPerReq + outputCostPerReq) * requestsPerDay * daysPerMonth;
  const monthlyCacheSavings = Math.max(0, monthlyWithoutCache - monthlyCost);

  return {
    model,
    costPerRequest,
    dailyCost,
    monthlyCost,
    monthlyCacheSavings,
    monthlyInputTokensM: (inputTokens * requestsPerDay * daysPerMonth) / 1_000_000,
    monthlyOutputTokensM: (outputTokens * requestsPerDay * daysPerMonth) / 1_000_000,
  };
}

export function compareLlmModels(selectedModelId, input, models = LLM_MODELS) {
  const rows = models.map((model) => calculateLlmModelCost(model, input));
  const selected = rows.find((r) => r.model.id === selectedModelId) ?? rows[0];
  const baseline = selected.monthlyCost;

  return rows
    .map((row) => ({
      ...row,
      isSelected: row.model.id === selected.model.id,
      deltaVsSelectedPct:
        baseline > 0 ? ((row.monthlyCost - baseline) / baseline) * 100 : 0,
    }))
    .sort((a, b) => a.monthlyCost - b.monthlyCost);
}

export function calculateVideoModelCost(model, input) {
  const secondsPerClip = clampNumber(input.secondsPerClip, 1, 120, 5);
  const clipsPerDay = clampNumber(input.clipsPerDay, 1, 100_000, 10);
  const daysPerMonth = clampNumber(input.daysPerMonth ?? 30, 1, 31, 30);

  const costPerClip = model.pricePerSecUsd * secondsPerClip;
  const dailyCost = costPerClip * clipsPerDay;
  const monthlyCost = dailyCost * daysPerMonth;

  return {
    model,
    costPerClip,
    dailyCost,
    monthlyCost,
    totalSecondsPerMonth: secondsPerClip * clipsPerDay * daysPerMonth,
  };
}

export function compareVideoModels(selectedModelId, input, models = VIDEO_MODELS) {
  const rows = models.map((model) => calculateVideoModelCost(model, input));
  const selected = rows.find((r) => r.model.id === selectedModelId) ?? rows[0];
  const baseline = selected.monthlyCost;

  return rows
    .map((row) => ({
      ...row,
      isSelected: row.model.id === selected.model.id,
      deltaVsSelectedPct:
        baseline > 0 ? ((row.monthlyCost - baseline) / baseline) * 100 : 0,
    }))
    .sort((a, b) => a.monthlyCost - b.monthlyCost);
}

export function formatUsd(amount) {
  if (!Number.isFinite(amount)) return "$0.00";
  if (amount > 0 && amount < 0.01) {
    return `$${amount.toFixed(4)}`;
  }
  if (amount >= 1000) {
    return `$${amount.toLocaleString("en-US", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;
  }
  return `$${amount.toFixed(2)}`;
}
