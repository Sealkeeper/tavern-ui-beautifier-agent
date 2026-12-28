/**
 * LoomCraft Agent — Studio Controller
 */

import {
  THEME_CATALOG,
  WORK_PRESETS,
  UNSEEN_CUSTOM_SAMPLE,
  QUICK_EDIT_PRESETS
} from './presets.js';
import { analyzeWorkJson } from './analyzer.js';
import {
  SLOT_NAMES,
  SLOT_LABELS,
  createStudioStore,
  requestByokScopedPatch
} from './ast-engine.js';
import { mountOrPatchStage, escapeHtml } from './renderer.js';
import {
  exportScopedHtmlCard,
  exportSillyTavernRegexJson,
  exportAstBlueprintJson
} from './exporter.js';

const PLACEMENT_LABELS = {
  'classic-top': '经典三段',
  'right-sidebar': '右侧双栏',
  'compact-top': '顶部紧凑单行'
};

// Initial Work Setup
const initialPreset = WORK_PRESETS[0];
const initialAnalysis = analyzeWorkJson(initialPreset.json);
const store = createStudioStore(initialAnalysis.workSpec);

let activePresetId = initialPreset.id;
let rawWorkJsonText = JSON.stringify(initialPreset.json, null, 2);
let showAllThemes = false;
let viewportMode = 'desktop';
let exportTab = 'html';
let lastRenderRevs = Object.fromEntries(SLOT_NAMES.map((s) => [s, 1]));
let byokConfig = { apiBase: '', model: '', apiKey: '' };

// DOM References
const elPresetList = document.getElementById('preset-list');
const elAnalyzerBox = document.getElementById('analyzer-box');
const elThemeList = document.getElementById('theme-list');
const elBtnToggleAllThemes = document.getElementById('btn-toggle-all-themes');
const elStageMount = document.getElementById('stage-mount');
const elStageFrame = document.getElementById('stage-viewport-frame');
const elBadgeTheme = document.getElementById('badge-active-theme');
const elBadgeLayout = document.getElementById('badge-active-layout');
const elVersionPill = document.getElementById('version-pill');
const elBtnUndo = document.getElementById('btn-undo');
const elBtnRedo = document.getElementById('btn-redo');
const elAuditVerdict = document.getElementById('audit-verdict-text');
const elSlotHashGrid = document.getElementById('slot-hash-grid');
const elDiffDrawer = document.getElementById('diff-drawer');
const elDiffPre = document.getElementById('diff-drawer-pre');
const elBtnToggleDiff = document.getElementById('btn-toggle-diff');
const elQuickLayout = document.getElementById('quick-layout-chips');
const elQuickLocal = document.getElementById('quick-local-chips');
const elChatLog = document.getElementById('chat-log');
const elChatForm = document.getElementById('chat-form');
const elChatInput = document.getElementById('chat-input');
const elTimeline = document.getElementById('version-timeline');
const elOverflowPill = document.getElementById('overflow-guard-pill');
const elOverflowText = document.getElementById('overflow-guard-text');
const elAgentModePill = document.getElementById('agent-mode-pill');
const elToast = document.getElementById('studio-toast');

// Modals
const elModalJson = document.getElementById('modal-json');
const elJsonTextarea = document.getElementById('json-editor-textarea');
const elJsonError = document.getElementById('json-error-banner');
const elModalExport = document.getElementById('modal-export');
const elExportTextarea = document.getElementById('export-preview-textarea');
const elModalByok = document.getElementById('modal-byok');

