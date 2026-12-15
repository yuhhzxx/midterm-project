// =====================================================
// Glitter Vacuum ASMR
// 流程：封面 → 舞台（① 撒亮粉 → ② 吸亮粉，隨時可以按重置）
// =====================================================


// =====================================================
// 1. 畫面切換
// =====================================================

// 抓到兩個圖層
const cover = document.getElementById('cover');
const stage = document.getElementById('stage');

// 切換畫面的函式：
// 把所有圖層的 active 拿掉，再只幫「要顯示的那一個」加上 active。
// 透明度的淡入淡出是由 CSS 的 transition 負責的，JS 只要換 class 就好。
function showLayer(layer) {
  cover.classList.remove('active');
  stage.classList.remove('active');
  layer.classList.add('active');
}

// 點封面任何地方（包含 tap to start）→ 主舞台
// 先讓 tap to start 做出「壓進布裡」的樣子，等 0.3 秒讓大家看到，再換畫面
const btnStart = document.getElementById('btn-start');

cover.addEventListener('click', function () {
  btnStart.classList.add('pressed');      // 加上 pressed → CSS 讓字陷下去
  setTimeout(function () {
    startStage();                         // 舞台重新開始（清空亮粉、地毯）
    showLayer(stage);
    btnStart.classList.remove('pressed'); // 換完畫面再恢復，下次回封面才會是正常的
  }, 300);
});


// =====================================================
// 2. 封面四周的閃亮星星
// =====================================================
// 用迴圈產生很多顆星星，隨機放在畫面「四周邊緣」，
// 每顆的大小、閃爍速度、開始時間都不一樣，看起來才會此起彼落。
const sparkleBox = document.getElementById('sparkles');

// 三種閃光，混在一起才有層次：
//   flare 大星芒：細長的十字光芒＋斜的小光芒，數量少
//   star  小星星：細細的四角星
//   dot   光點：很小的圓點，像布上的亮片在反光
const SPARKLE_TYPES = [
  { type: 'flare', count: 26, size: [26, 52] },
  { type: 'star',  count: 90, size: [10, 22] },
  { type: 'dot',   count: 140, size: [3, 7] }
];
// 每顆閃光會隨機帶一點顏色：純白、香檳金、淡粉、淡藍
const SPARKLE_TINTS = ['#ffffff', '#fff1c9', '#ffd9ec', '#e3f1ff'];

SPARKLE_TYPES.forEach(function (kind) {
  for (let i = 0; i < kind.count; i++) {
    const star = document.createElement('div');
    star.className = 'sparkle ' + kind.type;

    // 隨機決定位置（單位是 %）：先隨便選一個點，
    // 再隨機挑一條邊（上、下、左、右），把它推到靠近那條邊的範圍內
    let x = Math.random() * 100;
    let y = Math.random() * 100;
    const side = Math.floor(Math.random() * 4);
    if (side === 0) y = Math.random() * 18;          // 上邊
    if (side === 1) y = 82 + Math.random() * 18;     // 下邊
    if (side === 2) x = Math.random() * 14;          // 左邊
    if (side === 3) x = 86 + Math.random() * 14;     // 右邊

    const size = kind.size[0] + Math.random() * (kind.size[1] - kind.size[0]);

    star.style.left = x + '%';
    star.style.top = y + '%';
    star.style.width = size + 'px';
    star.style.height = size + 'px';
    star.style.setProperty('--tint', SPARKLE_TINTS[Math.floor(Math.random() * SPARKLE_TINTS.length)]);
    const duration = 2 + Math.random() * 3;                          // 閃一次 2～5 秒，慢慢的比較優雅
    star.style.animationDuration = duration + 's';
    // 錯開開始時間；用負數代表「一打開就已經閃到一半」，畫面不會一開始空空的
    star.style.animationDelay = (-Math.random() * duration) + 's';

    sparkleBox.appendChild(star);
  }
});


// 放滑鼠拖尾閃光的盒子
const fallingBox = document.getElementById('falling');

// ----- 第二種閃：滑鼠移動時，會灑出一點閃粉（封面和遊戲開始的提示窗都會用到）-----
// Event：pointermove → 讀到滑鼠位置 → 在那裡生出小閃光，動畫播完就刪掉
//   e   滑鼠事件（裡面有滑鼠位置）
//   box 閃光要放進哪個盒子
function sparkleTrail(e, box) {
  for (let i = 0; i < 3; i++) {
    const spark = document.createElement('div');
    spark.className = 'trail ' + (Math.random() < 0.3 ? 'trail-star' : 'trail-dot');
    const size = 6 + Math.random() * 12;
    spark.style.left = (e.clientX + (Math.random() - 0.5) * 16) + 'px';
    spark.style.top = (e.clientY + (Math.random() - 0.5) * 16) + 'px';
    spark.style.width = size + 'px';
    spark.style.height = size + 'px';
    spark.style.setProperty('--tint', SPARKLE_TINTS[Math.floor(Math.random() * SPARKLE_TINTS.length)]);
    spark.addEventListener('animationend', function () { spark.remove(); });   // 播完就刪掉，不然會越來越多
    box.appendChild(spark);
  }
}

cover.addEventListener('pointermove', function (e) {
  sparkleTrail(e, fallingBox);
});


// =====================================================
// 3. 舞台的基本設定
// =====================================================

const carpetCanvas = document.getElementById('carpet');
const carpetCtx = carpetCanvas.getContext('2d');
const glitterCanvas = document.getElementById('glitter');
const ctx = glitterCanvas.getContext('2d');

const tool = document.getElementById('tool');
const btnVacuum = document.getElementById('btn-vacuum');
const btnReset = document.getElementById('btn-reset');

// 6 支勺子裝的亮粉（順序跟左邊的勺子一樣，從上到下）
// ★ 每一顆亮粉都是「真的照片」：先把照片裡的顆粒一顆一顆剪下來，排成一張大圖（sprite sheet），
//   撒的時候隨機挑其中一格貼上去，所以每顆都長得不一樣。
//
// 一張剪好的大圖 sheet 的設定：
//   img   圖片
//   cell  一格多大（px）
//   cols  一排幾格
//   count 總共幾顆
//   scale 畫的時候放大幾倍（照片格子有留白的就放大一點）
//   flare 亮到多少才出現十字星芒（1 = 永遠不出現）
//   flash 正對光時反光有多強（大雷射亮片特別亮）
function sheet(src, cell, cols, count, scale, flare, flash) {
  return { img: loadImage(src), cell: cell, cols: cols, count: count, scale: scale, flare: flare, flash: flash };
}

