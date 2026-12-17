// ==UserScript==
// @name         智享财经 AICourse 自动连播（视频 + 课件）
// @namespace    https://study.e-courses.cn/
// @version      4.4.0
// @license      MIT
// @description  沉浸式学习页：视频判定看完即切下一节，暂停自动恢复，课件满 100% 切换；带低音量音频保活
// @match        https://study.e-courses.cn/*
// @run-at       document-idle
// @grant        none
// ==/UserScript==

(function () {
  'use strict';
  if (!location.pathname.includes('/AICourse/immersiveLearning')) return;

  const K_ON = 'ec_auto_on';            // 1/0 总开关
  const K_INT = 'ec_pdf_interval';       // 课件翻页间隔（秒）
  const PDF_GOAL = 100;                  // 课件进度满 100% 才切下一个
  const VIDEO_REPORT_WAIT = 4000;        // 视频播完等上报
  const PDF_POLL_MS = 60000;             // 课件进度轮询间隔

  const enabled = () => localStorage.getItem(K_ON) !== '0';
  const flipInterval = () => Math.max(5, Number(localStorage.getItem(K_INT)) || 20);
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const rid = (key) => String(key || '').split('-')[1];

  // ---------------- 保活：极低音量循环音频 ----------------
  // 浏览器会认为这个标签页“正在播放声音”，从而不对它做后台定时器节流。
  // 音频振幅只有 ±3/128（约 -60 dB），人耳基本听不见。
  const K_AUDIO = 'ec_audio_keepalive';
  const KEEPALIVE_WAV = 'data:audio/wav;base64,UklGRvQHAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YdAHAACAgICBgYGBgoKCgoKCg4ODg4ODg4ODg4ODg4ODgoKCgoKCgYGBgYCAgICAf39/f35+fn5+fn19fX19fX19fX19fX19fX5+fn5+fn9/f3+AgICAgIGBgYGCgoKCgoKDg4ODg4ODg4ODg4ODg4OCgoKCgoKBgYGBgICAgIB/f39/fn5+fn5+fX19fX19fX19fX19fX19fn5+fn5+f39/f4CAgICAgYGBgYKCgoKCgoODg4ODg4ODg4ODg4ODg4KCgoKCgoGBgYGAgICAgH9/f39+fn5+fn59fX19fX19fX19fX19fX1+fn5+fn5/f39/gICAgICBgYGBgoKCgoKCg4ODg4ODg4ODg4ODg4ODgoKCgoKCgYGBgYCAgICAf39/f35+fn5+fn19fX19fX19fX19fX19fX5+fn5+fn9/f3+AgICAgIGBgYGCgoKCgoKDg4ODg4ODg4ODg4ODg4OCgoKCgoKBgYGBgICAgIB/f39/fn5+fn5+fX19fX19fX19fX19fX19fn5+fn5+f39/f4CAgICAgYGBgYKCgoKCgoODg4ODg4ODg4ODg4ODg4KCgoKCgoGBgYGAgICAgH9/f39+fn5+fn59fX19fX19fX19fX19fX1+fn5+fn5/f39/gICAgICBgYGBgoKCgoKCg4ODg4ODg4ODg4ODg4ODgoKCgoKCgYGBgYCAgICAf39/f35+fn5+fn19fX19fX19fX19fX19fX5+fn5+fn9/f3+AgICAgIGBgYGCgoKCgoKDg4ODg4ODg4ODg4ODg4OCgoKCgoKBgYGBgICAgIB/f39/fn5+fn5+fX19fX19fX19fX19fX19fn5+fn5+f39/f4CAgICAgYGBgYKCgoKCgoODg4ODg4ODg4ODg4ODg4KCgoKCgoGBgYGAgICAgH9/f39+fn5+fn59fX19fX19fX19fX19fX1+fn5+fn5/f39/gICAgICBgYGBgoKCgoKCg4ODg4ODg4ODg4ODg4ODgoKCgoKCgYGBgYCAgICAf39/f35+fn5+fn19fX19fX19fX19fX19fX5+fn5+fn9/f3+AgICAgIGBgYGCgoKCgoKDg4ODg4ODg4ODg4ODg4OCgoKCgoKBgYGBgICAgIB/f39/fn5+fn5+fX19fX19fX19fX19fX19fn5+fn5+f39/f4CAgICAgYGBgYKCgoKCgoODg4ODg4ODg4ODg4ODg4KCgoKCgoGBgYGAgICAgH9/f39+fn5+fn59fX19fX19fX19fX19fX1+fn5+fn5/f39/gICAgICBgYGBgoKCgoKCg4ODg4ODg4ODg4ODg4ODgoKCgoKCgYGBgYCAgICAf39/f35+fn5+fn19fX19fX19fX19fX19fX5+fn5+fn9/f3+AgICAgIGBgYGCgoKCgoKDg4ODg4ODg4ODg4ODg4OCgoKCgoKBgYGBgICAgIB/f39/fn5+fn5+fX19fX19fX19fX19fX19fn5+fn5+f39/f4CAgICAgYGBgYKCgoKCgoODg4ODg4ODg4ODg4ODg4KCgoKCgoGBgYGAgICAgH9/f39+fn5+fn59fX19fX19fX19fX19fX1+fn5+fn5/f39/gICAgICBgYGBgoKCgoKCg4ODg4ODg4ODg4ODg4ODgoKCgoKCgYGBgYCAgICAf39/f35+fn5+fn19fX19fX19fX19fX19fX5+fn5+fn9/f3+AgICAgIGBgYGCgoKCgoKDg4ODg4ODg4ODg4ODg4OCgoKCgoKBgYGBgICAgIB/f39/fn5+fn5+fX19fX19fX19fX19fX19fn5+fn5+f39/f4CAgICAgYGBgYKCgoKCgoODg4ODg4ODg4ODg4ODg4KCgoKCgoGBgYGAgICAgH9/f39+fn5+fn59fX19fX19fX19fX19fX1+fn5+fn5/f39/gICAgICBgYGBgoKCgoKCg4ODg4ODg4ODg4ODg4ODgoKCgoKCgYGBgYCAgICAf39/f35+fn5+fn19fX19fX19fX19fX19fX5+fn5+fn9/f3+AgICAgIGBgYGCgoKCgoKDg4ODg4ODg4ODg4ODg4OCgoKCgoKBgYGBgICAgIB/f39/fn5+fn5+fX19fX19fX19fX19fX19fn5+fn5+f39/f4CAgICAgYGBgYKCgoKCgoODg4ODg4ODg4ODg4ODg4KCgoKCgoGBgYGAgICAgH9/f39+fn5+fn59fX19fX19fX19fX19fX1+fn5+fn5/f39/gICAgICBgYGBgoKCgoKCg4ODg4ODg4ODg4ODg4ODgoKCgoKCgYGBgYCAgICAf39/f35+fn5+fn19fX19fX19fX19fX19fX5+fn5+fn9/f3+AgA==';
  let audioEl = null;
  const keepAliveOn = () => localStorage.getItem(K_AUDIO) !== '0';

  function startKeepAlive() {
    if (audioEl || !keepAliveOn()) return;
    try {
      audioEl = new Audio(KEEPALIVE_WAV);
      audioEl.loop = true;
      audioEl.preload = 'auto';
      audioEl.volume = 1;
      audioEl.setAttribute('playsinline', '');
      audioEl.play().catch(() => {
        // 没有用户手势时可能被拦，等第一次点击页面再试
        const retry = () => {
          if (audioEl) audioEl.play().catch(() => {});
          document.removeEventListener('pointerdown', retry);
        };
        document.addEventListener('pointerdown', retry, { once: true });
      });
    } catch (e) {
      audioEl = null;
    }
  }

  function stopKeepAlive() {
    if (audioEl) {
      try { audioEl.pause(); } catch (e) { /* ignore */ }
      audioEl = null;
    }
  }

  function renderKeepAlive() {
    if (!subEl) return;
    subEl.textContent = '保活音频：' + (keepAliveOn() ? (audioEl ? '开' : '待启动') : '关') + '（点此切换）';
  }

  let busy = false;
  const fillTries = new Map();   // 补漏时同一节重试次数，防止死循环
  let autoOpenedId = null;       // 脚本自己切过去的资源 id，用来区分“我切的”和“你手点的”
  const attempts = new Set(JSON.parse(sessionStorage.getItem('ec_attempted') || '[]'));
  const remember = (id) => {
    attempts.add(String(id));
    sessionStorage.setItem('ec_attempted', JSON.stringify([...attempts]));
  };

  // ---------------- 面板 ----------------
  let panel, btnEl, statusEl, subEl, inputEl;
  function buildPanel() {
    panel = document.createElement('div');
    panel.id = 'ec-auto-panel';
    panel.style.cssText = [
      'position:fixed', 'right:16px', 'bottom:76px', 'z-index:2147483647',
      'display:flex', 'flex-direction:column', 'gap:6px',
      'padding:9px 11px', 'border-radius:10px', 'min-width:200px',
      'background:rgba(24,26,32,.94)', 'color:#fff',
      'font:12px/1.5 system-ui,-apple-system,"Microsoft YaHei",sans-serif',
      'box-shadow:0 4px 16px rgba(0,0,0,.32)', 'user-select:none',
    ].join(';');

    const row1 = document.createElement('div');
    row1.style.cssText = 'display:flex;align-items:center;gap:8px';

    btnEl = document.createElement('button');
    btnEl.style.cssText = 'padding:4px 10px;border-radius:6px;border:0;cursor:pointer;font-size:12px;color:#fff;font-weight:600';
    btnEl.addEventListener('click', () => {
      localStorage.setItem(K_ON, enabled() ? '0' : '1');
      render();
    });

    const label = document.createElement('span');
    label.textContent = '翻页';
    label.style.cssText = 'opacity:.7';

    inputEl = document.createElement('input');
    inputEl.type = 'number';
    inputEl.min = '5';
    inputEl.max = '300';
    inputEl.value = String(flipInterval());
    inputEl.title = '课件每页停留秒数';
    inputEl.style.cssText = 'width:48px;padding:2px 4px;border-radius:5px;border:1px solid #555;background:#111;color:#fff;font-size:11px';
    inputEl.addEventListener('change', () => {
      const v = Math.min(300, Math.max(5, Number(inputEl.value) || 20));
      inputEl.value = String(v);
      localStorage.setItem(K_INT, String(v));
    });

    const unit = document.createElement('span');
    unit.textContent = 's';
    unit.style.cssText = 'opacity:.55';

    row1.append(btnEl, label, inputEl, unit);

    statusEl = document.createElement('div');
    statusEl.style.cssText = 'font-weight:600';
    subEl = document.createElement('div');
    subEl.style.cssText = 'opacity:.7;font-size:11px;cursor:pointer';
    subEl.title = '点击开关音频保活';
    subEl.addEventListener('click', () => {
      const on = !keepAliveOn();
      localStorage.setItem(K_AUDIO, on ? '1' : '0');
      if (on) startKeepAlive(); else stopKeepAlive();
      renderKeepAlive();
    });

    panel.append(row1, statusEl, subEl);
    document.body.appendChild(panel);
  }

  function render(extra) {
    if (!panel) return;
    const on = enabled();
    btnEl.textContent = on ? '运行中' : '已暂停';
    btnEl.style.background = on ? '#0a7d4f' : '#1677ff';
    if (extra) { statusEl.textContent = extra; return; }
    const mode = detectMode();
    if (mode === 'video') statusEl.textContent = '视频播放中';
    else if (mode === 'pdf') statusEl.textContent = '课件阅读中';
    else statusEl.textContent = on ? '待机' : '已暂停';
  }

  // ---------------- 课程树 ----------------
  function treeProps() {
    const el = document.querySelector('.ant-tree, .ant-tree-treenode');
    if (!el) return null;
    const fk = Object.keys(el).find((k) => k.startsWith('__reactFiber$'));
    if (!fk) return null;
    let f = el[fk];
    for (let i = 0; i < 60 && f; i++, f = f.return) {
      const p = f.memoizedProps;
      if (p && p.treeData && typeof p.onSelect === 'function') return p;
    }
    return null;
  }

  function leaves(treeData) {
    const out = [];
    const walk = (arr) => (arr || []).forEach((n) => {
      if (n.children && n.children.length) walk(n.children);
      else out.push(n);
    });
    walk(treeData);
    // 同一资源可能挂在不同知识点下，按资源 id 去重
    const seen = new Set();
    return out.filter((n) => {
      if (seen.has(n.id)) return false;
      seen.add(n.id);
      return true;
    });
  }

  function currentId() {
    const p = treeProps();
    const key = p && (p.selectedKeys || [])[0];
    if (key) return rid(key);
    try {
      const d = JSON.parse(localStorage.getItem('AIPreviewData') || '{}');
      return d.id ? String(d.id) : null;
    } catch (e) {
      return null;
    }
  }

  // 从当前位置往后找，找不到再绕回开头；先视频后课件
  function pickNext(all, curId) {
    const idx = all.findIndex((n) => String(n.id) === String(curId));
    const start = idx >= 0 ? idx + 1 : 0;
    const ok = (n, goal) => (n.learnProgress ?? 0) < goal
      && String(n.id) !== String(curId)
      && !attempts.has(String(n.id));

    const scan = (type, goal) => {
      for (let k = 0; k < all.length; k++) {
        const n = all[(start + k) % all.length];
        if (n.fileType === type && ok(n, goal)) return n;
      }
      return null;
    };
    return scan('mp4', 100) || scan('pdf', PDF_GOAL);
  }

  async function select(node) {
    const p = treeProps();
    if (!p) throw new Error('没找到课程目录');
    p.onSelect([node.key], { node, selected: true, selectedNodes: [node], event: 'select' });
  }

  // ---------------- 进度查询 ----------------
  async function fetchProgress(id) {
    const t = localStorage.getItem('token');
    const cid = localStorage.getItem('courseId');
    if (!t || !cid) return null;
    const r = await fetch(`/admin-api/student/course/${cid}/immersive`, {
      headers: { Authorization: 'Bearer ' + t }, credentials: 'same-origin',
    });
    const j = await r.json();
    if (j.code !== 0) return null;
    const flat = [];
    const walk = (arr) => (arr || []).forEach((n) => {
      (n.resources || []).forEach((res) => flat.push(res));
      walk(n.children);
    });
    walk(j.data.catalog);
    const hit = flat.find((x) => String(x.id) === String(id));
    return hit ? (hit.learnProgress || 0) : null;
  }

  // 用接口拉整门课的资源（含已完成的），按目录顺序
  async function fetchAllResources() {
    const t = localStorage.getItem('token');
    const cid = localStorage.getItem('courseId');
    if (!t || !cid) throw new Error('未登录');
    const r = await fetch(`/admin-api/student/course/${cid}/immersive`, {
      headers: { Authorization: 'Bearer ' + t }, credentials: 'same-origin',
    });
    const j = await r.json();
    if (j.code !== 0) throw new Error(j.msg || ('接口 ' + j.code));
    const flat = [];
    const walk = (arr) => (arr || []).forEach((n) => {
      (n.resources || []).forEach((res) => flat.push(res));
      walk(n.children);
    });
    walk(j.data.catalog);
    const seen = new Set();
    return flat
      .filter((x) => {
        if (seen.has(x.id)) return false;
        seen.add(x.id);
        return true;
      })
      .map((x) => ({
        id: x.id,
        name: x.resourceName || String(x.id),
        ext: (x.fileType || '').toLowerCase(),
        progress: x.learnProgress ?? 0,
      }));
  }

  // ---------------- 模式识别 ----------------
  function pdfApp() {
    const fr = [...document.querySelectorAll('iframe')].find((f) => /pdfjs/i.test(f.src || ''));
    if (!fr) return null;
    try {
      const app = fr.contentWindow && fr.contentWindow.PDFViewerApplication;
      return app && app.pagesCount ? app : null;
    } catch (e) {
      return null;
    }
  }

  function detectMode() {
    if (pdfApp()) return 'pdf';
    const v = document.querySelector('video');
    if (v && v.src) return 'video';
    return null;
  }

  // ---------------- 切换 ----------------
  async function advance(reason) {
    if (busy || !enabled()) return;
    busy = true;
    try {
      const cur = currentId();
      render('处理中…');
      if (reason === 'video') {
        await sleep(VIDEO_REPORT_WAIT);
        remember(cur);
      } else if (reason === 'video-done') {
        await sleep(800);
        remember(cur);
      }
      const p = treeProps();
      if (!p) throw new Error('没找到课程目录');
      const all = leaves(p.treeData);
      let next = pickNext(all, cur);

      // 常规队列走完了：用接口全局查一次，把漏掉的补上
      if (!next) {
        render('常规队列已空，检查哪里有漏…');
        let res = [];
        try {
          res = await fetchAllResources();
        } catch (e) {
          render('查未完成失败：' + (e && e.message ? e.message : e));
          return;
        }
        // 同样从当前位置往后排，绕回开头，避免刚看完又跳回很早的章节
        const idx = res.findIndex((x) => String(x.id) === String(cur));
        const start = idx >= 0 ? idx + 1 : 0;
        const inc = [];
        for (let k = 0; k < res.length; k++) {
          const it = res[(start + k) % res.length];
          if ((it.progress ?? 0) < 100) inc.push(it);
        }
        if (!inc.length) {
          render('全部完成 🎉');
          return;
        }
        const target = inc[0];
        const tries = (fillTries.get(String(target.id)) || 0) + 1;
        fillTries.set(String(target.id), tries);
        if (tries > 3) {
          render('这一节补了 3 次还是没满，先停：' + target.name);
          return;
        }
        const node = all.find((n) => String(n.id) === String(target.id));
        if (!node) {
          render('接口有未完成，但目录里找不到：' + target.name);
          return;
        }
        render(`补漏（${target.progress}%）：` + target.name);
        await select(node);
        autoOpenedId = String(node.id);
        if (node.fileType === 'mp4') {
          const ok = await playWhenReady();
          render(ok ? '补漏播放中' : '已切换，播放被拦，点一下播放键');
        } else {
          render('补漏课件已打开');
        }
        return;
      }

      render('切换：' + (next.resourceName || next.title || ''));
      await select(next);
      autoOpenedId = String(next.id);
      if (next.fileType === 'mp4') {
        const ok = await playWhenReady();
        render(ok ? '正在播放' : '已切换，播放被拦，点一下播放键');
      } else {
        render('已切换课件');
      }
    } catch (e) {
      render('切换失败：' + (e && e.message ? e.message : e));
    } finally {
      busy = false;
    }
  }

  async function playWhenReady(timeoutMs = 20000) {
    const t0 = Date.now();
    while (Date.now() - t0 < timeoutMs) {
      const v = document.querySelector('video');
      if (v && v.readyState >= 1 && v.src) {
        if (!v.paused) return true;
        const btn = document.querySelector('#play-switch');
        if (btn) btn.click();
        else { v.muted = true; v.play().catch(() => {}); }
        await sleep(1000);
        if (!v.paused) return true;
      }
      await sleep(400);
    }
    return false;
  }

  // ---------------- 视频：播完即切 ----------------
  function bindVideo(v) {
    if (!v || v.dataset.ecVideo) return;
    v.dataset.ecVideo = '1';
    v.addEventListener('ended', () => advance('video'));
  }

  // ---------------- 课件：翻页 + 等进度 ----------------
  let lastPoll = 0;
  let flipCountdown = flipInterval();
  let lastMode = null;

  async function pdfTick() {
    if (!enabled()) { render('已暂停'); return; }
    const app = pdfApp();
    if (!app) return;
    const id = currentId();

    if (lastMode !== 'pdf') { lastMode = 'pdf'; flipCountdown = flipInterval(); lastPoll = 0; }

    // 翻页
    flipCountdown -= 1;
    if (flipCountdown <= 0) {
      flipCountdown = flipInterval();
      try {
        if (app.page < app.pagesCount) app.page = app.page + 1;
      } catch (e) { /* ignore */ }
    }

    // 进度轮询
    const now = Date.now();
    if (now - lastPoll >= PDF_POLL_MS) {
      lastPoll = now;
      const prog = await fetchProgress(id);
      if (prog == null) { render(`课件 ${app.page}/${app.pagesCount} 页（进度未知）`); return; }
      // 记下这节第一次被看到时的进度，用来区分“本来就是满的”和“刚看满的”
      if (!seenProg.has(String(id))) seenProg.set(String(id), prog);
      const started = seenProg.get(String(id));
      render(`课件 ${app.page}/${app.pagesCount} 页 · 进度 ${prog}%（满 100% 切）`);
      const isOurs = String(id) === String(autoOpenedId);
      if (prog >= PDF_GOAL && (isOurs || started < PDF_GOAL)) {
        remember(id);
        await advance('pdf');
        return;
      }
      if (prog >= PDF_GOAL && !isOurs) {
        render(`课件已满，但这是你手点开的，不自动跳（点面板可继续）`);
      }
    } else {
      render(`课件 ${app.page}/${app.pagesCount} 页 · 下次翻 ${flipCountdown}s`);
    }
  }

  // ---------------- 视频：进度判定看完 ----------------
  let lastVideoPoll = 0;
  let lastDoneId = null;
  let lastResumeAt = 0;
  const seenProg = new Map();   // 每节第一次观察到的进度

  function resumePlayback(v) {
    const btn = document.querySelector('#play-switch');
    if (btn) btn.click();
    else { v.muted = true; v.play().catch(() => {}); }
  }

  function progressOf(id) {
    const p = treeProps();
    if (!p) return null;
    const hit = leaves(p.treeData).find((n) => String(n.id) === String(id));
    return hit ? (hit.learnProgress ?? 0) : null;
  }

  function checkVideoDone() {
    if (busy) return;
    const now = Date.now();
    if (now - lastVideoPoll < 3000) return;
    lastVideoPoll = now;
    const id = currentId();
    if (!id || id === lastDoneId) return;
    // 只对脚本自己切过去的节做“满 100% 就跳”；你手点开的节不打断
    if (String(id) !== String(autoOpenedId)) return;
    // 至少真播了 10 秒，避免刚加载时读到旧的 100% 就乱跳
    const v = document.querySelector('video');
    if (!v || v.currentTime < 10) return;
    const prog = progressOf(id);
    if (prog != null && prog >= 100) {
      lastDoneId = id;
      render('已判定看完，切下一节…');
      advance('video-done');
    }
  }

  // 兜底：当前这节已播到结尾且已完成，但没触发切换（例如脚本是在视频结束后才启动的）
  let lastWatchdog = 0;
  let watchdogTried = '';

  async function watchdog() {
    if (busy || !enabled()) return;
    const now = Date.now();
    if (now - lastWatchdog < 15000) return;
    lastWatchdog = now;
    const v = document.querySelector('video');
    if (!v || !v.duration) return;
    const atEnd = v.ended || v.currentTime >= v.duration - 1.5;
    if (!atEnd) return;
    const id = currentId();
    if (!id || id === watchdogTried) return;
    if (lastDoneId === id) return;
    const prog = progressOf(id);
    if (prog == null || prog < 100) return;
    watchdogTried = id;
    lastDoneId = id;
    render('本节已播完，继续下一节…');
    advance('watchdog');
  }

  // ---------------- 主循环 ----------------
  function tick() {
    const mode = detectMode();
    if (mode !== 'pdf') lastMode = mode;
    if (mode === 'pdf') pdfTick();
    else if (mode === 'video') {
      const v = document.querySelector('video');
      if (v) {
        const notFinished = !v.ended && v.currentTime < (v.duration || 0) - 1;
        if (enabled() && !busy && v.paused && notFinished && v.readyState >= 1) {
          // 被平台暂停、切后台暂停、或者切集后没起来，都自动点播放
          if (Date.now() - lastResumeAt > 3000) {
            lastResumeAt = Date.now();
            render('检测到暂停，恢复播放…');
            resumePlayback(v);
          }
        } else {
          render(v.paused ? '视频已暂停' : '视频播放中');
        }
      }
      if (enabled()) checkVideoDone();
    } else render(enabled() ? '待机' : '已暂停');
  }

  function boot() {
    // 同一页面上只允许一个实例，防止油猴版和书签版同时跑、互相抢着切课
    if (document.getElementById('ec-auto-panel')) return;
    buildPanel();
    render();
    startKeepAlive();
    renderKeepAlive();
    document.querySelectorAll('video').forEach(bindVideo);
    new MutationObserver(() => document.querySelectorAll('video').forEach(bindVideo))
      .observe(document.documentElement, { childList: true, subtree: true });
    setInterval(() => { try { tick(); } catch (e) { console.warn('[ec-auto]', e); } }, 1000);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
