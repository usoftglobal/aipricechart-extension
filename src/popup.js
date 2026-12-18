import { LLM_MODELS, VIDEO_MODELS } from "./data.js";
import { compareLlmModels, compareVideoModels, formatUsd } from "./calculator.js";

const $ = (id) => document.getElementById(id);

const tabLlm = $("tab-llm");
const tabVideo = $("tab-video");
const panelLlm = $("panel-llm");
const panelVideo = $("panel-video");

const llmModelSel = $("llm-model");
const llmInputEl = $("llm-input");
const llmOutputEl = $("llm-output");
const llmReqsEl = $("llm-reqs");
const llmCacheEl = $("llm-cache");
const llmCacheLabel = $("llm-cache-label");

const vidModelSel = $("vid-model");
const vidSecEl = $("vid-sec");
const vidClipsEl = $("vid-clips");

function initSelects() {
  for (const m of LLM_MODELS) {
    const opt = document.createElement("option");
    opt.value = m.id;
    opt.textContent = `${m.name} (${m.vendor} · $${m.inputPer1M}/$${m.outputPer1M})`;
    if (m.id === "claude-sonnet-4.6") opt.selected = true;
    llmModelSel.appendChild(opt);
  }
  for (const m of VIDEO_MODELS) {
    const opt = document.createElement("option");
    opt.value = m.id;
    opt.textContent = `${m.name} ($${m.pricePerSecUsd.toFixed(3)}/sec)`;
    if (m.id === "kling-4.0") opt.selected = true;
    vidModelSel.appendChild(opt);
  }
}

function renderLlm() {
  const input = {
    inputTokens: Number(llmInputEl.value),
    outputTokens: Number(llmOutputEl.value),
    requestsPerDay: Number(llmReqsEl.value),
    cacheHitPct: Number(llmCacheEl.value),
  };
  llmCacheLabel.textContent = `${Math.round(input.cacheHitPct)}%`;

  const rows = compareLlmModels(llmModelSel.value, input);
  const selected = rows.find((r) => r.isSelected) ?? rows[0];

  $("llm-monthly").textContent = formatUsd(selected.monthlyCost);
  $("llm-daily").textContent = formatUsd(selected.dailyCost);
  $("llm-per-req").textContent = formatUsd(selected.costPerRequest);
  $("llm-cache-save").textContent = formatUsd(selected.monthlyCacheSavings);
  $("llm-volume-meta").textContent =
    `${selected.monthlyInputTokensM.toFixed(1)}M in · ${selected.monthlyOutputTokensM.toFixed(1)}M out / mo`;

  const tbody = $("llm-table-body");
  tbody.textContent = "";

  for (const row of rows) {
    const tr = document.createElement("tr");
    if (row.isSelected) tr.className = "row-selected";

    const tdName = document.createElement("td");
    const nameSpan = document.createElement("span");
    nameSpan.className = "model-name";
    nameSpan.textContent = row.model.name;
    const vendorSpan = document.createElement("span");
    vendorSpan.className = "model-sub";
    vendorSpan.textContent = row.model.vendor;
    tdName.append(nameSpan, vendorSpan);

    const tdRate = document.createElement("td");
    tdRate.className = "num muted";
    tdRate.textContent = `$${row.model.inputPer1M} / $${row.model.outputPer1M}`;

    const tdMonthly = document.createElement("td");
    tdMonthly.className = "num strong";
    tdMonthly.textContent = formatUsd(row.monthlyCost);

    const tdDelta = document.createElement("td");
    tdDelta.className = "num";
    if (row.isSelected) {
      tdDelta.textContent = "Selected";
      tdDelta.classList.add("muted");
    } else {
      const sign = row.deltaVsSelectedPct > 0 ? "+" : "";
      tdDelta.textContent = `${sign}${Math.round(row.deltaVsSelectedPct)}%`;
      tdDelta.classList.add(row.deltaVsSelectedPct < 0 ? "positive" : "negative");
    }

    tr.append(tdName, tdRate, tdMonthly, tdDelta);
    tr.addEventListener("click", () => {
      llmModelSel.value = row.model.id;
      renderLlm();
    });
    tbody.appendChild(tr);
  }
}