const SHEETS = {
  pearlPink: sheet('images/grains-pearlpink.png', 16, 16, 256, 1.4,  0.96, 0.8),  // 從勺子照片剪的細閃
  hotPink:   sheet('images/grains-hotpink.png',   16, 16, 256, 1.4,  0.96, 0.8),
  pearl:     sheet('images/real-pearls.png',      64,  8,  54, 1,    1,    0),    // 從 Lily 的珍珠圖剪的
  sequin:    sheet('images/real-sequins.png',     48,  8,  48, 1,    0.8,  1.8),  // 從 Lily 的雷射亮片圖剪的
  shell:     sheet('images/real-shells.png',      96,  8,  23, 1.15, 1,    0),    // 從 Lily 的貝殼圖剪的
  gem:       sheet('images/real-gems.png',        96,  8,  70, 1.15, 0.92, 0),    // 從 Lily 的水鑽圖剪的
  bill:      sheet('images/real-bills.png',      128, 6,  3,  1,    1,    0.25)  // 從 Lily 的鈔票圖剪的：前 3 格是鈔票，後 3 格是同一張「皺掉」的樣子
};

// 每支勺子的配方：
//   sheet 用哪一張剪好的大圖
//   look  'flake' 平的亮片（會翻面閃光）/ 'solid' 立體的珍珠、寶石（不會翻面）
//         'paper' 鈔票（飄下來時翻來翻去，落地後慢慢攤平）
//   size  顆粒大小範圍 [最小, 最大]（px）
//   rate  撒出的量（細粉一次很多顆，水鑽一次只掉幾顆）
//   extra 有些勺子會混別的東西，chance 是機率
const SPOONS = {
  pearlPink: { name: '珠光粉細閃', sheet: SHEETS.pearlPink, look: 'flake', size: [1.8, 3], rate: 60 },
  hotPink:   { name: '桃紅細閃',   sheet: SHEETS.hotPink,   look: 'flake', size: [1.8, 3], rate: 60 },
  pearl:     { name: '珍珠',       sheet: SHEETS.pearl,     look: 'solid', size: [9, 16], rate: 4 },
  sequin:    { name: '大雷射亮片', sheet: SHEETS.sequin,    look: 'flake', size: [11, 14], rate: 5 },
  shell:     { name: '貝殼海星',   sheet: SHEETS.shell,     look: 'solid', size: [10, 15], rate: 2 },
  gem: {
    // 水鑽寶石：旁邊會掉一些小珍珠
    name: '水鑽寶石', sheet: SHEETS.gem, look: 'solid', size: [8, 13], rate: 2,
    extra: { chance: 0.4, sheet: SHEETS.pearl, look: 'solid', size: [6, 9] }
  },
  bill: { name: '閃亮鈔票', sheet: SHEETS.bill, look: 'paper', size: [44, 56], rate: 1 }
};

const MIN_TO_VACUUM = 10000;  // 撒超過幾顆，右下角的吸塵器就開始搖晃，提示可以吸了
const NOZZLE_W = 80;        // 地毯吸痕的寬度（px），大約是吸塵器刷頭的寬度
const SUCK_RADIUS = 60;     // 吸力範圍（px）：刷頭外面一點點的亮粉會被拉進來
// 刷頭正下方（寬 NOZZLE_W）的亮粉會「一瞬間」被吸走 → 吸過的地方一條乾乾淨淨，跟參考影片一樣
const TRAIL_STRENGTH = 0.55; // 吸痕的明顯程度：0～1，越大越明顯

let mode = 'sprinkle';      // 現在的階段：'sprinkle' 撒亮粉 / 'vacuum' 吸亮粉
let glitters = [];          // 地毯上所有的亮粉
let selected = 'pearlPink'; // 目前選到的勺子
let sprinkled = 0;          // 撒出幾顆
let sucked = 0;             // 吸回幾顆
let pourAmount = 0;         // 按住不動時，還沒倒出來的亮粉（累積到 1 顆才倒）
let soundQueue = [];        // 這一幀撒出 / 吸走的亮粉，等一下每顆都要發出「喀啦」聲

// 滑鼠的狀態
const mouse = { x: 0, y: 0, lastX: 0, lastY: 0, down: false };
// 吸頭上一幀的位置：滑鼠移很快時，兩幀中間經過的地方也要吸乾淨
const nozzle = { x: 0, y: 0 };
let suckedThisFrame = 0;    // 這一幀吸走幾顆（決定吸亮片聲音的大小）


// =====================================================
// 4. 地毯：真實照片 + 「毛被梳倒」的吸痕
// =====================================================
// 真的吸過的長毛地毯，毛會順著吸塵器移動的方向倒下去，
// 順著毛看起來亮一點，逆著毛看起來暗一點。
// 所以準備了同一張地毯的 4 個版本（都是真的照片，只是毛的方向和明暗不同）：
//   carpet-up.jpg    毛往上倒（往前推）→ 亮一點
//   carpet-down.jpg  毛往下倒（往回拉）→ 暗一點
//   carpet-right.jpg 毛往右倒 → 亮一點
//   carpet-left.jpg  毛往左倒 → 暗一點
// 吸頭走過的地方，就用「軟邊的圓形印章」把對應版本的照片一點一點蓋上去。

const carpetImg = loadImage('images/carpet.jpg');
const combImgs = {
  up: loadImage('images/carpet-up.jpg'),
  down: loadImage('images/carpet-down.jpg'),
  left: loadImage('images/carpet-left.jpg'),
  right: loadImage('images/carpet-right.jpg')
};

function loadImage(src) {
  const img = new Image();
  img.src = src;
  return img;
}

// 4 個版本先各畫在一張「看不見的畫布」上，等一下蓋印章時從這裡剪下來
const combCanvases = {
  up: document.createElement('canvas'),
  down: document.createElement('canvas'),
  left: document.createElement('canvas'),
  right: document.createElement('canvas')
};
let carpetReady = false;
let dpr = 1;            // 螢幕像素密度（Retina 螢幕是 2），讓畫面不會糊
let trailLeftover = 0;  // 上一段還沒走完、不夠蓋下一個印章的距離

// 把圖片「等比例蓋滿」畫在畫布上（跟 CSS 的 background-size: cover 一樣）
function drawCover(canvas, img) {
  const c = canvas.getContext('2d');
  const scale = Math.max(canvas.width / img.width, canvas.height / img.height);
  const w = img.width * scale;
  const h = img.height * scale;
  c.drawImage(img, (canvas.width - w) / 2, (canvas.height - h) / 2, w, h);
}

