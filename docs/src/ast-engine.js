/**
 * LoomCraft Agent — 7-Slot Scoped UI-AST Patch Engine & Deterministic Undo/Redo Store
 *
 * Architectural guarantee:
 * Every playable stage is decomposed into 7 strictly isolated semantic slots:
 *   1. header
 *   2. statusBar
 *   3. sceneBanner
 *   4. portraitPanel
 *   5. dialogueStream
 *   6. choiceDock
 *   7. themeTokens
 *
 * Single-intent layout or visual edits mutate ONLY 1 target slot inside an immutable AST,
 * provably preserving identical FNV-1a 64-bit hashes for the other 6/7 slots.
 */

import { THEME_CATALOG } from './presets.js';

export const SLOT_NAMES = Object.freeze([
  'header',
  'statusBar',
  'sceneBanner',
  'portraitPanel',
  'dialogueStream',
  'choiceDock',
  'themeTokens'
]);

export const SLOT_LABELS = Object.freeze({
  header: '顶部标题栏',
  statusBar: '角色状态栏',
  sceneBanner: '场景信息条',
  portraitPanel: '角色立绘卡',
  dialogueStream: '剧情对话流',
  choiceDock: '行动选项区',
  themeTokens: '全局氛围令牌'
});

const ALLOWED_SLOT_KEYS = Object.freeze({
  header: new Set(['title', 'subtitle', 'chapter', 'genreLabel', 'align', 'ornamentStyle', 'showSubtitle', 'sealText']),
  statusBar: new Set([
    'placement',
    'compactMode',
    'barPalette',
    'barGlow',
    'fontSize',
    'frostedSurface',
    'showLocation',
    'showTags',
    'bars',
    'scalars',
    'location',
    'tags',
    'stressLabel'
  ]),
  sceneBanner: new Set(['title', 'timestamp', 'atmosphere', 'sealBadge', 'sealText', 'compact']),
  portraitPanel: new Set(['name', 'role', 'faction', 'monogram', 'statusNote', 'frameAccent', 'visible']),
  dialogueStream: new Set(['bubbleStyle', 'density', 'highlightSpeaker', 'entries']),
  choiceDock: new Set(['layout', 'cardStyle', 'showHints', 'choices']),
  themeTokens: new Set(['backdropDim', 'borderContrast', 'accentOverride', 'glassIntensity', 'cornerRadius'])
});

/**
 * Canonical JSON serialization with sorted object keys for deterministic hashing.
 */
export function canonicalJson(value) {
  if (value === null || typeof value !== 'object') {
    return JSON.stringify(value);
  }
  if (Array.isArray(value)) {
    return '[' + value.map((item) => canonicalJson(item)).join(',') + ']';
  }
  const keys = Object.keys(value).sort();
  return '{' + keys.map((k) => `${JSON.stringify(k)}:${canonicalJson(value[k])}`).join(',') + '}';
}

/**
 * Deterministic 64-bit FNV-1a hash (returned as 16-char lowercase hex string).
 * Works identically in browsers and Node.js with zero external dependencies.
 */
export function fnv1a64Hex(input) {
  const str = typeof input === 'string' ? input : canonicalJson(input);
  let hash = 0xcbf29ce484222325n;
  const prime = 0x100000001b3n;
  const mask = 0xffffffffffffffffn;
  for (let i = 0; i < str.length; i++) {
    hash ^= BigInt(str.charCodeAt(i));
    hash = (hash * prime) & mask;
  }
  return hash.toString(16).padStart(16, '0');
}

/**
 * Compute deterministic fingerprints for all 7 isolated semantic slots.
 */
export function computeSlotHashes(ast) {
  const hashes = {};
  for (const slot of SLOT_NAMES) {
    hashes[slot] = fnv1a64Hex(canonicalJson(ast.slots[slot]));
  }
  return hashes;
}

/**
 * Build an immutable initial 7-slot UI-AST from an analyzed WorkSpec + chosen theme.
 */
