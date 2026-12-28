/**
 * LoomCraft Agent — Genre Presets, Theme Craft Catalog & Quick Patch Commands
 */

export const THEME_CATALOG = {
  'cyber-hud': {
    id: 'cyber-hud',
    name: '赛博全息终端',
    enName: 'Cyber HUD',
    tagline: '切角战术框 · 扫描线玻璃 · 分段遥测进度条 · 霓虹边光',
    archetype: '战术终端',
    swatches: ['#070b14', '#22d3ee', '#f43f5e', '#10b981'],
    fontLabel: 'Orbitron + Mono',
    defaultSealText: 'SYS//OK'
  },
  'ink-scroll': {
    id: 'ink-scroll',
    name: '宣纸篆刻古卷',
    enName: 'Ink & Gold Scroll',
    tagline: '温润宣纸底纹 · 朱砂篆刻印章 · 双框云纹描金 · 典雅衬线',
    archetype: '东方古卷',
    swatches: ['#f3ead8', '#b83b2a', '#b68b40', '#2b6a5d'],
    fontLabel: 'Noto Serif SC',
    defaultSealText: '青霄印'
  },
  'brass-dossier': {
    id: 'brass-dossier',
    name: '维多利亚黄铜典籍',
    enName: 'Brass & Velvet Dossier',
    tagline: '深墨绿丝绒革 · 鎏金黄铜花丝角饰 · 火漆印徽 · 复古刻度仪',
    archetype: '秘档手札',
    swatches: ['#101916', '#d4a853', '#9e2a2b', '#e9dec6'],
    fontLabel: 'Cinzel + Serif',
    defaultSealText: 'CASE·94'
  },
  'orbital-glass': {
    id: 'orbital-glass',
    name: '深空战术星图',
    enName: 'Orbital Tactical Glass',
    tagline: '深空星点梯度 · 环形遥测仪表盘 · 低温磨砂玻璃 · 星域坐标',
    archetype: '星舰舰桥',
    swatches: ['#070f1f', '#38bdf8', '#fbbf24', '#818cf8'],
    fontLabel: 'Space Grotesk + Mono',
    defaultSealText: 'ORB-09'
  }
};