// 依照視窗大小，重新設定所有畫布並畫上乾淨的地毯
function resetCarpet() {
  dpr = window.devicePixelRatio || 1;
  const w = Math.round(innerWidth * dpr);
  const h = Math.round(innerHeight * dpr);

  const all = [carpetCanvas, glitterCanvas].concat(Object.values(combCanvases));
  for (const c of all) {
    c.width = w;
    c.height = h;
  }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);   // 亮粉畫布用一般的 px 座標

  // 照片都載入完成才畫（第一次打開可能要等一下下）
  const imgs = [carpetImg].concat(Object.values(combImgs));
  if (!imgs.every(function (img) { return img.complete; })) {
    carpetReady = false;
    setTimeout(resetCarpet, 100);
    return;
  }
  drawCover(carpetCanvas, carpetImg);
  for (const dir in combCanvases) {
    drawCover(combCanvases[dir], combImgs[dir]);
  }
  carpetReady = true;
}

// 蓋一個印章：在 (x, y) 把「某個方向的照片」剪一塊圓形下來，邊緣是漸漸透明的，再貼到地毯上
const stamp = document.createElement('canvas');
const stampCtx = stamp.getContext('2d');

function stampAt(x, y, dir) {
  const r = (NOZZLE_W / 2) * dpr;          // 印章半徑（螢幕實際像素）
  const size = Math.ceil(r * 2);
  const left = Math.round(x * dpr - r);
  const top = Math.round(y * dpr - r);

  stamp.width = size;                      // 重設大小 = 清空印章
  stamp.height = size;

  // 1. 從「毛倒向 dir 的照片」剪下同一個位置的一塊
  stampCtx.drawImage(combCanvases[dir], left, top, size, size, 0, 0, size, size);

  // 2. 用圓形漸層當遮罩：中間保留多、越外面越透明 → 邊緣很柔，不會有一條硬線
  const g = stampCtx.createRadialGradient(r, r, 0, r, r, r);
  g.addColorStop(0, 'rgba(0,0,0,' + TRAIL_STRENGTH + ')');
  g.addColorStop(0.6, 'rgba(0,0,0,' + TRAIL_STRENGTH * 0.6 + ')');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  stampCtx.globalCompositeOperation = 'destination-in';   // 只留下遮罩有顏色的地方
  stampCtx.fillStyle = g;
  stampCtx.fillRect(0, 0, size, size);

  // 3. 貼到地毯上
  carpetCtx.drawImage(stamp, left, top);
}

// 吸塵器從 (x1, y1) 移動到 (x2, y2)：沿著這條線，每隔一小段蓋一個印章
function drawTrail(x1, y1, x2, y2) {
  if (!carpetReady) return;
  const dx = x2 - x1;
  const dy = y2 - y1;
  const length = Math.hypot(dx, dy);
  if (length === 0) return;

  // 判斷方向：主要是上下移動就看上下，主要是左右移動就看左右
  let dir;
  if (Math.abs(dy) >= Math.abs(dx)) {
    dir = dy < 0 ? 'up' : 'down';
  } else {
    dir = dx > 0 ? 'right' : 'left';
  }

  // 每走 STEP 像素蓋一個印章（太密會蓋得太濃，太疏會變成一顆一顆的）
  const STEP = NOZZLE_W / 4;
  let d = STEP - trailLeftover;
  while (d <= length) {
    stampAt(x1 + dx * d / length, y1 + dy * d / length, dir);
    d += STEP;
  }
  trailLeftover = length - (d - STEP);
}



// =====================================================
// 5. 左邊的勺子：點一下選這一支
// =====================================================
const spoonButtons = document.querySelectorAll('.spoon');

spoonButtons.forEach(function (btn) {
  btn.addEventListener('click', function () {
    // 先把每一支的 selected 拿掉，再只加在點到的這一支 → CSS 讓它往右突出
    spoonButtons.forEach(function (b) { b.classList.remove('selected'); });
    btn.classList.add('selected');
    selected = btn.dataset.key;             // 記住選到哪一支，例如 'gem'
    // 吸到一半點勺子 → 把吸塵器放回右下角，回去撒
    if (mode === 'vacuum') {
      mode = 'sprinkle';
      tool.className = 'tool spoon-tool';
      btnVacuum.classList.remove('hidden');
    }
    updateToolLook();
  });
});

// 游標換成選到的那支勺子的圖片
// 有「完整湯匙（含握把）」的圖（data-cursor）就用完整的，沒有就先用左邊那張
function updateToolLook() {
  const btn = document.querySelector('.spoon.selected');
  const full = btn.dataset.cursor;
  const src = full || btn.querySelector('img').getAttribute('src');
  tool.style.backgroundImage = 'url("' + src + '")';
  tool.classList.toggle('full-spoon', !!full);     // 完整湯匙比較長，CSS 用另一組大小
}


// =====================================================
// 6. 亮粉：產生、撒出、畫出來
// =====================================================

// 從陣列裡隨機挑一個
function pick(list) {
  return list[Math.floor(Math.random() * list.length)];
}

// 在 [最小, 最大] 之間隨機挑一個數字
function between(range) {
  return range[0] + Math.random() * (range[1] - range[0]);
}

// 產生一顆亮粉（在 x, y 附近，樣子照目前選到的勺子）
function makeGlitter(x, y) {
  let recipe = SPOONS[selected];
  // 有些勺子會混別的東西（細粉、小珍珠），用機率決定這顆是不是
  if (recipe.extra && Math.random() < recipe.extra.chance) {
    recipe = recipe.extra;
  }

  const angle = Math.random() * Math.PI * 2;      // 往隨機方向噴出去
  const speed = 1 + Math.random() * 4;
  const solid = recipe.look === 'solid';
  const paper = recipe.look === 'paper';

  return {
    x: x,
    y: y,
    vx: Math.cos(angle) * speed,                   // 速度
    vy: Math.sin(angle) * speed,
    size: between(recipe.size),                    // 大小
    sheet: recipe.sheet,                           // 用哪一張剪好的照片
    cell: Math.floor(Math.random() * recipe.sheet.count),   // 用照片裡的第幾顆
    solid: solid,                                  // 立體的（珍珠、寶石）不會翻面
    paper: paper,                                  // 鈔票：一開始翻很快（飄），之後停下來
    crumple: 0,                                    // 鈔票被吸時皺掉的程度：0 平平的 → 1 揉成一團
    spin: (Math.random() - 0.5) * 3,               // 皺掉時順便扭轉的方向
    // 平面旋轉角度：亮片隨便轉；寶石、珍珠只歪一點點（不然照片裡的反光方向會亂掉）
    angle: solid ? (Math.random() - 0.5) * 0.6 : Math.random() * Math.PI,
    tilt: Math.random() * Math.PI * 2,             // 翻轉角度，用來做閃光
    tiltSpeed: paper ? 0.25 + Math.random() * 0.1 : 0.02 + Math.random() * 0.04
  };
}

