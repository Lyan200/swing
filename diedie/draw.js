/**
 * draw.js —— 公共绘图工具
 * 果冻 / 星星 / 小动物 / 家具 / 关卡地图，全部用 Canvas 路径画，不依赖任何图片资源
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.GameDraw = factory();
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  var TAU = Math.PI * 2;
  var FONT = '-apple-system, BlinkMacSystemFont, "PingFang SC", "Helvetica Neue", sans-serif';

  // 七种果冻：颜色 + 形状，形状不重复，色盲也能分辨
  var PALETTE = [
    { light: '#FFB6C1', base: '#FF5D73', dark: '#C22B46' }, // 0 圆
    { light: '#B6EBFF', base: '#43C6F5', dark: '#1B7FB0' }, // 1 方
    { light: '#FFEFB8', base: '#FFC93C', dark: '#C99A1E' }, // 2 星
    { light: '#B9F8DA', base: '#4FE0A0', dark: '#1E9E6A' }, // 3 菱
    { light: '#DCCFFF', base: '#A98BFF', dark: '#6B45C9' }, // 4 六边
    { light: '#FFD6B4', base: '#FF9248', dark: '#C4651F' }, // 5 心
    { light: '#FFC6F4', base: '#E86BE0', dark: '#A32C9E' }  // 6 三角
  ];

  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function easeOutCubic(t) { return 1 - Math.pow(1 - t, 3); }
  function easeInOutQuad(t) { return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; }
  function easeOutBack(t) {
    var c1 = 1.70158, c3 = c1 + 1;
    return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
  }

  /* ---------------- 基础路径 ---------------- */

  function roundRectPath(ctx, x, y, w, h, r) {
    if (w < 0) { x += w; w = -w; }
    if (h < 0) { y += h; h = -h; }
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.arcTo(x + w, y, x + w, y + r, r);
    ctx.lineTo(x + w, y + h - r);
    ctx.arcTo(x + w, y + h, x + w - r, y + h, r);
    ctx.lineTo(x + r, y + h);
    ctx.arcTo(x, y + h, x, y + h - r, r);
    ctx.lineTo(x, y + r);
    ctx.arcTo(x, y, x + r, y, r);
    ctx.closePath();
  }

  /** 以原点为中心画果冻轮廓 */
  function shapePath(ctx, type, r) {
    var i, a, x, y, s;
    var k = type % PALETTE.length;
    ctx.beginPath();
    switch (k) {
      case 0:
        ctx.arc(0, 0, r, 0, TAU);
        break;
      case 1:
        roundRectPath(ctx, -r * 0.88, -r * 0.88, r * 1.76, r * 1.76, r * 0.5);
        break;
      case 2:
        for (i = 0; i < 10; i++) {
          var rad = (i % 2 === 0) ? r * 1.12 : r * 0.48;
          a = -Math.PI / 2 + (i * Math.PI) / 5;
          x = Math.cos(a) * rad;
          y = Math.sin(a) * rad;
          if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        break;
      case 3:
        s = r * 1.15;
        ctx.moveTo(0, -s);
        ctx.lineTo(s * 0.82, 0);
        ctx.lineTo(0, s);
        ctx.lineTo(-s * 0.82, 0);
        break;
      case 4:
        for (i = 0; i < 6; i++) {
          a = -Math.PI / 2 + (i * TAU) / 6;
          x = Math.cos(a) * r;
          y = Math.sin(a) * r;
          if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        break;
      case 5:
        s = r * 1.02;
        ctx.moveTo(0, s * 0.86);
        ctx.bezierCurveTo(-s * 1.24, -s * 0.12, -s * 0.6, -s * 1.06, 0, -s * 0.4);
        ctx.bezierCurveTo(s * 0.6, -s * 1.06, s * 1.24, -s * 0.12, 0, s * 0.86);
        break;
      default:
        s = r * 1.14;
        ctx.moveTo(0, -s);
        ctx.lineTo(s * 0.92, s * 0.72);
        ctx.lineTo(-s * 0.92, s * 0.72);
        break;
    }
    ctx.closePath();
  }

  function circleFill(ctx, x, y, r, fill) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    ctx.fillStyle = fill;
    ctx.fill();
  }

  function ellipseFill(ctx, x, y, rx, ry, fill) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(1, ry / rx);
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, TAU);
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.restore();
  }

  function triFill(ctx, pts, fill) {
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    ctx.lineTo(pts[1][0], pts[1][1]);
    ctx.lineTo(pts[2][0], pts[2][1]);
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
  }

  /* ---------------- 果冻 ---------------- */

  function drawCandy(ctx, type, x, y, r, alpha) {
    var pal = PALETTE[type % PALETTE.length];
    ctx.save();
    if (alpha != null) ctx.globalAlpha *= alpha;
    ctx.translate(x, y);

    shapePath(ctx, type, r);
    ctx.fillStyle = 'rgba(8,3,24,0.25)';
    ctx.save();
    ctx.translate(0, r * 0.08);
    ctx.fill();
    ctx.restore();

    ctx.save();
    shapePath(ctx, type, r);
    ctx.clip();
    var lg = ctx.createLinearGradient(0, -r, 0, r);
    lg.addColorStop(0, pal.light);
    lg.addColorStop(0.42, pal.base);
    lg.addColorStop(1, pal.dark);
    ctx.fillStyle = lg;
    ctx.fillRect(-r * 1.3, -r * 1.3, r * 2.6, r * 2.6);

    ctx.beginPath();
    ctx.save();
    ctx.translate(-r * 0.2, -r * 0.4);
    ctx.rotate(-0.5);
    ctx.scale(1, 0.55);
    ctx.arc(0, 0, r * 0.5, 0, TAU);
    ctx.restore();
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.fill();
    ctx.restore();

    shapePath(ctx, type, r);
    ctx.lineWidth = Math.max(1, r * 0.09);
    ctx.strokeStyle = 'rgba(255,255,255,0.42)';
    ctx.stroke();

    ctx.restore();
  }

  /* ---------------- 星星 ---------------- */

  function starPath(ctx, cx, cy, r) {
    ctx.beginPath();
    for (var i = 0; i < 10; i++) {
      var rad = (i % 2 === 0) ? r : r * 0.46;
      var a = -Math.PI / 2 + (i * Math.PI) / 5;
      var x = cx + Math.cos(a) * rad;
      var y = cy + Math.sin(a) * rad;
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.closePath();
  }

  function drawStar(ctx, cx, cy, r, filled, color, alpha) {
    ctx.save();
    if (alpha != null) ctx.globalAlpha *= alpha;
    starPath(ctx, cx, cy, r);
    if (filled) {
      var g = ctx.createLinearGradient(cx, cy - r, cx, cy + r);
      g.addColorStop(0, color || '#FFECC0');
      g.addColorStop(1, color || '#FFB41F');
      ctx.fillStyle = g;
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.55)';
      ctx.lineWidth = Math.max(1, r * 0.09);
      ctx.stroke();
    } else {
      ctx.fillStyle = 'rgba(255,255,255,0.10)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.28)';
      ctx.lineWidth = Math.max(1, r * 0.09);
      ctx.stroke();
    }
    ctx.restore();
  }

  /* ---------------- 小动物 ---------------- */

  var ANIMAL_LOOK = {
    turtle: { fur: '#74D9A4', fur2: '#42A87A', light: '#D6F6E6', ear: 'turtle' },
    fox: { fur: '#FFA24C', fur2: '#E8792B', light: '#FFE7CF', ear: 'fox' },
    seal: { fur: '#9FB6D4', fur2: '#7A93B8', light: '#E4EDF9', ear: 'seal' },
    sheep: { fur: '#F7F1E6', fur2: '#D9CDB8', light: '#FFF6EA', ear: 'sheep' },
    frog: { fur: '#7FD96B', fur2: '#4FAE45', light: '#D8F7C9', ear: 'frog' },
    deer: { fur: '#D9A06A', fur2: '#B47A46', light: '#F6E3D0', ear: 'deer' },
    monkey: { fur: '#B98055', fur2: '#8F5F3B', light: '#E8C4A0', ear: 'monkey' },
    penguin: { fur: '#2E3A54', fur2: '#1E2739', light: '#FFFFFF', ear: 'penguin' },
    panda: { fur: '#FFFFFF', fur2: '#E7E2DA', light: '#FFFFFF', ear: 'panda' },
    rabbit: { fur: '#FBF7F2', fur2: '#E2D9CE', light: '#FFFFFF', ear: 'rabbit' }
  };

  /** kind 见 ANIMAL_LOOK；r 为头的半径 */
  /* ---------------- 物种特征 ----------------
     200 只小动物按名字分了物种（levels.js 的 speciesFor），
     这里给每个物种画上认得出的剪影和细节：
     螃蟹的大钳子、海星五个角、海螺的螺旋壳、海龟的壳纹、鱼鳍、鲸尾……
     深海无脊椎动物和鱼不画耳朵，剪影才立得住；毛茸茸的还是原来那套。 */
  var NO_EAR = {
    crab: 1, star: 1, urchin: 1, shell: 1, snail: 1, jelly: 1, octopus: 1,
    whale: 1, shark: 1, ray: 1, fish: 1, shrimp: 1
  };

  function strokeCol() { return 'rgba(42,32,54,0.42)'; }

  /** 五个角的海星身子（代替圆脑袋） */
  function drawStarBody(ctx, r, L) {
    var i, a, rad;
    ctx.beginPath();
    for (i = 0; i < 10; i++) {
      rad = (i % 2 === 0) ? r * 1.16 : r * 0.54;
      a = -Math.PI / 2 + i * Math.PI / 5;
      if (i === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
      else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
    }
    ctx.closePath();
    ctx.fillStyle = L.fur;
    ctx.fill();
    ctx.strokeStyle = L.fur2;
    ctx.lineWidth = Math.max(1.2, r * 0.07);
    ctx.lineJoin = 'round';
    ctx.stroke();
    for (i = 0; i < 5; i++) {
      a = -Math.PI / 2 + i * TAU / 5;
      circleFill(ctx, Math.cos(a) * r * 0.84, Math.sin(a) * r * 0.84, Math.max(1, r * 0.045), 'rgba(255,255,255,0.55)');
    }
  }

  /* ---------------- 脸型 ----------------
     以前所有小动物都是同一个正圆脑袋，200 只站在一起只靠耳朵和颜色区分。
     这里按物种给 9 种脸型：圆 / 蛋 / 方 / 长 / 扁 / 梨 / 尖 / 拱 / 横；同物种里
     再按名字错开三成换个近邻脸型，看上去像同一家但不是一个模子倒出来的。
     所有脸型的最大半径都在 1.0～1.08r，五官位置不用改。 */
  function headShapeFor(sp, ear, kind) {
    var base;
    if (sp === 'star') return 'star';
    if (sp === 'jelly') base = 'dome';
    else if (sp === 'urchin') base = 'round';
    else if (sp === 'crab' || sp === 'turtle' || sp === 'shell' || sp === 'snail') base = 'squat';
    else if (sp === 'seahorse') base = 'long';
    else if (sp === 'fish' || sp === 'shark' || sp === 'ray' || sp === 'reptile') base = 'longX';
    else if (sp === 'octopus') base = 'pear';
    else if (sp === 'frog') base = 'wide';
    else if (sp === 'bird') base = 'egg';
    else if (sp === 'bug') base = 'round';
    else if (sp === 'whale') base = 'round';
    else if (ear === 'fox') base = 'pointed';
    else if (ear === 'rabbit') base = 'egg';
    else if (ear === 'panda') base = 'square';
    else if (ear === 'monkey') base = 'pear';
    else if (ear === 'deer') base = 'long';
    else if (ear === 'seal' || ear === 'turtle') base = 'squat';
    else if (ear === 'penguin') base = 'egg';
    else base = 'round';

    var alt = {
      round: 'egg', egg: 'round', square: 'round', long: 'egg', longX: 'squat',
      squat: 'round', wide: 'squat', pear: 'egg', pointed: 'pear', dome: 'round'
    }[base];
    var key = String(kind || '') + base;
    var h = 0, i;
    for (i = 0; i < key.length; i++) h = (h * 31 + key.charCodeAt(i)) % 997;
    return (alt && h % 3 === 0) ? alt : base;
  }

  function ellipsePath(ctx, x, y, rx, ry) {
    ctx.beginPath();
    if (ctx.ellipse) {
      ctx.ellipse(x, y, rx, ry, 0, 0, TAU);
    } else {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(1, ry / rx);
      ctx.arc(0, 0, rx, 0, TAU);
      ctx.restore();
    }
    ctx.closePath();
  }

  function headPath(ctx, shape, r) {
    var top;
    switch (shape) {
      case 'egg':
        ellipsePath(ctx, 0, r * 0.03, r * 0.94, r * 1.07);
        break;
      case 'square':
        roundRectPath(ctx, -r * 0.92, -r * 0.90, r * 1.84, r * 1.82, r * 0.52);
        break;
      case 'long':
        ellipsePath(ctx, 0, r * 0.03, r * 0.81, r * 1.12);
        break;
      case 'longX':
        ellipsePath(ctx, 0, r * 0.05, r * 1.06, r * 0.89);
        break;
      case 'squat':
        ellipsePath(ctx, 0, r * 0.06, r * 1.04, r * 0.91);
        break;
      case 'wide':
        ellipsePath(ctx, 0, r * 0.10, r * 1.09, r * 0.87);
        break;
      case 'pear':
        ctx.beginPath();
        ctx.moveTo(0, -r);
        ctx.bezierCurveTo(r * 0.60, -r * 0.99, r * 1.05, -r * 0.46, r * 1.03, r * 0.10);
        ctx.bezierCurveTo(r * 1.01, r * 0.72, r * 0.58, r * 0.99, 0, r * 0.99);
        ctx.bezierCurveTo(-r * 0.58, r * 0.99, -r * 1.01, r * 0.72, -r * 1.03, r * 0.10);
        ctx.bezierCurveTo(-r * 1.05, -r * 0.46, -r * 0.60, -r * 0.99, 0, -r);
        ctx.closePath();
        break;
      case 'pointed':
        ctx.beginPath();
        ctx.moveTo(0, r * 1.02);
        ctx.bezierCurveTo(-r * 0.50, r * 0.96, -r * 0.99, r * 0.28, -r * 0.99, -r * 0.18);
        ctx.bezierCurveTo(-r * 0.99, -r * 0.78, -r * 0.52, -r, 0, -r);
        ctx.bezierCurveTo(r * 0.52, -r, r * 0.99, -r * 0.78, r * 0.99, -r * 0.18);
        ctx.bezierCurveTo(r * 0.99, r * 0.28, r * 0.50, r * 0.96, 0, r * 1.02);
        ctx.closePath();
        break;
      case 'dome':
        top = -r * 0.98;
        ctx.beginPath();
        ctx.moveTo(-r * 0.99, r * 0.50);
        ctx.quadraticCurveTo(-r * 1.02, top * 0.94, 0, top);
        ctx.quadraticCurveTo(r * 1.02, top * 0.94, r * 0.99, r * 0.50);
        ctx.quadraticCurveTo(r * 0.56, r * 0.86, 0, r * 0.84);
        ctx.quadraticCurveTo(-r * 0.56, r * 0.86, -r * 0.99, r * 0.50);
        ctx.closePath();
        break;
      default:
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, TAU);
        ctx.closePath();
    }
  }

  function fillHead(ctx, shape, r, color) {
    headPath(ctx, shape, r);
    ctx.fillStyle = color;
    ctx.fill();
  }

  /** 画在脑袋后面的部分：钳腿、壳、鳍、尾、翅膀 */
  function drawSpeciesBack(ctx, sp, r, L) {
    var i, sg, a;
    if (sp === 'crab') {
      ctx.strokeStyle = L.fur2;
      ctx.lineWidth = Math.max(1.2, r * 0.075);
      ctx.lineCap = 'round';
      for (sg = -1; sg <= 1; sg += 2) {
        for (i = 0; i < 3; i++) {
          ctx.beginPath();
          ctx.moveTo(sg * r * 0.78, r * (0.20 + i * 0.19));
          ctx.quadraticCurveTo(sg * r * 1.16, r * (0.30 + i * 0.24), sg * r * 1.24, r * (0.60 + i * 0.22));
          ctx.stroke();
        }
      }
    } else if (sp === 'urchin') {
      for (i = 0; i < 14; i++) {
        a = i * TAU / 14 + 0.12;
        triFill(ctx, [
          [Math.cos(a - 0.09) * r, Math.sin(a - 0.09) * r],
          [Math.cos(a + 0.09) * r, Math.sin(a + 0.09) * r],
          [Math.cos(a) * r * 1.42, Math.sin(a) * r * 1.42]
        ], L.fur2);
      }
    } else if (sp === 'turtle') {
      // 背甲：一整片椭圆的壳，脑袋坐在壳的前面
      for (sg = -1; sg <= 1; sg += 2) {
        ctx.save();
        ctx.translate(sg * r * 1.30, r * 0.62);
        ctx.rotate(sg * 0.55);
        ellipseFill(ctx, 0, 0, r * 0.40, r * 0.20, L.fur2);
        ctx.restore();
      }
      ellipseFill(ctx, 0, r * 0.36, r * 1.46, r * 1.14, L.fur2);
      ctx.save();
      ctx.globalAlpha *= 0.35;
      ellipseFill(ctx, 0, r * 0.30, r * 1.30, r * 0.98, L.light);
      ctx.restore();
    } else if (sp === 'shell' || sp === 'snail') {
      // 螺旋壳：卷在脑袋右上方，像背在身上
      var cx = r * 0.98, cy = -r * 0.98, cr = sp === 'snail' ? r * 0.70 : r * 0.64;
      triFill(ctx, [[cx - cr * 0.55, cy + cr * 0.55], [cx + cr * 1.05, cy - cr * 0.42], [cx + cr * 0.12, cy + cr * 0.98]], L.fur2);
      circleFill(ctx, cx, cy, cr, L.fur);
      ctx.beginPath();
      ctx.arc(cx, cy, cr * 0.97, 0, TAU);
      ctx.strokeStyle = L.fur2;
      ctx.lineWidth = Math.max(1.2, r * 0.085);
      ctx.stroke();
      ctx.save();
      ctx.globalAlpha *= 0.55;
      circleFill(ctx, cx - cr * 0.18, cy - cr * 0.22, cr * 0.58, L.light);
      ctx.restore();
    } else if (sp === 'jelly') {
      ctx.save();
      ctx.globalAlpha *= 0.55;
      ellipseFill(ctx, 0, r * 0.10, r * 0.90, r * 0.64, L.light);
      ctx.restore();
      ctx.save();
      ctx.globalAlpha *= 0.30;
      ellipseFill(ctx, -r * 0.28, -r * 0.42, r * 0.30, r * 0.22, '#FFFFFF');
      ctx.restore();
    } else if (sp === 'whale') {
      ctx.save();
      ctx.translate(-r * 1.22, r * 0.62);
      ctx.rotate(-0.55);
      triFill(ctx, [[-r * 0.62, 0], [r * 0.52, 0], [0, -r * 0.66]], L.fur2);
      triFill(ctx, [[-r * 0.62, 0], [r * 0.20, 0], [-r * 0.34, r * 0.48]], L.fur2);
      ctx.restore();
    } else if (sp === 'shark') {
      triFill(ctx, [[-r * 0.34, -r * 0.92], [r * 0.34, -r * 0.92], [r * 0.06, -r * 1.66]], L.fur2);
      ctx.save();
      ctx.translate(r * 1.18, -r * 0.10);
      ctx.rotate(0.35);
      triFill(ctx, [[-r * 0.58, 0], [r * 0.46, 0], [0, -r * 0.54]], L.fur2);
      ctx.restore();
    } else if (sp === 'ray') {
      for (sg = -1; sg <= 1; sg += 2) {
        ctx.save();
        ctx.translate(sg * r * 1.02, r * 0.22);
        ctx.rotate(sg * -0.22);
        ellipseFill(ctx, 0, 0, r * 0.78, r * 0.44, L.fur);
        ctx.restore();
      }
      ctx.strokeStyle = L.fur2;
      ctx.lineWidth = Math.max(1.2, r * 0.07);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(0, r * 0.92);
      ctx.quadraticCurveTo(r * 0.10, r * 1.40, -r * 0.06, r * 1.82);
      ctx.stroke();
    } else if (sp === 'fish') {
      triFill(ctx, [[-r * 0.20, -r * 0.98], [r * 0.30, -r * 0.98], [r * 0.02, -r * 1.46]], L.fur2);
      ctx.save();
      ctx.translate(r * 0.94, r * 0.86);
      ctx.rotate(0.55);
      triFill(ctx, [[-r * 0.52, 0], [r * 0.44, 0], [0, -r * 0.58]], L.fur2);
      triFill(ctx, [[-r * 0.52, 0], [r * 0.18, 0], [-r * 0.26, r * 0.42]], L.fur2);
      ctx.restore();
    } else if (sp === 'seahorse') {
      // 身子：脑袋下面一截鼓肚子，往下收
      ellipseFill(ctx, 0, r * 0.84, r * 0.76, r * 0.84, L.fur);
      ctx.save();
      ctx.globalAlpha *= 0.45;
      ellipseFill(ctx, -r * 0.10, r * 0.96, r * 0.48, r * 0.54, L.light);
      ctx.restore();
      // 背上的小鳍
      triFill(ctx, [[-r * 0.66, r * 0.52], [-r * 0.44, r * 1.02], [-r * 0.26, r * 0.56]], L.fur2);
      // 头顶的冠
      triFill(ctx, [[-r * 0.18, -r * 1.00], [r * 0.22, -r * 1.00], [r * 0.02, -r * 1.50]], L.fur2);
      triFill(ctx, [[-r * 0.30, -r * 0.86], [r * 0.02, -r * 0.92], [-r * 0.16, -r * 1.24]], L.fur2);
    } else if (sp === 'bird') {
      for (sg = -1; sg <= 1; sg += 2) {
        ctx.save();
        ctx.translate(sg * r * 0.74, r * 0.30);
        ctx.scale(sg, 1);
        ctx.rotate(-0.22);
        // 一片向后收的翅膀
        ctx.beginPath();
        ctx.moveTo(-r * 0.10, -r * 0.38);
        ctx.quadraticCurveTo(r * 0.54, -r * 0.24, r * 0.60, r * 0.40);
        ctx.quadraticCurveTo(r * 0.26, r * 0.22, -r * 0.02, r * 0.34);
        ctx.closePath();
        ctx.fillStyle = L.fur2;
        ctx.fill();
        // 两道羽毛线
        ctx.strokeStyle = L.fur;
        ctx.globalAlpha *= 0.5;
        ctx.lineWidth = Math.max(1, r * 0.06);
        ctx.beginPath();
        ctx.moveTo(r * 0.10, -r * 0.10);
        ctx.lineTo(r * 0.42, r * 0.18);
        ctx.moveTo(r * 0.06, r * 0.10);
        ctx.lineTo(r * 0.30, r * 0.30);
        ctx.stroke();
        ctx.restore();
      }
    } else if (sp === 'bug') {
      for (sg = -1; sg <= 1; sg += 2) {
        ctx.save();
        ctx.translate(sg * r * 0.28, -r * 0.20);
        ctx.rotate(sg * 0.55);
        ctx.globalAlpha *= 0.45;
        ellipseFill(ctx, 0, 0, r * 0.24, r * 0.62, '#FFFFFF');
        ctx.restore();
      }
    } else if (sp === 'shrimp') {
      ctx.save();
      ctx.translate(r * 0.92, r * 0.80);
      ctx.rotate(0.7);
      ellipseFill(ctx, 0, 0, r * 0.16, r * 0.50, L.fur2);
      ctx.restore();
    } else if (sp === 'reptile') {
      for (i = -1; i <= 1; i++) {
        triFill(ctx, [[i * r * 0.34 - r * 0.12, -r * 0.88], [i * r * 0.34 + r * 0.12, -r * 0.88], [i * r * 0.34, -r * 1.16]], L.fur2);
      }
    }
  }

  /** 画在脸上的部分：钳子、壳纹、触手、喙、须 */
  function drawSpeciesFront(ctx, sp, r, L) {
    var i, sg, a, x, y;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    if (sp === 'crab') {
      for (sg = -1; sg <= 1; sg += 2) {
        ctx.save();
        ctx.translate(sg * r * 0.96, -r * 0.22);
        ctx.scale(sg, 1);
        // 上臂
        ctx.strokeStyle = L.fur2;
        ctx.lineWidth = Math.max(1.6, r * 0.16);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-r * 0.02, r * 0.02);
        ctx.lineTo(r * 0.24, r * 0.02);
        ctx.stroke();
        // 钳掌
        ellipseFill(ctx, r * 0.34, 0, r * 0.30, r * 0.26, L.fur2);
        // 上下两片钳尖，中间留着张开的 V 口
        triFill(ctx, [[r * 0.52, -r * 0.16], [r * 0.86, -r * 0.44], [r * 0.78, -r * 0.01]], L.fur2);
        triFill(ctx, [[r * 0.52, r * 0.16], [r * 0.80, r * 0.42], [r * 0.74, r * 0.01]], L.fur2);
        ctx.restore();
      }
    } else if (sp === 'shell' || sp === 'snail') {
      // 螺旋纹（画在背后那只壳上，偏外侧一点，别压到脸）
      var cx = r * 1.04, cy = -r * 1.04, cr = sp === 'snail' ? r * 0.70 : r * 0.64;
      ctx.strokeStyle = strokeCol();
      ctx.lineWidth = Math.max(1.2, r * 0.07);
      ctx.beginPath();
      for (i = 0; i <= 30; i++) {
        a = i * 0.42;
        var rad = cr * 0.76 * (1 - i / 34);
        x = cx + Math.cos(a) * rad;
        y = cy + Math.sin(a) * rad;
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();
      if (sp === 'snail') {
        // 蜗牛的两根眼柄
        for (sg = -1; sg <= 1; sg += 2) {
          ctx.strokeStyle = L.fur2;
          ctx.lineWidth = Math.max(1.2, r * 0.07);
          ctx.beginPath();
          ctx.moveTo(sg * r * 0.34, -r * 0.86);
          ctx.quadraticCurveTo(sg * r * 0.50, -r * 1.34, sg * r * 0.62, -r * 1.46);
          ctx.stroke();
          circleFill(ctx, sg * r * 0.62, -r * 1.46, r * 0.085, L.fur2);
        }
      }
    } else if (sp === 'turtle') {
      // 壳上的六边纹 + 外圈
      ctx.strokeStyle = 'rgba(42,32,54,0.50)';
      ctx.lineWidth = Math.max(1, r * 0.055);
      ctx.beginPath();
      for (i = 0; i <= 40; i++) {
        a = Math.PI * (0.06 + i / 40 * 0.88);
        x = Math.cos(a) * r * 1.44;
        y = r * 0.36 + Math.sin(a) * r * 1.10;
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();
      for (i = 0; i < 6; i++) {
        a = Math.PI * (0.12 + i * 0.125);
        x = Math.cos(a) * r * 1.14;
        y = r * 0.36 + Math.sin(a) * r * 0.88;
        ctx.beginPath();
        for (var k = 0; k < 6; k++) {
          var aa = k * TAU / 6 + Math.PI / 6;
          var px = x + Math.cos(aa) * r * 0.25;
          var py = y + Math.sin(aa) * r * 0.25;
          if (k === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.stroke();
      }
    } else if (sp === 'jelly') {
      ctx.strokeStyle = L.fur2;
      ctx.lineWidth = Math.max(1.1, r * 0.065);
      for (i = -2; i <= 2; i++) {
        ctx.beginPath();
        ctx.moveTo(i * r * 0.26, r * 0.70);
        ctx.quadraticCurveTo(i * r * 0.34 + r * 0.16, r * 1.16, i * r * 0.30, r * 1.58);
        ctx.quadraticCurveTo(i * r * 0.28 - r * 0.10, r * 1.74, i * r * 0.32, r * 1.92);
        ctx.stroke();
      }
    } else if (sp === 'octopus') {
      ctx.strokeStyle = L.fur2;
      ctx.lineWidth = Math.max(1.3, r * 0.09);
      for (i = -2; i <= 2; i++) {
        ctx.beginPath();
        ctx.moveTo(i * r * 0.30, r * 0.78);
        ctx.quadraticCurveTo(i * r * 0.70, r * 1.22, i * r * 0.62, r * 1.52);
        ctx.quadraticCurveTo(i * r * 0.56, r * 1.74, i * r * 0.30, r * 1.62);
        ctx.stroke();
        circleFill(ctx, i * r * 0.48, r * 1.36, Math.max(0.8, r * 0.04), L.light);
      }
    } else if (sp === 'whale') {
      // 喷起的水柱
      ctx.strokeStyle = 'rgba(190,235,255,0.85)';
      ctx.lineWidth = Math.max(1.2, r * 0.07);
      ctx.beginPath();
      ctx.moveTo(0, -r * 1.02);
      ctx.quadraticCurveTo(-r * 0.10, -r * 1.42, -r * 0.30, -r * 1.58);
      ctx.moveTo(0, -r * 1.02);
      ctx.quadraticCurveTo(r * 0.12, -r * 1.44, r * 0.32, -r * 1.56);
      ctx.stroke();
      circleFill(ctx, -r * 0.34, -r * 1.62, Math.max(1, r * 0.05), 'rgba(210,245,255,0.9)');
      circleFill(ctx, r * 0.36, -r * 1.60, Math.max(1, r * 0.045), 'rgba(210,245,255,0.9)');
    } else if (sp === 'shark') {
      ctx.strokeStyle = strokeCol();
      ctx.lineWidth = Math.max(1, r * 0.05);
      for (i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.moveTo(r * (0.46 + i * 0.10), r * 0.02);
        ctx.lineTo(r * (0.42 + i * 0.10), r * 0.24);
        ctx.stroke();
      }
    } else if (sp === 'ray') {
      ctx.strokeStyle = strokeCol();
      ctx.lineWidth = Math.max(1, r * 0.05);
      ctx.beginPath();
      ctx.moveTo(-r * 0.16, r * 0.44);
      ctx.quadraticCurveTo(0, r * 0.52, r * 0.16, r * 0.44);
      ctx.stroke();
    } else if (sp === 'fish') {
      // 鳃线 + 胸鳍
      ctx.strokeStyle = strokeCol();
      ctx.lineWidth = Math.max(1, r * 0.05);
      ctx.beginPath();
      ctx.moveTo(r * 0.52, -r * 0.26);
      ctx.quadraticCurveTo(r * 0.70, r * 0.02, r * 0.52, r * 0.30);
      ctx.stroke();
      for (sg = -1; sg <= 1; sg += 2) {
        ctx.save();
        ctx.translate(sg * r * 0.82, r * 0.34);
        ctx.rotate(sg * 0.5);
        ellipseFill(ctx, 0, 0, r * 0.24, r * 0.13, L.fur2);
        ctx.restore();
      }
    } else if (sp === 'seahorse') {
      // 卷尾巴
      ctx.strokeStyle = L.fur2;
      ctx.lineWidth = Math.max(1.4, r * 0.11);
      ctx.beginPath();
      ctx.moveTo(0, r * 0.92);
      ctx.quadraticCurveTo(-r * 0.40, r * 1.30, -r * 0.40, r * 1.58);
      ctx.quadraticCurveTo(-r * 0.40, r * 1.84, -r * 0.12, r * 1.86);
      ctx.quadraticCurveTo(r * 0.10, r * 1.88, r * 0.08, r * 1.66);
      ctx.stroke();
      // 长嘴
      roundRectPath(ctx, r * 0.80, r * 0.10, r * 0.70, r * 0.22, r * 0.11);
      ctx.fillStyle = L.fur2;
      ctx.fill();
      circleFill(ctx, r * 1.50, r * 0.21, r * 0.11, L.fur2);
      circleFill(ctx, r * 1.53, r * 0.17, r * 0.035, L.light);
    } else if (sp === 'bird') {
      if (L.ear !== 'penguin') {
        triFill(ctx, [[-r * 0.16, r * 0.30], [r * 0.16, r * 0.30], [0, r * 0.58]], '#FFB03A');
      }
    } else if (sp === 'bug') {
      ctx.strokeStyle = L.fur2;
      ctx.lineWidth = Math.max(1.1, r * 0.065);
      for (sg = -1; sg <= 1; sg += 2) {
        ctx.beginPath();
        ctx.moveTo(sg * r * 0.22, -r * 0.92);
        ctx.quadraticCurveTo(sg * r * 0.52, -r * 1.34, sg * r * 0.30, -r * 1.58);
        ctx.stroke();
        circleFill(ctx, sg * r * 0.30, -r * 1.58, Math.max(1, r * 0.07), L.fur2);
      }
    } else if (sp === 'shrimp') {
      ctx.strokeStyle = L.fur2;
      ctx.lineWidth = Math.max(1, r * 0.05);
      for (sg = -1; sg <= 1; sg += 2) {
        ctx.beginPath();
        ctx.moveTo(sg * r * 0.18, -r * 0.92);
        ctx.quadraticCurveTo(sg * r * 0.76, -r * 1.36, sg * r * 1.16, -r * 1.10);
        ctx.stroke();
      }
    } else if (sp === 'reptile') {
      ctx.strokeStyle = strokeCol();
      ctx.lineWidth = Math.max(1, r * 0.045);
      ctx.beginPath();
      ctx.moveTo(-r * 0.30, r * 0.10);
      ctx.lineTo(-r * 0.12, r * 0.06);
      ctx.moveTo(r * 0.30, r * 0.10);
      ctx.lineTo(r * 0.12, r * 0.06);
      ctx.stroke();
    }
  }

  /* 1.0.59：蟋蟀——褐色，两条长触角往后上方甩，后腿折起来发力，身子圆墩墩。 */
  function drawCricket(ctx, r, look, blink) {
    var fur = look.fur, fur2 = look.fur2, light = look.light;
    var ink = '#2A2036';
    var lw = Math.max(1.2, r * 0.085);

    // 长触角（先画，压在头后面）
    ctx.strokeStyle = fur2;
    ctx.lineWidth = lw;
    ctx.lineCap = 'round';
    for (var s = -1; s <= 1; s += 2) {
      ctx.beginPath();
      ctx.moveTo(s * r * 0.24, -r * 0.98);
      ctx.quadraticCurveTo(s * r * 1.05, -r * 1.45, s * r * 1.42, -r * 1.28);
      ctx.stroke();
    }

    // 后腿：大腿往上折、小腿往下蹬
    for (var g = -1; g <= 1; g += 2) {
      ctx.strokeStyle = fur2;
      ctx.lineWidth = Math.max(1.6, r * 0.17);
      ctx.beginPath();
      ctx.moveTo(g * r * 0.58, r * 0.42);
      ctx.lineTo(g * r * 1.22, -r * 0.18);
      ctx.stroke();
      ctx.lineWidth = Math.max(1.2, r * 0.10);
      ctx.beginPath();
      ctx.moveTo(g * r * 1.22, -r * 0.18);
      ctx.lineTo(g * r * 1.05, r * 1.02);
      ctx.stroke();
    }

    // 身子：横着的椭圆（蟋蟀是趴着的）
    ellipseFill(ctx, 0, r * 0.34, r * 0.96, r * 0.72, fur);
    // 翅膀：背上一道浅色折线
    ctx.strokeStyle = light;
    ctx.lineWidth = Math.max(1, r * 0.07);
    ctx.beginPath();
    ctx.moveTo(-r * 0.52, r * 0.34);
    ctx.quadraticCurveTo(0, r * 0.10, r * 0.52, r * 0.34);
    ctx.stroke();
    // 头：圆，压在身子前面
    circleFill(ctx, 0, -r * 0.46, r * 0.66, fur);

    // 眼睛
    if (blink) {
      ctx.strokeStyle = ink;
      ctx.lineWidth = Math.max(1.4, r * 0.10);
      ctx.beginPath();
      ctx.moveTo(-r * 0.40, -r * 0.50); ctx.lineTo(-r * 0.14, -r * 0.50);
      ctx.moveTo(r * 0.14, -r * 0.50); ctx.lineTo(r * 0.40, -r * 0.50);
      ctx.stroke();
    } else {
      circleFill(ctx, -r * 0.27, -r * 0.52, r * 0.15, ink);
      circleFill(ctx, r * 0.27, -r * 0.52, r * 0.15, ink);
      circleFill(ctx, -r * 0.23, -r * 0.57, r * 0.055, '#FFFFFF');
      circleFill(ctx, r * 0.31, -r * 0.57, r * 0.055, '#FFFFFF');
    }
    // 嘴
    ctx.strokeStyle = light;
    ctx.lineWidth = Math.max(1, r * 0.065);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, -r * 0.34, r * 0.22, 0.25, Math.PI - 0.25);
    ctx.stroke();
  }

  /* 1.0.59：螳螂——亮绿，三角脑袋 + 折叠前肢举在胸前，身子又细又长。 */
  function drawMantis(ctx, r, look, blink) {
    var fur = look.fur, fur2 = look.fur2, light = look.light;
    var ink = '#2A2036';
    var lw = Math.max(1.2, r * 0.085);

    // 触角：两根细直的，往前上方
    ctx.strokeStyle = fur2;
    ctx.lineWidth = lw;
    ctx.lineCap = 'round';
    for (var s = -1; s <= 1; s += 2) {
      ctx.beginPath();
      ctx.moveTo(s * r * 0.20, -r * 1.02);
      ctx.lineTo(s * r * 0.62, -r * 1.62);
      ctx.stroke();
    }

    // 细长的身子 + 腹部节
    ellipseFill(ctx, 0, r * 0.52, r * 0.50, r * 0.80, fur);
    ctx.strokeStyle = light;
    ctx.lineWidth = Math.max(1, r * 0.06);
    for (var k = 0; k < 3; k++) {
      var yy = r * (0.34 + k * 0.26);
      ctx.beginPath();
      ctx.moveTo(-r * 0.34, yy);
      ctx.quadraticCurveTo(0, yy + r * 0.10, r * 0.34, yy);
      ctx.stroke();
    }
    // 脖子
    ctx.strokeStyle = fur;
    ctx.lineWidth = Math.max(1.6, r * 0.20);
    ctx.beginPath();
    ctx.moveTo(0, r * 0.02);
    ctx.lineTo(0, -r * 0.52);
    ctx.stroke();

    // 折叠前肢：从胸口折上去，钩在头两侧
    for (var g = -1; g <= 1; g += 2) {
      ctx.strokeStyle = fur2;
      ctx.lineWidth = Math.max(1.6, r * 0.15);
      ctx.beginPath();
      ctx.moveTo(g * r * 0.18, -r * 0.06);
      ctx.lineTo(g * r * 0.78, -r * 0.36);
      ctx.stroke();
      ctx.lineWidth = Math.max(1.2, r * 0.10);
      ctx.beginPath();
      ctx.moveTo(g * r * 0.78, -r * 0.36);
      ctx.lineTo(g * r * 0.30, -r * 0.70);
      ctx.stroke();
    }

    // 三角脑袋（尖朝上）
    triFill(ctx, [[-r * 0.52, -r * 0.52], [r * 0.52, -r * 0.52], [0, -r * 1.16]], fur);
    // 两只大眼长在尖角两侧
    if (blink) {
      ctx.strokeStyle = ink;
      ctx.lineWidth = Math.max(1.4, r * 0.10);
      ctx.beginPath();
      ctx.moveTo(-r * 0.44, -r * 0.80); ctx.lineTo(-r * 0.12, -r * 0.80);
      ctx.moveTo(r * 0.12, -r * 0.80); ctx.lineTo(r * 0.44, -r * 0.80);
      ctx.stroke();
    } else {
      circleFill(ctx, -r * 0.28, -r * 0.80, r * 0.20, ink);
      circleFill(ctx, r * 0.28, -r * 0.80, r * 0.20, ink);
      circleFill(ctx, -r * 0.22, -r * 0.87, r * 0.07, '#FFFFFF');
      circleFill(ctx, r * 0.34, -r * 0.87, r * 0.07, '#FFFFFF');
    }
    // 嘴
    ctx.strokeStyle = light;
    ctx.lineWidth = Math.max(1, r * 0.065);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, -r * 0.56, r * 0.18, 0.30, Math.PI - 0.30);
    ctx.stroke();
  }

  function drawAnimal(ctx, kind, x, y, r, opt) {
    opt = opt || {};
    var look = opt.look || ANIMAL_LOOK[kind] || ANIMAL_LOOK.fox;
    var ear = look.ear;
    var blink = !!opt.blink;
    var sp = look.species || 'mammal';

    ctx.save();
    if (opt.alpha != null) ctx.globalAlpha *= opt.alpha;
    ctx.translate(x, y);
    if (opt.scale != null) ctx.scale(opt.scale, opt.scale);

    // 1.0.59：蟋蟀 / 螳螂各画一套自己的剪影——
    // 之前两只都是「青蛙耳 + 圆脑袋 + 一种绿」，真机上看着一模一样。
    // 现在蟋蟀是褐色、长触角 + 后腿发力；螳螂是亮绿、三角头 + 折叠前肢 + 细长身子。
    // 形状本身就不一样，28px 缩略图和灰度截图也分得开。
    if (look.trait === 'cricket') { drawCricket(ctx, r, look, blink); ctx.restore(); return; }
    if (look.trait === 'mantis') { drawMantis(ctx, r, look, blink); ctx.restore(); return; }

    // 鱼、虾、蟹、螺这些先画身后的部分（鳍、壳、尾）
    drawSpeciesBack(ctx, sp, r, look);
    // 没有耳朵的物种，剪影才认得出来
    if (NO_EAR[sp]) ear = 'none';

    if (ear === 'frog') {
      // 青蛙：两只眼睛顶在头上
      circleFill(ctx, -r * 0.58, -r * 0.58, r * 0.42, look.fur2);
      circleFill(ctx, r * 0.58, -r * 0.58, r * 0.42, look.fur2);
      ellipseFill(ctx, 0, r * 0.12, r * 0.98, r * 0.84, look.fur);
      circleFill(ctx, -r * 0.58, -r * 0.60, r * 0.28, '#FFFFFF');
      circleFill(ctx, r * 0.58, -r * 0.60, r * 0.28, '#FFFFFF');
      if (blink) {
        ctx.strokeStyle = '#2A2036';
        ctx.lineWidth = Math.max(1.4, r * 0.10);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-r * 0.72, -r * 0.60); ctx.lineTo(-r * 0.44, -r * 0.60);
        ctx.moveTo(r * 0.44, -r * 0.60); ctx.lineTo(r * 0.72, -r * 0.60);
        ctx.stroke();
      } else {
        circleFill(ctx, -r * 0.58, -r * 0.58, r * 0.13, '#2A2036');
        circleFill(ctx, r * 0.58, -r * 0.58, r * 0.13, '#2A2036');
        circleFill(ctx, -r * 0.54, -r * 0.63, r * 0.05, '#FFFFFF');
        circleFill(ctx, r * 0.62, -r * 0.63, r * 0.05, '#FFFFFF');
      }
      ctx.strokeStyle = '#2A2036';
      ctx.lineWidth = Math.max(1.2, r * 0.07);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(0, r * 0.16, r * 0.30, 0.22, Math.PI - 0.22);
      ctx.stroke();
      ctx.restore();
      return;
    }

    // ---- 耳朵（画在头后面） ----
    if (ear === 'fox') {
      triFill(ctx, [[-r * 0.80, -r * 0.40], [-r * 0.50, -r * 1.40], [-r * 0.10, -r * 0.62]], look.fur2);
      triFill(ctx, [[r * 0.80, -r * 0.40], [r * 0.50, -r * 1.40], [r * 0.10, -r * 0.62]], look.fur2);
    } else if (ear === 'rabbit') {
      for (var sg = -1; sg <= 1; sg += 2) {
        ctx.save();
        ctx.translate(sg * r * 0.36, -r * 0.92);
        ctx.rotate(sg * 0.20);
        roundRectPath(ctx, -r * 0.20, -r * 0.78, r * 0.40, r * 1.16, r * 0.20);
        ctx.fillStyle = look.fur2;
        ctx.fill();
        roundRectPath(ctx, -r * 0.11, -r * 0.68, r * 0.22, r * 0.92, r * 0.11);
        ctx.fillStyle = '#FFC2CE';
        ctx.fill();
        ctx.restore();
      }
    } else if (ear === 'panda') {
      circleFill(ctx, -r * 0.68, -r * 0.68, r * 0.40, '#2B2B33');
      circleFill(ctx, r * 0.68, -r * 0.68, r * 0.40, '#2B2B33');
    } else if (ear === 'monkey') {
      circleFill(ctx, -r * 0.95, -r * 0.05, r * 0.38, look.fur2);
      circleFill(ctx, r * 0.95, -r * 0.05, r * 0.38, look.fur2);
      circleFill(ctx, -r * 0.95, -r * 0.05, r * 0.21, look.light);
      circleFill(ctx, r * 0.95, -r * 0.05, r * 0.21, look.light);
    } else if (ear === 'sheep') {
      for (var i = 0; i < 7; i++) {
        var aa = -Math.PI * 0.95 + i * (Math.PI * 0.90 / 6);
        circleFill(ctx, Math.cos(aa) * r, Math.sin(aa) * r, r * 0.38, '#FFFFFF');
      }
    } else if (ear === 'deer') {
      ctx.strokeStyle = '#C08A55';
      ctx.lineWidth = Math.max(1.4, r * 0.10);
      ctx.lineCap = 'round';
      for (var d = -1; d <= 1; d += 2) {
        ctx.beginPath();
        ctx.moveTo(d * r * 0.35, -r * 0.82);
        ctx.quadraticCurveTo(d * r * 0.58, -r * 1.22, d * r * 0.88, -r * 1.34);
        ctx.moveTo(d * r * 0.55, -r * 1.04);
        ctx.lineTo(d * r * 0.86, -r * 1.04);
        ctx.stroke();
      }
    } else if (ear === 'seal') {
      circleFill(ctx, -r * 0.88, -r * 0.28, r * 0.19, look.fur2);
      circleFill(ctx, r * 0.88, -r * 0.28, r * 0.19, look.fur2);
    } else if (ear === 'turtle') {
      circleFill(ctx, -r * 0.78, -r * 0.52, r * 0.15, look.fur2);
      circleFill(ctx, r * 0.78, -r * 0.52, r * 0.15, look.fur2);
    }

    // ---- 头 ----
    var hs = headShapeFor(sp, ear, kind);
    if (hs === 'star') drawStarBody(ctx, r, look);
    else fillHead(ctx, hs, r, look.fur);

    // ---- 脸部的浅色区域 ----
    if (ear === 'fox') {
      ellipseFill(ctx, 0, r * 0.30, r * 0.60, r * 0.48, look.light);
    } else if (ear === 'penguin') {
      ellipseFill(ctx, 0, r * 0.16, r * 0.66, r * 0.74, '#FFFFFF');
    } else if (ear === 'panda') {
      ellipseFill(ctx, 0, r * 0.24, r * 0.56, r * 0.46, '#FFFFFF');
    } else if (ear === 'monkey' || ear === 'sheep') {
      ellipseFill(ctx, 0, r * 0.14, r * 0.64, r * 0.58, look.light);
    }

    // ---- 熊猫黑眼圈 ----
    if (ear === 'panda') {
      ellipseFill(ctx, -r * 0.34, -r * 0.02, r * 0.25, r * 0.29, '#2B2B33');
      ellipseFill(ctx, r * 0.34, -r * 0.02, r * 0.25, r * 0.29, '#2B2B33');
    }

    // ---- 眼睛 ----
    var ey = -r * 0.06;
    if (blink) {
      ctx.strokeStyle = ear === 'panda' ? 'rgba(255,255,255,0.85)' : '#2A2036';
      ctx.lineWidth = Math.max(1.2, r * 0.11);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-r * 0.45, ey);
      ctx.quadraticCurveTo(-r * 0.32, ey + r * 0.11, -r * 0.18, ey);
      ctx.moveTo(r * 0.18, ey);
      ctx.quadraticCurveTo(r * 0.32, ey + r * 0.11, r * 0.45, ey);
      ctx.stroke();
    } else if (ear === 'panda') {
      circleFill(ctx, -r * 0.33, ey, r * 0.105, '#FFFFFF');
      circleFill(ctx, r * 0.33, ey, r * 0.105, '#FFFFFF');
      circleFill(ctx, -r * 0.33, ey, r * 0.058, '#2A2036');
      circleFill(ctx, r * 0.33, ey, r * 0.058, '#2A2036');
    } else {
      circleFill(ctx, -r * 0.32, ey, r * 0.115, '#2A2036');
      circleFill(ctx, r * 0.32, ey, r * 0.115, '#2A2036');
      circleFill(ctx, -r * 0.29, ey - r * 0.04, r * 0.042, '#FFFFFF');
      circleFill(ctx, r * 0.35, ey - r * 0.04, r * 0.042, '#FFFFFF');
    }

    // ---- 鼻子 / 嘴 ----
    if (ear === 'penguin') {
      triFill(ctx, [[-r * 0.17, r * 0.12], [r * 0.17, r * 0.12], [0, r * 0.44]], '#FFB03A');
    } else if (ear === 'rabbit') {
      triFill(ctx, [[-r * 0.10, r * 0.22], [r * 0.10, r * 0.22], [0, r * 0.33]], '#FF9FB4');
      ctx.strokeStyle = 'rgba(60,40,30,0.45)';
      ctx.lineWidth = Math.max(1, r * 0.045);
      ctx.beginPath();
      ctx.moveTo(0, r * 0.33); ctx.lineTo(0, r * 0.42);
      ctx.moveTo(0, r * 0.42); ctx.quadraticCurveTo(-r * 0.12, r * 0.50, -r * 0.18, r * 0.40);
      ctx.moveTo(0, r * 0.42); ctx.quadraticCurveTo(r * 0.12, r * 0.50, r * 0.18, r * 0.40);
      ctx.stroke();
    } else if (ear === 'sheep') {
      ellipseFill(ctx, 0, r * 0.26, r * 0.10, r * 0.07, '#E48FA0');
    } else {
      ellipseFill(ctx, 0, r * 0.26, r * 0.11, r * 0.085, 'rgba(42,32,54,0.85)');
      ctx.strokeStyle = 'rgba(42,32,54,0.55)';
      ctx.lineWidth = Math.max(1, r * 0.045);
      ctx.beginPath();
      ctx.moveTo(0, r * 0.33);
      ctx.quadraticCurveTo(0, r * 0.44, -r * 0.12, r * 0.44);
      ctx.moveTo(0, r * 0.44 * 1.0);
      ctx.quadraticCurveTo(0, r * 0.44, r * 0.12, r * 0.44);
      ctx.stroke();
    }

    // ---- 物种细节（钳子 / 壳纹 / 触手 / 喙 / 须） ----
    drawSpeciesFront(ctx, sp, r, look);

    // ---- 腮红 ----
    if (ear !== 'penguin' && ear !== 'turtle') {
      ctx.save();
      ctx.globalAlpha *= 0.35;
      circleFill(ctx, -r * 0.58, r * 0.26, r * 0.13, '#FF8FA3');
      circleFill(ctx, r * 0.58, r * 0.26, r * 0.13, '#FF8FA3');
      ctx.restore();
    }

    ctx.restore();
  }

  /* ---------------- 点点 ---------------- */

  /**
   * 点点：岛上最后一点灯芯化成的萤火虫，守灯人的带路人。
   *
   * 造型固定成这几样，走到哪儿都是同一只：
   *   圆圆的暖黄身子、一对半透明翅膀、两根发光的小触角、
   *   脖子上一条青色小围巾、手里提一盏小小的铜灯。
   * 铜灯是关键——它和结局里「把灯递到你手里」是同一盏。
   *
   * r 是身子的半径，整只的高度约 2.6r（含触角和灯）。
   * opt.mood: 'idle' | 'talk' | 'happy' | 'sad' | 'sleep'
   * opt.t: 时间（秒），让翅膀扇动、灯芯呼吸
   * opt.flip: 朝左
   */
  function drawDiandian(ctx, x, y, r, opt) {
    opt = opt || {};
    var t = opt.t || 0;
    var mood = opt.mood || 'idle';
    var blink = !!opt.blink || mood === 'sleep';
    var alpha = opt.alpha == null ? 1 : opt.alpha;
    if (r <= 0 || alpha <= 0) return;

    var wing = 0.42 + 0.58 * Math.abs(Math.sin(t * 9.5 + (opt.phase || 0)));
    var breathe = 0.86 + 0.14 * Math.sin(t * 2.6);

    ctx.save();
    ctx.globalAlpha *= alpha;
    ctx.translate(x, y);
    if (opt.flip) ctx.scale(-1, 1);

    // ---- 身后的光 ----
    var halo = ctx.createRadialGradient(0, 0, r * 0.2, 0, 0, r * 2.6);
    halo.addColorStop(0, 'rgba(255,236,168,0.42)');
    halo.addColorStop(0.45, 'rgba(255,214,120,0.16)');
    halo.addColorStop(1, 'rgba(255,214,120,0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(0, 0, r * 2.6, 0, TAU);
    ctx.fill();

    // ---- 翅膀（身子后面，左右各一片，往后上方撇）----
    for (var sg = -1; sg <= 1; sg += 2) {
      ctx.save();
      ctx.translate(sg * r * 0.46, -r * 0.58);
      ctx.rotate(sg * (1.02 + 0.16 * wing));
      ctx.beginPath();
      ctx.ellipse(sg * r * 0.42, -r * 0.16, r * 0.52, r * 0.245 * (0.66 + 0.34 * wing), 0, 0, TAU);
      ctx.fillStyle = 'rgba(214,244,255,0.62)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.78)';
      ctx.lineWidth = Math.max(0.7, r * 0.05);
      ctx.stroke();
      // 翅脉：远看是一条亮线，近看才是一条纹
      ctx.beginPath();
      ctx.moveTo(sg * r * 0.16, -r * 0.10);
      ctx.lineTo(sg * r * 0.72, -r * 0.24);
      ctx.strokeStyle = 'rgba(255,255,255,0.55)';
      ctx.lineWidth = Math.max(0.5, r * 0.035);
      ctx.stroke();
      ctx.restore();
    }

    // ---- 身子 ----
    var bg = ctx.createLinearGradient(0, -r, 0, r);
    bg.addColorStop(0, '#FFF7D8');
    bg.addColorStop(0.55, '#FFE08C');
    bg.addColorStop(1, '#FFC24F');
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, TAU);
    ctx.fillStyle = bg;
    ctx.fill();
    ctx.strokeStyle = 'rgba(196,130,40,0.30)';
    ctx.lineWidth = Math.max(0.8, r * 0.075);
    ctx.stroke();

    // 肚子上的浅色
    ctx.save();
    ctx.globalAlpha *= 0.55;
    ellipseFill(ctx, 0, r * 0.30, r * 0.52, r * 0.40, '#FFFDF0');
    ctx.restore();

    // ---- 围巾（青色，和灯光的青色是一套） ----
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(-r * 0.92, r * 0.36);
    ctx.quadraticCurveTo(0, r * 0.70, r * 0.92, r * 0.36);
    ctx.lineTo(r * 0.86, r * 0.60);
    ctx.quadraticCurveTo(0, r * 0.92, -r * 0.86, r * 0.60);
    ctx.closePath();
    ctx.fillStyle = '#63D3E8';
    ctx.fill();
    // 飘起来的一角
    var flap = Math.sin(t * 3.4) * r * 0.12;
    ctx.beginPath();
    ctx.moveTo(r * 0.62, r * 0.52);
    ctx.quadraticCurveTo(r * 1.05, r * 0.42 + flap, r * 1.18, r * 0.72 + flap);
    ctx.quadraticCurveTo(r * 0.92, r * 0.76, r * 0.60, r * 0.74);
    ctx.closePath();
    ctx.fillStyle = '#54C4DA';
    ctx.fill();
    ctx.restore();

    // ---- 触角 ----
    ctx.save();
    ctx.strokeStyle = 'rgba(120,78,30,0.75)';
    ctx.lineWidth = Math.max(0.9, r * 0.075);
    ctx.lineCap = 'round';
    for (var sa = -1; sa <= 1; sa += 2) {
      ctx.beginPath();
      ctx.moveTo(sa * r * 0.30, -r * 0.90);
      ctx.quadraticCurveTo(sa * r * 0.66, -r * 1.36, sa * r * 0.46, -r * 1.62);
      ctx.stroke();
      circleFill(ctx, sa * r * 0.46, -r * 1.66, r * 0.115 * breathe, '#FFF2B8');
    }
    ctx.restore();

    // ---- 脸 ----
    var ey = -r * 0.06;
    if (blink) {
      ctx.strokeStyle = '#4A3320';
      ctx.lineWidth = Math.max(1, r * 0.11);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-r * 0.50, ey);
      ctx.quadraticCurveTo(-r * 0.32, ey + r * 0.10, -r * 0.14, ey);
      ctx.moveTo(r * 0.14, ey);
      ctx.quadraticCurveTo(r * 0.32, ey + r * 0.10, r * 0.50, ey);
      ctx.stroke();
    } else if (mood === 'happy') {
      ctx.strokeStyle = '#4A3320';
      ctx.lineWidth = Math.max(1, r * 0.10);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-r * 0.50, ey + r * 0.06);
      ctx.quadraticCurveTo(-r * 0.33, ey - r * 0.16, -r * 0.16, ey + r * 0.06);
      ctx.moveTo(r * 0.16, ey + r * 0.06);
      ctx.quadraticCurveTo(r * 0.33, ey - r * 0.16, r * 0.50, ey + r * 0.06);
      ctx.stroke();
    } else {
      circleFill(ctx, -r * 0.32, ey, r * 0.185, '#3A2718');
      circleFill(ctx, r * 0.32, ey, r * 0.185, '#3A2718');
      circleFill(ctx, -r * 0.27, ey - r * 0.07, r * 0.070, '#FFFFFF');
      circleFill(ctx, r * 0.37, ey - r * 0.07, r * 0.070, '#FFFFFF');
      if (mood === 'sad') {
        // 眉毛外低内高，才是难过；反过来就成了生气
        ctx.strokeStyle = '#4A3320';
        ctx.lineWidth = Math.max(0.9, r * 0.08);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-r * 0.54, -r * 0.30);
        ctx.lineTo(-r * 0.20, -r * 0.44);
        ctx.moveTo(r * 0.54, -r * 0.30);
        ctx.lineTo(r * 0.20, -r * 0.44);
        ctx.stroke();
      }
    }

    // 嘴
    if (mood === 'talk' || mood === 'happy') {
      ctx.beginPath();
      ctx.ellipse(0, r * 0.30, r * 0.13, r * 0.11, 0, 0, TAU);
      ctx.fillStyle = '#C4623C';
      ctx.fill();
    } else {
      ctx.strokeStyle = 'rgba(90,60,30,0.65)';
      ctx.lineWidth = Math.max(0.9, r * 0.06);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-r * 0.14, r * 0.28);
      ctx.quadraticCurveTo(0, r * 0.38, r * 0.14, r * 0.28);
      ctx.stroke();
    }

    // 腮红
    ctx.save();
    ctx.globalAlpha *= 0.32;
    circleFill(ctx, -r * 0.62, r * 0.20, r * 0.13, '#FF8A63');
    circleFill(ctx, r * 0.62, r * 0.20, r * 0.13, '#FF8A63');
    ctx.restore();

    // ---- 手里的小铜灯 ----
    var lx = r * 0.98, ly = r * 0.62, lr = r * 0.36;
    // 提绳
    ctx.strokeStyle = 'rgba(120,86,42,0.85)';
    ctx.lineWidth = Math.max(0.8, r * 0.055);
    ctx.beginPath();
    ctx.moveTo(r * 0.72, r * 0.32);
    ctx.quadraticCurveTo(lx, ly - lr * 1.9, lx, ly - lr * 1.25);
    ctx.stroke();
    // 灯的光
    var lg = ctx.createRadialGradient(lx, ly, 0, lx, ly, lr * 2.6 * breathe);
    lg.addColorStop(0, 'rgba(255,236,170,0.55)');
    lg.addColorStop(1, 'rgba(255,214,120,0)');
    ctx.fillStyle = lg;
    ctx.beginPath();
    ctx.arc(lx, ly, lr * 2.6 * breathe, 0, TAU);
    ctx.fill();
    // 灯罩
    roundRectPath(ctx, lx - lr * 0.72, ly - lr * 0.80, lr * 1.44, lr * 1.60, lr * 0.34);
    ctx.fillStyle = '#C9973F';
    ctx.fill();
    roundRectPath(ctx, lx - lr * 0.54, ly - lr * 0.62, lr * 1.08, lr * 1.24, lr * 0.26);
    ctx.fillStyle = 'rgba(255,246,208,' + (0.72 + 0.24 * breathe).toFixed(2) + ')';
    ctx.fill();
    // 灯顶和提环
    circleFill(ctx, lx, ly - lr * 0.86, lr * 0.20, '#B8842F');
    // 灯芯
    circleFill(ctx, lx, ly, lr * 0.28 * breathe, '#FFFFFF');

    ctx.restore();
  }

  /* ---------------- 棋盘上的小动物棋子 ---------------- */

  /**
   * 消除用的 7 位小动物：一种动物 = 一种颜色 + 一种剪影，
   * 色盲玩家靠耳朵 / 嘴型也能分清楚。
   * 顺序对应棋盘 type 0~6（PALETTE 的色相也一一对应）。
   */
  // 1.0.45：六色重定（原来橙/黄几乎同色，红在深底上只有 2.2:1 对比度）。
// 橙 #FF8A3D / 黄 #FFD24A / 红 #FF5C72 / 紫 #C77DFF / 蓝 #6BD8FF / 绿 #4FD6A0，
// 每块另加一圈深色描边（见 drawTile），色弱玩家靠轮廓也能分开。
  var TILE_ANIMALS = [
    { id: 'fox', name: '小狐狸', fur: '#FF5C72', fur2: '#C23A52', light: '#E8DAD2', cheek: '#FF8798' },
    { id: 'seal', name: '小海豹', fur: '#6BD8FF', fur2: '#2F86BC', light: '#D5E6EF', cheek: '#A9EDFF' },
    { id: 'chick', name: '小鸡仔', fur: '#FFD24A', fur2: '#C08F14', light: '#E7DCC2', cheek: '#FFE27A' },
    { id: 'frog', name: '小青蛙', fur: '#4FD6A0', fur2: '#248F68', light: '#D3E5DC', cheek: '#8DF0C6' },
    { id: 'owl', name: '小猫头鹰', fur: '#C77DFF', fur2: '#8446C4', light: '#D8D0E8', cheek: '#DDA9FF' },
    { id: 'tiger', name: '小老虎', fur: '#FF8A3D', fur2: '#BE561A', light: '#E6DACB', cheek: '#FFB07A' },
    { id: 'pig', name: '小粉猪', fur: '#E07AB8', fur2: '#9E3F7E', light: '#E5D8E1', cheek: '#F19BD3' }
  ];

  /** 眼睛：一颗紧实的深色瞳仁 + 一点反光，不要大白眼球（更沉稳，也更耐看） */
  function tileEye(ctx, ex, ey, er, pupil) {
    var pr = er * (pupil || 0.92);
    circleFill(ctx, ex, ey, pr, '#241C30');
    circleFill(ctx, ex - er * 0.26, ey - er * 0.24, pr * 0.24, 'rgba(255,255,255,0.72)');
  }

  function tileSmile(ctx, r, y, w, color) {
    ctx.strokeStyle = color || 'rgba(42,32,54,0.55)';
    ctx.lineWidth = Math.max(1, r * 0.055);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-r * w, y);
    ctx.quadraticCurveTo(0, y + r * 0.16, r * w, y);
    ctx.stroke();
  }

  /** 棋盘棋子：cx/cy 为格心，r 为头半径 */
  function drawTileAnimal(ctx, type, x, y, r, alpha) {
    var sp = TILE_ANIMALS[type % TILE_ANIMALS.length];
    var i, sg;

    ctx.save();
    if (alpha != null) ctx.globalAlpha *= alpha;
    ctx.translate(x, y);

    // 落地阴影，格子一层层落下来的时候不飘
    ellipseFill(ctx, 0, r * 0.95, r * 0.70, r * 0.17, 'rgba(6,2,20,0.22)');

    if (sp.id === 'fox') {
      // 三角耳朵
      triFill(ctx, [[-r * 0.86, -r * 0.36], [-r * 0.52, -r * 1.44], [-r * 0.06, -r * 0.72]], sp.fur2);
      triFill(ctx, [[r * 0.86, -r * 0.36], [r * 0.52, -r * 1.44], [r * 0.06, -r * 0.72]], sp.fur2);
      triFill(ctx, [[-r * 0.72, -r * 0.52], [-r * 0.52, -r * 1.14], [-r * 0.26, -r * 0.70]], 'rgba(255,255,255,0.20)');
      triFill(ctx, [[r * 0.72, -r * 0.52], [r * 0.52, -r * 1.14], [r * 0.26, -r * 0.70]], 'rgba(255,255,255,0.20)');
      circleFill(ctx, 0, 0, r, sp.fur);
      ellipseFill(ctx, 0, r * 0.34, r * 0.66, r * 0.48, sp.light);
      tileEye(ctx, -r * 0.33, -r * 0.10, r * 0.15);
      tileEye(ctx, r * 0.33, -r * 0.10, r * 0.15);
      ellipseFill(ctx, 0, r * 0.24, r * 0.11, r * 0.08, '#2A2036');
      tileSmile(ctx, r, r * 0.38, 0.12, 'rgba(42,32,54,0.45)');
    } else if (sp.id === 'seal') {
      ellipseFill(ctx, -r * 1.02, r * 0.16, r * 0.20, r * 0.30, sp.fur2);
      ellipseFill(ctx, r * 1.02, r * 0.16, r * 0.20, r * 0.30, sp.fur2);
      ellipseFill(ctx, 0, 0, r * 1.02, r * 0.95, sp.fur);
      ellipseFill(ctx, 0, r * 0.36, r * 0.74, r * 0.50, sp.light);
      tileEye(ctx, -r * 0.34, -r * 0.12, r * 0.155);
      tileEye(ctx, r * 0.34, -r * 0.12, r * 0.155);
      ellipseFill(ctx, 0, r * 0.20, r * 0.12, r * 0.085, '#2A2036');
      // 胡须
      ctx.strokeStyle = 'rgba(42,32,54,0.35)';
      ctx.lineWidth = Math.max(0.8, r * 0.04);
      for (i = -1; i <= 1; i++) {
        ctx.beginPath(); ctx.moveTo(-r * 0.20, r * 0.32 + i * r * 0.09); ctx.lineTo(-r * 0.62, r * 0.28 + i * r * 0.13); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(r * 0.20, r * 0.32 + i * r * 0.09); ctx.lineTo(r * 0.62, r * 0.28 + i * r * 0.13); ctx.stroke();
      }
      circleFill(ctx, -r * 0.58, r * 0.30, r * 0.11, 'rgba(255,255,255,0.16)');
      circleFill(ctx, r * 0.58, r * 0.30, r * 0.11, 'rgba(255,255,255,0.16)');
    } else if (sp.id === 'chick') {
      // 胎毛
      ctx.strokeStyle = sp.fur2;
      ctx.lineWidth = Math.max(1, r * 0.09);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-r * 0.12, -r * 0.92); ctx.quadraticCurveTo(-r * 0.24, -r * 1.24, -r * 0.40, -r * 1.30);
      ctx.moveTo(r * 0.10, -r * 0.94); ctx.quadraticCurveTo(r * 0.16, -r * 1.26, r * 0.30, -r * 1.34);
      ctx.stroke();
      circleFill(ctx, 0, 0, r, sp.fur);
      ellipseFill(ctx, 0, r * 0.30, r * 0.60, r * 0.44, sp.light);
      tileEye(ctx, -r * 0.33, -r * 0.14, r * 0.15);
      tileEye(ctx, r * 0.33, -r * 0.14, r * 0.15);
      triFill(ctx, [[-r * 0.20, r * 0.18], [r * 0.20, r * 0.18], [0, r * 0.44]], '#FF9A3C');
    } else if (sp.id === 'frog') {
      // 眼睛顶在头上
      circleFill(ctx, -r * 0.56, -r * 0.66, r * 0.42, sp.fur2);
      circleFill(ctx, r * 0.56, -r * 0.66, r * 0.42, sp.fur2);
      ellipseFill(ctx, 0, r * 0.10, r * 0.98, r * 0.86, sp.fur);
      tileEye(ctx, -r * 0.56, -r * 0.66, r * 0.29, 0.5);
      tileEye(ctx, r * 0.56, -r * 0.66, r * 0.29, 0.5);
      ctx.strokeStyle = 'rgba(42,32,54,0.55)';
      ctx.lineWidth = Math.max(1.2, r * 0.075);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(0, r * 0.20, r * 0.34, 0.3, Math.PI - 0.3);
      ctx.stroke();
      circleFill(ctx, -r * 0.16, r * 0.02, r * 0.045, 'rgba(42,32,54,0.5)');
      circleFill(ctx, r * 0.16, r * 0.02, r * 0.045, 'rgba(42,32,54,0.5)');
    } else if (sp.id === 'owl') {
      // 耳羽：又尖又长，跟狐狸的短耳朵分开
      triFill(ctx, [[-r * 0.94, -r * 0.28], [-r * 0.86, -r * 1.62], [-r * 0.20, -r * 0.80]], sp.fur2);
      triFill(ctx, [[r * 0.94, -r * 0.28], [r * 0.86, -r * 1.62], [r * 0.20, -r * 0.80]], sp.fur2);
      circleFill(ctx, 0, 0, r, sp.fur);
      // 一整块浅色脸盘，不要两片像眼白一样的面盘
      ellipseFill(ctx, 0, r * 0.02, r * 0.74, r * 0.62, sp.light);
      circleFill(ctx, -r * 0.30, -r * 0.04, r * 0.20, 'rgba(30,22,44,0.13)');
      circleFill(ctx, r * 0.30, -r * 0.04, r * 0.20, 'rgba(30,22,44,0.13)');
      tileEye(ctx, -r * 0.30, -r * 0.03, r * 0.11, 0.95);
      tileEye(ctx, r * 0.30, -r * 0.03, r * 0.11, 0.95);
      triFill(ctx, [[-r * 0.14, r * 0.26], [r * 0.14, r * 0.26], [0, r * 0.48]], '#FF9A3C');
      // 胸口的羽毛纹
      ctx.strokeStyle = 'rgba(255,255,255,0.26)';
      ctx.lineWidth = Math.max(1, r * 0.05);
      ctx.beginPath();
      ctx.arc(0, r * 0.96, r * 0.30, Math.PI * 1.18, Math.PI * 1.82);
      ctx.stroke();
    } else if (sp.id === 'tiger') {
      circleFill(ctx, -r * 0.64, -r * 0.74, r * 0.32, sp.fur2);
      circleFill(ctx, r * 0.64, -r * 0.74, r * 0.32, sp.fur2);
      circleFill(ctx, -r * 0.64, -r * 0.74, r * 0.17, sp.light);
      circleFill(ctx, r * 0.64, -r * 0.74, r * 0.17, sp.light);
      circleFill(ctx, 0, 0, r, sp.fur);
      // 额头和脸颊的虎纹
      ctx.strokeStyle = 'rgba(70,38,18,0.62)';
      ctx.lineWidth = Math.max(1, r * 0.075);
      ctx.lineCap = 'round';
      for (i = -1; i <= 1; i++) {
        ctx.beginPath();
        ctx.moveTo(i * r * 0.24, -r * 0.72);
        ctx.lineTo(i * r * 0.30, -r * 0.46);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.moveTo(-r * 0.92, -r * 0.10); ctx.lineTo(-r * 0.66, -r * 0.02);
      ctx.moveTo(r * 0.92, -r * 0.10); ctx.lineTo(r * 0.66, -r * 0.02);
      ctx.stroke();
      ellipseFill(ctx, 0, r * 0.36, r * 0.62, r * 0.44, sp.light);
      tileEye(ctx, -r * 0.33, -r * 0.16, r * 0.145);
      tileEye(ctx, r * 0.33, -r * 0.16, r * 0.145);
      triFill(ctx, [[-r * 0.11, r * 0.20], [r * 0.11, r * 0.20], [0, r * 0.30]], '#5C3320');
      tileSmile(ctx, r, r * 0.42, 0.16, 'rgba(60,35,20,0.55)');
    } else {
      // 小猪：耷拉的圆耳朵 + 大大的猪鼻子
      ctx.save();
      ctx.translate(-r * 0.78, -r * 0.52);
      ctx.rotate(-0.6);
      ellipseFill(ctx, 0, 0, r * 0.34, r * 0.22, sp.fur2);
      ctx.restore();
      ctx.save();
      ctx.translate(r * 0.78, -r * 0.52);
      ctx.rotate(0.6);
      ellipseFill(ctx, 0, 0, r * 0.34, r * 0.22, sp.fur2);
      ctx.restore();
      circleFill(ctx, 0, -r * 0.06, r, sp.fur);
      tileEye(ctx, -r * 0.36, -r * 0.22, r * 0.15);
      tileEye(ctx, r * 0.36, -r * 0.22, r * 0.15);
      // 猪鼻子
      ellipseFill(ctx, 0, r * 0.30, r * 0.36, r * 0.27, sp.fur2);
      ellipseFill(ctx, 0, r * 0.30, r * 0.29, r * 0.20, 'rgba(255,255,255,0.18)');
      circleFill(ctx, -r * 0.11, r * 0.30, r * 0.05, 'rgba(90,32,80,0.72)');
      circleFill(ctx, r * 0.11, r * 0.30, r * 0.05, 'rgba(90,32,80,0.72)');
    }

    // 顶部只留一层很薄的面光，别做成糖果果冻
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(-r * 0.30, -r * 0.54, r * 0.30, r * 0.16, -0.5, 0, TAU);
    ctx.fillStyle = 'rgba(255,255,255,0.15)';
    ctx.fill();
    ctx.restore();

    // 上下压一点明暗，脸有体积，不是一枚贴纸
    ctx.save();
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, TAU);
    ctx.clip();
    var lg = ctx.createLinearGradient(0, -r, 0, r);
    lg.addColorStop(0, 'rgba(255,250,240,0.07)');
    lg.addColorStop(0.48, 'rgba(255,250,240,0)');
    lg.addColorStop(1, 'rgba(10,6,24,0.07)');
    ctx.fillStyle = lg;
    ctx.fillRect(-r, -r, r * 2, r * 2);
    ctx.restore();

    ctx.restore();
  }

  /* ---------------- 关卡地图上的 X ---------------- */

  function drawMarkX(ctx, x, y, s, color, alpha, width) {
    ctx.save();
    if (alpha != null) ctx.globalAlpha *= alpha;
    ctx.strokeStyle = color || '#B4362C';
    ctx.lineWidth = width || s * 0.34;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x - s * 0.5, y - s * 0.5);
    ctx.lineTo(x + s * 0.5, y + s * 0.5);
    ctx.moveTo(x + s * 0.5, y - s * 0.5);
    ctx.lineTo(x - s * 0.5, y + s * 0.5);
    ctx.stroke();
    ctx.restore();
  }

  /* ---------------- 关卡地图底图 ---------------- */

  function islandPath(ctx, w, h) {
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

  function mountain(ctx, x, y, s) {
    ctx.beginPath();
    ctx.moveTo(x - s, y);
    ctx.lineTo(x, y - s * 1.18);
    ctx.lineTo(x + s, y);
    ctx.closePath();
    ctx.fillStyle = '#C0A077';
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x, y - s * 1.18);
    ctx.lineTo(x + s, y);
    ctx.lineTo(x + s * 0.12, y);
    ctx.closePath();
    ctx.fillStyle = 'rgba(104,74,40,0.30)';
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x - s * 0.34, y - s * 0.74);
    ctx.lineTo(x, y - s * 1.18);
    ctx.lineTo(x + s * 0.34, y - s * 0.74);
    ctx.closePath();
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.fill();
  }

  function palm(ctx, x, y, s) {
    ctx.save();
    ctx.strokeStyle = '#8C6A3E';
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
      ctx.fillStyle = 'rgba(104,148,88,0.9)';
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }

  function compass(ctx, x, y, s) {
    ctx.save();
    ctx.translate(x, y);
    ctx.strokeStyle = 'rgba(120,84,42,0.55)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(0, 0, s, 0, TAU);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, s * 0.72, 0, TAU);
    ctx.stroke();

    triFill(ctx, [[0, -s * 0.86], [s * 0.20, 0], [-s * 0.20, 0]], '#B4362C');
    triFill(ctx, [[0, s * 0.86], [s * 0.20, 0], [-s * 0.20, 0]], 'rgba(120,84,42,0.55)');
    ctx.restore();
  }

  /** 画一整张关卡地图底图（羊皮纸海岛风），坐标原点在左上角 */
  function drawMapArt(ctx, w, h) {
    var i;

    // 旧纸
    var g = ctx.createLinearGradient(0, 0, w * 0.5, h);
    g.addColorStop(0, '#F7E8C6');
    g.addColorStop(0.5, '#EAD2A2');
    g.addColorStop(1, '#D4B47E');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    // 海面底色
    ctx.fillStyle = 'rgba(112,168,186,0.26)';
    ctx.fillRect(0, 0, w, h);

    // 波浪
    ctx.strokeStyle = 'rgba(88,140,162,0.40)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    for (i = 0; i < 26; i++) {
      var wx = ((i * 0.37) % 0.94 + 0.03) * w;
      var wy = ((i * 0.61) % 0.92 + 0.04) * h;
      ctx.moveTo(wx - 6, wy);
      ctx.quadraticCurveTo(wx, wy - 3.2, wx + 6, wy);
    }
    ctx.stroke();

    // 岛
    islandPath(ctx, w, h);
    var ig = ctx.createLinearGradient(0, h * 0.1, 0, h);
    ig.addColorStop(0, '#F0DCAE');
    ig.addColorStop(0.55, '#E5C88F');
    ig.addColorStop(1, '#D9B77C');
    ctx.fillStyle = ig;
    ctx.fill();

    ctx.save();
    islandPath(ctx, w, h);
    ctx.strokeStyle = 'rgba(180,140,90,0.45)';
    ctx.lineWidth = 7;
    ctx.stroke();
    ctx.restore();

    islandPath(ctx, w, h);
    ctx.strokeStyle = 'rgba(120,84,42,0.55)';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // 岛内细节
    ctx.save();
    islandPath(ctx, w, h);
    ctx.clip();

    // 草地
    ctx.fillStyle = 'rgba(146,178,110,0.30)';
    ctx.beginPath();
    ctx.arc(w * 0.38, h * 0.46, w * 0.19, 0, TAU);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(w * 0.70, h * 0.62, w * 0.14, 0, TAU);
    ctx.fill();

    // 小河
    ctx.strokeStyle = 'rgba(96,150,170,0.55)';
    ctx.lineWidth = Math.max(2, w * 0.011);
    ctx.beginPath();
    ctx.moveTo(w * 0.55, h * 0.20);
    ctx.bezierCurveTo(w * 0.50, h * 0.40, w * 0.64, h * 0.55, w * 0.58, h * 0.72);
    ctx.bezierCurveTo(w * 0.55, h * 0.82, w * 0.60, h * 0.88, w * 0.62, h * 0.94);
    ctx.stroke();

    // 山
    mountain(ctx, w * 0.30, h * 0.44, w * 0.075);
    mountain(ctx, w * 0.40, h * 0.40, w * 0.095);
    mountain(ctx, w * 0.22, h * 0.53, w * 0.060);

    // 树
    palm(ctx, w * 0.18, h * 0.74, w * 0.055);
    palm(ctx, w * 0.83, h * 0.66, w * 0.050);
    palm(ctx, w * 0.76, h * 0.36, w * 0.042);

    // 虚线小路
    ctx.strokeStyle = 'rgba(150,96,40,0.55)';
    ctx.lineWidth = Math.max(1.5, w * 0.007);
    if (ctx.setLineDash) ctx.setLineDash([w * 0.014, w * 0.016]);
    ctx.beginPath();
    ctx.moveTo(w * 0.16, h * 0.82);
    ctx.bezierCurveTo(w * 0.34, h * 0.72, w * 0.30, h * 0.50, w * 0.50, h * 0.46);
    ctx.bezierCurveTo(w * 0.68, h * 0.42, w * 0.68, h * 0.64, w * 0.84, h * 0.60);
    ctx.stroke();
    if (ctx.setLineDash) ctx.setLineDash([]);

    ctx.restore();

    // 罗盘
    compass(ctx, w * 0.865, h * 0.165, Math.min(w, h) * 0.072);

    // 内边框
    ctx.strokeStyle = 'rgba(120,84,42,0.32)';
    ctx.lineWidth = 1.4;
    if (ctx.setLineDash) ctx.setLineDash([6, 6]);
    roundRectPath(ctx, 7, 7, w - 14, h - 14, 8);
    ctx.stroke();
    if (ctx.setLineDash) ctx.setLineDash([]);

    // 纸面暗角
    var vg = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.35, w / 2, h / 2, Math.max(w, h) * 0.72);
    vg.addColorStop(0, 'rgba(120,84,42,0)');
    vg.addColorStop(1, 'rgba(120,84,42,0.22)');
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, w, h);
  }

  /* ---------------- 炸弹 ---------------- */

  /** 星爆路径：n 个尖角的爆炸形 */
  function burstPath(ctx, cx, cy, R, r2, n, rot) {
    ctx.beginPath();
    for (var i = 0; i < n * 2; i++) {
      var rad = (i % 2 === 0) ? R : r2;
      var a = rot + (i * Math.PI) / n;
      var px = cx + Math.cos(a) * rad;
      var py = cy + Math.sin(a) * rad;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
  }

  /**
   * 叠在小动物上的炸弹标记。size 1 = 小炸弹（3×3），2 = 大炸弹（5×5）。
   * 小动物本体保持原样（颜色要看得出来，否则玩家不知道它能和谁消），
   * 外面套一圈旋转的星光环，右上角别一枚「爆炸星」徽标：
   * 小炸弹是金色八角星，大炸弹是红金色十二角星加轨道火花。
   */
  /**
   * 条纹：横条清一整行、竖条清一整列，两条白色箭头带指方向，
   * 冷蓝色调，跟炸弹的暖橙一眼就能分开。
   */
  function drawStripe(ctx, x, y, r, dir, time) {
    var t = time || 0;
    var pulse = 0.5 + 0.5 * Math.sin(t * 4.4);
    var accent = '143,227,255';

    ctx.save();
    ctx.translate(x, y);

    var glow = ctx.createRadialGradient(0, 0, r * 0.4, 0, 0, r * 1.6);
    glow.addColorStop(0, 'rgba(' + accent + ',' + (0.26 + 0.12 * pulse).toFixed(3) + ')');
    glow.addColorStop(1, 'rgba(' + accent + ',0)');
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.6, 0, TAU);
    ctx.fillStyle = glow;
    ctx.fill();

    ctx.beginPath();
    ctx.arc(0, 0, r * 1.06, 0, TAU);
    ctx.lineWidth = Math.max(1.6, r * 0.1);
    ctx.strokeStyle = 'rgba(' + accent + ',' + (0.55 + 0.3 * pulse).toFixed(3) + ')';
    ctx.stroke();

    ctx.save();
    if (dir !== 1) ctx.rotate(Math.PI / 2);

    var a = (0.55 + 0.35 * pulse).toFixed(3);
    var white = 'rgba(255,255,255,' + a + ')';

    // out > 0 时画一圈深色描边，浅色小动物上也看得清
    function bands(color, out) {
      ctx.fillStyle = color;
      for (var i = 0; i < 2; i++) {
        var off = (i ? 1 : -1) * r * 0.40;
        var flow = Math.sin(t * 5 + i * Math.PI) * r * 0.10;
        var k = 1 + out;
        roundRectPath(ctx, -r * 0.80 * k + flow, off - r * 0.13 * k, r * 1.60 * k, r * 0.26 * k, r * 0.13 * k);
        ctx.fill();
        triFill(ctx, [
          [r * 0.86 * k + flow, off],
          [r * 0.62 * k + flow, off - r * 0.25 * k],
          [r * 0.62 * k + flow, off + r * 0.25 * k]
        ], color);
        triFill(ctx, [
          [-r * 0.86 * k + flow, off],
          [-r * 0.62 * k + flow, off - r * 0.25 * k],
          [-r * 0.62 * k + flow, off + r * 0.25 * k]
        ], color);
      }
    }
    bands('rgba(6,30,54,0.55)', 0.09);
    bands(white, 0);
    ctx.restore();
    ctx.restore();
  }

  /** 彩虹果冻：六色扇面缓慢旋转的糖球，外圈有星点 */
  function drawRainbow(ctx, x, y, r, time) {
    var t = time || 0;
    var cols = ['#FF8FA8', '#FFC46B', '#FFE97A', '#8BE8A0', '#7FD8FF', '#B49BFF'];
    var i;

    ctx.save();
    ctx.translate(x, y);

    var g = ctx.createRadialGradient(0, 0, r * 0.2, 0, 0, r * 1.5);
    g.addColorStop(0, 'rgba(255,255,255,0.50)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.5, 0, TAU);
    ctx.fillStyle = g;
    ctx.fill();

    ctx.save();
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.02, 0, TAU);
    ctx.clip();
    for (i = 0; i < cols.length; i++) {
      var a0 = t * 0.6 + i * (TAU / cols.length);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, r * 1.05, a0, a0 + TAU / cols.length + 0.01);
      ctx.closePath();
      ctx.fillStyle = cols[i];
      ctx.fill();
    }
    ellipseFill(ctx, 0, -r * 0.34, r * 0.60, r * 0.28, 'rgba(255,255,255,0.45)');
    ctx.restore();

    ctx.beginPath();
    ctx.arc(0, 0, r * 1.04, 0, TAU);
    ctx.lineWidth = Math.max(1.8, r * 0.12);
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.stroke();

    for (i = 0; i < 5; i++) {
      var ang = t * 1.4 + i * (TAU / 5);
      var rr = r * 1.22;
      circleFill(ctx, Math.cos(ang) * rr, Math.sin(ang) * rr, Math.max(1.2, r * 0.09), 'rgba(255,255,255,0.9)');
    }
    ctx.restore();
  }

  function drawBomb(ctx, x, y, r, size, time) {
    var big = size >= 2;
    var t = time || 0;
    var pulse = 0.5 + 0.5 * Math.sin(t * (big ? 5.2 : 4.2));
    var accent = big ? '255,92,84' : '255,186,62';

    ctx.save();
    ctx.translate(x, y);

    // 背后的光晕：大炸弹更大更红，小炸弹是暖金黄
    var glowR = r * (big ? 1.85 : 1.5);
    var ga = big ? 0.34 + 0.16 * pulse : 0.22 + 0.12 * pulse;
    var glow = ctx.createRadialGradient(0, 0, r * 0.45, 0, 0, glowR);
    glow.addColorStop(0, 'rgba(' + accent + ',' + ga.toFixed(3) + ')');
    glow.addColorStop(0.55, 'rgba(' + accent + ',' + (ga * 0.4).toFixed(3) + ')');
    glow.addColorStop(1, 'rgba(' + accent + ',0)');
    ctx.beginPath();
    ctx.arc(0, 0, glowR, 0, TAU);
    ctx.fillStyle = glow;
    ctx.fill();

    // 实心粗环：把炸弹格子圈成一颗「元素球」
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.04, 0, TAU);
    ctx.lineWidth = Math.max(1.8, r * (big ? 0.14 : 0.11));
    ctx.strokeStyle = 'rgba(' + accent + ',' + (0.62 + 0.26 * pulse).toFixed(3) + ')';
    ctx.stroke();
    if (big) {
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.95, 0, TAU);
      ctx.lineWidth = Math.max(1, r * 0.05);
      ctx.strokeStyle = 'rgba(255,240,190,0.55)';
      ctx.stroke();
    }

    // 外圈旋转的虚线星光
    ctx.save();
    ctx.rotate(t * (big ? 0.5 : 0.32));
    ctx.setLineDash([r * 0.22, r * 0.26]);
    ctx.beginPath();
    ctx.arc(0, 0, r * (1.26 + 0.04 * pulse), 0, TAU);
    ctx.lineWidth = Math.max(1.4, r * (big ? 0.09 : 0.07));
    ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(' + accent + ',' + (0.5 + 0.3 * pulse).toFixed(3) + ')';
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    // 大炸弹：环外再撒一圈小火花
    if (big) {
      for (var s = 0; s < 8; s++) {
        var a0 = (s / 8) * TAU - t * 0.7;
        var rr = r * (1.52 + 0.05 * pulse);
        var px = Math.cos(a0) * rr;
        var py = Math.sin(a0) * rr;
        burstPath(ctx, px, py, r * 0.12, r * 0.05, 4, a0);
        ctx.fillStyle = 'rgba(255,190,90,' + (0.5 + 0.35 * pulse).toFixed(3) + ')';
        ctx.fill();
      }
    }

    // ---- 右上角的爆炸星徽标（压在格内，不会被邻居盖住）----
    var bx = r * 0.70;
    var by = -r * 0.70;
    var br = r * (big ? 0.64 : 0.50);

    // 深色底衬，浅色小动物上也看得清
    circleFill(ctx, bx, by, br * 1.05, 'rgba(12,6,26,0.42)');

    // 外层星
    var g = ctx.createRadialGradient(bx, by, br * 0.08, bx, by, br);
    if (big) {
      g.addColorStop(0, '#FFF3B0');
      g.addColorStop(0.45, '#FFB13C');
      g.addColorStop(1, '#F2483C');
    } else {
      g.addColorStop(0, '#FFF8D6');
      g.addColorStop(0.5, '#FFD45E');
      g.addColorStop(1, '#F59A22');
    }
    var spin = big ? t * 0.9 : t * 0.55;
    burstPath(ctx, bx, by, br * (1 + 0.05 * pulse), br * 0.55, big ? 12 : 8, spin);
    ctx.fillStyle = g;
    ctx.fill();
    ctx.lineWidth = Math.max(1.6, br * 0.2);
    ctx.strokeStyle = 'rgba(255,255,255,0.92)';
    ctx.stroke();

    // 内层星（反向转，做出闪动的层次）
    burstPath(ctx, bx, by, br * 0.52, br * 0.26, 6, -spin * 1.6);
    ctx.fillStyle = 'rgba(255,250,230,' + (0.30 + 0.25 * pulse).toFixed(3) + ')';
    ctx.fill();

    // 正中亮点
    circleFill(ctx, bx, by, br * 0.20, '#FFFFFF');
    circleFill(ctx, bx, by, br * 0.09, big ? '#FF5A4A' : '#FF9A2E');

    // 大炸弹：星星上再绕两颗小卫星
    if (big) {
      for (var q = 0; q < 2; q++) {
        var aa = t * 1.6 + q * Math.PI;
        var ox = bx + Math.cos(aa) * br * 1.35;
        var oy = by + Math.sin(aa) * br * 0.5;
        circleFill(ctx, ox, oy, br * 0.09, 'rgba(255,240,190,0.9)');
      }
    }

    ctx.restore();
  }

  /* ---------------- 家具 / 小屋 ---------------- */

  var FURN_COLOR = {
    wall_mint: '#CFEFE0',
    wall_sunset: '#FFD9B0',
    wall_star: '#2E3566',
    wall_forest: '#3B6B4A',
    wall_aurora: '#16324A',
    floor_wood: '#E0B77E',
    floor_tile: '#D8E4EC',
    floor_carpet: '#E8B8C8',
    floor_plank: '#D8B187',
    floor_sakura: '#FFD9E4',
    floor_marble: '#E9EFF6',
    floor_n1: '#E6C79A', floor_n2: '#EEDFC8', floor_n3: '#CFDCE4',
    floor_n4: '#3A3F4A', floor_n5: '#D9B27E', floor_n6: '#E8DCC4'
  };

  function furnColor(id, fallback) {
    return FURN_COLOR[id] || fallback;
  }

  /** #RRGGBB + 透明度 -> rgba() */
  function hexA(hex, a) {
    if (!hex || hex.charAt(0) !== '#') return 'rgba(255,255,255,' + a + ')';
    var n = parseInt(hex.slice(1), 16);
    return 'rgba(' + ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')';
  }

  /** 墙纸：底色 + 花纹。房间里和商店小图用同一套画法 */
  var WALL_STYLE = {
    wall_mint: { base: '#CFEFE0', accent: '#B2E2CB', kind: 'plain' },
    wall_sky: { base: '#CDE7F8', accent: '#A9D3EE', kind: 'plain' },
    wall_blush: { base: '#FFE0D8', accent: '#F9C3B4', kind: 'plain' },
    wall_sunset: { base: '#FFD9B0', accent: '#FF9F6B', kind: 'sunset' },
    wall_star: { base: '#2E3566', accent: '#FFE9A8', kind: 'star' },
    wall_cloud: { base: '#D9E9FA', accent: '#FFFFFF', kind: 'cloud' },
    wall_stripe: { base: '#F2F8FD', accent: '#A9CDE6', kind: 'stripe' },
    wall_dot: { base: '#FDF0F5', accent: '#F2B9CE', kind: 'dot' },
    wall_brick: { base: '#C97B5E', accent: '#A45E47', kind: 'brick' },
    wall_floral: { base: '#FCF4E6', accent: '#E9A9B8', kind: 'floral' },
    wall_forest: { base: '#3B6B4A', accent: '#28503A', kind: 'forest' },
    wall_aurora: { base: '#16324A', accent: '#8FE3C8', kind: 'aurora' },
    wall_n1: { base: '#FFF1DE', accent: '#EFDCBE', kind: 'plain' },
    wall_n2: { base: '#F6EDE0', accent: '#DECDB6', kind: 'stripe' },
    wall_n3: { base: '#E7F1F9', accent: '#B9D5EA', kind: 'brick' },
    wall_n4: { base: '#EAF3E2', accent: '#A9C9A0', kind: 'floral' },
    wall_n5: { base: '#2A2440', accent: '#8C7BFF', kind: 'aurora' },
    wall_n6: { base: '#FFE9CF', accent: '#E9A55C', kind: 'sunset' },
    wall_n7: { base: '#1D2340', accent: '#8FA8FF', kind: 'star' }
  };

  /** 在 (x, y, w, h) 这块墙面上画花纹；调用前底色已经铺好 */
  function drawWallPat(ctx, ws, x, y, w, h, t) {
    var kind = ws.kind;
    var ac = ws.accent;
    var i, j, px, py;
    if (kind === 'plain') return;

    if (kind === 'stripe') {
      var sw = Math.max(3, h * 0.085);
      var gap = sw * 2.1;
      for (var sx = x - h; sx < x + w + h; sx += gap) {
        ctx.beginPath();
        ctx.moveTo(sx, y);
        ctx.lineTo(sx - h * 0.32, y + h);
        ctx.lineTo(sx - h * 0.32 + sw, y + h);
        ctx.lineTo(sx + sw, y);
        ctx.closePath();
        ctx.fillStyle = hexA(ac, 0.55);
        ctx.fill();
      }
    } else if (kind === 'dot') {
      var sp = Math.max(12, Math.min(w, h) * 0.20);
      var dr = Math.max(1.6, sp * 0.17);
      for (j = 0; y + j * sp < y + h + sp; j++) {
        py = y + sp * 0.6 + j * sp * 0.85;
        if (py > y + h) break;
        var off = (j % 2) * sp * 0.5;
        for (i = 0; x + off + i * sp < x + w + sp; i++) {
          px = x + off + i * sp + sp * 0.2;
          if (px > x + w) break;
          circleFill(ctx, px, py, dr, hexA(ac, 0.7));
        }
      }
    } else if (kind === 'brick') {
      var rh = Math.max(10, h * 0.24);
      var bw = Math.max(30, w * 0.15);
      ctx.strokeStyle = hexA(ac, 0.85);
      ctx.lineWidth = Math.max(1, h * 0.012);
      for (j = 0; y + j * rh <= y + h; j++) {
        py = y + j * rh;
        ctx.beginPath(); ctx.moveTo(x, py); ctx.lineTo(x + w, py); ctx.stroke();
        var bo = (j % 2) * bw * 0.5;
        for (i = 0; x + bo + i * bw < x + w; i++) {
          px = x + bo + i * bw;
          ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px, Math.min(py + rh, y + h)); ctx.stroke();
        }
      }
      ctx.strokeStyle = 'rgba(255,255,255,0.12)';
      for (j = 0; y + j * rh <= y + h; j++) {
        py = y + j * rh;
        ctx.beginPath(); ctx.moveTo(x, py + 1); ctx.lineTo(x + w, py + 1); ctx.stroke();
      }
    } else if (kind === 'floral') {
      var fs = Math.max(14, Math.min(w, h) * 0.20);
      var fr = Math.max(1.2, fs * 0.11);
      for (j = 0; y + j * fs < y + h; j++) {
        py = y + fs * (0.45 + j * 0.95);
        if (py > y + h) break;
        var fo = (j % 2) * fs * 0.5;
        for (i = 0; x + fo + i * fs < x + w; i++) {
          px = x + fo + i * fs + fs * 0.3;
          if (px > x + w) break;
          for (var pe = 0; pe < 5; pe++) {
            var pa = pe / 5 * Math.PI * 2 + (j + i) * 0.3;
            circleFill(ctx, px + Math.cos(pa) * fr * 1.6, py + Math.sin(pa) * fr * 1.6, fr, hexA(ac, 0.75));
          }
          circleFill(ctx, px, py, fr * 0.8, '#FFD166');
        }
      }
    } else if (kind === 'cloud') {
      for (j = 0; j < 3; j++) {
        for (i = 0; i < 3; i++) {
          px = x + w * (0.12 + i * 0.36 + (j % 2) * 0.12);
          py = y + h * (0.18 + j * 0.24);
          ellipseFill(ctx, px, py, w * 0.075, w * 0.028, 'rgba(255,255,255,0.75)');
          ellipseFill(ctx, px - w * 0.03, py + w * 0.006, w * 0.04, w * 0.02, 'rgba(255,255,255,0.7)');
        }
      }
    } else if (kind === 'star') {
      for (i = 0; i < 26; i++) {
        px = x + ((i * 37) % 100) / 100 * w;
        py = y + ((i * 53) % 100) / 100 * h;
        circleFill(ctx, px, py, 0.8 + (i % 3) * 0.5, hexA(ac, 0.85));
        if (i % 7 === 0) drawStar(ctx, px, py, 2.4, true, '#FFF3C4', 0.9);
      }
    } else if (kind === 'sunset') {
      var sg2 = ctx.createLinearGradient(0, y, 0, y + h);
      sg2.addColorStop(0, '#FFB88A');
      sg2.addColorStop(0.6, 'rgba(255,217,176,0.35)');
      sg2.addColorStop(1, 'rgba(255,217,176,0)');
      ctx.fillStyle = sg2;
      ctx.fillRect(x, y, w, h);
      circleFill(ctx, x + w * 0.78, y + h * 0.34, Math.min(w, h) * 0.09, 'rgba(255,240,190,0.9)');
    } else if (kind === 'forest') {
      var tn = Math.max(3, Math.round(w / (h * 0.42)));
      for (i = 0; i < tn; i++) {
        px = x + w * ((i + 0.5) / tn);
        var th = h * (0.42 + (i % 3) * 0.12);
        var tw = th * 0.42;
        triFill(ctx, [[px - tw, y + h], [px + tw, y + h], [px, y + h - th]], hexA(ac, 0.9));
        triFill(ctx, [[px - tw * 0.82, y + h - th * 0.38], [px + tw * 0.82, y + h - th * 0.38], [px, y + h - th * 1.18]], hexA(ac, 0.75));
        ctx.fillStyle = 'rgba(90,60,35,0.7)';
        ctx.fillRect(px - tw * 0.10, y + h - th * 0.22, tw * 0.20, th * 0.22);
      }
      for (i = 0; i < 6; i++) circleFill(ctx, x + ((i * 31) % 90) / 100 * w, y + h * (0.12 + (i % 3) * 0.1), 1.4, 'rgba(255,240,180,0.7)');
    } else if (kind === 'aurora') {
      var ag2 = ctx.createLinearGradient(0, y, 0, y + h);
      ag2.addColorStop(0, hexA(ac, 0.55));
      ag2.addColorStop(0.45, 'rgba(120,160,255,0.30)');
      ag2.addColorStop(1, 'rgba(20,40,70,0)');
      ctx.fillStyle = ag2;
      ctx.fillRect(x, y, w, h);
      for (i = 0; i < 2; i++) {
        ctx.beginPath();
        ctx.moveTo(x, y + h * (0.30 + i * 0.22));
        for (j = 0; j <= 6; j++) {
          px = x + w * j / 6;
          py = y + h * (0.30 + i * 0.22) + Math.sin(j * 1.2 + i * 1.7 + t * 0.6) * h * 0.06;
          ctx.lineTo(px, py);
        }
        ctx.strokeStyle = hexA(ac, 0.35 - i * 0.1);
        ctx.lineWidth = Math.max(2, h * 0.045);
        ctx.stroke();
      }
      for (i = 0; i < 18; i++) {
        px = x + ((i * 41) % 100) / 100 * w;
        py = y + ((i * 29) % 100) / 100 * h * 0.8;
        circleFill(ctx, px, py, 0.9, 'rgba(255,255,255,0.85)');
      }
    }
  }

  /* ---------------- 1.0.56：窗户 12 款 ----------------
     窗户从「房间自带」改成商店里的商品。画法是一套纯 Canvas 矢量（无贴图）：
     墙上挂的、商店格子里缩略的，走的都是下面这个 drawWindowArt，一款一个轮廓，
     转成灰度以后也认得出来（方 / 圆 / 半圆 / 三面透视 / 三圆 / 菱形格 / 通高 / 放射扇 / 斜置）。
     全部静态：没有逐帧动画，没有 shadowBlur，只用低透明白/暖色多边形做地面光斑。 */
  var WIN_CREAM = '#FFF9EC';
  var WIN_CREAM_EDGE = '#E4D3B4';
  var WIN_SKY_TOP = '#CFEDFF';
  var WIN_SKY_BOT = '#93D2F0';
  var WIN_BRASS = '#C9A15C';
  var WIN_PINK = '#E8B7C2';
  var WIN_PINK_DK = '#E39AAB';
  var WIN_PINK_LT = '#F7D5DC';
  var WIN_WOOD = '#B98A55';
  var WIN_BUBBLE = '#9CC7DC';
  var WIN_GOLD = '#C79A4E';
  var WIN_STONE = '#BFAE8C';
  var WIN_NIGHT_TOP = '#8FB6D8';
  var WIN_NIGHT_BOT = '#4B6E92';

  /** 窗玻璃里的天：一块竖向渐变（窗口坐标） */
  function winSky(ctx, x, y, w, h, top, bot) {
    var g = ctx.createLinearGradient(0, y, 0, y + h);
    g.addColorStop(0, top);
    g.addColorStop(1, bot);
    ctx.fillStyle = g;
    ctx.fillRect(x, y, w, h);
  }

  /** 12 款窗户的唯一画法。id 认不出就不画（宁可空着，也不画成一扇错的窗）。
   *  画法照美术 2026-11-18 的审校稿（`window-styles-v2.js` 的 drawWindowBase），
   *  外加一条统一外轮廓 `#8C6E4A`：奶油框在浅色墙纸上只有 1.02–1.22:1，
   *  描一圈深棕边以后最差也有 3.09:1，窗框不会「消失」。
   *  轮廓只描窗本身；落地窗 / 天窗的地面光斑、太阳光点不描。 */
  // 1.0.58：轮廓不再用一个固定色——四章「一亮三暗」，固定 #8C6E4A 在沙地 #E8C79A 上
  // 只有 2.94:1。改成按底取色：地面亮度 > 0.45 用深色 #0A1A22，≤ 0.45 用浅色 #F2E6DC。
  var WIN_OUTLINE = '#8C6E4A';
  var WIN_OUTLINE_W = 2.4;

  function winLuma(hex) {
    if (!hex || hex.charAt(0) !== '#' || hex.length < 7) return 0.5;
    var r = parseInt(hex.slice(1, 3), 16) / 255;
    var g = parseInt(hex.slice(3, 5), 16) / 255;
    var b = parseInt(hex.slice(5, 7), 16) / 255;
    function f(v) { return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
  }

  /** 房间在画窗户前调一次：按这一间的地面亮度挑轮廓色 */
  function setWindowOutline(floorColor) {
    WIN_OUTLINE = winLuma(floorColor) > 0.45 ? '#0A1A22' : '#F2E6DC';
  }

  /** 把当前 path 描成外轮廓（只给窗户最外层的形状用） */
  function winRim(ctx) {
    ctx.strokeStyle = WIN_OUTLINE;
    ctx.lineWidth = WIN_OUTLINE_W;
    ctx.stroke();
  }

  function drawWindowArt(ctx, id) {
    ctx.save();
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    if (id === 'window_n1') {
      // 小气窗：24×21 的盒子 + 厚奶油框，2 格（1.0.56 按审校放大了一档）
      roundRectPath(ctx, -12, -10.5, 24, 21, 2.8); winRim(ctx);
      ctx.fillStyle = WIN_CREAM; ctx.fill();
      ctx.strokeStyle = WIN_CREAM_EDGE; ctx.lineWidth = 3.2; ctx.stroke();
      ctx.save(); roundRectPath(ctx, -10.3, -8.9, 20.6, 17.8, 1.8); ctx.clip();
      winSky(ctx, -10.3, -8.9, 20.6, 17.8, WIN_SKY_TOP, WIN_SKY_BOT);
      circleFill(ctx, 4.2, -4.4, 3.2, 'rgba(255,250,205,0.9)'); ctx.restore();
      ctx.strokeStyle = '#F3E6CC'; ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.moveTo(0, -8.9); ctx.lineTo(0, 8.9); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.95)'; ctx.lineWidth = 1.1; ctx.stroke();
      roundRectPath(ctx, -13.5, 10, 27, 2.8, 1.4); ctx.fillStyle = '#E9D9BC'; ctx.fill();
    } else if (id === 'window_n2') {
      // 百叶窗：细框 + 7 条横叶片 + 拉绳，没有竖棂
      roundRectPath(ctx, -13, -13, 26, 26, 2); winRim(ctx);
      ctx.fillStyle = '#F4EFE4'; ctx.fill();
      ctx.strokeStyle = '#D9C9AC'; ctx.lineWidth = 2; ctx.stroke();
      ctx.save(); roundRectPath(ctx, -11.5, -11.5, 23, 23, 1.2); ctx.clip();
      winSky(ctx, -11.5, -11.5, 23, 23, '#DCF1FF', '#A8D8F2');
      for (var bl = 0; bl < 7; bl++) {
        var by = -11.5 + bl * 3.5;
        var bg = ctx.createLinearGradient(0, by, 0, by + 3.2);
        bg.addColorStop(0, '#FBF6EA'); bg.addColorStop(1, '#DCCCAE');
        ctx.fillStyle = bg;
        ctx.fillRect(-12, by, 24, 3.1);
        ctx.strokeStyle = 'rgba(160,140,110,0.45)'; ctx.lineWidth = 0.6;
        ctx.beginPath(); ctx.moveTo(-11.5, by + 3.1); ctx.lineTo(11.5, by + 3.1); ctx.stroke();
      }
      ctx.restore();
      roundRectPath(ctx, -14.4, -3, 2.6, 6, 1.2); ctx.fillStyle = '#C9B48C'; ctx.fill();
      roundRectPath(ctx, -14.4, -13.5, 2.6, 3, 1.2); ctx.fillStyle = '#C9B48C'; ctx.fill();
      circleFill(ctx, -13.1, -3.6, 1, '#8E7A52');
    } else if (id === 'window_round') {
      // 圆窗：黄铜舷窗圈 + 十字棂 + 8 颗铆钉
      ctx.beginPath(); ctx.arc(0, 0, 13, 0, TAU); winRim(ctx);
      ctx.fillStyle = WIN_CREAM; ctx.fill();
      ctx.strokeStyle = WIN_BRASS; ctx.lineWidth = 3.2; ctx.stroke();
      ctx.save(); ctx.beginPath(); ctx.arc(0, 0, 11.4, 0, TAU); ctx.clip();
      winSky(ctx, -12, -12, 24, 24, '#C7EBFF', '#84C9EC');
      circleFill(ctx, 5, -4, 3.6, 'rgba(255,250,205,0.92)'); ctx.restore();
      ctx.strokeStyle = WIN_BRASS; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(0, -11.4); ctx.lineTo(0, 11.4); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-11.4, 0); ctx.lineTo(11.4, 0); ctx.stroke();
      for (var rv = 0; rv < 8; rv++) {
        var ra = rv * Math.PI / 4;
        circleFill(ctx, Math.cos(ra) * 12.2, Math.sin(ra) * 12.2, 0.9, '#B58D49');
      }
    } else if (id === 'window_paw') {
      // 猫爪窗：轮廓本身就是爪印（四趾 + 掌垫）。
      // 原来和圆窗都是 r13 正圆，灰度剪影 IoU 0.909 等于同一款换色；改成爪印后 0.731。
      var pwToe = [[-8.4, -6.6, 4.3], [-3.0, -9.8, 4.0], [3.0, -9.8, 4.0], [8.4, -6.6, 4.3]];
      var pwPalm = { x: 0, y: 3.4, r: 9.3 };
      var pwI;
      // 每一瓣：先描外轮廓再填奶油，瓣与瓣叠在一起时只留下并集的外边
      for (pwI = 0; pwI < 4; pwI++) {
        ctx.beginPath(); ctx.arc(pwToe[pwI][0], pwToe[pwI][1], pwToe[pwI][2] + 1.9, 0, TAU);
        winRim(ctx); ctx.fillStyle = WIN_CREAM; ctx.fill();
      }
      ctx.beginPath(); ctx.arc(pwPalm.x, pwPalm.y, pwPalm.r + 1.9, 0, TAU);
      winRim(ctx); ctx.fillStyle = WIN_CREAM; ctx.fill();
      // 玻璃 + 粉圈
      for (pwI = 0; pwI < 4; pwI++) {
        var tw = pwToe[pwI];
        ctx.save(); ctx.beginPath(); ctx.arc(tw[0], tw[1], tw[2], 0, TAU); ctx.clip();
        winSky(ctx, tw[0] - tw[2], tw[1] - tw[2], tw[2] * 2, tw[2] * 2, '#D9F2FF', '#9FD3F2'); ctx.restore();
        ctx.beginPath(); ctx.arc(tw[0], tw[1], tw[2], 0, TAU);
        ctx.strokeStyle = WIN_PINK; ctx.lineWidth = 2.4; ctx.stroke();
      }
      ctx.save(); ctx.beginPath(); ctx.arc(pwPalm.x, pwPalm.y, pwPalm.r, 0, TAU); ctx.clip();
      winSky(ctx, -pwPalm.r, pwPalm.y - pwPalm.r, pwPalm.r * 2, pwPalm.r * 2, '#D9F2FF', '#9FD3F2'); ctx.restore();
      ctx.beginPath(); ctx.arc(pwPalm.x, pwPalm.y, pwPalm.r, 0, TAU);
      ctx.strokeStyle = WIN_PINK; ctx.lineWidth = 2.4; ctx.stroke();
      circleFill(ctx, 3.6, 0.8, 2.8, 'rgba(255,250,205,0.9)');
      roundRectPath(ctx, -15.2, 13.6, 30.4, 2.4, 1.2); ctx.fillStyle = WIN_PINK_LT; ctx.fill();
    } else if (id === 'window_n3') {
      // 拱形窗：半圆顶，一竖一横四格
      ctx.beginPath();
      ctx.moveTo(-12, 14); ctx.lineTo(-12, -4); ctx.arc(0, -4, 12, Math.PI, 0); ctx.lineTo(12, 14); ctx.closePath();
      winRim(ctx);
      ctx.fillStyle = WIN_CREAM; ctx.fill();
      ctx.strokeStyle = '#DCC9A6'; ctx.lineWidth = 3.2; ctx.stroke();
      ctx.save(); ctx.clip();
      winSky(ctx, -12, -16, 24, 30, '#CBEDFF', '#8FCDEE');
      circleFill(ctx, 5, -2, 3.4, 'rgba(255,250,205,0.9)'); ctx.restore();
      ctx.strokeStyle = 'rgba(255,255,255,0.95)'; ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.moveTo(0, -16); ctx.lineTo(0, 14); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-12, 2); ctx.lineTo(12, 2); ctx.stroke();
      roundRectPath(ctx, -13.6, 14, 27.2, 2.8, 1.4); ctx.fillStyle = '#DDC9A4'; ctx.fill();
    } else if (id === 'window_bay') {
      // 飘窗：三面透视梯形 + 侧板 + 坐垫 + 窗台板
      ctx.beginPath();
      ctx.moveTo(-17, -2); ctx.lineTo(-13, -11); ctx.lineTo(13, -11); ctx.lineTo(17, -2);
      ctx.lineTo(17, 12); ctx.lineTo(-17, 12); ctx.closePath();
      winRim(ctx);
      ctx.fillStyle = '#F6EAD4'; ctx.fill();
      ctx.strokeStyle = '#D7B98A'; ctx.lineWidth = 2.4; ctx.stroke();
      ctx.save(); ctx.clip();
      winSky(ctx, -17, -12, 34, 24, '#CFEDFF', '#8ECBEC');
      circleFill(ctx, 6, -5, 3, 'rgba(255,250,205,0.85)'); ctx.restore();
      ctx.strokeStyle = '#D7B98A'; ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.moveTo(-13, -11); ctx.lineTo(-17, 12); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(13, -11); ctx.lineTo(17, 12); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, -11); ctx.lineTo(0, 12); ctx.stroke();
      roundRectPath(ctx, -18, 10, 36, 4, 2); ctx.fillStyle = '#C9A877'; ctx.fill();
      roundRectPath(ctx, -15, 7.4, 30, 3.4, 1.7); ctx.fillStyle = '#F3C9CE'; ctx.fill();
      circleFill(ctx, -11, 9.1, 1, '#FFFFFF'); circleFill(ctx, 11, 9.1, 1, '#FFFFFF');
    } else if (id === 'window_n4') {
      // 花格窗：暖木框 + 菱形木格 + 中心圆
      roundRectPath(ctx, -14, -14, 28, 28, 2); winRim(ctx);
      ctx.fillStyle = '#F7EEDD'; ctx.fill();
      ctx.strokeStyle = WIN_WOOD; ctx.lineWidth = 3; ctx.stroke();
      ctx.save(); roundRectPath(ctx, -12.2, -12.2, 24.4, 24.4, 1); ctx.clip();
      winSky(ctx, -12.2, -12.2, 24.4, 24.4, '#D8F0FF', '#A6D6EE');
      ctx.strokeStyle = WIN_WOOD; ctx.lineWidth = 2.0;
      for (var dg = -3; dg <= 3; dg++) {
        ctx.beginPath(); ctx.moveTo(-14, dg * 8); ctx.lineTo(14, dg * 8 - 28); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(-14, dg * 8 - 28); ctx.lineTo(14, dg * 8); ctx.stroke();
      }
      ctx.strokeStyle = 'rgba(160,112,60,0.9)'; ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.arc(0, 0, 7.5, 0, TAU); ctx.stroke();
      circleFill(ctx, 0, 0, 2.0, '#8E6638'); ctx.restore();
    } else if (id === 'window_bubble') {
      // 泡泡窗：三圆连体（上大下两小）+ 玻璃窗台
      var bub = [[0, -6.5, 10], [-9.2, 5.5, 7.2], [9.2, 5.5, 7.2]];
      for (var bb = 0; bb < 3; bb++) {
        ctx.beginPath(); ctx.arc(bub[bb][0], bub[bb][1], bub[bb][2] + 1.6, 0, TAU);
        ctx.fillStyle = WIN_CREAM; ctx.fill();
      }
      // 外轮廓：三个泡各描一圈（叠在一起的地方被后画的奶油盖掉，只剩并集外边）
      ctx.beginPath();
      for (var bk0 = 0; bk0 < 3; bk0++) {
        ctx.moveTo(bub[bk0][0] + bub[bk0][2] + 1.6, bub[bk0][1]);
        ctx.arc(bub[bk0][0], bub[bk0][1], bub[bk0][2] + 1.6, 0, TAU);
      }
      winRim(ctx);
      for (var bk = 0; bk < 3; bk++) {
        ctx.beginPath(); ctx.arc(bub[bk][0], bub[bk][1], bub[bk][2] + 1.6, 0, TAU);
        ctx.fillStyle = WIN_CREAM; ctx.fill();
        ctx.save(); ctx.beginPath(); ctx.arc(bub[bk][0], bub[bk][1], bub[bk][2], 0, TAU); ctx.clip();
        winSky(ctx, bub[bk][0] - bub[bk][2], bub[bk][1] - bub[bk][2], bub[bk][2] * 2, bub[bk][2] * 2, '#CFEEFF', '#8CCBEC');
        ctx.restore();
        ctx.beginPath(); ctx.arc(bub[bk][0], bub[bk][1], bub[bk][2], 0, TAU);
        ctx.strokeStyle = '#6E9FB8'; ctx.lineWidth = 2.2; ctx.stroke();
      }
      circleFill(ctx, 3, -9.5, 2.6, 'rgba(255,250,205,0.9)');
      circleFill(ctx, -11, 3.4, 1.1, 'rgba(255,255,255,0.85)');
      circleFill(ctx, 7.4, 3.4, 1.1, 'rgba(255,255,255,0.85)');
      roundRectPath(ctx, -17, 12.6, 34, 2.4, 1.2); ctx.fillStyle = '#DCEBF2'; ctx.fill();
    } else if (id === 'window_n5') {
      // 画框窗：矩形金框 + 弧形山花顶 + 四角花饰
      ctx.beginPath();
      ctx.moveTo(-12, 15); ctx.lineTo(-12, -4);
      ctx.quadraticCurveTo(-12, -9, -7, -10); ctx.lineTo(-3.5, -10);
      ctx.quadraticCurveTo(0, -14.5, 3.5, -10); ctx.lineTo(7, -10);
      ctx.quadraticCurveTo(12, -9, 12, -4); ctx.lineTo(12, 15); ctx.closePath();
      winRim(ctx);
      ctx.fillStyle = '#FFF7E4'; ctx.fill();
      ctx.strokeStyle = WIN_GOLD; ctx.lineWidth = 3.6; ctx.stroke();
      ctx.strokeStyle = 'rgba(255,240,200,0.85)'; ctx.lineWidth = 1; ctx.stroke();
      ctx.save(); ctx.clip(); winSky(ctx, -12, -15, 24, 30, '#D6EFFF', '#98D0EE'); ctx.restore();
      ctx.strokeStyle = 'rgba(255,255,255,0.95)'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(0, -14); ctx.lineTo(0, 15); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-12, 1.5); ctx.lineTo(12, 1.5); ctx.stroke();
      var fw2 = [[-9.6, -6.6], [9.6, -6.6], [-9.6, 11.4], [9.6, 11.4]];
      for (var fq = 0; fq < 4; fq++) {
        circleFill(ctx, fw2[fq][0], fw2[fq][1], 1.9, '#D8B269');
        circleFill(ctx, fw2[fq][0], fw2[fq][1], 0.75, '#FFF3D6');
      }
      circleFill(ctx, 0, -15.4, 2.1, '#D8B269');
      roundRectPath(ctx, -14, 14.2, 28, 3.2, 1.6); ctx.fillStyle = WIN_GOLD; ctx.fill();
    } else if (id === 'window_arch') {
      // 落地窗：通高窄长，3 竖 × 4 横，顶部亮带 + 地面光斑（光斑不描边）
      roundRectPath(ctx, -13, -19, 26, 38, 3); winRim(ctx);
      ctx.fillStyle = '#FFFCF2'; ctx.fill();
      ctx.strokeStyle = WIN_STONE; ctx.lineWidth = 3; ctx.stroke();
      ctx.save(); roundRectPath(ctx, -11.3, -17.3, 22.6, 34.6, 1.5); ctx.clip();
      winSky(ctx, -11.3, -17.3, 22.6, 34.6, '#CBE9FF', '#A8D9F4');
      ctx.fillStyle = 'rgba(255,250,225,0.55)';
      ctx.fillRect(-11.3, -17.3, 22.6, 9);
      ctx.restore();
      ctx.strokeStyle = '#D7C7A6'; ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.moveTo(-4.2, -17.3); ctx.lineTo(-4.2, 17.3); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(4.2, -17.3); ctx.lineTo(4.2, 17.3); ctx.stroke();
      for (var ah = -1; ah <= 1; ah++) {
        ctx.beginPath(); ctx.moveTo(-11.3, ah * 11.5 - 1); ctx.lineTo(11.3, ah * 11.5 - 1); ctx.stroke();
      }
      circleFill(ctx, 7.6, 2, 0.9, '#B08A4E');
      ctx.fillStyle = 'rgba(255,250,225,0.30)';
      ctx.beginPath();
      ctx.moveTo(-11, -19); ctx.lineTo(-22, 19); ctx.lineTo(-6, 19); ctx.lineTo(-4, -19);
      ctx.closePath(); ctx.fill();
    } else if (id === 'window_n6') {
      // 圆顶窗：罗马拱 + 6 扇放射彩玻璃
      ctx.beginPath();
      ctx.moveTo(-14, 16); ctx.lineTo(-14, 0); ctx.arc(0, 0, 14, Math.PI, 0); ctx.lineTo(14, 16); ctx.closePath();
      winRim(ctx);
      ctx.fillStyle = '#EADFCC'; ctx.fill();
      ctx.strokeStyle = '#B9A78C'; ctx.lineWidth = 3.4; ctx.stroke();
      ctx.save(); ctx.clip();
      var dcol = ['#A8D8F0', '#C9B6E8', '#F3D08E', '#A9E3CF', '#EFB5C4', '#BFD8F2'];
      for (var fc = 0; fc < 6; fc++) {
        ctx.beginPath(); ctx.moveTo(0, 6);
        ctx.arc(0, 6, 22, Math.PI + fc * Math.PI / 6, Math.PI + (fc + 1) * Math.PI / 6);
        ctx.closePath();
        ctx.fillStyle = dcol[fc]; ctx.fill();
      }
      winSky(ctx, -14, 6, 28, 10, '#CFE9F7', '#9FCFE6');
      ctx.restore();
      ctx.strokeStyle = '#8C7A5E'; ctx.lineWidth = 1.6;
      for (var fd = 0; fd < 7; fd++) {
        var fang = Math.PI + fd * Math.PI / 6;
        ctx.beginPath(); ctx.moveTo(0, 6);
        ctx.lineTo(Math.cos(fang) * 14, 6 + Math.sin(fang) * 14); ctx.stroke();
      }
      ctx.beginPath(); ctx.arc(0, 6, 7, Math.PI, 0); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-14, 6); ctx.lineTo(14, 6); ctx.stroke();
      roundRectPath(ctx, -16, 15, 32, 3, 1.5); ctx.fillStyle = '#B9A78C'; ctx.fill();
    } else if (id === 'window_n7') {
      // 天窗：斜置平行四边形 + 深蓝夜空 + 星点 + 月光柱（月光柱不描边）
      ctx.save();
      ctx.transform(1, 0, -0.26, 1, 0, 0);
      roundRectPath(ctx, -13, -13, 26, 26, 2); winRim(ctx);
      ctx.fillStyle = '#F2ECDC'; ctx.fill();
      ctx.strokeStyle = '#C9BCA0'; ctx.lineWidth = 2.6; ctx.stroke();
      ctx.save(); roundRectPath(ctx, -11.4, -11.4, 22.8, 22.8, 1); ctx.clip();
      winSky(ctx, -11.4, -11.4, 22.8, 22.8, WIN_NIGHT_TOP, WIN_NIGHT_BOT);
      circleFill(ctx, 4, -5, 3.2, 'rgba(255,245,205,0.9)');
      ctx.strokeStyle = '#C0CBD6'; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(-11.4, 0); ctx.lineTo(11.4, 0); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, -11.4); ctx.lineTo(0, 11.4); ctx.stroke();
      var star = [[-6, -7], [-8, 4], [6, 6], [2, -8], [-3, 8]];
      for (var sp = 0; sp < 5; sp++) circleFill(ctx, star[sp][0], star[sp][1], 0.7, 'rgba(255,255,255,0.85)');
      ctx.restore();
      ctx.restore();
      ctx.fillStyle = 'rgba(255,248,215,0.22)';
      ctx.beginPath();
      ctx.moveTo(-12, -10); ctx.lineTo(-24, 18); ctx.lineTo(-6, 18); ctx.lineTo(-2, -10);
      ctx.closePath(); ctx.fill();
    }

    ctx.restore();
  }

  /**
   * 卧室新增款 + 客厅 / 厨房 / 卫生间的家具。
   * 坐标系和 drawFurniture 一样：约 60 × 50 个单位，原点在中间，地面在 y ≈ 20。
   */
  function drawFurnitureNew(ctx, id, t) {
    var pre = id.slice(0, id.indexOf('_') + 1);

    // ---------- 卧室 ----------
    if (id === 'bed_bunk') {
      roundRectPath(ctx, -30, -14, 60, 9, 4); ctx.fillStyle = '#C08A55'; ctx.fill();
      roundRectPath(ctx, -27, -12, 54, 7, 3.5); ctx.fillStyle = '#FFD9A0'; ctx.fill();
      roundRectPath(ctx, -24, -20, 15, 9, 4); ctx.fillStyle = '#FFFFFF'; ctx.fill();
      roundRectPath(ctx, -30, 6, 60, 9, 4); ctx.fillStyle = '#A9743F'; ctx.fill();
      roundRectPath(ctx, -27, 8, 54, 7, 3.5); ctx.fillStyle = '#FFC98A'; ctx.fill();
      roundRectPath(ctx, -24, 1, 15, 9, 4); ctx.fillStyle = '#FFFFFF'; ctx.fill();
      roundRectPath(ctx, -31, 12, 6, 9, 3); ctx.fillStyle = '#B07A48'; ctx.fill();
      roundRectPath(ctx, 25, 12, 6, 9, 3); ctx.fillStyle = '#B07A48'; ctx.fill();
      ctx.strokeStyle = '#B07A48'; ctx.lineWidth = 2.2; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(24, -14); ctx.lineTo(24, 14); ctx.stroke();
      for (var rb = 0; rb < 3; rb++) {
        ctx.beginPath(); ctx.moveTo(19, -8 + rb * 7); ctx.lineTo(29, -8 + rb * 7); ctx.stroke();
      }
      return true;
    }
    if (id === 'lamp_floor') {
      ellipseFill(ctx, 0, 20, 11, 3.4, 'rgba(0,0,0,0.18)');
      ctx.strokeStyle = '#A08A6A'; ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.moveTo(0, 18); ctx.lineTo(0, -8); ctx.stroke();
      triFill(ctx, [[-13, -8], [13, -8], [8, -26], [-8, -26]], '#FFE1A8');
      triFill(ctx, [[-11, -9], [11, -9], [7, -24], [-7, -24]], '#FFF2CF');
      circleFill(ctx, 0, -4, 8, 'rgba(255,220,130,0.28)');
      roundRectPath(ctx, -6, 6, 12, 4, 2); ctx.fillStyle = '#C08A55'; ctx.fill();
      return true;
    }
    if (id === 'plant_monstera') {
      ctx.beginPath();
      ctx.moveTo(-11, 6); ctx.lineTo(11, 6); ctx.lineTo(8, 21); ctx.lineTo(-8, 21);
      ctx.closePath(); ctx.fillStyle = '#E8E0D2'; ctx.fill();
      roundRectPath(ctx, -13, 2, 26, 6, 3); ctx.fillStyle = '#D6CCBA'; ctx.fill();
      ctx.strokeStyle = '#4E8C5C'; ctx.lineWidth = 2.2; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(0, 4); ctx.lineTo(-2, -12); ctx.stroke();
      var leaves = [[-11, -14, -0.5], [10, -18, 0.5], [-3, -26, 0.1], [13, -30, 0.9]];
      for (var ml = 0; ml < leaves.length; ml++) {
        var lf = leaves[ml];
        ctx.save();
        ctx.translate(lf[0], lf[1]);
        ctx.rotate(lf[2]);
        ellipseFill(ctx, 0, 0, 9, 12, '#5FAE68');
        ctx.strokeStyle = 'rgba(40,90,55,0.45)';
        ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.moveTo(0, -10); ctx.lineTo(0, 10); ctx.stroke();
        ctx.restore();
      }
      return true;
    }
    if (id === 'toy_rocker') {
      ctx.strokeStyle = '#C08A55'; ctx.lineWidth = 2.6; ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-15, 16);
      ctx.quadraticCurveTo(0, 24, 15, 16);
      ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-12, 16); ctx.lineTo(-9, 2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(12, 16); ctx.lineTo(9, 2); ctx.stroke();
      roundRectPath(ctx, -14, -2, 28, 8, 4); ctx.fillStyle = '#E8B07A'; ctx.fill();
      roundRectPath(ctx, -12, -20, 24, 20, 7); ctx.fillStyle = '#FFC2A0'; ctx.fill();
      circleFill(ctx, 0, -12, 3, '#FF8A8A');
      return true;
    }

    // ---------- 客厅 ----------
    if (pre === 'sofa_') {
      var velvet = id === 'sofa_velvet';
      var big = id === 'sofa_l';
      var body = velvet ? '#B48CE0' : (big ? '#8FB8D8' : '#F0C48A');
      var dark = velvet ? '#8E63BE' : (big ? '#6E9CC0' : '#D2A05F');
      var w = big ? 32 : 26;
      roundRectPath(ctx, -w, 2, w * 2, 16, 6); ctx.fillStyle = dark; ctx.fill();
      if (big) roundRectPath(ctx, w - 12, 6, 22, 12, 5), ctx.fillStyle = dark, ctx.fill();
      roundRectPath(ctx, -w - 3, -10, w * 2 + 6, 15, 7); ctx.fillStyle = body; ctx.fill();
      roundRectPath(ctx, -w + 2, -7, w - 4, 9, 5); ctx.fillStyle = 'rgba(255,255,255,0.40)'; ctx.fill();
      roundRectPath(ctx, 3, -7, w - 5, 9, 5); ctx.fillStyle = 'rgba(0,0,0,0.08)'; ctx.fill();
      roundRectPath(ctx, -w - 7, -6, 8, 22, 4); ctx.fillStyle = dark; ctx.fill();
      roundRectPath(ctx, w - 1, -6, 8, 22, 4); ctx.fillStyle = dark; ctx.fill();
      if (velvet) {
        for (var bt = 0; bt < 3; bt++) circleFill(ctx, -w + 8 + bt * (w - 8), -2, 1.6, 'rgba(255,255,255,0.55)');
      }
      return true;
    }
    if (pre === 'table_') {
      var glass = id === 'table_glass';
      var marble = id === 'table_marble';
      var top = marble ? '#F2F5FA' : (glass ? 'rgba(190,230,240,0.75)' : '#E0B77E');
      var leg = marble ? '#C9D4E2' : '#B98A55';
      ellipseFill(ctx, 0, 20, 15, 3.4, 'rgba(0,0,0,0.14)');
      roundRectPath(ctx, -16, -6, 32, 5, 2.5); ctx.fillStyle = top; ctx.fill();
      if (glass) {
        roundRectPath(ctx, -16, -9, 32, 3, 1.5); ctx.fillStyle = 'rgba(255,255,255,0.7)'; ctx.fill();
      }
      ctx.strokeStyle = leg; ctx.lineWidth = 2.6; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-11, -2); ctx.lineTo(-13, 18); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(11, -2); ctx.lineTo(13, 18); ctx.stroke();
      if (marble) {
        ctx.strokeStyle = 'rgba(150,170,200,0.5)'; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(-10, -3.5); ctx.lineTo(4, -4.5); ctx.stroke();
      }
      circleFill(ctx, 0, -10, 4, marble ? '#FFD166' : '#7FD08A');
      return true;
    }
    if (pre === 'desk_') {
      var corner = id === 'desk_corner';
      var study = id === 'desk_study';
      var dw = corner ? 21 : 18;
      var top = study ? '#C08A55' : (corner ? '#E3CBA4' : '#D8B187');
      var edge = study ? '#9A6A3E' : '#B9976E';
      ellipseFill(ctx, 2, 20, dw + 6, 3.2, 'rgba(0,0,0,0.13)');
      // 桌腿
      ctx.strokeStyle = edge; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-dw + 2, 0); ctx.lineTo(-dw, 18); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(dw - 10, 0); ctx.lineTo(dw - 12, 18); ctx.stroke();
      // 桌面
      roundRectPath(ctx, -dw, -7, dw * 2 - 6, 5, 2.5); ctx.fillStyle = top; ctx.fill();
      roundRectPath(ctx, -dw, -8.4, dw * 2 - 6, 2.4, 1.2); ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.fill();
      // 抽屉 / 桌身
      roundRectPath(ctx, -dw + 3, -2, 12, 12, 2); ctx.fillStyle = edge; ctx.fill();
      roundRectPath(ctx, -dw + 4.5, 0.2, 9, 3.4, 1.2); ctx.fillStyle = 'rgba(255,255,255,0.45)'; ctx.fill();
      circleFill(ctx, -dw + 9, 6.4, 1.3, '#F4E4C8');
      if (corner) {
        roundRectPath(ctx, dw - 12, -2, 9, 12, 2); ctx.fillStyle = edge; ctx.fill();
      }
      // 椅子
      ctx.strokeStyle = study ? '#8A5A34' : '#B98A55'; ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.moveTo(dw + 1, 18); ctx.lineTo(dw + 1, 6); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(dw + 1, 6); ctx.lineTo(dw + 8, 3); ctx.stroke();
      roundRectPath(ctx, dw - 2, 4, 12, 3.4, 1.6); ctx.fillStyle = study ? '#A06E44' : '#D7B182'; ctx.fill();
      // 桌上的小灯 / 电脑
      if (study) {
        ctx.strokeStyle = '#6E4A2C'; ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.moveTo(dw - 8, -7); ctx.lineTo(dw - 8, -13); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(dw - 12, -15); ctx.lineTo(dw - 4, -15); ctx.lineTo(dw - 8, -11); ctx.closePath();
        ctx.fillStyle = '#FFD166'; ctx.fill();
        circleFill(ctx, dw - 8, -15.5, 3.2, 'rgba(255,235,170,0.55)');
      } else {
        roundRectPath(ctx, dw - 13, -12, 9, 5, 1.2); ctx.fillStyle = '#8FB8D8'; ctx.fill();
        ctx.strokeStyle = '#5E86A8'; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(dw - 12, -7); ctx.lineTo(dw - 12, -4.5); ctx.lineTo(dw - 5, -4.5); ctx.lineTo(dw - 5, -7); ctx.stroke();
        roundRectPath(ctx, -dw + 3, -11, 8, 4.5, 1); ctx.fillStyle = '#F6F1E4'; ctx.fill();
        ctx.strokeStyle = 'rgba(150,140,120,0.6)'; ctx.lineWidth = 0.8;
        ctx.beginPath(); ctx.moveTo(-dw + 4.5, -9.5); ctx.lineTo(-dw + 9.5, -9.5); ctx.stroke();
      }
      return true;
    }
    if (pre === 'window_') {
      // 1.0.56：按 id 分派 12 款，画法和墙上挂的、商店格子里的完全同一套
      drawWindowArt(ctx, id);
      return true;
    }
    if (pre === 'art_') {
      roundRectPath(ctx, -18, -18, 36, 30, 3); ctx.fillStyle = '#FFFDF4'; ctx.fill();
      ctx.strokeStyle = id === 'art_aurora' ? '#C9A6F0' : '#C08A55';
      ctx.lineWidth = 2.4; ctx.stroke();
      ctx.save();
      roundRectPath(ctx, -15, -15, 30, 24, 2); ctx.clip();
      if (id === 'art_aurora') {
        var ag2 = ctx.createLinearGradient(0, -15, 0, 9);
        ag2.addColorStop(0, 'rgba(120,90,200,0.9)');
        ag2.addColorStop(0.5, 'rgba(90,220,180,0.85)');
        ag2.addColorStop(1, 'rgba(30,40,80,0.95)');
        ctx.fillStyle = ag2; ctx.fillRect(-15, -15, 30, 24);
        for (var aq2 = 0; aq2 < 6; aq2++) circleFill(ctx, -12 + aq2 * 5, -10 + (aq2 % 3) * 4, 1, 'rgba(255,255,255,0.85)');
      } else if (id === 'art_wave') {
        ctx.fillStyle = '#DCEFFF'; ctx.fillRect(-15, -15, 30, 24);
        ctx.strokeStyle = '#5FA8D8'; ctx.lineWidth = 2;
        for (var wv = 0; wv < 3; wv++) {
          ctx.beginPath();
          ctx.moveTo(-15, -10 + wv * 7);
          ctx.quadraticCurveTo(-3, -16 + wv * 7, 2, -10 + wv * 7);
          ctx.quadraticCurveTo(9, -4 + wv * 7, 15, -10 + wv * 7);
          ctx.stroke();
        }
      } else {
        ctx.fillStyle = '#FFF2D6'; ctx.fillRect(-15, -15, 30, 24);
        circleFill(ctx, 0, -3, 7, '#FFC94D');
        for (var ray = 0; ray < 8; ray++) {
          var ra = ray * Math.PI / 4;
          ctx.strokeStyle = '#FFB347'; ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(Math.cos(ra) * 9, -3 + Math.sin(ra) * 9);
          ctx.lineTo(Math.cos(ra) * 12, -3 + Math.sin(ra) * 12);
          ctx.stroke();
        }
      }
      ctx.restore();
      return true;
    }

    // ---------- 厨房 ----------
    if (pre === 'cabinet_') {
      var mint = id === 'cabinet_retro';
      var white = id === 'cabinet_white';
      var body2 = mint ? '#A9E0D2' : (white ? '#F4F4F4' : '#D9A46C');
      roundRectPath(ctx, -22, -14, 44, 34, 4); ctx.fillStyle = body2; ctx.fill();
      ctx.strokeStyle = mint ? '#7FC7B6' : (white ? '#D6D6D6' : '#B8834F');
      ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(0, -13); ctx.lineTo(0, 19); ctx.stroke();
      roundRectPath(ctx, -19, -10, 16, 25, 3); ctx.stroke();
      roundRectPath(ctx, 3, -10, 16, 25, 3); ctx.stroke();
      circleFill(ctx, -6, 2, 1.6, '#5C4A44'); circleFill(ctx, 6, 2, 1.6, '#5C4A44');
      roundRectPath(ctx, -24, 18, 48, 5, 2.5); ctx.fillStyle = '#EDEDED'; ctx.fill();
      roundRectPath(ctx, -18, -20, 36, 7, 2); ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.fill();
      return true;
    }
    if (pre === 'stove_') {
      var chef = id === 'stove_chef';
      var gas = id === 'stove_gas' || chef;
      var sw = chef ? 26 : (gas ? 22 : 17);
      roundRectPath(ctx, -sw, 0, sw * 2, 18, 3); ctx.fillStyle = chef ? '#D8DEE8' : '#EDEFF3'; ctx.fill();
      roundRectPath(ctx, -sw - 2, -4, sw * 2 + 4, 5, 2); ctx.fillStyle = '#B9C2CE'; ctx.fill();
      var burners = gas ? [-sw * 0.45, sw * 0.45] : [0];
      for (var bn = 0; bn < burners.length; bn++) {
        ellipseFill(ctx, burners[bn], -5, 7, 3, '#8A93A0');
        ellipseFill(ctx, burners[bn], -5.6, 5, 2.2, '#6E7784');
      }
      // 锅
      roundRectPath(ctx, -9, -19, 18, 12, 4); ctx.fillStyle = '#7A8698'; ctx.fill();
      roundRectPath(ctx, -11, -21, 22, 4, 2); ctx.fillStyle = '#98A3B4'; ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(0, -24); ctx.quadraticCurveTo(4, -29, -3, -31); ctx.stroke();
      if (chef) {
        ctx.strokeStyle = '#6E7784'; ctx.lineWidth = 3; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(0, 18); ctx.lineTo(0, 23); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(-10, 23); ctx.lineTo(10, 23); ctx.stroke();
      }
      return true;
    }
    if (pre === 'fridge_') {
      var retro = id === 'fridge_retro';
      var tall = id === 'fridge_tall' || retro;
      var fw = retro ? 20 : 17;
      var fh = tall ? 40 : 30;
      roundRectPath(ctx, -fw, 20 - fh, fw * 2, fh, retro ? 8 : 4);
      ctx.fillStyle = retro ? '#FFE8C2' : '#F7FAFC'; ctx.fill();
      ctx.strokeStyle = retro ? '#E2C393' : '#D3DCE6'; ctx.lineWidth = 1.5; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-fw + 2, 20 - fh + 12); ctx.lineTo(fw - 2, 20 - fh + 12);
      ctx.strokeStyle = retro ? '#E2C393' : '#D3DCE6'; ctx.stroke();
      roundRectPath(ctx, fw - 6, 20 - fh + 4, 2.4, 6, 1.2); ctx.fillStyle = '#9AA6B4'; ctx.fill();
      roundRectPath(ctx, fw - 6, 20 - fh + 16, 2.4, 8, 1.2); ctx.fillStyle = '#9AA6B4'; ctx.fill();
      circleFill(ctx, 0, 20 - fh + 6, 2, '#7FC7B6');
      if (retro) {
        roundRectPath(ctx, -fw, 14, fw * 2, 6, 3); ctx.fillStyle = '#E89AA8'; ctx.fill();
      }
      return true;
    }
    if (pre === 'dining_') {
      var feast = id === 'dining_feast';
      var dw = feast ? 26 : (id === 'dining_round' ? 16 : 13);
      ellipseFill(ctx, 0, 21, dw + 4, 3.2, 'rgba(0,0,0,0.14)');
      if (feast) {
        roundRectPath(ctx, -dw, -6, dw * 2, 5, 2.5); ctx.fillStyle = '#E8D6B8'; ctx.fill();
        ctx.strokeStyle = '#B98A55'; ctx.lineWidth = 2.4;
        ctx.beginPath(); ctx.moveTo(-dw + 4, -2); ctx.lineTo(-dw + 6, 20); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(dw - 4, -2); ctx.lineTo(dw - 6, 20); ctx.stroke();
        // 桌上摆盘
        circleFill(ctx, -10, -8, 3.4, '#FFFFFF'); circleFill(ctx, 10, -8, 3.4, '#FFFFFF');
        circleFill(ctx, 0, -10, 4, '#7FD08A');
      } else {
        ellipseFill(ctx, 0, -4, dw, dw * 0.55, '#E8D6B8');
        ellipseFill(ctx, 0, -5, dw - 3, dw * 0.42, '#F6EAD4');
        ctx.strokeStyle = '#B98A55'; ctx.lineWidth = 2.4;
        ctx.beginPath(); ctx.moveTo(0, -2); ctx.lineTo(0, 20); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(-8, 20); ctx.lineTo(8, 20); ctx.stroke();
        // 两把小椅子
        roundRectPath(ctx, -dw - 9, -2, 6, 12, 2); ctx.fillStyle = '#C08A55'; ctx.fill();
        roundRectPath(ctx, dw + 3, -2, 6, 12, 2); ctx.fillStyle = '#C08A55'; ctx.fill();
      }
      return true;
    }

    // ---------- 卫生间 ----------
    if (pre === 'tub_') {
      var spa = id === 'tub_spa';
      var claw = id === 'tub_claw';
      var tw = spa ? 26 : 21;
      ellipseFill(ctx, 0, 20, tw + 2, 3.4, 'rgba(0,0,0,0.13)');
      roundRectPath(ctx, -tw, -8, tw * 2, 26, 12);
      ctx.fillStyle = '#FFFFFF'; ctx.fill();
      ctx.strokeStyle = '#DCE6F0'; ctx.lineWidth = 1.6; ctx.stroke();
      roundRectPath(ctx, -tw + 4, -6, tw * 2 - 8, 18, 9);
      ctx.fillStyle = spa ? '#BFE8FF' : '#DFF3FF'; ctx.fill();
      if (spa) {
        for (var bb = 0; bb < 5; bb++) circleFill(ctx, -tw + 9 + bb * 8, -2 + (bb % 2) * 4, 3.2, 'rgba(255,255,255,0.9)');
      }
      ctx.strokeStyle = '#C4D4E2'; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(tw - 4, -8); ctx.lineTo(tw - 4, -18); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(tw - 4, -18); ctx.lineTo(tw - 11, -18); ctx.stroke();
      if (claw) {
        ellipseFill(ctx, -tw + 7, 18, 4, 3, '#E2C393');
        ellipseFill(ctx, tw - 7, 18, 4, 3, '#E2C393');
      }
      return true;
    }
    if (pre === 'sink_') {
      var sm = id === 'sink_marble';
      var sw2 = id === 'sink_wood';
      roundRectPath(ctx, -9, 4, 18, 16, 3); ctx.fillStyle = sm ? '#DDE6F2' : (sw2 ? '#C08A55' : '#EFF3F8'); ctx.fill();
      roundRectPath(ctx, -14, -8, 28, 12, 5); ctx.fillStyle = sm ? '#F2F6FC' : '#FFFFFF'; ctx.fill();
      ctx.strokeStyle = '#D3DCE6'; ctx.lineWidth = 1.4; ctx.stroke();
      ellipseFill(ctx, 0, -3, 8, 3.4, '#CFE6F5');
      ctx.strokeStyle = '#9AA6B4'; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(6, -8); ctx.lineTo(6, -18); ctx.quadraticCurveTo(6, -22, -1, -21); ctx.stroke();
      roundRectPath(ctx, -18, 18, 36, 4, 2); ctx.fillStyle = 'rgba(0,0,0,0.10)'; ctx.fill();
      return true;
    }
    if (pre === 'mirror_') {
      var gold = id === 'mirror_gold';
      var archM = id === 'mirror_arch';
      if (archM || gold) {
        ctx.beginPath();
        ctx.moveTo(-13, 14);
        ctx.lineTo(-13, -2);
        ctx.quadraticCurveTo(0, -20, 13, -2);
        ctx.lineTo(13, 14);
        ctx.closePath();
      } else {
        ctx.beginPath(); ctx.arc(0, 0, 15, 0, Math.PI * 2);
      }
      ctx.fillStyle = gold ? '#FFE7A8' : '#E3ECF5'; ctx.fill();
      ctx.strokeStyle = gold ? '#D8A94A' : '#C9D4E2'; ctx.lineWidth = 3; ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-6, 8); ctx.lineTo(4, -8);
      ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 3; ctx.stroke();
      return true;
    }
    if (pre === 'shelf_') {
      var glassS = id === 'shelf_glass';
      var bamboo = id === 'shelf_bamboo';
      roundRectPath(ctx, -17, -4, 34, 4, 2);
      ctx.fillStyle = bamboo ? '#C7B27A' : (glassS ? 'rgba(210,235,245,0.85)' : '#C08A55');
      ctx.fill();
      ctx.strokeStyle = bamboo ? '#A6915C' : 'rgba(140,100,62,0.5)'; ctx.lineWidth = 1.2; ctx.stroke();
      roundRectPath(ctx, -17, -14, 34, 3, 1.5);
      ctx.fillStyle = bamboo ? '#D8C48F' : (glassS ? 'rgba(210,235,245,0.7)' : '#D2A373');
      ctx.fill();
      // 摆件：瓶子 / 毛巾 / 小盆栽
      roundRectPath(ctx, -12, -14, 5, 10, 2); ctx.fillStyle = '#7FD08A'; ctx.fill();
      roundRectPath(ctx, -4, -13, 6, 9, 2); ctx.fillStyle = '#9AC8F0'; ctx.fill();
      roundRectPath(ctx, 5, -14, 7, 10, 2); ctx.fillStyle = '#F2A0B4'; ctx.fill();
      if (bamboo) {
        ctx.strokeStyle = '#8AA85C'; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(-9, -20); ctx.lineTo(-6, -14); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(-2, -22); ctx.lineTo(0, -14); ctx.stroke();
      }
      return true;
    }

    return false;
  }

/* ---------- 2026-11 扩充家具（id 形如 bed_n3 / rug_n5） ----------
   * 一套形状按序号换配色和小细节：同一位置里 cheapest 的排在前面，
   * 序号每 3 件轮一次造型，保证相邻价位不会撞脸。 */
  var NEW_TINT = [
    { a: '#FFD9A8', b: '#E2A662', c: '#FFF4E4' },
    { a: '#BEE3F8', b: '#78B4D8', c: '#ECF7FF' },
    { a: '#D8C4F4', b: '#9A79CF', c: '#F3EBFF' },
    { a: '#BFE8CE', b: '#6FAE86', c: '#E6F7EE' },
    { a: '#FFC6CC', b: '#DE8895', c: '#FFEAEE' },
    { a: '#F0DEA8', b: '#C6AB63', c: '#FCF5DC' },
    { a: '#CBD3DF', b: '#8B97A9', c: '#EFF3F8' },
    { a: '#F6CBA8', b: '#C98B5E', c: '#FDEEE1' }
  ];

  function newFurnTint(id) {
    var m = /_n(\d+)$/.exec(id);
    var k = m ? parseInt(m[1], 10) - 1 : 0;
    var t = NEW_TINT[((k % NEW_TINT.length) + NEW_TINT.length) % NEW_TINT.length];
    return { a: t.a, b: t.b, c: t.c, k: k, v: ((k % 3) + 3) % 3 };
  }

  function drawNewFurn(ctx, id, t) {
    var m = /^([a-z]+)_n(\d+)$/.exec(id);
    if (!m) return false;
    var fam = m[1];
    var T = newFurnTint(id);
    var a = T.a, b = T.b, c = T.c, v = T.v;
    t = t || 0;

    /* ---------------- 新增位置：地毯 ---------------- */
    if (fam === 'rug') {
      // 地毯：俯视的一块厚毯子，两侧带流苏
      var rw = 30 + v * 4, rh = 13 + v * 1.5;
      ellipseFill(ctx, 0, rh + 6, rw + 5, 4, 'rgba(0,0,0,0.12)');
      ctx.save();
      ctx.rotate(-0.05);
      roundRectPath(ctx, -rw, -rh, rw * 2, rh * 2, 7); ctx.fillStyle = b; ctx.fill();
      roundRectPath(ctx, -rw + 4, -rh + 4, rw * 2 - 8, rh * 2 - 8, 5); ctx.fillStyle = a; ctx.fill();
      if (v === 0) {
        for (var rs = 0; rs < 4; rs++) {
          roundRectPath(ctx, -rw + 10 + rs * (rw * 2 - 20) / 3, -rh + 4, 3.6, rh * 2 - 8, 1.8);
          ctx.fillStyle = hexA(b, 0.55); ctx.fill();
        }
      } else if (v === 1) {
        roundRectPath(ctx, -rw + 7, -5, rw * 2 - 14, 3.8, 1.9); ctx.fillStyle = c; ctx.fill();
        roundRectPath(ctx, -rw + 7, 2, rw * 2 - 14, 3.8, 1.9); ctx.fillStyle = c; ctx.fill();
      } else {
        for (var rd = 0; rd < 4; rd++) {
          circleFill(ctx, -rw + 13 + rd * (rw * 2 - 26) / 3, 0, 3.2, hexA(c, 0.9));
        }
      }
      // 两侧流苏
      ctx.strokeStyle = hexA(c, 0.75); ctx.lineWidth = 1.4;
      for (var rf = 0; rf < 6; rf++) {
        var fy = -rh + 3 + rf * (rh * 2 - 6) / 5;
        ctx.beginPath(); ctx.moveTo(-rw, fy); ctx.lineTo(-rw - 4.5, fy); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(rw, fy); ctx.lineTo(rw + 4.5, fy); ctx.stroke();
      }
      ctx.restore();
      return true;
    }

    /* ---------------- 新增位置：书柜 ---------------- */
    if (fam === 'bookcase') {
      var bh = 30 + v * 5;
      ellipseFill(ctx, 0, 20, 20, 3, 'rgba(0,0,0,0.12)');
      roundRectPath(ctx, -17, 20 - bh, 34, bh, 4); ctx.fillStyle = b; ctx.fill();
      roundRectPath(ctx, -14, 18 - bh, 28, bh - 4, 3); ctx.fillStyle = hexA(c, 0.55); ctx.fill();
      for (var bs = 0; bs < 3; bs++) {
        var sy = 20 - bh + 6 + bs * (bh - 10) / 3;
        roundRectPath(ctx, -15, sy + (bh - 10) / 3 - 3, 30, 2, 1); ctx.fillStyle = hexA(b, 0.9); ctx.fill();
        for (var bk = 0; bk < 5; bk++) {
          var bx = -13 + bk * 5.4;
          roundRectPath(ctx, bx, sy - 1, 4, (bh - 10) / 3 - 3, 1);
          ctx.fillStyle = [a, c, '#FFF1CF', '#E7D6FF'][(bk + bs + v) % 4]; ctx.fill();
        }
      }
      if (v === 2) {  // 拱门造型
        ctx.beginPath();
        ctx.arc(0, 20 - bh, 17, Math.PI, 0);
        ctx.lineTo(17, 20 - bh + 2); ctx.lineTo(-17, 20 - bh + 2); ctx.closePath();
        ctx.fillStyle = b; ctx.fill();
      }
      return true;
    }

    /* ---------------- 新增位置：吊灯 ---------------- */
    if (fam === 'chand') {
      ctx.save();
      ctx.scale(1.35, 1.35);
      ctx.strokeStyle = '#8E97B6'; ctx.lineWidth = 2; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(0, -24); ctx.lineTo(0, -8 - v * 2); ctx.stroke();
      var cy = -2 - v * 2;
      if (v === 0) {
        triFill(ctx, [[-14, cy + 10], [14, cy + 10], [8, cy - 6], [-8, cy - 6]], a);
        circleFill(ctx, 0, cy + 10, 3, '#FFE9A8');
        circleFill(ctx, 0, cy + 14, 6, 'rgba(255,225,150,0.30)');
      } else if (v === 1) {
        ctx.strokeStyle = hexA(b, 0.9); ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(0, cy + 4, 11, Math.PI, 0); ctx.stroke();
        for (var cd = -1; cd <= 1; cd++) {
          roundRectPath(ctx, cd * 11 - 1.4, cy - 2, 2.8, 7, 1.4); ctx.fillStyle = c; ctx.fill();
          circleFill(ctx, cd * 11, cy - 3, 2, '#FFE9A8');
        }
      } else {
        circleFill(ctx, 0, cy + 4, 12, hexA(a, 0.92));
        ctx.strokeStyle = hexA(b, 0.85); ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.arc(0, cy + 4, 12, 0, Math.PI * 2); ctx.stroke();
        circleFill(ctx, 0, cy + 4, 4.5, '#FFF1C0');
        circleFill(ctx, 0, cy + 4, 2.4, b);
      }
      ctx.restore();
      return true;
    }

    /* ---------------- 新增位置：浴帘 ---------------- */
    if (fam === 'curtain') {
      roundRectPath(ctx, -22, -30, 44, 3.4, 1.7); ctx.fillStyle = '#C9B79A'; ctx.fill();
      for (var side = -1; side <= 1; side += 2) {
        var px0 = side < 0 ? -21 : 5;
        roundRectPath(ctx, px0, -27, 16, 44, 2.5); ctx.fillStyle = a; ctx.fill();
        ctx.strokeStyle = hexA(b, 0.75); ctx.lineWidth = 1.1;
        for (var cf = 1; cf <= 3; cf++) {
          ctx.beginPath();
          ctx.moveTo(px0 + cf * 4, -26);
          ctx.quadraticCurveTo(px0 + cf * 4 + side, 0, px0 + cf * 4, 16);
          ctx.stroke();
        }
        roundRectPath(ctx, px0, -24.5, 16, 3, 1.5);
        ctx.fillStyle = hexA(c, 0.85); ctx.fill();
      }
      if (v === 1) {
        for (var pd = 0; pd < 4; pd++) {
          circleFill(ctx, -16 + pd * 10, 0, 1.8, hexA(c, 0.8));
        }
      } else if (v === 2) {
        ctx.strokeStyle = hexA(c, 0.9); ctx.lineWidth = 1;
        for (var ch2 = -3; ch2 <= 3; ch2++) {
          ctx.beginPath(); ctx.moveTo(ch2 * 6, -26); ctx.lineTo(ch2 * 6 + 6, 16); ctx.stroke();
        }
      }
      circleFill(ctx, 0, 16, 5, 'rgba(190,225,245,0.55)');
      return true;
    }

    /* ---------------- 卧室 ---------------- */
    if (fam === 'bed') {
      var bw = 26;
      ellipseFill(ctx, 0, 20, bw + 3, 3.2, 'rgba(0,0,0,0.12)');
      roundRectPath(ctx, -bw, -6, bw * 2, 24, 6); ctx.fillStyle = b; ctx.fill();
      roundRectPath(ctx, -bw + 3, -3, bw * 2 - 6, 16, 5); ctx.fillStyle = a; ctx.fill();
      roundRectPath(ctx, -bw + 4, -12, 17, 10, 4); ctx.fillStyle = c; ctx.fill();
      roundRectPath(ctx, 1, -9, 21, 9, 4); ctx.fillStyle = hexA(c, 0.72); ctx.fill();
      roundRectPath(ctx, -bw, 14, 5, 6, 2); ctx.fillStyle = b; ctx.fill();
      roundRectPath(ctx, bw - 5, 14, 5, 6, 2); ctx.fillStyle = b; ctx.fill();
      if (v === 0) {
        roundRectPath(ctx, -bw, -22, 6, 34, 3); ctx.fillStyle = b; ctx.fill();
      } else if (v === 1) {
        roundRectPath(ctx, -bw, -22, bw * 2, 8, 4); ctx.fillStyle = hexA(b, 0.85); ctx.fill();
      } else {
        roundRectPath(ctx, -bw + 2, 10, bw * 2 - 4, 6, 2); ctx.fillStyle = b; ctx.fill();
        circleFill(ctx, -6, 13, 1.4, c); circleFill(ctx, 6, 13, 1.4, c);
      }
      return true;
    }
    if (fam === 'lamp') {
      ellipseFill(ctx, 0, 20, 9, 2.6, 'rgba(0,0,0,0.14)');
      ctx.strokeStyle = b; ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.moveTo(0, 18); ctx.lineTo(0, -6); ctx.stroke();
      roundRectPath(ctx, -7, 17, 14, 3, 1.5); ctx.fillStyle = b; ctx.fill();
      if (v === 0) {
        triFill(ctx, [[-11, -6], [11, -6], [7, -20], [-7, -20]], a);
        circleFill(ctx, 0, -3, 7, 'rgba(255,225,150,0.25)');
      } else if (v === 1) {
        circleFill(ctx, 0, -12, 9, a);
        ctx.strokeStyle = hexA(b, 0.7); ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.arc(0, -12, 9, 0, Math.PI * 2); ctx.stroke();
        circleFill(ctx, 0, -12, 4, c);
      } else {
        ctx.beginPath();
        ctx.moveTo(-9, -6); ctx.quadraticCurveTo(0, -24, 9, -6); ctx.closePath();
        ctx.fillStyle = a; ctx.fill();
        circleFill(ctx, 0, -4, 6, 'rgba(255,225,150,0.28)');
      }
      return true;
    }
    if (fam === 'plant') {
      ctx.beginPath();
      ctx.moveTo(-8, 6); ctx.lineTo(8, 6); ctx.lineTo(6, 20); ctx.lineTo(-6, 20);
      ctx.closePath(); ctx.fillStyle = b; ctx.fill();
      roundRectPath(ctx, -10, 2, 20, 5, 2.5); ctx.fillStyle = hexA(b, 0.85); ctx.fill();
      if (v === 0) {
        circleFill(ctx, 0, -6, 10, a); circleFill(ctx, -7, -12, 7, c); circleFill(ctx, 7, -11, 6, hexA(a, 0.9));
      } else if (v === 1) {
        ctx.strokeStyle = a; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
        for (var pl = -2; pl <= 2; pl++) {
          ctx.beginPath();
          ctx.moveTo(pl * 2, 3);
          ctx.quadraticCurveTo(pl * 8, -10, pl * 7, -22 + Math.abs(pl) * 3);
          ctx.stroke();
          ellipseFill(ctx, pl * 7, -23 + Math.abs(pl) * 3, 3.4, 2.2, c);
        }
      } else {
        ctx.strokeStyle = a; ctx.lineWidth = 2; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(0, 3); ctx.quadraticCurveTo(2, -8, 0, -18); ctx.stroke();
        for (var fl = 0; fl < 5; fl++) {
          var fa = fl / 5 * Math.PI * 2;
          circleFill(ctx, Math.cos(fa) * 6, -18 + Math.sin(fa) * 5, 3.2, c);
        }
        circleFill(ctx, 0, -18, 2.6, '#FFE9A8');
      }
      return true;
    }
    if (fam === 'toy') {
      if (v === 0) {
        circleFill(ctx, 0, 6, 13, a);
        ctx.strokeStyle = hexA(b, 0.8); ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.arc(0, 6, 13, -0.5, 1.1); ctx.stroke();
        circleFill(ctx, -4, 1, 3.4, hexA(c, 0.75));
      } else if (v === 1) {
        for (var tb = 0; tb < 3; tb++) {
          roundRectPath(ctx, -16 + tb * 11, 14 - tb * 0, 10, 8, 2);
          ctx.fillStyle = [a, c, hexA(b, 0.9)][tb]; ctx.fill();
        }
        roundRectPath(ctx, -12, 6, 10, 8, 2); ctx.fillStyle = hexA(c, 0.95); ctx.fill();
        roundRectPath(ctx, 2, 6, 10, 8, 2); ctx.fillStyle = hexA(a, 0.95); ctx.fill();
        roundRectPath(ctx, -6, -2, 12, 8, 2); ctx.fillStyle = b; ctx.fill();
      } else {
        roundRectPath(ctx, -7, -14, 14, 30, 6); ctx.fillStyle = c; ctx.fill();
        triFill(ctx, [[-7, -14], [7, -14], [0, -26]], a);
        circleFill(ctx, 0, -2, 4, hexA(b, 0.85));
        triFill(ctx, [[-7, 12], [-12, 20], [-3, 18]], b);
        triFill(ctx, [[7, 12], [12, 20], [3, 18]], b);
      }
      return true;
    }

    /* ---------------- 客厅 ---------------- */
    if (fam === 'sofa') {
      var sw = 24 + (v === 2 ? 6 : 0);
      ellipseFill(ctx, 0, 20, sw + 2, 3, 'rgba(0,0,0,0.12)');
      roundRectPath(ctx, -sw, 2, sw * 2, 16, 6); ctx.fillStyle = b; ctx.fill();
      roundRectPath(ctx, -sw - 2, -12, sw * 2 + 4, 15, 7); ctx.fillStyle = a; ctx.fill();
      if (v === 0) {
        roundRectPath(ctx, -sw + 3, -9, sw - 5, 10, 5); ctx.fillStyle = hexA(c, 0.55); ctx.fill();
      } else if (v === 1) {
        roundRectPath(ctx, -sw + 2, -9, sw - 6, 10, 5); ctx.fillStyle = hexA(c, 0.55); ctx.fill();
        roundRectPath(ctx, 4, -9, sw - 6, 10, 5); ctx.fillStyle = hexA(c, 0.40); ctx.fill();
      } else {
        roundRectPath(ctx, -sw + 2, -9, sw - 2, 10, 5); ctx.fillStyle = hexA(c, 0.5); ctx.fill();
        roundRectPath(ctx, 2, 2, sw + 4, 14, 6); ctx.fillStyle = hexA(b, 0.9); ctx.fill();
      }
      roundRectPath(ctx, -sw - 5, -8, 7, 22, 3.4); ctx.fillStyle = b; ctx.fill();
      roundRectPath(ctx, sw - 2, -8, 7, 22, 3.4); ctx.fillStyle = b; ctx.fill();
      if (T.k >= 4) {
        circleFill(ctx, -sw + 8, -2, 2, hexA(c, 0.85));
        circleFill(ctx, 0, -2, 2, hexA(c, 0.85));
        circleFill(ctx, sw - 8, -2, 2, hexA(c, 0.85));
      }
      return true;
    }
    if (fam === 'table') {
      ellipseFill(ctx, 0, 20, 16, 3, 'rgba(0,0,0,0.13)');
      if (v === 1) {
        ctx.beginPath(); ctx.arc(0, -2, 16, 0, Math.PI * 2);
        ctx.fillStyle = a; ctx.fill();
        ctx.beginPath(); ctx.arc(0, -3, 12, 0, Math.PI * 2);
        ctx.fillStyle = hexA(c, 0.65); ctx.fill();
      } else {
        roundRectPath(ctx, -18, -6, 36, 6, 3); ctx.fillStyle = a; ctx.fill();
        roundRectPath(ctx, -18, -7.6, 36, 2.4, 1.2); ctx.fillStyle = hexA(c, 0.8); ctx.fill();
      }
      ctx.strokeStyle = b; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-11, 0); ctx.lineTo(-13, 19); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(11, 0); ctx.lineTo(13, 19); ctx.stroke();
      if (v === 2) {
        roundRectPath(ctx, -17, 2, 12, 12, 2); ctx.fillStyle = hexA(b, 0.85); ctx.fill();
      }
      if (v === 0) circleFill(ctx, 4, -10, 3.4, c);
      return true;
    }
    if (fam === 'window') {
      // 1.0.56：window_n1 ~ window_n7 也走同一套 12 款画法，不再用「三个通用变体」
      drawWindowArt(ctx, id);
      return true;
    }
    if (fam === 'art') {
      roundRectPath(ctx, -16, -16, 32, 28, 3); ctx.fillStyle = b; ctx.fill();
      roundRectPath(ctx, -13, -13, 26, 22, 2); ctx.fillStyle = hexA(c, 0.9); ctx.fill();
      if (v === 0) {
        ctx.strokeStyle = a; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(-9, 6); ctx.lineTo(-2, -6); ctx.lineTo(4, 1); ctx.lineTo(10, -7); ctx.stroke();
      } else if (v === 1) {
        circleFill(ctx, 0, -2, 6, a);
        for (var ar = 0; ar < 6; ar++) {
          var aa = ar / 6 * Math.PI * 2;
          circleFill(ctx, Math.cos(aa) * 9, -2 + Math.sin(aa) * 8, 2.4, hexA(a, 0.7));
        }
      } else {
        for (var ag = 0; ag < 3; ag++) {
          roundRectPath(ctx, -10 + ag * 7, -10 + ag * 3, 6, 16, 1.5);
          ctx.fillStyle = [a, hexA(a, 0.6), hexA(b, 0.55)][ag]; ctx.fill();
        }
      }
      return true;
    }

    /* ---------------- 厨房 ---------------- */
    if (fam === 'cabinet') {
      ellipseFill(ctx, 0, 20, 20, 3, 'rgba(0,0,0,0.12)');
      roundRectPath(ctx, -19, -14, 38, 33, 3); ctx.fillStyle = a; ctx.fill();
      roundRectPath(ctx, -17, -12, 16, 29, 2); ctx.fillStyle = hexA(c, 0.45); ctx.fill();
      roundRectPath(ctx, 1, -12, 16, 29, 2); ctx.fillStyle = hexA(c, 0.30); ctx.fill();
      roundRectPath(ctx, -17, 0, 34, 2, 1); ctx.fillStyle = hexA(b, 0.8); ctx.fill();
      circleFill(ctx, -4, -1, 1.5, b); circleFill(ctx, 4, -1, 1.5, b);
      if (v === 1) {
        roundRectPath(ctx, -19, -22, 38, 8, 2); ctx.fillStyle = b; ctx.fill();
      } else if (v === 2) {
        roundRectPath(ctx, -21, -16, 42, 3.4, 1.7); ctx.fillStyle = hexA(b, 0.85); ctx.fill();
      }
      return true;
    }
    if (fam === 'stove') {
      ellipseFill(ctx, 0, 20, 18, 3, 'rgba(0,0,0,0.12)');
      roundRectPath(ctx, -18, -2, 36, 21, 3); ctx.fillStyle = b; ctx.fill();
      roundRectPath(ctx, -18.5, -4, 37, 4, 2); ctx.fillStyle = hexA(c, 0.9); ctx.fill();
      var burns = v === 2 ? [-9, 9] : [0];
      for (var sb = 0; sb < burns.length; sb++) {
        ellipseFill(ctx, burns[sb], -4, 6.4, 2.8, '#7E8794');
        ellipseFill(ctx, burns[sb], -4.6, 4.4, 2, '#5F6874');
      }
      roundRectPath(ctx, -8, -16, 16, 11, 3); ctx.fillStyle = hexA(a, 0.95); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(0, -20); ctx.quadraticCurveTo(3, -24, -2, -27); ctx.stroke();
      if (v === 1) {
        for (var sk = -1; sk <= 1; sk++) circleFill(ctx, sk * 6, 10, 1.8, hexA(c, 0.9));
      }
      return true;
    }
    if (fam === 'fridge') {
      var fh2 = 34 + (v === 2 ? 8 : 0);
      ellipseFill(ctx, 0, 20, 16, 3, 'rgba(0,0,0,0.12)');
      roundRectPath(ctx, -15, 20 - fh2, 30, fh2, v === 2 ? 7 : 3); ctx.fillStyle = hexA(a, 0.95); ctx.fill();
      ctx.strokeStyle = hexA(b, 0.8); ctx.lineWidth = 1.4; ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-13, 20 - fh2 + (v === 1 ? 12 : 9));
      ctx.lineTo(13, 20 - fh2 + (v === 1 ? 12 : 9));
      ctx.stroke();
      roundRectPath(ctx, 11, 20 - fh2 + 4, 2.2, 6, 1); ctx.fillStyle = b; ctx.fill();
      if (v !== 1) {
        roundRectPath(ctx, 11, 20 - fh2 + 14, 2.2, 7, 1); ctx.fillStyle = b; ctx.fill();
      } else {
        roundRectPath(ctx, -10, 20 - fh2 + 15, 20, 12, 2); ctx.fillStyle = 'rgba(190,225,245,0.8)'; ctx.fill();
      }
      circleFill(ctx, -6, 20 - fh2 + 5, 1.8, hexA(c, 0.95));
      return true;
    }
    if (fam === 'dining') {
      ellipseFill(ctx, 0, 20, 17, 3, 'rgba(0,0,0,0.13)');
      if (v === 1) {
        ctx.beginPath(); ctx.arc(0, -3, 13, 0, Math.PI * 2); ctx.fillStyle = a; ctx.fill();
        ctx.beginPath(); ctx.arc(0, -4, 10, 0, Math.PI * 2); ctx.fillStyle = hexA(c, 0.7); ctx.fill();
        ctx.strokeStyle = b; ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 19); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(-7, 19); ctx.lineTo(7, 19); ctx.stroke();
      } else {
        roundRectPath(ctx, -19, -6, 38, 5, 2.5); ctx.fillStyle = a; ctx.fill();
        roundRectPath(ctx, -19, -7.4, 38, 2, 1); ctx.fillStyle = hexA(c, 0.75); ctx.fill();
        ctx.strokeStyle = b; ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.moveTo(-14, -2); ctx.lineTo(-15, 19); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(14, -2); ctx.lineTo(15, 19); ctx.stroke();
        roundRectPath(ctx, -24, 2, 5, 15, 2); ctx.fillStyle = hexA(b, 0.85); ctx.fill();
        roundRectPath(ctx, 19, 2, 5, 15, 2); ctx.fillStyle = hexA(b, 0.85); ctx.fill();
      }
      if (v !== 1) {
        circleFill(ctx, -6, -9, 3, hexA(c, 0.95));
        circleFill(ctx, 6, -9, 3, hexA(c, 0.95));
      }
      return true;
    }

    /* ---------------- 卫生间 ---------------- */
    if (fam === 'tub') {
      var tw = 20 + v * 3;
      ellipseFill(ctx, 0, 20, tw + 2, 3.2, 'rgba(0,0,0,0.12)');
      if (v === 1) {
        roundRectPath(ctx, -tw, -12, tw * 2, 30, 8); ctx.fillStyle = hexA(a, 0.95); ctx.fill();
      } else {
        roundRectPath(ctx, -tw, -8, tw * 2, 26, 11); ctx.fillStyle = hexA(a, 0.95); ctx.fill();
      }
      roundRectPath(ctx, -tw + 4, -6, tw * 2 - 8, 16, 8); ctx.fillStyle = hexA('#CFE9FA', 0.92); ctx.fill();
      ctx.strokeStyle = hexA(b, 0.8); ctx.lineWidth = 1.4;
      roundRectPath(ctx, -tw, -8, tw * 2, 26, 11); ctx.stroke();
      if (v === 0) {
        circleFill(ctx, -6, -1, 2.6, 'rgba(255,255,255,0.9)');
        circleFill(ctx, 4, 2, 2, 'rgba(255,255,255,0.85)');
      } else if (v === 2) {
        ctx.strokeStyle = hexA(b, 0.9); ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(tw - 3, -8); ctx.lineTo(tw - 3, -18); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(tw - 3, -18); ctx.lineTo(tw - 10, -18); ctx.stroke();
      }
      return true;
    }
    if (fam === 'sink') {
      roundRectPath(ctx, -6, 2, 12, 18, 2); ctx.fillStyle = hexA(b, 0.9); ctx.fill();
      roundRectPath(ctx, -14, -10, 28, 12, 5); ctx.fillStyle = a; ctx.fill();
      ctx.strokeStyle = hexA(b, 0.7); ctx.lineWidth = 1.2;
      roundRectPath(ctx, -14, -10, 28, 12, 5); ctx.stroke();
      ellipseFill(ctx, 0, -4, 8, 3.2, hexA('#CFE6F5', 0.95));
      ctx.strokeStyle = '#9AA6B4'; ctx.lineWidth = 2.2; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(7, -10); ctx.lineTo(7, -18); ctx.quadraticCurveTo(7, -22, 0, -21); ctx.stroke();
      if (v === 2) {
        roundRectPath(ctx, -16, -8, 32, 2, 1); ctx.fillStyle = hexA(c, 0.9); ctx.fill();
      }
      return true;
    }
    if (fam === 'mirror') {
      if (v === 1) {
        ellipseFill(ctx, 0, -2, 14, 17, hexA(b, 0.9));
        ellipseFill(ctx, 0, -2, 12, 15, hexA(a, 0.92));
      } else {
        roundRectPath(ctx, -13, -16, 26, 32, v === 2 ? 11 : 3); ctx.fillStyle = hexA(a, 0.9); ctx.fill();
        ctx.strokeStyle = hexA(b, 0.9); ctx.lineWidth = 2.4;
        roundRectPath(ctx, -13, -16, 26, 32, v === 2 ? 11 : 3); ctx.stroke();
      }
      ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.moveTo(-5, 7); ctx.lineTo(4, -8); ctx.stroke();
      if (v === 2) {
        roundRectPath(ctx, -10, 18, 20, 3, 1.5); ctx.fillStyle = hexA(b, 0.8); ctx.fill();
        roundRectPath(ctx, -4, 16, 8, 4, 2); ctx.fillStyle = hexA(b, 0.8); ctx.fill();
      }
      return true;
    }
    if (fam === 'shelf') {
      roundRectPath(ctx, -17, -6, 34, 3.6, 1.8); ctx.fillStyle = a; ctx.fill();
      roundRectPath(ctx, -17, -17, 34, 3.2, 1.6); ctx.fillStyle = hexA(a, 0.8); ctx.fill();
      roundRectPath(ctx, -12, -14, 5, 8, 1.6); ctx.fillStyle = b; ctx.fill();
      roundRectPath(ctx, -4, -13, 6, 7, 1.6); ctx.fillStyle = hexA(c, 0.95); ctx.fill();
      roundRectPath(ctx, 5, -15, 4, 9, 1.6); ctx.fillStyle = hexA(b, 0.7); ctx.fill();
      roundRectPath(ctx, -10, -12, 4, 6, 1.4); ctx.fillStyle = hexA(c, 0.8); ctx.fill();
      if (v === 1) {
        ctx.strokeStyle = hexA(b, 0.85); ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(-17, -6); ctx.lineTo(-19, 18); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(17, -6); ctx.lineTo(19, 18); ctx.stroke();
      } else if (v === 2) {
        ctx.strokeStyle = hexA(b, 0.85); ctx.lineWidth = 2.4;
        ctx.beginPath(); ctx.moveTo(-17, -6); ctx.lineTo(-17, 18); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(17, -6); ctx.lineTo(17, 18); ctx.stroke();
      }
      return true;
    }

    return false;
  }
  /** 家具图标 / 房间里的小家具；s 是尺寸基准（约等于一格的边） */
  function drawFurniture(ctx, id, x, y, s, t) {
    if (!id || s <= 0) return;
    var k = s / 30;
    t = t || 0;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(k, k);
    ctx.lineJoin = 'round';

    if (drawFurnitureNew(ctx, id, t)) { ctx.restore(); return; }
    if (drawNewFurn(ctx, id, t)) { ctx.restore(); return; }

    if (id.indexOf('wall_') === 0 || id.indexOf('floor_') === 0) {
      var wsw = WALL_STYLE[id];
      roundRectPath(ctx, -26, -20, 52, 40, 8);
      ctx.fillStyle = (wsw && wsw.base) || FURN_COLOR[id] || '#CCCCCC';
      ctx.fill();
      if (wsw) {
        ctx.save();
        roundRectPath(ctx, -26, -20, 52, 40, 8);
        ctx.clip();
        drawWallPat(ctx, wsw, -26, -20, 52, 40, t || 0);
        ctx.restore();
      }
      ctx.strokeStyle = 'rgba(255,255,255,0.35)';
      ctx.lineWidth = 1.5;
      roundRectPath(ctx, -26, -20, 52, 40, 8);
      ctx.stroke();
      if (id === 'floor_tile') {
        ctx.strokeStyle = 'rgba(90,120,150,0.35)';
        ctx.lineWidth = 1;
        for (var q = -1; q <= 1; q++) {
          ctx.beginPath(); ctx.moveTo(q * 16, -20); ctx.lineTo(q * 16, 20); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(-26, q * 13); ctx.lineTo(26, q * 13); ctx.stroke();
        }
      } else if (id === 'floor_marble') {
        ctx.strokeStyle = 'rgba(130,150,175,0.45)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(-20, -14);
        ctx.quadraticCurveTo(-2, -2, 8, 14);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(14, -16);
        ctx.quadraticCurveTo(20, -2, 24, 10);
        ctx.stroke();
        circleFill(ctx, -10, 12, 2, 'rgba(255,255,255,0.55)');
      } else if (id === 'floor_sakura') {
        for (var pq = 0; pq < 9; pq++) {
          var px2 = -22 + (pq % 5) * 11;
          var py2 = -14 + ((pq / 5) | 0) * 16 + (pq % 3) * 3;
          ellipseFill(ctx, px2, py2, 2.6, 1.6, 'rgba(255,150,180,0.85)');
          circleFill(ctx, px2, py2, 0.8, 'rgba(255,235,240,0.9)');
        }
      } else if (id === 'floor_n3') {
        ctx.strokeStyle = 'rgba(90,120,150,0.35)';
        ctx.lineWidth = 1;
        for (var mq = -2; mq <= 2; mq++) {
          ctx.beginPath(); ctx.moveTo(mq * 11, -20); ctx.lineTo(mq * 11, 20); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(-26, mq * 9); ctx.lineTo(26, mq * 9); ctx.stroke();
        }
      } else if (id === 'floor_n1' || id === 'floor_n2' || id === 'floor_n5' || id === 'floor_n6') {
        ctx.strokeStyle = 'rgba(120,90,55,0.22)';
        ctx.lineWidth = 1;
        for (var mw = -2; mw <= 2; mw++) {
          ctx.beginPath(); ctx.moveTo(-26, mw * 9); ctx.lineTo(26, mw * 9); ctx.stroke();
        }
      } else if (id === 'floor_n4') {
        ctx.strokeStyle = 'rgba(180,200,225,0.25)';
        ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(-16, -14); ctx.lineTo(6, 10); ctx.stroke();
        circleFill(ctx, 8, -10, 2.4, 'rgba(255,255,255,0.25)');
      } else if (id === 'floor_wood') {
        ctx.strokeStyle = 'rgba(150,105,60,0.35)';
        ctx.lineWidth = 1;
        for (var w2 = -1; w2 <= 1; w2++) {
          ctx.beginPath(); ctx.moveTo(-26, w2 * 13); ctx.lineTo(26, w2 * 13); ctx.stroke();
        }
      }
      ctx.restore();
      return;
    }

    if (id.indexOf('bed_') === 0) {
      if (id === 'bed_princess' || id === 'bed_rocket') {
        var rocket = id === 'bed_rocket';
        var fr = rocket ? '#B9C6D6' : '#F0A8C8';
        var sh = rocket ? '#DCE9F7' : '#FFF0F6';
        roundRectPath(ctx, -28, -6, 56, 20, 8); ctx.fillStyle = fr; ctx.fill();
        roundRectPath(ctx, -25, -3, 50, 13, 6); ctx.fillStyle = sh; ctx.fill();
        roundRectPath(ctx, -24, -15, 16, 13, 6); ctx.fillStyle = '#FFFFFF'; ctx.fill();
        roundRectPath(ctx, -4, -13, 26, 15, 6); ctx.fillStyle = rocket ? '#8FD3E8' : '#FFC2DC'; ctx.fill();
        if (rocket) {
          triFill(ctx, [[-30, 14], [-38, 26], [-24, 20]], '#FF7A6B');
          triFill(ctx, [[30, 14], [38, 26], [24, 20]], '#FF7A6B');
          circleFill(ctx, 6, -6, 6, '#BFE8FF');
          circleFill(ctx, 6, -6, 4, '#5FA8D8');
          triFill(ctx, [[0, -16], [12, -16], [6, -26]], '#FF7A6B');
        } else {
          roundRectPath(ctx, -34, -32, 6, 30, 3); ctx.fillStyle = '#FFC2DC'; ctx.fill();
          roundRectPath(ctx, 28, -32, 6, 30, 3); ctx.fillStyle = '#FFC2DC'; ctx.fill();
          roundRectPath(ctx, -34, -34, 68, 7, 3.5); ctx.fillStyle = '#F0A8C8'; ctx.fill();
          triFill(ctx, [[-7, -33], [7, -33], [0, -42]], '#FFD166');
          circleFill(ctx, 0, -30, 2.2, '#FFF3D6');
        }
        ctx.restore();
        return;
      }
      var frame = id === 'bed_cloud' ? '#B8D8F0' : (id === 'bed_castle' ? '#B48CE0' : '#C08A55');
      var sheet = id === 'bed_cloud' ? '#EAF4FF' : (id === 'bed_castle' ? '#F0E0FF' : '#FFD9A0');
      roundRectPath(ctx, -26, 8, 6, 12, 3); ctx.fillStyle = frame; ctx.fill();
      roundRectPath(ctx, 20, 8, 6, 12, 3); ctx.fillStyle = frame; ctx.fill();
      roundRectPath(ctx, -30, -6, 60, 18, 6); ctx.fillStyle = frame; ctx.fill();
      roundRectPath(ctx, -27, -4, 54, 12, 5); ctx.fillStyle = sheet; ctx.fill();
      roundRectPath(ctx, -24, -14, 18, 12, 5); ctx.fillStyle = '#FFFFFF'; ctx.fill();
      roundRectPath(ctx, -2, -12, 28, 14, 5);
      ctx.fillStyle = id === 'bed_cloud' ? '#BEE3FF' : (id === 'bed_castle' ? '#D9B8FF' : '#FFB07A');
      ctx.fill();
      if (id === 'bed_castle') {
        roundRectPath(ctx, -34, -30, 10, 26, 3); ctx.fillStyle = '#C9A6F0'; ctx.fill();
        roundRectPath(ctx, 24, -30, 10, 26, 3); ctx.fillStyle = '#C9A6F0'; ctx.fill();
        triFill(ctx, [[-36, -30], [-22, -30], [-29, -40]], '#FFD166');
        triFill(ctx, [[22, -30], [36, -30], [29, -40]], '#FFD166');
      } else if (id === 'bed_cloud') {
        circleFill(ctx, -30, -14, 8, '#FFFFFF');
        circleFill(ctx, -18, -18, 10, '#FFFFFF');
        circleFill(ctx, 30, -14, 8, '#FFFFFF');
      }
      ctx.restore();
      return;
    }

    if (id.indexOf('lamp_') === 0) {
      if (id === 'lamp_lantern') {
        ctx.strokeStyle = '#8A93B8';
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(0, -34); ctx.lineTo(0, -24); ctx.stroke();
        ellipseFill(ctx, 0, -8, 15, 17, '#FF7A6B');
        roundRectPath(ctx, -6, -25, 12, 5, 2); ctx.fillStyle = '#FFD166'; ctx.fill();
        roundRectPath(ctx, -6, 8, 12, 5, 2); ctx.fillStyle = '#FFD166'; ctx.fill();
        ctx.strokeStyle = '#FFD166'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(0, 13); ctx.lineTo(0, 22); ctx.stroke();
        circleFill(ctx, -4, -10, 2, 'rgba(255,230,180,0.8)');
        circleFill(ctx, 5, -3, 1.6, 'rgba(255,230,180,0.7)');
      } else if (id === 'lamp_crystal') {
        ctx.strokeStyle = '#8A93B8';
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(0, -36); ctx.lineTo(0, -22); ctx.stroke();
        for (var cq = -1; cq <= 1; cq++) {
          ctx.strokeStyle = 'rgba(160,200,230,0.9)';
          ctx.lineWidth = 1.5;
          ctx.beginPath(); ctx.moveTo(cq * 9, -22); ctx.lineTo(cq * 14, 2); ctx.stroke();
          triFill(ctx, [[cq * 14 - 4, 2], [cq * 14 + 4, 2], [cq * 14, 12]], '#BFE8FF');
        }
        circleFill(ctx, 0, -24, 4, '#EAF6FF');
        circleFill(ctx, 0, 12, 2, 'rgba(180,230,255,0.8)');
      } else if (id === 'lamp_moon') {
        ctx.strokeStyle = '#8A93B8';
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(0, -40); ctx.lineTo(0, -20); ctx.stroke();
        circleFill(ctx, 0, 2, 20, 'rgba(255,235,150,0.35)');
        circleFill(ctx, 0, 2, 14, '#FFEBA0');
        circleFill(ctx, -4, -3, 2, '#E8CE78');
        circleFill(ctx, 4, 6, 1.6, '#E8CE78');
      } else if (id === 'lamp_fire') {
        roundRectPath(ctx, -16, 18, 32, 6, 3); ctx.fillStyle = '#8C6A4E'; ctx.fill();
        roundRectPath(ctx, -10, -6, 20, 26, 4); ctx.fillStyle = '#B08560'; ctx.fill();
        circleFill(ctx, 0, -10, 13, 'rgba(255,150,80,0.45)');
        ctx.beginPath();
        ctx.moveTo(0, -26);
        ctx.quadraticCurveTo(10, -12, 0, -2);
        ctx.quadraticCurveTo(-10, -12, 0, -26);
        ctx.fillStyle = '#FF9A4D'; ctx.fill();
        circleFill(ctx, 0, -10, 4, '#FFE08A');
      } else {
        roundRectPath(ctx, -14, 16, 28, 6, 3); ctx.fillStyle = '#8A93B8'; ctx.fill();
        ctx.strokeStyle = '#8A93B8';
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(0, 16); ctx.lineTo(0, -2); ctx.stroke();
        triFill(ctx, [[-16, -2], [16, -2], [10, -22], [-10, -22]], '#FFD166');
        circleFill(ctx, 0, 8, 9, 'rgba(255,220,120,0.45)');
      }
      ctx.restore();
      return;
    }

    if (id.indexOf('plant_') === 0) {
      ctx.beginPath();
      ctx.moveTo(-12, 6); ctx.lineTo(12, 6); ctx.lineTo(9, 22); ctx.lineTo(-9, 22);
      ctx.closePath();
      ctx.fillStyle = '#D9825A'; ctx.fill();
      roundRectPath(ctx, -14, 2, 28, 7, 3); ctx.fillStyle = '#C46F49'; ctx.fill();
      if (id === 'plant_sunflower') {
        ctx.strokeStyle = '#5FAE68'; ctx.lineWidth = 2.4;
        ctx.beginPath(); ctx.moveTo(0, 4); ctx.lineTo(0, -16); ctx.stroke();
        for (var lq = 0; lq < 2; lq++) {
          ellipseFill(ctx, lq ? 7 : -7, -2 + lq * 6, 6, 3, '#6FBF7A');
        }
        for (var sq2 = 0; sq2 < 8; sq2++) {
          var aa2 = sq2 * Math.PI / 4;
          ellipseFill(ctx, Math.cos(aa2) * 9, -22 + Math.sin(aa2) * 9, 4.2, 2.6, '#FFD166');
        }
        circleFill(ctx, 0, -22, 5.6, '#8A5A2E');
        circleFill(ctx, 0, -22, 3.4, '#6B431F');
      } else if (id === 'plant_bonsai') {
        ctx.beginPath();
        ctx.moveTo(-12, 6); ctx.lineTo(12, 6); ctx.lineTo(9, 20); ctx.lineTo(-9, 20);
        ctx.closePath(); ctx.fillStyle = '#8E6A4E'; ctx.fill();
        roundRectPath(ctx, -14, 2, 28, 6, 3); ctx.fillStyle = '#7A5A40'; ctx.fill();
        ctx.strokeStyle = '#7A5230'; ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(0, 2);
        ctx.quadraticCurveTo(-2, -8, 5, -14);
        ctx.stroke();
        circleFill(ctx, -7, -14, 9, '#3F7A4F');
        circleFill(ctx, 7, -19, 8, '#4E8C5C');
        circleFill(ctx, 1, -24, 7, '#5FAE68');
      } else if (id === 'plant_cactus') {
        roundRectPath(ctx, -5, -24, 10, 30, 5); ctx.fillStyle = '#6FBF7A'; ctx.fill();
        roundRectPath(ctx, -14, -14, 8, 5, 2.5); ctx.fillStyle = '#6FBF7A'; ctx.fill();
        roundRectPath(ctx, -14, -14, 5, 12, 2.5); ctx.fillStyle = '#6FBF7A'; ctx.fill();
        roundRectPath(ctx, 7, -20, 8, 5, 2.5); ctx.fillStyle = '#6FBF7A'; ctx.fill();
        roundRectPath(ctx, 12, -20, 5, 10, 2.5); ctx.fillStyle = '#6FBF7A'; ctx.fill();
        circleFill(ctx, 0, -22, 2.2, '#FF9AC0');
      } else if (id === 'plant_tree') {
        roundRectPath(ctx, -3, -18, 6, 24, 3); ctx.fillStyle = '#9A6A44'; ctx.fill();
        circleFill(ctx, -8, -22, 10, '#5FAE68');
        circleFill(ctx, 8, -22, 10, '#6FBF7A');
        circleFill(ctx, 0, -30, 10, '#7FD08A');
        circleFill(ctx, -3, -30, 2, '#FFE9A8');
      } else {
        ctx.strokeStyle = '#5FAE68'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(0, 2); ctx.lineTo(0, -14); ctx.stroke();
        circleFill(ctx, -6, -16, 7, '#FF9AC0');
        circleFill(ctx, 6, -18, 7, '#FFB8D8');
        circleFill(ctx, 0, -26, 7, '#FFC2CE');
        circleFill(ctx, 0, -18, 2.6, '#FFE9A8');
      }
      ctx.restore();
      return;
    }

    if (id.indexOf('toy_') === 0) {
      if (id === 'toy_train' || id === 'toy_piano') {
        if (id === 'toy_train') {
          roundRectPath(ctx, -24, -8, 26, 18, 4); ctx.fillStyle = '#E85D5D'; ctx.fill();
          roundRectPath(ctx, 4, -2, 20, 12, 3); ctx.fillStyle = '#7FB8F0'; ctx.fill();
          roundRectPath(ctx, -18, -16, 10, 10, 2); ctx.fillStyle = '#FFD166'; ctx.fill();
          circleFill(ctx, -16, 10, 6, '#5C4A44');
          circleFill(ctx, -4, 10, 6, '#5C4A44');
          circleFill(ctx, 13, 4, 5, '#5C4A44');
          circleFill(ctx, 13, 4, 2, '#FFD166');
          roundRectPath(ctx, 10, -12, 5, 10, 2); ctx.fillStyle = '#5C4A44'; ctx.fill();
          circleFill(ctx, 18, -14, 3, 'rgba(255,255,255,0.6)');
        } else {
          roundRectPath(ctx, -22, -22, 44, 40, 6); ctx.fillStyle = '#3A3A55'; ctx.fill();
          roundRectPath(ctx, -17, -17, 34, 16, 3); ctx.fillStyle = '#FFF6E8'; ctx.fill();
          for (var kq = 0; kq < 7; kq++) {
            roundRectPath(ctx, -14 + kq * 5, -15, 3.4, 12, 1.7);
            ctx.fillStyle = '#E4E4EE'; ctx.fill();
          }
          roundRectPath(ctx, -20, -2, 40, 8, 2.5); ctx.fillStyle = '#F4F4FA'; ctx.fill();
          roundRectPath(ctx, -22, 10, 6, 8, 2); ctx.fillStyle = '#3A3A55'; ctx.fill();
          roundRectPath(ctx, 16, 10, 6, 8, 2); ctx.fillStyle = '#3A3A55'; ctx.fill();
        }
        ctx.restore();
        return;
      }
      if (id === 'toy_block') {
        for (var bx2 = 0; bx2 < 3; bx2++) {
          var cols = ['#FF8A8A', '#FFD166', '#7FB8F0'];
          roundRectPath(ctx, -20 + bx2 * 14, 4, 12, 12, 2.5);
          ctx.fillStyle = cols[bx2]; ctx.fill();
          circleFill(ctx, -14 + bx2 * 14, 10, 1.6, 'rgba(255,255,255,0.75)');
        }
        roundRectPath(ctx, -13, -8, 12, 12, 2.5); ctx.fillStyle = '#8AD0A0'; ctx.fill();
        roundRectPath(ctx, 1, -8, 12, 12, 2.5); ctx.fillStyle = '#C9A6F0'; ctx.fill();
        roundRectPath(ctx, -6, -20, 12, 12, 2.5); ctx.fillStyle = '#FFB07A'; ctx.fill();
      } else if (id === 'toy_horse') {
        // 尾巴
        ctx.strokeStyle = '#C08A55'; ctx.lineWidth = 3; ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-14, -4);
        ctx.quadraticCurveTo(-22, 2, -20, 11);
        ctx.stroke();
        // 身体 / 头 / 耳朵
        ellipseFill(ctx, 0, -2, 15, 9, '#E8B07A');
        circleFill(ctx, 13, -12, 8, '#E8B07A');
        triFill(ctx, [[16, -20], [26, -14], [18, -8]], '#C08A55');
        circleFill(ctx, 17, -13, 1.5, '#5C3A1E');
        // 腿
        ctx.strokeStyle = '#C08A55'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(-8, 5); ctx.lineTo(-9, 14); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(8, 5); ctx.lineTo(9, 14); ctx.stroke();
        // 小鞍
        roundRectPath(ctx, -6, -6, 12, 7, 3);
        ctx.fillStyle = '#FF8A8A'; ctx.fill();
      } else {
        circleFill(ctx, 0, 2, 18, '#FF8A8A');
        ctx.save();
        roundRectPath(ctx, -18, -16, 36, 36, 18);
        ctx.clip();
        ctx.fillStyle = '#FFE9A8';
        ctx.fillRect(-20, -4, 40, 7);
        ctx.fillStyle = '#7FB8F0';
        ctx.fillRect(-20, 8, 40, 7);
        ctx.restore();
        circleFill(ctx, -6, -6, 4, 'rgba(255,255,255,0.55)');
      }
      ctx.restore();
      return;
    }

    ctx.restore();
  }

  /* ---------------- 房间主题装饰 / 标志物 ---------------- */

  /** 房间主题：墙面挂饰 + 地面装饰，按场景变化，玩家买的东西盖在它上面 */
  function drawRoomMotif(ctx, motif, r, wallY, t, detail) {
    var w = r.w, x = r.x, y = r.y, fh = r.y + r.h - wallY;
    var i, px, py, a;

    if (motif === 'beach') {
      // 挂一串贝壳
      ctx.strokeStyle = 'rgba(120,90,60,0.45)';
      ctx.lineWidth = Math.max(1, w * 0.006);
      ctx.beginPath();
      ctx.moveTo(x + w * 0.42, y + w * 0.06);
      ctx.quadraticCurveTo(x + w * 0.62, y + w * 0.16, x + w * 0.92, y + w * 0.07);
      ctx.stroke();
      for (i = 0; i < 4; i++) {
        px = x + w * (0.48 + i * 0.13);
        py = y + w * (0.10 + Math.sin(i * 1.1) * 0.02);
        ctx.beginPath();
        ctx.arc(px, py, w * 0.030, Math.PI, 0);
        ctx.closePath();
        ctx.fillStyle = i % 2 ? '#FFD9C6' : '#FFC2B0';
        ctx.fill();
        ctx.strokeStyle = 'rgba(190,120,90,0.45)';
        ctx.lineWidth = 1;
        ctx.stroke();
      }
      // 地上一个海星
      starPath(ctx, x + w * 0.66, wallY + fh * 0.10, Math.min(w, fh) * 0.055);
      ctx.fillStyle = 'rgba(255,170,120,0.75)';
      ctx.fill();
    } else if (motif === 'firefly') {
      for (i = 0; i < 9; i++) {
        var fa = t * 0.6 + i * 1.9;
        px = x + w * (0.12 + ((i * 0.137) % 0.82)) + Math.sin(fa) * w * 0.02;
        py = y + (wallY - y) * (0.12 + ((i * 0.29) % 0.8)) + Math.cos(fa * 0.8) * fh * 0.02;
        a = 0.35 + 0.35 * Math.sin(t * 2.4 + i);
        circleFill(ctx, px, py, Math.max(1.2, w * 0.012), 'rgba(255,240,150,' + a.toFixed(3) + ')');
        circleFill(ctx, px, py, Math.max(2.4, w * 0.028), 'rgba(255,230,120,' + (a * 0.22).toFixed(3) + ')');
      }
      // 地面林线
      ctx.fillStyle = 'rgba(24,44,32,0.30)';
      for (i = 0; i < 5; i++) {
        px = x + w * (0.08 + i * 0.22);
        triFill(ctx, [[px - w * 0.09, wallY], [px, wallY - fh * 0.16], [px + w * 0.09, wallY]], 'rgba(24,44,32,0.28)');
      }
    } else if (motif === 'coral') {
      // 从地板上长出来的珊瑚，圆圆的手指头，不是几根线
      var baseY = wallY + fh * 0.26;
      var cw = Math.max(3, w * 0.034);
      var stems = [[0.055, 0.30, 1], [0.095, 0.42, 0], [0.135, 0.34, 1]];
      for (i = 0; i < stems.length; i++) {
        var sx0 = x + w * stems[i][0];
        var sh = fh * stems[i][1];
        var col = stems[i][2] ? '#FF7E9C' : '#FF9AB2';
        ctx.fillStyle = col;
        // 主干
        roundRectPath(ctx, sx0 - cw / 2, baseY - sh, cw, sh + cw * 0.4, cw / 2);
        ctx.fill();
        // 分叉
        roundRectPath(ctx, sx0 + cw * 0.1, baseY - sh * 0.72, cw * 0.72, sh * 0.5, cw * 0.36);
        ctx.fill();
        roundRectPath(ctx, sx0 - cw * 0.8, baseY - sh * 0.55, cw * 0.72, sh * 0.36, cw * 0.36);
        ctx.fill();
        // 顶端的浅色小圆
        circleFill(ctx, sx0, baseY - sh, cw * 0.42, '#FFD3DE');
        circleFill(ctx, sx0 + cw * 0.46, baseY - sh * 0.72, cw * 0.32, '#FFD3DE');
      }
      // 两丛海草
      ctx.strokeStyle = 'rgba(90,190,150,0.50)';
      ctx.lineWidth = Math.max(1.5, w * 0.010);
      ctx.lineCap = 'round';
      for (i = 0; i < 2; i++) {
        px = x + w * (0.045 + i * 0.115);
        ctx.beginPath();
        ctx.moveTo(px, wallY + fh * 0.30);
        ctx.quadraticCurveTo(px + w * 0.03, wallY + fh * 0.14, px + w * 0.01, wallY + fh * 0.03);
        ctx.stroke();
      }
    } else if (motif === 'windmill') {
      // 风车
      var mx = x + w * 0.86, my = y + w * 0.14, mr = w * 0.055;
      var rot = t * 0.5;
      ctx.save();
      ctx.translate(mx, my);
      ctx.rotate(rot);
      for (i = 0; i < 4; i++) {
        ctx.save();
        ctx.rotate(i * Math.PI / 2);
        roundRectPath(ctx, -mr * 0.20, -mr * 1.35, mr * 0.40, mr * 1.35, mr * 0.16);
        ctx.fillStyle = '#FFF7E2';
        ctx.fill();
        ctx.strokeStyle = 'rgba(160,120,80,0.35)';
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.restore();
      }
      ctx.restore();
      circleFill(ctx, mx, my, mr * 0.26, '#E8B07A');
      // 云
      for (i = 0; i < 3; i++) {
        px = x + w * (0.48 + i * 0.16);
        py = y + w * (0.10 + (i % 2) * 0.06);
        circleFill(ctx, px, py, w * 0.028, 'rgba(255,255,255,0.55)');
        circleFill(ctx, px + w * 0.028, py + w * 0.006, w * 0.022, 'rgba(255,255,255,0.5)');
      }
    } else if (motif === 'swamp') {
      // 月亮 + 芦苇
      ctx.beginPath();
      ctx.arc(x + w * 0.86, y + w * 0.16, w * 0.055, 0, TAU);
      ctx.fillStyle = 'rgba(255,244,190,0.85)';
      ctx.fill();
      circleFill(ctx, x + w * 0.885, y + w * 0.14, w * 0.048, 'rgba(57,64,106,1)');
      ctx.strokeStyle = 'rgba(120,150,110,0.55)';
      ctx.lineWidth = Math.max(1, w * 0.008);
      for (i = 0; i < 4; i++) {
        px = x + w * (0.07 + i * 0.03);
        ctx.beginPath();
        ctx.moveTo(px, wallY + fh * 0.1);
        ctx.quadraticCurveTo(px + w * 0.02, wallY - fh * 0.2, px + w * 0.01, wallY - fh * 0.34);
        ctx.stroke();
        ellipseFill(ctx, px + w * 0.01, wallY - fh * 0.34, w * 0.010, fh * 0.045, 'rgba(150,130,90,0.8)');
      }
      for (i = 0; i < 3; i++) {
        px = x + w * (0.3 + i * 0.25);
        py = wallY - fh * (0.25 + i * 0.1) + Math.sin(t * 1.4 + i) * 3;
        circleFill(ctx, px, py, Math.max(1, w * 0.008), 'rgba(220,255,180,0.8)');
      }
    } else if (motif === 'starfall') {
      var sts = [[0.14, 0.12], [0.32, 0.06], [0.52, 0.14], [0.72, 0.08], [0.9, 0.18], [0.24, 0.24], [0.64, 0.26]];
      for (i = 0; i < sts.length; i++) {
        starPath(ctx, x + w * sts[i][0], y + (wallY - y) * sts[i][1], Math.max(1.5, w * 0.013));
        ctx.fillStyle = 'rgba(255,240,190,' + (0.45 + 0.4 * Math.sin(t * 2 + i)).toFixed(2) + ')';
        ctx.fill();
      }
      ctx.strokeStyle = 'rgba(255,240,190,0.55)';
      ctx.lineWidth = Math.max(1, w * 0.006);
      ctx.beginPath();
      ctx.moveTo(x + w * 0.78, y + w * 0.10);
      ctx.lineTo(x + w * 0.92, y + w * 0.02);
      ctx.stroke();
    } else if (motif === 'lava') {
      // 地面裂缝 + 暖光
      var lg2 = ctx.createLinearGradient(0, wallY, 0, r.y + r.h);
      lg2.addColorStop(0, 'rgba(255,130,60,0.16)');
      lg2.addColorStop(1, 'rgba(255,90,40,0)');
      ctx.fillStyle = lg2;
      ctx.fillRect(r.x, wallY, r.w, fh);
      var lavaA = 0.55 + 0.25 * Math.sin(t * 2);
      ctx.strokeStyle = 'rgba(255,170,80,' + lavaA.toFixed(2) + ')';
      ctx.lineWidth = Math.max(1, w * 0.006);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(x + w * 0.02, wallY + fh * 0.46);
      ctx.lineTo(x + w * 0.08, wallY + fh * 0.56);
      ctx.lineTo(x + w * 0.05, wallY + fh * 0.70);
      ctx.moveTo(x + w * 0.09, wallY + fh * 0.58);
      ctx.lineTo(x + w * 0.15, wallY + fh * 0.64);
      ctx.moveTo(x + w * 0.34, wallY + fh * 0.60);
      ctx.lineTo(x + w * 0.40, wallY + fh * 0.74);
      ctx.lineTo(x + w * 0.38, wallY + fh * 0.88);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255,225,150,' + (lavaA * 0.55).toFixed(2) + ')';
      ctx.lineWidth = Math.max(0.8, w * 0.003);
      ctx.stroke();
      for (i = 0; i < 4; i++) {
        px = x + w * (0.11 + i * 0.07);
        py = wallY + fh * (0.5 + (i % 3) * 0.12);
        circleFill(ctx, px, py, Math.max(0.8, w * 0.005), 'rgba(255,190,90,' + (0.25 + 0.25 * Math.sin(t * 3 + i)).toFixed(2) + ')');
      }
    } else if (motif === 'ice') {
      // 冰柱
      for (i = 0; i < 6; i++) {
        px = x + w * (0.06 + i * 0.17);
        var ih = (wallY - y) * (0.10 + (i % 3) * 0.05);
        triFill(ctx, [[px - w * 0.022, y], [px + w * 0.022, y], [px, y + ih]], 'rgba(235,252,255,0.75)');
      }
      for (i = 0; i < 7; i++) {
        px = x + w * (0.10 + ((i * 0.23) % 0.82));
        py = y + (wallY - y) * (0.3 + ((i * 0.31) % 0.6)) + Math.sin(t * 0.9 + i) * 2;
        ctx.strokeStyle = 'rgba(255,255,255,0.65)';
        ctx.lineWidth = 1;
        for (var k = 0; k < 3; k++) {
          var an = k * Math.PI / 3;
          ctx.beginPath();
          ctx.moveTo(px - Math.cos(an) * w * 0.008, py - Math.sin(an) * w * 0.008);
          ctx.lineTo(px + Math.cos(an) * w * 0.008, py + Math.sin(an) * w * 0.008);
          ctx.stroke();
        }
      }
      ellipseFill(ctx, x + w * 0.1, r.y + r.h, w * 0.22, fh * 0.16, 'rgba(255,255,255,0.55)');
      ellipseFill(ctx, x + w * 0.92, r.y + r.h, w * 0.16, fh * 0.12, 'rgba(255,255,255,0.5)');
    } else if (motif === 'cloud') {
      var ccs = [[0.46, 0.14, 0.06], [0.70, 0.10, 0.05], [0.88, 0.22, 0.04]];
      for (i = 0; i < ccs.length; i++) {
        px = x + w * ccs[i][0] + Math.sin(t * 0.5 + i) * w * 0.01;
        py = y + w * ccs[i][1];
        var cr = w * ccs[i][2];
        circleFill(ctx, px - cr * 0.6, py, cr * 0.7, 'rgba(255,255,255,0.7)');
        circleFill(ctx, px + cr * 0.6, py, cr * 0.6, 'rgba(255,255,255,0.65)');
        circleFill(ctx, px, py - cr * 0.3, cr * 0.85, 'rgba(255,255,255,0.75)');
      }
      for (i = 0; i < 5; i++) {
        px = x + w * (0.2 + i * 0.16);
        py = y + w * (0.2 + (i % 3) * 0.05);
        circleFill(ctx, px, py, Math.max(0.8, w * 0.005), 'rgba(255,255,255,0.5)');
      }
    } else if (motif === 'pirate') {
      // 吊灯 + 绳结
      var lx = x + w * 0.64, ly = y + w * 0.10;
      ctx.strokeStyle = 'rgba(200,170,120,0.7)';
      ctx.lineWidth = Math.max(1, w * 0.007);
      ctx.beginPath();
      ctx.moveTo(lx, ly);
      ctx.lineTo(lx, ly + w * 0.10);
      ctx.stroke();
      circleFill(ctx, lx, ly + w * 0.15, w * 0.045, 'rgba(255,200,90,0.20)');
      roundRectPath(ctx, lx - w * 0.026, ly + w * 0.10, w * 0.052, w * 0.06, w * 0.012);
      ctx.fillStyle = 'rgba(255,210,110,0.9)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(120,90,50,0.9)';
      ctx.lineWidth = Math.max(1, w * 0.006);
      ctx.stroke();
      // 地上金币
      for (i = 0; i < 3; i++) {
        drawCoin(ctx, x + w * (0.08 + i * 0.03), wallY + fh * (0.52 + (i % 2) * 0.14), w * 0.022);
      }
    }

    // 大房间再补一层顶部暗角，让主题色更有氛围
    if (detail) {
      var vg = ctx.createLinearGradient(0, y, 0, y + (wallY - y) * 0.55);
      vg.addColorStop(0, 'rgba(10,6,24,0.16)');
      vg.addColorStop(1, 'rgba(10,6,24,0)');
      ctx.fillStyle = vg;
      ctx.fillRect(x, y, w, (wallY - y) * 0.55);
    }
  }

  /** 小动物的标志物：竹子 / 胡萝卜 / 小鱼 / 贝壳 … */
  function drawProp(ctx, prop, x, y, s, t) {
    if (!prop || s <= 0) return;
    var k = s / 30;
    t = t || 0;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(k, k);
    ctx.lineJoin = 'round';

    if (prop === 'bamboo') {
      for (var b = 0; b < 3; b++) {
        var bx = -12 + b * 12, bh = 40 + (b % 2) * 10;
        roundRectPath(ctx, bx - 3, -bh / 2, 6, bh, 3);
        ctx.fillStyle = b % 2 ? '#7FBF6A' : '#6BAE58';
        ctx.fill();
        ctx.strokeStyle = 'rgba(50,90,40,0.55)';
        ctx.lineWidth = 1;
        for (var seg = 1; seg < 4; seg++) {
          ctx.beginPath();
          ctx.moveTo(bx - 3, -bh / 2 + seg * bh / 4);
          ctx.lineTo(bx + 3, -bh / 2 + seg * bh / 4);
          ctx.stroke();
        }
        ellipseFill(ctx, bx + 7, -bh / 2 + 6, 8, 3.5, '#8FD07A');
        ellipseFill(ctx, bx - 7, -bh / 2 + 14, 7, 3, '#8FD07A');
      }
    } else if (prop === 'carrot') {
      ctx.beginPath();
      ctx.moveTo(-7, -8); ctx.lineTo(7, -8); ctx.lineTo(0, 24);
      ctx.closePath();
      ctx.fillStyle = '#FF9248'; ctx.fill();
      ctx.strokeStyle = 'rgba(180,90,30,0.5)'; ctx.lineWidth = 1; ctx.stroke();
      ctx.strokeStyle = 'rgba(255,220,170,0.6)'; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(-4, -2); ctx.lineTo(-1, 8); ctx.moveTo(3, -1); ctx.lineTo(2, 10); ctx.stroke();
      ctx.strokeStyle = '#5FAE68'; ctx.lineWidth = 3; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(0, -8); ctx.lineTo(-6, -24); ctx.moveTo(0, -8); ctx.lineTo(0, -26); ctx.moveTo(0, -8); ctx.lineTo(7, -22); ctx.stroke();
    } else if (prop === 'fish') {
      ctx.beginPath();
      ctx.ellipse(0, 0, 16, 10, 0, 0, TAU);
      ctx.fillStyle = '#5FD0FA'; ctx.fill();
      triFill(ctx, [[14, 0], [26, -9], [26, 9]], '#2E9FD0');
      circleFill(ctx, -8, -2, 2.4, '#FFFFFF');
      circleFill(ctx, -8, -2, 1.2, '#2A2036');
      ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.arc(0, 2, 8, 0.3, Math.PI - 0.3); ctx.stroke();
    } else if (prop === 'shell') {
      ctx.beginPath();
      ctx.moveTo(0, 12);
      ctx.quadraticCurveTo(-22, 6, -16, -12);
      ctx.quadraticCurveTo(0, -22, 16, -12);
      ctx.quadraticCurveTo(22, 6, 0, 12);
      ctx.closePath();
      ctx.fillStyle = '#FFD9C6'; ctx.fill();
      ctx.strokeStyle = 'rgba(200,130,100,0.55)'; ctx.lineWidth = 1.2; ctx.stroke();
      for (var rib = -2; rib <= 2; rib++) {
        ctx.beginPath();
        ctx.moveTo(0, 11);
        ctx.quadraticCurveTo(rib * 7, -4, rib * 8, -14);
        ctx.strokeStyle = 'rgba(200,130,100,0.35)';
        ctx.lineWidth = 1;
        ctx.stroke();
      }
    } else if (prop === 'lantern') {
      circleFill(ctx, 0, 0, 22, 'rgba(255,220,120,0.16)');
      ctx.strokeStyle = '#C8A060'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(0, -16, 6, Math.PI, 0); ctx.stroke();
      roundRectPath(ctx, -10, -12, 20, 24, 6);
      ctx.fillStyle = 'rgba(255,225,140,0.95)'; ctx.fill();
      ctx.strokeStyle = 'rgba(160,110,50,0.8)'; ctx.lineWidth = 1.5; ctx.stroke();
      circleFill(ctx, 0, 0, 4, 'rgba(255,160,60,0.9)');
      roundRectPath(ctx, -6, 12, 12, 3, 1.5); ctx.fillStyle = '#C8A060'; ctx.fill();
    } else if (prop === 'acorn') {
      ctx.beginPath();
      ctx.ellipse(0, 4, 13, 16, 0, 0, TAU);
      ctx.fillStyle = '#C08A55'; ctx.fill();
      ctx.beginPath();
      ctx.ellipse(0, -10, 15, 8, 0, 0, TAU);
      ctx.fillStyle = '#8A5A32'; ctx.fill();
      ctx.strokeStyle = '#7A4A24'; ctx.lineWidth = 2; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(0, -17); ctx.lineTo(0, -24); ctx.stroke();
      circleFill(ctx, -4, 2, 2.2, 'rgba(255,255,255,0.35)');
    } else if (prop === 'mushroom') {
      roundRectPath(ctx, -6, -2, 12, 20, 4); ctx.fillStyle = '#F5E6D0'; ctx.fill();
      ctx.beginPath();
      ctx.arc(0, -2, 17, Math.PI, 0); ctx.closePath();
      ctx.fillStyle = '#F26D6D'; ctx.fill();
      circleFill(ctx, -7, -9, 3, 'rgba(255,255,255,0.85)');
      circleFill(ctx, 5, -12, 2.4, 'rgba(255,255,255,0.85)');
      circleFill(ctx, 9, -5, 2, 'rgba(255,255,255,0.8)');
    } else if (prop === 'leaf') {
      ctx.beginPath();
      ctx.moveTo(0, 20);
      ctx.quadraticCurveTo(-20, 4, 0, -20);
      ctx.quadraticCurveTo(20, 4, 0, 20);
      ctx.fillStyle = '#5FD08A'; ctx.fill();
      ctx.strokeStyle = 'rgba(30,120,70,0.55)'; ctx.lineWidth = 1.2; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, 18); ctx.lineTo(0, -14); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, 6); ctx.lineTo(-8, 0); ctx.moveTo(0, 0); ctx.lineTo(8, -6); ctx.stroke();
    } else if (prop === 'flower') {
      ctx.strokeStyle = '#5FAE68'; ctx.lineWidth = 2.5; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(0, 22); ctx.lineTo(0, -2); ctx.stroke();
      for (var pt = 0; pt < 6; pt++) {
        var pa = pt * TAU / 6 + 0.3;
        circleFill(ctx, Math.cos(pa) * 9, -8 + Math.sin(pa) * 9, 6.5, pt % 2 ? '#FFB8D8' : '#FF9AC0');
      }
      circleFill(ctx, 0, -8, 4.5, '#FFE08A');
    } else if (prop === 'bone') {
      ctx.save();
      ctx.rotate(-0.5);
      roundRectPath(ctx, -14, -4, 28, 8, 4); ctx.fillStyle = '#F2EEE4'; ctx.fill();
      circleFill(ctx, -15, -5, 5.5, '#F2EEE4'); circleFill(ctx, -15, 5, 5.5, '#F2EEE4');
      circleFill(ctx, 15, -5, 5.5, '#F2EEE4'); circleFill(ctx, 15, 5, 5.5, '#F2EEE4');
      ctx.restore();
    } else if (prop === 'apple') {
      ctx.beginPath(); ctx.arc(0, 2, 15, 0, TAU); ctx.fillStyle = '#F2606C'; ctx.fill();
      circleFill(ctx, -5, -3, 3.4, 'rgba(255,255,255,0.4)');
      ctx.strokeStyle = '#8A5A32'; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(0, -12); ctx.lineTo(2, -22); ctx.stroke();
      ellipseFill(ctx, 9, -17, 8, 4, '#6FBF7A');
    } else if (prop === 'crystal') {
      ctx.beginPath();
      ctx.moveTo(0, -22); ctx.lineTo(11, -4); ctx.lineTo(7, 18); ctx.lineTo(-7, 18); ctx.lineTo(-11, -4);
      ctx.closePath();
      var cg2 = ctx.createLinearGradient(0, -22, 0, 18);
      cg2.addColorStop(0, '#E8DBFF'); cg2.addColorStop(0.5, '#B79BFF'); cg2.addColorStop(1, '#7C58D8');
      ctx.fillStyle = cg2; ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.lineWidth = 1.2; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, -18); ctx.lineTo(0, 14); ctx.strokeStyle = 'rgba(255,255,255,0.4)'; ctx.stroke();
    } else if (prop === 'flame') {
      circleFill(ctx, 0, 2, 20, 'rgba(255,140,60,0.22)');
      ctx.beginPath();
      ctx.moveTo(0, -22);
      ctx.quadraticCurveTo(13, -4, 8, 8);
      ctx.quadraticCurveTo(4, 18, 0, 18);
      ctx.quadraticCurveTo(-4, 18, -8, 8);
      ctx.quadraticCurveTo(-13, -4, 0, -22);
      ctx.fillStyle = '#FF8A3C'; ctx.fill();
      ctx.beginPath();
      ctx.moveTo(0, -8);
      ctx.quadraticCurveTo(7, 2, 0, 12);
      ctx.quadraticCurveTo(-7, 2, 0, -8);
      ctx.fillStyle = '#FFE08A'; ctx.fill();
    } else if (prop === 'feather') {
      ctx.save();
      ctx.rotate(0.4);
      ctx.beginPath();
      ctx.moveTo(0, 20);
      ctx.quadraticCurveTo(-14, 2, 0, -22);
      ctx.quadraticCurveTo(14, 2, 0, 20);
      ctx.fillStyle = '#7FD8E8'; ctx.fill();
      ctx.strokeStyle = 'rgba(30,120,140,0.4)'; ctx.lineWidth = 1; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, 18); ctx.lineTo(0, -18); ctx.stroke();
      ctx.restore();
    } else if (prop === 'coin') {
      drawCoin(ctx, 0, 0, 15);
    } else {
      // star
      starPath(ctx, 0, 0, 18);
      var sg2 = ctx.createLinearGradient(0, -18, 0, 18);
      sg2.addColorStop(0, '#FFF3C9'); sg2.addColorStop(1, '#F5B93C');
      ctx.fillStyle = sg2; ctx.fill();
      ctx.strokeStyle = 'rgba(200,140,30,0.6)'; ctx.lineWidth = 1.2; ctx.stroke();
    }
    ctx.restore();
  }

/* ---------------- 每只小动物自己的屋子 ---------------- */

  /** 每种房子自带的家具配色 */
  var NATIVE_MAT = {
    shell: { bed: '#FFE0CE', bed2: '#F0B293', cloth: '#FFB8C8' },
    tree:  { bed: '#E2C08E', bed2: '#B98F5E', cloth: '#8FBF6A' },
    coral: { bed: '#D8F2F8', bed2: '#9FD8E8', cloth: '#FF9AB2' },
    farm:  { bed: '#F5E2AC', bed2: '#D8BE7E', cloth: '#E8794B' },
    mush:  { bed: '#C4DCA8', bed2: '#8FBF7A', cloth: '#E86B6B' },
    tent:  { bed: '#F2DCC2', bed2: '#D8B896', cloth: '#A98BFF' },
    cave:  { bed: '#C4BCBC', bed2: '#8F8888', cloth: '#C08A55' },
    ice:   { bed: '#EAF8FF', bed2: '#B9DCF0', cloth: '#7FA8D8' },
    cloud: { bed: '#FFFFFF', bed2: '#DCE8FA', cloth: '#FFD166' },
    ship:  { bed: '#D8AE7E', bed2: '#A87C50', cloth: '#7FA8D8' }
  };

  /** 墙面：10 种房子 10 种纹理 */
  function drawHutWall(ctx, x, y, w, h, hut, t) {
    var i, px, py;
    var lw = Math.max(1, w * 0.005);
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    if (hut.id === 'shell') {
      ctx.strokeStyle = 'rgba(255,255,255,0.24)';
      ctx.lineWidth = lw;
      var cx = x + w * 0.5, by = y + h * 1.06;
      for (i = 0; i <= 10; i++) {
        var a = Math.PI + (i / 10) * Math.PI;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * w * 1.15, by + Math.sin(a) * w * 1.15);
        ctx.lineTo(cx + Math.cos(a) * w * 0.24, by + Math.sin(a) * w * 0.24);
        ctx.stroke();
      }
      for (i = 1; i <= 3; i++) {
        ctx.beginPath();
        ctx.arc(cx, by, w * 0.24 + i * w * 0.24, Math.PI, 0);
        ctx.strokeStyle = 'rgba(255,255,255,0.15)';
        ctx.stroke();
      }
      for (i = 0; i < 3; i++) {
        px = x + w * (0.13 + i * 0.33);
        py = y + h * (0.22 + (i % 2) * 0.12);
        ctx.beginPath();
        ctx.arc(px, py, Math.max(3, w * 0.022), Math.PI, 0);
        ctx.closePath();
        ctx.fillStyle = 'rgba(255,214,196,0.7)';
        ctx.fill();
      }
    } else if (hut.id === 'tree') {
      ctx.strokeStyle = 'rgba(92,62,36,0.20)';
      ctx.lineWidth = Math.max(1.2, w * 0.006);
      var rows = 6;
      for (i = 1; i < rows; i++) {
        var ly = y + (h * i) / rows;
        ctx.beginPath();
        ctx.moveTo(x, ly);
        ctx.lineTo(x + w, ly);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(x + w * ((i % 2) ? 0.34 : 0.68), ly - h / rows);
        ctx.lineTo(x + w * ((i % 2) ? 0.34 : 0.68), ly);
        ctx.stroke();
      }
      ellipseFill(ctx, x + w * 0.72, y + h * 0.30, Math.max(2, w * 0.02), Math.max(3, h * 0.045), 'rgba(92,62,36,0.28)');
      ellipseFill(ctx, x + w * 0.18, y + h * 0.66, Math.max(2, w * 0.014), Math.max(2, h * 0.032), 'rgba(92,62,36,0.22)');
    } else if (hut.id === 'coral') {
      ctx.strokeStyle = 'rgba(255,255,255,0.22)';
      ctx.lineWidth = lw;
      for (i = 0; i < 6; i++) {
        px = x + w * (0.08 + i * 0.17);
        ctx.beginPath();
        ctx.moveTo(px, y + h);
        ctx.quadraticCurveTo(px + w * 0.035, y + h * 0.55, px + w * 0.006, y + h * 0.14);
        ctx.stroke();
      }
      for (i = 0; i < 11; i++) {
        circleFill(
          ctx,
          x + w * (0.06 + ((i * 0.37) % 0.88)),
          y + h * (0.12 + ((i * 0.29) % 0.74)),
          Math.max(1.5, w * 0.008),
          'rgba(255,190,205,0.45)'
        );
      }
    } else if (hut.id === 'farm') {
      // 白灰墙：竖木板缝 + 下墙裙，看起来才像一间农舍
      ctx.strokeStyle = 'rgba(146,114,84,0.15)';
      ctx.lineWidth = 1;
      for (i = 1; i < 7; i++) {
        ctx.beginPath();
        ctx.moveTo(x + (w * i) / 7, y);
        ctx.lineTo(x + (w * i) / 7, y + h);
        ctx.stroke();
      }
      ctx.fillStyle = 'rgba(150,112,74,0.10)';
      ctx.fillRect(x, y + h * 0.74, w, h * 0.26);
      ctx.strokeStyle = 'rgba(124,88,56,0.22)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(x, y + h * 0.74);
      ctx.lineTo(x + w, y + h * 0.74);
      ctx.stroke();
      // 木梁
      ctx.strokeStyle = 'rgba(124,88,56,0.42)';
      ctx.lineWidth = Math.max(2, w * 0.013);
      ctx.strokeRect(x + w * 0.045, y + h * 0.04, w * 0.91, h * 0.93);
      // 上横梁 + 两根短撑，做成半木结构的样子（不要长斜线，容易看起来像电线）
      ctx.beginPath();
      ctx.moveTo(x, y + h * 0.20);
      ctx.lineTo(x + w, y + h * 0.20);
      ctx.stroke();
      ctx.lineWidth = Math.max(1.4, w * 0.008);
      ctx.strokeStyle = 'rgba(124,88,56,0.30)';
      ctx.beginPath();
      ctx.moveTo(x + w * 0.20, y + h * 0.20);
      ctx.lineTo(x + w * 0.20, y + h * 0.46);
      ctx.moveTo(x + w * 0.80, y + h * 0.20);
      ctx.lineTo(x + w * 0.80, y + h * 0.46);
      ctx.stroke();
      // 挂着的干草束
      ctx.strokeStyle = 'rgba(196,158,88,0.55)';
      ctx.lineWidth = Math.max(1.4, w * 0.008);
      for (i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.moveTo(x + w * (0.62 + i * 0.03), y + h * 0.30);
        ctx.quadraticCurveTo(x + w * (0.63 + i * 0.03), y + h * 0.38, x + w * (0.60 + i * 0.04), y + h * 0.46);
        ctx.stroke();
      }
      ctx.strokeStyle = 'rgba(150,112,74,0.5)';
      ctx.beginPath();
      ctx.moveTo(x + w * 0.61, y + h * 0.30);
      ctx.lineTo(x + w * 0.70, y + h * 0.30);
      ctx.stroke();
    } else if (hut.id === 'mush') {
      for (i = 0; i < 13; i++) {
        var ga = 0.10 + 0.09 * (0.5 + 0.5 * Math.sin(t * 1.6 + i * 1.7));
        circleFill(
          ctx,
          x + w * (0.07 + ((i * 0.31) % 0.86)),
          y + h * (0.10 + ((i * 0.23) % 0.78)),
          Math.max(1.2, w * (0.006 + (i % 3) * 0.003)),
          'rgba(198,255,190,' + ga.toFixed(2) + ')'
        );
      }
    } else if (hut.id === 'tent') {
      for (i = 0; i < 5; i++) {
        if (i % 2 === 0) {
          ctx.fillStyle = 'rgba(255,255,255,0.06)';
          ctx.fillRect(x + w * (i / 5), y, w / 5, h);
        }
        ctx.strokeStyle = 'rgba(255,255,255,0.13)';
        ctx.lineWidth = lw;
        ctx.beginPath();
        ctx.moveTo(x + w * (i / 5), y);
        ctx.lineTo(x + w * (i / 5), y + h);
        ctx.stroke();
      }
      for (i = 0; i < 7; i++) {
        var sa = 0.4 + 0.35 * Math.sin(t * 1.8 + i * 1.3);
        starPath(ctx, x + w * (0.10 + ((i * 0.29) % 0.8)), y + h * (0.12 + ((i * 0.33) % 0.7)), Math.max(1.8, w * 0.012));
        ctx.fillStyle = 'rgba(255,240,190,' + sa.toFixed(2) + ')';
        ctx.fill();
      }
    } else if (hut.id === 'cave') {
      ctx.strokeStyle = 'rgba(0,0,0,0.22)';
      ctx.lineWidth = Math.max(1.2, w * 0.007);
      for (i = 0; i < 6; i++) {
        var rx = x + w * (0.05 + (i % 3) * 0.32) + (i % 2) * w * 0.02;
        var ry = y + h * (0.06 + Math.floor(i / 3) * 0.42);
        roundRectPath(ctx, rx, ry, w * 0.28, h * 0.36, w * 0.035);
        ctx.fillStyle = 'rgba(255,240,225,' + (0.04 + (i % 3) * 0.025).toFixed(3) + ')';
        ctx.fill();
        ctx.strokeStyle = 'rgba(0,0,0,0.22)';
        ctx.stroke();
        ctx.strokeStyle = 'rgba(255,255,255,0.10)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(rx + w * 0.03, ry + h * 0.07);
        ctx.lineTo(rx + w * 0.25, ry + h * 0.07);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(0,0,0,0.22)';
        ctx.lineWidth = Math.max(1.2, w * 0.007);
      }
    } else if (hut.id === 'ice') {
      ctx.strokeStyle = 'rgba(120,180,220,0.30)';
      ctx.lineWidth = lw;
      for (i = 1; i < 5; i++) {
        ctx.beginPath();
        ctx.moveTo(x, y + (h * i) / 5);
        ctx.lineTo(x + w, y + (h * i) / 5);
        ctx.stroke();
      }
      for (i = 0; i < 4; i++) {
        var vx = x + w * (0.18 + i * 0.22);
        ctx.beginPath();
        ctx.moveTo(vx, y + (h * (i % 2 ? 0 : 1)) / 5);
        ctx.lineTo(vx, y + (h * ((i % 2 ? 0 : 1) + 1)) / 5);
        ctx.stroke();
      }
      for (i = 0; i < 5; i++) {
        px = x + w * (0.12 + ((i * 0.27) % 0.8));
        py = y + h * (0.18 + ((i * 0.31) % 0.6));
        var sr = Math.max(2, w * 0.012);
        ctx.strokeStyle = 'rgba(255,255,255,0.6)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(px - sr, py); ctx.lineTo(px + sr, py);
        ctx.moveTo(px, py - sr); ctx.lineTo(px, py + sr);
        ctx.stroke();
      }
    } else if (hut.id === 'cloud') {
      for (i = 0; i < 5; i++) {
        var ccx = x + w * (0.18 + (i % 3) * 0.28);
        var ccy = y + h * (0.22 + Math.floor(i / 3) * 0.40);
        circleFill(ctx, ccx, ccy, w * 0.10, 'rgba(255,255,255,0.26)');
        circleFill(ctx, ccx + w * 0.075, ccy + h * 0.03, w * 0.065, 'rgba(255,255,255,0.20)');
      }
    } else if (hut.id === 'ship') {
      ctx.strokeStyle = 'rgba(24,20,38,0.30)';
      ctx.lineWidth = Math.max(1.2, w * 0.006);
      for (i = 1; i < 5; i++) {
        ctx.beginPath();
        ctx.moveTo(x, y + (h * i) / 5);
        ctx.lineTo(x + w, y + (h * i) / 5);
        ctx.stroke();
      }
      for (i = 0; i < 9; i++) {
        circleFill(
          ctx,
          x + w * (0.08 + (i % 4) * 0.27),
          y + h * (0.09 + Math.floor(i / 4) * 0.28),
          Math.max(1, w * 0.005),
          'rgba(20,16,30,0.35)'
        );
      }
      ctx.strokeStyle = 'rgba(200,170,120,0.22)';
      ctx.lineWidth = Math.max(1, w * 0.005);
      ctx.beginPath();
      ctx.moveTo(x, y + h * 0.14);
      ctx.quadraticCurveTo(x + w * 0.5, y + h * 0.22, x + w, y + h * 0.12);
      ctx.stroke();
    }

    ctx.restore();
  }

  /** 地面：10 种房子 10 种地面 */
  function drawHutFloor(ctx, x, y, w, h, hut, t) {
    var i, px, py;
    var lw = Math.max(1, w * 0.005);
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();
    ctx.lineCap = 'round';

    if (hut.id === 'shell' || hut.id === 'coral') {
      ctx.strokeStyle = hut.id === 'shell' ? 'rgba(196,146,86,0.28)' : 'rgba(220,180,140,0.30)';
      ctx.lineWidth = lw;
      for (i = 0; i < 4; i++) {
        var ly2 = y + h * (0.20 + i * 0.24);
        ctx.beginPath();
        ctx.moveTo(x, ly2);
        ctx.quadraticCurveTo(x + w * 0.3, ly2 - h * 0.06, x + w * 0.55, ly2);
        ctx.quadraticCurveTo(x + w * 0.8, ly2 + h * 0.06, x + w, ly2);
        ctx.stroke();
      }
      for (i = 0; i < 4; i++) {
        px = x + w * (0.12 + i * 0.25);
        py = y + h * (0.32 + (i % 2) * 0.4);
        ctx.beginPath();
        ctx.arc(px, py, Math.max(2, w * 0.012), Math.PI, 0);
        ctx.closePath();
        ctx.fillStyle = 'rgba(255,222,196,0.55)';
        ctx.fill();
      }
    } else if (hut.id === 'tree' || hut.id === 'farm') {
      ctx.strokeStyle = hut.id === 'tree' ? 'rgba(120,80,45,0.28)' : 'rgba(150,105,60,0.24)';
      ctx.lineWidth = lw;
      for (i = 1; i < 5; i++) {
        var by2 = y + (h * i) / 5;
        ctx.beginPath();
        ctx.moveTo(x, by2);
        ctx.lineTo(x + w, by2);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(x + w * ((i % 2) ? 0.24 : 0.62), by2 - h / 5);
        ctx.lineTo(x + w * ((i % 2) ? 0.24 : 0.62), by2);
        ctx.stroke();
      }
    } else if (hut.id === 'mush') {
      for (i = 0; i < 18; i++) {
        circleFill(
          ctx,
          x + w * (0.04 + ((i * 0.23) % 0.92)),
          y + h * (0.10 + ((i * 0.37) % 0.84)),
          Math.max(1.2, w * 0.007),
          'rgba(150,210,130,0.30)'
        );
      }
    } else if (hut.id === 'tent') {
      ctx.strokeStyle = 'rgba(255,255,255,0.16)';
      ctx.lineWidth = Math.max(1.5, w * 0.008);
      for (i = 0; i < 5; i++) {
        px = x + w * (0.05 + i * 0.24);
        ctx.beginPath();
        ctx.moveTo(px, y);
        ctx.lineTo(px + w * 0.10, y + h);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(px + w * 0.10, y);
        ctx.lineTo(px, y + h);
        ctx.stroke();
      }
    } else if (hut.id === 'cave') {
      ctx.strokeStyle = 'rgba(0,0,0,0.20)';
      ctx.lineWidth = lw;
      for (i = 0; i < 7; i++) {
        px = x + w * (0.10 + (i % 4) * 0.24);
        py = y + h * (0.18 + Math.floor(i / 4) * 0.42);
        ellipseFill(ctx, px, py, Math.max(3, w * 0.05), Math.max(2, h * 0.10), 'rgba(255,255,255,0.06)');
        ctx.beginPath();
        ctx.ellipse(px, py, Math.max(3, w * 0.05), Math.max(2, h * 0.10), 0, 0, TAU);
        ctx.stroke();
      }
    } else if (hut.id === 'ice') {
      ctx.strokeStyle = 'rgba(255,255,255,0.42)';
      ctx.lineWidth = Math.max(1, w * 0.005);
      for (i = 0; i < 4; i++) {
        px = x + w * (0.14 + i * 0.24);
        ctx.beginPath();
        ctx.moveTo(px, y + h * 0.85);
        ctx.lineTo(px + w * 0.10, y + h * 0.15);
        ctx.stroke();
      }
      for (i = 0; i < 4; i++) {
        circleFill(ctx, x + w * (0.2 + i * 0.2), y + h * (0.3 + (i % 2) * 0.4), Math.max(1.5, w * 0.008), 'rgba(255,255,255,0.55)');
      }
    } else if (hut.id === 'cloud') {
      for (i = 0; i < 5; i++) {
        ellipseFill(
          ctx,
          x + w * (0.10 + i * 0.20),
          y + h * (0.36 + (i % 2) * 0.3),
          w * 0.12,
          h * 0.20,
          'rgba(255,255,255,0.28)'
        );
      }
    } else if (hut.id === 'ship') {
      ctx.strokeStyle = 'rgba(24,20,38,0.26)';
      ctx.lineWidth = lw;
      for (i = 1; i < 5; i++) {
        var dy2 = y + (h * i) / 5;
        ctx.beginPath();
        ctx.moveTo(x, dy2);
        ctx.lineTo(x + w, dy2);
        ctx.stroke();
      }
      for (i = 0; i < 8; i++) {
        circleFill(ctx, x + w * (0.10 + (i % 4) * 0.26), y + h * (0.16 + Math.floor(i / 4) * 0.5), Math.max(1, w * 0.005), 'rgba(20,16,30,0.3)');
      }
    }
    ctx.restore();
  }

  /** 窗户：圆窗 / 拱窗 / 方窗 / 舷窗，每种房子各挑一种 */
  function drawHutWindow(ctx, x, y, w, h, shape, sky, t) {
    var cx = x + w / 2, cy = y + h / 2;
    var r = Math.min(w, h) / 2;
    function winPath() {
      ctx.beginPath();
      if (shape === 'round' || shape === 'porthole') {
        ctx.arc(cx, cy, r, 0, TAU);
      } else if (shape === 'arch') {
        ctx.moveTo(x, y + h);
        ctx.lineTo(x, y + r * 0.55);
        ctx.arc(cx, y + r * 0.55, w / 2, Math.PI, 0);
        ctx.lineTo(x + w, y + h);
        ctx.closePath();
      } else {
        roundRectPath(ctx, x, y, w, h, Math.max(2, w * 0.08));
      }
    }
    ctx.save();
    winPath();
    ctx.clip();
    var g = ctx.createLinearGradient(0, y, 0, y + h);
    g.addColorStop(0, sky[0]);
    g.addColorStop(1, sky[1]);
    ctx.fillStyle = g;
    ctx.fillRect(x, y, w, h);
    circleFill(ctx, x + w * 0.76, y + h * 0.26, Math.max(2, w * 0.09), 'rgba(255,255,255,0.55)');
    circleFill(ctx, x + w * 0.28, y + h * 0.74, Math.max(3, w * 0.15), 'rgba(255,255,255,0.16)');
    circleFill(ctx, x + w * 0.60, y + h * 0.82, Math.max(2, w * 0.10), 'rgba(255,255,255,0.12)');
    ctx.restore();

    winPath();
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.lineWidth = Math.max(2, w * 0.035);
    ctx.stroke();

    if (shape === 'porthole') {
      for (var i = 0; i < 6; i++) {
        var a = (i / 6) * TAU;
        circleFill(ctx, cx + Math.cos(a) * r * 0.86, cy + Math.sin(a) * r * 0.86, Math.max(1, w * 0.014), 'rgba(255,255,255,0.75)');
      }
    } else if (shape === 'square' || shape === 'arch') {
      ctx.strokeStyle = 'rgba(255,255,255,0.85)';
      ctx.lineWidth = Math.max(1.2, w * 0.025);
      ctx.beginPath();
      ctx.moveTo(cx, y + 2);
      ctx.lineTo(cx, y + h - 1);
      ctx.moveTo(x + 1, cy);
      ctx.lineTo(x + w - 1, cy);
      ctx.stroke();
    }

    // 窗台
    ctx.beginPath();
    roundRectPath(ctx, x - 5, y + h - 2, w + 10, 6, 3);
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.fill();
  }

  /** 屋里自带的家具：床 / 灯 / 植物 / 玩具，每种房子一套 */
  function drawNativeFurniture(ctx, hut, slot, x, y, s, t) {
    if (!hut || s <= 0) return;
    var id = hut.id;
    var m = NATIVE_MAT[id] || NATIVE_MAT.shell;
    var k = s / 30;
    var i, a;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(k, k);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    /* ---- 床 ---- */
    if (slot === 'bed') {
      // 统一的床骨架：床脚影 + 床腿 + 床架 + 床垫 + 被子 + 枕头；
      // 每间小屋只换床头板和被子花纹，所以一眼就能看出是床，又各有各的样子
      var frameC = m.bed2;
      if (id === 'ice') frameC = '#9FC6E0';
      else if (id === 'cloud') frameC = '#C6D4EC';
      ellipseFill(ctx, 0, 16.5, 31, 5.5, 'rgba(30,20,40,0.16)');

      if (id === 'ship') {
        // 吊床
        roundRectPath(ctx, -33, -32, 6, 46, 3); ctx.fillStyle = '#A87C50'; ctx.fill();
        roundRectPath(ctx, 27, -32, 6, 46, 3); ctx.fillStyle = '#A87C50'; ctx.fill();
        ctx.strokeStyle = 'rgba(218,196,150,0.95)';
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(-27, -27); ctx.quadraticCurveTo(0, 2, 27, -27); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(-27, -27); ctx.quadraticCurveTo(0, -8, 27, -27); ctx.stroke();
        ctx.strokeStyle = 'rgba(190,166,120,0.55)';
        ctx.lineWidth = 1;
        for (i = -2; i <= 2; i++) {
          ctx.beginPath();
          ctx.moveTo(i * 11, -27 + Math.abs(i) * 1.2);
          ctx.quadraticCurveTo(i * 10, -12, i * 9, 0);
          ctx.stroke();
        }
        ctx.beginPath();
        ctx.moveTo(-25, -25);
        ctx.quadraticCurveTo(0, 0, 25, -25);
        ctx.quadraticCurveTo(0, -14, -25, -25);
        ctx.closePath();
        ctx.fillStyle = m.cloth; ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.25)';
        ctx.fillRect(-16, -17, 8, 2);
        ctx.fillRect(2, -17, 8, 2);
        roundRectPath(ctx, -24, -30, 20, 11, 5.5); ctx.fillStyle = '#FFFDF6'; ctx.fill();
        ctx.restore();
        return;
      }

      /* 床头板 */
      if (id === 'shell') {
        ctx.beginPath();
        ctx.moveTo(-35, 8);
        ctx.quadraticCurveTo(-47, -20, -26, -30);
        ctx.quadraticCurveTo(-6, -34, -6, -8);
        ctx.lineTo(-6, 8);
        ctx.closePath();
        var hg1 = ctx.createLinearGradient(-42, -30, -8, 8);
        hg1.addColorStop(0, '#FFE9DA');
        hg1.addColorStop(1, '#EDAE8D');
        ctx.fillStyle = hg1; ctx.fill();
        ctx.strokeStyle = 'rgba(196,124,96,0.45)';
        ctx.lineWidth = 1;
        for (i = 0; i <= 4; i++) {
          ctx.beginPath();
          ctx.moveTo(-28, 6);
          ctx.quadraticCurveTo(-33 + i * 2.5, -12, -21 + i * 2.2, -27);
          ctx.stroke();
        }
      } else if (id === 'tree') {
        roundRectPath(ctx, -38, -26, 11, 34, 5); ctx.fillStyle = '#8A5E36'; ctx.fill();
        ellipseFill(ctx, -32.5, -26, 5.5, 3, '#C79A6B');
        ellipseFill(ctx, -32.5, -26, 2.4, 1.3, '#8A5E36');
        ctx.strokeStyle = 'rgba(255,255,255,0.16)';
        ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(-35, -14); ctx.lineTo(-35, 4); ctx.stroke();
        ctx.strokeStyle = '#7A5232';
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(-32, -24); ctx.quadraticCurveTo(-24, -33, -14, -32); ctx.stroke();
        ellipseFill(ctx, -13, -33, 7, 4, '#8FBF6A');
        ellipseFill(ctx, -22, -37, 5, 3, '#A6D07E');
      } else if (id === 'coral') {
        ctx.strokeStyle = '#F58AA6';
        ctx.lineWidth = 5;
        ctx.beginPath(); ctx.moveTo(-29, 6); ctx.lineTo(-29, -18); ctx.stroke();
        ctx.strokeStyle = '#FFA9BE';
        ctx.lineWidth = 3.6;
        ctx.beginPath(); ctx.moveTo(-29, -8); ctx.quadraticCurveTo(-37, -20, -39, -28); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(-29, -14); ctx.quadraticCurveTo(-20, -24, -16, -31); ctx.stroke();
        circleFill(ctx, -39, -29, 3, '#FFC2D2');
        circleFill(ctx, -16, -33, 3, '#FFC2D2');
        circleFill(ctx, -29, -20, 2, '#FFE0E8');
      } else if (id === 'farm') {
        // 木床头：两根立柱 + 上横梁 + 一颗谷仓星
        roundRectPath(ctx, -37, -30, 6, 38, 3); ctx.fillStyle = '#B07B4A'; ctx.fill();
        roundRectPath(ctx, -13, -30, 6, 38, 3); ctx.fillStyle = '#B07B4A'; ctx.fill();
        roundRectPath(ctx, -38, -32, 32, 8, 3); ctx.fillStyle = '#C08B55'; ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.20)';
        ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(-36, -30); ctx.lineTo(-15, -30); ctx.stroke();
        starPath(ctx, -22, -18, 5);
        ctx.fillStyle = '#F5E2AC'; ctx.fill();
      } else if (id === 'mush') {
        roundRectPath(ctx, -33, -8, 15, 14, 4); ctx.fillStyle = '#E8DCC4'; ctx.fill();
        ctx.beginPath();
        ctx.arc(-25.5, -14, 18, Math.PI, 0);
        ctx.closePath();
        ctx.fillStyle = '#E86B6B'; ctx.fill();
        circleFill(ctx, -34, -20, 3.2, 'rgba(255,255,255,0.9)');
        circleFill(ctx, -20, -24, 2.6, 'rgba(255,255,255,0.9)');
        circleFill(ctx, -26, -10, 2, 'rgba(255,255,255,0.7)');
      } else if (id === 'tent') {
        ctx.strokeStyle = '#B08A5A';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(-38, 8); ctx.lineTo(-12, -34);
        ctx.moveTo(-12, 8); ctx.lineTo(-38, -34);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(-12, -34); ctx.lineTo(-2, -28); ctx.lineTo(-12, -22);
        ctx.closePath();
        ctx.fillStyle = '#FF9AB2'; ctx.fill();
      } else if (id === 'cave') {
        ctx.beginPath();
        ctx.moveTo(-40, 8);
        ctx.lineTo(-40, -22);
        ctx.lineTo(-34, -30);
        ctx.lineTo(-23, -26);
        ctx.lineTo(-14, -32);
        ctx.lineTo(-8, -20);
        ctx.lineTo(-8, 8);
        ctx.closePath();
        ctx.fillStyle = '#9A9290'; ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.16)';
        ctx.lineWidth = 1;
        ctx.stroke();
        triFill(ctx, [[-30, -2], [-24, 4], [-27, -16]], 'rgba(150,220,255,0.9)');
        triFill(ctx, [[-20, 2], [-15, 6], [-18, -10]], 'rgba(255,170,210,0.85)');
      } else if (id === 'ice') {
        roundRectPath(ctx, -40, -30, 15, 38, 5);
        var ig = ctx.createLinearGradient(-40, -30, -25, 8);
        ig.addColorStop(0, '#EAF9FF');
        ig.addColorStop(1, '#B7DCF0');
        ctx.fillStyle = ig; ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.75)';
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.beginPath(); ctx.moveTo(-36, -22); ctx.lineTo(-31, -14); ctx.stroke();
        circleFill(ctx, -32, -6, 2, 'rgba(255,255,255,0.9)');
      } else if (id === 'cloud') {
        circleFill(ctx, -32, -10, 13, '#FFFFFF');
        circleFill(ctx, -38, -2, 10, '#F4F8FF');
        circleFill(ctx, -22, -19, 10, '#FFFFFF');
        circleFill(ctx, -20, -4, 9, '#F4F8FF');
      }

      /* 床腿 + 床架 + 床垫 */
      roundRectPath(ctx, -27, 2, 5, 13, 2); ctx.fillStyle = frameC; ctx.fill();
      roundRectPath(ctx, 22, 2, 5, 13, 2); ctx.fillStyle = frameC; ctx.fill();
      roundRectPath(ctx, 25, -18, 5, 23, 2.5); ctx.fillStyle = frameC; ctx.fill();
      roundRectPath(ctx, -31, -7, 62, 15, 6); ctx.fillStyle = frameC; ctx.fill();
      ctx.strokeStyle = 'rgba(60,42,30,0.22)';
      ctx.lineWidth = 1;
      ctx.stroke();
      roundRectPath(ctx, -29, -12, 58, 13, 5.5); ctx.fillStyle = m.bed; ctx.fill();
      ctx.strokeStyle = 'rgba(60,42,30,0.13)';
      ctx.stroke();
      roundRectPath(ctx, -27, -11, 54, 4, 2); ctx.fillStyle = 'rgba(255,255,255,0.30)'; ctx.fill();

      /* 被子 */
      roundRectPath(ctx, -4, -14, 34, 17, 7); ctx.fillStyle = m.cloth; ctx.fill();
      roundRectPath(ctx, -4, -14, 7, 17, 3.5); ctx.fillStyle = 'rgba(255,255,255,0.26)'; ctx.fill();
      ctx.save();
      roundRectPath(ctx, -4, -14, 34, 17, 7);
      ctx.clip();
      ctx.strokeStyle = 'rgba(255,255,255,0.42)';
      ctx.lineWidth = 1.2;
      if (id === 'farm' || id === 'ship') {
        for (i = 0; i < 3; i++) {
          ctx.beginPath(); ctx.moveTo(-4 + i * 11, -14); ctx.lineTo(-4 + i * 11, 3); ctx.stroke();
        }
        for (i = 0; i < 2; i++) {
          ctx.beginPath(); ctx.moveTo(-4, -8 + i * 7); ctx.lineTo(30, -8 + i * 7); ctx.stroke();
        }
      } else if (id === 'tent') {
        for (i = 0; i < 3; i++) {
          ctx.beginPath();
          ctx.moveTo(-4, -10 + i * 6);
          ctx.lineTo(8, -13 + i * 6);
          ctx.lineTo(18, -10 + i * 6);
          ctx.lineTo(30, -13 + i * 6);
          ctx.stroke();
        }
      } else if (id === 'ice') {
        ctx.strokeStyle = 'rgba(255,255,255,0.65)';
        for (i = 0; i < 3; i++) {
          ctx.beginPath();
          ctx.moveTo(-2 + i * 10, 4);
          ctx.lineTo(10 + i * 10, -14);
          ctx.stroke();
        }
      } else if (id === 'cave') {
        ctx.strokeStyle = 'rgba(255,255,255,0.22)';
        for (i = 0; i < 6; i++) {
          ctx.beginPath();
          ctx.moveTo(-2 + i * 6, -13);
          ctx.lineTo(-4 + i * 6, 3);
          ctx.stroke();
        }
      } else if (id === 'cloud') {
        starPath(ctx, 6, -7, 3.4); ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.fill();
        starPath(ctx, 17, -3, 2.6); ctx.fillStyle = 'rgba(255,255,255,0.75)'; ctx.fill();
      } else if (id === 'shell') {
        for (i = 0; i < 3; i++) {
          ctx.beginPath();
          ctx.arc(2 + i * 10, 0, 6, Math.PI, 0);
          ctx.stroke();
        }
      } else if (id === 'mush') {
        for (i = 0; i < 4; i++) {
          circleFill(ctx, 0 + (i % 2) * 12, -9 + Math.floor(i / 2) * 7, 2.2, 'rgba(255,255,255,0.55)');
        }
      } else if (id === 'coral') {
        for (i = 0; i < 4; i++) {
          circleFill(ctx, 0 + (i % 2) * 13, -10 + Math.floor(i / 2) * 8, 2.4, 'rgba(255,255,255,0.5)');
        }
      } else if (id === 'tree') {
        for (i = 0; i < 3; i++) {
          ellipseFill(ctx, 2 + i * 10, -6 + (i % 2) * 5, 4, 2.2, 'rgba(255,255,255,0.45)');
        }
      }
      ctx.restore();

      /* 枕头 */
      roundRectPath(ctx, -27, -17, 19, 11, 5.5); ctx.fillStyle = '#FFFDF6'; ctx.fill();
      ctx.strokeStyle = 'rgba(196,182,156,0.45)';
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(-23, -16); ctx.quadraticCurveTo(-17.5, -11.5, -12, -16);
      ctx.stroke();

      ctx.restore();
      return;
    }

    /* ---- 灯 ---- */
    if (slot === 'lamp') {
      if (id === 'tree') {
        roundRectPath(ctx, -9, -16, 18, 26, 6); ctx.fillStyle = 'rgba(220,240,230,0.55)'; ctx.fill();
        ctx.strokeStyle = '#8FBF7A'; ctx.lineWidth = 2; ctx.stroke();
        for (i = 0; i < 4; i++) {
          var fa = 0.5 + 0.5 * Math.sin(t * 3 + i * 1.9);
          circleFill(ctx, -4 + (i % 2) * 8, -10 + Math.floor(i / 2) * 10, Math.max(1.4, 2.2), 'rgba(240,255,140,' + (0.5 + 0.4 * fa).toFixed(2) + ')');
        }
        roundRectPath(ctx, -6, -18, 12, 4, 2); ctx.fillStyle = '#B98F5E'; ctx.fill();
      } else if (id === 'coral') {
        circleFill(ctx, 0, -6, 16, 'rgba(150,230,255,0.22)');
        ctx.beginPath();
        ctx.arc(0, -10, 11, Math.PI, 0);
        ctx.closePath();
        ctx.fillStyle = 'rgba(190,240,255,0.9)';
        ctx.fill();
        for (i = 0; i < 4; i++) {
          ctx.strokeStyle = 'rgba(255,170,210,0.75)';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(-7 + i * 4.6, -10);
          ctx.quadraticCurveTo(-8 + i * 5 + Math.sin(t + i) * 2, 0, -7 + i * 4.6, 10);
          ctx.stroke();
        }
        circleFill(ctx, 0, -10, 4, 'rgba(255,255,255,0.9)');
      } else if (id === 'farm') {
        roundRectPath(ctx, -8, -4, 16, 20, 3); ctx.fillStyle = '#8C6A4E'; ctx.fill();
        roundRectPath(ctx, -10, -8, 20, 6, 2); ctx.fillStyle = '#A8845E'; ctx.fill();
        circleFill(ctx, 0, 6, 6, 'rgba(255,220,120,0.55)');
        ctx.beginPath();
        ctx.moveTo(0, -2);
        ctx.quadraticCurveTo(5, 4, 0, 10);
        ctx.quadraticCurveTo(-5, 4, 0, -2);
        ctx.fillStyle = '#FFC93C'; ctx.fill();
      } else if (id === 'mush') {
        for (i = 0; i < 3; i++) {
          var mh = 10 + i * 5;
          ctx.strokeStyle = '#EFE6D2'; ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(-10 + i * 10, 12);
          ctx.lineTo(-10 + i * 10, 12 - mh);
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(-10 + i * 10, 12 - mh, 7, Math.PI, 0);
          ctx.closePath();
          ctx.fillStyle = i === 1 ? '#FF9AA8' : '#FFD166';
          ctx.fill();
        }
        circleFill(ctx, 0, 0, 16, 'rgba(255,240,150,0.16)');
      } else if (id === 'tent') {
        roundRectPath(ctx, -2, -6, 4, 22, 2); ctx.fillStyle = '#B08A5A'; ctx.fill();
        ctx.strokeStyle = 'rgba(255,240,190,0.5)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(0, -4); ctx.quadraticCurveTo(8, -12, 14, -4);
        ctx.stroke();
        starPath(ctx, 15, -4, 5);
        ctx.fillStyle = '#FFEBA0'; ctx.fill();
        starPath(ctx, 8, -14, 3.4);
        ctx.fillStyle = '#FFF3C9'; ctx.fill();
      } else if (id === 'cave') {
        roundRectPath(ctx, -2, -6, 5, 24, 2); ctx.fillStyle = '#7A5A3E'; ctx.fill();
        circleFill(ctx, 0, -12, 14, 'rgba(255,150,80,0.30)');
        ctx.beginPath();
        ctx.moveTo(0, -24);
        ctx.quadraticCurveTo(9, -12, 0, -2);
        ctx.quadraticCurveTo(-9, -12, 0, -24);
        ctx.fillStyle = '#FF8A3C'; ctx.fill();
        circleFill(ctx, 0.5, -12, 4, '#FFE08A');
      } else if (id === 'ice') {
        roundRectPath(ctx, -11, -14, 22, 26, 5); ctx.fillStyle = 'rgba(210,245,255,0.9)'; ctx.fill();
        ctx.strokeStyle = 'rgba(120,190,225,0.8)'; ctx.lineWidth = 1.5; ctx.stroke();
        circleFill(ctx, 0, 0, 12, 'rgba(160,225,255,0.35)');
        circleFill(ctx, 0, 0, 6, 'rgba(235,252,255,0.95)');
      } else if (id === 'cloud') {
        circleFill(ctx, -7, 2, 9, 'rgba(255,255,255,0.95)');
        circleFill(ctx, 7, 2, 8, 'rgba(255,255,255,0.95)');
        circleFill(ctx, 0, -4, 10, '#FFFFFF');
        ctx.strokeStyle = 'rgba(255,240,190,0.8)'; ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(0, 10); ctx.lineTo(0, 18);
        ctx.stroke();
        starPath(ctx, 0, 20, 5);
        ctx.fillStyle = '#FFD166'; ctx.fill();
      } else if (id === 'ship') {
        ctx.strokeStyle = '#C8A870'; ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(0, -26); ctx.lineTo(0, -16);
        ctx.stroke();
        roundRectPath(ctx, -9, -16, 18, 22, 4); ctx.fillStyle = '#B08560'; ctx.fill();
        ctx.strokeStyle = '#7A5A3E'; ctx.lineWidth = 1.5; ctx.stroke();
        circleFill(ctx, 0, -4, 7, 'rgba(255,220,120,0.6)');
        circleFill(ctx, 0, -4, 3.5, '#FFEBA0');
      } else {
        // shell：贝壳 + 珍珠
        ctx.beginPath();
        ctx.arc(0, 10, 15, Math.PI, 0);
        ctx.closePath();
        ctx.fillStyle = '#F7C6B0'; ctx.fill();
        circleFill(ctx, 0, -4, 13, 'rgba(255,235,190,0.35)');
        circleFill(ctx, 0, -4, 8, '#FFF6E8');
        circleFill(ctx, -2, -6, 2.2, 'rgba(255,255,255,0.95)');
      }
      ctx.restore();
      return;
    }

    /* ---- 植物 ---- */
    if (slot === 'plant') {
      ctx.beginPath();
      ctx.moveTo(-11, 4); ctx.lineTo(11, 4); ctx.lineTo(8, 20); ctx.lineTo(-8, 20);
      ctx.closePath();
      ctx.fillStyle = id === 'ice' ? 'rgba(200,235,250,0.9)' : (id === 'ship' ? '#8C6A4E' : '#D9825A');
      ctx.fill();
      roundRectPath(ctx, -13, 0, 26, 6, 3);
      ctx.fillStyle = id === 'ice' ? 'rgba(180,225,245,0.95)' : (id === 'ship' ? '#7A5A3E' : '#C46F49');
      ctx.fill();

      if (id === 'shell') {
        circleFill(ctx, 0, -6, 8, '#B98F5E');
        ellipseFill(ctx, -8, -16, 9, 4, '#6FBF7A');
        ellipseFill(ctx, 7, -18, 9, 4, '#7FD08A');
        ellipseFill(ctx, 0, -22, 8, 4, '#5FAE68');
      } else if (id === 'tree') {
        for (i = -2; i <= 2; i++) {
          ctx.strokeStyle = i % 2 ? '#6FBF7A' : '#8FD07A';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.quadraticCurveTo(i * 8, -12, i * 12, -22 - Math.abs(i) * 2);
          ctx.stroke();
        }
      } else if (id === 'coral') {
        ctx.strokeStyle = '#5FBFA8';
        ctx.lineWidth = 2.6;
        for (i = -1; i <= 1; i++) {
          ctx.beginPath();
          ctx.moveTo(i * 6, 0);
          ctx.quadraticCurveTo(i * 8 + Math.sin(t + i) * 3, -14, i * 11, -24);
          ctx.stroke();
        }
      } else if (id === 'farm') {
        ctx.strokeStyle = '#D9B84E';
        ctx.lineWidth = 1.8;
        for (i = -1; i <= 1; i++) {
          ctx.beginPath();
          ctx.moveTo(i * 6, 0);
          ctx.lineTo(i * 7, -22);
          ctx.stroke();
          for (var g2 = 0; g2 < 3; g2++) {
            ellipseFill(ctx, i * 7 + (g2 % 2 ? 3 : -3), -10 - g2 * 6, 3.2, 2, '#EFD06A');
          }
        }
      } else if (id === 'mush') {
        circleFill(ctx, 0, -12, 13, '#8FBF7A');
        circleFill(ctx, -5, -16, 6, '#A8D08A');
        circleFill(ctx, 6, -8, 5, '#7FAF68');
        circleFill(ctx, -4, -22, 2.4, '#FF9AC0');
      } else if (id === 'tent') {
        roundRectPath(ctx, -5, -20, 10, 22, 5); ctx.fillStyle = '#6FBF7A'; ctx.fill();
        roundRectPath(ctx, -12, -12, 8, 5, 2.5); ctx.fillStyle = '#6FBF7A'; ctx.fill();
        roundRectPath(ctx, -12, -12, 4, 10, 2); ctx.fillStyle = '#6FBF7A'; ctx.fill();
        roundRectPath(ctx, 5, -16, 8, 5, 2.5); ctx.fillStyle = '#6FBF7A'; ctx.fill();
      } else if (id === 'cave') {
        ellipseFill(ctx, 0, -6, 12, 9, '#4E6A4E');
        for (i = 0; i < 4; i++) {
          var gl = 0.35 + 0.3 * Math.sin(t * 2 + i);
          circleFill(ctx, -6 + (i % 2) * 10, -8 + Math.floor(i / 2) * 6, 2, 'rgba(190,255,170,' + gl.toFixed(2) + ')');
        }
      } else if (id === 'ice') {
        for (i = 0; i < 5; i++) {
          var an = (i / 5) * TAU;
          ellipseFill(ctx, Math.cos(an) * 7, -12 + Math.sin(an) * 5, 5, 2.6, 'rgba(225,248,255,0.95)');
        }
        circleFill(ctx, 0, -12, 3.4, '#BFE9FF');
      } else if (id === 'cloud') {
        ctx.strokeStyle = '#9AAFC8'; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -16); ctx.stroke();
        circleFill(ctx, 0, -20, 7, 'rgba(255,255,255,0.95)');
        circleFill(ctx, -5, -22, 3, 'rgba(255,255,255,0.85)');
        circleFill(ctx, 5, -18, 3, 'rgba(255,255,255,0.85)');
      } else {
        // ship：小桶里的海草
        roundRectPath(ctx, -12, 0, 24, 18, 4); ctx.fillStyle = '#B08560'; ctx.fill();
        ctx.strokeStyle = '#7A5A3E'; ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.moveTo(-12, 6); ctx.lineTo(12, 6); ctx.stroke();
        ctx.strokeStyle = '#5FBFA8'; ctx.lineWidth = 2.4;
        for (i = -1; i <= 1; i++) {
          ctx.beginPath();
          ctx.moveTo(i * 6, 0);
          ctx.quadraticCurveTo(i * 9, -12, i * 8, -22);
          ctx.stroke();
        }
      }
      ctx.restore();
      return;
    }

    /* ---- 玩具 ---- */
    if (slot === 'toy') {
      if (id === 'shell') {
        starPath(ctx, 0, 0, 18);
        var stg = ctx.createLinearGradient(0, -18, 0, 18);
        stg.addColorStop(0, '#FFC9A8'); stg.addColorStop(1, '#FF8F6B');
        ctx.fillStyle = stg; ctx.fill();
        circleFill(ctx, -4, -4, 1.8, 'rgba(255,255,255,0.7)');
        circleFill(ctx, 5, 3, 1.4, 'rgba(255,255,255,0.6)');
      } else if (id === 'tree') {
        ellipseFill(ctx, 0, 0, 11, 16, '#A87C50');
        for (i = 0; i < 5; i++) {
          ellipseFill(ctx, 0, -12 + i * 6, 9 - (i % 2) * 1.5, 3, i % 2 ? '#8F6A44' : '#B98F5E');
        }
      } else if (id === 'coral') {
        ctx.beginPath();
        ctx.ellipse(0, 2, 16, 11, 0.2, 0, TAU);
        ctx.fillStyle = '#FFC2B0'; ctx.fill();
        triFill(ctx, [[10, -2], [26, -10], [24, 8]], '#F2A88F');
        ctx.strokeStyle = 'rgba(200,130,100,0.5)'; ctx.lineWidth = 1.2;
        for (i = 0; i < 3; i++) {
          ctx.beginPath();
          ctx.arc(0, 2, 6 + i * 4, -1.2, 1.2);
          ctx.stroke();
        }
      } else if (id === 'farm') {
        circleFill(ctx, 0, 0, 15, '#E8C86A');
        ctx.strokeStyle = 'rgba(180,140,50,0.5)'; ctx.lineWidth = 1.2;
        for (i = 0; i < 4; i++) {
          ctx.beginPath();
          ctx.arc(0, 0, 5 + i * 3.5, i, i + 2.6);
          ctx.stroke();
        }
      } else if (id === 'mush') {
        circleFill(ctx, 0, 0, 15, 'rgba(190,235,255,0.85)');
        circleFill(ctx, -4, -5, 5, 'rgba(255,255,255,0.8)');
        circleFill(ctx, 4, 4, 3, 'rgba(255,255,255,0.5)');
      } else if (id === 'tent') {
        triFill(ctx, [[0, -18], [14, 6], [-14, 6]], '#A98BFF');
        ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(0, -18); ctx.lineTo(0, 6);
        ctx.moveTo(-14, 6); ctx.lineTo(0, 10); ctx.lineTo(14, 6);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(255,255,255,0.5)';
        ctx.beginPath();
        ctx.moveTo(0, 6); ctx.quadraticCurveTo(6, 14, 0, 20);
        ctx.stroke();
      } else if (id === 'cave') {
        triFill(ctx, [[-14, 6], [-4, 6], [-9, -14]], 'rgba(150,220,255,0.9)');
        triFill(ctx, [[0, 6], [12, 6], [6, -8]], 'rgba(255,170,210,0.85)');
        triFill(ctx, [[-2, 10], [8, 10], [3, 0]], 'rgba(255,230,150,0.9)');
      } else if (id === 'ice') {
        circleFill(ctx, 0, 4, 13, '#FFFFFF');
        circleFill(ctx, -3, -10, 8, '#F2FBFF');
        circleFill(ctx, -3, -10, 3, 'rgba(190,230,255,0.9)');
      } else if (id === 'cloud') {
        var rot = t * 2.2;
        ctx.strokeStyle = '#B08A5A'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(0, 16); ctx.lineTo(0, -6); ctx.stroke();
        ctx.save();
        ctx.translate(0, -10);
        ctx.rotate(rot);
        for (i = 0; i < 4; i++) {
          ctx.save();
          ctx.rotate((i * Math.PI) / 2);
          triFill(ctx, [[0, 0], [11, -4], [11, 4]], ['#FFD166', '#FF9AA8', '#7BE7D5', '#A98BFF'][i]);
          ctx.restore();
        }
        ctx.restore();
        circleFill(ctx, 0, -10, 3, '#7A5A3E');
      } else {
        // ship：小罗盘
        circleFill(ctx, 0, 0, 16, '#C8A870');
        circleFill(ctx, 0, 0, 12, '#FFF6E0');
        ctx.strokeStyle = '#8C6A4E'; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.arc(0, 0, 12, 0, TAU); ctx.stroke();
        triFill(ctx, [[0, -9], [4, 0], [-4, 0]], '#FF6B6B');
        triFill(ctx, [[0, 9], [4, 0], [-4, 0]], '#7FA8D8');
        circleFill(ctx, 0, 0, 2.4, '#8C6A4E');
      }
      ctx.restore();
      return;
    }

    ctx.restore();
  }

  /** 小屋外观：过关动画里小动物跑回家的那间屋子（地面中心为原点） */
  function drawHutExterior(ctx, x, y, s, hut, t) {
    if (!hut || s <= 0) return;
    var id = hut.id;
    var m = NATIVE_MAT[id] || NATIVE_MAT.shell;
    var k = s / 40;
    var i, a, px;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(k, k);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    // 影子
    ellipseFill(ctx, 0, 2, 34, 6, 'rgba(0,0,0,0.22)');

    if (id === 'tree') {
      // 树干 + 树冠
      ctx.fillStyle = '#A87C50';
      ctx.beginPath();
      ctx.moveTo(-9, 0); ctx.lineTo(-7, -30); ctx.lineTo(7, -30); ctx.lineTo(9, 0);
      ctx.closePath(); ctx.fill();
      circleFill(ctx, -14, -40, 16, '#5FAE68');
      circleFill(ctx, 14, -42, 15, '#6FBF7A');
      circleFill(ctx, 0, -52, 17, '#7FD08A');
      // 门
      roundRectPath(ctx, -6, -22, 12, 22, 5); ctx.fillStyle = '#7A5A3E'; ctx.fill();
      circleFill(ctx, -3, -10, 2, 'rgba(255,255,255,0.5)');
    } else if (id === 'mush') {
      ctx.fillStyle = '#EFE6D2';
      roundRectPath(ctx, -13, -28, 26, 28, 6); ctx.fill();
      ctx.beginPath();
      ctx.arc(0, -28, 26, Math.PI, 0);
      ctx.closePath(); ctx.fillStyle = '#E86B6B'; ctx.fill();
      circleFill(ctx, -14, -36, 4, 'rgba(255,255,255,0.85)');
      circleFill(ctx, 8, -42, 3.4, 'rgba(255,255,255,0.85)');
      circleFill(ctx, 18, -32, 2.6, 'rgba(255,255,255,0.8)');
      roundRectPath(ctx, -7, -22, 14, 22, 6); ctx.fillStyle = '#B08A5A'; ctx.fill();
    } else if (id === 'ice') {
      ctx.beginPath();
      ctx.arc(0, -8, 30, Math.PI, 0);
      ctx.lineTo(30, 0); ctx.lineTo(-30, 0);
      ctx.closePath();
      var ig = ctx.createLinearGradient(0, -38, 0, 0);
      ig.addColorStop(0, '#F2FBFF'); ig.addColorStop(1, '#C8E8F8');
      ctx.fillStyle = ig; ctx.fill();
      ctx.strokeStyle = 'rgba(120,190,225,0.55)'; ctx.lineWidth = 1.2;
      for (i = 1; i < 3; i++) {
        ctx.beginPath();
        ctx.arc(0, -8, 30 * i / 3, Math.PI, 0);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.arc(0, 0, 12, Math.PI, 0);
      ctx.closePath(); ctx.fillStyle = '#7A98B0'; ctx.fill();
    } else if (id === 'tent') {
      triFill(ctx, [[0, -44], [30, 0], [-30, 0]], '#A98BFF');
      triFill(ctx, [[0, -44], [16, 0], [-16, 0]], '#8F6FE8');
      ctx.strokeStyle = 'rgba(255,255,255,0.65)'; ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(0, -44); ctx.lineTo(0, -8);
      ctx.stroke();
      roundRectPath(ctx, -7, -18, 14, 18, 6); ctx.fillStyle = '#6B4FC0'; ctx.fill();
      ctx.strokeStyle = '#B08A5A'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(0, -44); ctx.lineTo(0, -54); ctx.stroke();
      triFill(ctx, [[0, -54], [10, -50], [0, -46]], '#FFD166');
    } else if (id === 'cave') {
      ctx.fillStyle = '#8F8888';
      ctx.beginPath();
      ctx.moveTo(-32, 0);
      ctx.quadraticCurveTo(-30, -40, 0, -42);
      ctx.quadraticCurveTo(30, -40, 32, 0);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#5A5252';
      ctx.beginPath();
      ctx.moveTo(-12, 0);
      ctx.quadraticCurveTo(-12, -24, 0, -26);
      ctx.quadraticCurveTo(12, -24, 12, 0);
      ctx.closePath(); ctx.fill();
      circleFill(ctx, 18, -26, 2.6, 'rgba(150,220,255,0.85)');
      circleFill(ctx, -20, -18, 2, 'rgba(255,170,210,0.8)');
    } else if (id === 'cloud') {
      circleFill(ctx, -18, -14, 16, '#F4F8FF');
      circleFill(ctx, 18, -14, 15, '#F4F8FF');
      circleFill(ctx, 0, -26, 19, '#FFFFFF');
      roundRectPath(ctx, -22, -16, 44, 16, 5); ctx.fillStyle = '#F4F8FF'; ctx.fill();
      roundRectPath(ctx, -7, -18, 14, 18, 6); ctx.fillStyle = '#B9C8E0'; ctx.fill();
      starPath(ctx, 0, -46, 5);
      ctx.fillStyle = '#FFD166'; ctx.fill();
    } else if (id === 'ship') {
      ctx.beginPath();
      ctx.moveTo(-30, -18);
      ctx.quadraticCurveTo(-26, 2, 0, 4);
      ctx.quadraticCurveTo(26, 2, 30, -18);
      ctx.closePath();
      ctx.fillStyle = '#A87C50'; ctx.fill();
      roundRectPath(ctx, -20, -34, 40, 18, 4); ctx.fillStyle = '#C08A55'; ctx.fill();
      roundRectPath(ctx, -20, -40, 40, 8, 4); ctx.fillStyle = '#8C6A4E'; ctx.fill();
      roundRectPath(ctx, -6, -26, 12, 12, 3); ctx.fillStyle = '#4A3A2A'; ctx.fill();
      ctx.strokeStyle = '#8C6A4E'; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.moveTo(0, -40); ctx.lineTo(0, -58); ctx.stroke();
      triFill(ctx, [[0, -58], [18, -50], [0, -44]], '#E8B04A');
    } else if (id === 'coral') {
      circleFill(ctx, -14, -16, 16, '#FF9AB2');
      circleFill(ctx, 14, -18, 15, '#FF7E9C');
      circleFill(ctx, 0, -26, 16, '#FFC2D0');
      ctx.strokeStyle = '#FF7E9C'; ctx.lineWidth = 4;
      for (i = 0; i < 3; i++) {
        px = -22 + i * 22;
        ctx.beginPath();
        ctx.moveTo(px, 0);
        ctx.quadraticCurveTo(px + 3, -16, px, -28);
        ctx.stroke();
      }
      roundRectPath(ctx, -7, -20, 14, 20, 6); ctx.fillStyle = '#C46F49'; ctx.fill();
    } else if (id === 'farm') {
      roundRectPath(ctx, -24, -28, 48, 28, 4); ctx.fillStyle = '#F2E2C8'; ctx.fill();
      triFill(ctx, [[-30, -28], [30, -28], [0, -48]], '#C96B5A');
      roundRectPath(ctx, -6, -18, 12, 18, 3); ctx.fillStyle = '#A87C50'; ctx.fill();
      roundRectPath(ctx, 8, -24, 9, 8, 2); ctx.fillStyle = '#BFE8FF'; ctx.fill();
      // 小风车
      ctx.strokeStyle = '#8C6A4E'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(-18, -28); ctx.lineTo(-18, -42); ctx.stroke();
      for (i = 0; i < 4; i++) {
        var wa = t * 1.2 + i * Math.PI / 2;
        ctx.save();
        ctx.translate(-18, -44);
        ctx.rotate(wa);
        roundRectPath(ctx, -1.6, -10, 3.2, 10, 1.6);
        ctx.fillStyle = '#FFF7E2'; ctx.fill();
        ctx.restore();
      }
    } else {
      // shell：贝壳小屋
      ctx.beginPath();
      ctx.moveTo(-34, 0);
      ctx.quadraticCurveTo(-36, -40, 0, -42);
      ctx.quadraticCurveTo(36, -40, 34, 0);
      ctx.closePath();
      var shg = ctx.createLinearGradient(0, -42, 0, 0);
      shg.addColorStop(0, '#FFE3D2'); shg.addColorStop(1, '#F2B49A');
      ctx.fillStyle = shg; ctx.fill();
      ctx.strokeStyle = 'rgba(200,130,100,0.45)'; ctx.lineWidth = 1.4;
      for (i = -3; i <= 3; i++) {
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(i * 9, -24, i * 21, -40);
        ctx.stroke();
      }
      roundRectPath(ctx, -10, -20, 20, 20, 9); ctx.fillStyle = '#B98F5E'; ctx.fill();
      circleFill(ctx, 5, -10, 1.6, 'rgba(255,255,255,0.6)');
    }

    ctx.restore();
  }

  /** 四间房里家具的位置（相对房间宽高）和大小 */
  var ROOM_ART = {
    // 1.0.56：window 写在各位置最前面 —— 对象键的插入顺序就是绘制顺序，
    // 窗户要压在墙纸之上、所有家具之下，所以它必须第一个画。
    bed: {
      animal: [0.545, 0.74],
      slots: {
        window: [[0.27, 0.35], 0.18],
        bed: [[0.245, 0.70], 0.15], lamp: [[0.845, 0.30], 0.10],
        plant: [[0.895, 0.64], 0.11], toy: [[0.700, 0.86], 0.10],
        rug: [[0.520, 0.885], 0.13], bookcase: [[0.105, 0.640], 0.13],
        chandelier: [[0.500, 0.135], 0.12]
      }
    },
    living: {
      animal: [0.78, 0.70],
      slots: {
        window: [[0.27, 0.37], 0.18],
        sofa: [[0.30, 0.80], 0.17], table: [[0.58, 0.85], 0.13], art: [[0.72, 0.34], 0.11],
        rug: [[0.430, 0.885], 0.13], bookcase: [[0.105, 0.700], 0.14],
        chandelier: [[0.400, 0.130], 0.11]
      }
    },
    kitchen: {
      animal: [0.20, 0.73],
      slots: {
        window: [[0.30, 0.32], 0.18],
        cabinet: [[0.34, 0.78], 0.16], stove: [[0.54, 0.78], 0.13],
        fridge: [[0.87, 0.74], 0.15], dining: [[0.66, 0.83], 0.14],
        chandelier: [[0.620, 0.135], 0.11]
      }
    },
    bath: {
      animal: [0.47, 0.73],
      slots: {
        window: [[0.27, 0.285], 0.18],
        tub: [[0.74, 0.80], 0.18], sink: [[0.24, 0.76], 0.13],
        mirror: [[0.52, 0.30], 0.11], shelf: [[0.70, 0.40], 0.11],
        curtain: [[0.925, 0.330], 0.12], rug: [[0.500, 0.885], 0.11]
      }
    }
  };

  /** 没换家具时房间里自带的简易家具（客厅 / 厨房 / 卫生间） */
  function drawBaseFurniture(ctx, room, slot, x, y, s, t) {
    var k = s / 30;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(k, k);
    ctx.lineJoin = 'round';
    if (slot === 'sofa') {
      roundRectPath(ctx, -24, 2, 48, 16, 6); ctx.fillStyle = '#7E8AA0'; ctx.fill();
      roundRectPath(ctx, -26, -8, 52, 14, 6); ctx.fillStyle = '#98A5BB'; ctx.fill();
      roundRectPath(ctx, -22, -6, 22, 10, 5); ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.fill();
      roundRectPath(ctx, 1, -6, 21, 10, 5); ctx.fillStyle = 'rgba(255,255,255,0.18)'; ctx.fill();
      // 两个坐垫之间的缝 + 靠背的一道压线（1.0.36）
      ctx.strokeStyle = 'rgba(90,102,122,0.55)';
      ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(-0.5, -7); ctx.lineTo(-0.5, 3); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.20)';
      ctx.beginPath(); ctx.moveTo(-18, -4.5); ctx.lineTo(18, -4.5); ctx.stroke();
      roundRectPath(ctx, -31, -4, 7, 21, 3.5); ctx.fillStyle = '#7E8AA0'; ctx.fill();
      roundRectPath(ctx, 24, -4, 7, 21, 3.5); ctx.fillStyle = '#7E8AA0'; ctx.fill();
    } else if (slot === 'table') {
      ellipseFill(ctx, 0, 20, 13, 3, 'rgba(0,0,0,0.12)');
      roundRectPath(ctx, -14, -5, 28, 4, 2); ctx.fillStyle = '#D9C3A3'; ctx.fill();
      ctx.strokeStyle = '#BFA684'; ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.moveTo(-9, -2); ctx.lineTo(-10, 18); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(9, -2); ctx.lineTo(10, 18); ctx.stroke();
      // 两条腿底下各一小片影子（1.0.36）
      ellipseFill(ctx, -10, 18.4, 3.4, 1.3, 'rgba(0,0,0,0.16)');
      ellipseFill(ctx, 10, 18.4, 3.4, 1.3, 'rgba(0,0,0,0.16)');
    } else if (slot === 'art') {
      roundRectPath(ctx, -15, -15, 30, 25, 3);
      ctx.fillStyle = 'rgba(255,252,240,0.78)'; ctx.fill();
      ctx.strokeStyle = '#C08A55'; ctx.lineWidth = 2; ctx.stroke();
      ctx.strokeStyle = 'rgba(160,140,110,0.55)'; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(-8, 4); ctx.lineTo(-2, -6); ctx.lineTo(4, 1); ctx.lineTo(10, -5); ctx.stroke();
    } else if (slot === 'cabinet') {
      roundRectPath(ctx, -20, -12, 40, 30, 3); ctx.fillStyle = '#C2A47C'; ctx.fill();
      ctx.strokeStyle = '#9C7F5A'; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(0, -11); ctx.lineTo(0, 17); ctx.stroke();
      circleFill(ctx, -5, 2, 1.4, '#8A7A64'); circleFill(ctx, 5, 2, 1.4, '#8A7A64');
    } else if (slot === 'stove') {
      roundRectPath(ctx, -18, 0, 36, 18, 3); ctx.fillStyle = '#D3D8E0'; ctx.fill();
      ctx.strokeStyle = '#AEB6C2'; ctx.lineWidth = 1.2; ctx.stroke();
      ellipseFill(ctx, 0, -4, 7, 3, '#9AA3B0');
      ellipseFill(ctx, 0, -4.6, 5, 2.2, '#7E8794');
    } else if (slot === 'fridge') {
      roundRectPath(ctx, -15, -12, 30, 32, 4); ctx.fillStyle = '#E7EBF1'; ctx.fill();
      ctx.strokeStyle = '#B9C3D0'; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(-13, 2); ctx.lineTo(13, 2); ctx.stroke();
    } else if (slot === 'dining') {
      ellipseFill(ctx, 0, 20, 15, 3, 'rgba(0,0,0,0.12)');
      ellipseFill(ctx, 0, -3, 15, 7, '#C2A47C');
      ellipseFill(ctx, 0, -4, 12, 5, '#E3CFAC');
      ctx.strokeStyle = '#BFA684'; ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.moveTo(0, -1); ctx.lineTo(0, 19); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-7, 19); ctx.lineTo(7, 19); ctx.stroke();
    } else if (slot === 'tub') {
      roundRectPath(ctx, -18, -6, 36, 24, 11); ctx.fillStyle = '#EDF0F4'; ctx.fill();
      ctx.strokeStyle = '#BCC6D2'; ctx.lineWidth = 1.6; ctx.stroke();
      roundRectPath(ctx, -14, -4, 28, 16, 8); ctx.fillStyle = '#CFE4F2'; ctx.fill();
    } else if (slot === 'sink') {
      roundRectPath(ctx, -7, 4, 14, 15, 3); ctx.fillStyle = '#DDE3EA'; ctx.fill();
      roundRectPath(ctx, -12, -7, 24, 11, 5); ctx.fillStyle = '#F4F7FA'; ctx.fill();
      ctx.strokeStyle = '#BCC6D2'; ctx.lineWidth = 1.2; ctx.stroke();
      ellipseFill(ctx, 0, -3, 7, 3, '#CFE0EC');
    } else if (slot === 'mirror') {
      // 镜面 + 一圈木质外框 + 一道斜向反光（1.0.36）
      circleFill(ctx, 0, 0, 13, 'rgba(226,236,246,0.9)');
      ctx.beginPath(); ctx.arc(0, 0, 13, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(190,200,212,0.9)'; ctx.lineWidth = 2; ctx.stroke();
      ctx.beginPath(); ctx.arc(0, 0, 14.6, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(196,150,96,0.85)'; ctx.lineWidth = 2.2; ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-6.5, 6.5); ctx.lineTo(2.5, -8.5);
      ctx.strokeStyle = 'rgba(255,255,255,0.65)'; ctx.lineWidth = 3; ctx.lineCap = 'round';
      ctx.stroke();
      circleFill(ctx, 5.5, -6, 2.2, 'rgba(255,255,255,0.55)');
    } else if (slot === 'shelf') {
      roundRectPath(ctx, -15, -3, 30, 3.6, 1.8); ctx.fillStyle = '#B79C74'; ctx.fill();
      roundRectPath(ctx, -15, -12, 30, 2.8, 1.4); ctx.fillStyle = '#C7AE88'; ctx.fill();
      roundRectPath(ctx, -9, -10, 5, 7, 1.5); ctx.fillStyle = '#9AC8F0'; ctx.fill();
      roundRectPath(ctx, 0, -10, 6, 7, 1.5); ctx.fillStyle = '#F2A0B4'; ctx.fill();
    }
    ctx.restore();
  }

  /**
   * 小动物的房间：墙 + 地板 + 自带家具 / 已买的家具 + 小动物
   * room 是这间房的布置表（wall / floor / 各位置的家具 id），roomKey 是 bed / living / kitchen / bath
   */
  /** 1.0.61：小屋档次的屋子装饰，全部纯代码画，不用图片素材。
   *  Lv1 毛坯什么都不加；往上每档在上一档的基础上多一层：
   *    Lv2 护墙板 + 墙面暖光   Lv3 彩旗串   Lv4 一对壁灯   Lv5 顶灯光晕 + 星光
   *  都只落在墙面上，不占家具位、也不压小动物。 */
  function drawRoomTier(ctx, r, wallY, tier, t) {
    tier = tier | 0;
    if (tier < 2) return;
    var w = r.w, h = r.h;
    ctx.save();
    ctx.beginPath();
    ctx.rect(r.x, r.y, w, wallY - r.y);
    ctx.clip();

    // Lv2：护墙板 + 一层很淡的暖光，屋子不再像没装修
    var glow = ctx.createLinearGradient(0, r.y, 0, Math.max(r.y + 1, wallY - 30));
    glow.addColorStop(0, 'rgba(255,226,168,0.16)');
    glow.addColorStop(1, 'rgba(255,226,168,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(r.x, r.y, w, Math.max(0, wallY - r.y - 26));
    // 护墙板：贴着墙根的一条木色板 + 顶上一道浅高光
    var bbH = Math.max(7, Math.round(h * 0.045));
    ctx.fillStyle = 'rgba(126,86,50,0.62)';
    ctx.fillRect(r.x, wallY - bbH, w, bbH);
    ctx.fillStyle = 'rgba(255,236,196,0.30)';
    ctx.fillRect(r.x, wallY - bbH, w, 2);
    // 竖向分缝，像一块块木板
    ctx.strokeStyle = 'rgba(80,52,28,0.22)';
    ctx.lineWidth = 1;
    var seg = Math.max(26, Math.round(w / 7));
    for (var sx = r.x + seg; sx < r.x + w - 4; sx += seg) {
      ctx.beginPath(); ctx.moveTo(sx, wallY - bbH + 2.5); ctx.lineTo(sx, wallY); ctx.stroke();
    }

    // Lv3：彩旗串，从墙顶两头垂下来一道弧
    if (tier >= 3) {
      var y0 = r.y + h * 0.075;
      var sag = h * 0.055;
      var x0 = r.x + w * 0.04, x1 = r.x + w * 0.96, mx = r.x + w * 0.5;
      ctx.strokeStyle = 'rgba(96,66,40,0.55)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.quadraticCurveTo(mx, y0 + sag * 2, x1, y0);
      ctx.stroke();
      var COLORS = ['#FF9AA2', '#FFD166', '#8ED1FC', '#B5EAD7', '#C7A4FF'];
      var n = 5;
      for (var f = 0; f < n; f++) {
        var q = (f + 0.5) / n;
        // 二次贝塞尔上取点
        var bx = (1 - q) * (1 - q) * x0 + 2 * (1 - q) * q * mx + q * q * x1;
        var by = (1 - q) * (1 - q) * y0 + 2 * (1 - q) * q * (y0 + sag * 2) + q * q * y0;
        var fw = w * 0.032, fh = h * 0.05;
        ctx.beginPath();
        ctx.moveTo(bx - fw, by);
        ctx.lineTo(bx + fw, by);
        ctx.lineTo(bx, by + fh);
        ctx.closePath();
        ctx.fillStyle = COLORS[f % COLORS.length];
        ctx.fill();
      }
    }

    // Lv4：左右一对壁灯，带一圈暖光
    if (tier >= 4) {
      var ly = wallY - h * 0.30;
      var LR = Math.max(9, Math.round(w * 0.045));
      for (var s2 = 0; s2 < 2; s2++) {
        var lx = r.x + (s2 === 0 ? w * 0.16 : w * 0.84);
        var rg = ctx.createRadialGradient(lx, ly, 1, lx, ly, LR * 2.6);
        rg.addColorStop(0, 'rgba(255,214,130,0.34)');
        rg.addColorStop(1, 'rgba(255,214,130,0)');
        ctx.beginPath(); ctx.arc(lx, ly, LR * 2.6, 0, Math.PI * 2);
        ctx.fillStyle = rg; ctx.fill();
        // 灯罩 + 灯座
        ctx.beginPath();
        ctx.arc(lx, ly, LR * 0.72, Math.PI, 0);
        ctx.closePath();
        ctx.fillStyle = '#FFE2A0';
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(lx - LR * 0.8, ly);
        ctx.lineTo(lx + LR * 0.8, ly);
        ctx.strokeStyle = '#B98B45';
        ctx.lineWidth = 1.6;
        ctx.stroke();
        ctx.fillStyle = 'rgba(185,139,69,0.9)';
        ctx.fillRect(lx - 1.6, ly, 3.2, LR * 0.55);
      }
    }

    // Lv5：顶上一圈金色光晕 + 几颗会闪的星
    if (tier >= 5) {
      var cx5 = r.x + w * 0.5, cy5 = r.y;
      var halo = ctx.createRadialGradient(cx5, cy5, 2, cx5, cy5, w * 0.62);
      halo.addColorStop(0, 'rgba(255,232,170,0.30)');
      halo.addColorStop(0.55, 'rgba(255,232,170,0.10)');
      halo.addColorStop(1, 'rgba(255,232,170,0)');
      ctx.beginPath();
      ctx.arc(cx5, cy5, w * 0.62, 0, Math.PI * 2);
      ctx.fillStyle = halo;
      ctx.fill();
      var pts = [[0.22, 0.16], [0.78, 0.13], [0.35, 0.075], [0.65, 0.20], [0.50, 0.055]];
      for (var sp = 0; sp < pts.length; sp++) {
        var tw = 0.45 + 0.55 * Math.abs(Math.sin((t || 0) * 1.7 + sp * 1.3));
        var sr = Math.max(1.6, w * 0.014) * (sp === 4 ? 1.25 : 1);
        star4(ctx, r.x + w * pts[sp][0], r.y + h * pts[sp][1], sr, 'rgba(255,236,178,' + tw.toFixed(2) + ')');
      }
    }

    ctx.restore();
  }

  /** 四角星：竖着一颗星，给 Lv5 的星光用 */
  function star4(ctx, x, y, s, fill) {
    var k = s * 0.32;
    ctx.beginPath();
    ctx.moveTo(x, y - s);
    ctx.quadraticCurveTo(x + k, y - k, x + s, y);
    ctx.quadraticCurveTo(x + k, y + k, x, y + s);
    ctx.quadraticCurveTo(x - k, y + k, x - s, y);
    ctx.quadraticCurveTo(x - k, y - k, x, y - s);
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
  }

  function drawRoom(ctx, r, room, chapter, animalR, t, hop, roomKey, tier) {
    t = t || 0;
    hop = hop || 0;
    roomKey = roomKey || 'bed';
    room = room || {};
    var theme = (chapter && chapter.theme) || null;
    var art = ROOM_ART[roomKey] || ROOM_ART.bed;
    // 1.0.53：房间一开始是空的，只留素墙 + 素地。四间房各给一套底色，
    // 没买墙纸地板时也能一眼分清这是哪一间（以前四间房都刷同一面墙）。
    var DEF_WALL = {
      bed: theme ? theme.wall : '#EDE0CC',
      living: '#DCE9F7', kitchen: '#F7E6C6', bath: '#DCEEF3'
    };
    var DEF_FLOOR = {
      bed: theme ? theme.floor : '#D9B98A',
      living: '#E2C6A0', kitchen: '#CDBBA6', bath: '#B7CFD9'
    };
    var wall = furnColor(room.wall, DEF_WALL[roomKey] || DEF_WALL.bed);
    var floor = furnColor(room.floor, DEF_FLOOR[roomKey] || DEF_FLOOR.bed);
    var wallY = r.y + r.h * 0.66;
    var fu = Math.min(r.w, r.h * 1.05);
    var ax = r.x + r.w * art.animal[0];
    var ay = r.y + r.h * art.animal[1];

    ctx.save();
    roundRectPath(ctx, r.x, r.y, r.w, r.h, 16);
    ctx.clip();

    var wstyle = room.wall ? WALL_STYLE[room.wall] : null;
    if (wstyle) wall = wstyle.base;
    ctx.fillStyle = wall;
    ctx.fillRect(r.x, r.y, r.w, wallY - r.y);
    if (wstyle) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(r.x, r.y, r.w, wallY - r.y);
      ctx.clip();
      drawWallPat(ctx, wstyle, r.x, r.y, r.w, wallY - r.y, t + ((chapter && chapter.id) || 0) * 0.13);
      ctx.restore();
    }
    // 1.0.53：没买墙纸就是一面素墙。以前这里会画房子自带的花纹（贝壳 / 木板 / 冰砖 …），
    // 四间房全是一模一样的图案，既分不清是哪一间，也和「壁纸：未布置」自相矛盾。

    ctx.fillStyle = floor;
    ctx.fillRect(r.x, wallY, r.w, r.y + r.h - wallY);
    if (room.floor === 'floor_tile') {
      ctx.strokeStyle = 'rgba(90,120,150,0.30)';
      ctx.lineWidth = 1;
      for (var gx = 0; gx <= 8; gx++) {
        var px = r.x + gx * r.w / 8;
        ctx.beginPath();
        ctx.moveTo(px + (r.x + r.w / 2 - px) * 0.25, wallY);
        ctx.lineTo(px, r.y + r.h);
        ctx.stroke();
      }
    } else if (room.floor === 'floor_wood') {
      ctx.strokeStyle = 'rgba(150,105,60,0.30)';
      ctx.lineWidth = 1;
      for (var l = 1; l < 5; l++) {
        var ly = wallY + l * (r.y + r.h - wallY) / 5;
        ctx.beginPath(); ctx.moveTo(r.x, ly); ctx.lineTo(r.x + r.w, ly); ctx.stroke();
      }
    } else if (room.floor === 'floor_plank') {
      ctx.strokeStyle = 'rgba(140,95,55,0.28)';
      ctx.lineWidth = 1;
      for (var l2 = 1; l2 < 6; l2++) {
        var ly2 = wallY + l2 * (r.y + r.h - wallY) / 6;
        ctx.beginPath(); ctx.moveTo(r.x, ly2); ctx.lineTo(r.x + r.w, ly2); ctx.stroke();
      }
      for (var vx = 1; vx < 4; vx++) {
        ctx.beginPath(); ctx.moveTo(r.x + vx * r.w / 4, wallY); ctx.lineTo(r.x + vx * r.w / 4 + 8, r.y + r.h); ctx.stroke();
      }
    } else if (room.floor === 'floor_carpet') {
      ellipseFill(ctx, r.x + r.w / 2, r.y + r.h * 0.86, r.w * 0.36, r.h * 0.13, 'rgba(255,200,220,0.75)');
    } else {
      // 1.0.53：没买地板就是一块素地，只留墙根一道很淡的阴影，看起来有进深
      var shG = ctx.createLinearGradient(0, wallY, 0, wallY + r.h * 0.10);
      shG.addColorStop(0, 'rgba(60,40,20,0.14)');
      shG.addColorStop(1, 'rgba(60,40,20,0)');
      ctx.fillStyle = shG;
      ctx.fillRect(r.x, wallY, r.w, r.h * 0.10);
    }

    // 1.0.53：房间一开始是空的——墙饰、贝壳串、地垫这些也都不画了，
    // 只在小动物脚下留一圈很淡的落地影。屋里摆什么，全看玩家买了什么。
    ellipseFill(ctx, ax, r.y + r.h * 0.885, r.w * 0.19, r.h * 0.060, 'rgba(30,20,40,0.07)');

    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.fillRect(r.x, wallY - 4, r.w, 4);

    // 1.0.61：小屋档次（Lv2 起才有，画在家具下面、墙上）
    drawRoomTier(ctx, r, wallY, tier | 0, t);

    // 1.0.56：窗户改成一格商品位（ROOM_ART.slots.window），四间房各挂各的，
    // 没买就空着——下面那圈统一走 slots 的绘制，窗户排在第一格先画。

    // 1.0.58：窗户轮廓按这一间的地面亮度取色（沙地要深边、暗地要浅边）
    setWindowOutline(floor);

    // 1.0.79：地毯先铺——它铺在地上，床、沙发、桌子这些要压在地毯上面，
    // 不然一块地毯盖在家具腿上，看着像贴纸。原来地毯挂在 0.955、
    // 正好压在房间下沿，毯子底部和影子被圆角裁掉，才有人反馈「地毯买了一点没生效」。
    var rugPos = art.slots.rug;
    if (rugPos && room.rug) {
      drawFurniture(ctx, room.rug, r.x + r.w * rugPos[0][0], r.y + r.h * rugPos[0][1], fu * rugPos[1], t);
    }

    // 各位置的家具（卧室的灯还带一块小搁板）
    for (var sk in art.slots) {
      if (sk === 'rug') continue;   // 1.0.79：地毯上面一步已经铺好了
      var pos = art.slots[sk];
      // 落地灯是站在地上的，不挂墙、也不要那块搁板
      var floorLamp = (sk === 'lamp' && room[sk] === 'lamp_floor');
      var px = floorLamp ? 0.80 : pos[0][0];
      var py = floorLamp ? 0.80 : pos[0][1];
      var ix = r.x + r.w * px;
      var iy = r.y + r.h * py;
      var isz = fu * (floorLamp ? 0.13 : pos[1]);
      // 1.0.53：搁板是灯自带的，只有买了这盏壁灯才画；空位不再留一块悬空的板
      if (sk === 'lamp' && !floorLamp && room[sk]) {
        roundRectPath(ctx, ix - isz * 0.85, iy + isz * 0.53, isz * 1.7, 6, 3);
        ctx.fillStyle = '#C08A55';
        ctx.fill();
        roundRectPath(ctx, ix - isz * 0.9, iy + isz * 0.53 + 4.5, isz * 1.8, 3, 1.5);
        ctx.fillStyle = 'rgba(120,80,45,0.45)';
        ctx.fill();
      }
      // 1.0.53：空位就空着，不再画「自带」的家具。房间由玩家买的东西一点点填满。
      if (room[sk]) drawFurniture(ctx, room[sk], ix, iy, isz, t);
    }

    if (chapter) {
      var bob = Math.sin(t * 2.1) * 2;
      ellipseFill(ctx, ax, ay + animalR * 0.92, animalR * 0.92 * (1 + hop / 60), animalR * 0.26, 'rgba(0,0,0,0.16)');
      drawAnimal(ctx, chapter.animal, ax, ay + bob + hop, animalR, { look: chapter.look });
    }

    ctx.restore();

    roundRectPath(ctx, r.x, r.y, r.w, r.h, 16);
    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  function drawShard(ctx, x, y, s, lit) {
    var k = s * 0.5;
    var pts = [
      [-0.44, -0.30], [-0.10, -0.50], [0.30, -0.42], [0.48, -0.06],
      [0.28, 0.40], [-0.06, 0.50], [-0.42, 0.20]
    ];
    function path() {
      ctx.beginPath();
      for (var i = 0; i < pts.length; i++) {
        var px = x + pts[i][0] * s, py = y + pts[i][1] * s;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath();
    }

    ctx.save();
    path();
    var g = ctx.createLinearGradient(x - k, y - k, x + k, y + k);
    if (lit === false) {
      g.addColorStop(0, 'rgba(255,255,255,0.26)');
      g.addColorStop(1, 'rgba(255,255,255,0.10)');
    } else {
      g.addColorStop(0, '#FFF3C9');
      g.addColorStop(0.5, '#FFD166');
      g.addColorStop(1, '#DE9A31');
    }
    ctx.fillStyle = g;
    ctx.fill();

    // 左侧切面
    if (lit !== false) {
      ctx.beginPath();
      ctx.moveTo(x + pts[0][0] * s, y + pts[0][1] * s);
      ctx.lineTo(x + pts[1][0] * s, y + pts[1][1] * s);
      ctx.lineTo(x + pts[2][0] * s, y + pts[2][1] * s);
      ctx.lineTo(x, y);
      ctx.lineTo(x + pts[6][0] * s, y + pts[6][1] * s);
      ctx.closePath();
      ctx.fillStyle = 'rgba(255,255,255,0.30)';
      ctx.fill();
    }

    path();
    ctx.strokeStyle = lit === false ? 'rgba(255,255,255,0.24)' : 'rgba(160,104,20,0.6)';
    ctx.lineWidth = Math.max(1, s * 0.05);
    ctx.stroke();

    // 大尺寸时补一块内切面，看起来才像水晶而不是一块金饼
    if (lit !== false && s >= 40) {
      ctx.beginPath();
      for (var j = 0; j < pts.length; j++) {
        var qx = x + pts[j][0] * s * 0.54 - s * 0.05;
        var qy = y + pts[j][1] * s * 0.54 - s * 0.07;
        if (j === 0) ctx.moveTo(qx, qy); else ctx.lineTo(qx, qy);
      }
      ctx.closePath();
      ctx.fillStyle = 'rgba(255,255,255,0.17)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.24)';
      ctx.lineWidth = Math.max(1, s * 0.014);
      ctx.stroke();
    }

    if (lit !== false) {
      circleFill(ctx, x + s * 0.14, y - s * 0.26, Math.max(0.8, s * 0.06), 'rgba(255,255,255,0.9)');
    }
    ctx.restore();
  }

  /** 积分金币图标 */
  function drawCoin(ctx, x, y, r) {
    ctx.save();
    var g = ctx.createLinearGradient(0, y - r, 0, y + r);
    g.addColorStop(0, '#FFE9A8');
    g.addColorStop(0.55, '#FFC94D');
    g.addColorStop(1, '#E39A22');
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    ctx.fillStyle = g;
    ctx.fill();
    ctx.strokeStyle = 'rgba(150,96,14,0.55)';
    ctx.lineWidth = Math.max(1, r * 0.14);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(x, y, r * 0.66, 0, TAU);
    ctx.strokeStyle = 'rgba(255,255,255,0.42)';
    ctx.lineWidth = Math.max(1, r * 0.10);
    ctx.stroke();

    drawStar(ctx, x, y + r * 0.02, r * 0.36, true, 'rgba(180,112,16,0.85)', 0);
    ctx.restore();
  }

  /* ---------------- 2.5D：全场景只有一盏灯，光从左上来 ----------------
     高光在左上、投影落右下。这里只放「通用件」，具体页面照着调。
     不用 shadowBlur 做阴影（小游戏上一帧十几次 shadowBlur 会掉帧），
     一律用错位的半透明圆角块叠两层：近的一层硬、远的一层虚。 */

  function panel(ctx, x, y, w, h, r, opt) {
    opt = opt || {};
    r = r == null ? 14 : r;
    var d = opt.lift == null ? 3 : opt.lift;

    // 远距柔影
    if (opt.far !== 0) {
      roundRectPath(ctx, x + d * 0.15, y + d * 2.0, w, h, r);
      ctx.fillStyle = 'rgba(5,3,18,' + (opt.far == null ? 0.13 : opt.far) + ')';
      ctx.fill();
    }
    // 近距硬影
    roundRectPath(ctx, x + d * 0.45, y + d * 0.9, w, h, r);
    ctx.fillStyle = 'rgba(5,3,18,' + (opt.near == null ? 0.30 : opt.near) + ')';
    ctx.fill();

    // 本体：上面亮、下面暗
    roundRectPath(ctx, x, y, w, h, r);
    if (opt.flatFill) {
      ctx.fillStyle = opt.flatFill;
    } else if (opt.grad) {
      var gg = opt.gradUp
        ? ctx.createLinearGradient(x, y + h, x, y)
        : ctx.createLinearGradient(x, y, x, y + h);
      for (var gi = 0; gi < opt.grad.length; gi++) gg.addColorStop(opt.grad[gi][0], opt.grad[gi][1]);
      ctx.fillStyle = gg;
    } else {
      var g = ctx.createLinearGradient(x - w * 0.1, y - h * 0.2, x + w * 0.35, y + h * 1.1);
      g.addColorStop(0, opt.top || 'rgba(255,255,255,0.185)');
      g.addColorStop(0.55, opt.mid || 'rgba(255,255,255,0.10)');
      g.addColorStop(1, opt.bottom || 'rgba(255,255,255,0.045)');
      ctx.fillStyle = g;
    }
    ctx.fill();

    // 顶边 1px 亮描边 + 底边 1px 暗描边
    ctx.save();
    ctx.lineWidth = 1;
    ctx.lineCap = 'round';
    var r2 = Math.max(1, Math.min(r, w / 2));
    ctx.beginPath();
    ctx.moveTo(x + r2 + 1, y + 0.6);
    ctx.lineTo(x + w - r2 - 1, y + 0.6);
    ctx.strokeStyle = opt.edge || 'rgba(255,255,255,0.30)';
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x + r2 + 1, y + h - 0.6);
    ctx.lineTo(x + w - r2 - 1, y + h - 0.6);
    ctx.strokeStyle = opt.edgeDark || 'rgba(0,0,0,0.30)';
    ctx.stroke();
    if (opt.rim !== false) {
      rimStroke(ctx, x, y, w, h, r, opt.rimColor || 'rgba(255,255,255,0.10)');
    }
    ctx.restore();
  }

  /** 带厚度的进度条：凹槽 + 上亮下暗的填充 */
  function bar(ctx, x, y, w, h, pct, opt) {
    opt = opt || {};
    var r = h / 2;
    // 凹槽：顶边压暗，底边提亮（内阴影的感觉）
    roundRectPath(ctx, x, y, w, h, r);
    ctx.fillStyle = opt.track || 'rgba(8,5,24,0.42)';
    ctx.fill();
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(x + r, y + 0.8);
    ctx.lineTo(x + w - r, y + 0.8);
    ctx.strokeStyle = 'rgba(0,0,0,0.35)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x + r, y + h - 0.8);
    ctx.lineTo(x + w - r, y + h - 0.8);
    ctx.strokeStyle = 'rgba(255,255,255,0.14)';
    ctx.stroke();
    ctx.restore();

    if (pct > 0.002) {
      var fw = Math.max(h, w * Math.min(1, pct));
      roundRectPath(ctx, x, y, fw, h, r);
      var g = ctx.createLinearGradient(0, y, 0, y + h);
      g.addColorStop(0, opt.c1 || '#8BF0B8');
      g.addColorStop(0.45, opt.c2 || '#4FE0A0');
      g.addColorStop(1, opt.c3 || '#FFD166');
      ctx.fillStyle = g;
      ctx.fill();
      // 填充上沿的高光
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(x + r, y + 1.2);
      ctx.lineTo(x + fw - r, y + 1.2);
      ctx.strokeStyle = 'rgba(255,255,255,0.42)';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.restore();
    }

    // 1.0.58：三个星位刻度（1/3、2/3、3/3）。填充盖过去以后刻度改深色，
    // 一眼看得出「还差多少到两颗星」；没盖到的刻度用浅色留白。
    if (opt.ticks) {
      for (var tk = 1; tk <= 3; tk++) {
        var tx = x + w * (tk / 3);
        var passed = (pct >= tk / 3 - 0.001);
        ctx.fillStyle = passed ? 'rgba(8,26,26,0.45)' : 'rgba(255,255,255,0.34)';
        ctx.fillRect(tx - 1, y + 1.6, 2, h - 3.2);
      }
    }
  }

  /** 带厚度的卡片：和首页金色按钮同一套光
   *  —— 3px 深色侧壁 + 近距硬影（0,3,12%）+ 远距柔影（0,12,25%）+ 上亮下暗 1px 边线。
   *  卡片挨得近时（地图 20 格、队伍 8 格）先整页 cardShadow()，再 card({noShadow:1})，
   *  免得下一张卡的影子压到上一张的卡面上。 */
  /** 卡面外描边：光从左上下来，描边到下半段渐隐（1.0.44）
   *  以前整圈铺满，卡面底部本来就是最暗的，那条 10% 白描边在深色底上
   *  就显成按钮下面一根白线；改成往下渐隐，底部不再留线。 */
  function rimStroke(ctx, x, y, w, h, r, color) {
    roundRectPath(ctx, x + 0.5, y + 0.5, w - 1, h - 1, r);
    var g = ctx.createLinearGradient(0, y, 0, y + h);
    g.addColorStop(0, color);
    g.addColorStop(0.52, color);
    g.addColorStop(0.90, 'rgba(255,255,255,0.02)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.strokeStyle = g;
    ctx.stroke();
  }

  function cardShadow(ctx, x, y, w, h, r, opt) {
    opt = opt || {};
    r = r == null ? 14 : r;
    var wall = opt.wall == null ? 3 : opt.wall;
    var nearY = opt.nearY == null ? 3 : opt.nearY;
    var farY = opt.farY == null ? 12 : opt.farY;
    var lift = opt.lift || 0;
    y -= lift;

    roundRectPath(ctx, x + 1, y + wall + farY, w, h, r);
    ctx.fillStyle = 'rgba(5,3,18,' + (opt.far == null ? 0.25 : opt.far) + ')';
    ctx.fill();

    roundRectPath(ctx, x + 1, y + wall + nearY, w, h, r);
    ctx.fillStyle = 'rgba(5,3,18,' + (opt.near == null ? 0.12 : opt.near) + ')';
    ctx.fill();
  }

  function card(ctx, x, y, w, h, r, opt) {
    opt = opt || {};
    r = r == null ? 14 : r;
    var wall = opt.wall == null ? 3 : opt.wall;
    var lift = opt.lift || 0;
    y -= lift;
    if (!opt.noShadow) cardShadow(ctx, x, y + lift, w, h, r, opt);

    // 侧壁：本体下移 wall 之后先把深色底铺上，露出来的那条就是卡片的厚度
    // wallStrip：只铺本体下面那一条，卡面本身还是透出背景（玻璃卡用，免得整张发黑）
    ctx.save();
    if (opt.wallStrip) {
      ctx.beginPath();
      ctx.rect(x - 1, y + h - 2, w + 2, wall + 4);
      ctx.clip();
    }
    roundRectPath(ctx, x, y + wall, w, h, r);
    ctx.fillStyle = opt.wallColor || 'rgba(8,6,26,0.78)';
    ctx.fill();
    ctx.restore();
    // 侧壁最底下压一条暗线，厚度才收得住
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(x + Math.min(r, w / 2), y + wall + h - 0.6);
    ctx.lineTo(x + w - Math.min(r, w / 2), y + wall + h - 0.6);
    ctx.strokeStyle = opt.wallLine || 'rgba(0,0,0,0.55)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();

    // 本体
    roundRectPath(ctx, x, y, w, h, r);
    if (opt.flatFill) {
      ctx.fillStyle = opt.flatFill;
    } else if (opt.grad) {
      var gg = ctx.createLinearGradient(x, y, x, y + h);
      for (var gi = 0; gi < opt.grad.length; gi++) gg.addColorStop(opt.grad[gi][0], opt.grad[gi][1]);
      ctx.fillStyle = gg;
    } else {
      var g = ctx.createLinearGradient(x - w * 0.1, y - h * 0.2, x + w * 0.35, y + h * 1.1);
      g.addColorStop(0, opt.top || 'rgba(255,255,255,0.185)');
      g.addColorStop(0.55, opt.mid || 'rgba(255,255,255,0.10)');
      g.addColorStop(1, opt.bottom || 'rgba(255,255,255,0.045)');
      ctx.fillStyle = g;
    }
    ctx.fill();

    ctx.save();
    ctx.lineWidth = 1;
    ctx.lineCap = 'round';
    var r2 = Math.max(1, Math.min(r, w / 2));
    ctx.beginPath();
    ctx.moveTo(x + r2 + 1, y + 0.6);
    ctx.lineTo(x + w - r2 - 1, y + 0.6);
    ctx.strokeStyle = opt.edge || 'rgba(255,255,255,0.34)';
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x + r2 + 1, y + h - 0.6);
    ctx.lineTo(x + w - r2 - 1, y + h - 0.6);
    ctx.strokeStyle = opt.edgeDark || 'rgba(0,0,0,0.40)';
    ctx.stroke();
    if (opt.rim !== false) {
      rimStroke(ctx, x, y, w, h, r, opt.rimColor || 'rgba(255,255,255,0.12)');
    }
    ctx.restore();
  }

  /** 卡片里的一条文字带：名字 / 说明落在纯色底上，不压着立绘 */
  function nameBand(ctx, x, y, w, h, opt) {
    opt = opt || {};
    var r = opt.r == null ? 9 : opt.r;
    roundRectPath(ctx, x, y, w, h, r);
    ctx.fillStyle = opt.fill || 'rgba(6,3,20,0.46)';
    ctx.fill();
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(x + Math.min(r, w / 2), y + 0.6);
    ctx.lineTo(x + w - Math.min(r, w / 2), y + 0.6);
    ctx.strokeStyle = opt.edge || 'rgba(255,255,255,0.16)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();
  }

  /** 数字 / 标题：深色描边 + 一点投影，浅底上也不飘 */
  function inkText(ctx, text, x, y, size, color, opt) {
    opt = opt || {};
    ctx.save();
    ctx.font = (opt.weight || 800) + ' ' + size + 'px ' + (opt.font || FONT);
    ctx.textAlign = opt.align || 'left';
    ctx.textBaseline = opt.base || 'top';
    // 1.0.33：对局 HUD 的大数字只要 1px 垂直软影（不糊边），用 shadowX / shadowY 单独给
    var dx = opt.shadowX == null ? size * 0.045 : opt.shadowX;
    var dy = opt.shadowY == null ? size * 0.055 : opt.shadowY;
    ctx.fillStyle = opt.shadow || 'rgba(6,3,18,0.45)';
    ctx.fillText(text, x + dx, y + dy);
    if (opt.stroke !== false) {
      ctx.lineWidth = opt.strokeW || Math.max(1, size * 0.075);
      ctx.strokeStyle = opt.strokeColor || 'rgba(6,3,18,0.5)';
      ctx.strokeText(text, x, y);
    }
    ctx.fillStyle = color || '#FFFFFF';
    ctx.fillText(text, x, y);
    ctx.restore();
  }

  /** 棋子的侧壁（厚度）：把深色底盘往下错一点，顶面再盖上去 */
  function puckSide(ctx, x, y, r, side) {
    ellipseFill(ctx, x, y + r * 0.135, r * 1.0, r * 0.94, side);
  }

  /** 顶面左上的一块椭圆高光 */
  function gloss(ctx, x, y, r, alpha) {
    ctx.save();
    ctx.translate(x - r * 0.30, y - r * 0.40);
    ctx.rotate(-0.62);
    ctx.scale(1, 0.52);
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.56, 0, TAU);
    ctx.fillStyle = 'rgba(255,255,255,' + (alpha == null ? 0.26 : alpha) + ')';
    ctx.fill();
    ctx.restore();
  }

  /** 落地投影（棋子 / 小物件共用）：两层，近的实、远的大 */
  function groundShadow(ctx, x, y, rx, ry, alpha) {
    var a = alpha == null ? 0.30 : alpha;
    ellipseFill(ctx, x, y + ry * 0.55, rx * 1.14, ry * 1.35, 'rgba(5,3,18,' + (a * 0.7) + ')');
    ellipseFill(ctx, x, y, rx, ry, 'rgba(5,3,18,' + a + ')');
  }

  return {
    TAU: TAU,
    FONT: FONT,
    PALETTE: PALETTE,
    ANIMAL_LOOK: ANIMAL_LOOK,
    clamp: clamp,
    easeOutCubic: easeOutCubic,
    easeInOutQuad: easeInOutQuad,
    easeOutBack: easeOutBack,
    roundRectPath: roundRectPath,
    circleFill: circleFill,
    ellipseFill: ellipseFill,
    triFill: triFill,
    shapePath: shapePath,
    drawCandy: drawCandy,
    drawTileAnimal: drawTileAnimal,
    TILE_ANIMALS: TILE_ANIMALS,
    panel: panel,
    card: card,
    cardShadow: cardShadow,
    nameBand: nameBand,
    bar: bar,
    inkText: inkText,
    puckSide: puckSide,
    gloss: gloss,
    groundShadow: groundShadow,
    drawProp: drawProp,
    drawBomb: drawBomb,
    drawStripe: drawStripe,
    drawRainbow: drawRainbow,
    drawStar: drawStar,
    drawAnimal: drawAnimal,
    headShapeFor: headShapeFor,
    drawDiandian: drawDiandian,
    drawFurniture: drawFurniture,
    drawRoom: drawRoom,
    drawHutExterior: drawHutExterior,
    drawShard: drawShard,
    drawCoin: drawCoin,
    drawMarkX: drawMarkX,
    drawMapArt: drawMapArt
  };
});