/**
 * LoomCraft Agent — SillyTavern Standalone Scoped HTML/CSS & Regex Script JSON Exporter
 */

import { computeSlotHashes, fnv1a64Hex } from './ast-engine.js';
import { THEME_CATALOG } from './presets.js';
import { renderFullStageHtml, compileThemeTokensCss } from './renderer.js';

const THEME_PORTABLE_CSS = {
  'cyber-hud': `
    --lc-bg: #070d17; --lc-surface: rgba(13, 23, 38, 0.88); --lc-surface-2: rgba(16, 31, 51, 0.92);
    --lc-text: #e2f1ff; --lc-muted: #8aa7c7; --lc-accent: #22d3ee; --lc-accent-2: #f43f5e;
    --lc-border: rgba(34, 211, 238, 0.34); --lc-radius: 4px;
    --lc-font-display: 'Orbitron', 'JetBrains Mono', system-ui, sans-serif;
    --lc-font-body: 'Noto Sans SC', system-ui, sans-serif;
  `,
  'ink-scroll': `
    --lc-bg: #f3ead8; --lc-surface: rgba(250, 244, 232, 0.92); --lc-surface-2: rgba(240, 229, 208, 0.94);
    --lc-text: #271f18; --lc-muted: #6c5945; --lc-accent: #b83b2a; --lc-accent-2: #b68b40;
    --lc-border: rgba(182, 139, 64, 0.55); --lc-radius: 3px;
    --lc-font-display: 'Noto Serif SC', 'Songti SC', Georgia, serif;
    --lc-font-body: 'Noto Serif SC', Georgia, serif;
  `,
  'brass-dossier': `
    --lc-bg: #111b17; --lc-surface: rgba(23, 35, 30, 0.92); --lc-surface-2: rgba(31, 46, 40, 0.94);
    --lc-text: #efe4cc; --lc-muted: #a99c80; --lc-accent: #d4a853; --lc-accent-2: #a83232;
    --lc-border: rgba(212, 168, 83, 0.48); --lc-radius: 6px;
    --lc-font-display: 'Cinzel', 'Noto Serif SC', Georgia, serif;
    --lc-font-body: 'Noto Serif SC', Georgia, serif;
  `,
  'orbital-glass': `
    --lc-bg: #070e1d; --lc-surface: rgba(15, 29, 56, 0.72); --lc-surface-2: rgba(22, 41, 76, 0.78);
    --lc-text: #eaf4ff; --lc-muted: #93b0d4; --lc-accent: #38bdf8; --lc-accent-2: #fbbf24;
    --lc-border: rgba(56, 189, 248, 0.34); --lc-radius: 12px;
    --lc-font-display: 'Space Grotesk', 'Noto Sans SC', system-ui, sans-serif;
    --lc-font-body: 'Noto Sans SC', system-ui, sans-serif;
  `
};

/**
 * Generates self-contained, scoped HTML + CSS card snippet that never bleeds into SillyTavern host DOM.
 */