// 在 (x, y) 撒出 amount 顆亮粉（亮粉沒有數量上限，想撒多少都可以）
function sprinkleAt(x, y, amount) {
  for (let i = 0; i < amount; i++) {
    // 不是全部從同一點掉下來，而是散在勺子口附近一小圈
    const g = makeGlitter(x + (Math.random() - 0.5) * 24, y + (Math.random() - 0.5) * 24);
    glitters.push(g);
    sprinkled++;
    soundQueue.push(g);                            // 掉到地毯上會「喀啦」一聲
  }
}

// 畫一顆亮粉：從剪好的照片大圖裡，把第 cell 格貼上來
// （亮粉可能有上萬顆，所以用 setTransform 一次設定「位置 + 旋轉 + 翻面」，比 save/restore 快很多）
function drawGlitter(g) {
  const s = g.sheet;
  const sx = (g.cell % s.cols) * s.cell;           // 這一格在大圖裡的位置
  const sy = Math.floor(g.cell / s.cols) * s.cell;
  const r = g.size * s.scale;                      // 畫出來的半徑
  const cos = Math.cos(g.angle);
  const sin = Math.sin(g.angle);

  // 翻轉程度：cos 值決定看起來的寬度，越接近正面越亮
  const flip = Math.cos(g.tilt);
  const shine = Math.max(0, flip) ** 8;            // 只有正對光源時才爆亮

  if (g.paper && g.crumple > 0) {
    // 鈔票被吸：一次只畫一張、不透明 → 不會有重影
    const c = g.crumple;
    const a = g.angle + c * g.spin;                // 一邊皺一邊扭
    ctx.setTransform(Math.cos(a) * dpr, Math.sin(a) * dpr, -Math.sin(a) * dpr, Math.cos(a) * dpr, g.x * dpr, g.y * dpr);
    ctx.globalAlpha = 1;
    if (c < 0.4) {
      // 前半段：平的那張被擠扁（左右縮得比較多）
      const k = c / 0.4;
      const w = r * (1 - 0.45 * k);
      const h = r * (1 - 0.2 * k);
      ctx.drawImage(s.img, sx, sy, s.cell, s.cell, -w, -h, w * 2, h * 2);
    } else {
      // 後半段：換成皺成一團的那張（大圖後面第 3 格），越縮越小
      const k = (c - 0.4) / 0.6;
      const cr = r * (1.25 - 0.55 * k);
      ctx.drawImage(s.img, sx + s.count * s.cell, sy, s.cell, s.cell, -cr, -cr, cr * 2, cr * 2);
    }
    return;
  }

  if (g.solid) {
    // 珍珠、寶石：立體的，照片本身就有反光，直接貼上
    ctx.setTransform(cos * dpr, sin * dpr, -sin * dpr, cos * dpr, g.x * dpr, g.y * dpr);
    ctx.globalAlpha = 1;
    ctx.drawImage(s.img, sx, sy, s.cell, s.cell, -r, -r, r * 2, r * 2);
  } else if (r < 5) {
    // 小顆的細粉（數量最多）：小到看不出旋轉，不轉、只變窄 → 畫得最快
    const w = r * (Math.abs(flip) * 0.6 + 0.4);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.globalAlpha = 0.7 + 0.3 * Math.abs(flip);
    ctx.drawImage(s.img, sx, sy, s.cell, s.cell, g.x - w, g.y - r, w * 2, r * 2);
  } else {
    // 大片的亮片：會翻面，翻到側面時變窄（寬度乘上 w）、變暗
    const w = Math.abs(flip) * 0.6 + 0.4;
    ctx.setTransform(cos * w * dpr, sin * w * dpr, -sin * dpr, cos * dpr, g.x * dpr, g.y * dpr);
    ctx.globalAlpha = 0.7 + 0.3 * Math.abs(flip);
    ctx.drawImage(s.img, sx, sy, s.cell, s.cell, -r, -r, r * 2, r * 2);

    // 正對光的時候：用「加亮」模式再貼一次 → 整片亮起來，像真的亮片反光
    if (shine > 0.3) {
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = Math.min(1, (shine - 0.3) * s.flash);
      ctx.drawImage(s.img, sx, sy, s.cell, s.cell, -r, -r, r * 2, r * 2);
      ctx.globalCompositeOperation = 'source-over';
    }
  }

  drawFlare(g, shine, s.flare);
}

// 特別亮時加一道十字星芒（min：亮到多少才出現，預設 0.85）
function drawFlare(g, shine, min = 0.85) {
  if (shine <= min) return;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.globalAlpha = Math.min(1, (shine - min) / (1 - min));
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 1;
  const L = Math.min(Math.max(g.size, 2) * 3, 26);   // 星芒長度（太大顆的也不要太長）
  ctx.beginPath();
  ctx.moveTo(g.x - L, g.y); ctx.lineTo(g.x + L, g.y);
  ctx.moveTo(g.x, g.y - L); ctx.lineTo(g.x, g.y + L);
  ctx.stroke();
}


// 線段 A→B 上，離點 (px, py) 最近的點
function closestPoint(px, py, ax, ay, bx, by) {
  const vx = bx - ax, vy = by - ay;
  const len2 = vx * vx + vy * vy;
  let t = len2 > 0 ? ((px - ax) * vx + (py - ay) * vy) / len2 : 0;
  t = Math.max(0, Math.min(1, t));                  // 限制在線段裡面
  return { x: ax + vx * t, y: ay + vy * t };
}


