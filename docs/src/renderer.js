/**
 * LoomCraft Agent — Pure 7-Slot Stage Renderer & Surgical DOM Patcher
 *
 * Works both as pure HTML string generators (for SSR, unit tests, SillyTavern export)
 * AND as a surgical live DOM updater that ONLY re-renders slots whose FNV-1a hash changed.
 */

import { SLOT_NAMES, computeSlotHashes } from './ast-engine.js';
import { THEME_CATALOG } from './presets.js';

export function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function computeClampedPercent(current, max) {
  const c = Number(current);
  const m = Number(max);
  if (!Number.isFinite(c) || !Number.isFinite(m) || m <= 0) return 0;
  return Math.max(0, Math.min(100, Math.round((c / m) * 100)));
}

function formatMetricNumbers(bar) {
  const cur = Number.isFinite(Number(bar.current)) ? Number(bar.current) : 0;
  const max = Number.isFinite(Number(bar.max)) ? Number(bar.max) : 100;
  const fmt = (n) => (Math.abs(n) >= 10000 ? n.toLocaleString('en-US') : String(n));
  if (bar.unit === '%' && max === 100) {
    return `${fmt(cur)}%`;
  }
  return `${fmt(cur)}/${fmt(max)}${bar.unit ? ` ${bar.unit}` : ''}`;
}

function renderCornerOrnaments(themeId) {
  if (themeId === 'cyber-hud') {
    return `
      <svg class="lc-ornament lc-orn-tl" viewBox="0 0 28 28" aria-hidden="true"><path d="M2 18V2h16M2 8h6" fill="none" stroke="currentColor" stroke-width="2"/></svg>
      <svg class="lc-ornament lc-orn-tr" viewBox="0 0 28 28" aria-hidden="true"><path d="M26 18V2H10M26 8h-6" fill="none" stroke="currentColor" stroke-width="2"/></svg>
      <svg class="lc-ornament lc-orn-bl" viewBox="0 0 28 28" aria-hidden="true"><path d="M2 10v16h16" fill="none" stroke="currentColor" stroke-width="2"/></svg>
      <svg class="lc-ornament lc-orn-br" viewBox="0 0 28 28" aria-hidden="true"><path d="M26 10v16H10" fill="none" stroke="currentColor" stroke-width="2"/></svg>
    `;
  }
  if (themeId === 'ink-scroll') {
    return `
      <svg class="lc-ornament lc-orn-tl" viewBox="0 0 32 32" aria-hidden="true"><path d="M3 26V3h23M9 22V9h13" fill="none" stroke="currentColor" stroke-width="1.5"/></svg>
      <svg class="lc-ornament lc-orn-tr" viewBox="0 0 32 32" aria-hidden="true"><path d="M29 26V3H6M23 22V9H10" fill="none" stroke="currentColor" stroke-width="1.5"/></svg>
      <svg class="lc-ornament lc-orn-bl" viewBox="0 0 32 32" aria-hidden="true"><path d="M3 6v23h23M9 10v13h13" fill="none" stroke="currentColor" stroke-width="1.5"/></svg>
      <svg class="lc-ornament lc-orn-br" viewBox="0 0 32 32" aria-hidden="true"><path d="M29 6v23H6M23 10v13H10" fill="none" stroke="currentColor" stroke-width="1.5"/></svg>
    `;
  }
  if (themeId === 'brass-dossier') {
    return `
      <svg class="lc-ornament lc-orn-tl" viewBox="0 0 32 32" aria-hidden="true"><path d="M4 26V8a4 4 0 0 1 4-4h18M10 10h6v6h-6z" fill="none" stroke="currentColor" stroke-width="1.5"/><circle cx="7" cy="7" r="2" fill="currentColor"/></svg>
      <svg class="lc-ornament lc-orn-tr" viewBox="0 0 32 32" aria-hidden="true"><path d="M28 26V8a4 4 0 0 0-4-4H6M16 10h6v6h-6z" fill="none" stroke="currentColor" stroke-width="1.5"/><circle cx="25" cy="7" r="2" fill="currentColor"/></svg>
      <svg class="lc-ornament lc-orn-bl" viewBox="0 0 32 32" aria-hidden="true"><path d="M4 6v18a4 4 0 0 0 4 4h18" fill="none" stroke="currentColor" stroke-width="1.5"/><circle cx="7" cy="25" r="2" fill="currentColor"/></svg>
      <svg class="lc-ornament lc-orn-br" viewBox="0 0 32 32" aria-hidden="true"><path d="M28 6v18a4 4 0 0 1-4 4H6" fill="none" stroke="currentColor" stroke-width="1.5"/><circle cx="25" cy="25" r="2" fill="currentColor"/></svg>
    `;
  }
  // orbital-glass
  return `
    <svg class="lc-ornament lc-orn-tl" viewBox="0 0 32 32" aria-hidden="true"><path d="M4 16A12 12 0 0 1 16 4" fill="none" stroke="currentColor" stroke-width="1.6"/><circle cx="16" cy="4" r="2" fill="currentColor"/></svg>
    <svg class="lc-ornament lc-orn-tr" viewBox="0 0 32 32" aria-hidden="true"><path d="M28 16A12 12 0 0 0 16 4" fill="none" stroke="currentColor" stroke-width="1.6"/><circle cx="28" cy="16" r="2" fill="currentColor"/></svg>
  `;
}