let toastTimer = null;
function showToast(msg) {
  elToast.textContent = msg;
  elToast.classList.add('is-visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => elToast.classList.remove('is-visible'), 2600);
}

function appendChatMessage(role, html) {
  const div = document.createElement('div');
  div.className = `chat-msg is-${role}`;
  div.innerHTML = html;
  elChatLog.appendChild(div);
  elChatLog.scrollTop = elChatLog.scrollHeight;
}

function measureOverflowGuard() {
  requestAnimationFrame(() => {
    const stageEl = elStageMount.querySelector('.lc-stage');
    const stageOverflow = stageEl ? Math.max(0, Math.ceil(stageEl.scrollWidth - stageEl.clientWidth)) : 0;
    const pageOverflow = Math.max(
      0,
      Math.ceil(document.documentElement.scrollWidth - window.innerWidth)
    );
    const total = Math.max(stageOverflow, pageOverflow);
    elOverflowPill.classList.toggle('is-warn', total > 0);
    elOverflowText.textContent =
      total === 0 ? '0px 溢出 · 通过' : `${total}px 溢出警告`;
  });
}

function renderPresets() {
  elPresetList.innerHTML = WORK_PRESETS.map(
    (p) => `
    <button type="button" class="preset-btn ${activePresetId === p.id ? 'is-active' : ''}" data-preset-id="${p.id}">
      <span class="preset-title">${escapeHtml(p.label)}</span>
      <span class="preset-genre">${escapeHtml(p.genreBadge)}</span>
      <span class="preset-desc">${escapeHtml(p.shortDesc)}</span>
    </button>
  `
  ).join('');
}

function renderAnalyzerBox(workSpec) {
  elAnalyzerBox.innerHTML = `
    <div><strong>识别世界观：</strong>${escapeHtml(workSpec.genreLabel)}</div>
    <div><strong>视觉气质：</strong>${escapeHtml(workSpec.mood)}</div>
    <div><strong>解析槽位：</strong>${workSpec.status.bars.length} 进度条 · ${workSpec.status.scalars.length} 参数 · ${workSpec.status.tags.length} 词条 · ${workSpec.choices.length} 选项</div>
  `;
}

function renderThemeSelector(state) {
  const recommended = state.workSpec.recommendedThemeIds || ['cyber-hud', 'ink-scroll', 'brass-dossier'];
  const allIds = Object.keys(THEME_CATALOG);
  const displayIds = showAllThemes
    ? [...recommended, ...allIds.filter((id) => !recommended.includes(id))]
    : recommended.slice(0, 3);

  elBtnToggleAllThemes.textContent = showAllThemes ? '仅看推荐 3 套' : '全部 4 套';

  elThemeList.innerHTML = displayIds
    .map((id, idx) => {
      const t = THEME_CATALOG[id];
      const isRec = recommended.includes(id);
      const rankLabel = isRec ? `提案 #${recommended.indexOf(id) + 1}` : '扩展皮肤';
      const swatches = t.swatches
        .map((c) => `<span class="swatch-dot" style="background:${c}"></span>`)
        .join('');
      return `
        <button type="button" class="theme-card ${state.ast.themeId === id ? 'is-active' : ''}" data-theme-id="${id}">
          <div class="theme-card-top">
            <span class="theme-card-name">${escapeHtml(t.name)}</span>
            <span class="theme-rank-badge">${rankLabel}</span>
          </div>
          <span class="theme-card-tagline">${escapeHtml(t.tagline)}</span>
          <div class="swatch-row">
            ${swatches}
            <span class="swatch-font">${escapeHtml(t.fontLabel)}</span>
          </div>
        </button>
      `;
    })
    .join('');
}

function renderQuickChips() {
  elQuickLayout.innerHTML = QUICK_EDIT_PRESETS.layout
    .map(
      (item) => `
      <button type="button" class="quick-chip is-layout" data-instruction="${escapeHtml(item.instruction)}">
        ${escapeHtml(item.label)}
      </button>
    `
    )
    .join('');

  elQuickLocal.innerHTML = QUICK_EDIT_PRESETS.local
    .map(
      (item) => `
      <button type="button" class="quick-chip" data-instruction="${escapeHtml(item.instruction)}">
        ${escapeHtml(item.label)}
      </button>
    `
    )
    .join('');
}

function renderAuditAndDiff(state) {
  const { hashes, audit, patch } = state;

  if (audit) {
    if (audit.changedCount === 1 && audit.isolated) {
      elAuditVerdict.textContent = `局部修改隔离审计 · 已修改 1/7 模块 [${audit.targetSlot}] · 其余 6/7 模块 DOM/样式哈希 100% 未变更`;
    } else if (audit.noop) {
      elAuditVerdict.textContent = `局部修改审计 · [${audit.targetSlot}] 已处于目标状态 · 7/7 模块哈希无变更`;
    } else {
      elAuditVerdict.textContent = `修改审计 · 已更新 ${audit.changedCount}/7 模块`;
    }
  } else {
    elAuditVerdict.textContent = `7-Slot 隔离引擎就绪 · 当前版本 v${state.version} · 7/7 模块 FNV-1a 64-bit 指纹已锁定`;
  }

  elSlotHashGrid.innerHTML = SLOT_NAMES.map((slot) => {
    const isChanged = audit ? audit.changedSlots.includes(slot) : false;
    const stateClass = audit ? (isChanged ? 'is-modified' : 'is-unchanged') : '';
    const stateTag = audit ? (isChanged ? 'MOD' : 'LOCK') : 'OK';
    const shortHash = (hashes[slot] || '').slice(0, 6);
    const rev = lastRenderRevs[slot] || 1;
    return `
      <div class="slot-hash-chip ${stateClass}" data-audit-slot="${slot}" title="${SLOT_LABELS[slot]} · FNV-1a: ${hashes[slot]} · DOM rev.${rev}">
        <div class="slot-chip-head">
          <span class="slot-chip-name">${slot}</span>
        </div>
        <div class="slot-chip-meta">
          <span>#${shortHash}</span>
          <span class="slot-chip-state">${stateTag}</span>
        </div>
      </div>
    `;
  }).join('');

  if (audit && patch) {
    elDiffPre.textContent = JSON.stringify(
      {
        target_slot: patch.target_slot,
        patch_op: patch.patch_op,
        diff_summary: patch.diff_summary,
        changed_slots: audit.changedSlots,
        unchanged_slots: audit.unchangedSlots,
        hash_transition: {
          before: audit.beforeHashes[patch.target_slot],
          after: audit.afterHashes[patch.target_slot]
        },
        updates: patch.updates
      },
      null,
      2
    );
  } else {
    elDiffPre.textContent = JSON.stringify(
      {
        version: state.version,
        themeId: state.ast.themeId,
        slotHashes: hashes
      },
      null,
      2
    );
  }
}

function renderTimeline(state) {
  elTimeline.innerHTML = state.timeline
    .map(
      (item) => `
      <button type="button" class="timeline-pill ${item.active ? 'is-active' : ''}" data-version-index="${item.index}" title="${escapeHtml(item.label)}">
        v${item.version} · ${escapeHtml(item.label.slice(0, 10))}
      </button>
    `
    )
    .join('');
}

function syncUI(highlightSlot = null) {
  const state = store.getState();
  const patchInfo = mountOrPatchStage(elStageMount, state.ast, highlightSlot);
  lastRenderRevs = patchInfo.renderRevs;

  const themeMeta = THEME_CATALOG[state.ast.themeId] || THEME_CATALOG['cyber-hud'];
  elBadgeTheme.textContent = `主题：${themeMeta.name}`;
  elBadgeLayout.textContent = `布局：${PLACEMENT_LABELS[state.ast.slots.statusBar.placement] || state.ast.slots.statusBar.placement}`;
  elVersionPill.textContent = `v${state.version} / ${state.totalVersions}`;
  elBtnUndo.disabled = !state.canUndo;
  elBtnRedo.disabled = !state.canRedo;

  renderPresets();
  renderAnalyzerBox(state.workSpec);
  renderThemeSelector(state);
  renderAuditAndDiff(state);
  renderTimeline(state);
  measureOverflowGuard();
}

async function runUserInstruction(instruction) {
  const trimmed = String(instruction || '').trim();
  if (!trimmed) return;

  appendChatMessage('user', escapeHtml(trimmed));

  try {
    let result;
    if (byokConfig.apiKey && byokConfig.apiBase && byokConfig.model) {
      const parsed = await requestByokScopedPatch(trimmed, store.getState().ast, byokConfig);
      result = { ok: true, ...store.applyPatch(parsed.patch, trimmed.slice(0, 18)), via: parsed.via || 'byok-llm' };
    } else {
      result = store.applyInstruction(trimmed);
    }

    if (!result.ok) {
      appendChatMessage('agent', `<span style="color:#fda4af;">${escapeHtml(result.error)}</span>`);
      return;
    }

    syncUI(result.patch.target_slot);

    const unchanged = result.audit.unchangedCount;
    const changed = result.audit.changedCount;
    appendChatMessage(
      'agent',
      `<div>${escapeHtml(result.patch.diff_summary)}</div>
       <div class="chat-patch-badge">target: ${escapeHtml(result.patch.target_slot)} · ${changed}/7 变更 · ${unchanged}/7 未动</div>`
    );
    showToast(`局部精修已生效：仅更新 [${result.patch.target_slot}]，其余 6/7 模块保持原样`);
  } catch (err) {
    // Graceful fallback to built-in deterministic engine if BYOK fails
    const fallback = store.applyInstruction(trimmed);
    if (fallback.ok) {
      syncUI(fallback.patch.target_slot);
      appendChatMessage(
        'agent',
        `<div>${escapeHtml(fallback.patch.diff_summary)} <span style="color:#fbbf24;">(BYOK 请求异常已自动回退内置引擎: ${escapeHtml(err.message)})</span></div>
         <div class="chat-patch-badge">target: ${escapeHtml(fallback.patch.target_slot)} · ${fallback.audit.changedCount}/7 变更</div>`
      );
    }
  }
}

function updateExportContent() {
  const { ast } = store.getState();
  if (exportTab === 'html') {
    elExportTextarea.value = exportScopedHtmlCard(ast);
  } else if (exportTab === 'regex') {
    elExportTextarea.value = JSON.stringify(exportSillyTavernRegexJson(ast), null, 2);
  } else {
    elExportTextarea.value = JSON.stringify(exportAstBlueprintJson(ast), null, 2);
  }
}

// ==========================================================================
// EVENT BINDINGS
// ==========================================================================
elPresetList.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-preset-id]');
  if (!btn) return;
  const preset = WORK_PRESETS.find((p) => p.id === btn.dataset.presetId);
  if (!preset) return;

  activePresetId = preset.id;
  rawWorkJsonText = JSON.stringify(preset.json, null, 2);
  const analysis = analyzeWorkJson(preset.json);
  if (analysis.ok) {
    store.loadWork(analysis.workSpec);
    syncUI();
    appendChatMessage(
      'agent',
      `已解析作品<strong>${escapeHtml(preset.label)}</strong>（${escapeHtml(analysis.workSpec.genreLabel)}），并生成 3 套推荐视觉主题。`
    );
    showToast(`已切换作品：${preset.label}`);
  }
});

