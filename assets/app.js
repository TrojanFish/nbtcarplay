(function () {
  'use strict';

  // =====================================================
  // 0. Non-intrusive Toast Feedback & Inline SVG Icons
  // =====================================================
  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  const SVG_ICONS = {
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/>',
    moon: '<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>',
    check: '<polyline points="20 6 9 17 4 12"/>',
    checkCircle: '<path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><path d="m9 11 3 3L22 4"/>',
    xCircle: '<circle cx="12" cy="12" r="10"/><path d="m15 9-6 6"/><path d="m9 9 6 6"/>',
    alertTriangle: '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><path d="M12 9v4"/><path d="M12 17h.01"/>',
    zap: '<polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>',
    download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>',
    refresh: '<path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16"/><path d="M16 16h5v5"/>',
    spinner: '<path d="M21 12a9 9 0 1 1-6.219-8.56"/>',
    close: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>'
  };

  function uiIcon(name, extraClass = '') {
    const body = SVG_ICONS[name] || '';
    const cls = extraClass ? `ui-icon ${extraClass}` : 'ui-icon';
    return `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
  }

  let toastTimer = null;
  function showToast(message) {
    const toast = document.getElementById('app-toast');
    if (!toast || !message) return;
    toast.textContent = window.NBT_ZH ? window.NBT_ZH.toCurrent(message) : message;
    toast.classList.add('show');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toast.classList.remove('show');
    }, 2200);
  }

  // =====================================================
  // 1. Theme Switcher (Light / Car-Cockpit Dark)
  // =====================================================
  const THEME_KEY = 'nbt_carplay_theme_v1';
  function applyTheme(theme, persist = false) {
    document.documentElement.setAttribute('data-theme', theme);
    document.querySelectorAll('[data-theme-toggle]').forEach(btn => {
      btn.innerHTML = uiIcon(theme === 'dark' ? 'sun' : 'moon');
      btn.setAttribute('aria-label', theme === 'dark' ? '切换为日间浅色模式' : '切换为车内暗黑模式');
      btn.title = theme === 'dark' ? '切换为日间浅色模式' : '切换为车内暗黑模式';
    });
    if (persist) {
      try { localStorage.setItem(THEME_KEY, theme); } catch (_) {}
    }
  }
  applyTheme(document.documentElement.getAttribute('data-theme') || 'light', false);
  document.querySelectorAll('[data-theme-toggle]').forEach(btn => {
    btn.addEventListener('click', () => {
      const next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      applyTheme(next, true);
      showToast(next === 'dark' ? '已切换至车内暗黑模式' : '已切换至日间浅色模式');
    });
  });

  // =====================================================
  // 2. Copy Buttons (Code Blocks & Inline Chips)
  // =====================================================
  document.querySelectorAll('[data-copy]').forEach(btn => {
    btn.addEventListener('click', async () => {
      const text = btn.dataset.copy;
      try {
        await navigator.clipboard.writeText(text);
      } catch (_) {
        const ta = document.createElement('textarea');
        ta.value = text;
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
      }
      const hasIcon = !!btn.querySelector('svg');
      const origText = btn.textContent;
      const origHtml = btn.innerHTML;
      if (hasIcon) {
        btn.innerHTML = '<svg class="ui-icon ui-icon-lg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>';
      } else {
        btn.textContent = '已复制';
      }
      btn.classList.add('copied');
      showToast('已复制到剪贴板');
      setTimeout(() => {
        if (hasIcon) {
          btn.innerHTML = origHtml;
        } else {
          btn.textContent = origText;
        }
        btn.classList.remove('copied');
      }, 1600);
    });
  });

  // =====================================================
  // 3. Interactive Head-Unit Checker
  // =====================================================
  const unitFeedback = {
    next: {
      cls: 'ok',
      msg: '支持！你的车机是原厂 NBT（HU_NBT，2013–2016 F 系），这是本项目唯一支持且完美适配的型号，可以继续按流程操作。'
    },
    route: {
      cls: 'no',
      msg: '不支持：ROUTE 对应 EntryNav（小屏简配主机），硬件与系统架构与 NBT 完全不同，切勿刷入任何补丁。'
    },
    evo: {
      cls: 'no',
      msg: '不支持：EVO / WAY 对应 NBT EVO 或 EntryNav2。NBT EVO 原厂即可通过 FSC/设码激活自带 CarPlay，严禁混用本教程及 EVO 解锁工具。'
    },
    cic: {
      cls: 'no',
      msg: '不支持：PREMIUM / MOVE / MOTION 属于更早期的 CIC / Champ2 主机，不支持本项目有线 CarPlay 部署。'
    }
  };
  const unitResult = document.getElementById('unit-result');
  document.querySelectorAll('.unit-pill').forEach(pill => {
    pill.setAttribute('aria-pressed', 'false');
    pill.addEventListener('click', () => {
      const key = pill.dataset.unit;
      const info = unitFeedback[key];
      document.querySelectorAll('.unit-pill').forEach(p => {
        p.classList.remove('active-ok', 'active-no');
        p.setAttribute('aria-pressed', 'false');
      });
      if (!info || !unitResult) return;
      pill.classList.add(info.cls === 'ok' ? 'active-ok' : 'active-no');
      pill.setAttribute('aria-pressed', 'true');
      unitResult.className = `unit-result show ${info.cls}`;
      unitResult.innerHTML = `${uiIcon(info.cls === 'ok' ? 'checkCircle' : 'xCircle', 'ui-icon-sm')}<span>${escapeHtml(info.msg)}</span>`;
    });
  });

  // =====================================================
  // 4. Prep Checklist Persistence & Progress
  // =====================================================
  const CHECKLIST_KEY = 'nbt_carplay_prep_checklist_v1';
  const checklistResetBtn = document.getElementById('checklist-reset');
  function updateChecklistProgress(announceComplete = false) {
    const boxes = [...document.querySelectorAll('#prep-checklist input[type="checkbox"]')];
    const done = boxes.filter(b => b.checked).length;
    const total = boxes.length || 1;
    const badge = document.getElementById('checklist-progress');
    const sideStat = document.getElementById('sidebar-checklist-stat');
    const topStat = document.getElementById('topbar-checklist-stat');
    const fill = document.getElementById('checklist-fill');
    if (badge) {
      badge.textContent = done === boxes.length ? `${done} / ${boxes.length} 已就绪` : `${done} / ${boxes.length} 完成`;
      badge.className = `status-pill ${done === boxes.length ? 'status-ok' : 'status-exp'}`;
    }
    if (fill) {
      fill.style.transform = `scaleX(${done / total})`;
    }
    if (checklistResetBtn) {
      checklistResetBtn.hidden = done === 0;
    }
    if (sideStat) sideStat.textContent = `准备清单 ${done}/${boxes.length}`;
    if (topStat) topStat.textContent = `准备 ${done}/${boxes.length}`;
    if (announceComplete && done === boxes.length) {
      showToast('准备工作全部就绪，可继续下一步实操');
    }
  }
  document.querySelectorAll('#prep-checklist li').forEach(item => {
    const checkbox = item.querySelector('input[type="checkbox"]');
    try {
      const saved = JSON.parse(localStorage.getItem(CHECKLIST_KEY) || '{}');
      checkbox.checked = Boolean(saved[checkbox.id]);
      item.classList.toggle('checked', checkbox.checked);
    } catch (_) {}
    item.addEventListener('click', e => {
      if (e.target !== checkbox) checkbox.checked = !checkbox.checked;
      item.classList.toggle('checked', checkbox.checked);
      try {
        const saved = JSON.parse(localStorage.getItem(CHECKLIST_KEY) || '{}');
        saved[checkbox.id] = checkbox.checked;
        localStorage.setItem(CHECKLIST_KEY, JSON.stringify(saved));
      } catch (_) {}
      updateChecklistProgress(true);
    });
  });
  if (checklistResetBtn) {
    checklistResetBtn.addEventListener('click', () => {
      document.querySelectorAll('#prep-checklist li').forEach(item => {
        const cb = item.querySelector('input[type="checkbox"]');
        if (cb) cb.checked = false;
        item.classList.remove('checked');
      });
      try { localStorage.removeItem(CHECKLIST_KEY); } catch (_) {}
      updateChecklistProgress(false);
      showToast('已重置动手前准备清单');
    });
  }
  updateChecklistProgress(false);

  // =====================================================
  // 5. Accessible Tabs + State-Driven Configurator Sync
  // =====================================================
  const CONFIG_KEY = 'nbt_carplay_config_v1';
  const userConfig = { mode: 'fresh', branch: 'valinet', os: 'win', port: '22', fullView: false };
  let syncBranchQuickDownload = null;
  try {
    const savedCfg = JSON.parse(localStorage.getItem(CONFIG_KEY) || '{}');
    Object.assign(userConfig, savedCfg);
    if (userConfig.branch !== 'valinet' && userConfig.branch !== 'jayjay') {
      userConfig.branch = 'valinet';
    }
  } catch (_) {}

  // L5: configurator state is also reflected in the URL hash (#cfg=...) so a
  // configuration is shareable and survives reload. Namespaced under cfg= so it
  // never collides with section anchors (#prep, #ssh-unlock, ...); anchor links
  // keep working natively, and the hash is only written via replaceState (no
  // extra history entries, no scroll jump). The changelog filter is not
  // reflected — it is a transient view filter, not part of the configuration.
  const CFG_HASH_PREFIX = '#cfg=';
  function readConfigHash() {
    try {
      if (!window.location.hash.startsWith(CFG_HASH_PREFIX)) return;
      const params = new URLSearchParams(window.location.hash.slice(CFG_HASH_PREFIX.length));
      const mode = params.get('mode');
      if (mode === 'fresh' || mode === 'minor' || mode === 'major') userConfig.mode = mode;
      const branch = params.get('branch');
      if (branch === 'valinet' || branch === 'jayjay') userConfig.branch = branch;
      const os = params.get('os');
      if (os === 'win' || os === 'unix') userConfig.os = os;
      const port = params.get('port');
      if (port === '22' || port === '31') userConfig.port = port;
      const full = params.get('full');
      if (full === '0' || full === '1') userConfig.fullView = full === '1';
    } catch (_) {}
  }
  function writeConfigHash() {
    try {
      const params = new URLSearchParams({
        mode: userConfig.mode,
        branch: userConfig.branch,
        os: userConfig.os,
        port: userConfig.port,
        full: userConfig.fullView ? '1' : '0',
      });
      window.history.replaceState(null, '', `${CFG_HASH_PREFIX}${params.toString()}`);
    } catch (_) {}
  }
  readConfigHash();

  function activateTabElement(group, btn, focus = false) {
    const btns = group.querySelectorAll('.tab-btn');
    btns.forEach(tab => {
      const selected = tab === btn;
      tab.classList.toggle('active', selected);
      tab.setAttribute('role', 'tab');
      tab.setAttribute('aria-selected', String(selected));
      tab.tabIndex = selected ? 0 : -1;
      const panel = group.querySelector('#' + CSS.escape(tab.dataset.tab));
      if (panel) {
        panel.classList.toggle('active', selected);
        panel.setAttribute('role', 'tabpanel');
        panel.setAttribute('aria-labelledby', tab.id);
        panel.setAttribute('aria-hidden', String(!selected));
      }
    });
    if (focus) btn.focus();
  }

  document.querySelectorAll('.tab-group').forEach((group, groupIndex) => {
    const btns = group.querySelectorAll('.tab-btn');
    const tablist = group.querySelector('.tabs');
    if (tablist) tablist.setAttribute('role', 'tablist');
    btns.forEach((btn, index) => {
      if (!btn.id) btn.id = `guide-tab-${groupIndex + 1}-${index + 1}`;
      btn.setAttribute('aria-controls', btn.dataset.tab);
      btn.addEventListener('click', () => {
        activateTabElement(group, btn);
        if (btn.dataset.syncPort) {
          userConfig.port = btn.dataset.syncPort;
          syncConfigUI(true);
        }
        if (btn.dataset.syncMode) {
          userConfig.mode = btn.dataset.syncMode;
          syncConfigUI(true);
        }
      });
      btn.addEventListener('keydown', event => {
        const current = [...btns].indexOf(btn);
        let next = current;
        if (event.key === 'ArrowRight') next = (current + 1) % btns.length;
        else if (event.key === 'ArrowLeft') next = (current - 1 + btns.length) % btns.length;
        else if (event.key === 'Home') next = 0;
        else if (event.key === 'End') next = btns.length - 1;
        else return;
        event.preventDefault();
        activateTabElement(group, btns[next], true);
      });
    });
    const activeButton = group.querySelector('.tab-btn.active') || btns[0];
    if (activeButton) activateTabElement(group, activeButton);
  });

  function syncConfigUI(persist = false) {
    if (persist) {
      try { localStorage.setItem(CONFIG_KEY, JSON.stringify(userConfig)); } catch (_) {}
      writeConfigHash();
    }

    // 1) Update segmented buttons & reset visibility
    document.querySelectorAll('[data-config-group]').forEach(group => {
      const key = group.dataset.configGroup;
      group.querySelectorAll('.seg-btn').forEach(btn => {
        const active = btn.dataset.value === userConfig[key];
        btn.classList.toggle('active', active);
        btn.setAttribute('aria-pressed', String(active));
      });
    });

    const configResetBtn = document.getElementById('config-reset-btn');
    if (configResetBtn) {
      const isDefault =
        userConfig.mode === 'fresh' &&
        userConfig.branch === 'valinet' &&
        userConfig.os === 'win' &&
        userConfig.port === '22' &&
        !userConfig.fullView;
      configResetBtn.hidden = isDefault;
    }

    const fullToggle = document.getElementById('toggle-full-view');
    if (fullToggle) {
      fullToggle.classList.toggle('active', userConfig.fullView);
      fullToggle.setAttribute('aria-pressed', String(userConfig.fullView));
      fullToggle.innerHTML = userConfig.fullView
        ? `${uiIcon('check', 'ui-icon-xs')}<span>当前：完整显示所有步骤</span>`
        : '显示完整图文（不折叠无关步骤）';
    }

    // 2) Highlight selected branch card & route card
    document.querySelectorAll('[data-branch-card]').forEach(card => {
      const selected = card.dataset.branchCard === userConfig.branch;
      card.classList.toggle('is-selected', selected);
      card.setAttribute('aria-pressed', String(selected));
    });
    document.querySelectorAll('[data-route-card]').forEach(card => {
      const selected = card.dataset.routeCard === userConfig.mode;
      card.classList.toggle('is-selected', selected);
      card.setAttribute('aria-pressed', String(selected));
    });

    // 3) Sync Section 03 & Section 04 collapse/skip state
    const shouldSkipSsh = !userConfig.fullView && userConfig.mode !== 'fresh';
    const skipUnlock = document.getElementById('skip-ssh-unlock');
    const bodyUnlock = document.getElementById('ssh-unlock-body');
    const skipVerify = document.getElementById('skip-ssh-verify');
    const bodyVerify = document.getElementById('ssh-verify-body');
    if (skipUnlock && bodyUnlock) {
      skipUnlock.classList.toggle('show', shouldSkipSsh);
      bodyUnlock.classList.toggle('collapsed', shouldSkipSsh);
    }
    if (skipVerify && bodyVerify) {
      skipVerify.classList.toggle('show', shouldSkipSsh);
      bodyVerify.classList.toggle('collapsed', shouldSkipSsh);
    }

    // 4) Sync Section 04 SSH port highlight
    const portBadge = document.getElementById('ssh-port-badge');
    if (portBadge) portBadge.textContent = `当前聚焦：${userConfig.port} 端口`;
    document.querySelectorAll('[data-port-card]').forEach(card => {
      const isMatch = card.dataset.portCard === userConfig.port;
      card.classList.toggle('highlighted', isMatch);
      card.classList.toggle('dimmed', !userConfig.fullView && !isMatch);
      card.setAttribute('aria-pressed', isMatch ? 'true' : 'false');
      const tag = card.querySelector('[data-port-tag]');
      if (tag) tag.style.display = isMatch ? 'inline-block' : 'none';
    });

    // 5) Sync Section 05 install tab & disclosures & dynamic port text
    const instGroup = document.getElementById('install-tabs');
    if (instGroup) {
      const targetBtn = instGroup.querySelector(`.tab-btn[data-sync-mode="${userConfig.mode}"]`);
      if (targetBtn) activateTabElement(instGroup, targetBtn);
    }
    const unixDisc = document.getElementById('unix-platform-disclosure');
    if (unixDisc) unixDisc.open = userConfig.os === 'unix';
    const port31Disc = document.getElementById('port31-disclosure');
    if (port31Disc) port31Disc.open = userConfig.port === '31';
    document.querySelectorAll('.dynamic-port-text').forEach(el => {
      el.textContent = userConfig.port === '31' ? '31（当前选择）' : '22（当前选择）';
    });

    // 6) Summary text & interactive journey stepper
    const modeNames = { fresh: '首次全新安装', minor: '同架构常规更新', major: '跨代 / 跨分支升级' };
    const branchNames = { valinet: 'valinet 主线', jayjay: 'JayJay3071' };
    const osNames = { win: 'Windows', unix: 'macOS / Linux' };
    const nextStepHint = userConfig.mode === 'fresh'
      ? '请按 01 → 03 → 04 → 05 依次操作。'
      : '已为你收起首次开 SSH 步骤，直接核对第 05 步即可。';
    const nextLink = document.getElementById('config-next-link');
    if (nextLink) {
      nextLink.href = userConfig.mode === 'fresh' ? '#prep' : '#install';
      nextLink.textContent = userConfig.mode === 'fresh' ? '从主机确认开始 →' : '前往安装与更新 →';
    }
    const summaryEl = document.getElementById('config-summary');
    if (summaryEl) {
      const span = summaryEl.querySelector('span');
      if (span) {
        span.innerHTML = `当前路线：<strong>${modeNames[userConfig.mode]}</strong> · 目标 <strong>${branchNames[userConfig.branch]}</strong> · <strong>${osNames[userConfig.os]} + ${userConfig.port} 端口</strong>。${nextStepHint}`;
      }
    }
    const journeyEl = document.getElementById('config-journey');
    if (journeyEl) {
      const steps = [
        { num: '01', label: '鉴别选型', href: '#prep', skipped: false, primary: userConfig.mode === 'fresh' },
        { num: '03', label: '开启 SSH', href: '#ssh-unlock', skipped: shouldSkipSsh, primary: false },
        { num: '04', label: '验证连通', href: '#ssh-verify', skipped: shouldSkipSsh, primary: false },
        { num: '05', label: userConfig.mode === 'major' ? '先卸再装' : '推送安装', href: '#install', skipped: false, primary: userConfig.mode !== 'fresh' },
        { num: '06', label: '调优避坑', href: '#usage', skipped: false, primary: false }
      ];
      // The first non-skipped step is current on first paint; the scroll spy
      // keeps it in sync afterwards. (Without this, the map shows no current
      // step until a scroll event lands on a journey section.)
      const firstVisible = steps.findIndex((step) => !step.skipped);
      journeyEl.innerHTML = steps.map((step, idx) => {
        const isCurrent = idx === firstVisible;
        const cls = `journey-step${step.primary ? ' is-primary' : ''}${step.skipped ? ' is-skipped' : ''}${isCurrent ? ' is-current' : ''}`;
        const suffix = step.skipped ? '（已跳过）' : '';
        const currentAttr = isCurrent ? ' aria-current="step"' : '';
        const node = `<a class="${cls}" href="${step.href}" title="${step.num} ${step.label}${suffix}"${currentAttr}><span class="journey-step-num">${step.num}</span><span class="journey-step-label">${step.label}</span></a>`;
        return idx < steps.length - 1 ? `${node}<span class="journey-arrow" aria-hidden="true">→</span>` : node;
      }).join('');
    }
    const usageBranchNote = document.getElementById('usage-branch-note');
    if (usageBranchNote) {
      usageBranchNote.hidden = userConfig.branch !== 'jayjay';
    }
    if (typeof syncBranchQuickDownload === 'function') {
      syncBranchQuickDownload();
    }
  }

  document.querySelectorAll('[data-config-group]').forEach(group => {
    const key = group.dataset.configGroup;
    group.querySelectorAll('.seg-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        userConfig[key] = btn.dataset.value;
        syncConfigUI(true);
      });
    });
  });

  const toggleFullViewBtn = document.getElementById('toggle-full-view');
  if (toggleFullViewBtn) {
    toggleFullViewBtn.addEventListener('click', () => {
      userConfig.fullView = !userConfig.fullView;
      syncConfigUI(true);
    });
  }

  const configResetBtnEl = document.getElementById('config-reset-btn');
  if (configResetBtnEl) {
    configResetBtnEl.addEventListener('click', () => {
      Object.assign(userConfig, { mode: 'fresh', branch: 'valinet', os: 'win', port: '22', fullView: false });
      try { localStorage.removeItem(CONFIG_KEY); } catch (_) {}
      syncConfigUI(false);
      showToast('已恢复默认安装路线');
    });
  }

  // Direct manipulation: allow clicking branch cards, route cards, and SSH port cards directly
  const branchToastNames = { valinet: 'valinet 主线', jayjay: 'JayJay3071' };
  document.querySelectorAll('[data-branch-card]').forEach(card => {
    const pickBranch = () => {
      const next = card.dataset.branchCard;
      if (!next || userConfig.branch === next) return;
      userConfig.branch = next;
      syncConfigUI(true);
      showToast(`已切换目标分支：${branchToastNames[next] || next}`);
    };
    card.addEventListener('click', e => {
      if (e.target.closest('a, button')) return;
      pickBranch();
    });
    card.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        pickBranch();
      }
    });
  });

  const routeToastNames = { fresh: '首次全新安装', minor: '同架构常规更新', major: '跨代 / 跨分支升级' };
  document.querySelectorAll('[data-route-card]').forEach(card => {
    const pickRoute = () => {
      const next = card.dataset.routeCard;
      if (!next || userConfig.mode === next) return;
      userConfig.mode = next;
      syncConfigUI(true);
      showToast(`已切换路线：${routeToastNames[next] || next}`);
    };
    card.addEventListener('click', e => {
      if (e.target.closest('a, button')) return;
      pickRoute();
    });
    card.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        pickRoute();
      }
    });
  });

  document.querySelectorAll('[data-port-card]').forEach(card => {
    const selectPort = () => {
      const nextPort = card.dataset.portCard;
      if (!nextPort || userConfig.port === nextPort) return;
      userConfig.port = nextPort;
      syncConfigUI(true);
      showToast(`已切换验证端口：${nextPort} 端口`);
    };
    card.addEventListener('click', e => {
      if (e.target.closest('a, button, summary, details, code')) return;
      selectPort();
    });
    card.addEventListener('keydown', e => {
      if (e.target.closest('a, button, summary, details, code')) return;
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        selectPort();
      }
    });
  });

  document.querySelectorAll('[data-expand-section]').forEach(btn => {
    btn.addEventListener('click', () => {
      const body = document.getElementById(btn.dataset.expandSection);
      if (body) body.classList.remove('collapsed');
      const notice = btn.closest('.skip-notice');
      if (notice) notice.classList.remove('show');
    });
  });

  syncConfigUI(false);

  // =====================================================
  // 6. Responsive Drawer TOC & Edge-Rail Scroll-Spy
  // =====================================================
  const tocSidebar = document.getElementById('toc-sidebar');
  const tocToggle = document.getElementById('toc-toggle');
  const tocClose = document.getElementById('toc-close');
  const tocScrim = document.getElementById('toc-scrim');
  const tocLinks = document.querySelectorAll('.toc a, .edge-toc a');
  const drawerLinks = document.querySelectorAll('.toc a');
  const sections = document.querySelectorAll('main section[id]');
  const drawerMQ = window.matchMedia('(max-width: 1239px)');
  const rescueModal = document.getElementById('rescue-modal');
  const qrModal = document.getElementById('qr-modal');
  const shareModal = document.getElementById('share-modal');
  const shotLightbox = document.getElementById('shot-lightbox');

  function syncOverlayLock() {
    const drawerOpen = Boolean(drawerMQ.matches && tocSidebar.classList.contains('open'));
    const modalOpen = Boolean(
      (rescueModal && rescueModal.classList.contains('open')) ||
      (qrModal && qrModal.classList.contains('open')) ||
      (shareModal && shareModal.classList.contains('open')) ||
      (shotLightbox && shotLightbox.classList.contains('open'))
    );
    document.body.classList.toggle('overlay-open', drawerOpen || modalOpen);
  }

  function syncDrawerInert() {
    const isDrawer = drawerMQ.matches;
    const isOpen = tocSidebar.classList.contains('open');
    if (!isDrawer) {
      tocSidebar.classList.remove('open');
      tocSidebar.setAttribute('aria-hidden', 'true');
      tocSidebar.inert = true;
      tocScrim.hidden = true;
      tocToggle.setAttribute('aria-expanded', 'false');
    } else {
      tocSidebar.setAttribute('aria-hidden', String(!isOpen));
      tocSidebar.inert = !isOpen;
    }
    syncOverlayLock();
  }

  function setTocOpen(open) {
    if (!drawerMQ.matches) return;
    tocSidebar.classList.toggle('open', open);
    tocSidebar.setAttribute('aria-hidden', String(!open));
    tocSidebar.inert = !open;
    tocToggle.setAttribute('aria-expanded', String(open));
    tocScrim.hidden = !open;
    syncOverlayLock();
    if (open) tocClose.focus();
    else tocToggle.focus();
  }

  tocToggle.addEventListener('click', () => setTocOpen(!tocSidebar.classList.contains('open')));
  tocClose.addEventListener('click', () => setTocOpen(false));
  tocScrim.addEventListener('click', () => setTocOpen(false));
  drawerLinks.forEach(link => link.addEventListener('click', () => setTocOpen(false)));
  drawerMQ.addEventListener('change', syncDrawerInert);
  syncDrawerInert();

  // Scroll spy + reading progress + floating back-to-top
  const readProgressBar = document.getElementById('read-progress-bar');
  const backToTopBtn = document.getElementById('back-to-top');
  if (backToTopBtn) {
    backToTopBtn.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }
  // Back-to-top hides while scrolling down (so it never covers text being
  // read) and returns on scroll-up or when scrolling stops.
  let lastScrollY = window.scrollY;
  let scrollStopTimer = null;
  window.addEventListener('scroll', () => {
    let current = 'prep';
    sections.forEach(sec => {
      if (window.scrollY >= sec.offsetTop - 130) current = sec.getAttribute('id');
    });
    if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 40) {
      const lastSec = sections[sections.length - 1];
      if (lastSec) current = lastSec.getAttribute('id');
    }
    tocLinks.forEach(link => {
      const isCurrent = link.getAttribute('href') === '#' + current;
      link.classList.toggle('active', isCurrent);
      if (isCurrent) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
    // The journey only covers prep/ssh-unlock/ssh-verify/install/usage. When the
    // reader is in a section outside that set (newbie overview, configurator,
    // install-modes, or anything below usage), the first journey step stays
    // current instead of the map going blank.
    const journeyIds = new Set(['prep', 'ssh-unlock', 'ssh-verify', 'install', 'usage']);
    const journeyCurrent = journeyIds.has(current) ? current : 'prep';
    document.querySelectorAll('#config-journey .journey-step').forEach(step => {
      const isCurrent = step.getAttribute('href') === '#' + journeyCurrent;
      step.classList.toggle('is-current', isCurrent);
      if (isCurrent) step.setAttribute('aria-current', 'step');
      else step.removeAttribute('aria-current');
    });
    if (readProgressBar) {
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const ratio = Math.min(1, Math.max(0, window.scrollY / maxScroll));
      readProgressBar.style.transform = `scaleX(${ratio.toFixed(4)})`;
    }
    if (backToTopBtn) {
      const scrollingDown = window.scrollY > lastScrollY;
      lastScrollY = window.scrollY;
      if (scrollingDown) {
        backToTopBtn.classList.remove('show');
      } else {
        backToTopBtn.classList.toggle('show', window.scrollY > 480);
      }
      clearTimeout(scrollStopTimer);
      scrollStopTimer = setTimeout(() => {
        backToTopBtn.classList.toggle('show', window.scrollY > 480);
      }, 600);
    }
  }, { passive: true });
  window.dispatchEvent(new Event('scroll'));

  // =====================================================
  // 7. Emergency Rescue Modal
  // =====================================================
  const rescueClose = document.getElementById('rescue-close');
  let lastRescueFocus = null;

  function openRescueModal(trigger) {
    lastRescueFocus = trigger || document.activeElement;
    rescueModal.hidden = false;
    rescueModal.classList.add('open');
    syncOverlayLock();
    rescueClose.focus();
  }
  function closeRescueModal() {
    rescueModal.classList.remove('open');
    rescueModal.hidden = true;
    syncOverlayLock();
    if (lastRescueFocus && typeof lastRescueFocus.focus === 'function' && !lastRescueFocus.closest('[inert]')) {
      lastRescueFocus.focus();
    } else if (drawerMQ.matches && tocToggle) {
      tocToggle.focus();
    }
  }
  document.querySelectorAll('[data-open-rescue]').forEach(btn => {
    btn.addEventListener('click', () => {
      setTocOpen(false);
      openRescueModal(btn);
    });
  });
  rescueClose.addEventListener('click', closeRescueModal);
  rescueModal.addEventListener('click', e => {
    if (e.target === rescueModal) closeRescueModal();
  });
  const gotoSec7 = document.getElementById('rescue-goto-sec7');
  if (gotoSec7) gotoSec7.addEventListener('click', closeRescueModal);

  const qrModalCloseBtn = document.getElementById('qr-modal-close');
  const qrDialog = document.getElementById('qr-dialog');
  const qrFrame = document.getElementById('qr-modal-frame');
  const qrImg = document.getElementById('qr-modal-img');
  const qrSlider = document.getElementById('qr-zoom-slider');
  const qrZoomInBtn = document.getElementById('qr-zoom-in');
  const qrZoomOutBtn = document.getElementById('qr-zoom-out');
  const qrZoomResetBtn = document.getElementById('qr-zoom-reset');
  const qrZoomValueEl = document.getElementById('qr-zoom-value');
  const qrPresetBtns = document.querySelectorAll('[data-qr-preset]');
  const QR_ZOOM_MIN = 70;
  const QR_ZOOM_MAX = 155;
  const QR_ZOOM_DEFAULT = 100;
  let qrZoomPct = QR_ZOOM_DEFAULT;
  let lastQrFocus = null;

  function applyQrZoom(nextPct) {
    const clamped = Math.round(Math.min(QR_ZOOM_MAX, Math.max(QR_ZOOM_MIN, Number(nextPct) || QR_ZOOM_DEFAULT)));
    qrZoomPct = clamped;
    const ratio = clamped / 100;
    if (qrImg) {
      qrImg.style.setProperty('--qr-zoom', ratio.toFixed(3));
      qrImg.classList.toggle('is-full-poster', clamped <= 75);
    }
    if (qrFrame) {
      qrFrame.classList.toggle('is-zoomed', clamped > 105);
      qrFrame.classList.toggle('is-full-poster', clamped <= 75);
    }
    if (qrDialog) {
      qrDialog.classList.toggle('is-expanded', clamped >= 120);
    }
    if (qrSlider) qrSlider.value = String(clamped);
    if (qrZoomValueEl) qrZoomValueEl.textContent = `${clamped}%`;
    if (qrZoomOutBtn) qrZoomOutBtn.disabled = clamped <= QR_ZOOM_MIN;
    if (qrZoomInBtn) qrZoomInBtn.disabled = clamped >= QR_ZOOM_MAX;
    qrPresetBtns.forEach(btn => {
      const target = Number(btn.dataset.qrPreset);
      const isMatch = Math.abs(target - clamped) <= 5;
      btn.classList.toggle('active', isMatch);
      btn.setAttribute('aria-pressed', String(isMatch));
    });
  }

  function openQrModal(trigger) {
    if (!qrModal) return;
    lastQrFocus = trigger || document.activeElement;
    const dataset = (trigger && trigger.dataset) || {};
    if (dataset.qrSrc && qrImg) {
      qrImg.src = dataset.qrSrc;
      if (dataset.qrAlt) qrImg.alt = dataset.qrAlt;
    }
    if (dataset.qrTitle) {
      const qrTitle = document.getElementById('qr-modal-title');
      if (qrTitle) qrTitle.textContent = dataset.qrTitle;
    }
    if (dataset.qrSrc) {
      const qrSaveLink = document.getElementById('qr-save-link');
      if (qrSaveLink) {
        qrSaveLink.href = dataset.qrSrc;
        if (dataset.qrDownload) qrSaveLink.setAttribute('download', dataset.qrDownload);
      }
    }
    applyQrZoom(QR_ZOOM_DEFAULT);
    qrModal.hidden = false;
    qrModal.classList.add('open');
    syncOverlayLock();
    if (qrModalCloseBtn) qrModalCloseBtn.focus();
  }
  function closeQrModal() {
    if (!qrModal) return;
    qrModal.classList.remove('open');
    qrModal.hidden = true;
    syncOverlayLock();
    if (lastQrFocus && typeof lastQrFocus.focus === 'function') {
      lastQrFocus.focus();
    }
  }
  document.querySelectorAll('[data-open-qr]').forEach(trigger => {
    trigger.addEventListener('click', () => openQrModal(trigger));
  });
  if (qrModalCloseBtn) {
    qrModalCloseBtn.addEventListener('click', closeQrModal);
  }
  if (qrModal) {
    qrModal.addEventListener('click', e => {
      if (e.target === qrModal) closeQrModal();
    });
  }
  if (qrSlider) {
    qrSlider.addEventListener('input', () => applyQrZoom(qrSlider.value));
  }
  if (qrZoomInBtn) {
    qrZoomInBtn.addEventListener('click', () => applyQrZoom(qrZoomPct + 15));
  }
  if (qrZoomOutBtn) {
    qrZoomOutBtn.addEventListener('click', () => applyQrZoom(qrZoomPct - 15));
  }
  if (qrZoomResetBtn) {
    qrZoomResetBtn.addEventListener('click', () => applyQrZoom(QR_ZOOM_DEFAULT));
  }
  qrPresetBtns.forEach(btn => {
    btn.addEventListener('click', () => applyQrZoom(btn.dataset.qrPreset));
  });
  if (qrFrame) {
    qrFrame.addEventListener('click', () => {
      applyQrZoom(qrZoomPct >= 125 ? QR_ZOOM_DEFAULT : 135);
    });
    qrFrame.addEventListener('wheel', e => {
      if (!qrModal || !qrModal.classList.contains('open')) return;
      e.preventDefault();
      applyQrZoom(qrZoomPct + (e.deltaY < 0 ? 10 : -10));
    }, { passive: false });

    let pinchStartDist = 0;
    let pinchStartZoom = QR_ZOOM_DEFAULT;
    qrFrame.addEventListener('touchstart', e => {
      if (e.touches && e.touches.length === 2) {
        const dx = e.touches[0].clientX - e.touches[1].clientX;
        const dy = e.touches[0].clientY - e.touches[1].clientY;
        pinchStartDist = Math.hypot(dx, dy);
        pinchStartZoom = qrZoomPct;
      }
    }, { passive: true });
    qrFrame.addEventListener('touchmove', e => {
      if (e.touches && e.touches.length === 2 && pinchStartDist > 0) {
        e.preventDefault();
        const dx = e.touches[0].clientX - e.touches[1].clientX;
        const dy = e.touches[0].clientY - e.touches[1].clientY;
        const ratio = Math.hypot(dx, dy) / pinchStartDist;
        applyQrZoom(pinchStartZoom * ratio);
      }
    }, { passive: false });
    qrFrame.addEventListener('touchend', () => {
      pinchStartDist = 0;
    }, { passive: true });
  }

  // =====================================================
  // 7b. Screenshot strips (swipe) + lightbox (tap to zoom)
  // =====================================================
  const shotLightboxImg = document.getElementById('shot-lightbox-img');
  const shotLightboxCaption = document.getElementById('shot-lightbox-caption');
  const shotLightboxCount = document.getElementById('shot-lightbox-count');
  const shotLightboxStage = document.getElementById('shot-lightbox-stage');
  const shotLightboxZoomBtn = document.getElementById('shot-lightbox-zoom');
  const shotLightboxPrevBtn = document.getElementById('shot-lightbox-prev');
  const shotLightboxNextBtn = document.getElementById('shot-lightbox-next');
  const shotLightboxCloseBtn = document.getElementById('shot-lightbox-close');
  const reduceMotionMQ = window.matchMedia('(prefers-reduced-motion: reduce)');
  let shotList = [];
  let shotIndex = 0;
  let shotFull = false;
  let lastShotFocus = null;
  const shotStripUpdaters = [];

  function setShotFull(full) {
    shotFull = Boolean(full);
    if (shotLightboxStage) shotLightboxStage.classList.toggle('is-full', shotFull);
    if (shotLightboxZoomBtn) {
      shotLightboxZoomBtn.setAttribute('aria-pressed', String(shotFull));
      shotLightboxZoomBtn.textContent = shotFull ? '适应屏幕' : '查看原图';
    }
  }

  function renderShot() {
    const item = shotList[shotIndex];
    if (!item) return;
    if (shotLightboxImg) {
      shotLightboxImg.src = item.src;
      shotLightboxImg.alt = item.alt;
    }
    if (shotLightboxCaption) shotLightboxCaption.innerHTML = item.caption;
    if (shotLightboxCount) shotLightboxCount.textContent = `${shotIndex + 1} / ${shotList.length}`;
    if (shotLightboxPrevBtn) shotLightboxPrevBtn.disabled = shotIndex === 0;
    if (shotLightboxNextBtn) shotLightboxNextBtn.disabled = shotIndex === shotList.length - 1;
  }

  function showShot(nextIndex) {
    if (!shotList.length) return;
    shotIndex = Math.min(shotList.length - 1, Math.max(0, nextIndex));
    setShotFull(false);
    renderShot();
  }

  function openShotLightbox(strip, index) {
    if (!shotLightbox) return;
    const title = strip ? strip.dataset.shotTitle : '';
    const figures = strip ? Array.from(strip.querySelectorAll('figure.tool-screenshot')) : [];
    shotList = figures.map(fig => {
      const img = fig.querySelector('img');
      const cap = fig.querySelector('figcaption');
      return {
        src: img ? img.getAttribute('src') : '',
        alt: img ? img.getAttribute('alt') || '' : '',
        caption: cap ? cap.innerHTML : '',
      };
    }).filter(item => item.src);
    if (!shotList.length) return;
    shotIndex = Math.min(shotList.length - 1, Math.max(0, index || 0));
    const titleEl = document.getElementById('shot-lightbox-title');
    if (titleEl && title) titleEl.textContent = title;
    lastShotFocus = document.activeElement;
    setShotFull(false);
    renderShot();
    shotLightbox.hidden = false;
    shotLightbox.classList.add('open');
    syncOverlayLock();
    if (shotLightboxCloseBtn) shotLightboxCloseBtn.focus();
  }

  function closeShotLightbox() {
    if (!shotLightbox) return;
    shotLightbox.classList.remove('open');
    shotLightbox.hidden = true;
    syncOverlayLock();
    if (lastShotFocus && typeof lastShotFocus.focus === 'function') lastShotFocus.focus();
  }

  document.querySelectorAll('[data-shot-strip]').forEach(strip => {
    const track = strip.querySelector('.shot-track');
    const figures = Array.from(strip.querySelectorAll('figure.tool-screenshot'));
    const prevBtn = strip.querySelector('[data-shot-prev]');
    const nextBtn = strip.querySelector('[data-shot-next]');
    const countEl = strip.querySelector('.shot-count');
    if (!track || !figures.length) return;
    function itemWidth() {
      const first = figures[0];
      if (!first) return 0;
      const rect = first.getBoundingClientRect();
      return rect.width ? rect.width + 12 : 0;
    }
    function currentIndex() {
      const w = itemWidth();
      if (!w) return 0;
      return Math.min(figures.length - 1, Math.max(0, Math.round(track.scrollLeft / w)));
    }
    function updateStripNav() {
      const i = currentIndex();
      if (countEl) countEl.textContent = `${i + 1} / ${figures.length}`;
      if (prevBtn) prevBtn.disabled = i === 0;
      if (nextBtn) nextBtn.disabled = i === figures.length - 1;
    }
    const scrollBehavior = reduceMotionMQ.matches ? 'auto' : 'smooth';
    if (prevBtn) prevBtn.addEventListener('click', () => track.scrollBy({ left: -itemWidth(), behavior: scrollBehavior }));
    if (nextBtn) nextBtn.addEventListener('click', () => track.scrollBy({ left: itemWidth(), behavior: scrollBehavior }));
    track.addEventListener('scroll', updateStripNav, { passive: true });
    figures.forEach((fig, i) => {
      const btn = fig.querySelector('.shot-zoom-btn');
      if (btn) btn.addEventListener('click', () => openShotLightbox(strip, i));
    });
    shotStripUpdaters.push(updateStripNav);
    updateStripNav();
  });
  window.addEventListener('resize', () => shotStripUpdaters.forEach(fn => fn()));

  if (shotLightboxCloseBtn) shotLightboxCloseBtn.addEventListener('click', closeShotLightbox);
  if (shotLightbox) shotLightbox.addEventListener('click', e => {
    if (e.target === shotLightbox) closeShotLightbox();
  });
  if (shotLightboxPrevBtn) shotLightboxPrevBtn.addEventListener('click', () => showShot(shotIndex - 1));
  if (shotLightboxNextBtn) shotLightboxNextBtn.addEventListener('click', () => showShot(shotIndex + 1));
  if (shotLightboxZoomBtn) shotLightboxZoomBtn.addEventListener('click', () => setShotFull(!shotFull));
  if (shotLightboxImg) shotLightboxImg.addEventListener('click', () => setShotFull(!shotFull));

  document.addEventListener('keydown', event => {
    const activeModal = (shotLightbox && shotLightbox.classList.contains('open'))
      ? shotLightbox
      : (rescueModal.classList.contains('open')
        ? rescueModal
        : (qrModal && qrModal.classList.contains('open')
          ? qrModal
          : (shareModal && shareModal.classList.contains('open') ? shareModal : null)));
    if (qrModal && qrModal.classList.contains('open')) {
      if (event.key === '+' || event.key === '=') {
        event.preventDefault();
        applyQrZoom(qrZoomPct + 15);
        return;
      }
      if (event.key === '-' || event.key === '_') {
        event.preventDefault();
        applyQrZoom(qrZoomPct - 15);
        return;
      }
      if (event.key === '0') {
        event.preventDefault();
        applyQrZoom(QR_ZOOM_DEFAULT);
        return;
      }
    }
    if (event.key === 'Tab' && activeModal) {
      const focusables = [...activeModal.querySelectorAll('a[href], button:not([disabled]), input:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])')]
        .filter(el => !el.hidden && el.offsetParent !== null);
      if (focusables.length) {
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
      return;
    }
    if (event.key === 'Escape') {
      if (shotLightbox && shotLightbox.classList.contains('open')) closeShotLightbox();
      else if (shareModal && shareModal.classList.contains('open')) closeShareModal();
      else if (qrModal && qrModal.classList.contains('open')) closeQrModal();
      else if (rescueModal.classList.contains('open')) closeRescueModal();
      else if (tocSidebar.classList.contains('open')) setTocOpen(false);
    }
    if (shotLightbox && shotLightbox.classList.contains('open')) {
      if (event.key === 'ArrowLeft') { event.preventDefault(); showShot(shotIndex - 1); return; }
      if (event.key === 'ArrowRight') { event.preventDefault(); showShot(shotIndex + 1); return; }
    }
  });

  // =====================================================
  // 8. Incremental Release Rendering & Live GitHub Check
  // =====================================================
  const CACHE_KEY = 'nbt_carplay_live_cache_v1';
  const CACHE_TTL_MS = 15 * 60 * 1000; // 15 minutes
  const BASE_DATA = window.NBT_RELEASES_DATA || { lastSyncedAt: '', trackedRepos: [], releases: [] };
  let liveExtraReleases = [];
  let activeFilter = 'all';

  const RELAY_ORIGIN = 'https://nbtcarplay.208188.xyz';

  function sanitizeHttpUrl(rawUrl, allowRelativeDownload = false) {
    try {
      const s = String(rawUrl || '').trim();
      if (!s) return '#';
      if (allowRelativeDownload && s.startsWith('/download/')) return s;
      const baseOrigin = (window.location.origin && window.location.origin !== 'null')
        ? window.location.origin
        : RELAY_ORIGIN;
      const parsed = new URL(s, baseOrigin);
      if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
        return parsed.href;
      }
    } catch (_) {}
    return '#';
  }

  function formatRelayHref(relayPath) {
    const host = window.location.hostname || '';
    const canUseSameOriginRelay =
      host === 'nbtcarplay.208188.xyz' ||
      host.endsWith('.workers.dev') ||
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host.endsWith('.run.app');
    return canUseSameOriginRelay ? relayPath : `${RELAY_ORIGIN}${relayPath}`;
  }

  function getDownloadHref(rawUrl) {
    try {
      const s = String(rawUrl || '').trim();
      if (s.startsWith('/download/')) {
        return formatRelayHref(s);
      }
      const url = new URL(s, window.location.href);
      if (url.pathname.startsWith('/download/')) {
        return formatRelayHref(url.pathname);
      }
      const parts = url.pathname.split('/').map(part => decodeURIComponent(part));
      const allowedRepos = new Set(['valinet/nbt-android-auto', 'valinet/nbt-aacp', 'JayJay3071/nbt-android-auto', 'Kammelleon/NBT-CarPlay']);
      if (url.hostname === 'github.com' && url.pathname === '/user-attachments/files/35550208/UPD01234.bin.txt') {
        return formatRelayHref('/download/community/UPD01234.bin.txt');
      }
      if (url.hostname !== 'github.com' || parts.length !== 7 || parts[3] !== 'releases' || parts[4] !== 'download') return '';
      if (!allowedRepos.has(`${parts[1]}/${parts[2]}`)) return '';
      if (parts[5] === '.' || parts[5] === '..' || !/^[A-Za-z0-9._-]{1,180}$/.test(parts[5]) || !/^[A-Za-z0-9._-]{1,180}\.(exe|zip|txt)$/i.test(parts[6])) return '';
      return formatRelayHref(`/download/${parts.slice(1).map(encodeURIComponent).join('/')}`);
    } catch {
      return '';
    }
  }

  document.querySelectorAll('[data-relay-download]').forEach(link => {
    const rawAttr = link.getAttribute('href') || link.href;
    const relayed = getDownloadHref(rawAttr);
    if (relayed) link.setAttribute('href', relayed);
  });

  function formatShortTime(iso, includeTz = false) {
    if (!iso) return '本地基线';
    const d = new Date(iso);
    if (isNaN(d.getTime())) return iso;
    const parts = new Intl.DateTimeFormat('zh-CN', {
      timeZone: 'Asia/Shanghai',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).formatToParts(d);
    const get = (type) => (parts.find((p) => p.type === type) || {}).value || '';
    let hour = get('hour');
    if (hour === '24') hour = '00';
    const formatted = `${get('year')}-${get('month')}-${get('day')} ${hour}:${get('minute')}`;
    return includeTz ? `${formatted} (UTC+8)` : formatted;
  }

  function classifyChangeType(line) {
    const low = line.toLowerCase();
    if (/(fix|bug|crash|hang|dead|eliminate|hiccup|repair|shutdown|stop idle)/.test(low)) return 'fix';
    if (/(add|new|support|enable|introduce)/.test(low)) return 'new';
    return 'chg';
  }

  function renderInlineMarkdown(source) {
    const input = String(source || '');
    const tokenRe = /`([^`]+)`|\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)|\*\*([^*]+)\*\*/g;
    let out = '';
    let lastIndex = 0;
    let match;
    while ((match = tokenRe.exec(input)) !== null) {
      if (match.index > lastIndex) {
        out += escapeHtml(input.slice(lastIndex, match.index));
      }
      if (match[1] !== undefined) {
        out += `<code translate="no">${escapeHtml(match[1])}</code>`;
      } else if (match[2] !== undefined && match[3] !== undefined) {
        const safeHref = sanitizeHttpUrl(match[3]);
        const safeLabel = escapeHtml(match[2]);
        out += safeHref === '#'
          ? safeLabel
          : `<a href="${escapeHtml(safeHref)}" target="_blank" rel="noopener noreferrer">${safeLabel}</a>`;
      } else if (match[4] !== undefined) {
        out += `<strong>${escapeHtml(match[4])}</strong>`;
      }
      lastIndex = tokenRe.lastIndex;
    }
    if (lastIndex < input.length) {
      out += escapeHtml(input.slice(lastIndex));
    }
    return out;
  }

  function parseRawBodyToChanges(body) {
    if (!body || !body.trim()) {
      return [{ type: 'chg', html: '上游未附带文字更新说明，请点击版本号前往 GitHub 查看详情。' }];
    }
    const sourceLines = body.split(/\r?\n/);
    const sectionStart = sourceLines.findIndex(line => /^\s{0,3}#{0,6}\s*(?:changes since|what'?s changed|changelog)\b/i.test(line));
    const selectedLines = sectionStart >= 0 ? sourceLines.slice(sectionStart + 1) : sourceLines;
    const hasBullets = selectedLines.some(line => /^\s*[-*+]\s+/.test(line));
    const lines = [];
    let inCodeFence = false;
    let current = '';
    for (const raw of selectedLines) {
      const line = raw.trim();
      if (/^```/.test(line)) { inCodeFence = !inCodeFence; continue; }
      if (inCodeFence || !line) continue;
      if (/^#{1,6}\s/.test(line) && sectionStart >= 0) break;
      const bullet = line.match(/^[-*+]\s+(.+)$/);
      if (bullet) {
        if (current) lines.push(current);
        current = bullet[1].trim()
          .replace(/^\[[0-9a-f]{7,10}\]\(https?:\/\/[^)]+\)\s*/i, '')
          .replace(/^[0-9a-f]{7,10}\s+/i, '');
      } else if (current && raw.match(/^\s{2,}\S/)) {
        current += ` ${line}`;
      } else if (sectionStart < 0 && !hasBullets && !/^#{1,6}\s/.test(line) && line.length >= 4) {
        if (current) lines.push(current);
        current = line;
      }
    }
    if (current) lines.push(current);

    if (!lines.length) {
      return [{ type: 'chg', html: escapeHtml(body.trim().slice(0, 360)) }];
    }
    return lines.map(line => ({
      type: classifyChangeType(line),
      html: renderInlineMarkdown(line)
    }));
  }

  function getMergedReleases() {
    const seen = new Set();
    const merged = [];
    for (const r of [...liveExtraReleases, ...(BASE_DATA.releases || [])]) {
      if (!seen.has(r.id)) {
        seen.add(r.id);
        merged.push(r);
      }
    }
    return merged;
  }

  function updateQuickDownloadBar(targetRelease, branchId = 'valinet') {
    if (!targetRelease) return;
    const barEl = document.getElementById('hero-quick-dl');
    const titleEl = document.getElementById('quick-dl-title');
    const subEl = document.getElementById('quick-dl-sub');
    const linksEl = document.getElementById('quick-dl-links');
    const isJayjay = branchId === 'jayjay';
    const branchLabel = isJayjay ? 'JayJay3071' : 'valinet';
    if (titleEl) {
      const suffix = targetRelease.isLiveDiscover
        ? '（实时发现）'
        : (isJayjay ? '（当前已选分支 · Pre-release）' : '（内置一键安装器）');
      titleEl.textContent = `推荐下载：${branchLabel} ${targetRelease.tag}${suffix}`;
    }
    if (subEl) {
      subEl.textContent = isJayjay
        ? '当前已选 JayJay3071 分支 · 含仪表盘环岛/车道引导与连续重启防砖保护'
        : '支持 A/B 双槽位回滚与 U 盘救砖';
    }
    if (linksEl && targetRelease.assets && targetRelease.assets.length) {
      const exeAsset = targetRelease.assets.find(a => /\.exe$/i.test(a.name));
      const pyAsset = targetRelease.assets.find(a => /\.zip$/i.test(a.name));
      const btns = [];
      const zapSvg = uiIcon('zap', 'ui-icon-xs');
      if (exeAsset) {
        const safeRaw = sanitizeHttpUrl(exeAsset.url);
        const relayed = getDownloadHref(safeRaw);
        const href = relayed ? sanitizeHttpUrl(relayed, true) : '';
        if (href && href !== '#') {
          btns.push(`<span class="quick-dl-choice"><a class="dl-btn" href="${escapeHtml(href)}">${zapSvg}<span>Windows 安装器 (.exe)</span></a></span>`);
        }
      }
      if (pyAsset) {
        const safeRaw = sanitizeHttpUrl(pyAsset.url);
        const relayed = getDownloadHref(safeRaw);
        const href = relayed ? sanitizeHttpUrl(relayed, true) : '';
        if (href && href !== '#') {
          btns.push(`<span class="quick-dl-choice"><a class="dl-btn secondary" href="${escapeHtml(href)}">${zapSvg}<span>Python 版</span></a></span>`);
        }
      }
      if (!btns.length) {
        targetRelease.assets.slice(0, 2).forEach((a, i) => {
          const safeRaw = sanitizeHttpUrl(a.url);
          const relayed = getDownloadHref(safeRaw);
          const href = relayed ? sanitizeHttpUrl(relayed, true) : '';
          if (href && href !== '#') {
            btns.push(`<span class="quick-dl-choice"><a class="dl-btn ${i ? 'secondary' : ''}" href="${escapeHtml(href)}">${zapSvg}<span>${escapeHtml(a.name)}</span></a></span>`);
          }
        });
      }
      btns.push('<a class="dl-btn secondary" href="#changelog">全部版本</a>');
      linksEl.innerHTML = btns.join('');
    }
    if (barEl && window.NBT_ZH && window.NBT_ZH.getLang() === 'zh-TW') {
      window.NBT_ZH.apply(barEl);
    }
  }

  function updateQuickDownloadForCurrentBranch() {
    const merged = getMergedReleases();
    const latestValinet = merged.find(r => r.repoId === 'valinet');
    const latestJayjay = merged.find(r => r.repoId === 'jayjay');
    if (userConfig.branch === 'jayjay' && latestJayjay) {
      updateQuickDownloadBar(latestJayjay, 'jayjay');
    } else if (latestValinet) {
      updateQuickDownloadBar(latestValinet, 'valinet');
    }
  }
  syncBranchQuickDownload = updateQuickDownloadForCurrentBranch;

  function updateHeaderBadges() {
    const merged = getMergedReleases();
    const latestValinet = merged.find(r => r.repoId === 'valinet');
    const latestJayjay = merged.find(r => r.repoId === 'jayjay');

    if (latestValinet) {
      const pill = document.getElementById('hero-latest-pill');
      if (pill) pill.textContent = `最新推荐：valinet ${latestValinet.tag}`;
      const tv = document.getElementById('table-valinet-ver');
      if (tv) tv.textContent = latestValinet.tag;
    }
    if (latestJayjay) {
      const tj = document.getElementById('table-jayjay-ver');
      if (tj) tj.textContent = latestJayjay.tag;
    }
    if (latestValinet && latestJayjay) {
      const badge = document.getElementById('hero-latest-badge');
      if (badge) badge.textContent = `同步 valinet ${latestValinet.tag} & JayJay3071 ${latestJayjay.tag}`;
    }
    updateQuickDownloadForCurrentBranch();

    const syncTextCompact = formatShortTime(BASE_DATA.lastSyncedAt, false);
    const syncTextWithTz = formatShortTime(BASE_DATA.lastSyncedAt, true);
    const sbTime = document.getElementById('sidebar-sync-time');
    if (sbTime) sbTime.textContent = syncTextWithTz;
    const tbTime = document.getElementById('topbar-sync-time');
    if (tbTime) tbTime.textContent = syncTextCompact;
    const clMeta = document.getElementById('changelog-sync-meta');
    if (clMeta) clMeta.textContent = `最近 Actions 归档：${syncTextWithTz}（共 ${new Intl.NumberFormat('zh-CN').format(merged.length)} 条记录）`;
  }

  let searchQuery = '';
  const htmlTextCache = new Map();
  const domParser = typeof DOMParser !== 'undefined' ? new DOMParser() : null;

  function htmlToPlainText(rawHtml) {
    const key = String(rawHtml || '');
    if (htmlTextCache.has(key)) return htmlTextCache.get(key);
    let text = '';
    if (domParser) {
      text = domParser.parseFromString(key, 'text/html').body.textContent || '';
    } else {
      text = key.replace(/<[^>]*>/g, ' ');
    }
    htmlTextCache.set(key, text);
    return text;
  }

  function parseSearchTerms(query) {
    return String(query || '').trim().toLowerCase().split(/\s+/).filter(Boolean);
  }

  function escapeRegExp(str) {
    return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  function evaluateReleaseMatch(rel, terms) {
    if (!terms.length) return { matched: true, matchedInChanges: false };
    const headerText = [
      rel.tag,
      rel.repoLabel,
      rel.repoId,
      rel.summary,
      ...(rel.extraTags || [])
    ].join(' ').toLowerCase();
    const changesText = (rel.changes || [])
      .map(c => htmlToPlainText(c.html))
      .join(' ')
      .toLowerCase();
    const fullText = `${headerText} ${changesText}`;
    const fullTextTrad = window.NBT_ZH ? window.NBT_ZH.toTraditional(fullText).toLowerCase() : fullText;
    const changesTextTrad = window.NBT_ZH ? window.NBT_ZH.toTraditional(changesText).toLowerCase() : changesText;
    const matched = terms.every(term => fullText.includes(term) || fullTextTrad.includes(term));
    if (!matched) return { matched: false, matchedInChanges: false };
    const matchedInChanges = terms.some(term => changesText.includes(term) || changesTextTrad.includes(term));
    return { matched: true, matchedInChanges };
  }

  function highlightTextNodes(rootEl, terms) {
    if (!rootEl || !terms.length) return;
    const sortedTerms = [...new Set(terms)].sort((a, b) => b.length - a.length);
    const regex = new RegExp(`(${sortedTerms.map(escapeRegExp).join('|')})`, 'gi');
    const walker = document.createTreeWalker(rootEl, NodeFilter.SHOW_TEXT);
    const textNodes = [];
    let node;
    while ((node = walker.nextNode())) {
      if (!node.nodeValue || !node.nodeValue.trim()) continue;
      const parentTag = node.parentElement ? node.parentElement.tagName : '';
      if (parentTag === 'MARK' || parentTag === 'SCRIPT' || parentTag === 'STYLE') continue;
      textNodes.push(node);
    }
    for (const textNode of textNodes) {
      const value = textNode.nodeValue;
      regex.lastIndex = 0;
      if (!regex.test(value)) continue;
      regex.lastIndex = 0;
      const frag = document.createDocumentFragment();
      let lastIndex = 0;
      let match;
      while ((match = regex.exec(value)) !== null) {
        if (match.index > lastIndex) {
          frag.appendChild(document.createTextNode(value.slice(lastIndex, match.index)));
        }
        const mark = document.createElement('mark');
        mark.className = 'search-hit';
        mark.textContent = match[0];
        frag.appendChild(mark);
        lastIndex = match.index + match[0].length;
      }
      if (lastIndex < value.length) {
        frag.appendChild(document.createTextNode(value.slice(lastIndex)));
      }
      textNode.parentNode.replaceChild(frag, textNode);
    }
  }

  function renderChangelog(options = {}) {
    const container = document.getElementById('changelog-timeline');
    if (!container) return;

    const animate = options.animate !== false;
    container.classList.toggle('no-stagger', !animate);

    const merged = getMergedReleases();
    const repoFiltered = activeFilter === 'all' ? merged : merged.filter(r => r.repoId === activeFilter);
    const terms = parseSearchTerms(searchQuery);
    const matchedEntries = [];

    for (const rel of repoFiltered) {
      const res = evaluateReleaseMatch(rel, terms);
      if (res.matched) {
        matchedEntries.push({ rel, matchedInChanges: res.matchedInChanges });
      }
    }

    const matchCountEl = document.getElementById('changelog-match-count');
    if (matchCountEl) {
      matchCountEl.textContent = (terms.length || activeFilter !== 'all')
        ? `显示 ${matchedEntries.length} / ${merged.length} 个版本`
        : `共 ${merged.length} 个版本`;
    }

    if (!matchedEntries.length) {
      const emptyText = terms.length
        ? `未找到包含“${escapeHtml(searchQuery.trim())}”的版本记录，可以尝试更换关键词或重置筛选条件。`
        : '该分支暂无已收录的版本记录。';
      const resetBtn = (terms.length || activeFilter !== 'all')
        ? '<button type="button" class="changelog-reset-btn" id="changelog-reset-btn">重置筛选条件</button>'
        : '';
      container.innerHTML = `<div class="changelog-empty"><p>${emptyText}</p>${resetBtn}</div>`;
      return;
    }

    const badgeMap = {
      new: { cls: 'chg-new', text: '新增' },
      fix: { cls: 'chg-fix', text: '修复' },
      chg: { cls: 'chg-chg', text: '变更' }
    };

    const itemsHtml = matchedEntries.map(({ rel, matchedInChanges }, idx) => {
      const isFirst = idx === 0 && activeFilter === 'all' && !terms.length;
      const defaultExpanded = terms.length ? matchedInChanges : idx === 0;
      const itemCls = rel.isLiveDiscover ? 'release-item live-fresh' : (isFirst ? 'release-item latest' : 'release-item');
      const staggerMs = Math.min(idx, 8) * 45;
      const repoCls = rel.repoId === 'valinet' ? 'repo-tag valinet' : 'repo-tag';
      const preTag = rel.prerelease ? '<span class="repo-tag prerelease">Pre-release</span>' : '';
      const liveTag = rel.isLiveDiscover ? `<span class="repo-tag live-tag">${uiIcon('zap', 'ui-icon-xs')} 刚刚实时发现</span>` : '';
      const extras = (rel.extraTags || []).map(t => `<span class="repo-tag meta-subtle">${escapeHtml(t)}</span>`).join('');
      const dateStr = rel.publishedAt ? `<span class="release-date">${escapeHtml(rel.publishedAt.slice(0, 10))}</span>` : '';
      const normalizeVer = s => String(s || '').trim().replace(/^v/i, '').toLowerCase();
      const rawSummary = String(rel.summary || '').trim();
      const summaryHtml = (rawSummary && normalizeVer(rawSummary) !== normalizeVer(rel.tag))
        ? `<span class="release-summary">${escapeHtml(rawSummary)}</span>`
        : '';

      const relayedAssets = (rel.assets || [])
        .map(a => {
          const safeRaw = sanitizeHttpUrl(a.url);
          const relayed = getDownloadHref(safeRaw);
          const downloadHref = relayed ? sanitizeHttpUrl(relayed, true) : '';
          if (!downloadHref || downloadHref === '#') return '';
          const sz = a.sizeMB ? ` (${a.sizeMB} MB)` : '';
          return `<span class="asset-choice"><a class="asset-link" href="${escapeHtml(downloadHref)}">${uiIcon('download', 'ui-icon-xs')}<span>${escapeHtml(a.name)}${sz}</span></a></span>`;
        })
        .filter(Boolean);
      const assetsHtml = relayedAssets.length
        ? `<div class="asset-bar">${relayedAssets.join('')}</div>`
        : '';

      const changeItems = rel.changes || [];
      const changesHtml = changeItems.map(c => {
        const b = badgeMap[c.type] || badgeMap.chg;
        return `<li><span class="chg-badge ${b.cls}">${b.text}</span><span>${c.html}</span></li>`;
      }).join('');
      const changesBody = changeItems.length
        ? `<div class="change-accordion${defaultExpanded ? ' is-open' : ''}" id="release-accordion-${idx}"${defaultExpanded ? '' : ' inert'}><div class="change-accordion-inner"><ul class="change-list" id="release-changes-${idx}">${changesHtml}</ul></div></div>`
        : '';
      const changesToggle = changeItems.length
        ? `<button class="changes-toggle" type="button" aria-expanded="${defaultExpanded}" aria-controls="release-accordion-${idx}" data-count="${changeItems.length}">${defaultExpanded ? '收起变更日志' : `查看全部 ${new Intl.NumberFormat('zh-CN').format(changeItems.length)} 条变更`}</button>`
        : '';

      return `
        <div class="${itemCls}" style="--stagger-delay: ${staggerMs}ms">
          <div class="release-head">
            <a class="ver-tag" href="${escapeHtml(sanitizeHttpUrl(rel.url))}" target="_blank" rel="noopener noreferrer">${escapeHtml(rel.tag)}</a>
            ${liveTag}
            ${preTag}
            <span class="${repoCls}">${escapeHtml(rel.repoLabel || rel.repoId)}</span>
            ${extras}
            ${dateStr}
            ${summaryHtml}
          </div>
          ${assetsHtml}
          ${changesBody}
          ${changesToggle}
        </div>
      `;
    });

    // Default view: show the newest 5 releases and fold the rest, so a
    // first-time visitor is not buried in history. Search/filter always
    // shows every match unfolded.
    const foldOlder = !terms.length && activeFilter === 'all' && itemsHtml.length > 5;
    container.innerHTML = foldOlder
      ? itemsHtml.slice(0, 5).join('') + `<details class="disclosure changelog-older"><summary>查看更早的 ${itemsHtml.length - 5} 个版本</summary><div class="disclosure-body">${itemsHtml.slice(5).join('')}</div></details>`
      : itemsHtml.join('');

    if (window.NBT_ZH && window.NBT_ZH.getLang() === 'zh-TW') {
      window.NBT_ZH.apply(container);
    }

    if (terms.length) {
      const displayTerms = window.NBT_ZH
        ? [...new Set(terms.flatMap(t => [t, window.NBT_ZH.toCurrent(t)]))]
        : terms;
      container.querySelectorAll('.ver-tag, .repo-tag, .release-summary, .change-list').forEach(el => {
        highlightTextNodes(el, displayTerms);
      });
    }
  }

  function showLiveBanner(type, htmlContent, iconName = '') {
    const el = document.getElementById('live-banner');
    if (!el) return;
    el.className = `live-banner show ${type}`;
    const iconHtml = iconName ? uiIcon(iconName, 'ui-icon-sm') : '';
    el.innerHTML = `<div class="live-banner-body">${iconHtml}<div>${htmlContent}</div></div><button class="live-banner-close" type="button" aria-label="关闭通知">${uiIcon('close', 'ui-icon-sm')}</button>`;
    const closeBtn = el.querySelector('.live-banner-close');
    if (closeBtn) closeBtn.addEventListener('click', () => { el.className = 'live-banner'; });
  }

  function setLiveStatusPill(cls, text, iconName = '') {
    const pill = document.getElementById('live-status-pill');
    if (!pill) return;
    pill.className = `live-pill${cls ? ' ' + cls : ''}`;
    pill.innerHTML = iconName ? `${uiIcon(iconName, 'ui-icon-xs')}<span>${escapeHtml(text)}</span>` : escapeHtml(text);
  }

  function readCachedLive() {
    try {
      const raw = localStorage.getItem(CACHE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!Number.isFinite(parsed.checkedAt) || !Array.isArray(parsed.newReleases)) return null;
      return parsed;
    } catch (_) {}
    return null;
  }

  async function checkLiveUpdates(force = false, manual = false) {
    const btnHero = document.getElementById('btn-live-hero');
    const btnSide = document.getElementById('btn-live-sidebar');
    const btnTop = document.getElementById('btn-live-topbar');
    const setLoading = (loading) => {
      const iconHtml = loading ? uiIcon('spinner', 'ui-icon-xs ui-icon-spin') : uiIcon('refresh', 'ui-icon-xs');
      if (btnHero) {
        btnHero.disabled = loading;
        btnHero.innerHTML = loading ? uiIcon('spinner', 'ui-icon-lg ui-icon-spin') : uiIcon('refresh', 'ui-icon-lg');
      }
      if (btnSide) {
        btnSide.disabled = loading;
        btnSide.innerHTML = `${iconHtml}<span>${loading ? '正在查询 GitHub…' : '检查 GitHub 实时更新'}</span>`;
      }
      if (btnTop) {
        btnTop.disabled = loading;
        btnTop.innerHTML = loading ? uiIcon('spinner', 'ui-icon-lg ui-icon-spin') : uiIcon('refresh', 'ui-icon-lg');
      }
    };

    if (!force) {
      const cached = readCachedLive();
      if (cached && Date.now() - cached.checkedAt < CACHE_TTL_MS) {
        liveExtraReleases = cached.newReleases;
        updateHeaderBadges();
        renderChangelog();
        if (liveExtraReleases.length) {
          setLiveStatusPill('ok', `发现 ${liveExtraReleases.length} 个新版本`, 'zap');
          const links = liveExtraReleases.map(r =>
            `<a href="${escapeHtml(sanitizeHttpUrl(r.url))}" target="_blank" rel="noopener noreferrer">${escapeHtml(r.repoLabel)} ${escapeHtml(r.tag)}</a>`
          ).join('、');
          showLiveBanner('success', `<strong>检测到 ${liveExtraReleases.length} 个尚未归档的实时新版本：</strong>${links}（已自动置顶显示在第 10 节及页顶下载栏）。`, 'zap');
        } else {
          setLiveStatusPill('ok', '已是最新', 'check');
          if (manual) {
            showLiveBanner('info', `<strong>已是最新版本</strong>（15 分钟缓存内已核对；如需跳过缓存请再次点击按钮）。`, 'checkCircle');
          }
        }
        return;
      }
    }

    setLoading(true);
    setLiveStatusPill('', '正在核对上游…');
    try {
      const cutoffMs = Date.parse(BASE_DATA.baselineCutoffDate || '2026-12-08T00:00:00Z');
      const existingIds = new Set((BASE_DATA.releases || []).map(r => r.id));
      const existingTagsByRepo = {};
      (BASE_DATA.releases || []).forEach(r => {
        existingTagsByRepo[r.repoId] = existingTagsByRepo[r.repoId] || new Set();
        existingTagsByRepo[r.repoId].add(r.tag);
      });

      const repos = BASE_DATA.trackedRepos || [];
      const found = [];
      let rateLimited = false;
      let succeededCount = 0;

      await Promise.allSettled(repos.map(async (repo) => {
        const url = `https://api.github.com/repos/${repo.owner}/${repo.repo}/releases?per_page=5`;
        const fetchOpts = { headers: { Accept: 'application/vnd.github+json' } };
        if (typeof AbortSignal !== 'undefined' && typeof AbortSignal.timeout === 'function') {
          fetchOpts.signal = AbortSignal.timeout(12000);
        }
        const resp = await fetch(url, fetchOpts);
        if (resp.status === 403 || resp.status === 429) {
          rateLimited = true;
          return;
        }
        if (!resp.ok) return;
        succeededCount += 1;
        const rels = await resp.json();
        for (const rel of rels) {
          if (rel.draft) continue;
          const tag = (rel.tag_name || '').trim();
          if (!tag) continue;
          const id = `${repo.id}:${tag}`;
          const pubAt = rel.published_at || rel.created_at || '';
          if (existingIds.has(id) || (existingTagsByRepo[repo.id] && existingTagsByRepo[repo.id].has(tag))) {
            continue;
          }
          if (Date.parse(pubAt) < cutoffMs) continue;

          const assets = (rel.assets || []).map(a => ({
            name: a.name,
            url: sanitizeHttpUrl(a.browser_download_url),
            sizeMB: a.size ? Math.round((a.size / (1024 * 1024)) * 100) / 100 : null
          }));

          found.push({
            id,
            repoId: repo.id,
            repoLabel: repo.label,
            tag,
            publishedAt: pubAt,
            prerelease: Boolean(rel.prerelease),
            curated: false,
            autoAdded: true,
            isLiveDiscover: true,
            extraTags: ['实时 API 拉取'],
            summary: (rel.name && rel.name !== tag) ? rel.name : `上游最新实时版本（${pubAt.slice(0, 10)}）`,
            url: sanitizeHttpUrl(rel.html_url || `${repo.url}/releases/tag/${tag}`),
            assets,
            changes: parseRawBodyToChanges(rel.body || '')
          });
        }
      }));

      if (rateLimited && !found.length) {
        setLiveStatusPill('warn', 'GitHub 限流 · 用本地归档');
        if (manual) {
          showLiveBanner('warn', '<strong>GitHub 匿名 API 已达当前 IP 每小时 60 次限额</strong>，已自动展示稳定的本地归档版本（GitHub Actions 仍会每 2 小时在后台自动增量同步，不受影响）。', 'alertTriangle');
        }
        return;
      }

      if (repos.length > 0 && succeededCount === 0 && !found.length) {
        throw new Error('All upstream GitHub checks failed');
      }

      found.sort((a, b) => Date.parse(b.publishedAt || 0) - Date.parse(a.publishedAt || 0));
      liveExtraReleases = found;
      try {
        localStorage.setItem(CACHE_KEY, JSON.stringify({ checkedAt: Date.now(), newReleases: found }));
      } catch (_) {}

      updateHeaderBadges();
      renderChangelog();

      if (found.length) {
        setLiveStatusPill('ok', `发现 ${found.length} 个新版本`, 'zap');
        const links = found.map(r =>
          `<a href="${escapeHtml(sanitizeHttpUrl(r.url))}" target="_blank" rel="noopener noreferrer">${escapeHtml(r.repoLabel)} ${escapeHtml(r.tag)}</a>`
        ).join('、');
        showLiveBanner('success', `<strong>发现 ${found.length} 个上游实时新版本：</strong>${links}！已增量置顶至页顶下载栏与 <a href="#changelog">第 10 节版本日志</a>。`, 'zap');
      } else {
        setLiveStatusPill('ok', '已是最新', 'check');
        if (manual) {
          showLiveBanner('info', `<strong>核对完成：当前页面已是上游最新版本</strong>（检查时间：${formatShortTime(new Date().toISOString(), true)}）。`, 'checkCircle');
        }
      }
    } catch (_) {
      setLiveStatusPill('warn', '离线 / 使用本地归档');
      if (manual) {
        showLiveBanner('warn', '<strong>当前网络无法连接 GitHub API（或处于离线状态）</strong>，正在展示完整离线归档内容。', 'alertTriangle');
      }
    } finally {
      setLoading(false);
    }
  }

  // Expand/collapse the full change list per release with smooth accordion transition.
  document.addEventListener('click', event => {
    const resetBtn = event.target.closest('#changelog-reset-btn');
    if (resetBtn) {
      activeFilter = 'all';
      searchQuery = '';
      document.querySelectorAll('#repo-filters .filter-btn').forEach(b => {
        const isAll = b.dataset.filter === 'all';
        b.classList.toggle('active', isAll);
        b.setAttribute('aria-pressed', String(isAll));
      });
      const input = document.getElementById('changelog-search');
      const clearBtn = document.getElementById('changelog-search-clear');
      const kbdHint = document.getElementById('changelog-search-kbd');
      if (input) input.value = '';
      if (clearBtn) clearBtn.hidden = true;
      if (kbdHint) kbdHint.hidden = false;
      renderChangelog({ animate: true });
      showToast('已重置版本筛选条件');
      if (input) input.focus();
      return;
    }

    const button = event.target.closest('.changes-toggle');
    if (!button) return;
    const open = button.getAttribute('aria-expanded') !== 'true';
    button.setAttribute('aria-expanded', String(open));
    const accordion = document.getElementById(button.getAttribute('aria-controls'));
    if (accordion) {
      accordion.classList.toggle('is-open', open);
      accordion.inert = !open;
    }
    const count = Number(button.dataset.count) || (accordion ? accordion.querySelectorAll('.change-list > li').length : 0);
    button.textContent = open ? '收起变更日志' : `查看全部 ${new Intl.NumberFormat('zh-CN').format(count)} 条变更`;
  });

  // Search filter controls
  const changelogSearchInput = document.getElementById('changelog-search');
  const changelogSearchClear = document.getElementById('changelog-search-clear');
  const changelogSearchKbd = document.getElementById('changelog-search-kbd');
  if (changelogSearchInput) {
    const syncSearch = (val) => {
      searchQuery = val;
      const hasValue = Boolean(String(val || '').trim());
      if (changelogSearchClear) changelogSearchClear.hidden = !hasValue;
      if (changelogSearchKbd) changelogSearchKbd.hidden = hasValue;
      renderChangelog({ animate: false });
    };
    changelogSearchInput.addEventListener('input', e => syncSearch(e.target.value));
    changelogSearchInput.addEventListener('keydown', e => {
      if (e.key === 'Escape' && changelogSearchInput.value) {
        e.preventDefault();
        changelogSearchInput.value = '';
        syncSearch('');
      }
    });
    if (changelogSearchClear) {
      changelogSearchClear.addEventListener('click', () => {
        changelogSearchInput.value = '';
        syncSearch('');
        changelogSearchInput.focus();
      });
    }
  }

  // Filter pills
  document.querySelectorAll('#repo-filters .filter-btn').forEach(btn => {
    btn.setAttribute('aria-pressed', String(btn.classList.contains('active')));
    btn.addEventListener('click', () => {
      document.querySelectorAll('#repo-filters .filter-btn').forEach(b => {
        b.classList.remove('active');
        b.setAttribute('aria-pressed', 'false');
      });
      btn.classList.add('active');
      btn.setAttribute('aria-pressed', 'true');
      activeFilter = btn.dataset.filter;
      renderChangelog({ animate: true });
    });
  });

  // Live check buttons (manual = true so user always gets explicit feedback banner)
  ['btn-live-hero', 'btn-live-sidebar', 'btn-live-topbar'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.addEventListener('click', () => checkLiveUpdates(true, true));
  });

  // Restore cached result immediately; quietly refresh in background when stale (no layout jump if already up-to-date)
  const cachedInit = readCachedLive();
  if (cachedInit) {
    liveExtraReleases = cachedInit.newReleases;
    if (liveExtraReleases.length) {
      setLiveStatusPill('ok', `发现 ${liveExtraReleases.length} 个新版本`, 'zap');
    } else {
      setLiveStatusPill('ok', '已是最新', 'check');
    }
  }
  updateHeaderBadges();
  renderChangelog();
  if (window.location.protocol !== 'file:' && (!cachedInit || Date.now() - cachedInit.checkedAt >= CACHE_TTL_MS)) {
    window.setTimeout(() => checkLiveUpdates(true, false), 250);
  }

  document.addEventListener('nbt-lang-change', (e) => {
    renderChangelog({ animate: false });
    if (e.detail && e.detail.persist) {
      if (typeof setTocOpen === 'function' && tocSidebar && tocSidebar.classList.contains('open')) {
        setTocOpen(false);
      }
      showToast(e.detail.lang === 'zh-TW' ? '已切換為繁體中文' : '已切换为简体中文');
    }
  });

  // Keyboard shortcut: press / to focus release changelog search
  document.addEventListener('keydown', function (e) {
    if (e.key !== '/' || e.metaKey || e.ctrlKey || e.altKey) return;
    const tag = (e.target && e.target.tagName) || '';
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (e.target && e.target.isContentEditable)) return;
    const input = document.getElementById('changelog-search');
    if (!input) return;
    e.preventDefault();
    input.focus({ preventScroll: false });
    input.scrollIntoView({ behavior: 'smooth', block: 'center' });
  });

  // =====================================================
  // 9. Responsive Table Horizontal Scroll Affordance
  // =====================================================
  function initTableScrollHints() {
    const wraps = [...document.querySelectorAll('.table-wrap')];
    if (!wraps.length || typeof document.createElement !== 'function') return;
    const updaters = [];

    wraps.forEach(wrap => {
      if (!wrap.parentNode || wrap.parentNode.classList.contains('table-scroll-shell')) return;
      const shell = document.createElement('div');
      shell.className = 'table-scroll-shell';
      if (wrap.style && wrap.style.marginBottom === '0px') {
        shell.classList.add('no-bottom-margin');
      }
      wrap.parentNode.insertBefore(shell, wrap);
      shell.appendChild(wrap);

      const hint = document.createElement('div');
      hint.className = 'table-scroll-hint';
      hint.setAttribute('aria-hidden', 'true');
      hint.textContent = '左右滑动查看完整表格 →';
      shell.appendChild(hint);

      const update = () => {
        const isScrollable = wrap.scrollWidth > wrap.clientWidth + 2;
        const canLeft = isScrollable && wrap.scrollLeft > 2;
        const canRight = isScrollable && wrap.scrollLeft + wrap.clientWidth < wrap.scrollWidth - 2;
        shell.classList.toggle('is-scrollable', isScrollable);
        shell.classList.toggle('can-scroll-left', canLeft);
        shell.classList.toggle('can-scroll-right', canRight);
      };

      wrap.addEventListener('scroll', update, { passive: true });
      const disclosure = wrap.closest('details');
      if (disclosure) {
        disclosure.addEventListener('toggle', () => window.setTimeout(update, 20));
      }
      updaters.push(update);
    });

    const updateAll = () => updaters.forEach(fn => fn());
    window.addEventListener('resize', updateAll, { passive: true });
    updateAll();
  }
  initTableScrollHints();

  // =====================================================
  // 10. Share Workbench Modal (Poster Card + QR + Copy)
  // =====================================================
  const SHARE_HOST = 'nbtcarplay.208188.xyz';
  const SHARE_BASE_URL = `https://${SHARE_HOST}/`;
  const shareCloseBtn = document.getElementById('share-modal-close');
  const shareScopeBtns = [...document.querySelectorAll('[data-share-scope]')];
  const shareRouteDesc = document.getElementById('share-scope-route-desc');
  const shareCanvas = document.getElementById('share-poster-canvas');
  const sharePreview = document.getElementById('share-poster-preview');
  const shareSaveBtn = document.getElementById('share-save-poster');
  const shareCopyPosterBtn = document.getElementById('share-copy-poster');
  const shareCardTextEl = document.getElementById('share-card-text');
  const shareCopyCardBtn = document.getElementById('share-copy-card');
  const shareUrlInput = document.getElementById('share-url-input');
  const shareUrlTag = document.getElementById('share-url-tag');
  const shareCopyUrlBtn = document.getElementById('share-copy-url');
  const shareNativeBtn = document.getElementById('share-native-btn');
  let activeShareScope = 'page';
  let lastShareFocus = null;

  async function copyPlainText(text) {
    try {
      await navigator.clipboard.writeText(text);
    } catch (_) {
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
  }

  function getRouteMetaLabels() {
    const modeNames = { fresh: '首次全新安装', minor: '同架构常规更新', major: '跨代 / 跨分支升级' };
    const branchNames = { valinet: 'valinet 主线', jayjay: 'JayJay3071' };
    const osNames = { win: 'Windows', unix: 'macOS / Linux' };
    return {
      mode: modeNames[userConfig.mode] || '首次全新安装',
      branch: branchNames[userConfig.branch] || 'valinet 主线',
      os: osNames[userConfig.os] || 'Windows',
      port: `${userConfig.port} 端口`,
    };
  }

  function buildShareUrl(scope) {
    if (scope !== 'route') return SHARE_BASE_URL;
    const params = new URLSearchParams({
      mode: userConfig.mode,
      branch: userConfig.branch,
      os: userConfig.os,
      port: userConfig.port,
      full: userConfig.fullView ? '1' : '0',
    });
    return `${SHARE_BASE_URL}#cfg=${params.toString()}`;
  }

  function buildShareCopyText(scope) {
    const merged = getMergedReleases();
    const latestValinet = merged.find(r => r.repoId === 'valinet');
    const latestTag = latestValinet ? latestValinet.tag : 'v2026.12.09.17-4355f6bc';
    const url = buildShareUrl(scope);
    const meta = getRouteMetaLabels();
    const raw = scope === 'route'
      ? [
          `【宝马原厂 NBT 主机直刷 CarPlay / Android Auto 定制路线】`,
          `当前方案：${meta.mode} · ${meta.branch} · ${meta.os} + ${meta.port}`,
          `核心亮点：零拆车零破线、保留原车音质、1280×480 点对点 60fps 硬解、免蓝牙 USB 独立音频、A/B 双槽位回滚与 U 盘救砖`,
          `最新主线：valinet ${latestTag}（支持一键中转下载）`,
          `直达链接：${url}`,
        ].join('\n')
      : [
          `【宝马原厂 NBT 主机直刷有线 CarPlay / Android Auto 完整中文实操教程】`,
          `适用车型：2013–2016 款宝马 F 系原厂 NBT（NEXT 地图）`,
          `核心亮点：无需加装解码盒、零拆车零破线、保留原车音质、1280×480 点对点 60fps 硬解、A/B 双槽位回滚与 U 盘免电脑救砖`,
          `最新主线：valinet ${latestTag}（支持国内加速中转下载与简繁切换）`,
          `教程地址：${url}`,
        ].join('\n');
    return window.NBT_ZH ? window.NBT_ZH.toCurrent(raw) : raw;
  }

  function drawWrappedLines(ctx, text, x, y, maxWidth, lineHeight, maxLines = 4) {
    const chars = [...String(text || '')];
    let line = '';
    let lineCount = 0;
    for (let i = 0; i < chars.length; i++) {
      const test = line + chars[i];
      if (ctx.measureText(test).width > maxWidth && line) {
        ctx.fillText(line, x, y + lineCount * lineHeight);
        lineCount += 1;
        if (lineCount >= maxLines) return lineCount;
        line = chars[i];
      } else {
        line = test;
      }
    }
    if (line && lineCount < maxLines) {
      ctx.fillText(line, x, y + lineCount * lineHeight);
      lineCount += 1;
    }
    return lineCount;
  }

  function renderSharePoster(scope) {
    if (!shareCanvas || typeof shareCanvas.getContext !== 'function') return;
    const ctx = shareCanvas.getContext('2d');
    if (!ctx) return;

    const W = shareCanvas.width || 840;
    const H = shareCanvas.height || 1120;
    const url = buildShareUrl(scope);
    const meta = getRouteMetaLabels();
    const merged = getMergedReleases();
    const latestValinet = merged.find(r => r.repoId === 'valinet');
    const latestTag = latestValinet ? latestValinet.tag : 'v2026.12.09.17-4355f6bc';
    const zh = (s) => (window.NBT_ZH ? window.NBT_ZH.toCurrent(s) : s);

    // Canvas backdrop
    ctx.fillStyle = '#0F172A';
    ctx.fillRect(0, 0, W, H);

    // Top BMW M-inspired 3-stripe engineering bar
    ctx.fillStyle = '#2563EB';
    ctx.fillRect(0, 0, W * 0.45, 10);
    ctx.fillStyle = '#EA580C';
    ctx.fillRect(W * 0.45, 0, W * 0.35, 10);
    ctx.fillStyle = '#DC2626';
    ctx.fillRect(W * 0.8, 0, W * 0.2, 10);

    // Outer technical frame
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 2;
    ctx.strokeRect(36, 40, W - 72, H - 80);

    // Header badge
    ctx.fillStyle = '#EA580C';
    ctx.fillRect(68, 76, 176, 36);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 18px "Noto Sans SC", "PingFang SC", sans-serif';
    ctx.fillText(zh(scope === 'route' ? '定制实操路线' : '原厂直刷手册'), 90, 101);

    ctx.fillStyle = '#94A3B8';
    ctx.font = '600 18px "JetBrains Mono", monospace';
    ctx.fillText(SHARE_HOST, 266, 101);

    // Main title
    ctx.fillStyle = '#F8FAFC';
    ctx.font = '800 40px "Noto Sans SC", "PingFang SC", sans-serif';
    drawWrappedLines(ctx, zh('宝马原厂 NBT 主机'), 68, 176, W - 136, 52, 2);
    ctx.fillStyle = '#F97316';
    drawWrappedLines(ctx, zh('直刷 CarPlay / Android Auto'), 68, 232, W - 136, 52, 2);

    // Subtitle
    ctx.fillStyle = '#CBD5E1';
    ctx.font = '400 22px "Noto Sans SC", "PingFang SC", sans-serif';
    const subText = scope === 'route'
      ? zh(`已定制：${meta.mode} · ${meta.branch} · ${meta.os} + ${meta.port}`)
      : zh('2013–2016 F 系原厂 NBT（NEXT 地图）· 零拆车零破线完整中文教程');
    drawWrappedLines(ctx, subText, 68, 286, W - 136, 34, 2);

    // Spec box
    ctx.fillStyle = '#162030';
    ctx.fillRect(68, 360, W - 136, 268);
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 2;
    ctx.strokeRect(68, 360, W - 136, 268);

    const specs = [
      ['原厂硬解', '1280×480 点对点 60fps 全屏画质'],
      ['无损音质', '扶手箱原车 USB 纯数字音频，告别模拟底噪'],
      ['安全兜底', 'A/B 双槽位一键回滚 + U 盘免电脑救砖'],
      ['最新主线', `valinet ${latestTag}（国内加速中转下载）`],
    ];
    specs.forEach(([label, val], idx) => {
      const rowY = 414 + idx * 58;
      ctx.fillStyle = '#F97316';
      ctx.font = '700 20px "Noto Sans SC", "PingFang SC", sans-serif';
      ctx.fillText(zh(label), 96, rowY);
      ctx.fillStyle = '#E2E8F0';
      ctx.font = '500 20px "Noto Sans SC", "PingFang SC", sans-serif';
      ctx.fillText(zh(val), 212, rowY);
    });

    // Bottom QR dock
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(68, 676, W - 136, 348);

    if (window.NBT_QR && typeof window.NBT_QR.drawToCanvas === 'function') {
      const qrCanvas = document.createElement('canvas');
      qrCanvas.width = 276;
      qrCanvas.height = 276;
      window.NBT_QR.drawToCanvas(qrCanvas, url, {
        size: 276,
        margin: 12,
        darkColor: '#0F172A',
        lightColor: '#FFFFFF',
      });
      ctx.drawImage(qrCanvas, 98, 712, 276, 276);
    }

    ctx.fillStyle = '#0F172A';
    ctx.font = '800 28px "Noto Sans SC", "PingFang SC", sans-serif';
    ctx.fillText(zh('微信扫一扫直达教程'), 406, 774);

    ctx.fillStyle = '#475569';
    ctx.font = '500 20px "Noto Sans SC", "PingFang SC", sans-serif';
    drawWrappedLines(
      ctx,
      zh(scope === 'route'
        ? '扫码自动加载本套定制参数，无需重复筛选分支与端口。'
        : '包含 ENET 线准备、开 SSH、一键安装、救砖与高频 Q&A。'),
      406,
      824,
      336,
      32,
      3
    );

    ctx.fillStyle = '#EA580C';
    ctx.font = '700 18px "JetBrains Mono", monospace';
    ctx.fillText(`https://${SHARE_HOST}/`, 406, 956);

    if (sharePreview) {
      try {
        sharePreview.src = shareCanvas.toDataURL('image/png');
      } catch (_) {}
    }
  }

  function syncShareWorkbench(scope = activeShareScope) {
    activeShareScope = scope === 'route' ? 'route' : 'page';
    const meta = getRouteMetaLabels();
    const url = buildShareUrl(activeShareScope);
    const copyText = buildShareCopyText(activeShareScope);

    shareScopeBtns.forEach(btn => {
      const active = btn.dataset.shareScope === activeShareScope;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-pressed', String(active));
    });
    if (shareRouteDesc) {
      shareRouteDesc.textContent = `${meta.mode} · ${meta.branch} · ${meta.os} + ${meta.port}`;
    }
    if (shareCardTextEl) shareCardTextEl.value = copyText;
    if (shareUrlInput) shareUrlInput.value = url;
    if (shareUrlTag) shareUrlTag.textContent = activeShareScope === 'route' ? '含当前定制参数' : '全站主页';
    if (shareNativeBtn) shareNativeBtn.hidden = typeof navigator.share !== 'function';
    renderSharePoster(activeShareScope);
  }

  function openShareModal(scope = 'page', trigger = null) {
    if (!shareModal) return;
    lastShareFocus = trigger || document.activeElement;
    syncShareWorkbench(scope);
    shareModal.hidden = false;
    shareModal.classList.add('open');
    syncOverlayLock();
    if (shareCloseBtn) shareCloseBtn.focus();
  }

  function closeShareModal() {
    if (!shareModal) return;
    shareModal.classList.remove('open');
    shareModal.hidden = true;
    syncOverlayLock();
    if (lastShareFocus && typeof lastShareFocus.focus === 'function' && !lastShareFocus.closest('[inert]')) {
      lastShareFocus.focus();
    }
  }

  document.querySelectorAll('[data-share-guide]').forEach(btn => {
    btn.addEventListener('click', () => {
      openShareModal(btn.dataset.shareGuide || 'page', btn);
    });
  });
  if (shareCloseBtn) shareCloseBtn.addEventListener('click', closeShareModal);
  if (shareModal) {
    shareModal.addEventListener('click', e => {
      if (e.target === shareModal) closeShareModal();
    });
  }
  shareScopeBtns.forEach(btn => {
    btn.addEventListener('click', () => syncShareWorkbench(btn.dataset.shareScope));
  });
  if (shareCopyCardBtn) {
    shareCopyCardBtn.addEventListener('click', async () => {
      await copyPlainText(shareCardTextEl ? shareCardTextEl.value : buildShareCopyText(activeShareScope));
      showToast('已复制推荐文案与直达链接');
    });
  }
  if (shareCopyUrlBtn) {
    shareCopyUrlBtn.addEventListener('click', async () => {
      await copyPlainText(shareUrlInput ? shareUrlInput.value : buildShareUrl(activeShareScope));
      showToast('已复制直达链接');
    });
  }
  if (shareSaveBtn) {
    shareSaveBtn.addEventListener('click', () => {
      if (!shareCanvas || typeof shareCanvas.toDataURL !== 'function') return;
      const a = document.createElement('a');
      a.href = shareCanvas.toDataURL('image/png');
      a.download = activeShareScope === 'route' ? 'nbt-carplay-route-poster.png' : 'nbt-carplay-guide-poster.png';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      showToast('分享海报已开始下载');
    });
  }
  if (shareCopyPosterBtn) {
    shareCopyPosterBtn.addEventListener('click', async () => {
      if (!shareCanvas || typeof shareCanvas.toBlob !== 'function' || typeof ClipboardItem === 'undefined') {
        showToast('当前浏览器不支持直接复制图片，请点击「保存海报 PNG」');
        return;
      }
      shareCanvas.toBlob(async (blob) => {
        if (!blob) return;
        try {
          await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
          showToast('已复制高清海报图，可直接粘贴发送');
        } catch (_) {
          showToast('复制图片被浏览器拦截，请点击「保存海报 PNG」');
        }
      }, 'image/png');
    });
  }
  if (shareNativeBtn) {
    shareNativeBtn.addEventListener('click', async () => {
      if (typeof navigator.share !== 'function') return;
      try {
        await navigator.share({
          title: '宝马原厂 NBT 主机直刷 CarPlay / Android Auto 教程',
          text: buildShareCopyText(activeShareScope),
          url: buildShareUrl(activeShareScope),
        });
      } catch (_) {}
    });
  }

  // =====================================================
  // 11. Section 08 High-Frequency Q&A Accordion & Search
  // =====================================================
  const qaList = document.getElementById('qa-list');
  const qaSearchInput = document.getElementById('qa-search');
  const qaSearchClear = document.getElementById('qa-search-clear');
  const qaFilterBtns = [...document.querySelectorAll('#qa-filters [data-qa-filter]')];
  const qaMatchCount = document.getElementById('qa-match-count');
  const qaToggleAllBtn = document.getElementById('qa-toggle-all');
  const qaEmptyEl = document.getElementById('qa-empty');
  const qaResetBtn = document.getElementById('qa-reset-btn');
  const qaItems = qaList ? [...qaList.querySelectorAll('.qa-item')] : [];
  let activeQaCat = 'all';
  let activeQaQuery = '';

  function setQaItemOpen(item, open) {
    if (!item) return;
    item.classList.toggle('is-open', open);
    const trigger = item.querySelector('.qa-trigger');
    const panel = item.querySelector('.qa-panel');
    if (trigger) trigger.setAttribute('aria-expanded', String(open));
    if (panel) panel.inert = !open;
  }

  function syncQaToggleAllButton() {
    if (!qaToggleAllBtn) return;
    const visible = qaItems.filter(item => !item.hidden);
    const allOpen = visible.length > 0 && visible.every(item => item.classList.contains('is-open'));
    qaToggleAllBtn.setAttribute('aria-expanded', String(allOpen));
    qaToggleAllBtn.textContent = allOpen ? '全部折叠' : '全部展开';
    qaToggleAllBtn.disabled = visible.length === 0;
  }

  function applyQaFilters() {
    if (!qaItems.length) return;
    const terms = parseSearchTerms(activeQaQuery);
    let shown = 0;

    qaItems.forEach(item => {
      const cat = item.dataset.qaCat || '';
      const catOk = activeQaCat === 'all' || cat === activeQaCat;
      const haystack = `${item.dataset.qaKeywords || ''} ${item.textContent || ''}`.toLowerCase();
      const haystackTrad = window.NBT_ZH ? window.NBT_ZH.toTraditional(haystack).toLowerCase() : haystack;
      const queryOk = !terms.length || terms.every(t => haystack.includes(t) || haystackTrad.includes(t));
      const visible = catOk && queryOk;
      item.hidden = !visible;
      if (visible) {
        shown += 1;
        if (terms.length) setQaItemOpen(item, true);
      }
    });

    if (qaMatchCount) {
      qaMatchCount.textContent = (activeQaCat !== 'all' || terms.length)
        ? `显示 ${shown} / ${qaItems.length} 条问答`
        : `共 ${qaItems.length} 条问答`;
    }
    if (qaEmptyEl) qaEmptyEl.hidden = shown > 0;
    syncQaToggleAllButton();
  }

  qaItems.forEach(item => {
    const trigger = item.querySelector('.qa-trigger');
    if (!trigger) return;
    trigger.addEventListener('click', () => {
      const next = !item.classList.contains('is-open');
      setQaItemOpen(item, next);
      syncQaToggleAllButton();
    });
  });

  qaFilterBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      activeQaCat = btn.dataset.qaFilter || 'all';
      qaFilterBtns.forEach(b => {
        const active = b === btn;
        b.classList.toggle('active', active);
        b.setAttribute('aria-pressed', String(active));
      });
      applyQaFilters();
    });
  });

  if (qaSearchInput) {
    const onQaSearch = (val) => {
      activeQaQuery = val;
      if (qaSearchClear) qaSearchClear.hidden = !String(val || '').trim();
      applyQaFilters();
    };
    qaSearchInput.addEventListener('input', e => onQaSearch(e.target.value));
    qaSearchInput.addEventListener('keydown', e => {
      if (e.key === 'Escape' && qaSearchInput.value) {
        e.preventDefault();
        qaSearchInput.value = '';
        onQaSearch('');
      }
    });
    if (qaSearchClear) {
      qaSearchClear.addEventListener('click', () => {
        qaSearchInput.value = '';
        onQaSearch('');
        qaSearchInput.focus();
      });
    }
  }

  if (qaToggleAllBtn) {
    qaToggleAllBtn.addEventListener('click', () => {
      const visible = qaItems.filter(item => !item.hidden);
      const shouldOpen = !visible.every(item => item.classList.contains('is-open'));
      visible.forEach(item => setQaItemOpen(item, shouldOpen));
      syncQaToggleAllButton();
    });
  }

  if (qaResetBtn) {
    qaResetBtn.addEventListener('click', () => {
      activeQaCat = 'all';
      activeQaQuery = '';
      if (qaSearchInput) qaSearchInput.value = '';
      if (qaSearchClear) qaSearchClear.hidden = true;
      qaFilterBtns.forEach(b => {
        const isAll = b.dataset.qaFilter === 'all';
        b.classList.toggle('active', isAll);
        b.setAttribute('aria-pressed', String(isAll));
      });
      qaItems.forEach(item => setQaItemOpen(item, false));
      applyQaFilters();
    });
  }
})();
