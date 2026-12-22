/**
 * app.js —— 叠叠消试玩页：渲染 + 输入
 * 动物、描边、高光、夜空底都沿用《萌宠救援岛》现有绘制代码（draw.js / scene.js 的 drawBg）。
 */
(function () {
  'use strict';

  var D = window.GameDraw;
  var S = window.StackGame;
  var cv = document.getElementById('cv');
  var ctx = cv.getContext('2d');
  var TAU = Math.PI * 2;

  var W = 0, H = 0, DPR = 1;
  var safeInsets = { top: 0, bot: 0 };
  var game = null;
  var level = 0;
  var panel = 'start';          // 'start' | 'win' | 'lose' | 'levels' | null
  var panelBtns = [];
  var view = { s: 40, ox: 0, oy: 0 };
  var layout = { board: { x: 0, y: 0, w: 0, h: 0 } };
  var VER = '1.1.0';
  var anim = {
    time: 0,
    pops: [],          // {x,y,type,t0}
    popIn: {},         // tray item id -> t0（进槽弹一下）
    shakes: {},        // tile id -> t0
    toast: null,       // {text, until}
    lastTrayPos: {},
    dead: false,       // 当前局面已经凑不出三张
    deadAt: 0
  };

  var C = {
    ink: '#FDF6EC',
    sub: '#B9AFD9',
    faint: 'rgba(255,255,255,0.10)',
    line: 'rgba(255,255,255,0.14)',
    cta: '#FF9248',
    ctaInk: '#3A1608',
    card: 'rgba(24,17,48,0.94)',
    slot: 'rgba(10,7,24,0.55)'
  };

  /* ---------------- 存档 ---------------- */

  function loadProgress() {
    try {
      var v = parseInt(localStorage.getItem('mengchong_stack_lv') || '0', 10);
      return isNaN(v) ? 0 : Math.max(0, Math.min(9, v));
    } catch (e) { return 0; }
  }
  function saveProgress(lv) {
    try { localStorage.setItem('mengchong_stack_lv', String(lv)); } catch (e) {}
  }

  function buzz(ms) {
    try { if (navigator.vibrate) navigator.vibrate(ms); } catch (e) {}
  }

  /* ---------------- 尺寸与布局 ---------------- */

  function resize() {
    DPR = Math.min(2, window.devicePixelRatio || 1);
    W = window.innerWidth;
    H = window.innerHeight;
    cv.width = Math.round(W * DPR);
    cv.height = Math.round(H * DPR);
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    safeInsets = readSafeInsets();
    computeLayout();
  }

  function readSafeInsets() {
    // 刘海屏/底部横条：让顶栏和道具栏避开安全区
    try {
      var d = document.createElement('div');
      d.style.cssText = 'position:fixed;left:0;top:0;width:0;height:0;visibility:hidden;padding-top:env(safe-area-inset-top);padding-bottom:env(safe-area-inset-bottom)';
      document.body.appendChild(d);
      var cs = getComputedStyle(d);
      var top = parseFloat(cs.paddingTop) || 0;
      var bot = parseFloat(cs.paddingBottom) || 0;
      d.parentNode.removeChild(d);
      return { top: top, bot: bot };
    } catch (e) { return { top: 0, bot: 0 }; }
  }

  function computeLayout() {
    var topH = 56 + safeInsets.top;
    var propsH = 64;
    var bottomPad = 14 + safeInsets.bot;
    var propsY = H - bottomPad - propsH;
    var trayH = 62;
    var trayY = propsY - 12 - trayH;
    var stH = 30;
    var stY = trayY - 6 - stH;
    var padX = 16;

    layout.board = { x: padX + 2, y: topH + 4, w: W - (padX + 2) * 2, h: Math.max(120, stY - 8 - (topH + 4)) };
    layout.propsY = propsY; layout.propsH = propsH;
    layout.trayY = trayY; layout.trayH = trayH;
    layout.stY = stY; layout.stH = stH;

    var gap = 4;
    var slotW = Math.min(46, (W - padX * 2 - gap * 6) / 7);
    layout.slotW = slotW; layout.gap = gap;
    layout.trayW = slotW * 7 + gap * 6;
    layout.trayX = (W - layout.trayW) / 2;

    layout.levelBtn = { x: 14, y: 10 + safeInsets.top, w: 108, h: 36 };
    layout.restartBtn = { x: W - 14 - 36, y: 10 + safeInsets.top, w: 36, h: 36 };

    layout.props = [];
    var pw = (W - padX * 2 - 2 * 10) / 3;
    for (var i = 0; i < 3; i++) {
      layout.props.push({ x: padX + i * (pw + 10), y: propsY + 6, w: pw, h: propsH - 12 });
    }

    fitBoard();
  }

  function fitBoard() {
    if (!game) return;
    var b = layout.board;
    var minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9;
    for (var i = 0; i < game.tiles.length; i++) {
      var t = game.tiles[i];
      if (t.gx < minX) minX = t.gx;
      if (t.gx + 1 > maxX) maxX = t.gx + 1;
      if (t.gy < minY) minY = t.gy;
      if (t.gy + 1 > maxY) maxY = t.gy + 1;
    }
    var wc = maxX - minX, hc = maxY - minY;
    var s = Math.min(b.w / (wc + 0.45), b.h / (hc + 0.45));
    view.s = s;
    view.ox = b.x + (b.w - wc * s) / 2 - minX * s;
    view.oy = b.y + (b.h - hc * s) / 2 - minY * s;
  }

  /* ---------------- 起始 ---------------- */

  var startAt = loadProgress();
  level = startAt;
  game = new S.Game(level);

  /* ---------------- 背景（沿用 drawBg 的夜空 + 夜岛剪影） ---------------- */

  function drawBackdrop(t) {
    var g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#1C1140');
    g.addColorStop(0.45, '#241547');
    g.addColorStop(1, '#120C26');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    var r1 = ctx.createRadialGradient(W * 0.12, H * 0.06, 0, W * 0.12, H * 0.06, W * 1.0);
    r1.addColorStop(0, 'rgba(124,86,255,0.28)');
    r1.addColorStop(1, 'rgba(124,86,255,0)');
    ctx.fillStyle = r1;
    ctx.fillRect(0, 0, W, H);

    var r2 = ctx.createRadialGradient(W * 0.95, H * 0.9, 0, W * 0.95, H * 0.9, W * 0.95);
    r2.addColorStop(0, 'rgba(255,93,115,0.20)');
    r2.addColorStop(1, 'rgba(255,93,115,0)');
    ctx.fillStyle = r2;
    ctx.fillRect(0, 0, W, H);

    var vg = ctx.createRadialGradient(W * 0.5, H * 0.45, Math.min(W, H) * 0.24,
      W * 0.5, H * 0.45, Math.max(W, H) * 0.80);
    vg.addColorStop(0, 'rgba(4,2,14,0)');
    vg.addColorStop(1, 'rgba(4,2,14,0.42)');
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, W, H);

    // 星点
    ctx.save();
    ctx.fillStyle = '#FFFFFF';
    for (var i = 0; i < 46; i++) {
      var sx = ((i * 0.618) % 1) * W;
      var sy = ((i * 0.271) % 1) * H * 0.9;
      var tw = 0.14 + 0.20 * (0.5 + 0.5 * Math.sin(t * 1.3 + i * 1.7));
      ctx.globalAlpha = tw;
      ctx.beginPath();
      ctx.arc(sx, sy, 1.1 + (i % 3) * 0.4, 0, TAU);
      ctx.fill();
    }
    ctx.restore();

    // 远处夜岛剪影（islandPath 沿用 draw.js 的岛形）
    drawIslandSil(t);
  }

  function islandPath(w, h) {
    ctx.beginPath();
    ctx.moveTo(w * 0.10, h * 0.62);
    ctx.bezierCurveTo(w * 0.04, h * 0.38, w * 0.16, h * 0.16, w * 0.36, h * 0.15);
    ctx.bezierCurveTo(w * 0.54, h * 0.14, w * 0.60, h * 0.30, w * 0.74, h * 0.29);
    ctx.bezierCurveTo(w * 0.90, h * 0.28, w * 0.97, h * 0.44, w * 0.92, h * 0.60);
    ctx.bezierCurveTo(w * 0.87, h * 0.76, w * 0.72, h * 0.80, w * 0.62, h * 0.88);
    ctx.bezierCurveTo(w * 0.52, h * 0.96, w * 0.30, h * 0.94, w * 0.20, h * 0.84);
    ctx.bezierCurveTo(w * 0.13, h * 0.77, w * 0.13, h * 0.70, w * 0.10, h * 0.62);
    ctx.closePath();
  }

  function drawIslandSil(t) {
    var iw = W * 0.92, ih = Math.min(180, H * 0.2);
    var ix = -W * 0.08, iy = H - ih * 0.62;

    ctx.save();
    ctx.globalAlpha = 0.5;
    ctx.translate(ix, iy);
    islandPath(iw, ih);
    var ig = ctx.createLinearGradient(0, 0, 0, ih);
    ig.addColorStop(0, 'rgba(48,34,92,0.85)');
    ig.addColorStop(1, 'rgba(14,9,32,0.95)');
    ctx.fillStyle = ig;
    ctx.fill();
    // 两棵椰子树剪影
    palmSil(iw * 0.18, ih * 0.74, iw * 0.06);
    palmSil(iw * 0.78, ih * 0.66, iw * 0.05);
    ctx.restore();

    // 萤火两点
    ctx.save();
    for (var i = 0; i < 2; i++) {
      var fx = W * (0.24 + i * 0.52) + Math.sin(t * 0.7 + i * 2.1) * 8;
      var fy = H - 120 - i * 26 + Math.cos(t * 0.9 + i) * 5;
      var a = 0.35 + 0.25 * Math.sin(t * 2 + i * 3);
      ctx.globalAlpha = a;
      ctx.fillStyle = '#FFE9A8';
      ctx.beginPath(); ctx.arc(fx, fy, 2.2, 0, TAU); ctx.fill();
    }
    ctx.restore();
  }

  function palmSil(x, y, s) {
    ctx.save();
    ctx.strokeStyle = 'rgba(9,6,22,0.9)';
    ctx.lineWidth = Math.max(1.5, s * 0.16);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + s * 0.14, y - s * 0.55, x + s * 0.06, y - s * 0.95);
    ctx.stroke();
    for (var i = 0; i < 5; i++) {
      var a = -Math.PI / 2 + (i - 2) * 0.62;
      ctx.save();
      ctx.translate(x + s * 0.06, y - s * 0.95);
      ctx.rotate(a);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(s * 0.34, -s * 0.24, s * 0.72, 0);
      ctx.quadraticCurveTo(s * 0.34, s * 0.14, 0, 0);
      ctx.fillStyle = 'rgba(9,6,22,0.9)';
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }

  /* ---------------- 基础绘制 ---------------- */

  function text(str, x, y, size, color, align, weight) {
    ctx.font = (weight || '600') + ' ' + size + 'px ' + D.FONT;
    ctx.fillStyle = color;
    ctx.textAlign = align || 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(str, x, y);
  }

  function roundRect(x, y, w, h, r, fill, stroke) {
    ctx.beginPath();
    D.roundRectPath(ctx, x, y, w, h, r);
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 1; ctx.stroke(); }
  }

  function inRect(x, y, r) {
    return r && x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
  }

  function drawTilePuck(px, py, r, type, opts) {
    opts = opts || {};
    ctx.save();
    if (opts.alpha != null) ctx.globalAlpha *= opts.alpha;

    var fs = r * 1.06;                     // 白底方框半边长，几乎占满一格
    var fr = Math.max(6, r * 0.22);        // 圆角，保持方框感（试玩报告：0.26 → 0.22 更方、更好认）
    if (opts.shadow !== false) {
      D.groundShadow(ctx, px + r * 0.05, py + fs + r * 0.03, r * 0.84, r * 0.16, opts.covered ? 0.10 : 0.20);
    }

    // 白底方框（被压住的牌底色偏灰，一眼能看出不能点）
    ctx.beginPath();
    D.roundRectPath(ctx, px - fs, py - fs, fs * 2, fs * 2, fr);
    ctx.fillStyle = opts.covered ? '#DCD5E8' : '#FFFBF1';
    ctx.fill();
    ctx.lineWidth = Math.max(1.6, r * 0.05);
    ctx.strokeStyle = opts.covered ? 'rgba(92,84,120,0.55)' : 'rgba(56,42,94,0.42)';
    ctx.stroke();
    // 内侧一圈高光，像压出来的一张卡
    var fi = fs - r * 0.065;
    ctx.beginPath();
    D.roundRectPath(ctx, px - fi, py - fi, fi * 2, fi * 2, Math.max(4, fr - r * 0.065));
    ctx.lineWidth = Math.max(1, r * 0.028);
    ctx.strokeStyle = opts.covered ? 'rgba(255,255,255,0.22)' : 'rgba(255,255,255,0.90)';
    ctx.stroke();

    // 动物整只收进方框里：耳朵、胎毛都不出框
    var k = 0.78;
    D.drawTileAnimal(ctx, type, px, py + r * 0.245 * k, r * k);

    if (opts.covered) {
      ctx.beginPath();
      D.roundRectPath(ctx, px - fs, py - fs, fs * 2, fs * 2, fr);
      ctx.fillStyle = 'rgba(14,9,34,0.36)';  // 试玩报告：被压住暗罩 0.30 → 0.36
      ctx.fill();
    }
    ctx.restore();
  }

  /* ---------------- 顶栏 ---------------- */

  function drawHeader() {
    var lb = layout.levelBtn;
    roundRect(lb.x, lb.y, lb.w, lb.h, 18, C.faint, C.line);
    text('第 ' + (level + 1) + ' 关', lb.x + 16, lb.y + lb.h / 2, 15, C.ink, 'left', '700');
    // 小三角提示可点
    ctx.beginPath();
    ctx.moveTo(lb.x + lb.w - 20, lb.y + lb.h / 2 - 3.5);
    ctx.lineTo(lb.x + lb.w - 14, lb.y + lb.h / 2 - 3.5);
    ctx.lineTo(lb.x + lb.w - 17, lb.y + lb.h / 2 + 2.5);
    ctx.closePath();
    ctx.fillStyle = C.sub;
    ctx.fill();

    var left = 0;
    for (var i = 0; i < game.tiles.length; i++) if (!game.tiles[i].gone) left++;
    text('剩 ' + left + ' / ' + game.total, W / 2, 28 + safeInsets.top, 14, C.sub, 'center', '600');

    var rb = layout.restartBtn;
    roundRect(rb.x, rb.y, rb.w, rb.h, 18, C.faint, C.line);
    // 环形箭头
    var cx = rb.x + rb.w / 2, cy = rb.y + rb.h / 2, rr = 8;
    ctx.beginPath();
    ctx.arc(cx, cy, rr, -Math.PI * 0.25, Math.PI * 1.2);
    ctx.strokeStyle = C.ink;
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.stroke();
    ctx.beginPath();
    var ax = cx + rr * Math.cos(-Math.PI * 0.25), ay = cy + rr * Math.sin(-Math.PI * 0.25);
    ctx.moveTo(ax - 4.5, ay - 2);
    ctx.lineTo(ax + 0.5, ay - 4.5);
    ctx.lineTo(ax + 1.5, ay + 2.5);
    ctx.closePath();
    ctx.fillStyle = C.ink;
    ctx.fill();
  }

  /* ---------------- 牌堆 ---------------- */

  function drawBoard() {
    var r = view.s * 0.46;
    var tiles = game.tiles;
    for (var i = 0; i < tiles.length; i++) {
      var t = tiles[i];
      if (t.gone) continue;
      var px = view.ox + (t.gx + 0.5) * view.s;
      var py = view.oy + (t.gy + 0.5) * view.s;
      var sh = anim.shakes[t.id];
      if (sh != null) {
        var k = (anim.time * 1000 - sh) / 300;
        if (k < 0 || k > 1) delete anim.shakes[t.id];
        else px += Math.sin(k * 34) * 3.2 * (1 - k);
      }
      var covered = game.remaining[t.id] > 0;
      drawTilePuck(px, py, r, t.type, { covered: covered, alpha: covered ? 0.72 : 1 });
    }

    // 被压住时补一行小字提示（首次进入时）
    if (anim.hintUntil && performance.now() < anim.hintUntil) {
      text('灰掉的牌被压着，先点上面的', W / 2, layout.board.y + layout.board.h - 8, 12, C.sub, 'center', '500');
    }
  }

  /* ---------------- 槽 / 暂存 / 道具 ---------------- */

  function traySlotRect(i) {
    return {
      x: layout.trayX + i * (layout.slotW + layout.gap),
      y: layout.trayY + 8,
      w: layout.slotW,
      h: layout.trayH - 16
    };
  }

  function drawTray() {
    var now0 = performance.now();
    // 槽里到 6 张：槽体红闪预警（0.6 秒一次、峰值透 40%）
    var warn = game.tray.length === 6 && game.status === 'play';
    var pulse = warn ? 0.5 + 0.5 * Math.sin(now0 / 600 * Math.PI * 2) : 0;

    // 底板
    roundRect(layout.trayX - 8, layout.trayY, layout.trayW + 16, layout.trayH, 16,
      'rgba(14,9,32,0.78)', 'rgba(255,255,255,0.12)');
    if (warn) {
      ctx.beginPath();
      D.roundRectPath(ctx, layout.trayX - 8, layout.trayY, layout.trayW + 16, layout.trayH, 16);
      ctx.fillStyle = 'rgba(255,64,88,' + (0.40 * pulse).toFixed(3) + ')';
      ctx.fill();
    }

    for (var i = 0; i < 7; i++) {
      var sr = traySlotRect(i);
      roundRect(sr.x, sr.y, sr.w, sr.h, 10, 'rgba(255,255,255,0.045)', 'rgba(255,255,255,0.15)');
    }

    var r = layout.slotW * 0.40;
    var now = performance.now();
    for (var k = 0; k < game.tray.length && k < 7; k++) {
      var item = game.tray[k];
      var sr2 = traySlotRect(k);
      var cx = sr2.x + sr2.w / 2, cy = sr2.y + sr2.h / 2;
      var sc = 1;
      var t0 = anim.popIn[item.id];
      if (t0 != null) {
        var kk = (now - t0) / 160;
        if (kk >= 1) delete anim.popIn[item.id];
        else sc = 0.7 + 0.3 * Math.min(1, kk) + 0.12 * Math.sin(kk * Math.PI);
      }
      drawTilePuck(cx, cy, r * sc, item.type, { shadow: false });
      anim.lastTrayPos[item.id] = { x: cx, y: cy };
    }

    if (warn) {
      ctx.beginPath();
      D.roundRectPath(ctx, layout.trayX - 8, layout.trayY, layout.trayW + 16, layout.trayH, 16);
      ctx.lineWidth = 2;
      ctx.strokeStyle = 'rgba(255,104,124,' + (0.40 + 0.55 * pulse).toFixed(3) + ')';
      ctx.stroke();
      // 窄屏把提示往左收，别和右边的「暂存」挤在一起
      var warnStr = '再放 1 张就满';
      ctx.font = '700 12px ' + D.FONT;
      var warnW = ctx.measureText(warnStr).width;
      var stX0 = W - 16 - 3 * 30 - 2 * 4;
      var warnX = Math.min(W / 2, stX0 - 36 - warnW / 2);
      text(warnStr, warnX, layout.trayY - 12, 12,
        'rgba(255,158,172,' + (0.78 + 0.22 * pulse).toFixed(2) + ')', 'center', '700');
    }

    // 暂存区
    var stX = W - 16 - 3 * 30 - 2 * 4;
    text('暂存', stX - 10, layout.stY + layout.stH / 2, 12, C.sub, 'right', '600');
    for (var b = 0; b < 3; b++) {
      var bx = stX + b * 34;
      roundRect(bx, layout.stY + 2, 30, layout.stH - 4, 8,
        b < game.storage.length ? 'rgba(255,146,72,0.16)' : 'rgba(255,255,255,0.05)',
        'rgba(255,255,255,0.13)');
      if (b < game.storage.length) {
        drawTilePuck(bx + 15, layout.stY + layout.stH / 2, 10, game.storage[b].type, { shadow: false });
      }
    }
  }

  function propState(k) {
    return k === 0 ? game.props.shuffle : k === 1 ? game.props.undo : game.props.out;
  }

  function drawProps() {
    var names = ['洗牌', '撤回', '移出三张'];
    var now = performance.now();
    // 无解时洗牌键金色呼吸：只点亮，不代点
    var lit = anim.dead && game.props.shuffle > 0 && game.status === 'play';
    var breath = 0.5 + 0.5 * Math.sin(now / 700 * Math.PI);
    for (var i = 0; i < 3; i++) {
      var b = layout.props[i];
      var left = propState(i);
      var used = left < 1;
      roundRect(b.x, b.y, b.w, b.h, 14,
        used ? 'rgba(255,255,255,0.04)' : 'rgba(255,255,255,0.09)',
        used ? 'rgba(255,255,255,0.06)' : C.line);
      if (i === 0 && lit) {
        ctx.save();
        ctx.shadowColor = 'rgba(255,203,96,0.80)';
        ctx.shadowBlur = 6 + 10 * breath;
        ctx.beginPath();
        D.roundRectPath(ctx, b.x, b.y, b.w, b.h, 14);
        ctx.lineWidth = 2.2;
        ctx.strokeStyle = 'rgba(255,206,104,' + (0.55 + 0.45 * breath).toFixed(2) + ')';
        ctx.stroke();
        ctx.restore();
      }
      var cx = b.x + 24, cy = b.y + b.h / 2;
      ctx.save();
      ctx.strokeStyle = used ? 'rgba(255,255,255,0.30)' : C.ink;
      ctx.fillStyle = used ? 'rgba(255,255,255,0.30)' : C.ink;
      ctx.lineWidth = 2;
      ctx.lineCap = 'round';
      if (i === 0) {
        // 洗牌：两根交错箭头
        ctx.beginPath(); ctx.moveTo(cx - 8, cy - 5); ctx.quadraticCurveTo(cx, cy - 10, cx + 8, cy - 5); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(cx - 8, cy + 5); ctx.quadraticCurveTo(cx, cy + 10, cx + 8, cy + 5); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(cx + 5, cy - 8); ctx.lineTo(cx + 9, cy - 5); ctx.lineTo(cx + 5, cy - 2); ctx.fill();
        ctx.beginPath(); ctx.moveTo(cx - 5, cy + 8); ctx.lineTo(cx - 9, cy + 5); ctx.lineTo(cx - 5, cy + 2); ctx.fill();
      } else if (i === 1) {
        // 撤回：回转箭头
        ctx.beginPath(); ctx.arc(cx, cy, 8, -Math.PI * 0.4, Math.PI * 1.1); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(cx - 9, cy - 7); ctx.lineTo(cx - 10, cy - 1); ctx.lineTo(cx - 4, cy - 3); ctx.closePath(); ctx.fill();
      } else {
        // 移出：箭头向上离开托盘
        ctx.beginPath(); ctx.moveTo(cx, cy + 8); ctx.lineTo(cx, cy - 6); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(cx - 5, cy - 2); ctx.lineTo(cx, cy - 8); ctx.lineTo(cx + 5, cy - 2); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(cx - 9, cy + 8); ctx.lineTo(cx + 9, cy + 8); ctx.stroke();
      }
      ctx.restore();

      text(names[i], b.x + 42, cy - 8, 14, used ? 'rgba(255,255,255,0.35)' : C.ink, 'left', '700');
      text(used ? '看视频 +1' : '×1', b.x + 42, cy + 10, 11,
        used ? 'rgba(255,255,255,0.30)' : C.sub, 'left', '500');
    }

    // 无解提示：飘在洗牌键上方（只提示，等玩家自己点）
    if (lit) {
      var b0 = layout.props[0];
      var hy = layout.trayY - 30 - Math.abs(Math.sin(now / 700 * Math.PI)) * 3;
      text('没路了，洗一下', b0.x + b0.w / 2, hy, 12,
        'rgba(255,214,120,' + (0.70 + 0.30 * breath).toFixed(2) + ')', 'center', '700');
    }
  }

  /* ---------------- 动画 ---------------- */

  function drawPops() {
    var now = performance.now();
    for (var i = anim.pops.length - 1; i >= 0; i--) {
      var p = anim.pops[i];
      var k = (now - p.t0) / 320;
      if (k >= 1) { anim.pops.splice(i, 1); continue; }
      var e = D.easeOutCubic(k);
      var r = 12 + e * 14;
      ctx.save();
      ctx.globalAlpha = (1 - k) * 0.9;
      ctx.beginPath();
      ctx.arc(p.x, p.y, r, 0, TAU);
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = 'rgba(255,214,120,0.95)';
      ctx.stroke();
      // 小星星
      ctx.fillStyle = 'rgba(255,236,180,0.95)';
      for (var s = 0; s < 4; s++) {
        var a = s * Math.PI / 2 + k * 1.2;
        ctx.beginPath();
        ctx.arc(p.x + Math.cos(a) * r, p.y + Math.sin(a) * r, 2, 0, TAU);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  function drawToast() {
    if (!anim.toast) return;
    var now = performance.now();
    if (now > anim.toast.until) { anim.toast = null; return; }
    var left = anim.toast.until - now;
    var a = Math.min(1, left / 250);
    ctx.save();
    ctx.globalAlpha = a;
    ctx.font = '600 13px ' + D.FONT;
    var tw = ctx.measureText(anim.toast.text).width + 28;
    var y = layout.propsY - 34;
    roundRect((W - tw) / 2, y, tw, 32, 16, 'rgba(20,13,40,0.94)', 'rgba(255,255,255,0.16)');
    text(anim.toast.text, W / 2, y + 16.5, 13, C.ink, 'center', '600');
    ctx.restore();
  }

  function toast(msg) {
    anim.toast = { text: msg, until: performance.now() + 1700 };
  }

  /* ---------------- 首次进关的 3 秒操作动图 ---------------- */

  var INTRO_KEY = 'mengchong_stack_intro1';
  var intro = { active: false, t0: 0, dur: 3000 };

  function introSeen() {
    try { return localStorage.getItem(INTRO_KEY) === '1'; } catch (e) { return true; }
  }
  function markIntroSeen() {
    try { localStorage.setItem(INTRO_KEY, '1'); } catch (e) {}
  }
  function maybeStartIntro() {
    if (level !== 0 || introSeen()) return;
    intro.active = true;
    intro.t0 = performance.now();
  }
  function endIntro() {
    if (!intro.active) return;
    intro.active = false;
    markIntroSeen();
  }

  function drawIntro(now) {
    var e = now - intro.t0;
    if (e >= intro.dur) { endIntro(); return; }

    ctx.save();
    ctx.fillStyle = 'rgba(6,3,16,0.74)';
    ctx.fillRect(0, 0, W, H);

    var cw = Math.min(W - 40, 344);
    var cx = (W - cw) / 2;
    var ch = Math.min(392, H - 80);
    var cy = (H - ch) / 2;
    roundRect(cx, cy, cw, ch, 24, 'rgba(24,17,48,0.97)', 'rgba(255,255,255,0.14)');
    text('3 秒看懂怎么玩', W / 2, cy + 36, 19, C.ink, 'center', '800');

    var r = 22;
    var topX = W / 2, topY = cy + 104;
    var b1x = W / 2 - 36, b1y = cy + 150;
    var b2x = W / 2 + 36, b2y = cy + 150;

    var gap2 = 4, slotH = 44;
    var slotY = cy + ch - 112;
    var sw = (cw - 36 - gap2 * 6) / 7;
    var sx0 = cx + 18;
    function slotC(i) { return { x: sx0 + i * (sw + gap2) + sw / 2, y: slotY + slotH / 2 }; }

    var phaseFill = e >= 2150;
    // 七格槽（第四段逐格变红）
    var filled = phaseFill ? Math.min(7, Math.floor((e - 2150) / 95) + 1) : 0;
    for (var i = 0; i < 7; i++) {
      var sx = sx0 + i * (sw + gap2);
      var hot = i < filled;
      roundRect(sx, slotY, sw, slotH, 8,
        hot ? 'rgba(255,74,96,0.26)' : 'rgba(255,255,255,0.05)',
        hot ? 'rgba(255,124,142,0.85)' : 'rgba(255,255,255,0.16)');
      if (hot && i >= 3) {
        // 红色小圆点示意「塞满的是不一样的牌」
        ctx.beginPath();
        ctx.arc(sx + sw / 2, slotY + slotH / 2, 8, 0, TAU);
        ctx.fillStyle = 'rgba(255,120,140,0.55)';
        ctx.fill();
      }
    }

    if (e < 1500) {
      // 第一段：手指点最上面那张；下面的两张是被压住的
      drawTilePuck(b1x, b1y, r, 1, { covered: true, alpha: 0.85 });
      drawTilePuck(b2x, b2y, r, 2, { covered: true, alpha: 0.85 });
      var flyK = e < 800 ? 0 : D.easeOutCubic(Math.min(1, (e - 800) / 320));
      var sc0 = slotC(0);
      var px2 = topX + (sc0.x - topX) * flyK;
      var py2 = topY + (sc0.y - topY) * flyK;
      drawTilePuck(px2, py2, r * (1 - 0.34 * flyK), 0, { shadow: flyK === 0 });
      if (e >= 1050) {
        var k1 = Math.min(1, (e - 1050) / 200);
        drawTilePuck(slotC(1).x, slotC(1).y, r * 0.66 * (0.72 + 0.28 * k1), 0, { shadow: false });
      }
      if (e >= 1220) {
        var k2 = Math.min(1, (e - 1220) / 200);
        drawTilePuck(slotC(2).x, slotC(2).y, r * 0.66 * (0.72 + 0.28 * k2), 0, { shadow: false });
      }
      if (e < 800) {
        var pk = 0.5 + 0.5 * Math.sin(e / 120);
        ctx.beginPath();
        ctx.arc(topX, topY, r + 10 + pk * 3, 0, TAU);
        ctx.strokeStyle = 'rgba(255,214,120,' + (0.55 + 0.35 * pk).toFixed(2) + ')';
        ctx.lineWidth = 2.5;
        ctx.stroke();
      }
    } else if (e < 2150) {
      // 第三段：三张同款在槽里闪金光，一起消掉
      var kk = Math.min(1, (e - 1500) / 280);
      var pop = e > 1900 ? Math.max(0, 1 - (e - 1900) / 250) : 1;
      for (var s = 0; s < 3; s++) {
        var sc3 = slotC(s);
        ctx.beginPath();
        ctx.arc(sc3.x, sc3.y, r * 0.78 + 5 * kk, 0, TAU);
        ctx.strokeStyle = 'rgba(255,214,120,' + (0.55 + 0.40 * kk).toFixed(2) + ')';
        ctx.lineWidth = 2;
        ctx.stroke();
        if (pop > 0) drawTilePuck(sc3.x, sc3.y - (1 - pop) * 12, r * 0.66 * pop, 0, { shadow: false, alpha: pop });
      }
    }

    var cap = e < 800 ? '① 点一张没被压住的牌'
      : e < 1500 ? '② 牌进下面的 7 格槽'
      : e < 2150 ? '③ 同款凑满 3 张自动消除'
      : '④ 槽塞满 7 张，本关失败';
    text(cap, W / 2, cy + 208, 15, C.ink, 'center', '700');
    text('灰掉的牌被压着，点不动', W / 2, cy + 234, 12, C.sub, 'center', '500');

    text('点任意处跳过', W / 2, cy + ch - 16, 12, 'rgba(185,175,217,0.85)', 'center', '500');
    ctx.restore();
  }

  /* ---------------- 面板 ---------------- */

  function ctaButton(id, label, x, y, w, h) {
    roundRect(x, y, w, h, 16, C.cta);
    text(label, x + w / 2, y + h / 2, 16, C.ctaInk, 'center', '700');
    panelBtns.push({ id: id, x: x, y: y, w: w, h: h });
  }

  function ghostButton(id, label, x, y, w, h) {
    roundRect(x, y, w, h, 16, 'rgba(255,255,255,0.09)', C.line);
    text(label, x + w / 2, y + h / 2, 15, C.ink, 'center', '600');
    panelBtns.push({ id: id, x: x, y: y, w: w, h: h });
  }

  function drawPanel() {
    panelBtns = [];
    ctx.save();
    ctx.fillStyle = 'rgba(6,3,16,0.62)';
    ctx.fillRect(0, 0, W, H);

    var cw = Math.min(W - 48, 360);
    var cx = (W - cw) / 2;

    if (panel === 'start') {
      var info = S.levelInfo(level);
      var ch = Math.min(388, H - 90);
      var cy = (H - ch) / 2;
      roundRect(cx, cy, cw, ch, 24, C.card, 'rgba(255,255,255,0.12)');
      text('叠叠消 · 试玩', W / 2, cy + 44, 22, C.ink, 'center', '800');
      text('第 ' + (level + 1) + ' 关 · ' + info.layers + ' 层 · ' + info.total + ' 张', W / 2, cy + 74, 13, C.sub, 'center', '500');

      var rules = [
        '点一张没被压住的牌，进底部 7 格槽',
        '同一种小动物凑满 3 张自动消除',
        '槽子塞满 7 张就本关失败',
        '洗牌 / 撤回 / 移出三张，各一次'
      ];
      for (var i = 0; i < rules.length; i++) {
        var ry = cy + 116 + i * 34;
        ctx.beginPath();
        ctx.arc(cx + 28, ry, 3, 0, TAU);
        ctx.fillStyle = C.cta;
        ctx.fill();
        text(rules[i], cx + 40, ry, 14, C.ink, 'left', '500');
      }
      text('试玩版：道具用完看短视频可再得一次（未接入）', W / 2, cy + 272, 12, C.sub, 'center', '500');
      ctaButton('go', '开始第 ' + (level + 1) + ' 关', cx + 24, cy + ch - 88, cw - 48, 52);
      text('小提示：灰掉的牌被上面的牌压着，点不动', W / 2, cy + ch - 16, 12, 'rgba(190,180,222,0.82)', 'center', '500');
    }

    if (panel === 'win') {
      var ch2 = 300;
      var cy2 = (H - ch2) / 2;
      roundRect(cx, cy2, cw, ch2, 24, C.card, 'rgba(255,255,255,0.12)');
      var title = level >= 9 ? '10 关全通！' : '第 ' + (level + 1) + ' 关 通关！';
      text(title, W / 2, cy2 + 52, 24, C.cta, 'center', '800');
      text('盘面 ' + game.total + ' 张全部消掉', W / 2, cy2 + 86, 13, C.sub, 'center', '500');
      ctaButton('next', level >= 9 ? '从第 1 关再玩' : '下一关', cx + 24, cy2 + 118, cw - 48, 52);
      ghostButton('again', '重玩本关', cx + 24, cy2 + 182, cw - 48, 46);
      text('道具还剩 ' + (game.props.shuffle + game.props.undo + game.props.out) + ' 次没用', W / 2, cy2 + 254, 11, C.sub, 'center', '500');
    }

    if (panel === 'lose') {
      var ch3 = 240;
      var cy3 = (H - ch3) / 2;
      roundRect(cx, cy3, cw, ch3, 24, C.card, 'rgba(255,255,255,0.12)');
      text('槽子满了', W / 2, cy3 + 56, 24, '#FF8A9B', 'center', '800');
      text('7 格全占上，本关重来', W / 2, cy3 + 90, 13, C.sub, 'center', '500');
      ctaButton('again', '再来一次', cx + 24, cy3 + 120, cw - 48, 52);
      ghostButton('levels', '选关', cx + 24, cy3 + 184, cw - 48, 40);
    }

    if (panel === 'levels') {
      var ch4 = Math.min(452, H - 60);
      var cy4 = (H - ch4) / 2;
      roundRect(cx, cy4, cw, ch4, 24, C.card, 'rgba(255,255,255,0.12)');
      text('选一关试试', W / 2, cy4 + 32, 18, C.ink, 'center', '800');
      var cols = 2, rows = 5;
      var chipW = (cw - 32 - 12) / cols;
      var chipH = 52;
      for (var li = 0; li < 10; li++) {
        var col = li % cols, row = Math.floor(li / cols);
        var bx = cx + 16 + col * (chipW + 12);
        var by = cy4 + 54 + row * (chipH + 8);
        var cur = li === level;
        roundRect(bx, by, chipW, chipH, 12,
          cur ? 'rgba(255,146,72,0.20)' : 'rgba(255,255,255,0.07)',
          cur ? C.cta : C.line);
        var info2 = S.levelInfo(li);
        text('第 ' + (li + 1) + ' 关', bx + 14, by + 20, 14, cur ? C.cta : C.ink, 'left', '700');
        text(info2.layers + ' 层 · ' + info2.total + ' 张', bx + 14, by + 41, 11, C.sub, 'left', '500');
        panelBtns.push({ id: 'lv' + li, x: bx, y: by, w: chipW, h: chipH });
      }
      ghostButton('close', '返回', cx + 24, cy4 + ch4 - 62, cw - 48, 44);
    }

    ctx.restore();
  }

  /* ---------------- 交互 ---------------- */

  function tileScreenPos(t) {
    return {
      x: view.ox + (t.gx + 0.5) * view.s,
      y: view.oy + (t.gy + 0.5) * view.s
    };
  }

  function tileAt(x, y) {
    // 命中圆和圆饼本体一致：圆心 py - r*0.085，半径 r
    var r = view.s * 0.5;
    var best = -1, bestLayer = -1, bestD = Infinity;
    for (var i = 0; i < game.tiles.length; i++) {
      var t = game.tiles[i];
      if (t.gone) continue;
      var p = tileScreenPos(t);
      var cx = p.x, cy = p.y - view.s * 0.085;
      var dx = x - cx, dy = y - cy;
      var d2 = dx * dx + dy * dy;
      if (d2 >= r * r) continue;
      if (t.layer > bestLayer || (t.layer === bestLayer && d2 < bestD)) {
        best = i; bestLayer = t.layer; bestD = d2;
      }
    }
    return best;
  }

  /** 每落一张牌判一次「剩余局面还能不能再凑三张」，无解就把洗牌键点亮 */
  function updateDeadlock() {
    if (!game || panel) return;
    if (game.status !== 'play') { anim.dead = false; return; }
    var was = anim.dead;
    anim.dead = !game.canStillTriple();
    if (anim.dead && !was) anim.deadAt = performance.now();
  }

  function pickTile(id) {
    if (!game || panel) return;
    var t = game.tiles[id];
    if (!t || t.gone) return;
    var before = game.tray.length;
    var res = game.pick(id);
    if (!res.ok) {
      if (res.reason === 'blocked') {
        anim.shakes[id] = performance.now();
        buzz(14);
        toast('这张被上面的牌压住了');
      }
      return;
    }
    buzz(8);
    anim.popIn[id] = performance.now();
    if (res.elim && res.elim.length) {
      buzz(20);
      for (var e = 0; e < res.elim.length; e++) {
        var pos = anim.lastTrayPos[res.elim[e].id];
        if (pos) anim.pops.push({ x: pos.x, y: pos.y, type: res.elim[e].type, t0: performance.now() });
      }
    }
    if (res.status === 'win') {
      anim.dead = false;
      panel = 'win';
      saveProgress(Math.min(9, Math.max(loadProgress(), level + (level < 9 ? 1 : 0))));
      buzz(30);
    } else if (res.status === 'lose') {
      anim.dead = false;
      panel = 'lose';
      buzz(60);
    } else {
      updateDeadlock();
    }
  }

  function useProp(k) {
    if (!game || panel) return;
    var res;
    if (k === 0) {
      res = game.shuffleTiles();
      if (res.ok) { toast('重新配种了，盘面仍然有解'); buzz(10); }
      else if (res.reason === 'used') toast('洗牌已经用过了：正式版看短视频可再得一次');
    } else if (k === 1) {
      res = game.undo();
      if (res.ok) { toast('撤回了上一张'); buzz(10); }
      else if (res.reason === 'used') toast('撤回已经用过了：正式版看短视频可再得一次');
      else if (res.reason === 'none') toast('还没有可以撤回的牌');
    } else {
      res = game.moveOut();
      if (res.ok) { toast('三张挪到暂存区了'); buzz(10); }
      else if (res.reason === 'used') toast('移出已经用过了：正式版看短视频可再得一次');
      else if (res.reason === 'empty') toast('槽里还没有牌');
      else if (res.reason === 'storageFull') toast('暂存区已经满了');
    }
    if (res && res.ok) {
      if (k === 0) anim.dead = false;   // 洗过牌，盘面重新有解
      else updateDeadlock();
    }
  }

  function reloadLevel(lv, seed) {
    level = Math.max(0, Math.min(9, lv));
    game = new S.Game(level, seed);
    anim.pops = [];
    anim.popIn = {};
    anim.shakes = {};
    anim.lastTrayPos = {};
    anim.dead = false;
    panel = null;
    fitBoard();
    maybeStartIntro();
  }

  function onTap(x, y) {
    if (intro.active) { endIntro(); return; }   // 动图可跳过
    if (panel) {
      for (var i = panelBtns.length - 1; i >= 0; i--) {
        var b = panelBtns[i];
        if (inRect(x, y, b)) {
          if (b.id === 'go' || b.id === 'close') {
            panel = null;
            if (b.id === 'go') maybeStartIntro();
          }
          else if (b.id === 'next') {
            if (level >= 9) reloadLevel(0);
            else reloadLevel(level + 1);
          } else if (b.id === 'again') reloadLevel(level);
          else if (b.id === 'levels') { panel = 'levels'; }
          else if (b.id.indexOf('lv') === 0) {
            reloadLevel(parseInt(b.id.slice(2), 10));
            saveProgress(level);
          }
          return;
        }
      }
      return;
    }

    if (inRect(x, y, layout.levelBtn)) { panel = 'levels'; return; }
    if (inRect(x, y, layout.restartBtn)) { reloadLevel(level); return; }

    for (var k = 0; k < 3; k++) {
      if (inRect(x, y, layout.props[k])) { useProp(k); return; }
    }

    var id = tileAt(x, y);
    if (id >= 0) pickTile(id);
  }

  cv.addEventListener('pointerdown', function (e) {
    e.preventDefault();
    var rect = cv.getBoundingClientRect();
    onTap(e.clientX - rect.left, e.clientY - rect.top);
  }, { passive: false });

  window.addEventListener('resize', resize);
  if (window.visualViewport) {
    window.visualViewport.addEventListener('resize', resize);
  }

  /* ---------------- 主循环 ---------------- */

  function frame(now) {
    anim.time = now / 1000;
    ctx.clearRect(0, 0, W, H);
    drawBackdrop(anim.time);
    drawHeader();
    drawBoard();
    drawTray();
    drawProps();
    drawPops();
    drawToast();
    if (panel) drawPanel();
    else if (intro.active) drawIntro(now);
    requestAnimationFrame(frame);
  }

  resize();
  requestAnimationFrame(frame);

  /* ---------------- 调试接口（自动化测试用） ---------------- */

  window.__dbg = {
    game: function () { return game; },
    level: function () { return level; },
    state: function () {
      return {
        level: level, panel: panel, status: game.status,
        tray: game.tray.map(function (it) { return it.type; }),
        storage: game.storage.map(function (it) { return it.type; }),
        left: game.tiles.filter(function (t) { return !t.gone; }).length,
        props: { shuffle: game.props.shuffle, undo: game.props.undo, out: game.props.out }
      };
    },
    free: function () { return game.freeTiles().map(function (t) { return t.id; }); },
    tileScreen: function (id) {
      var p = tileScreenPos(game.tiles[id]);
      return { x: p.x, y: p.y };
    },
    pick: function (id) { pickTile(id); },
    tap: function (x, y) { onTap(x, y); },
    view: function () { return { s: view.s, ox: view.ox, oy: view.oy, board: layout.board }; },
    panelButtons: function () { return panelBtns.slice(); },
    newGame: function (lv, seed) { reloadLevel(lv, seed); },
    version: function () { return VER; },
    dead: function () { return anim.dead; },
    canStill: function () { return game.canStillTriple(); },
    introState: function () { return { active: intro.active, seen: introSeen() }; },
    introReset: function () { try { localStorage.removeItem(INTRO_KEY); } catch (e) {} },
    introStart: function () { intro.active = false; maybeStartIntro(); return intro.active; },
    layout: function () { return { trayY: layout.trayY, trayX: layout.trayX, trayW: layout.trayW, props: layout.props.slice() }; }
  };
})();
