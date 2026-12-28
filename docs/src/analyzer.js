/**
 * LoomCraft Agent — Worldview JSON Analyzer
 * Parses ANY SillyTavern Character Card V2, Worldbook, or Interactive-Fiction JSON
 * and infers genre, visual direction (3 ranked themes), status bars, dialogue, and choices.
 */

import { THEME_CATALOG } from './presets.js';

const GENRE_RULES = [
  {
    genre: 'cyberpunk',
    label: '赛博朋克 / 义体潜行',
    mood: '高对比霓虹冷光 · 战术全息终端',
    keywords: ['赛博', '义体', '黑客', '霓虹', '神经', '信用点', '黑冰', 'cyber', 'neon', 'hack', 'matrix', 'chrome', 'android', 'synth'],
    themes: ['cyber-hud', 'orbital-glass', 'brass-dossier']
  },
  {
    genre: 'xianxia',
    label: '东方仙侠 / 古风修真',
    mood: '宣纸墨韵留白 · 篆刻描金古卷',
    keywords: ['仙侠', '修真', '灵力', '金丹', '筑基', '宗门', '剑', '心魔', '渡劫', '法宝', '道心', '武侠', '江湖', '古风', 'xianxia', 'wuxia', 'cultivation', 'dao'],
    themes: ['ink-scroll', 'brass-dossier', 'orbital-glass']
  },
  {
    genre: 'lovecraft',
    label: '维多利亚 / 克苏鲁悬疑',
    mood: '深墨绿革黄铜 · 密档火漆手札',
    keywords: ['克苏鲁', '理智', 'san', '雾都', '维多利亚', '钟楼', '密室', '调查', '神秘学', '物证', '蒸汽', '黄铜', '档案', 'cthulhu', 'victorian', 'lovecraft', 'steampunk', 'noir', 'mystery', 'detective'],
    themes: ['brass-dossier', 'ink-scroll', 'cyber-hud']
  },
  {
    genre: 'scifi',
    label: '太空歌剧 / 硬科幻远征',
    mood: '深空星域蓝金 · 低温战术玻璃',
    keywords: ['星海', '星际', '舰队', '护盾', '跃迁', '星币', '太空', '星区', '商船', '轨道', '极昼', '锅炉', 'scifi', 'space', 'orbital', 'starship', 'galaxy', 'colony', 'mech'],
    themes: ['orbital-glass', 'cyber-hud', 'brass-dossier']
  }
];

function safeStr(value, fallback = '') {
  if (value === null || value === undefined) return fallback;
  if (typeof value === 'string') return value.trim() || fallback;
  if (typeof value === 'number' || typeof value === 'boolean') return String(value);
  return fallback;
}

function parseRatioString(raw) {
  if (typeof raw === 'number' && Number.isFinite(raw)) {
    const max = raw > 100 ? Math.ceil(raw / 100) * 100 : 100;
    return { current: raw, max, unit: '%' };
  }
  const str = String(raw ?? '').trim();
  const ratioMatch = str.match(/^(-?\d+(?:\.\d+)?)\s*\/\s*(\d+(?:\.\d+)?)(.*)$/);
  if (ratioMatch) {
    return {
      current: Number(ratioMatch[1]),
      max: Number(ratioMatch[2]) || 100,
      unit: ratioMatch[3].trim()
    };
  }
  const pctMatch = str.match(/^(-?\d+(?:\.\d+)?)\s*%$/);
  if (pctMatch) {
    return { current: Number(pctMatch[1]), max: 100, unit: '%' };
  }
  return null;
}

function inferBarTone(label, index) {
  const lower = String(label).toLowerCase();
  if (/负载|心魔|san|理智|污染|通缉|警告|危险|heat|stress|danger|corrupt/.test(lower)) {
    return 'danger';
  }
  if (/灵力|燃料|魔力|mp|energy|mana|fuel|温度|护甲/.test(lower)) {
    return 'secondary';
  }
  return index === 0 ? 'primary' : index === 1 ? 'secondary' : 'danger';
}