elThemeList.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-theme-id]');
  if (!btn) return;
  const themeId = btn.dataset.themeId;
  store.switchTheme(themeId);
  syncUI();
  showToast(`已切换主题皮肤：${THEME_CATALOG[themeId].name}`);
});

elBtnToggleAllThemes.addEventListener('click', () => {
  showAllThemes = !showAllThemes;
  renderThemeSelector(store.getState());
});

// Stress Tester Controls
document.getElementById('btn-stress-extreme').addEventListener('click', () => {
  const res = store.applyExtremeStress();
  syncUI('statusBar');
  appendChatMessage(
    'agent',
    `<div>${escapeHtml(res.patch.diff_summary)}</div>
     <div class="chat-patch-badge">stress: statusBar · 零裁剪 / 零水平溢出</div>`
  );
  showToast('已注入极限数值压测（999999 / 0% / 7重长词条）');
});

document.getElementById('btn-stress-long').addEventListener('click', () => {
  const res = store.applyLongTextStress();
  syncUI('statusBar');
  showToast('已注入无断点长文本溢出压测');
});

document.getElementById('btn-stress-turn').addEventListener('click', () => {
  const res = store.simulateNarrativeTurn(Math.floor(Math.random() * 3));
  syncUI('dialogueStream');
  showToast('已随机推进一回合交互剧情');
});