// =====================================================
// 7. 每一幀更新畫面（一秒大約 60 次）
// =====================================================
function loop() {
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.globalAlpha = 1;
  ctx.clearRect(0, 0, innerWidth, innerHeight);

  // 撒的階段 + 按住滑鼠：就算不動，勺子也會一直慢慢倒出亮粉
  if (mode === 'sprinkle' && mouse.down) {
    pourAmount += SPOONS[selected].rate * 0.15;   // 每一幀累積一點，滿 1 顆就倒出來
    const n = Math.floor(pourAmount);
    pourAmount -= n;
    sprinkleAt(mouse.x, mouse.y, n);
  }

  // ★ 從最舊的畫到最新的 → 新撒的亮粉會蓋在最上層
  let keep = 0;                                     // 留在地毯上的有幾顆
  for (let i = 0; i < glitters.length; i++) {
    const g = glitters[i];
    g.tilt += g.tiltSpeed;                          // 一直慢慢翻動 → 閃閃發亮

    // 鈔票已經開始皺 → 一路皺完、被拉進吸頭吸走（不會留下皺一半的）
    if (g.paper && g.crumple > 0) {
      g.crumple += 0.09;                            // 大約 0.2 秒皺完，看得到過程
      g.x += (mouse.x - g.x) * 0.3;
      g.y += (mouse.y - g.y) * 0.3;
      if (g.crumple >= 1) {
        sucked++;
        suckedThisFrame++;
        soundQueue.push(g);                         // 吸進去「咻」
        continue;
      }
      drawGlitter(g);
      glitters[keep] = g;
      keep++;
      continue;
    }

    // 吸的階段 + 按住滑鼠
    if (mode === 'vacuum' && mouse.down) {
      // 算亮粉到「吸頭這一幀走過的線段」最近的點
      const p = closestPoint(g.x, g.y, nozzle.x, nozzle.y, mouse.x, mouse.y);
      const dx = p.x - g.x;
      const dy = p.y - g.y;
      const dist = Math.hypot(dx, dy);

      if (g.paper && dist < SUCK_RADIUS) {
        // 鈔票不會一瞬間不見：從這一幀開始皺（上面會接著把它皺完、吸走）
        g.crumple = 0.01;
        drawGlitter(g);
        glitters[keep] = g;
        keep++;
        continue;
      }
      if (dist < NOZZLE_W / 2) {                    // 在刷頭正下方 → 一瞬間被吸走（不放回 keep，就等於刪掉）
        sucked++;
        suckedThisFrame++;
        if (g.solid) soundQueue.push(g);            // 珍珠、寶石、貝殼「咖啦咖啦」
        continue;
      }
      if (dist < SUCK_RADIUS) {
        // 刷頭旁邊一點點 → 用力拉進來，越近越用力
        const force = (1 - dist / SUCK_RADIUS) * 5;
        g.vx += (dx / dist) * force;
        g.vy += (dy / dist) * force;
        g.tiltSpeed = 0.25;                         // 被吸時翻得很快，閃得更厲害
      }
    }

    // 摩擦力，亮粉會慢慢停在地毯上；珍珠是圓的，會多滾一下
    const friction = g.sheet === SHEETS.pearl ? 0.92 : 0.85;
    g.vx *= friction;
    g.vy *= friction;
    g.x += g.vx;
    g.y += g.vy;
    if (g.tiltSpeed > 0.06) g.tiltSpeed *= 0.97;    // 放開後慢慢恢復
    if (g.paper) {
      // 鈔票：翻動越來越慢，最後慢慢攤平（翻到最近的正面或背面）
      g.tiltSpeed *= 0.93;
      const flat = Math.round(g.tilt / Math.PI) * Math.PI;
      g.tilt += (flat - g.tilt) * 0.05;
      // 還在翻 → 算「在空中飄」（會發出紙張飄落聲）；翻得夠慢了 → 落地
      if (!g.landed) {
        billsFlying++;
        if (g.tiltSpeed < 0.06) g.landed = true;
      }
    }

    drawGlitter(g);
    glitters[keep] = g;                             // 沒被吸走的，依照原本的順序往前排
    keep++;
  }
  glitters.length = keep;                           // 被吸走的就從陣列裡消失
  nozzle.x = mouse.x;                               // 記住這一幀吸頭在哪
  nozzle.y = mouse.y;

  updateHud();
  updateSound();
  requestAnimationFrame(loop);
}

// 檢查要不要提示
function updateHud() {
  if (mode === 'sprinkle') {
    // 撒夠多了，右下角的吸塵器開始搖晃
    btnVacuum.classList.toggle('wiggle', glitters.length >= MIN_TO_VACUUM);
  }
  // 開始撒了，右上角才出現「重置」
  btnReset.classList.toggle('hidden', sprinkled === 0);
}


// =====================================================
// 8. 事件：使用者做了什麼 → 程式做什麼
// =====================================================

// 按下滑鼠
glitterCanvas.addEventListener('pointerdown', function (e) {
  initSound();
  mouse.down = true;
  mouse.x = mouse.lastX = nozzle.x = e.clientX;
  mouse.y = mouse.lastY = nozzle.y = e.clientY;
});

// 移動滑鼠
window.addEventListener('pointermove', function (e) {
  mouse.x = e.clientX;
  mouse.y = e.clientY;

  // 工具跟著滑鼠走（只有在地毯上才顯示，移到提示窗、按鈕上就藏起來）
  tool.style.display = (e.target === glitterCanvas) ? 'block' : 'none';
  tool.style.transform = 'translate(' + mouse.x + 'px, ' + mouse.y + 'px)';

  if (mouse.down) {
    const distance = Math.hypot(mouse.x - mouse.lastX, mouse.y - mouse.lastY);

    if (mode === 'sprinkle') {
      // 搖得越快（distance 越大），一次多撒越多
      const extra = Math.round(SPOONS[selected].rate * Math.min(distance, 60) / 60);
      sprinkleAt(mouse.x, mouse.y, extra);                     // 撒亮粉
    } else {
      drawTrail(mouse.lastX, mouse.lastY, mouse.x, mouse.y);   // 在地毯上留下吸痕
    }
  }
  mouse.lastX = mouse.x;
  mouse.lastY = mouse.y;
});

// 放開滑鼠
window.addEventListener('pointerup', function () {
  mouse.down = false;
});

// 提示窗的叉叉 → 播「縮小消失」動畫，播完再藏起來，就可以開始玩了
const intro = document.getElementById('intro');
// 先把提示窗的圖片載入、解碼好，等一下跳出來才不會卡一下
const introImg = new Image();
introImg.src = 'images/intro.png';
introImg.decode().catch(function () {});