export const WORK_PRESETS = [
  {
    id: 'cyber_rift',
    label: '《霓虹裂隙：零号义体》',
    genreBadge: '赛博朋克 · 义体潜行',
    shortDesc: '神经负载 / 同步率 / 通缉等级 / 装备义体',
    accent: '#22d3ee',
    json: {
      spec: 'loomcraft_narrative_v1',
      title: '霓虹裂隙：零号义体',
      subtitle: 'NEON RIFT // GHOST PROTOCOL',
      genre: 'cyberpunk',
      worldview: '2094年九龙超算巨塔，企业黑冰封锁下层算力坞。你是脱离神经协议的零号义体潜行者，在神经负载逼近红线前窃取核心密钥。',
      chapter: 'ACT II · 扇区渗透',
      protagonist: {
        name: '零号 / Ghost-0',
        role: '离网义体黑客',
        faction: '无主幽灵协议',
        monogram: 'G0',
        statusNote: '神经链路加密中'
      },
      scene: {
        title: '九龙塔·下层算力坞 B-07',
        timestamp: '2094-08-19 02:14:38 UTC+8',
        atmosphere: '酸雨敲击防爆玻璃，冷库蓝光在湿滑钢格栅上拉出长影，巡检无人机正沿天花板滑轨逼近。'
      },
      status: {
        bars: [
          { key: 'neural_load', label: '神经负载', current: 68, max: 100, unit: '%', tone: 'danger' },
          { key: 'cyber_sync', label: '义体同步率', current: 92, max: 100, unit: '%', tone: 'primary' }
        ],
        scalars: [
          { key: 'credits', label: '信用点', value: '¥42,800' },
          { key: 'wanted', label: '通缉等级', value: 'Lv.3 高危追踪' }
        ],
        location: '九龙塔·下层算力坞 B-07',
        tags: ['鬼影光学迷彩', '冰锥破壁插件 v4.2', '肾上腺素超频泵']
      },
      dialogue: [
        {
          speaker: '塔台调度员·林霜',
          role: '加密耳麦频道 #04',
          side: 'npc',
          time: '02:14',
          text: '“黑冰防火墙将在 40 秒后完成扇区轮换。你右侧的冷却管道连着主干光缆，但强行注入会把神经负载直接推过 85%——零号，你打算硬闯，还是借巡检机的盲区绕过去？”'
        },
        {
          speaker: '零号 / Ghost-0',
          role: '当前可控角色',
          side: 'player',
          time: '02:14',
          text: '视网膜 HUD 迅速标出三条热信号轨迹。指尖的神经插针弹出一寸，泛着冰冷的铬蓝微光：“给我 15 秒噪音掩护，我从光缆井直插核心闸口。”'
        }
      ],
      choices: [
        { id: 'c1', code: '01', label: '超频破壁·直插主干光缆', hint: '神经负载 +14% · 立即获取密钥碎片' },
        { id: 'c2', code: '02', label: '开启鬼影迷彩·贴顶潜行绕过无人机', hint: '义体同步率 -6% · 通缉等级不提升' },
        { id: 'c3', code: '03', label: '伪造企业维护指令·诱开冷却闸门', hint: '消耗信用点 ¥2,500 · 触发隐藏捷径' }
      ]
    }
  },
  {
    id: 'azure_sword',
    label: '《青霄问剑录》',
    genreBadge: '东方仙侠 · 宗门修真',
    shortDesc: '境界修为 / 灵力 / 心魔值 / 法宝灵符',
    accent: '#d99b43',
    json: {
      spec: 'loomcraft_narrative_v1',
      title: '青霄问剑录',
      subtitle: '太华剑宗 · 渡劫纪事',
      genre: 'xianxia',
      worldview: '太华云海之上，青霄剑宗封山百年。天劫将至而剑冢生变，你携霜华古剑镇守云瀑剑崖，于道心与心魔之间问证长生大道。',
      chapter: '卷三 · 问心雷劫',
      protagonist: {
        name: '陆沉舟',
        role: '青霄内门真传弟子',
        faction: '太华山·青霄剑宗',
        monogram: '剑',
        statusNote: '剑意澄明'
      },
      scene: {
        title: '太华山·云瀑剑崖',
        timestamp: '丙午年 霜降 · 子时三刻',
        atmosphere: '松涛卷云，断崖下百丈飞瀑倒悬如银练。三百六十口古剑在崖壁石碑间齐鸣，远天劫云隐有紫电翻涌。'
      },
      status: {
        bars: [
          { key: 'cultivation', label: '境界修为', current: 84, max: 100, unit: '% (金丹后期)', tone: 'primary' },
          { key: 'qi', label: '丹田灵力', current: 3680, max: 4200, unit: '灵息', tone: 'secondary' },
          { key: 'heart_demon', label: '心魔值', current: 18, max: 100, unit: '劫念', tone: 'danger' }
        ],
        scalars: [
          { key: 'reputation', label: '宗门声望', value: '内门真传 · 2,940' },
          { key: 'realm', label: '当前道境', value: '金丹后期巅峰' }
        ],
        location: '太华山·云瀑剑崖',
        tags: ['霜华飞剑（玄阶）', '九转清心丹 ×3', '紫霄镇岳雷符']
      },
      dialogue: [
        {
          speaker: '掌剑长老·谢清霜',
          role: '传功崖尊者',
          side: 'npc',
          time: '子时三刻',
          text: '“剑冢深处那缕太古残煞已冲破第一重禁制。你金丹圆满在即，若此刻强行以剑意镇压，稍有不慎便会引动心魔反噬；可若退回山门，崖下三百柄前辈灵剑恐尽数折损。”'
        },
        {
          speaker: '陆沉舟',
          role: '当前可控角色',
          side: 'player',
          time: '子时三刻',
          text: '并指轻叩剑鞘，霜华清越龙吟震散肩头霜雪。我望向崖下翻涌的墨色劫云，朗声道：“弟子既执青霄剑，断无背剑而退之理。”'
        }
      ],
      choices: [
        { id: 'c1', code: '壹', label: '御剑入渊·以霜华剑意正面镇煞', hint: '丹田灵力 -620 · 宗门声望大幅提升' },
        { id: 'c2', code: '贰', label: '先服九转清心丹·静守道心引阵', hint: '心魔值 -12 · 稳妥布设青霄剑阵' },
        { id: 'c3', code: '叁', label: '祭出紫霄雷符·借天劫余威荡魔', hint: '消耗雷符 ×1 · 触发雷法奇遇' }
      ]
    }
  },
  {
    id: 'fog_dossier',
    label: '《雾都档案：1894》',
    genreBadge: '维多利亚 · 克苏鲁密室',
    shortDesc: '理智值 SAN / 体力 / 线索数 / 随身物证',
    accent: '#d4a853',
    json: {
      spec: 'loomcraft_narrative_v1',
      title: '雾都档案：1894',
      subtitle: 'ARCHIVE OF LONDON FOG · CASE NO.17',
      genre: 'lovecraft',
      worldview: '1894年冬，伦敦白教堂笼罩在硫磺浓雾中。圣裘德钟楼地下室发现刻满非欧几何星图的黄铜棺椁，你的怀表指针正在逆向滴答作响。',
      chapter: '密档卷宗 · 第七夜',
      protagonist: {
        name: '阿瑟·芬奇探员',
        role: '苏格兰场特别民俗顾问',
        faction: '雾都密档调查局',
        monogram: 'AF',
        statusNote: '煤油提灯微弱'
      },
      scene: {
        title: '白教堂·圣裘德钟楼地下室',
        timestamp: '1894-11-09 · 23:42 浓雾',
        atmosphere: '潮湿石阶渗出咸腥雾水，煤油灯火在铜框玻璃里剧烈摇晃。祭坛石板上残留着新鲜火漆，角落传来仿佛海水涨潮般的低频呢喃。'
      },
      status: {
        bars: [
          { key: 'san', label: '理智值 SAN', current: 54, max: 80, unit: 'SAN', tone: 'danger' },
          { key: 'hp', label: '体力值', current: 11, max: 14, unit: 'HP', tone: 'primary' }
        ],
        scalars: [
          { key: 'clues', label: '线索数', value: '7 份密档' },
          { key: 'watch', label: '怀表时刻', value: '23:42（逆行）' }
        ],
        location: '白教堂·圣裘德钟楼地下室',
        tags: ['染血铜钥匙', '残缺拉丁星图', '银质怀表（停摆）']
      },
      dialogue: [
        {
          speaker: '守墓人·霍桑',
          role: '钟楼看守 · 目击证人',
          side: 'npc',
          time: '23:41',
          text: '“芬奇先生，别盯着祭坛上那些角度看……昨晚教区执事只抄录了三行铭文，今早便把自己反锁在忏悔室里，用指甲在木门上划出了整片不存在的星座。”'
        },
        {
          speaker: '阿瑟·芬奇探员',
          role: '当前可控角色',
          side: 'player',
          time: '23:42',
          text: '我合上停摆的银质怀表，将提灯举近那枚暗红火漆印。黄铜锁孔恰好与口袋里的染血铜钥匙吻合，指尖却感到一阵不属于冬夜的冰寒。'
        }
      ],
      choices: [
        { id: 'c1', code: 'I', label: '以染血铜钥匙开启黄铜暗匣', hint: '理智值 SAN 检定 · 获取关键物证' },
        { id: 'c2', code: 'II', label: '对照残缺拉丁星图破译石板铭文', hint: '线索数 +2 · 神秘学检定' },
        { id: 'c3', code: 'III', label: '立刻熄灭提灯并隐入石柱阴影', hint: '潜行检定 · 躲避门外渐近的脚步声' }
      ]
    }
  },
  {
    id: 'star_trade',
    label: '《星海商路：边疆执政官》',
    genreBadge: '太空歌剧 · 硬科幻商战',
    shortDesc: '舰体护盾 / 跃迁燃料 / 星币储备 / 派系好感',
    accent: '#38bdf8',
    json: {
      spec: 'loomcraft_narrative_v1',
      title: '星海商路：边疆执政官',
      subtitle: 'CYGNUS FRONTIER · TRADE COMMAND',
      genre: 'scifi',
      worldview: '天鹅座旋臂边疆，三大星际财团争夺氦三跃迁航道。你指挥武装商船“晨星执政号”，在税关封锁与海盗袭扰之间斡旋贸易霸权。',
      chapter: '星历 3142 · 氦三危机',
      protagonist: {
        name: '伊芙琳·瓦尔加斯',
        role: '晨星执政号舰长',
        faction: '自由商盟 · 边疆议会',
        monogram: 'EV',
        statusNote: '跃迁引擎待命'
      },
      scene: {
        title: '天鹅座旋臂 · 氦三中继站 K-19',
        timestamp: 'STARDATE 3142.294 · 08:17 GST',
        atmosphere: '全息星图在舰桥穹顶旋转，中继站外环停泊着两艘帝国税关护卫舰。货舱温度恒定，超导稀土期货报价正以每秒 4% 的幅度跳涨。'
      },
      status: {
        bars: [
          { key: 'shield', label: '舰体护盾', current: 78, max: 100, unit: '%', tone: 'primary' },
          { key: 'fuel', label: '跃迁燃料', current: 4.6, max: 6.0, unit: 'LY', tone: 'secondary' }
        ],
        scalars: [
          { key: 'credits', label: '星币储备', value: '◈ 1,280,500' },
          { key: 'faction', label: '派系好感', value: '商盟 +64 · 帝国 -18' }
        ],
        location: '天鹅座旋臂 · 氦三中继站 K-19',
        tags: ['超导稀土 40t', '加密星图芯片', '医疗冷冻舱']
      },
      dialogue: [
        {
          speaker: '舰载副官 AI·Vega-9',
          role: '舰桥战术智脑',
          side: 'npc',
          time: '08:16',
          text: '“舰长，帝国税关刚对 K-19 航道加征 35% 临时过境税。同时自由商盟暗网发来急电：若我们在 6 个标准时内将 40 吨超导稀土送达外环船坞，收购价将翻倍至 ◈ 2,400,000。”'
        },
        {
          speaker: '伊芙琳·瓦尔加斯',
          role: '当前可控角色',
          side: 'player',
          time: '08:17',
          text: '我轻划星图，将一条穿过小行星带磁暴区的隐蔽折跃弧线放大：“帝国护卫舰吃不下磁暴区的护盾损耗。准备跃迁校准，顺便把加密星图芯片的授权码调出来。”'
        }
      ],
      choices: [
        { id: 'c1', code: 'A1', label: '切入磁暴暗航道·强行短距折跃', hint: '跃迁燃料 -1.8 LY · 规避全部税关检查' },
        { id: 'c2', code: 'B2', label: '与帝国税关密谈·以加密星图抵税', hint: '帝国好感 +25 · 保留满额舰体护盾' },
        { id: 'c3', code: 'C3', label: '呼叫自由商盟护航编队联合压价', hint: '消耗星币 ◈ 95,000 · 开启航道竞标战' }
      ]
    }
  }
];