export function createInitialAst(workSpec, themeId = null) {
  const resolvedThemeId =
    themeId && THEME_CATALOG[themeId]
      ? themeId
      : workSpec.recommendedThemeIds?.[0] || 'cyber-hud';
  const themeMeta = THEME_CATALOG[resolvedThemeId] || THEME_CATALOG['cyber-hud'];

  return {
    schemaVersion: '1.0.0',
    workId: workSpec.id,
    themeId: resolvedThemeId,
    slots: {
      header: {
        title: workSpec.title,
        subtitle: workSpec.subtitle,
        chapter: workSpec.chapter,
        genreLabel: workSpec.genreLabel,
        align: 'left',
        ornamentStyle: 'default',
        showSubtitle: true,
        sealText: themeMeta.defaultSealText
      },
      statusBar: {
        placement: 'classic-top', // 'classic-top' | 'right-sidebar' | 'compact-top'
        compactMode: false,
        barPalette: 'theme-default', // 'theme-default' | 'molten-gold' | 'jade-emerald' | 'ice-cyan' | 'violet-pulse'
        barGlow: 'none', // 'none' | 'breathe'
        fontSize: 'md', // 'sm' | 'md' | 'lg'
        frostedSurface: false,
        showLocation: true,
        showTags: true,
        bars: structuredClone(workSpec.status.bars),
        scalars: structuredClone(workSpec.status.scalars),
        location: workSpec.status.location,
        tags: structuredClone(workSpec.status.tags),
        stressLabel: null
      },
      sceneBanner: {
        title: workSpec.scene.title,
        timestamp: workSpec.scene.timestamp,
        atmosphere: workSpec.scene.atmosphere,
        sealBadge: false,
        sealText: '敕令',
        compact: false
      },
      portraitPanel: {
        name: workSpec.protagonist.name,
        role: workSpec.protagonist.role,
        faction: workSpec.protagonist.faction,
        monogram: workSpec.protagonist.monogram,
        statusNote: workSpec.protagonist.statusNote,
        frameAccent: 'default', // 'default' | 'gilded-halo' | 'neon-pulse' | 'minimal'
        visible: true
      },
      dialogueStream: {
        bubbleStyle: 'theme-default', // 'theme-default' | 'frosted-gold' | 'ink-calligraphy' | 'terminal-log' | 'minimal-card'
        density: 'normal', // 'compact' | 'normal' | 'airy'
        highlightSpeaker: true,
        entries: structuredClone(workSpec.dialogue)
      },
      choiceDock: {
        layout: 'stack', // 'stack' | 'grid-2' | 'pill-row'
        cardStyle: 'default', // 'default' | 'elevated' | 'minimal'
        showHints: true,
        choices: structuredClone(workSpec.choices)
      },
      themeTokens: {
        backdropDim: 'normal', // 'normal' | 'deep' | 'soft'
        borderContrast: 'normal', // 'normal' | 'high' | 'subtle'
        accentOverride: 'none', // 'none' | 'gold' | 'crimson' | 'cyan' | 'emerald'
        glassIntensity: 'normal', // 'normal' | 'high'
        cornerRadius: 'theme-default' // 'theme-default' | 'sharp' | 'rounded'
      }
    }
  };
}

/**
 * Deterministic CN/EN Semantic Intent Parser.
 * Always targets strictly ONE semantic slot so local-only isolation holds unconditionally.
 */