function renderVideo() {
  const input = {
    secondsPerClip: Number(vidSecEl.value),
    clipsPerDay: Number(vidClipsEl.value),
  };
  const rows = compareVideoModels(vidModelSel.value, input);
  const selected = rows.find((r) => r.isSelected) ?? rows[0];

  $("vid-monthly").textContent = formatUsd(selected.monthlyCost);
  $("vid-per-clip").textContent = formatUsd(selected.costPerClip);
  $("vid-daily").textContent = formatUsd(selected.dailyCost);
  $("vid-volume-meta").textContent = `${selected.totalSecondsPerMonth.toLocaleString("en-US")} sec / mo`;

  const tbody = $("vid-table-body");
  tbody.textContent = "";

  for (const row of rows) {
    const tr = document.createElement("tr");
    if (row.isSelected) tr.className = "row-selected";

    const tdName = document.createElement("td");
    const nameSpan = document.createElement("span");
    nameSpan.className = "model-name";
    nameSpan.textContent = row.model.name;
    const subSpan = document.createElement("span");
    subSpan.className = "model-sub";
    subSpan.textContent = row.model.note;
    tdName.append(nameSpan, subSpan);

    const tdRate = document.createElement("td");
    tdRate.className = "num muted";
    tdRate.textContent = `$${row.model.pricePerSecUsd.toFixed(3)}`;

    const tdClip = document.createElement("td");
    tdClip.className = "num";
    tdClip.textContent = formatUsd(row.costPerClip);

    const tdMonthly = document.createElement("td");
    tdMonthly.className = "num strong";
    tdMonthly.textContent = formatUsd(row.monthlyCost);

    tr.append(tdName, tdRate, tdClip, tdMonthly);
    tr.addEventListener("click", () => {
      vidModelSel.value = row.model.id;
      renderVideo();
    });
    tbody.appendChild(tr);
  }
}

function setMode(mode) {
  const isLlm = mode === "llm";
  tabLlm.classList.toggle("active", isLlm);
  tabLlm.setAttribute("aria-selected", String(isLlm));
  tabVideo.classList.toggle("active", !isLlm);
  tabVideo.setAttribute("aria-selected", String(!isLlm));
  panelLlm.classList.toggle("hidden", !isLlm);
  panelVideo.classList.toggle("hidden", isLlm);
}

tabLlm.addEventListener("click", () => setMode("llm"));
tabVideo.addEventListener("click", () => setMode("video"));

[llmModelSel, llmInputEl, llmOutputEl, llmReqsEl, llmCacheEl].forEach((el) =>
  el.addEventListener("input", renderLlm)
);
[vidModelSel, vidSecEl, vidClipsEl].forEach((el) =>
  el.addEventListener("input", renderVideo)
);

document.querySelectorAll("[data-llm-preset]").forEach((btn) => {
  btn.addEventListener("click", () => {
    const p = btn.getAttribute("data-llm-preset");
    if (p === "chat") {
      llmInputEl.value = "2000";
      llmOutputEl.value = "800";
      llmReqsEl.value = "500";
      llmCacheEl.value = "30";
    } else if (p === "coding") {
      llmInputEl.value = "12000";
      llmOutputEl.value = "2000";
      llmReqsEl.value = "300";
      llmCacheEl.value = "70";
    } else if (p === "rag") {
      llmInputEl.value = "6000";
      llmOutputEl.value = "600";
      llmReqsEl.value = "5000";
      llmCacheEl.value = "50";
    }
    renderLlm();
  });
});

document.querySelectorAll("[data-vid-preset]").forEach((btn) => {
  btn.addEventListener("click", () => {
    const p = btn.getAttribute("data-vid-preset");
    if (p === "short") {
      vidSecEl.value = "5";
      vidClipsEl.value = "10";
    } else if (p === "ads") {
      vidSecEl.value = "8";
      vidClipsEl.value = "30";
    } else if (p === "agency") {
      vidSecEl.value = "10";
      vidClipsEl.value = "100";
    }
    renderVideo();
  });
});

initSelects();
renderLlm();
renderVideo();