/**
 * Slot 1: Header
 */
export function renderHeaderSlot(slot, themeId) {
  const themeMeta = THEME_CATALOG[themeId] || THEME_CATALOG['cyber-hud'];
  const alignClass = slot.align === 'center' ? 'is-center' : 'is-left';
  const ornamentClass = slot.ornamentStyle === 'plaque' ? 'is-plaque' : '';
  return `
    <div class="lc-header-inner ${alignClass} ${ornamentClass}">
      <div class="lc-header-meta-row">
        <span class="lc-chapter-pill">${escapeHtml(slot.chapter)}</span>
        <span class="lc-genre-tag">${escapeHtml(slot.genreLabel)}</span>
      </div>
      <div class="lc-header-title-row">
        <div class="lc-header-titles">
          <h1 class="lc-work-title">${escapeHtml(slot.title)}</h1>
          ${slot.showSubtitle && slot.subtitle ? `<p class="lc-work-subtitle">${escapeHtml(slot.subtitle)}</p>` : ''}
        </div>
        <div class="lc-seal-chip" title="${escapeHtml(themeMeta.name)}">
          <span>${escapeHtml(slot.sealText || themeMeta.defaultSealText)}</span>
        </div>
      </div>
    </div>
  `;
}

/**
 * Slot 2: StatusBar (supports classic-top, right-sidebar, compact-top + orbital radial gauges + stress-proof wrapping)
 */