/**
 * Unseen Custom JSON sample (SillyTavern V2 Character Card structure)
 * Used to test Step 9 ("任意陌生 JSON 自动解析并生成匹配世界观的高美感界面")
 */
export const UNSEEN_CUSTOM_SAMPLE = {
  spec: 'chara_card_v2',
  spec_version: '2.0',
  data: {
    name: '霜烬远征：极昼哨站',
    creator: 'Independent Worldbuilder',
    tags: ['极寒蒸汽朋克', '极地生存', '探索', 'scifi', 'steampunk'],
    description: '永冬纪元 47 年，蒸汽核心列车“白鲸号”停靠在北纬 82° 极昼哨站。炉心煤晶储量告急，暴风雪将在两小时后吞没观测塔。',
    scenario: '北纬 82° 极昼观测塔 · 蒸汽炉心舱',
    first_mes: '“轮机长！外环锅炉压力降到 61% 了，极地探针刚截获一段来自冰盖深处的莫尔斯电码——我们要先抢修热循环阀，还是派出履带雪橇去截获信号源？”',
    extensions: {
      status_panel: {
        '炉心温度': '72/100',
        '耐寒护甲': '85/100',
        '煤晶储备': '148 单位',
        '气温预警': '-64°C 极寒暴雪',
        '当前位置': '北纬 82° · 极昼哨站蒸汽穹顶',
        '随身装备': ['黄铜气压表', '热能信号枪', '防冻机油壶']
      }
    }
  }
};