export function exportScopedHtmlCard(ast) {
  const scopeId = `lc-card-${fnv1a64Hex(ast.workId + ast.themeId).slice(0, 6)}`;
  const themeVars = THEME_PORTABLE_CSS[ast.themeId] || THEME_PORTABLE_CSS['cyber-hud'];
  const tokenOverrides = compileThemeTokensCss(ast.slots.themeTokens, `#${scopeId} .lc-stage`);
  const stageMarkup = renderFullStageHtml(ast).trim();

  return `<!-- LoomCraft Agent · Scoped SillyTavern Playable Card (${ast.themeId}) -->
<div id="${scopeId}" class="lc-st-export-root">
<style>
#${scopeId} { ${themeVars} font-family: var(--lc-font-body); color: var(--lc-text); max-width: 780px; margin: 12px auto; box-sizing: border-box; }
#${scopeId} *, #${scopeId} *::before, #${scopeId} *::after { box-sizing: border-box; }
#${scopeId} .lc-stage { position: relative; background: var(--lc-bg); border: 1px solid var(--lc-border); border-radius: var(--lc-radius); padding: 18px; overflow: hidden; }
#${scopeId} .lc-stage-ornaments { display: none; }
#${scopeId} .lc-header-title-row { display: flex; justify-content: space-between; align-items: center; gap: 12px; }
#${scopeId} .lc-work-title { margin: 4px 0 0; font-family: var(--lc-font-display); font-size: 1.3rem; }
#${scopeId} .lc-work-subtitle { margin: 2px 0 0; font-size: 0.78rem; color: var(--lc-muted); }
#${scopeId} .lc-chapter-pill, #${scopeId} .lc-genre-tag, #${scopeId} .lc-seal-chip, #${scopeId} .lc-equip-tag { display: inline-block; padding: 2px 8px; border: 1px solid var(--lc-border); border-radius: 4px; font-size: 0.74rem; }
#${scopeId} .lc-stage-body { display: grid; gap: 14px; margin-top: 14px; grid-template-columns: minmax(0, 1fr); }
#${scopeId} .lc-stage[data-status-placement="right-sidebar"] .lc-stage-body { grid-template-columns: minmax(0, 1fr) 230px; }
#${scopeId} .lc-stage[data-status-placement="right-sidebar"] .lc-slot-statusBar { order: 2; }
#${scopeId} .lc-slot { min-width: 0; }
#${scopeId} .lc-metrics-grid { display: grid; gap: 10px; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); }
#${scopeId} .lc-metric-card, #${scopeId} .lc-scene-inner, #${scopeId} .lc-portrait-inner, #${scopeId} .lc-dialogue-bubble, #${scopeId} .lc-choice-btn { background: var(--lc-surface); border: 1px solid var(--lc-border); border-radius: var(--lc-radius); padding: 10px 12px; }
#${scopeId} .lc-metric-head { display: flex; justify-content: space-between; gap: 8px; font-size: 0.8rem; margin-bottom: 6px; }
#${scopeId} .lc-bar-track { height: 7px; border-radius: 999px; background: rgba(128,128,128,0.22); overflow: hidden; }
#${scopeId} .lc-bar-fill { height: 100%; background: var(--lc-accent); border-radius: 999px; }
#${scopeId} .lc-scalars-row, #${scopeId} .lc-tags-row { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 8px; }
#${scopeId} .lc-scalar-pill { background: var(--lc-surface-2); border: 1px solid var(--lc-border); border-radius: 4px; padding: 4px 8px; font-size: 0.76rem; }
#${scopeId} .lc-dialogue-inner { display: grid; gap: 10px; }
#${scopeId} .lc-dialogue-meta { display: flex; gap: 8px; font-size: 0.76rem; color: var(--lc-muted); margin-bottom: 4px; }
#${scopeId} .lc-dialogue-bubble p { margin: 0; line-height: 1.65; }
#${scopeId} .lc-choice-inner { display: grid; gap: 8px; margin-top: 8px; }
#${scopeId} .lc-choice-inner.is-layout-grid-2 { grid-template-columns: repeat(2, minmax(0, 1fr)); }
#${scopeId} .lc-choice-btn { display: flex; align-items: center; gap: 10px; width: 100%; text-align: left; color: inherit; cursor: pointer; }
#${scopeId} .lc-vermilion-seal { display: inline-flex; padding: 2px 6px; border: 1.5px solid #c93b2b; color: #c93b2b; font-weight: 700; font-size: 0.76rem; }
${tokenOverrides}
@media (max-width: 640px) {
  #${scopeId} .lc-stage[data-status-placement="right-sidebar"] .lc-stage-body { grid-template-columns: minmax(0, 1fr); }
  #${scopeId} .lc-stage[data-status-placement="right-sidebar"] .lc-slot-statusBar { order: 0; }
  #${scopeId} .lc-choice-inner.is-layout-grid-2 { grid-template-columns: minmax(0, 1fr); }
}
</style>
${stageMarkup}
</div>`;
}

/**
 * Generates an import-ready SillyTavern Regex Extension JSON script.
 * Matches `<loomcraft_card>...</loomcraft_card>` or `<status_panel>...</status_panel>` blocks in AI replies.
 */
export function exportSillyTavernRegexJson(ast) {
  const themeMeta = THEME_CATALOG[ast.themeId] || THEME_CATALOG['cyber-hud'];
  const scopedHtml = exportScopedHtmlCard(ast);
  const stableId = `loomcraft-${fnv1a64Hex(ast.workId + ':' + ast.themeId).slice(0, 12)}`;

  // Replace dynamic scene body placeholder with $1 capture group hint for live ST chat rendering
  const replaceTemplate = scopedHtml.replace(
    '<!-- LoomCraft Agent · Scoped SillyTavern Playable Card',
    '<!-- SillyTavern Regex Template ($1 = matched status/scene payload) · LoomCraft'
  );

  return {
    id: stableId,
    scriptName: `[LoomCraft] ${ast.slots.header.title} · ${themeMeta.name}`,
    findRegex: '/<loomcraft_status>([\\s\\S]*?)<\\/loomcraft_status>/gi',
    replaceString: replaceTemplate,
    trimStrings: [],
    placement: [2],
    disabled: false,
    markdownOnly: true,
    promptOnly: false,
    runOnEdit: true,
    substituteRegex: 0,
    minDepth: null,
    maxDepth: null
  };
}

/**
 * Generates the UI-AST Blueprint + 7-Slot Hash Audit Manifest JSON.
 */
export function exportAstBlueprintJson(ast) {
  return {
    exporter: 'LoomCraft Agent v1.0',
    exportedAt: new Date().toISOString(),
    slotHashes: computeSlotHashes(ast),
    ast
  };
}