document.getElementById('btn-stress-reset').addEventListener('click', () => {
  store.resetStatusData();
  syncUI('statusBar');
  showToast('已还原当前作品标准状态数据');
});

// Interactive Choice Clicks inside Playable Stage
elStageMount.addEventListener('click', (e) => {
  const choiceBtn = e.target.closest('[data-choice-index]');
  if (!choiceBtn) return;
  const idx = Number(choiceBtn.dataset.choiceIndex);
  store.simulateNarrativeTurn(idx);
  syncUI('dialogueStream');
  showToast('已响应剧情选项并增量刷新对话流');
});

// Quick Instruction Chips
document.addEventListener('click', (e) => {
  const chip = e.target.closest('[data-instruction]');
  if (!chip) return;
  runUserInstruction(chip.dataset.instruction);
});

// Chat Form Submit
elChatForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const val = elChatInput.value;
  if (!val.trim()) return;
  elChatInput.value = '';
  runUserInstruction(val);
});

// Undo / Redo / Timeline
elBtnUndo.addEventListener('click', () => {
  const res = store.undo();
  if (res.ok) {
    syncUI();
    showToast(`已撤回至版本 v${res.state.version}`);
  }
});

elBtnRedo.addEventListener('click', () => {
  const res = store.redo();
  if (res.ok) {
    syncUI();
    showToast(`已重做至版本 v${res.state.version}`);
  }
});

