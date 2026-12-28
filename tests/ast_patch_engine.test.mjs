import test from 'node:test';
import assert from 'node:assert/strict';

import {
  WORK_PRESETS,
  UNSEEN_CUSTOM_SAMPLE,
  THEME_CATALOG
} from '../docs/src/presets.js';
import { analyzeWorkJson } from '../docs/src/analyzer.js';
import {
  SLOT_NAMES,
  computeSlotHashes,
  createInitialAst,
  createStudioStore
} from '../docs/src/ast-engine.js';
import {
  renderFullStageHtml,
  computeClampedPercent,
  escapeHtml
} from '../docs/src/renderer.js';
import {
  exportScopedHtmlCard,
  exportSillyTavernRegexJson,
  exportAstBlueprintJson
} from '../docs/src/exporter.js';

test('1. Worldview Analyzer parses all 4 genre presets and recommends 3 distinct themes each', () => {
  assert.equal(WORK_PRESETS.length, 4);
  for (const preset of WORK_PRESETS) {
    const res = analyzeWorkJson(preset.json);
    assert.equal(res.ok, true, `Preset ${preset.id} should parse cleanly`);
    assert.equal(res.workSpec.recommendedThemes.length, 3);
    assert.equal(new Set(res.workSpec.recommendedThemeIds).size, 3);
    assert.ok(res.workSpec.status.bars.length >= 2);
    assert.ok(res.workSpec.dialogue.length >= 2);
    assert.ok(res.workSpec.choices.length >= 3);
  }
});

test('2. Worldview Analyzer handles unseen SillyTavern V2 JSON and arbitrary minimal flat JSON', () => {
  const stRes = analyzeWorkJson(UNSEEN_CUSTOM_SAMPLE);
  assert.equal(stRes.ok, true);
  assert.equal(stRes.workSpec.title, '霜烬远征：极昼哨站');
  assert.equal(stRes.workSpec.sourceFormat, 'SillyTavern V2 CharCard');
  assert.equal(stRes.workSpec.recommendedThemes.length, 3);
  assert.ok(stRes.workSpec.status.bars.length >= 2);
  assert.ok(stRes.workSpec.status.tags.includes('黄铜气压表'));

  const minimalRaw = JSON.stringify({
    name: '深渊回声：锈蚀灯塔',
    setting: '暴风雨中的雾都悬疑调查，理智值正在快速流失',
    hp: '12/15',
    san: '41/80',
    location: '黑礁岛东侧灯塔顶层',
    inventory: ['防水火柴', '湿透的航海日志']
  });
  const minRes = analyzeWorkJson(minimalRaw);
  assert.equal(minRes.ok, true);
  assert.equal(minRes.workSpec.title, '深渊回声：锈蚀灯塔');
  assert.equal(minRes.workSpec.genre, 'lovecraft');
  assert.equal(minRes.workSpec.status.bars.length, 2);
  assert.equal(minRes.workSpec.status.location, '黑礁岛东侧灯塔顶层');
  assert.deepEqual(minRes.workSpec.status.tags, ['防水火柴', '湿透的航海日志']);

  const badRes = analyzeWorkJson('{ broken json');
  assert.equal(badRes.ok, false);
  assert.match(badRes.error, /JSON/);
});

test('3. All 4 theme craft engines render distinct structural markup and ornaments', () => {
  const work = analyzeWorkJson(WORK_PRESETS[0].json).workSpec;
  const themeIds = Object.keys(THEME_CATALOG);
  assert.deepEqual(themeIds.sort(), ['brass-dossier', 'cyber-hud', 'ink-scroll', 'orbital-glass']);

  const htmlByTheme = {};
  for (const themeId of themeIds) {
    const ast = createInitialAst(work, themeId);
    const html = renderFullStageHtml(ast);
    assert.ok(html.includes(`lc-theme-${themeId}`));
    assert.ok(html.includes(`data-theme="${themeId}"`));
    for (const slot of SLOT_NAMES) {
      assert.ok(html.includes(`data-slot="${slot}"`), `Missing slot ${slot} in ${themeId}`);
    }
    htmlByTheme[themeId] = html;
  }

  // Orbital glass uses circular SVG radial gauges, distinct from horizontal bar themes
  assert.ok(htmlByTheme['orbital-glass'].includes('lc-radial-svg'));
  assert.ok(!htmlByTheme['cyber-hud'].includes('lc-radial-svg'));
  assert.notEqual(htmlByTheme['cyber-hud'], htmlByTheme['ink-scroll']);
  assert.notEqual(htmlByTheme['brass-dossier'], htmlByTheme['orbital-glass']);
});

