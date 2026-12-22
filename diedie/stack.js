/**
 * stack.js —— 叠加消除（羊了个羊式）纯逻辑
 * 不碰 DOM、不碰 canvas，浏览器和 Node 都能跑，方便做生成校验和回归测试。
 *
 * 规则：
 *  - 牌分层叠放；被上层牌压住的牌不可点（remaining > 0）。
 *  - 点一张牌进底部 7 格槽；槽里同种满 3 张自动消除。
 *  - 槽满 7 张且没有消除 = 本关失败。
 *  - 道具各一次：洗牌 / 撤回 / 移出三张（挪进 3 格暂存区，仍参与三张消除）。
 *  - 关卡生成时按「合法取牌顺序、每三张同一种」铺牌，生成后跑一次求解校验。
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.StackGame = factory();
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  var TYPES = 7;              // 对应 draw.js 的 TILE_ANIMALS
  var COLS = 7, ROWS = 6;     // 每层网格
  var TRAY_MAX = 7;
  var STORAGE_MAX = 3;

  // 每关：层数（每层张数）+ 本关用到的动物种类数；各关合计数都是 3 的倍数
  var LEVELS = [
    { layers: [8, 8, 8], types: 4 },                       // 1  3 层 24 张
    { layers: [10, 10, 10], types: 5 },                    // 2  3 层 30 张
    { layers: [9, 9, 9, 9], types: 5 },                    // 3  4 层 36 张
    { layers: [12, 11, 11, 11], types: 6 },                // 4  4 层 45 张
    { layers: [11, 10, 10, 10, 10], types: 6 },            // 5  5 层 51 张
    { layers: [12, 12, 12, 12, 12], types: 6 },            // 6  5 层 60 张
    { layers: [12, 12, 12, 12, 12, 12], types: 7 },        // 7  6 层 72 张
    { layers: [14, 14, 13, 14, 13, 13], types: 7 },        // 8  6 层 81 张
    { layers: [13, 13, 13, 13, 13, 13, 12], types: 7 },    // 9  7 层 90 张
    { layers: [13, 13, 13, 12, 12, 12, 12, 12], types: 7 } // 10 8 层 99 张
  ];

  function mulberry32(a) {
    return function () {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      var t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }

  function shuffle(arr, rng) {
    for (var i = arr.length - 1; i > 0; i--) {
      var j = Math.floor(rng() * (i + 1));
      var tmp = arr[i]; arr[i] = arr[j]; arr[j] = tmp;
    }
    return arr;
  }

  /**
   * 铺牌：底层在网格里随机取格子；往上每一层都压着下一层的半格偏移落牌
   * （上下左右错半格），所以上层真的压在牌身上，不是平铺。
   */
  function makeTiles(levelIdx, rng) {
    var spec = LEVELS[levelIdx];
    var tiles = [];
    var id = 0;
    var prev = null;
    var offs = [[0.5, 0.5], [0.5, -0.5], [-0.5, 0.5], [-0.5, -0.5], [0.5, 0], [0, 0.5]];

    for (var l = 0; l < spec.layers.length; l++) {
      var need = spec.layers[l];
      var cells = [];
      var used = {};

      if (l === 0) {
        // 底层收在中间一块矩形里，整堆才抱团，不会散成好几簇
        var all = [];
        for (var r0 = 1; r0 < ROWS - 1; r0++)
          for (var c0 = 1; c0 < COLS - 1; c0++) all.push([c0, r0]);
        shuffle(all, rng);
        for (var k0 = 0; k0 < need; k0++) {
          var c00 = all[k0 % all.length];
          cells.push([c00[0], c00[1]]);
          used[Math.round(c00[0] * 2) + ',' + Math.round(c00[1] * 2)] = 1;
        }
      } else {
        var parents = shuffle(prev.slice(), rng);
        var order = [];
        for (var pi = 0; pi < parents.length; pi++) order.push(pi);
        shuffle(order, rng);
        var tryIdx = 0;
        var freeOf_layer = function (nx, ny) {
          // 同层不能压叠：和本层已有的任何一张至少隔开一整格（某一轴）
          for (var ci = 0; ci < cells.length; ci++) {
            if (Math.abs(cells[ci][0] - nx) < 0.99 && Math.abs(cells[ci][1] - ny) < 0.99) return false;
          }
          return true;
        };
        while (cells.length < need && tryIdx < need * 30) {
          // 逐张随机换父牌和偏移方向，整堆重心不会系统性跑偏
          var pc = parents[order[tryIdx % order.length]];
          tryIdx++;
          var tried = shuffle([0, 1, 2, 3, 4, 5], rng);
          for (var oi = 0; oi < tried.length; oi++) {
            var nb = offs[tried[oi]];
            var nx = pc[0] + nb[0], ny = pc[1] + nb[1];
            if (nx < -0.01 || nx > COLS - 1 + 0.01 || ny < -0.01 || ny > ROWS - 1 + 0.01) continue;
            var kk = Math.round(nx * 2) + ',' + Math.round(ny * 2);
            if (used[kk] || !freeOf_layer(nx, ny)) continue;
            used[kk] = 1;
            cells.push([nx, ny]);
            break;
          }
        }
        // 兜底：还差牌就在半格网格上随机找个不叠的位置
        var guard = 0;
        while (cells.length < need && guard++ < 4000) {
          var hx = Math.floor(rng() * (COLS * 2 + 1)) / 2 - 0.5;
          var hy = Math.floor(rng() * (ROWS * 2 + 1)) / 2 - 0.5;
          if (hx < -0.01 || hx > COLS - 1 + 0.01 || hy < -0.01 || hy > ROWS - 1 + 0.01) continue;
          var hk = Math.round(hx * 2) + ',' + Math.round(hy * 2);
          if (used[hk] || !freeOf_layer(hx, hy)) continue;
          used[hk] = 1;
          cells.push([hx, hy]);
        }
      }

      for (var k = 0; k < need; k++) {
        tiles.push({
          id: id++, layer: l,
          gx: cells[k][0], gy: cells[k][1],
          type: 0, gone: false
        });
      }
      prev = cells;
    }
    return tiles;
  }

  /** 覆盖关系：a 被 b 压住 = b 层更高且两张牌矩形相交；覆盖关系天然成 DAG */
  function buildCover(tiles) {
    var n = tiles.length;
    var coverers = [], covers = [], remaining = new Int32Array(n);
    for (var i = 0; i < n; i++) { coverers.push([]); covers.push([]); }
    for (var a = 0; a < n; a++) {
      for (var b = 0; b < n; b++) {
        if (tiles[b].layer <= tiles[a].layer) continue;
        if (Math.abs(tiles[a].gx - tiles[b].gx) < 1 && Math.abs(tiles[a].gy - tiles[b].gy) < 1) {
          coverers[a].push(b);
          covers[b].push(a);
        }
      }
    }
    for (var i2 = 0; i2 < n; i2++) remaining[i2] = coverers[i2].length;
    return { coverers: coverers, covers: covers, remaining: remaining };
  }

  /** 随机取一条合法点牌顺序（任何时刻只点当前没被压住的牌） */
  function removalOrder(tiles, cov, rng) {
    var n = tiles.length;
    var remaining = new Int32Array(cov.remaining);
    var gone = new Uint8Array(n);
    var pool = [];
    for (var i = 0; i < n; i++) if (remaining[i] === 0) pool.push(i);
    var order = [];
    while (pool.length) {
      var k = Math.floor(rng() * pool.length);
      var id = pool[k];
      pool[k] = pool[pool.length - 1]; pool.pop();
      if (gone[id]) continue;
      gone[id] = 1; order.push(id);
      var cs = cov.covers[id];
      for (var j = 0; j < cs.length; j++) {
        var cid = cs[j];
        if (!gone[cid] && --remaining[cid] === 0) pool.push(cid);
      }
    }
    return order;
  }

  /** 沿取牌顺序每三张发同一种动物 —— 这条顺序本身就是一条通关解 */
  function assignTypes(tiles, order, typesCount, rng) {
    var groups = Math.floor(order.length / 3);
    var list = [];
    for (var g = 0; g < groups; g++) list.push(g % typesCount);
    shuffle(list, rng);
    for (var g2 = 0; g2 < groups; g2++) {
      var t = list[g2];
      for (var m = 0; m < 3; m++) tiles[order[g2 * 3 + m]].type = t;
    }
  }

  /**
   * 对局回放校验：沿给定顺序逐张点，用真实槽位规则跑一遍。
   * 顺序非法（点了被压住的牌）、槽满、或结束时槽没空，都算不通过。
   * partial：开局槽里已有的每种张数（洗牌校验用）。
   */
  function verifyPlay(tiles, order, partial) {
    var n = tiles.length;
    var gone = new Uint8Array(n);
    var remaining = new Int32Array(n);
    var i, j;
    for (i = 0; i < n; i++) gone[i] = tiles[i].gone ? 1 : 0;
    // 覆盖数：朴素 O(n^2) 重算（生成阶段 n ≤ 99，够用）
    for (i = 0; i < n; i++) {
      if (gone[i]) continue;
      var cnt = 0;
      for (j = 0; j < n; j++) {
        if (gone[j] || j === i) continue;
        if (tiles[j].layer > tiles[i].layer &&
            Math.abs(tiles[j].gx - tiles[i].gx) < 1 &&
            Math.abs(tiles[j].gy - tiles[i].gy) < 1) cnt++;
      }
      remaining[i] = cnt;
    }

    var trayCount = new Int32Array(TYPES);
    var trayTotal = 0;
    if (partial) {
      for (i = 0; i < TYPES; i++) { trayCount[i] = partial[i] | 0; trayTotal += trayCount[i]; }
    }

    for (var k = 0; k < order.length; k++) {
      var id = order[k];
      if (id < 0 || id >= n || gone[id]) return { ok: false, reason: 'badOrder', at: k };
      if (remaining[id] > 0) return { ok: false, reason: 'blocked', at: k };
      gone[id] = 1;
      for (j = 0; j < n; j++) {
        if (gone[j] || j === id) continue;
        if (tiles[id].layer > tiles[j].layer &&
            Math.abs(tiles[id].gx - tiles[j].gx) < 1 &&
            Math.abs(tiles[id].gy - tiles[j].gy) < 1) remaining[j]--;
      }
      var t = tiles[id].type;
      var c = trayCount[t];
      if (c === 2) { trayCount[t] = 0; trayTotal -= 2; }
      else { trayCount[t] = c + 1; trayTotal += 1; }
      if (trayTotal >= TRAY_MAX) return { ok: false, reason: 'overflow', at: k };
    }
    for (i = 0; i < n; i++) if (!gone[i]) return { ok: false, reason: 'incomplete', at: order.length };
    for (i = 0; i < TYPES; i++) if (trayCount[i]) return { ok: false, reason: 'leftover', at: order.length };
    return { ok: true, at: order.length };
  }

  /**
   * 贪心求解器：一次“像人一样打”的试走 —— 能凑三张必凑，能凑对大概率凑，
   * 否则点一张新的；走成死路就重开。多次重开里任意一次通关即证明有解。
   */
  function playout(tiles, cov, rng, partial) {
    var n = tiles.length;
    var remaining = new Int32Array(cov.remaining);
    var gone = new Uint8Array(n);
    var i;
    for (i = 0; i < n; i++) gone[i] = tiles[i].gone ? 1 : 0;
    var free = [], inFree = new Uint8Array(n);
    for (i = 0; i < n; i++) {
      if (gone[i]) continue;
      var cnt = 0;
      for (var j = 0; j < cov.coverers[i].length; j++)
        if (!gone[cov.coverers[i][j]]) cnt++;
      remaining[i] = cnt;
      if (cnt === 0) { free.push(i); inFree[i] = 1; }
    }
    var trayCount = new Int32Array(TYPES);
    var trayTotal = 0;
    if (partial) for (i = 0; i < TYPES; i++) { trayCount[i] = partial[i] | 0; trayTotal += trayCount[i]; }
    var order = [];
    var target = 0;
    for (i = 0; i < n; i++) if (!gone[i]) target++;

    function removeFree(id) {
      for (var q = 0; q < free.length; q++) if (free[q] === id) {
        free[q] = free[free.length - 1]; free.pop(); inFree[id] = 0; return;
      }
    }

    while (order.length < target) {
      if (!free.length) return null;
      var pickPos = -1, q2;
      // 1) 能凑满三张的，必点
      for (q2 = 0; q2 < free.length; q2++) {
        if (trayCount[tiles[free[q2]].type] === 2) { pickPos = q2; break; }
      }
      // 2) 能凑对的，八成点
      if (pickPos < 0 && trayTotal < TRAY_MAX - 1) {
        var ones = [];
        for (q2 = 0; q2 < free.length; q2++) {
          if (trayCount[tiles[free[q2]].type] === 1) ones.push(q2);
        }
        if (ones.length && rng() < 0.8) pickPos = ones[Math.floor(rng() * ones.length)];
      }
      // 3) 点一张新的（槽里至少还要留一格）
      if (pickPos < 0) {
        if (trayTotal >= TRAY_MAX - 1) return null;
        var zeros = [];
        for (q2 = 0; q2 < free.length; q2++) {
          if (trayCount[tiles[free[q2]].type] === 0) zeros.push(q2);
        }
        if (!zeros.length) return null;
        pickPos = zeros[Math.floor(rng() * zeros.length)];
      }
      var id = free[pickPos];
      var t = tiles[id].type;
      var c = trayCount[t];
      // 凑满三张：连新点的一张共 3 张一起消掉，槽里净减 2；否则 +1
      var newTotal = c === 2 ? trayTotal - 2 : trayTotal + 1;
      if (newTotal >= TRAY_MAX) return null;
      gone[id] = 1; order.push(id);
      removeFree(id);
      var covs = cov.covers[id];
      for (var m = 0; m < covs.length; m++) {
        var cid = covs[m];
        if (!gone[cid] && --remaining[cid] === 0 && !inFree[cid]) { free.push(cid); inFree[cid] = 1; }
      }
      trayCount[t] = c === 2 ? 0 : c + 1;
      trayTotal = newTotal;
    }
    return order;
  }

  /** 多次重开的贪心求解：任意一次打通即视为“独立复核通过” */
  function solveGreedy(tiles, cov, opts) {
    opts = opts || {};
    var attempts = opts.attempts || 200;
    var rng = mulberry32(opts.seed == null ? 1234567 : opts.seed);
    for (var a = 0; a < attempts; a++) {
      var order = playout(tiles, cov, rng, opts.partial);
      if (order) return { ok: true, order: order, attempts: a + 1 };
    }
    return { ok: false, order: null, attempts: attempts };
  }

  function Game(levelIdx, seed) {
    this.level = Math.max(0, Math.min(LEVELS.length - 1, levelIdx | 0));
    this.seed = seed == null ? ((Date.now() ^ (this.level * 2654435761)) >>> 0) : (seed >>> 0);
    this.reset();
  }

  Game.prototype.reset = function () {
    var built = null;
    for (var tries = 1; tries <= 8 && !built; tries++) {
      var rng = mulberry32(this.seed);
      var tiles = makeTiles(this.level, rng);
      var cov = buildCover(tiles);
      var order = removalOrder(tiles, cov, rng);
      assignTypes(tiles, order, LEVELS[this.level].types, rng);
      // 校验一：沿这条「三张一组」的顺序用真实槽位规则整局回放
      var chk = verifyPlay(tiles, order, null);
      // 校验二：独立贪心求解器，重开若干次找一条别的解（找不到不算失败，算出过就是独立证明）
      var gchk = { ok: false, attempts: 0 };
      if (chk.ok) gchk = solveGreedy(tiles, cov, { attempts: 120, seed: 7331 + tries * 97 });
      if (chk.ok) built = { tiles: tiles, cov: cov, order: order, check: chk, gcheck: gchk, tries: tries };
      else this.seed = (this.seed * 1664525 + 1013904223) >>> 0;
    }
    if (!built) throw new Error('关卡生成失败：求解校验不通过');
    this.tiles = built.tiles;
    this.coverers = built.cov.coverers;
    this.covers = built.cov.covers;
    this.remaining = built.cov.remaining;
    this.total = this.tiles.length;
    this.tray = [];
    this.storage = [];
    this.history = [];
    this.props = { shuffle: 1, undo: 1, out: 1 };
    this.status = 'play';
    this.cleared = 0;
    this.genTries = built.tries;
    this.solution = built.order;
    this.checkPlay = built.check;
    this.indepOk = built.gcheck.ok;
    this.indepAttempts = built.gcheck.attempts;
  };

  Game.prototype.newDeal = function () {
    this.seed = ((Date.now() ^ (Math.random() * 0xffffffff)) >>> 0);
    this.reset();
  };

  Game.prototype.freeTiles = function () {
    var out = [];
    for (var i = 0; i < this.tiles.length; i++)
      if (!this.tiles[i].gone && this.remaining[i] === 0) out.push(this.tiles[i]);
    return out;
  };

  Game.prototype.recompute = function () {
    for (var i = 0; i < this.tiles.length; i++) {
      var cnt = 0;
      if (!this.tiles[i].gone) {
        var covs = this.coverers[i];
        for (var j = 0; j < covs.length; j++)
          if (!this.tiles[covs[j]].gone) cnt++;
      }
      this.remaining[i] = cnt;
    }
  };

  Game.prototype.trayOfType = function (t) {
    var c = 0;
    for (var i = 0; i < this.tray.length; i++) if (this.tray[i].type === t) c++;
    for (var j = 0; j < this.storage.length; j++) if (this.storage[j].type === t) c++;
    return c;
  };

  Game.prototype.pick = function (id) {
    if (this.status !== 'play') return { ok: false, reason: 'over' };
    var tile = this.tiles[id];
    if (!tile || tile.gone) return { ok: false, reason: 'gone' };
    if (this.remaining[id] > 0) return { ok: false, reason: 'blocked' };

    var rec = { tile: id, elim: [] };
    tile.gone = true;
    for (var j = 0; j < this.covers[id].length; j++) {
      var c = this.covers[id][j];
      if (!this.tiles[c].gone) this.remaining[c]--;
    }

    // 槽里同种挨在一起（和羊了个羊一致）
    var type = tile.type;
    var idx = -1;
    for (var i = this.tray.length - 1; i >= 0; i--)
      if (this.tray[i].type === type) { idx = i; break; }
    var item = { id: tile.id, type: type };
    if (idx >= 0) this.tray.splice(idx + 1, 0, item);
    else this.tray.push(item);

    // 三张消除（暂存区一起算）
    var same = [];
    var a;
    for (a = 0; a < this.tray.length; a++)
      if (this.tray[a].type === type) same.push({ where: 'tray', item: this.tray[a] });
    for (a = 0; a < this.storage.length; a++)
      if (this.storage[a].type === type) same.push({ where: 'storage', item: this.storage[a] });
    if (same.length >= 3) {
      for (var s = 0; s < 3; s++) {
        var e = same[s];
        var arr = e.where === 'tray' ? this.tray : this.storage;
        var k = arr.indexOf(e.item);
        if (k >= 0) arr.splice(k, 1);
        rec.elim.push({ where: e.where, id: e.item.id, type: e.item.type });
      }
      this.cleared += 3;
    }

    this.history.push(rec);

    if (this.tray.length >= TRAY_MAX) this.status = 'lose';
    else if (this.tray.length === 0 && this.storage.length === 0 && this.allGone())
      this.status = 'win';
    return { ok: true, elim: rec.elim, status: this.status };
  };

  Game.prototype.allGone = function () {
    for (var i = 0; i < this.tiles.length; i++) if (!this.tiles[i].gone) return false;
    return true;
  };

  Game.prototype.undo = function () {
    if (this.status !== 'play') return { ok: false, reason: 'over' };
    if (this.props.undo < 1) return { ok: false, reason: 'used' };
    if (!this.history.length) return { ok: false, reason: 'none' };
    var rec = this.history.pop();
    var tile = this.tiles[rec.tile];
    for (var i = 0; i < this.tray.length; i++)
      if (this.tray[i].id === rec.tile) { this.tray.splice(i, 1); break; }
    for (var e = 0; e < rec.elim.length; e++)
      this.tray.push({ id: rec.elim[e].id, type: rec.elim[e].type });
    tile.gone = false;
    this.recompute();
    this.cleared -= rec.elim.length;
    this.props.undo--;
    return { ok: true };
  };

  Game.prototype.moveOut = function () {
    if (this.status !== 'play') return { ok: false, reason: 'over' };
    if (this.props.out < 1) return { ok: false, reason: 'used' };
    if (!this.tray.length) return { ok: false, reason: 'empty' };
    var room = STORAGE_MAX - this.storage.length;
    if (room <= 0) return { ok: false, reason: 'storageFull' };
    this.props.out--;
    var n = Math.min(3, this.tray.length, room);
    var moved = this.tray.splice(this.tray.length - n, n);
    for (var i = 0; i < moved.length; i++) this.storage.push(moved[i]);
    return { ok: true, moved: moved };
  };

  /**
   * 无解判定（只读，不改任何状态）：用现有的 remaining / coverers 做有界搜索，
   * 问「在槽溢出之前，还能不能再凑出三张同款」。
   * 返回 false 表示按现在这个局面怎么点都凑不成三张 —— 该洗牌了。
   * 搜索上限 budget，搜不完一律按「还有解」处理：宁可少提示，也不乱提示。
   * 只把「点牌 → 进槽」走一遍，消除规则和三张判定一个字没改。
   */
  Game.prototype.canStillTriple = function (budget) {
    if (this.status !== 'play') return true;
    budget = budget || 4000;

    var self = this;
    var n = this.tiles.length;
    var i, q;
    // 每种牌「槽 + 暂存区」里的张数：已经 2 张的，再点一张同款就消
    var cnt = new Int32Array(TYPES);
    for (i = 0; i < this.tray.length; i++) cnt[this.tray[i].type]++;
    for (i = 0; i < this.storage.length; i++) cnt[this.storage[i].type]++;
    var trayLen = this.tray.length;

    // 搜索用的局部棋盘（回溯时还原）
    var rem = new Int32Array(n);
    var gone = new Uint8Array(n);
    for (i = 0; i < n; i++) {
      gone[i] = this.tiles[i].gone ? 1 : 0;
      if (!gone[i]) rem[i] = this.remaining[i];
    }

    var nodes = 0;
    var seen = Object.create(null);
    var picked = [];

    function dfs() {
      if (++nodes > budget) return true;   // 搜不完：当作还有解
      var key = picked.join(',');
      if (seen[key]) return false;         // 局面只由「已点走的牌」决定
      seen[key] = 1;

      // 1) 摆在桌面上的自由牌里，有一张下去就凑满三张 → 还有路
      for (q = 0; q < n; q++) {
        if (gone[q] || rem[q] > 0) continue;
        if (cnt[self.tiles[q].type] >= 2) return true;
      }
      // 2) 槽已经 6 张：再点一张非消除牌就是输，判定无路
      if (trayLen >= TRAY_MAX - 1) return false;

      // 3) 逐张试着点：先把「槽里有 1 张」的凑成 2 张，再点新种类
      var cand = [];
      for (q = 0; q < n; q++) {
        if (gone[q] || rem[q] > 0) continue;
        if (cnt[self.tiles[q].type] >= 2) continue;   // 满三张上面已返回
        cand.push(q);
      }
      cand.sort(function (a, b) { return cnt[self.tiles[b].type] - cnt[self.tiles[a].type]; });
      for (var c = 0; c < cand.length; c++) {
        var id = cand[c];
        var ty = self.tiles[id].type;
        gone[id] = 1;
        rem[id] = 0;
        picked.push(id);
        var covs = self.covers[id];
        var m;
        for (m = 0; m < covs.length; m++) if (!gone[covs[m]]) rem[covs[m]]--;
        cnt[ty]++;
        trayLen++;
        var ok = dfs();
        cnt[ty]--;
        trayLen--;
        picked.pop();
        for (m = 0; m < covs.length; m++) if (!gone[covs[m]]) rem[covs[m]]++;
        gone[id] = 0;
        if (ok) return true;
      }
      return false;
    }

    return dfs();
  };

  /** 洗牌：只把「还在桌上」的牌重新发种，按当前棋盘重算一条合法顺序，保证洗后仍有解 */
  Game.prototype.shuffleTiles = function () {
    if (this.status !== 'play') return { ok: false, reason: 'over' };
    if (this.props.shuffle < 1) return { ok: false, reason: 'used' };
    this.props.shuffle--;

    var rest = [];
    var i;
    for (i = 0; i < this.tiles.length; i++) if (!this.tiles[i].gone) rest.push(i);

    var partial = new Int32Array(TYPES);
    for (i = 0; i < this.tray.length; i++) partial[this.tray[i].type]++;
    for (i = 0; i < this.storage.length; i++) partial[this.storage[i].type]++;

    var rng = mulberry32((this.seed ^ 0x9E3779B9 ^ (Date.now() & 0xffff)) >>> 0);
    var order = removalOrderRemaining(this.tiles, this.coverers, this.covers, rng);

    var seq = [];
    var t, m;
    for (t = 0; t < TYPES; t++) {
      var need = partial[t] ? 3 - partial[t] : 0;
      for (m = 0; m < need; m++) seq.push(t);
    }
    var restCount = order.length;
    if ((restCount - seq.length) % 3 !== 0 || restCount < seq.length)
      return { ok: false, reason: 'bad' };
    var groups = (restCount - seq.length) / 3;
    var pool = [];
    for (var g = 0; g < groups; g++) pool.push(g % LEVELS[this.level].types);
    shuffle(pool, rng);
    for (var g2 = 0; g2 < groups; g2++) { seq.push(pool[g2], pool[g2], pool[g2]); }

    for (var k = 0; k < order.length; k++) this.tiles[order[k]].type = seq[k];

    // 校验一：沿新顺序带当前槽位回放整局
    var chk = verifyPlay(this.tiles, order, partial);
    // 校验二：在剩余盘面上独立贪心求解一次
    var sub = [], map = [];
    for (i = 0; i < this.tiles.length; i++) {
      if (this.tiles[i].gone) continue;
      map.push(i);
      sub.push({
        id: sub.length, layer: this.tiles[i].layer,
        gx: this.tiles[i].gx, gy: this.tiles[i].gy,
        type: this.tiles[i].type, gone: false
      });
    }
    var cov2 = buildCover(sub);
    var gchk = solveGreedy(sub, cov2, { attempts: 80, seed: 4099, partial: partial });
    this.solution = order;
    return { ok: true, verified: chk.ok, independent: gchk.ok, attempts: gchk.attempts };
  };

  function removalOrderRemaining(tiles, coverers, covers, rng) {
    var n = tiles.length;
    var remaining = new Int32Array(n);
    var gone = new Uint8Array(n);
    var pool = [];
    var i, j;
    for (i = 0; i < n; i++) gone[i] = tiles[i].gone ? 1 : 0;
    for (i = 0; i < n; i++) {
      if (gone[i]) { remaining[i] = 0; continue; }
      var c = 0, cs = coverers[i];
      for (j = 0; j < cs.length; j++) if (!gone[cs[j]]) c++;
      remaining[i] = c;
      if (c === 0) pool.push(i);
    }
    var order = [];
    while (pool.length) {
      var k = Math.floor(rng() * pool.length);
      var id = pool[k];
      pool[k] = pool[pool.length - 1]; pool.pop();
      if (gone[id]) continue;
      gone[id] = 1; order.push(id);
      var covs = covers[id];
      for (var m2 = 0; m2 < covs.length; m2++) {
        var cid = covs[m2];
        if (!gone[cid] && --remaining[cid] === 0) pool.push(cid);
      }
    }
    return order;
  }

  return {
    TYPES: TYPES,
    TRAY_MAX: TRAY_MAX,
    STORAGE_MAX: STORAGE_MAX,
    LEVELS: LEVELS,
    Game: Game,
    verifyPlay: verifyPlay,
    solveGreedy: solveGreedy,
    playout: playout,
    buildCover: buildCover,
    makeTiles: makeTiles,
    removalOrder: removalOrder,
    mulberry32: mulberry32,
    levelInfo: function (i) {
      var s = LEVELS[i];
      var total = 0;
      for (var k = 0; k < s.layers.length; k++) total += s.layers[k];
      return { layers: s.layers.length, total: total, types: s.types };
    }
  };
});