export function renderStatusBarSlot(slot, themeId) {
  const isRadial = themeId === 'orbital-glass' && !slot.compactMode;
  const classes = [
    'lc-status-inner',
    `is-placement-${slot.placement}`,
    `is-palette-${slot.barPalette}`,
    `is-glow-${slot.barGlow}`,
    `is-font-${slot.fontSize}`,
    slot.frostedSurface ? 'is-frosted' : '',
    slot.compactMode ? 'is-compact' : ''
  ]
    .filter(Boolean)
    .join(' ');

  const barsHtml = (slot.bars || [])
    .map((bar) => {
      const pct = computeClampedPercent(bar.current, bar.max);
      const valStr = formatMetricNumbers(bar);
      const toneClass = `is-tone-${bar.tone || 'primary'}`;

      if (isRadial) {
        const radius = 21;
        const circ = 2 * Math.PI * radius;
        const offset = circ - (pct / 100) * circ;
        return `
          <div class="lc-metric-card lc-metric-radial ${toneClass}">
            <div class="lc-radial-wrap" aria-hidden="true">
              <svg viewBox="0 0 54 54" class="lc-radial-svg">
                <circle class="lc-radial-track" cx="27" cy="27" r="${radius}" />
                <circle class="lc-radial-fill" cx="27" cy="27" r="${radius}"
                  stroke-dasharray="${circ.toFixed(2)}"
                  stroke-dashoffset="${offset.toFixed(2)}" />
              </svg>
              <span class="lc-radial-pct">${pct}%</span>
            </div>
            <div class="lc-metric-radial-info">
              <span class="lc-metric-label">${escapeHtml(bar.label)}</span>
              <span class="lc-metric-value">${escapeHtml(valStr)}</span>
            </div>
          </div>
        `;
      }

      return `
        <div class="lc-metric-card ${toneClass}">
          <div class="lc-metric-head">
            <span class="lc-metric-label">${escapeHtml(bar.label)}</span>
            <span class="lc-metric-value">${escapeHtml(valStr)}</span>
          </div>
          <div class="lc-bar-track" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100">
            <div class="lc-bar-fill" style="width: ${pct}%"></div>
          </div>
        </div>
      `;
    })
    .join('');

  const scalarsHtml = (slot.scalars || [])
    .map(
      (sc) => `
      <div class="lc-scalar-pill">
        <span class="lc-scalar-label">${escapeHtml(sc.label)}</span>
        <span class="lc-scalar-value">${escapeHtml(sc.value)}</span>
      </div>
    `
    )
    .join('');

  const locationHtml = slot.showLocation
    ? `
      <div class="lc-location-row">
        <span class="lc-loc-dot" aria-hidden="true"></span>
        <span class="lc-loc-prefix">坐标</span>
        <span class="lc-loc-text">${escapeHtml(slot.location)}</span>
      </div>
    `
    : '';

  const tagsHtml =
    slot.showTags && Array.isArray(slot.tags) && slot.tags.length > 0 && !slot.compactMode
      ? `
      <div class="lc-tags-row">
        ${slot.tags.map((t) => `<span class="lc-equip-tag">${escapeHtml(t)}</span>`).join('')}
      </div>
    `
      : '';

  const stressBanner = slot.stressLabel
    ? `<div class="lc-stress-badge"><span>⚡ ${escapeHtml(slot.stressLabel)}</span></div>`
    : '';

  return `
    <div class="${classes}">
      ${stressBanner}
      <div class="lc-metrics-grid">${barsHtml}</div>
      ${scalarsHtml ? `<div class="lc-scalars-row">${scalarsHtml}</div>` : ''}
      ${locationHtml}
      ${tagsHtml}
    </div>
  `;
}

/**
 * Slot 3: SceneBanner
 */
export function renderSceneBannerSlot(slot) {
  const compactClass = slot.compact ? 'is-compact' : '';
  return `
    <div class="lc-scene-inner ${compactClass}">
      <div class="lc-scene-head">
        <div class="lc-scene-title-wrap">
          <span class="lc-scene-kicker">SCENE // 当前场景</span>
          <h2 class="lc-scene-title">${escapeHtml(slot.title)}</h2>
        </div>
        <div class="lc-scene-right">
          ${
            slot.sealBadge
              ? `<span class="lc-vermilion-seal" aria-label="朱砂印章">${escapeHtml(slot.sealText || '敕令')}</span>`
              : ''
          }
          <span class="lc-scene-time">${escapeHtml(slot.timestamp)}</span>
        </div>
      </div>
      ${!slot.compact && slot.atmosphere ? `<p class="lc-scene-atmosphere">${escapeHtml(slot.atmosphere)}</p>` : ''}
    </div>
  `;
}

/**
 * Slot 4: PortraitPanel
 */