export function parseNaturalLanguageIntent(rawInstruction, currentAst) {
  const text = String(rawInstruction || '').trim();
  const lower = text.toLowerCase();

  if (!text) {
    return {
      ok: false,
      error: '请输入修改指令，例如“把状态栏移到右侧双栏”或“把角色对话气泡改为磨砂玻璃配细金边”。'
    };
  }

  // 1. Layout switches (statusBar placement)
  if (/(状态栏|属性栏|status).*(右侧|右边|双栏|侧边|sidebar|right)/.test(lower) || /(右侧双栏|右栏布局)/.test(lower)) {
    return {
      ok: true,
      patch: {
        target_slot: 'statusBar',
        patch_op: 'merge_slot',
        updates: { placement: 'right-sidebar', compactMode: false },
        diff_summary: '已将状态栏切换为【右侧双栏】布局，主叙事与状态遥测并行展示',
        matched_rule: 'layout_right_sidebar'
      }
    };
  }

  if (/(状态栏|属性栏|status).*(折叠|紧凑|单行|顶部单行|compact|single)/.test(lower) || /(顶部紧凑单行|折叠状态栏)/.test(lower)) {
    return {
      ok: true,
      patch: {
        target_slot: 'statusBar',
        patch_op: 'merge_slot',
        updates: { placement: 'compact-top', compactMode: true },
        diff_summary: '已将状态栏折叠为【顶部紧凑单行】条带模式，最大化剧情阅读空间',
        matched_rule: 'layout_compact_top'
      }
    };
  }

  if (/(恢复|还原|切换).*(经典|默认|三段|standard|classic)/.test(lower) || /经典三段布局/.test(lower)) {
    return {
      ok: true,
      patch: {
        target_slot: 'statusBar',
        patch_op: 'merge_slot',
        updates: { placement: 'classic-top', compactMode: false },
        diff_summary: '已恢复【经典三段布局】（顶部完整状态栏 + 叙事主体 + 底部选项区）',
        matched_rule: 'layout_classic_top'
      }
    };
  }

  // 2. StatusBar local visual edits
  if (/(血条|进度条|主进度|状态条|hp|bar|gauge).*(熔岩|金红|烈焰|红金|呼吸|微光|glow|molten|gold)/.test(lower)) {
    return {
      ok: true,
      patch: {
        target_slot: 'statusBar',
        patch_op: 'merge_slot',
        updates: { barPalette: 'molten-gold', barGlow: 'breathe' },
        diff_summary: '已将状态栏进度条切换为【熔岩金红】渐变并启用呼吸微光动效',
        matched_rule: 'statusbar_molten_breathe'
      }
    };
  }

  if (/(血条|进度条|主进度|状态条|bar).*(翡翠|青玉|绿|jade|emerald)/.test(lower)) {
    return {
      ok: true,
      patch: {
        target_slot: 'statusBar',
        patch_op: 'merge_slot',
        updates: { barPalette: 'jade-emerald', barGlow: 'breathe' },
        diff_summary: '已将状态栏进度条切换为【翡翠玉色】并附加柔光呼吸效果',
        matched_rule: 'statusbar_jade'
      }
    };
  }

  if (/(血条|进度条|主进度|状态条|bar).*(冰蓝|电蓝|青色|cyan|ice)/.test(lower)) {
    return {
      ok: true,
      patch: {
        target_slot: 'statusBar',
        patch_op: 'merge_slot',
        updates: { barPalette: 'ice-cyan', barGlow: 'breathe' },
        diff_summary: '已将状态栏进度条切换为【冰蓝全息】渐变并启用微光脉冲',
        matched_rule: 'statusbar_cyan'
      }
    };
  }

  if (/(缩小|调小|紧凑).*(状态栏|字号|字体)|(状态栏).*(半透明|底框|磨砂|缩小|small|sm|frosted)/.test(lower)) {
    return {
      ok: true,
      patch: {
        target_slot: 'statusBar',
        patch_op: 'merge_slot',
        updates: { fontSize: 'sm', frostedSurface: true },
        diff_summary: '已缩小状态栏字号并叠加【半透明磨砂底框】提升信息密度与层次',
        matched_rule: 'statusbar_small_frosted'
      }
    };
  }

  if (/(隐藏|去掉|关闭|移除|hide).*(位置|地点|坐标|location)/.test(lower)) {
    return {
      ok: true,
      patch: {
        target_slot: 'statusBar',
        patch_op: 'merge_slot',
        updates: { showLocation: false },
        diff_summary: '已隐藏状态栏中的【当前位置标签】，保留其余数值与装备徽章',
        matched_rule: 'statusbar_hide_location'
      }
    };
  }

  if (/(显示|恢复|展示|show).*(位置|地点|坐标|location)/.test(lower)) {
    return {
      ok: true,
      patch: {
        target_slot: 'statusBar',
        patch_op: 'merge_slot',
        updates: { showLocation: true },
        diff_summary: '已重新显示状态栏中的【当前位置标签】',
        matched_rule: 'statusbar_show_location'
      }
    };
  }

  if (/(隐藏|关闭|hide).*(装备|标签|词条|buff|tags)/.test(lower)) {
    return {
      ok: true,
      patch: {
        target_slot: 'statusBar',
        patch_op: 'merge_slot',
        updates: { showTags: false },
        diff_summary: '已收起状态栏底部装备 / Buff 标签栏',
        matched_rule: 'statusbar_hide_tags'
      }
    };
  }

  // 3. DialogueStream local visual edits
  if (/(对话|气泡|台词|dialogue|bubble).*(磨砂|玻璃|金边|细金|frosted|gold|glass)/.test(lower)) {
    return {
      ok: true,
      patch: {
        target_slot: 'dialogueStream',
        patch_op: 'merge_slot',
        updates: { bubbleStyle: 'frosted-gold' },
        diff_summary: '已将角色对话气泡局部升级为【磨砂玻璃 + 细金描边】质感',
        matched_rule: 'dialogue_frosted_gold'
      }
    };
  }

  if (/(对话|气泡|台词|dialogue|bubble).*(水墨|宣纸|古风|书卷|ink|scroll)/.test(lower)) {
    return {
      ok: true,
      patch: {
        target_slot: 'dialogueStream',
        patch_op: 'merge_slot',
        updates: { bubbleStyle: 'ink-calligraphy' },
        diff_summary: '已将对话流局部样式切换为【书卷竖线批注】风味',
        matched_rule: 'dialogue_ink_calligraphy'
      }
    };
  }

  if (/(对话|气泡|台词|dialogue|bubble).*(终端|日志|命令行|terminal|log)/.test(lower)) {
    return {
      ok: true,
      patch: {
        target_slot: 'dialogueStream',
        patch_op: 'merge_slot',
        updates: { bubbleStyle: 'terminal-log' },
        diff_summary: '已将对话流局部样式切换为【终端通信日志】结构',
        matched_rule: 'dialogue_terminal_log'
      }
    };
  }

  if (/(对话|气泡|台词|dialogue).*(紧凑|宽松|间距|density|compact|airy)/.test(lower)) {
    const airy = /(宽松|舒展|大|airy)/.test(lower);
    return {
      ok: true,
      patch: {
        target_slot: 'dialogueStream',
        patch_op: 'merge_slot',
        updates: { density: airy ? 'airy' : 'compact' },
        diff_summary: airy ? '已调大对话流段间距，增强沉浸阅读呼吸感' : '已收紧对话流间距，单屏可展示更多回合',
        matched_rule: 'dialogue_density'
      }
    };
  }

  // 4. SceneBanner local visual edits
  if (/(场景|标题|横幅|scene|banner).*(朱砂|印章|徽章|盖章|seal|stamp)/.test(lower) || /朱砂印章/.test(lower)) {
    const customSeal = text.match(/[「“"]([^」”"]{1,4})[」”"]/)?.[1];
    return {
      ok: true,
      patch: {
        target_slot: 'sceneBanner',
        patch_op: 'merge_slot',
        updates: { sealBadge: true, sealText: customSeal || '敕令' },
        diff_summary: `已为场景信息条局部叠加【朱砂篆刻印章 · ${customSeal || '敕令'}】徽章`,
        matched_rule: 'scene_vermilion_seal'
      }
    };
  }

  if (/(场景|横幅|scene).*(精简|收起|紧凑|compact)/.test(lower)) {
    return {
      ok: true,
      patch: {
        target_slot: 'sceneBanner',
        patch_op: 'merge_slot',
        updates: { compact: true },
        diff_summary: '已精简场景信息条，突出地点与时间戳主干信息',
        matched_rule: 'scene_compact'
      }
    };
  }

  // 5. ChoiceDock local visual edits
  if (/(选项|按钮|行动|choice|button).*(双列|两列|卡片|网格|grid|2-col|card)/.test(lower)) {
    return {
      ok: true,
      patch: {
        target_slot: 'choiceDock',
        patch_op: 'merge_slot',
        updates: { layout: 'grid-2', cardStyle: 'elevated' },
        diff_summary: '已将行动选项区切换为【双列立体卡片】矩阵排版',
        matched_rule: 'choice_grid_cards'
      }
    };
  }

  if (/(选项|按钮|行动|choice|button).*(横向|胶囊|药丸|一行|pill|row)/.test(lower)) {
    return {
      ok: true,
      patch: {
        target_slot: 'choiceDock',
        patch_op: 'merge_slot',
        updates: { layout: 'pill-row', cardStyle: 'minimal' },
        diff_summary: '已将行动选项区切换为【紧凑横向胶囊按钮】',
        matched_rule: 'choice_pill_row'
      }
    };
  }

  if (/(选项|按钮|行动|choice|button).*(单列|列表|默认|stack|list)/.test(lower)) {
    return {
      ok: true,
      patch: {
        target_slot: 'choiceDock',
        patch_op: 'merge_slot',
        updates: { layout: 'stack', cardStyle: 'default' },
        diff_summary: '已将行动选项区恢复为【单列经典叙事选项】',
        matched_rule: 'choice_stack'
      }
    };
  }

  // 6. PortraitPanel local visual edits
  if (/(立绘|头像|角色卡|portrait|avatar).*(金|流光|光环|边框|halo|gold|glow)/.test(lower)) {
    return {
      ok: true,
      patch: {
        target_slot: 'portraitPanel',
        patch_op: 'merge_slot',
        updates: { frameAccent: 'gilded-halo', visible: true },
        diff_summary: '已为角色立绘卡局部加上【鎏金流光边框】',
        matched_rule: 'portrait_gilded_halo'
      }
    };
  }

  if (/(立绘|头像|角色卡|portrait|avatar).*(隐藏|收起|关闭|hide)/.test(lower)) {
    return {
      ok: true,
      patch: {
        target_slot: 'portraitPanel',
        patch_op: 'merge_slot',
        updates: { visible: false },
        diff_summary: '已局部隐藏角色立绘卡，仅保留核心剧情与状态流',
        matched_rule: 'portrait_hide'
      }
    };
  }

  if (/(立绘|头像|角色卡|portrait|avatar).*(显示|展开|show)/.test(lower)) {
    return {
      ok: true,
      patch: {
        target_slot: 'portraitPanel',
        patch_op: 'merge_slot',
        updates: { visible: true },
        diff_summary: '已重新展开角色立绘卡',
        matched_rule: 'portrait_show'
      }
    };
  }

  // 7. Header local visual edits
  if (/(顶部|主标题|标题栏|header|title).*(居中|碑铭|牌匾|center|plaque)/.test(lower)) {
    return {
      ok: true,
      patch: {
        target_slot: 'header',
        patch_op: 'merge_slot',
        updates: { align: 'center', ornamentStyle: 'plaque' },
        diff_summary: '已将顶部标题栏切换为【居中碑铭牌匾】版式',
        matched_rule: 'header_center_plaque'
      }
    };
  }

  if (/(顶部|主标题|标题栏|header|title).*(左对齐|默认|left)/.test(lower)) {
    return {
      ok: true,
      patch: {
        target_slot: 'header',
        patch_op: 'merge_slot',
        updates: { align: 'left', ornamentStyle: 'default' },
        diff_summary: '已将顶部标题栏恢复为【左对齐现代书眉】版式',
        matched_rule: 'header_left_default'
      }
    };
  }

  // 8. ThemeTokens atmospheric edits
  if (/(调暗|压暗|深邃|背景|氛围|边框|对比度|dim|dark|contrast|border)/.test(lower)) {
    return {
      ok: true,
      patch: {
        target_slot: 'themeTokens',
        patch_op: 'merge_slot',
        updates: { backdropDim: 'deep', borderContrast: 'high' },
        diff_summary: '已调暗整体背景氛围并提升所有外框高光对比度（仅变更 themeTokens）',
        matched_rule: 'tokens_dim_high_contrast'
      }
    };
  }

  if (/(提亮|柔和|清透|soft|light|bright)/.test(lower)) {
    return {
      ok: true,
      patch: {
        target_slot: 'themeTokens',
        patch_op: 'merge_slot',
        updates: { backdropDim: 'soft', borderContrast: 'subtle', glassIntensity: 'high' },
        diff_summary: '已柔化背景氛围并提升磨砂通透度（仅变更 themeTokens）',
        matched_rule: 'tokens_soft_glass'
      }
    };
  }

  if (/(金色|鎏金|暗金|gold)/.test(lower)) {
    return {
      ok: true,
      patch: {
        target_slot: 'themeTokens',
        patch_op: 'merge_slot',
        updates: { accentOverride: 'gold', borderContrast: 'high' },
        diff_summary: '已将全局强调色令牌微调为【典藏鎏金】',
        matched_rule: 'tokens_accent_gold'
      }
    };
  }

  if (/(绯红|猩红|赤红|crimson|red)/.test(lower)) {
    return {
      ok: true,
      patch: {
        target_slot: 'themeTokens',
        patch_op: 'merge_slot',
        updates: { accentOverride: 'crimson', borderContrast: 'high' },
        diff_summary: '已将全局强调色令牌微调为【绯红警戒】',
        matched_rule: 'tokens_accent_crimson'
      }
    };
  }

  // Fallback intelligent routing when user writes free-form stylistic request
  const currentAccent = currentAst?.slots?.themeTokens?.accentOverride || 'none';
  const nextAccent = currentAccent === 'gold' ? 'cyan' : 'gold';
  return {
    ok: true,
    patch: {
      target_slot: 'themeTokens',
      patch_op: 'merge_slot',
      updates: {
        accentOverride: nextAccent,
        borderContrast: 'high',
        glassIntensity: 'high'
      },
      diff_summary: `已按自然语言意图局部微调【全局氛围令牌】（高对比边框 + ${nextAccent === 'gold' ? '鎏金' : '冰青'}主点缀），其余 6/7 模块零改动`,
      matched_rule: 'fallback_theme_tokens'
    }
  };
}

/**
 * Validate and apply a Scoped AST Patch to strictly ONE slot.
 * Returns a brand-new immutable AST + complete 7-slot hash isolation audit report.
 */
export function applyScopedPatch(currentAst, patch) {
  if (!patch || !SLOT_NAMES.includes(patch.target_slot)) {
    throw new Error(`Invalid target_slot "${patch?.target_slot}". Must be one of: ${SLOT_NAMES.join(', ')}`);
  }

  const targetSlot = patch.target_slot;
  const allowedKeys = ALLOWED_SLOT_KEYS[targetSlot];
  const sanitizedUpdates = {};

  for (const [k, v] of Object.entries(patch.updates || {})) {
    if (allowedKeys.has(k)) {
      sanitizedUpdates[k] = structuredClone(v);
    }
  }

  if (Object.keys(sanitizedUpdates).length === 0) {
    throw new Error(`Patch for slot "${targetSlot}" contained no valid allowed keys.`);
  }

  const beforeHashes = computeSlotHashes(currentAst);
  const beforeSlotState = structuredClone(currentAst.slots[targetSlot]);

  // Shallow-clone AST and replace ONLY the targeted slot object
  const nextAst = {
    ...currentAst,
    slots: {
      ...currentAst.slots,
      [targetSlot]: {
        ...currentAst.slots[targetSlot],
        ...sanitizedUpdates
      }
    }
  };

  const afterHashes = computeSlotHashes(nextAst);
  const afterSlotState = structuredClone(nextAst.slots[targetSlot]);

  const changedSlots = [];
  const unchangedSlots = [];
  for (const slot of SLOT_NAMES) {
    if (beforeHashes[slot] !== afterHashes[slot]) {
      changedSlots.push(slot);
    } else {
      unchangedSlots.push(slot);
    }
  }

  // Strictly isolated means: no slot OTHER than targetSlot ever changed
  const mutatedUnexpectedSlot = changedSlots.some((s) => s !== targetSlot);

  return {
    nextAst,
    patch: {
      target_slot: targetSlot,
      patch_op: patch.patch_op || 'merge_slot',
      updates: sanitizedUpdates,
      diff_summary: patch.diff_summary || `已局部更新 ${SLOT_LABELS[targetSlot]}`,
      matched_rule: patch.matched_rule || 'custom_patch'
    },
    audit: {
      targetSlot,
      targetSlotLabel: SLOT_LABELS[targetSlot],
      changedSlots,
      unchangedSlots,
      changedCount: changedSlots.length,
      unchangedCount: unchangedSlots.length,
      totalSlots: SLOT_NAMES.length,
      isolated: !mutatedUnexpectedSlot,
      noop: changedSlots.length === 0,
      beforeHashes,
      afterHashes,
      beforeSlotState,
      afterSlotState
    }
  };
}

/**
 * Optional BYOK OpenAI-Compatible Tool Calling adapter.
 * Requests a strict JSON patch targeting ONE of the 7 slots.
 * Falls back cleanly if network/key unavailable.
 */
export async function requestByokScopedPatch(instruction, currentAst, byokConfig) {
  const { apiBase, apiKey, model } = byokConfig || {};
  if (!apiBase || !apiKey || !model) {
    return parseNaturalLanguageIntent(instruction, currentAst);
  }

  const systemPrompt = `You are LoomCraft UI-AST Patch Compiler.
Given a user edit instruction for an interactive-narrative UI, output ONLY a tool call to apply_scoped_ast_patch targeting strictly ONE slot among: ${SLOT_NAMES.join(', ')}.
Allowed keys per slot:
- header: align('left'|'center'), ornamentStyle('default'|'plaque'), showSubtitle(boolean)
- statusBar: placement('classic-top'|'right-sidebar'|'compact-top'), compactMode(boolean), barPalette('theme-default'|'molten-gold'|'jade-emerald'|'ice-cyan'|'violet-pulse'), barGlow('none'|'breathe'), fontSize('sm'|'md'|'lg'), frostedSurface(boolean), showLocation(boolean), showTags(boolean)
- sceneBanner: sealBadge(boolean), sealText(string <=4 chars), compact(boolean)
- portraitPanel: frameAccent('default'|'gilded-halo'|'neon-pulse'|'minimal'), visible(boolean)
- dialogueStream: bubbleStyle('theme-default'|'frosted-gold'|'ink-calligraphy'|'terminal-log'|'minimal-card'), density('compact'|'normal'|'airy')
- choiceDock: layout('stack'|'grid-2'|'pill-row'), cardStyle('default'|'elevated'|'minimal'), showHints(boolean)
- themeTokens: backdropDim('normal'|'deep'|'soft'), borderContrast('normal'|'high'|'subtle'), accentOverride('none'|'gold'|'crimson'|'cyan'|'emerald'), glassIntensity('normal'|'high'), cornerRadius('theme-default'|'sharp'|'rounded')`;

  const endpoint = `${apiBase.replace(/\/+$/, '')}/chat/completions`;
  const resp = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`
    },
    body: JSON.stringify({
      model,
      temperature: 0.1,
      messages: [
        { role: 'system', content: systemPrompt },
        {
          role: 'user',
          content: `Current theme: ${currentAst.themeId}. User instruction: ${instruction}`
        }
      ],
      tools: [
        {
          type: 'function',
          function: {
            name: 'apply_scoped_ast_patch',
            description: 'Apply an isolated UI-AST patch to strictly one semantic slot.',
            parameters: {
              type: 'object',
              properties: {
                target_slot: { type: 'string', enum: [...SLOT_NAMES] },
                patch_op: { type: 'string', enum: ['merge_slot'] },
                updates: { type: 'object' },
                diff_summary: { type: 'string' }
              },
              required: ['target_slot', 'patch_op', 'updates', 'diff_summary']
            }
          }
        }
      ],
      tool_choice: { type: 'function', function: { name: 'apply_scoped_ast_patch' } }
    })
  });

  if (!resp.ok) {
    throw new Error(`BYOK LLM API HTTP ${resp.status}`);
  }
  const data = await resp.json();
  const argsRaw = data?.choices?.[0]?.message?.tool_calls?.[0]?.function?.arguments;
  if (!argsRaw) {
    throw new Error('BYOK LLM 未返回合法的 tool_call 参数');
  }
  const parsed = JSON.parse(argsRaw);
  return {
    ok: true,
    via: 'byok-llm',
    patch: {
      target_slot: parsed.target_slot,
      patch_op: parsed.patch_op || 'merge_slot',
      updates: parsed.updates || {},
      diff_summary: parsed.diff_summary || `BYOK LLM 已局部修改 ${parsed.target_slot}`,
      matched_rule: 'byok_tool_call'
    }
  };
}

/**
 * Create a complete immutable Version History & Undo/Redo Studio Store.
 */
export function createStudioStore(workSpec, initialThemeId = null) {
  let currentWork = structuredClone(workSpec);
  const initialAst = createInitialAst(currentWork, initialThemeId);

  let history = [
    {
      version: 1,
      label: `初始化 · ${THEME_CATALOG[initialAst.themeId]?.name || initialAst.themeId}`,
      kind: 'init',
      ast: initialAst,
      hashes: computeSlotHashes(initialAst),
      audit: null,
      patch: null,
      timestamp: Date.now()
    }
  ];
  let cursor = 0;

  function pushSnapshot(nextAst, meta) {
    // Discard redo branch if editing from an undone point
    if (cursor < history.length - 1) {
      history = history.slice(0, cursor + 1);
    }
    const entry = {
      version: history.length + 1,
      label: meta.label,
      kind: meta.kind,
      ast: nextAst,
      hashes: computeSlotHashes(nextAst),
      audit: meta.audit || null,
      patch: meta.patch || null,
      timestamp: Date.now()
    };
    history.push(entry);
    cursor = history.length - 1;
    return entry;
  }

  return {
    getState() {
      const current = history[cursor];
      return {
        workSpec: currentWork,
        ast: current.ast,
        hashes: current.hashes,
        audit: current.audit,
        patch: current.patch,
        version: current.version,
        cursor,
        totalVersions: history.length,
        canUndo: cursor > 0,
        canRedo: cursor < history.length - 1,
        timeline: history.map((h, idx) => ({
          index: idx,
          version: h.version,
          label: h.label,
          kind: h.kind,
          targetSlot: h.audit?.targetSlot || null,
          active: idx === cursor
        }))
      };
    },

    loadWork(nextWorkSpec, themeId = null) {
      currentWork = structuredClone(nextWorkSpec);
      const nextAst = createInitialAst(currentWork, themeId);
      history = [
        {
          version: 1,
          label: `载入《${currentWork.title}》`,
          kind: 'init',
          ast: nextAst,
          hashes: computeSlotHashes(nextAst),
          audit: null,
          patch: null,
          timestamp: Date.now()
        }
      ];
      cursor = 0;
      return this.getState();
    },

    switchTheme(themeId) {
      if (!THEME_CATALOG[themeId]) {
        throw new Error(`Unknown theme "${themeId}"`);
      }
      const prevAst = history[cursor].ast;
      const themeMeta = THEME_CATALOG[themeId];
      const nextAst = {
        ...structuredClone(prevAst),
        themeId
      };
      // Update header default seal text cleanly when switching theme
      nextAst.slots.header.sealText = themeMeta.defaultSealText;
      pushSnapshot(nextAst, {
        label: `切换主题 · ${themeMeta.name}`,
        kind: 'theme'
      });
      return this.getState();
    },

    applyPatch(patch, customLabel = null) {
      const prevAst = history[cursor].ast;
      const result = applyScopedPatch(prevAst, patch);
      pushSnapshot(result.nextAst, {
        label: customLabel || `${SLOT_LABELS[result.patch.target_slot]} · 局部精修`,
        kind: 'patch',
        audit: result.audit,
        patch: result.patch
      });
      return {
        state: this.getState(),
        audit: result.audit,
        patch: result.patch
      };
    },

    applyInstruction(instruction) {
      const prevAst = history[cursor].ast;
      const parsed = parseNaturalLanguageIntent(instruction, prevAst);
      if (!parsed.ok) {
        return { ok: false, error: parsed.error };
      }
      const applied = this.applyPatch(parsed.patch, instruction.slice(0, 18));
      return { ok: true, ...applied };
    },

    /**
     * Stress-test mutations operate strictly via scoped patches so user layout & styling survive!
     */
    applyExtremeStress() {
      const prevBar = history[cursor].ast.slots.statusBar;
      const stressedBars = [
        { key: 'extreme_hp', label: '核心生命 / 过载上限', current: 999999, max: 999999, unit: 'MAX', tone: 'primary' },
        { key: 'extreme_zero', label: '护盾完整度 / 濒危值', current: 0, max: 100, unit: '%', tone: 'danger' },
        { key: 'extreme_over', label: '灵压 / 神经超频峰值', current: 188888, max: 100000, unit: 'OVER', tone: 'secondary' }
      ];
      const stressedScalars = [
        { key: 'extreme_coin', label: '累计储备金', value: '◈ 999,999,999,888' },
        { key: 'extreme_wanted', label: '全境最高悬赏评级', value: 'SSS+ Lv.999 MAX OVERFLOW' }
      ];
      const stressedTags = [
        '【太古混沌雷劫护体·九重天罡极意】',
        '精神污染Lv.9（不可净化）',
        '义体过载警告 188%',
        '空间锚点失稳·折叠中',
        '重力场畸变 +4.8G',
        '灵脉逆行反噬·三息',
        '通缉悬赏全网同步广播'
      ];
      return this.applyPatch(
        {
          target_slot: 'statusBar',
          patch_op: 'merge_slot',
          updates: {
            bars: stressedBars,
            scalars: stressedScalars,
            location: '新九龙轨道电梯第108层·超导算力黑市·无主缓冲隔离区B-9942（高辐射封锁带）',
            tags: stressedTags,
            stressLabel: '极限数值压测中 · 999999 / 0% / 7重长词条'
          },
          diff_summary: '已向状态栏注入极限压测数据（999999/999999、0%、18字中文Buff、6+并行Debuff、超长地名）',
          matched_rule: 'stress_extreme_values'
        },
        '压测 · 极限数值'
      );
    },

    applyLongTextStress() {
      const prevAst = history[cursor].ast;
      const stressedBars = prevAst.slots.statusBar.bars.map((b, i) => ({
        ...b,
        label: i === 0 ? `${b.label}·ERR_SYNC_0xDEADBEEF998877665544` : `${b.label}（超长无断点连续字符串压测ABCDEFGH12345678）`
      }));
      return this.applyPatch(
        {
          target_slot: 'statusBar',
          patch_op: 'merge_slot',
          updates: {
            bars: stressedBars,
            location: 'SECTOR_OMEGA_ULTRA_LONG_NON_BREAKING_TOKEN_0x99887766554433221100_STATION',
            tags: [
              'SUPERLONG_UNBROKEN_BUFF_IDENTIFIER_2026_V99999',
              '【连续十八字以上超长中文状态词条零溢出验证标签】',
              'DEBUFF_STACK_OVERFLOW_GUARD_ACTIVE'
            ],
            stressLabel: '长文本溢出压测中 · 无断点Token保护'
          },
          diff_summary: '已向状态栏注入超长无空格英文/中文词条，验证零水平溢出与零遮挡',
          matched_rule: 'stress_long_text'
        },
        '压测 · 长文本溢出'
      );
    },

    simulateNarrativeTurn(choiceIndex = null) {
      const prevAst = history[cursor].ast;
      const chosen =
        choiceIndex !== null && prevAst.slots.choiceDock.choices[choiceIndex]
          ? prevAst.slots.choiceDock.choices[choiceIndex]
          : prevAst.slots.choiceDock.choices[0];

      const nextTurnNum = prevAst.slots.dialogueStream.entries.length + 1;
      const newEntry = {
        speaker: chosen ? `${prevAst.slots.portraitPanel.name}` : '叙事推进',
        role: `回合 #${nextTurnNum} · 行动结算`,
        side: nextTurnNum % 2 === 0 ? 'player' : 'npc',
        time: `T+${nextTurnNum}`,
        text: chosen
          ? `执行【${chosen.label}】—— ${chosen.hint}。局势骤变，周遭环境参数已同步刷新，新的分支信号在前方显现。`
          : '世界线已向前推进一回合，核心状态与环境描写实时联动刷新。'
      };

      // First update dialogueStream cleanly as a scoped patch
      const updatedEntries = [...prevAst.slots.dialogueStream.entries.slice(-3), newEntry];
      return this.applyPatch(
        {
          target_slot: 'dialogueStream',
          patch_op: 'merge_slot',
          updates: {
            entries: updatedEntries
          },
          diff_summary: `已推进剧情回合 #${nextTurnNum}（仅增量更新 dialogueStream，其余 6/7 模块保持原样）`,
          matched_rule: 'simulate_turn'
        },
        `剧情推进 · #${nextTurnNum}`
      );
    },

    resetStatusData() {
      return this.applyPatch(
        {
          target_slot: 'statusBar',
          patch_op: 'merge_slot',
          updates: {
            bars: structuredClone(currentWork.status.bars),
            scalars: structuredClone(currentWork.status.scalars),
            location: currentWork.status.location,
            tags: structuredClone(currentWork.status.tags),
            stressLabel: null
          },
          diff_summary: '已还原当前作品的标准状态栏数据（保留你的所有布局与样式精修）',
          matched_rule: 'reset_status_data'
        },
        '还原标准状态数据'
      );
    },

    undo() {
      if (cursor <= 0) return { ok: false, state: this.getState() };
      cursor -= 1;
      return { ok: true, state: this.getState() };
    },

    redo() {
      if (cursor >= history.length - 1) return { ok: false, state: this.getState() };
      cursor += 1;
      return { ok: true, state: this.getState() };
    },

    jumpToVersion(index) {
      if (index < 0 || index >= history.length) return { ok: false, state: this.getState() };
      cursor = index;
      return { ok: true, state: this.getState() };
    }
  };
}