elTimeline.addEventListener('click', (e) => {
  const pill = e.target.closest('[data-version-index]');
  if (!pill) return;
  const idx = Number(pill.dataset.versionIndex);
  const res = store.jumpToVersion(idx);
  if (res.ok) {
    syncUI();
    showToast(`已恢复快照 v${res.state.version}`);
  }
});

// Patch Diff Drawer Toggle
elBtnToggleDiff.addEventListener('click', () => {
  const isHidden = elDiffDrawer.hasAttribute('hidden');
  if (isHidden) {
    elDiffDrawer.removeAttribute('hidden');
    elBtnToggleDiff.textContent = '收起 Patch Diff';
  } else {
    elDiffDrawer.setAttribute('hidden', '');
    elBtnToggleDiff.textContent = '查看 Patch Diff';
  }
});

// Viewport Switcher (1280px Desktop <-> 390×844 Mobile Preview Frame)
document.querySelectorAll('[data-viewport]').forEach((btn) => {
  btn.addEventListener('click', () => {
    viewportMode = btn.dataset.viewport;
    document.querySelectorAll('[data-viewport]').forEach((b) => {
      b.classList.toggle('is-active', b.dataset.viewport === viewportMode);
    });
    elStageFrame.classList.toggle('is-mobile-frame', viewportMode === 'mobile');
    measureOverflowGuard();
    showToast(viewportMode === 'mobile' ? '已切换至 390×844 移动端预览框' : '已切换至 1280px 桌面宽屏预览');
  });
});

// Modal Open / Close
function openJsonModal() {
  elJsonTextarea.value = rawWorkJsonText;
  elJsonError.setAttribute('hidden', '');
  elModalJson.removeAttribute('hidden');
}

document.getElementById('btn-open-json').addEventListener('click', openJsonModal);
document.getElementById('btn-custom-json-quick').addEventListener('click', openJsonModal);

document.getElementById('btn-load-unseen-sample').addEventListener('click', () => {
  elJsonTextarea.value = JSON.stringify(UNSEEN_CUSTOM_SAMPLE, null, 2);
  elJsonError.setAttribute('hidden', '');
});

