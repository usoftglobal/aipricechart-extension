import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  calculateLlmModelCost,
  compareLlmModels,
  calculateVideoModelCost,
  compareVideoModels,
  formatUsd,
} from "../src/calculator.js";
import { LLM_MODELS, VIDEO_MODELS } from "../src/data.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");

function readPngDimensions(filePath) {
  const buf = readFileSync(filePath);
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  assert.ok(buf.subarray(0, 8).equals(sig), `${filePath} must be a valid PNG`);
  return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
}

describe("AIPriceChart calculator math", () => {
  it("computes Claude Sonnet 4.6 token cost with prompt caching accurately", () => {
    const sonnet = LLM_MODELS.find((m) => m.id === "claude-sonnet-4.6");
    assert.ok(sonnet);
    // 1M uncached input ($3) + 1M output ($15) with 0% cache, 1 req/day * 30 days = $18 * 30 = $540
    const noCache = calculateLlmModelCost(sonnet, {
      inputTokens: 1_000_000,
      outputTokens: 1_000_000,
      requestsPerDay: 1,
      cacheHitPct: 0,
      daysPerMonth: 30,
    });
    assert.equal(Number(noCache.costPerRequest.toFixed(6)), 18);
    assert.equal(Number(noCache.monthlyCost.toFixed(2)), 540);
    assert.equal(Number(noCache.monthlyCacheSavings.toFixed(2)), 0);

    // 50% cache hit: input = 0.5*3 + 0.5*0.3 = 1.65; output = 15 => 16.65/req => $499.50/mo, saving $40.50/mo
    const withCache = calculateLlmModelCost(sonnet, {
      inputTokens: 1_000_000,
      outputTokens: 1_000_000,
      requestsPerDay: 1,
      cacheHitPct: 50,
      daysPerMonth: 30,
    });
    assert.equal(Number(withCache.costPerRequest.toFixed(4)), 16.65);
    assert.equal(Number(withCache.monthlyCost.toFixed(2)), 499.5);
    assert.equal(Number(withCache.monthlyCacheSavings.toFixed(2)), 40.5);
  });

  it("compares all LLM models sorted cheapest-first and marks selected", () => {
    const rows = compareLlmModels("gpt-5.4", {
      inputTokens: 2000,
      outputTokens: 800,
      requestsPerDay: 500,
      cacheHitPct: 30,
    });
    assert.equal(rows.length, LLM_MODELS.length);
    for (let i = 1; i < rows.length; i++) {
      assert.ok(rows[i].monthlyCost >= rows[i - 1].monthlyCost);
    }
    const sel = rows.filter((r) => r.isSelected);
    assert.equal(sel.length, 1);
    assert.equal(sel[0].model.id, "gpt-5.4");
    assert.equal(sel[0].deltaVsSelectedPct, 0);
  });

  it("computes Kling / Veo / Sora video API costs accurately", () => {
    const veo = VIDEO_MODELS.find((m) => m.id === "veo-3.1");
    assert.ok(veo);
    const res = calculateVideoModelCost(veo, {
      secondsPerClip: 8,
      clipsPerDay: 10,
      daysPerMonth: 30,
    });
    // 8s * $0.20 = $1.60/clip, * 10 = $16/day, * 30 = $480/mo
    assert.equal(Number(res.costPerClip.toFixed(2)), 1.6);
    assert.equal(Number(res.dailyCost.toFixed(2)), 16);
    assert.equal(Number(res.monthlyCost.toFixed(2)), 480);

    const compared = compareVideoModels("kling-4.0", {
      secondsPerClip: 5,
      clipsPerDay: 20,
    });
    assert.equal(compared.length, VIDEO_MODELS.length);
    assert.ok(compared[0].monthlyCost <= compared[compared.length - 1].monthlyCost);
  });

  it("formats sub-cent and large USD values cleanly", () => {
    assert.equal(formatUsd(0.0025), "$0.0025");
    assert.equal(formatUsd(12.5), "$12.50");
    assert.equal(formatUsd(1250.4), "$1,250.40");
  });
});

describe("Manifest V3 package & Chrome Web Store compliance", () => {
  it("builds valid MV3 manifest with zero permissions, crisp icons, and clean zip", () => {
    const manifest = JSON.parse(readFileSync(path.join(rootDir, "dist/manifest.json"), "utf8"));
    assert.equal(manifest.manifest_version, 3);
    assert.deepEqual(manifest.permissions, []);
    assert.equal(manifest.host_permissions, undefined);
    assert.equal(manifest.content_scripts, undefined);
    assert.equal(manifest.action.default_popup, "popup.html");

    for (const size of [16, 32, 48, 128]) {
      const iconPath = path.join(rootDir, `dist/icons/icon${size}.png`);
      assert.ok(existsSync(iconPath), `Missing icon${size}.png`);
      assert.deepEqual(readPngDimensions(iconPath), { width: size, height: size });
    }

    // Verify zero remote script loading in popup.html
    const html = readFileSync(path.join(rootDir, "dist/popup.html"), "utf8");
    assert.ok(!/https?:\/\/[^"']+\.js/i.test(html), "Must not load remote JS");

    const zipPath = path.join(rootDir, "release", `aipricechart-extension-v${manifest.version}.zip`);
    assert.ok(existsSync(zipPath), `Expected zip at ${zipPath}`);
    assert.ok(statSync(zipPath).size > 2_000);

    const entries = execFileSync("unzip", ["-Z1", zipPath], { encoding: "utf8" })
      .trim()
      .split(/\r?\n/);

    for (const required of [
      "manifest.json",
      "popup.html",
      "popup.js",
      "calculator.js",
      "data.js",
      "styles.css",
      "icons/icon16.png",
      "icons/icon32.png",
      "icons/icon48.png",
      "icons/icon128.png",
    ]) {
      assert.ok(entries.includes(required), `Zip missing ${required}`);
    }
    for (const entry of entries) {
      assert.ok(!entry.startsWith(".git"), `Junk file in zip: ${entry}`);
      assert.ok(!entry.includes("node_modules"), `node_modules in zip: ${entry}`);
    }
  });
});