function inferGenre(rawObj, fullTextBlob) {
  const explicitGenre = safeStr(rawObj?.genre || rawObj?.data?.genre).toLowerCase();
  for (const rule of GENRE_RULES) {
    if (explicitGenre && explicitGenre.includes(rule.genre)) {
      return rule;
    }
  }
  const lowerBlob = fullTextBlob.toLowerCase();
  let best = GENRE_RULES[0];
  let bestScore = -1;
  for (const rule of GENRE_RULES) {
    let score = 0;
    for (const kw of rule.keywords) {
      if (lowerBlob.includes(kw)) score += kw.length >= 3 ? 2 : 1;
    }
    if (score > bestScore) {
      bestScore = score;
      best = rule;
    }
  }
  if (bestScore <= 0) {
    return {
      genre: 'fantasy',
      label: '交互叙事 / 原创世界观',
      mood: '鎏金秘档质感 · 自适应多风味主题',
      themes: ['brass-dossier', 'orbital-glass', 'ink-scroll']
    };
  }
  return best;
}

function normalizeStatusFromObject(statusObj, fallbackLocation) {
  const bars = [];
  const scalars = [];
  let location = fallbackLocation || '未知区域';
  const tags = [];

  if (!statusObj || typeof statusObj !== 'object') {
    return {
      bars: [
        { key: 'vitality', label: '核心状态', current: 82, max: 100, unit: '%', tone: 'primary' },
        { key: 'focus', label: '资源储备', current: 64, max: 100, unit: '%', tone: 'secondary' }
      ],
      scalars: [
        { key: 'chapter_progress', label: '探索进度', value: '序章 · 已接入' }
      ],
      location,
      tags: ['自动解析模式', '已就绪']
    };
  }

  // Already structured loomcraft format
  if (Array.isArray(statusObj.bars)) {
    return {
      bars: statusObj.bars.map((b, idx) => ({
        key: safeStr(b.key, `bar_${idx}`),
        label: safeStr(b.label, `指标 ${idx + 1}`),
        current: Number.isFinite(Number(b.current)) ? Number(b.current) : 50,
        max: Number.isFinite(Number(b.max)) && Number(b.max) !== 0 ? Number(b.max) : 100,
        unit: safeStr(b.unit, ''),
        tone: b.tone || inferBarTone(b.label, idx)
      })),
      scalars: Array.isArray(statusObj.scalars)
        ? statusObj.scalars.map((s, idx) => ({
            key: safeStr(s.key, `scalar_${idx}`),
            label: safeStr(s.label, `参数 ${idx + 1}`),
            value: safeStr(s.value, '—')
          }))
        : [],
      location: safeStr(statusObj.location, location),
      tags: Array.isArray(statusObj.tags) ? statusObj.tags.map((t) => safeStr(t)).filter(Boolean) : []
    };
  }

  // Arbitrary key-value object (SillyTavern extension status panel or flat RPG JSON)
  for (const [k, v] of Object.entries(statusObj)) {
    const keyLower = k.toLowerCase();
    if (Array.isArray(v)) {
      for (const item of v) {
        const s = typeof item === 'object' ? safeStr(item?.name || item?.label) : safeStr(item);
        if (s) tags.push(s);
      }
      continue;
    }
    if (/位置|地点|坐标|扇区|洞府|location|place|zone|sector/.test(keyLower)) {
      location = safeStr(v, location);
      continue;
    }
    const ratio = parseRatioString(v);
    if (ratio && bars.length < 4) {
      bars.push({
        key: `auto_${bars.length}`,
        label: k,
        current: ratio.current,
        max: ratio.max,
        unit: ratio.unit,
        tone: inferBarTone(k, bars.length)
      });
    } else if (typeof v !== 'object' || v === null) {
      scalars.push({
        key: `scalar_${scalars.length}`,
        label: k,
        value: safeStr(v, '—')
      });
    }
  }

  if (bars.length === 0) {
    bars.push(
      { key: 'vitality', label: '生命 / 状态', current: 86, max: 100, unit: '%', tone: 'primary' },
      { key: 'energy', label: '能量 / 专注', current: 70, max: 100, unit: '%', tone: 'secondary' }
    );
  }
  if (tags.length === 0) {
    tags.push('便携补给', '世界观已解析');
  }

  return { bars, scalars, location, tags };
}