export const QUICK_EDIT_PRESETS = {
  layout: [
    {
      label: '状态栏移至右侧双栏',
      instruction: '把状态栏移到右侧双栏',
      slotHint: 'statusBar'
    },
    {
      label: '状态栏折叠顶部紧凑单行',
      instruction: '把状态栏折叠成顶部紧凑单行',
      slotHint: 'statusBar'
    },
    {
      label: '恢复经典三段布局',
      instruction: '恢复经典三段布局',
      slotHint: 'statusBar'
    }
  ],
  local: [
    {
      label: '进度条改熔岩金红+呼吸光',
      instruction: '把血条/主进度条改成熔岩金红并加呼吸微光',
      slotHint: 'statusBar'
    },
    {
      label: '对话气泡改磨砂玻璃+细金边',
      instruction: '把角色对话气泡改为磨砂玻璃配细金边',
      slotHint: 'dialogueStream'
    },
    {
      label: '场景标题加朱砂印章徽章',
      instruction: '给场景标题加上朱砂印章徽章',
      slotHint: 'sceneBanner'
    },
    {
      label: '缩小状态栏字号+半透明底框',
      instruction: '缩小状态栏字号并加半透明底框',
      slotHint: 'statusBar'
    },
    {
      label: '选项按钮改双列卡片式',
      instruction: '把选项按钮改成双列卡片式',
      slotHint: 'choiceDock'
    },
    {
      label: '隐藏当前位置标签',
      instruction: '隐藏当前位置标签',
      slotHint: 'statusBar'
    },
    {
      label: '调暗背景+增强边框对比度',
      instruction: '调暗背景氛围并增强边框对比度',
      slotHint: 'themeTokens'
    },
    {
      label: '角色立绘卡加流光金框',
      instruction: '给角色立绘卡加上金色流光边框',
      slotHint: 'portraitPanel'
    },
    {
      label: '顶部标题改居中碑铭风',
      instruction: '把顶部标题改为居中碑铭风格',
      slotHint: 'header'
    }
  ]
};