test('4. Scoped AST Patch Engine: 2 layout switches + 8 local edits each mutate strictly 1/7 slot and keep 6/7 hashes 100% identical', () => {
  const work = analyzeWorkJson(WORK_PRESETS[1].json).workSpec;
  const store = createStudioStore(work, 'ink-scroll');

  const testCases = [
    // 2 Layout Switches
    { instruction: '把状态栏移到右侧双栏', expectedSlot: 'statusBar' },
    { instruction: '把状态栏折叠成顶部紧凑单行', expectedSlot: 'statusBar' },
    // 8 Distinct Local-Only Visual Edits
    { instruction: '把血条/主进度条改成熔岩金红并加呼吸微光', expectedSlot: 'statusBar' },
    { instruction: '把角色对话气泡改为磨砂玻璃配细金边', expectedSlot: 'dialogueStream' },
    { instruction: '给场景标题加上朱砂印章徽章', expectedSlot: 'sceneBanner' },
    { instruction: '缩小状态栏字号并加半透明底框', expectedSlot: 'statusBar' },
    { instruction: '把选项按钮改成双列卡片式', expectedSlot: 'choiceDock' },
    { instruction: '隐藏当前位置标签', expectedSlot: 'statusBar' },
    { instruction: '调暗背景氛围并增强边框对比度', expectedSlot: 'themeTokens' },
    { instruction: '给角色立绘卡加上金色流光边框', expectedSlot: 'portraitPanel' }
  ];

  for (const tc of testCases) {
    const hashesBefore = store.getState().hashes;
    const result = store.applyInstruction(tc.instruction);
    assert.equal(result.ok, true, `Instruction failed: ${tc.instruction}`);
    assert.equal(result.patch.target_slot, tc.expectedSlot, `Wrong target slot for: ${tc.instruction}`);
    assert.equal(result.audit.isolated, true, `Isolation broken for: ${tc.instruction}`);
    assert.equal(result.audit.changedCount, 1, `Expected strictly 1 changed slot for: ${tc.instruction}`);
    assert.equal(result.audit.unchangedCount, 6, `Expected strictly 6 unchanged slots for: ${tc.instruction}`);
    assert.deepEqual(result.audit.changedSlots, [tc.expectedSlot]);

    const hashesAfter = store.getState().hashes;
    for (const slot of SLOT_NAMES) {
      if (slot === tc.expectedSlot) {
        assert.notEqual(hashesAfter[slot], hashesBefore[slot], `Target slot ${slot} hash must change`);
      } else {
        assert.equal(
          hashesAfter[slot],
          hashesBefore[slot],
          `Unaffected slot ${slot} hash drifted during "${tc.instruction}"`
        );
      }
    }
  }
});