function extractFlatFallbackStatus(obj) {
  const candidate = {};
  const skip = new Set(['spec', 'spec_version', 'title', 'name', 'subtitle', 'genre', 'worldview', 'description', 'scenario', 'first_mes', 'dialogue', 'messages', 'choices', 'actions', 'chapter', 'protagonist', 'scene', 'data', 'extensions', 'creator']);
  for (const [k, v] of Object.entries(obj)) {
    if (!skip.has(k)) candidate[k] = v;
  }
  return Object.keys(candidate).length > 0 ? candidate : null;
}

/**
 * Main Worldview Analyzer entry point.
 * Accepts JSON string or JS object.
 * Returns normalized WorkSpec + ranked 3 recommended themes + analyzer diagnostics.
 */
export function analyzeWorkJson(rawInput) {
  let parsed;
  if (typeof rawInput === 'string') {
    try {
      parsed = JSON.parse(rawInput);
    } catch (err) {
      return {
        ok: false,
        error: `JSON 语法解析失败：${err.message}`
      };
    }
  } else if (rawInput && typeof rawInput === 'object') {
    parsed = structuredClone(rawInput);
  } else {
    return {
      ok: false,
      error: '输入内容为空，请提供有效的 JSON 对象。'
    };
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return {
      ok: false,
      error: '根节点必须是 JSON 对象（例如 SillyTavern V2 角色卡或 RPG 设定 JSON）。'
    };
  }

  const isStV2 = parsed.spec === 'chara_card_v2' || (parsed.data && typeof parsed.data === 'object');
  const root = isStV2 ? parsed.data : parsed;

  const title = safeStr(root.title || root.name || parsed.title || parsed.name, '未命名交互作品');
  const subtitle = safeStr(root.subtitle || root.creator || (isStV2 ? 'SILLYTAVERN V2 · AUTO-PARSED' : 'INTERACTIVE NARRATIVE SPEC'));
  const worldview = safeStr(root.worldview || root.description || root.setting || root.summary, '已自动提取世界观设定，可通过左侧主题切换或右侧对话指令进一步定制界面风格。');
  const chapter = safeStr(root.chapter, isStV2 ? 'CH.01 · 角色卡接入' : 'ACT I · 初始场景');

  const fullTextBlob = JSON.stringify(parsed);
  const genreMatch = inferGenre(parsed, fullTextBlob);

  // Extract status
  const rawStatus =
    root.status ||
    root.stats ||
    root.attributes ||
    root.extensions?.status_panel ||
    root.extensions?.status ||
    extractFlatFallbackStatus(root);

  const fallbackLocation = safeStr(root.scene?.title || root.scenario || root.location, `${title} · 主场景`);
  const status = normalizeStatusFromObject(rawStatus, fallbackLocation);

  // Extract protagonist
  const protagonistName = safeStr(root.protagonist?.name || root.character?.name || (isStV2 ? root.name : '') || '主角 / 旅者');
  const protagonist = {
    name: protagonistName,
    role: safeStr(root.protagonist?.role || root.role || genreMatch.label.split('/')[0].trim()),
    faction: safeStr(root.protagonist?.faction || root.faction || (Array.isArray(root.tags) && root.tags[0]) || '独立阵营'),
    monogram: safeStr(root.protagonist?.monogram, protagonistName.replace(/[《》\s]/g, '').slice(0, 2).toUpperCase() || 'LC'),
    statusNote: safeStr(root.protagonist?.statusNote, '信号同步正常')
  };

  // Extract scene
  const scene = {
    title: safeStr(root.scene?.title || root.scenario || status.location, `${title} · 序幕`),
    timestamp: safeStr(root.scene?.timestamp, 'LIVE · TURN 01'),
    atmosphere: safeStr(root.scene?.atmosphere || worldview)
  };

  // Extract dialogue
  let dialogue = [];
  if (Array.isArray(root.dialogue) && root.dialogue.length > 0) {
    dialogue = root.dialogue.map((d, idx) => ({
      speaker: safeStr(d.speaker || d.name, idx % 2 === 0 ? '叙事者' : protagonist.name),
      role: safeStr(d.role, d.side === 'player' ? '当前可控角色' : '剧情角色'),
      side: d.side === 'player' ? 'player' : 'npc',
      time: safeStr(d.time, `T+${idx + 1}`),
      text: safeStr(d.text || d.content, '……')
    }));
  } else if (Array.isArray(root.messages) && root.messages.length > 0) {
    dialogue = root.messages.map((m, idx) => ({
      speaker: safeStr(m.speaker || m.role, '角色'),
      role: m.role === 'user' ? '玩家响应' : '故事推进',
      side: m.role === 'user' ? 'player' : 'npc',
      time: `0${idx + 1}`,
      text: safeStr(m.content || m.text, '……')
    }));
  } else if (root.first_mes) {
    dialogue = [
      {
        speaker: protagonist.name,
        role: '开场白 · First Message',
        side: 'npc',
        time: '00:01',
        text: safeStr(root.first_mes)
      },
      {
        speaker: '你 / 执掌者',
        role: '待机响应',
        side: 'player',
        time: '00:02',
        text: '快速检视当前状态栏与装备清单，准备做出第一项关键抉择。'
      }
    ];
  } else {
    dialogue = [
      {
        speaker: protagonist.name,
        role: '场景引导',
        side: 'npc',
        time: '00:01',
        text: worldview
      }
    ];
  }

  // Extract choices
  let choices = [];
  const rawChoices = root.choices || root.actions;
  if (Array.isArray(rawChoices) && rawChoices.length > 0) {
    choices = rawChoices.map((c, idx) => {
      if (typeof c === 'string') {
        return { id: `c${idx + 1}`, code: `0${idx + 1}`, label: c, hint: '推进剧情节点' };
      }
      return {
        id: safeStr(c.id, `c${idx + 1}`),
        code: safeStr(c.code, `0${idx + 1}`),
        label: safeStr(c.label || c.title || c.text, `行动选项 ${idx + 1}`),
        hint: safeStr(c.hint || c.effect, '点击可触发分支交互')
      };
    });
  } else {
    choices = [
      { id: 'c1', code: '01', label: '深入调查当前核心线索', hint: '触发世界观关键事件' },
      { id: 'c2', code: '02', label: '优先整备当前资源与装备', hint: '稳妥回复核心状态栏' },
      { id: 'c3', code: '03', label: '联系关键人物试探隐秘情报', hint: '开启额外对话分支' }
    ];
  }

  const recommendedThemeIds = genreMatch.themes.slice(0, 3);
  const recommendedThemes = recommendedThemeIds.map((id) => THEME_CATALOG[id]).filter(Boolean);

  return {
    ok: true,
    workSpec: {
      id: safeStr(parsed.id || root.id, `custom_${Date.now()}`),
      title,
      subtitle,
      genre: genreMatch.genre,
      genreLabel: genreMatch.label,
      mood: genreMatch.mood,
      worldview,
      chapter,
      protagonist,
      scene,
      status,
      dialogue,
      choices,
      sourceFormat: isStV2 ? 'SillyTavern V2 CharCard' : 'Interactive Narrative JSON',
      recommendedThemeIds,
      recommendedThemes
    },
    diagnostics: {
      detectedGenre: genreMatch.label,
      inferredBars: status.bars.length,
      inferredScalars: status.scalars.length,
      inferredTags: status.tags.length,
      inferredDialogue: dialogue.length,
      inferredChoices: choices.length
    }
  };
}