export function renderPortraitPanelSlot(slot, themeId) {
  if (!slot.visible) {
    return `<div class="lc-portrait-hidden-note">角色立绘卡已局部隐藏（可发指令“显示角色立绘卡”恢复）</div>`;
  }
  const frameClass = `is-frame-${slot.frameAccent || 'default'}`;
  const sigilSvg =
    themeId === 'ink-scroll'
      ? `<svg class="lc-sigil-ring" viewBox="0 0 64 64" aria-hidden="true"><rect x="4" y="4" width="56" height="56" rx="4" fill="none" stroke="currentColor" stroke-width="1.5" stroke-dasharray="4 3"/></svg>`
      : themeId === 'orbital-glass'
        ? `<svg class="lc-sigil-ring" viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="28" fill="none" stroke="currentColor" stroke-width="1.5" stroke-dasharray="14 6"/><circle cx="32" cy="32" r="22" fill="none" stroke="currentColor" stroke-width="1" opacity="0.5"/></svg>`
        : `<svg class="lc-sigil-ring" viewBox="0 0 64 64" aria-hidden="true"><polygon points="32,3 59,18 59,46 32,61 5,46 5,18" fill="none" stroke="currentColor" stroke-width="1.5"/></svg>`;

  return `
    <div class="lc-portrait-inner ${frameClass}">
      <div class="lc-portrait-emblem">
        ${sigilSvg}
        <span class="lc-portrait-monogram">${escapeHtml(slot.monogram)}</span>
      </div>
      <div class="lc-portrait-meta">
        <div class="lc-portrait-name-row">
          <strong class="lc-portrait-name">${escapeHtml(slot.name)}</strong>
          <span class="lc-portrait-status">${escapeHtml(slot.statusNote)}</span>
        </div>
        <div class="lc-portrait-sub">
          <span>${escapeHtml(slot.role)}</span>
          <span class="lc-dot-sep">·</span>
          <span>${escapeHtml(slot.faction)}</span>
        </div>
      </div>
    </div>
  `;
}

/**
 * Slot 5: DialogueStream
 */
export function renderDialogueStreamSlot(slot) {
  const classes = [
    'lc-dialogue-inner',
    `is-bubble-${slot.bubbleStyle || 'theme-default'}`,
    `is-density-${slot.density || 'normal'}`
  ].join(' ');

  const entriesHtml = (slot.entries || [])
    .map(
      (entry) => `
      <article class="lc-dialogue-item is-side-${entry.side === 'player' ? 'player' : 'npc'}">
        <header class="lc-dialogue-meta">
          <span class="lc-speaker-name">${escapeHtml(entry.speaker)}</span>
          <span class="lc-speaker-role">${escapeHtml(entry.role)}</span>
          <span class="lc-dialogue-time">${escapeHtml(entry.time)}</span>
        </header>
        <div class="lc-dialogue-bubble">
          <p>${escapeHtml(entry.text)}</p>
        </div>
      </article>
    `
    )
    .join('');

  return `<div class="${classes}">${entriesHtml}</div>`;
}

/**
 * Slot 6: ChoiceDock
 */
export function renderChoiceDockSlot(slot) {
  const classes = [
    'lc-choice-inner',
    `is-layout-${slot.layout || 'stack'}`,
    `is-card-${slot.cardStyle || 'default'}`
  ].join(' ');

  const itemsHtml = (slot.choices || [])
    .map(
      (choice, idx) => `
      <button type="button" class="lc-choice-btn" data-choice-index="${idx}">
        <span class="lc-choice-code">${escapeHtml(choice.code)}</span>
        <span class="lc-choice-body">
          <span class="lc-choice-label">${escapeHtml(choice.label)}</span>
          ${slot.showHints && choice.hint ? `<span class="lc-choice-hint">${escapeHtml(choice.hint)}</span>` : ''}
        </span>
        <span class="lc-choice-arrow" aria-hidden="true">→</span>
      </button>
    `
    )
    .join('');

  return `
    <div class="lc-choice-header">
      <span class="lc-choice-kicker">DECISION DOCK · 剧情抉择</span>
      <span class="lc-choice-tip">点击选项可推进一回合交互</span>
    </div>
    <div class="${classes}">${itemsHtml}</div>
  `;
}

/**
 * Slot 7: ThemeTokens (compiled into scoped CSS custom property overrides)
 */