// 提示窗上：跟封面一樣，滑鼠移動會灑出閃粉拖尾
intro.addEventListener('pointermove', function (e) {
  sparkleTrail(e, intro);
});
document.getElementById('btn-intro-close').addEventListener('click', function () {
  intro.classList.add('closing');
  setTimeout(function () {
    intro.classList.add('hidden');
    intro.classList.remove('closing');
  }, 300);
});

// 點右下角的吸塵器 → 拿起來，進入吸的階段
btnVacuum.addEventListener('click', function () {
  mode = 'vacuum';
  tool.className = 'tool nozzle-tool';
  tool.style.backgroundImage = '';                 // 換回 CSS 設定的吸塵器圖片
  spoonButtons.forEach(function (b) { b.classList.remove('selected'); });   // 手上沒有勺子了
  btnVacuum.classList.add('hidden');               // 吸塵器被拿走了
});

// 「重置」→ 地毯變回乾淨的、亮粉全部清掉，重新開始撒（不再跳提示窗）
btnReset.addEventListener('click', function () {
  resetStage();
});

// 視窗大小改變 → 畫布跟著改（地毯會變回乾淨的）
window.addEventListener('resize', resetCarpet);


// =====================================================
// 9. 開始 / 結束一局
// =====================================================

// 從封面進來：清空舞台，再跳出提示窗
function startStage() {
  resetStage();
  intro.classList.remove('hidden');                // 每次從封面進來都先跳出提示窗
}

// 清空舞台：亮粉、數字、地毯都回到一開始的樣子
function resetStage() {
  mode = 'sprinkle';
  glitters = [];
  sprinkled = 0;
  sucked = 0;
  tool.className = 'tool spoon-tool';
  spoonButtons.forEach(function (b) { b.classList.toggle('selected', b.dataset.key === selected); });
  updateToolLook();
  btnVacuum.classList.remove('hidden', 'wiggle');
  btnReset.classList.add('hidden');
  resetCarpet();
}



// =====================================================
// 10. 聲音（大部分用程式合成，吸亮片聲是真的錄音）
// =====================================================
// 聲音跟著「顆粒大小」改變：
//   細亮粉       → 一直響的「沙沙～」（白噪音，撒越多越大聲）
//   珍珠         → 真的錄音（sounds/pearls-rubbing.js，Lily 給的珍珠摩擦聲），一樣隨機剪片段來播
//   貝殼         → 一顆一顆的「喀」，很多顆疊起來就是喀啦喀啦（硬的，聲音比較實）
//   大雷射亮片   → 很輕的「噠噠、啪噠」
//   水鑽寶石     → 很短很脆的「喀、喀」
//   吸塵器吸亮片 → 真的錄音（sounds/vacuum-glitter.js），每次隨機剪不同片段來播，聽不出重複
//   吸到珍珠、寶石、貝殼 → 在管子裡滾的「咖啦咖啦」（珍珠比較圓潤小聲）
//   鈔票         → 合成好的紙張飄落聲（sounds/paper-falling.js），一樣隨機剪片段；被吸進去「刷刷、咻」
//
// 大顆的東西（珍珠、貝殼、寶石、鈔票）每一下的音量都調成差不多大（Lily：音量盡量一致），
// 只有細亮粉和很輕的雷射亮片比較小聲。音量都集中在下面的 LEVEL 表，要調哪一種改那個數字就好。
let audio, noiseBuffer, out, hissGain, hissFilter;
const MAX_SOUNDS = 10;      // 一幀最多發幾個聲音（太多的話電腦會忙不過來）

// 吸亮片的真實聲音（從 Lily 給的影片剪下來，已經去掉低沉的馬達聲）
let vacuumBuffer = null;    // 解碼好的錄音
let vacuumGain;             // 吸亮片聲的總音量
let nextGrain = 0;          // 下一小段什麼時候開始播
let billsFlying = 0;        // 這一幀有幾張鈔票還在空中飄

// 珍珠摩擦的真實聲音（Lily 給的音檔），用法跟吸亮片聲一樣
let pearlBuffer = null;
let pearlGain;
let nextPearlGrain = 0;

// 鈔票飄落的聲音（事先合成好存成 mp3），用法一樣
let paperBuffer = null;
let paperGain;
let nextPaperGrain = 0;

// 每種聲音的音量（用程式量過，讓大顆的東西每一下聽起來差不多大）
const LEVEL = {
  pearl:   1.7,   // 珍珠錄音
  paper:   0.35,  // 鈔票飄落聲
  gem:     1.33,  // 水鑽落地「喀」
  shell:   0.58,  // 貝殼落地「喀」
  sequin:  6,     // 大雷射亮片「啪噠」：很輕，所以比其他大顆的小聲
  whoosh:  1.2    // 鈔票吸進去「刷刷、咻」
};

function initSound() {
  if (audio) return;                               // 瀏覽器規定要等使用者點過才能出聲
  audio = new AudioContext();

  // 所有聲音最後都先經過「壓縮器」：很多聲音疊在一起時不會爆音
  out = audio.createDynamicsCompressor();
  out.connect(audio.destination);

  // 把文字存的 mp3 轉回聲音（VACUUM_SOUND_DATA 在 sounds/vacuum-glitter.js 裡）
  const bytes = Uint8Array.from(atob(VACUUM_SOUND_DATA), function (c) { return c.charCodeAt(0); });
  audio.decodeAudioData(bytes.buffer).then(function (buffer) { vacuumBuffer = buffer; });
  vacuumGain = audio.createGain();
  vacuumGain.gain.value = 0;
  vacuumGain.connect(out);

  // 珍珠的錄音也一樣轉回聲音
  const pearlBytes = Uint8Array.from(atob(PEARL_SOUND_DATA), function (c) { return c.charCodeAt(0); });
  audio.decodeAudioData(pearlBytes.buffer).then(function (buffer) { pearlBuffer = buffer; });
  pearlGain = audio.createGain();
  pearlGain.gain.value = 0;
  pearlGain.connect(out);

  // 鈔票的錄音
  const paperBytes = Uint8Array.from(atob(PAPER_SOUND_DATA), function (c) { return c.charCodeAt(0); });
  audio.decodeAudioData(paperBytes.buffer).then(function (buffer) { paperBuffer = buffer; });
  paperGain = audio.createGain();
  paperGain.gain.value = 0;
  paperGain.connect(out);

  // 產生 2 秒的白噪音，所有聲音都從這裡剪一小段來用
  noiseBuffer = audio.createBuffer(1, audio.sampleRate * 2, audio.sampleRate);
  const data = noiseBuffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;

  // 細亮粉的「沙沙」聲：白噪音一直播，用濾波器留下高音，平常音量是 0
  const hiss = audio.createBufferSource();
  hiss.buffer = noiseBuffer;
  hiss.loop = true;
  hissFilter = audio.createBiquadFilter();
  hissFilter.type = 'bandpass';
  hissFilter.frequency.value = 5000;
  hissGain = audio.createGain();
  hissGain.gain.value = 0;
  hiss.connect(hissFilter).connect(hissGain).connect(out);
  hiss.start();
}

