(function () {
  'use strict';

  const LANG_KEY = 'nbt_carplay_lang_v1';

  // Longest-match contextual phrase overrides evaluated before char-by-char conversion
  const PHRASE_MAP = [
    ['反复', '反覆'],
    ['复制', '複製'],
    ['复用', '複用'],
    ['定制', '定製'],
    ['折叠', '摺疊'],
    ['干扰', '干擾'],
    ['干净', '乾淨'],
    ['里程', '里程'],
    ['公里', '公里'],
    ['什么', '什麼'],
    ['联系', '聯繫'],
    ['简体', '簡體'],
    ['繁体', '繁體'],
    ['日志', '日誌']
  ];

  // Verified Simplified -> Traditional character map covering all tutorial UI, changelog & common terms
  const CHAR_MAP = {
    '与': '與', '专': '專', '业': '業', '两': '兩', '严': '嚴', '个': '個', '临': '臨', '为': '為',
    '么': '麼', '义': '義', '乐': '樂', '习': '習', '书': '書', '买': '買', '于': '於', '仅': '僅',
    '从': '從', '仓': '倉', '仪': '儀', '优': '優', '会': '會', '传': '傳', '体': '體', '侧': '側',
    '偿': '償', '储': '儲', '关': '關', '内': '內', '写': '寫', '冲': '衝', '决': '決', '准': '準',
    '几': '幾', '击': '擊', '则': '則', '刚': '剛', '删': '刪', '别': '別', '办': '辦', '务': '務',
    '动': '動', '区': '區', '协': '協', '单': '單', '卖': '賣', '厂': '廠', '历': '歷', '压': '壓',
    '参': '參', '双': '雙', '发': '發', '变': '變', '叠': '疊', '号': '號', '后': '後', '吗': '嗎',
    '启': '啟', '响': '響', '唤': '喚', '图': '圖', '场': '場', '块': '塊', '坛': '壇', '声': '聲',
    '处': '處', '备': '備', '复': '復', '够': '夠', '头': '頭', '娱': '娛', '学': '學', '宝': '寶',
    '实': '實', '审': '審', '对': '對', '导': '導', '将': '將', '尔': '爾', '尝': '嘗', '尽': '盡',
    '层': '層', '属': '屬', '岛': '島', '带': '帶', '帮': '幫', '并': '並', '库': '庫', '应': '應',
    '开': '開', '异': '異', '弹': '彈', '强': '強', '归': '歸', '当': '當', '录': '錄', '彻': '徹',
    '态': '態', '总': '總', '悬': '懸', '惯': '慣', '愿': '願', '户': '戶', '执': '執', '扩': '擴',
    '扫': '掃', '护': '護', '报': '報', '拟': '擬', '拦': '攔', '择': '擇', '挂': '掛', '挡': '擋',
    '换': '換', '据': '據', '数': '數', '断': '斷', '无': '無', '旧': '舊', '时': '時', '显': '顯',
    '暂': '暫', '机': '機', '权': '權', '条': '條', '极': '極', '构': '構', '标': '標', '栏': '欄',
    '样': '樣', '档': '檔', '桥': '橋', '检': '檢', '槛': '檻', '欢': '歡', '残': '殘', '毕': '畢',
    '浅': '淺', '测': '測', '浏': '瀏', '溃': '潰', '滚': '滾', '点': '點', '热': '熱', '状': '狀',
    '独': '獨', '环': '環', '现': '現', '电': '電', '画': '畫', '盖': '蓋', '盘': '盤', '着': '著',
    '码': '碼', '砖': '磚', '确': '確', '离': '離', '种': '種', '称': '稱', '稳': '穩', '笔': '筆',
    '筛': '篩', '签': '簽', '简': '簡', '类': '類', '红': '紅', '约': '約', '级': '級', '纹': '紋',
    '线': '線', '练': '練', '组': '組', '细': '細', '终': '終', '经': '經', '绑': '綁', '结': '結',
    '给': '給', '络': '絡', '绝': '絕', '统': '統', '继': '繼', '绪': '緒', '续': '續', '维': '維',
    '缀': '綴', '缓': '緩', '编': '編', '缝': '縫', '缩': '縮', '网': '網', '联': '聯', '脑': '腦',
    '舰': '艦', '节': '節', '苹': '蘋', '荐': '薦', '获': '獲', '蓝': '藍', '虚': '虛', '补': '補',
    '装': '裝', '见': '見', '规': '規', '览': '覽', '觉': '覺', '触': '觸', '计': '計', '认': '認',
    '让': '讓', '议': '議', '记': '記', '许': '許', '论': '論', '设': '設', '访': '訪', '证': '證',
    '评': '評', '识': '識', '诊': '診', '词': '詞', '试': '試', '话': '話', '询': '詢', '该': '該',
    '详': '詳', '语': '語', '误': '誤', '说': '說', '请': '請', '读': '讀', '调': '調', '谨': '謹',
    '贝': '貝', '负': '負', '败': '敗', '质': '質', '购': '購', '贴': '貼', '费': '費', '赏': '賞',
    '赖': '賴', '赞': '讚', '踪': '蹤', '车': '車', '转': '轉', '轮': '輪', '软': '軟', '载': '載',
    '较': '較', '辆': '輛', '输': '輸', '边': '邊', '达': '達', '迁': '遷', '过': '過', '运': '運',
    '还': '還', '这': '這', '进': '進', '连': '連', '迟': '遲', '适': '適', '选': '選', '遗': '遺',
    '邮': '郵', '采': '採', '里': '裡', '鉴': '鑑', '针': '針', '钟': '鐘', '钥': '鑰', '钮': '鈕',
    '铃': '鈴', '链': '鏈', '锁': '鎖', '错': '錯', '键': '鍵', '镜': '鏡', '长': '長', '门': '門',
    '闪': '閃', '闭': '閉', '问': '問', '间': '間', '阅': '閱', '队': '隊', '阶': '階', '际': '際',
    '险': '險', '随': '隨', '难': '難', '静': '靜', '页': '頁', '顶': '頂', '项': '項', '顺': '順',
    '须': '須', '顽': '頑', '顿': '頓', '预': '預', '频': '頻', '题': '題', '额': '額', '风': '風',
    '馈': '饋', '马': '馬', '验': '驗', '骤': '驟', '麦': '麥',
    // Additional general / automotive / technical characters for live release notes & search
    '万': '萬', '亿': '億', '丰': '豐', '举': '舉', '亚': '亞', '产': '產', '亲': '親', '们': '們',
    '价': '價', '众': '眾', '伟': '偉', '伤': '傷', '伪': '偽', '侦': '偵', '倾': '傾', '儿': '兒',
    '党': '黨', '兴': '興', '养': '養', '军': '軍', '农': '農', '冻': '凍', '净': '淨', '减': '減', '况': '況',
    '凭': '憑', '划': '劃', '创': '創', '剂': '劑', '剑': '劍', '剧': '劇', '劝': '勸', '励': '勵',
    '劲': '勁', '劳': '勞', '势': '勢', '医': '醫', '华': '華', '卫': '衛', '厅': '廳', '厉': '厲',
    '厌': '厭', '员': '員', '喷': '噴', '团': '團', '园': '園', '围': '圍', '圆': '圓', '圣': '聖',
    '坏': '壞', '坚': '堅', '垫': '墊', '墙': '牆', '夺': '奪', '奋': '奮', '奖': '獎', '奥': '奧',
    '妇': '婦', '宁': '寧', '宪': '憲', '宫': '宮', '宽': '寬', '宾': '賓', '寻': '尋', '寿': '壽',
    '尘': '塵', '届': '屆', '岁': '歲', '帅': '帥', '师': '師', '广': '廣', '庆': '慶', '废': '廢',
    '弃': '棄', '张': '張', '弯': '彎', '径': '徑', '忆': '憶', '忧': '憂', '怀': '懷', '恶': '惡',
    '惊': '驚', '愤': '憤', '戏': '戲', '战': '戰', '扬': '揚', '扰': '擾', '抢': '搶', '担': '擔',
    '拥': '擁', '拨': '撥', '损': '損', '摆': '擺', '摇': '搖', '携': '攜', '摄': '攝', '敌': '敵',
    '杂': '雜', '杀': '殺', '杨': '楊', '树': '樹', '楼': '樓', '概': '概', '欧': '歐', '毁': '毀',
    '气': '氣', '汉': '漢', '汇': '匯', '没': '沒', '济': '濟', '浑': '渾', '浓': '濃', '润': '潤',
    '涨': '漲', '渐': '漸', '温': '溫', '湿': '濕', '满': '滿', '滤': '濾', '潜': '潛', '灭': '滅',
    '灯': '燈', '灵': '靈', '灾': '災', '烂': '爛', '烧': '燒', '营': '營', '爱': '愛', '爷': '爺',
    '牵': '牽', '犹': '猶', '狭': '狹', '献': '獻', '畅': '暢', '疗': '療', '礼': '禮', '积': '積',
    '税': '稅', '穷': '窮', '竞': '競', '篇': '篇', '紧': '緊', '繁': '繁', '纯': '純', '纲': '綱',
    '纳': '納', '纵': '縱', '纷': '紛', '纸': '紙', '织': '織', '绕': '繞', '绘': '繪', '绩': '績',
    '综': '綜', '绿': '綠', '缘': '緣', '罗': '羅', '罚': '罰', '罢': '罷', '职': '職', '胜': '勝',
    '脱': '脫', '脸': '臉', '腾': '騰', '荣': '榮', '药': '藥', '虽': '雖', '观': '觀', '视': '視',
    '订': '訂', '讨': '討', '训': '訓', '讯': '訊', '讲': '講', '诉': '訴', '译': '譯', '诚': '誠',
    '谁': '誰', '谈': '談', '谢': '謝', '贡': '貢', '财': '財', '责': '責', '货': '貨', '贵': '貴',
    '资': '資', '赚': '賺', '赛': '賽', '赠': '贈', '赢': '贏', '赶': '趕', '跃': '躍', '轨': '軌',
    '轻': '輕', '辅': '輔', '辉': '輝', '迈': '邁', '远': '遠', '违': '違', '递': '遞', '逻': '邏',
    '邻': '鄰', '释': '釋', '钢': '鋼', '钱': '錢', '钻': '鑽', '铁': '鐵', '银': '銀', '销': '銷',
    '镇': '鎮', '闲': '閒', '闻': '聞', '阔': '闊', '阳': '陽', '阴': '陰', '阵': '陣', '陆': '陸',
    '隐': '隱', '雾': '霧', '顾': '顧', '领': '領', '飞': '飛', '饭': '飯', '饮': '飲', '饰': '飾',
    '馆': '館', '驱': '驅', '驻': '駐', '驾': '駕', '鲜': '鮮', '黄': '黃', '齐': '齊', '齿': '齒',
    '龙': '龍', '云': '雲', '余': '餘', '松': '鬆'
  };

  const PHRASE_REGEX = new RegExp(PHRASE_MAP.map(([s]) => s).join('|'), 'g');
  const PHRASE_DICT = new Map(PHRASE_MAP);
  const SKIP_TAGS = new Set(['CODE', 'KBD', 'PRE', 'SCRIPT', 'STYLE', 'NOSCRIPT', 'INPUT', 'TEXTAREA', 'SVG']);
  const ATTRS = ['title', 'placeholder', 'aria-label', 'data-full-title', 'alt'];

  const origTextMap = new WeakMap();
  const origAttrMap = new WeakMap();
  let currentLang = 'zh-CN';
  let observer = null;
  let isApplying = false;

  try {
    const saved = localStorage.getItem(LANG_KEY);
    if (saved === 'zh-TW' || saved === 'zh-CN') currentLang = saved;
  } catch (_) {}

  function convertChars(text) {
    let out = '';
    for (let i = 0; i < text.length; i += 1) {
      const ch = text[i];
      out += CHAR_MAP[ch] || ch;
    }
    return out;
  }

  function toTraditional(str) {
    if (!str || !/[\u4e00-\u9fff]/.test(str)) return str;
    const input = String(str);
    PHRASE_REGEX.lastIndex = 0;
    let out = '';
    let lastIndex = 0;
    let match;
    while ((match = PHRASE_REGEX.exec(input)) !== null) {
      if (match.index > lastIndex) {
        out += convertChars(input.slice(lastIndex, match.index));
      }
      out += PHRASE_DICT.get(match[0]) || match[0];
      lastIndex = match.index + match[0].length;
    }
    if (lastIndex < input.length) {
      out += convertChars(input.slice(lastIndex));
    }
    return out;
  }

  function toCurrent(str) {
    return currentLang === 'zh-TW' ? toTraditional(str) : str;
  }

  function isSkippedElement(el) {
    if (!el || el.nodeType !== 1) return false;
    return Boolean(el.closest && el.closest('code, kbd, pre, script, style, noscript, svg, [data-no-zh]'));
  }

  function applyAttributes(el, toTrad) {
    if (!el || el.nodeType !== 1 || el.hasAttribute('data-no-zh') || SKIP_TAGS.has(el.tagName)) return;
    let stored = origAttrMap.get(el);
    if (!stored) {
      stored = {};
      origAttrMap.set(el, stored);
    }
    for (const attr of ATTRS) {
      if (!el.hasAttribute(attr)) continue;
      const val = el.getAttribute(attr);
      if (toTrad) {
        if (stored[attr] === undefined || (val !== toTraditional(stored[attr]) && val !== stored[attr])) {
          stored[attr] = val;
        }
        const nextVal = toTraditional(stored[attr]);
        if (val !== nextVal) el.setAttribute(attr, nextVal);
      } else if (stored[attr] !== undefined && val !== stored[attr]) {
        el.setAttribute(attr, stored[attr]);
      }
    }
  }

  function convertTextNode(node, toTrad) {
    if (!node || node.nodeType !== 3) return;
    const val = node.nodeValue;
    if (!val || !/[\u4e00-\u9fff]/.test(val)) return;
    if (isSkippedElement(node.parentElement)) return;

    let orig = origTextMap.get(node);
    if (orig === undefined || (val !== orig && val !== toTraditional(orig))) {
      orig = val;
      origTextMap.set(node, orig);
    }

    const nextVal = toTrad ? toTraditional(orig) : orig;
    if (val !== nextVal) node.nodeValue = nextVal;
  }

  function apply(root = document.body) {
    if (!root || isApplying) return;
    isApplying = true;
    const toTrad = currentLang === 'zh-TW';

    try {
      if (root.nodeType === 3) {
        convertTextNode(root, toTrad);
        return;
      }

      if (root.nodeType === 1) {
        applyAttributes(root, toTrad);
        root.querySelectorAll('[title], [placeholder], [aria-label], [data-full-title], [alt]').forEach(el => {
          applyAttributes(el, toTrad);
        });
      }

      const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
      let node;
      while ((node = walker.nextNode())) {
        convertTextNode(node, toTrad);
      }
    } finally {
      isApplying = false;
    }
  }

  const metaOrig = new Map();
  function syncDocumentMeta(toTrad) {
    if (!metaOrig.has('title')) metaOrig.set('title', document.title);
    document.title = toTrad ? toTraditional(metaOrig.get('title')) : metaOrig.get('title');
    document.querySelectorAll('meta[name="description"], meta[property="og:title"], meta[property="og:description"]').forEach(meta => {
      if (!metaOrig.has(meta)) metaOrig.set(meta, meta.getAttribute('content') || '');
      const base = metaOrig.get(meta);
      meta.setAttribute('content', toTrad ? toTraditional(base) : base);
    });
  }

  function syncToggleButtons() {
    const isTrad = currentLang === 'zh-TW';
    const nextText = isTrad ? '繁 → 簡' : '简 → 繁';
    document.querySelectorAll('[data-lang-toggle]').forEach(btn => {
      const labelEl = btn.querySelector && btn.querySelector('[data-lang-label]');
      if (labelEl) {
        labelEl.textContent = nextText;
      } else if (!btn.classList.contains('icon-only')) {
        btn.textContent = nextText;
      }
      btn.classList.toggle('active', isTrad);
      btn.setAttribute('aria-pressed', String(isTrad));
      const label = isTrad ? '切換為簡體中文' : '切换为繁体中文';
      btn.setAttribute('aria-label', label);
      btn.setAttribute('title', label);
    });
  }

  function ensureObserver() {
    if (typeof MutationObserver === 'undefined' || !document.body) return;
    if (currentLang !== 'zh-TW') {
      if (observer) {
        observer.disconnect();
        observer = null;
      }
      return;
    }
    if (!observer) {
      observer = new MutationObserver(mutations => {
        if (isApplying || currentLang !== 'zh-TW') return;
        for (const m of mutations) {
          if (m.type === 'childList') {
            m.addedNodes.forEach(node => {
              if (node.nodeType === 1 || node.nodeType === 3) apply(node);
            });
          } else if (m.type === 'characterData' && m.target) {
            apply(m.target);
          } else if (m.type === 'attributes' && m.target) {
            isApplying = true;
            try {
              applyAttributes(m.target, true);
            } finally {
              isApplying = false;
            }
          }
        }
      });
    }
    observer.observe(document.body, {
      childList: true,
      subtree: true,
      characterData: true,
      attributes: true,
      attributeFilter: ATTRS
    });
  }

  function setLang(nextLang, persist = true) {
    currentLang = nextLang === 'zh-TW' ? 'zh-TW' : 'zh-CN';
    const isTrad = currentLang === 'zh-TW';
    document.documentElement.setAttribute('lang', isTrad ? 'zh-Hant' : 'zh-CN');
    document.documentElement.setAttribute('data-lang', currentLang);
    if (persist) {
      try { localStorage.setItem(LANG_KEY, currentLang); } catch (_) {}
    }
    syncDocumentMeta(isTrad);
    syncToggleButtons();
    apply(document.body);
    ensureObserver();
    document.dispatchEvent(new CustomEvent('nbt-lang-change', { detail: { lang: currentLang, persist: Boolean(persist) } }));
  }

  window.NBT_ZH = {
    getLang: () => currentLang,
    setLang,
    toTraditional,
    toCurrent,
    apply
  };

  document.querySelectorAll('[data-lang-toggle]').forEach(btn => {
    btn.addEventListener('click', () => {
      const next = currentLang === 'zh-TW' ? 'zh-CN' : 'zh-TW';
      setLang(next, true);
    });
  });

  setLang(currentLang, false);
})();