export function compileThemeTokensCss(slot, scopeSelector = '.lc-stage') {
  const vars = [];
  if (slot.backdropDim === 'deep') {
    vars.push('--lc-token-dim-filter: brightness(0.84) contrast(1.08);');
    vars.push('--lc-token-surface-alpha: 0.94;');
  } else if (slot.backdropDim === 'soft') {
    vars.push('--lc-token-dim-filter: brightness(1.06) saturate(1.04);');
    vars.push('--lc-token-surface-alpha: 0.78;');
  }

  if (slot.borderContrast === 'high') {
    vars.push('--lc-token-border-alpha: 0.88;');
    vars.push('--lc-token-border-width: 1.5px;');
    vars.push('--lc-token-outer-shadow: 0 0 0 1px var(--lc-accent), 0 18px 48px rgba(0,0,0,0.45);');
  } else if (slot.borderContrast === 'subtle') {
    vars.push('--lc-token-border-alpha: 0.22;');
  }

  if (slot.glassIntensity === 'high') {
    vars.push('--lc-token-blur: 18px;');
  }

  if (slot.accentOverride === 'gold') {
    vars.push('--lc-accent: #e5b85c;');
    vars.push('--lc-accent-soft: rgba(229, 184, 92, 0.18);');
  } else if (slot.accentOverride === 'crimson') {
    vars.push('--lc-accent: #f43f5e;');
    vars.push('--lc-accent-soft: rgba(244, 63, 94, 0.18);');
  } else if (slot.accentOverride === 'cyan') {
    vars.push('--lc-accent: #22d3ee;');
    vars.push('--lc-accent-soft: rgba(34, 211, 238, 0.18);');
  } else if (slot.accentOverride === 'emerald') {
    vars.push('--lc-accent: #34d399;');
    vars.push('--lc-accent-soft: rgba(52, 211, 153, 0.18);');
  }

  if (slot.cornerRadius === 'sharp') {
    vars.push('--lc-radius: 2px;');
  } else if (slot.cornerRadius === 'rounded') {
    vars.push('--lc-radius: 16px;');
  }

  if (vars.length === 0) {
    return `${scopeSelector} { /* themeTokens: default */ }`;
  }
  return `${scopeSelector} {\n  ${vars.join('\n  ')}\n}`;
}

export function renderSlotHtml(slotName, ast) {
  const slot = ast.slots[slotName];
  switch (slotName) {
    case 'header':
      return renderHeaderSlot(slot, ast.themeId);
    case 'statusBar':
      return renderStatusBarSlot(slot, ast.themeId);
    case 'sceneBanner':
      return renderSceneBannerSlot(slot);
    case 'portraitPanel':
      return renderPortraitPanelSlot(slot, ast.themeId);
    case 'dialogueStream':
      return renderDialogueStreamSlot(slot);
    case 'choiceDock':
      return renderChoiceDockSlot(slot);
    case 'themeTokens':
      return compileThemeTokensCss(slot);
    default:
      return '';
  }
}

/**
 * Full Stage HTML generator (used on initial mount and static export).
 */