// 每一幀：細亮粉 → 調整沙沙聲的大小；大顆的 → 一顆一顆「喀啦」
function updateSound() {
  if (!audio) { soundQueue = []; return; }
  const now = audio.currentTime;

  // 把這一幀的亮粉分成「細的」、「珍珠」和「其他大顆的」
  let fine = 0;
  let fineSize = 0;
  let pearls = 0;
  const big = [];
  soundQueue.forEach(function (g) {
    if (g.paper && g.crumple < 1) return;          // 鈔票飄落的聲音另外處理，這裡只管被吸走的「咻」
    if (g.sheet === SHEETS.pearl) pearls++;
    else if (g.size < 4) { fine++; fineSize += g.size; }
    else big.push(g);
  });

  // 珍珠：撒或吸到珍珠 → 播珍珠摩擦的錄音；停下來後慢慢變小聲（0.3），像珍珠還在滾
  const pearlTarget = Math.min(1, pearls / 3) * LEVEL.pearl;
  pearlGain.gain.setTargetAtTime(pearlTarget, now, pearls > 0 ? 0.03 : 0.3);
  if (pearlBuffer && (pearls > 0 || pearlGain.gain.value > 0.01)) {
    if (nextPearlGrain < now) nextPearlGrain = now;
    while (nextPearlGrain < now + 0.1) {
      nextPearlGrain += playGrain(nextPearlGrain, pearlBuffer, pearlGain);
    }
  }
  // 吸進管子裡，再加上珍珠滾來滾去的「咖啦咖啦」
  if (mode === 'vacuum') {
    for (let i = 0; i < Math.min(pearls, 3); i++) playRattle(Math.random() * 0.03, 'pearl');
  }

  // 沙沙聲：細粉越多越大聲；顆粒越細，音越高
  const volume = Math.min(fine, 120) * 0.002;
  const pitch = fine > 0 ? 800 + 9000 / (1 + fineSize / fine) : 900;
  hissGain.gain.setTargetAtTime(volume, now, 0.05);
  hissFilter.frequency.setTargetAtTime(pitch, now, 0.05);

  // 吸亮片的聲音：吸到越多顆音量越大，沒吸到東西就慢慢變小聲
  const vacuuming = (mode === 'vacuum' && mouse.down);
  const target = vacuuming ? Math.min(1, suckedThisFrame / 15) * 0.3 : 0;   // 0.3：當背景就好，不要蓋過寶石貝殼的撞擊聲
  vacuumGain.gain.setTargetAtTime(target, now, target > vacuumGain.gain.value ? 0.03 : 0.25);   // 變大快、變小慢
  suckedThisFrame = 0;


  // 鈔票散落：有鈔票在空中飄 → 播紙張飄落的錄音（跟珍珠一樣隨機剪片段），落地後慢慢變小聲
  const paperTarget = Math.min(1, billsFlying / 3) * LEVEL.paper;
  paperGain.gain.setTargetAtTime(paperTarget, now, billsFlying > 0 ? 0.03 : 0.3);
  if (paperBuffer && (billsFlying > 0 || paperGain.gain.value > 0.01)) {
    if (nextPaperGrain < now) nextPaperGrain = now;
    while (nextPaperGrain < now + 0.1) {
      nextPaperGrain += playGrain(nextPaperGrain, paperBuffer, paperGain);
    }
  }
  billsFlying = 0;
  // 按住吸塵器時，一直從錄音裡「隨機剪一小段」接著播，前後重疊、淡入淡出 → 接起來很順又不會重複
  if (vacuuming && vacuumBuffer) {
    if (nextGrain < now) nextGrain = now;
    while (nextGrain < now + 0.1) {                // 先排好接下來 0.1 秒要播的
      nextGrain += playGrain(nextGrain, vacuumBuffer, vacuumGain);
    }
  }

  // 大顆的太多的話，隨機挑幾顆發聲就好
  const n = Math.min(big.length, MAX_SOUNDS);
  for (let i = 0; i < n; i++) {
    const g = big[Math.floor(Math.random() * big.length)];
    // 撒的時候亮粉要飄一下才落地，所以時間錯開多一點；吸的時候是很密的一連串
    const delay = (mode === 'vacuum') ? Math.random() * 0.02 : Math.random() * 0.12;
    if (g.paper) {
      playWhoosh(delay);                             // 鈔票皺完被吸進去「咻」
    } else if (mode === 'vacuum') {
      playRattle(delay, g.sheet === SHEETS.gem ? 'gem' : 'shell');   // 吸進管子裡滾來滾去
    } else if (g.sheet === SHEETS.gem) {
      playClink(delay);
    } else if (g.sheet === SHEETS.sequin) {
      playPatter(delay);
    } else {
      playClick(g.size, delay, g.solid);            // 貝殼是硬的，聲音比較實
    }
  }
  soundQueue = [];
}

// 「喀」一聲：剪一小段白噪音，用濾波器調音色
//   size 越大 → 音越低、聲音越長；hard = true（貝殼等硬的）→ 聲音更集中、更實
function playClick(size, delay, hard) {
  const t = audio.currentTime + delay;
  const length = 0.004 + size * 0.003;            // 細粉 0.01 秒，大珍珠 0.04 秒

  const src = audio.createBufferSource();
  src.buffer = noiseBuffer;
  const bp = audio.createBiquadFilter();
  bp.type = 'bandpass';
  bp.frequency.value = (1500 + 12000 / size) * (0.8 + Math.random() * 0.4);   // 每顆音高都差一點點
  bp.Q.value = hard ? 5 : 1.5;
  const gain = audio.createGain();
  let volume = 0.15 + size * 0.06;
  if (hard) volume *= 2;                           // Q 大聲音會變小，補回來
  if (mode === 'vacuum') volume *= 1.5;            // 在管子裡撞來撞去，比較大聲
  volume *= LEVEL.shell;
  gain.gain.setValueAtTime(volume, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + length);   // 一下子就消失 → 很脆

  src.connect(bp).connect(gain).connect(out);
  src.start(t, Math.random() * 1.9, length + 0.01);
}