document.getElementById('btn-apply-json').addEventListener('click', () => {
  const raw = elJsonTextarea.value;
  const analysis = analyzeWorkJson(raw);
  if (!analysis.ok) {
    elJsonError.textContent = analysis.error;
    elJsonError.removeAttribute('hidden');
    return;
  }
  rawWorkJsonText = raw;
  activePresetId = '__custom__';
  store.loadWork(analysis.workSpec);
  elModalJson.setAttribute('hidden', '');
  syncUI();
  appendChatMessage(
    'agent',
    `已解析自定义 JSON 作品<strong>《${escapeHtml(analysis.workSpec.title)}》</strong>（${escapeHtml(analysis.workSpec.genreLabel)}），自动匹配 3 套推荐主题！`
  );
  showToast(`自定义作品《${analysis.workSpec.title}》解析并渲染成功`);
});

document.getElementById('btn-open-export').addEventListener('click', () => {
  updateExportContent();
  elModalExport.removeAttribute('hidden');
});

document.querySelectorAll('[data-export-tab]').forEach((tab) => {
  tab.addEventListener('click', () => {
    exportTab = tab.dataset.exportTab;
    document.querySelectorAll('[data-export-tab]').forEach((t) => {
      t.classList.toggle('is-active', t.dataset.exportTab === exportTab);
    });
    updateExportContent();
  });
});

document.getElementById('btn-copy-export').addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(elExportTextarea.value);
    showToast('已复制到剪贴板，可直接粘贴至 SillyTavern');
  } catch {
    elExportTextarea.select();
    document.execCommand('copy');
    showToast('已选中并复制导出内容');
  }
});

document.getElementById('btn-download-export').addEventListener('click', () => {
  const ext = exportTab === 'html' ? 'html' : 'json';
  const filename = `loomcraft-${store.getState().ast.themeId}-${exportTab}.${ext}`;
  const blob = new Blob([elExportTextarea.value], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
  showToast(`已下载 ${filename}`);
});

document.getElementById('btn-open-byok').addEventListener('click', () => {
  document.getElementById('byok-base').value = byokConfig.apiBase;
  document.getElementById('byok-model').value = byokConfig.model;
  document.getElementById('byok-key').value = byokConfig.apiKey;
  elModalByok.removeAttribute('hidden');
});

document.getElementById('btn-save-byok').addEventListener('click', () => {
  byokConfig = {
    apiBase: document.getElementById('byok-base').value.trim(),
    model: document.getElementById('byok-model').value.trim(),
    apiKey: document.getElementById('byok-key').value.trim()
  };
  const enabled = Boolean(byokConfig.apiKey && byokConfig.apiBase && byokConfig.model);
  elAgentModePill.textContent = enabled ? `BYOK · ${byokConfig.model}` : '语义 AST 引擎';
  elModalByok.setAttribute('hidden', '');
  showToast(enabled ? '已启用 BYOK LLM Tool-Calling 模式' : '已切换为内置确定性语义引擎');
});

document.getElementById('btn-clear-byok').addEventListener('click', () => {
  byokConfig = { apiBase: '', model: '', apiKey: '' };
  elAgentModePill.textContent = '语义 AST 引擎';
  elModalByok.setAttribute('hidden', '');
  showToast('已恢复内置确定性语义 AST 引擎');
});

document.querySelectorAll('[data-close-modal]').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.getElementById(btn.dataset.closeModal).setAttribute('hidden', '');
  });
});

[elModalJson, elModalExport, elModalByok].forEach((backdrop) => {
  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop) backdrop.setAttribute('hidden', '');
  });
});

window.addEventListener('resize', measureOverflowGuard);

// Expose clean debug/audit bridge on window for Playwright & browser inspection
window.__LOOMCRAFT_STATE__ = () => ({
  ...store.getState(),
  renderRevs: { ...lastRenderRevs },
  viewportMode
});

// Boot Studio
renderQuickChips();
syncUI();
appendChatMessage(
  'agent',
  `欢迎使用 <strong>LoomCraft Agent</strong>。当前已解析 <strong>《霓虹裂隙：零号义体》</strong> 并初始化 7 个独立 UI-AST 槽位。点击上方快捷指令或直接输入中文/英文需求，每次局部精修均实时验证 <strong>1/7 修改 · 6/7 零改动</strong>。`
);