export function renderFullStageHtml(ast) {
  const hashes = computeSlotHashes(ast);
  return `
    <div class="lc-stage lc-theme-${escapeHtml(ast.themeId)}"
         data-theme="${escapeHtml(ast.themeId)}"
         data-status-placement="${escapeHtml(ast.slots.statusBar.placement)}"
         data-backdrop-dim="${escapeHtml(ast.slots.themeTokens.backdropDim)}"
         data-border-contrast="${escapeHtml(ast.slots.themeTokens.borderContrast)}">
      <style data-slot="themeTokens" data-slot-hash="${hashes.themeTokens}" data-render-rev="1">${renderSlotHtml('themeTokens', ast)}</style>
      <div class="lc-stage-ornaments" aria-hidden="true">${renderCornerOrnaments(ast.themeId)}</div>
      <div class="lc-stage-chrome">
        <section class="lc-slot lc-slot-header" data-slot="header" data-slot-hash="${hashes.header}" data-render-rev="1">
          ${renderSlotHtml('header', ast)}
        </section>

        <div class="lc-stage-body">
          <aside class="lc-slot lc-slot-statusBar" data-slot="statusBar" data-slot-hash="${hashes.statusBar}" data-render-rev="1">
            ${renderSlotHtml('statusBar', ast)}
          </aside>

          <div class="lc-stage-main">
            <section class="lc-slot lc-slot-sceneBanner" data-slot="sceneBanner" data-slot-hash="${hashes.sceneBanner}" data-render-rev="1">
              ${renderSlotHtml('sceneBanner', ast)}
            </section>
            <section class="lc-slot lc-slot-portraitPanel" data-slot="portraitPanel" data-slot-hash="${hashes.portraitPanel}" data-render-rev="1">
              ${renderSlotHtml('portraitPanel', ast)}
            </section>
            <section class="lc-slot lc-slot-dialogueStream" data-slot="dialogueStream" data-slot-hash="${hashes.dialogueStream}" data-render-rev="1">
              ${renderSlotHtml('dialogueStream', ast)}
            </section>
            <section class="lc-slot lc-slot-choiceDock" data-slot="choiceDock" data-slot-hash="${hashes.choiceDock}" data-render-rev="1">
              ${renderSlotHtml('choiceDock', ast)}
            </section>
          </div>
        </div>
      </div>
    </div>
  `;
}

/**
 * Surgical Live DOM Patcher.
 * - Full remount ONLY if the root stage doesn't exist or themeId switched.
 * - On any Scoped AST Patch (or Undo/Redo within the same theme), checks every slot's FNV-1a hash
 *   and ONLY mutates the DOM node of slots whose hash actually changed!
 * Returns { mode: 'mount' | 'patch', updatedSlots: string[], renderRevs: Record<string, number> }.
 */
export function mountOrPatchStage(containerEl, ast, highlightSlot = null) {
  const hashes = computeSlotHashes(ast);
  const existingStage = containerEl.querySelector('.lc-stage');

  if (!existingStage || existingStage.dataset.theme !== ast.themeId) {
    containerEl.innerHTML = renderFullStageHtml(ast);
    const revs = {};
    for (const s of SLOT_NAMES) revs[s] = 1;
    return { mode: 'mount', updatedSlots: [...SLOT_NAMES], renderRevs: revs };
  }

  // Sync stage-level layout & token attributes without disturbing unaffected slots
  existingStage.dataset.statusPlacement = ast.slots.statusBar.placement;
  existingStage.dataset.backdropDim = ast.slots.themeTokens.backdropDim;
  existingStage.dataset.borderContrast = ast.slots.themeTokens.borderContrast;

  const updatedSlots = [];
  const renderRevs = {};

  for (const slotName of SLOT_NAMES) {
    const slotEl = existingStage.querySelector(`[data-slot="${slotName}"]`);
    if (!slotEl) continue;

    const prevHash = slotEl.dataset.slotHash;
    const prevRev = Number(slotEl.dataset.renderRev || '1');

    if (prevHash !== hashes[slotName]) {
      const nextContent = renderSlotHtml(slotName, ast);
      if (slotName === 'themeTokens') {
        slotEl.textContent = nextContent;
      } else {
        slotEl.innerHTML = nextContent;
      }
      const nextRev = prevRev + 1;
      slotEl.dataset.slotHash = hashes[slotName];
      slotEl.dataset.renderRev = String(nextRev);
      updatedSlots.push(slotName);
      renderRevs[slotName] = nextRev;

      if (slotName !== 'themeTokens' && (!highlightSlot || highlightSlot === slotName)) {
        slotEl.classList.remove('lc-slot-flash');
        // Force reflow for replayable flash highlight
        void slotEl.offsetWidth;
        slotEl.classList.add('lc-slot-flash');
      }
    } else {
      renderRevs[slotName] = prevRev;
    }
  }

  return { mode: 'patch', updatedSlots, renderRevs };
}