test('5. Deterministic Multi-Step Undo & Redo restores exact AST & 7-slot hashes across 2+ consecutive undos', () => {
  const work = analyzeWorkJson(WORK_PRESETS[2].json).workSpec;
  const store = createStudioStore(work, 'brass-dossier');

  const snap1 = structuredClone(store.getState().hashes);
  store.applyInstruction('把状态栏移到右侧双栏');
  const snap2 = structuredClone(store.getState().hashes);
  store.applyInstruction('把角色对话气泡改为磨砂玻璃配细金边');
  const snap3 = structuredClone(store.getState().hashes);
  store.applyInstruction('给场景标题加上朱砂印章徽章');
  const snap4 = structuredClone(store.getState().hashes);

  assert.equal(store.getState().version, 4);
  assert.notDeepEqual(snap4, snap2);

  // Undo #1 -> restores v3
  const u1 = store.undo();
  assert.equal(u1.ok, true);
  assert.equal(u1.state.version, 3);
  assert.deepEqual(u1.state.hashes, snap3);
  assert.equal(u1.state.ast.slots.sceneBanner.sealBadge, false);

  // Undo #2 -> restores v2
  const u2 = store.undo();
  assert.equal(u2.ok, true);
  assert.equal(u2.state.version, 2);
  assert.deepEqual(u2.state.hashes, snap2);
  assert.equal(u2.state.ast.slots.dialogueStream.bubbleStyle, 'theme-default');
  assert.equal(u2.state.ast.slots.statusBar.placement, 'right-sidebar');

  // Redo -> restores v3
  const r1 = store.redo();
  assert.equal(r1.ok, true);
  assert.equal(r1.state.version, 3);
  assert.deepEqual(r1.state.hashes, snap3);

  // Jump directly back to v1
  const j0 = store.jumpToVersion(0);
  assert.equal(j0.ok, true);
  assert.deepEqual(j0.state.hashes, snap1);
});

test('6. Stress-test extreme values clamp safely to 0..100%, sanitize XSS, and keep other 6 slots untouched', () => {
  const work = analyzeWorkJson(WORK_PRESETS[0].json).workSpec;
  const store = createStudioStore(work, 'cyber-hud');
  const hashesBefore = store.getState().hashes;

  const stressRes = store.applyExtremeStress();
  assert.equal(stressRes.audit.changedCount, 1);
  assert.deepEqual(stressRes.audit.changedSlots, ['statusBar']);

  // Verify percent clamping for extreme/overflow/negative metrics
  assert.equal(computeClampedPercent(999999, 999999), 100);
  assert.equal(computeClampedPercent(188888, 100000), 100);
  assert.equal(computeClampedPercent(0, 100), 0);
  assert.equal(computeClampedPercent(-500, 100), 0);

  // Verify unaffected 6 slots remain identical
  const hashesAfter = store.getState().hashes;
  for (const slot of SLOT_NAMES) {
    if (slot !== 'statusBar') {
      assert.equal(hashesAfter[slot], hashesBefore[slot]);
    }
  }

  // Verify XSS escaping in renderer
  const xssAttempt = '<script>alert("xss")</script><img src=x onerror=alert(1)>';
  const escaped = escapeHtml(xssAttempt);
  assert.ok(!escaped.includes('<script>'));
  assert.ok(escaped.includes('&lt;script&gt;'));
});

test('7. SillyTavern Export generates valid Scoped HTML/CSS, Regex Script JSON, and AST Blueprint', () => {
  const work = analyzeWorkJson(WORK_PRESETS[3].json).workSpec;
  const store = createStudioStore(work, 'orbital-glass');
  store.applyInstruction('把状态栏移到右侧双栏');
  store.applyInstruction('把选项按钮改成双列卡片式');

  const { ast } = store.getState();

  const html = exportScopedHtmlCard(ast);
  assert.ok(html.includes('lc-st-export-root'));
  assert.ok(html.includes('<style>'));
  assert.ok(html.includes('data-status-placement="right-sidebar"'));
  assert.ok(html.includes('is-layout-grid-2'));

  const regexObj = exportSillyTavernRegexJson(ast);
  assert.equal(typeof regexObj.id, 'string');
  assert.ok(regexObj.scriptName.includes('星海商路'));
  assert.equal(regexObj.markdownOnly, true);
  assert.equal(regexObj.promptOnly, false);
  assert.deepEqual(regexObj.placement, [2]);
  assert.ok(regexObj.replaceString.includes('lc-st-export-root'));

  // Validate serialized regex JSON round-trip
  const roundTripped = JSON.parse(JSON.stringify(regexObj));
  assert.equal(roundTripped.id, regexObj.id);

  const blueprint = exportAstBlueprintJson(ast);
  assert.deepEqual(blueprint.slotHashes, computeSlotHashes(ast));
});