// 從錄音裡隨機剪一小段（0.3～0.5 秒）來播，前後淡入淡出。回傳「隔多久要接下一段」
//   buffer：哪一段錄音（吸亮片 / 珍珠），gainNode：接到哪個音量
function playGrain(t, buffer, gainNode) {
  const length = 0.3 + Math.random() * 0.2;
  const src = audio.createBufferSource();
  src.buffer = buffer;
  src.playbackRate.value = 0.9 + Math.random() * 0.2;   // 每段快慢差一點點，更不像重複
  const fade = audio.createGain();
  fade.gain.setValueAtTime(0, t);
  fade.gain.linearRampToValueAtTime(1, t + length / 2);  // 淡入
  fade.gain.linearRampToValueAtTime(0, t + length);      // 淡出
  src.connect(fade).connect(gainNode);
  src.start(t, Math.random() * (buffer.duration - 1), length);
  return length / 2;                               // 播到一半就開始下一段（重疊一半）
}

// 「咖啦咖啦」：珍珠、寶石、貝殼在吸塵器管子裡滾，連續撞好幾下，越來越遠、越來越小聲
//   kind 決定音色：寶石最高最脆，貝殼比較實，珍珠圓潤、小聲
const RATTLE = {
  gem:   { pitch: 3500, Q: 6, volume: 1.43 },     // volume 是量過的：三種吸進去的聲音一樣大
  shell: { pitch: 2000, Q: 4, volume: 1.6 },
  pearl: { pitch: 2600, Q: 9, volume: 2.0 },      // Q 大 → 聲音比較「圓」，像珍珠互敲
};

function playRattle(delay, kind) {
  const r = RATTLE[kind];
  const hits = 4 + Math.floor(Math.random() * 4);
  let t = audio.currentTime + delay;
  for (let i = 0; i < hits; i++) {
    const src = audio.createBufferSource();
    src.buffer = noiseBuffer;
    const bp = audio.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = r.pitch * (0.7 + Math.random() * 0.6);
    bp.Q.value = r.Q;
    const gain = audio.createGain();
    gain.gain.setValueAtTime(r.volume * (1 - i / (hits + 1)), t);   // 一下比一下小聲
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.025);
    src.connect(bp).connect(gain).connect(out);
    src.start(t, Math.random() * 1.9, 0.03);
    t += 0.025 + Math.random() * 0.04;               // 每一下間隔不一樣 → 咖啦咖啦
  }
}

// 「啪噠」：大雷射亮片很輕很薄，落地是輕輕的兩下「噠、噠」
function playPatter(delay) {
  if (Math.random() < 0.5) return;                 // 很輕，不是每片都聽得到
  tap(delay, 1);
  if (Math.random() < 0.4) tap(delay + 0.04 + Math.random() * 0.05, 0.5);   // 有時候彈一下，第二聲比較小
}

function tap(delay, loud) {
  const t = audio.currentTime + delay;
  const src = audio.createBufferSource();
  src.buffer = noiseBuffer;
  const bp = audio.createBiquadFilter();
  bp.type = 'bandpass';
  bp.frequency.value = 700 + Math.random() * 500;  // 低一點、悶一點 → 像薄片拍在毛毯上
  bp.Q.value = 1;
  const gain = audio.createGain();
  gain.gain.setValueAtTime(0.05 * loud * LEVEL.sequin, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + 0.012);
  src.connect(bp).connect(gain).connect(out);
  src.start(t, Math.random() * 1.9, 0.03);
}

// 寶石落地：壓克力水鑽掉在毛毯上，是很短、很高、很脆的「喀、喀」（會彈一下）
function playClink(delay) {
  clink(delay, 1);
  if (Math.random() < 0.7) clink(delay + 0.03 + Math.random() * 0.04, 0.4);   // 彈起來再掉一次，比較小聲
}

function clink(delay, loud) {
  const t = audio.currentTime + delay;
  const src = audio.createBufferSource();
  src.buffer = noiseBuffer;
  const bp = audio.createBiquadFilter();
  bp.type = 'bandpass';
  bp.frequency.value = 3500 + Math.random() * 2500;   // 高音 → 脆
  bp.Q.value = 3;
  const gain = audio.createGain();
  gain.gain.setValueAtTime(0.9 * loud * LEVEL.gem, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + 0.01);   // 0.01 秒就消失 → 不會「叮～」拖長
  src.connect(bp).connect(gain).connect(out);
  src.start(t, Math.random() * 1.9, 0.02);
}

// 鈔票被吸進去：「刷、刷」兩下（紙擦過吸頭），再「咻」一聲（音從低滑到高、一下就不見）
function playWhoosh(delay) {
  const t = audio.currentTime + delay;
  brush(t, 1);
  brush(t + 0.07, 0.8);
  whoosh(t + 0.14);
}

// 「刷」：很短、寬寬的紙擦聲
function brush(t, loud) {
  const src = audio.createBufferSource();
  src.buffer = noiseBuffer;
  const bp = audio.createBiquadFilter();
  bp.type = 'bandpass';
  bp.frequency.value = 2500 + Math.random() * 1000;
  bp.Q.value = 0.8;
  const gain = audio.createGain();
  gain.gain.setValueAtTime(0.001, t);
  gain.gain.exponentialRampToValueAtTime(0.25 * loud * LEVEL.whoosh, t + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.001, t + 0.06);
  src.connect(bp).connect(gain).connect(out);
  src.start(t, Math.random() * 1.8, 0.08);
}

// 「咻」
function whoosh(t) {
  const src = audio.createBufferSource();
  src.buffer = noiseBuffer;
  const bp = audio.createBiquadFilter();
  bp.type = 'bandpass';
  bp.Q.value = 1.5;
  bp.frequency.setValueAtTime(600, t);
  bp.frequency.exponentialRampToValueAtTime(3500, t + 0.18);   // 越吸越遠 → 音往上滑
  const gain = audio.createGain();
  gain.gain.setValueAtTime(0.001, t);
  gain.gain.exponentialRampToValueAtTime(0.35 * LEVEL.whoosh, t + 0.05);
  gain.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
  src.connect(bp).connect(gain).connect(out);
  src.start(t, Math.random() * 1.7, 0.22);
}


// 開始跑動畫
resetCarpet();
loop();
