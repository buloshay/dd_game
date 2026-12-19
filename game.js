'use strict';
const layout = [
  '#############',
  '#P..#...C...#',
  '#.#.#.#####.#',
  '#C#...#...#.#',
  '#.#####.#T#.#',
  '#...T...#..K#',
  '#.###.#####.#',
  '#...#...C.TE#',
  '#############',
];
const patrols = [[[5,5],[6,5],[7,5],[6,5]], [[9,7],[8,7],[7,7],[8,7]]];
const occupied = (x,y) => patrols.some(path => { const [a,b] = path[step % path.length]; return x === a && y === b; });
let energy, armed;
const $ = id => document.getElementById(id);
let map, x, y, coins, key, step, seconds, deadline, timer, active;
function render() {

  $('energy').textContent = `冲刺 ${energy} / 2`;
  $('dash').setAttribute('aria-pressed', String(armed));
  $('dash').textContent = armed ? '冲刺就绪 · 选方向' : '冲刺 · 空格';
  $('time').textContent = `⏱ ${seconds} 秒`;
  $('coins').textContent = `金币 ${coins} / 3`;
  $('key').textContent = key ? '🔑 已取得' : '🔑 未取得';
}
function reset(play) {
  clearInterval(timer);
  map = layout.map(row => [...row]);
  x = y = 1;
  coins = step = 0;
  key = false;
  energy = 2;
  armed = false;
  seconds = 60;
  active = play;
  $('status').textContent = play ? '找到钥匙，赶在倒计时结束前逃出去。' : '准备好了就开始吧。';
  $('start').textContent = play ? '重新开始' : '开始游戏';
  if (play) {
    deadline = performance.now() + 60000;
    timer = setInterval(() => {
      if (!checkTime()) return;
      step++;
      checkEnemy();
      render();
    }, 650);
  }
  render();
}
function finish(message) {
  active = false;
  clearInterval(timer);
  $('status').textContent = message;
  $('start').textContent = '再玩一次';
  render();
}
function checkTime() {
  seconds = Math.max(0, Math.ceil((deadline - performance.now()) / 1000));
  if (!seconds) finish('时间到了！再试一次吧。');
  return seconds > 0;
}
function checkEnemy() {
  if (occupied(x,y)) {
    finish('被巡逻怪抓住了！');
    return true;
  }
  return false;
}
function move(dx,dy) {
  if (!active || !checkTime()) return;
  const first = map[y+dy]?.[x+dx];
  const jump = armed && energy > 0;
  if (!first || first === '#' || (jump && first === 'E')) return;
  const distance = jump ? 2 : 1;
  const tile = map[y+dy*distance]?.[x+dx*distance];
  if (!tile || tile === '#') return;
  if (tile === 'E' && !key) { $('status').textContent = '出口锁着，先找钥匙。'; return; }
  x += dx*distance; y += dy*distance;
  if (jump) { energy--; armed = false; }
  if (checkEnemy()) return;
  if (tile === 'T') { deadline -= 5000; map[y][x] = '.'; if (!checkTime()) return; $('status').textContent = '踩到了尖刺，扣除 5 秒！'; }
  if (tile === 'C') { coins++; energy = Math.min(2,energy+1); map[y][x] = '.'; $('status').textContent = '捡到金币，补充一次冲刺。'; }
  if (tile === 'K') { key = true; map[y][x] = '.'; $('status').textContent = '钥匙到手！现在去出口。'; }
  if (tile === 'E') { finish(`成功逃脱！${'★'.repeat(coins)}${'☆'.repeat(3-coins)} · 收集了 ${coins} / 3 枚金币，剩余 ${seconds} 秒。`); return; }
  render();
}
const directions = new Map([['arrowup',[0,-1]],['w',[0,-1]],['arrowdown',[0,1]],['s',[0,1]],['arrowleft',[-1,0]],['a',[-1,0]],['arrowright',[1,0]],['d',[1,0]]]);
function toggleDash() {
  if (!active || !energy) return;
  armed = !armed;
  render();
}
$('dash').onclick = toggleDash;
let held = null, repeatAt = 0;
function hold(dir) {
  held = dir;
  repeatAt = performance.now() + 170;
  move(...dir);
}
function release() { held = null; }
window.addEventListener('keydown', event => {
  if (!active || event.ctrlKey || event.metaKey || event.altKey) return;
  if (event.code === 'Space' && !event.target.closest('button')) {
    event.preventDefault(); if (!event.repeat) toggleDash(); return;
  }
  const dir = directions.get(event.key.toLowerCase());
  if (dir) { event.preventDefault(); if (!event.repeat) hold(dir); }
});
window.addEventListener('keyup', event => {
  if (directions.get(event.key.toLowerCase()) === held) release();
});
window.addEventListener('blur', release);
for (const button of document.querySelectorAll('[data-dir]')) {
  const dir = button.dataset.dir.split(',').map(Number);
  button.onpointerdown = event => {
    event.preventDefault(); button.setPointerCapture(event.pointerId); hold(dir);
  };
  button.onpointerup = button.onpointercancel = button.onlostpointercapture = release;
  button.onclick = event => { if (event.detail === 0) move(...dir); };
}
$('start').onclick = () => { release(); reset(true); $('start').blur(); };
reset(false);

// Project world coordinates into an isometric scene, with independent height.
const ctx = $('board').getContext('2d');
const project = (x,y,z=0) => [480+(x-y)*48,135+(x+y)*22-z];
function polygon(points,color) {
  ctx.beginPath(); points.forEach(([x,y],i) => i ? ctx.lineTo(x,y) : ctx.moveTo(x,y));
  ctx.closePath(); ctx.fillStyle=color; ctx.fill();
}
function oval(x,y,rx,ry,color) {
  ctx.beginPath(); ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2); ctx.fillStyle=color; ctx.fill();
}
function block(x,y,w,d,bottom,top,colors) {
  const a=project(x,y,top), b=project(x+w,y,top), c=project(x+w,y+d,top), e=project(x,y+d,top);
  polygon([e,c,project(x+w,y+d,bottom),project(x,y+d,bottom)],colors[1]);
  polygon([b,c,project(x+w,y+d,bottom),project(x+w,y,bottom)],colors[2]);
  polygon([a,b,c,e],colors[0]);
}
const stone=[['#554966','#332b43','#41364f'],['#605270','#332b43','#41364f']];
const walls=[['#917c9e','#584766','#706080'],['#a691ae','#584766','#706080']];
function draw(now) {
  if (active && held && now >= repeatAt) { repeatAt = now + 170; move(...held); }
  ctx.clearRect(0,0,1200,670);
  let playerPosition;
  for(let depth=0;depth<21;depth++) for(let y0=0;y0<9;y0++) {
    const x0=depth-y0, tile=map[y0][x0]; if(!tile) continue;
    const variant=(x0+y0*3+x0*y0)%2;
    block(x0,y0,.985,.985,-17,0,stone[variant]);
    if(tile==='#') {
      const height = x0 === 0 || y0 === 0 ? 38 : x0 === 12 || y0 === 8 ? 9 : 15;
      block(x0+.02,y0+.02,.94,.94,0,height,walls[variant]);
      block(x0+.06,y0+.06,.86,.86,height,height+4,['#b7a0c0','#756181','#8c7798']);
      continue;
    }
    const [px,py]=project(x0+.5,y0+.5);
    if(tile==='C') {
      const bob=Math.sin(now/180+x0)*5, width=5+13*Math.abs(Math.cos(now/300+x0));
      oval(px,py,21,8,'#261f37');
      oval(px+3,py-30+bob,width,21,'#a95a1d');
      oval(px,py-32+bob,width,21,'#ffdc71');
      oval(px,py-32+bob,width*.77,16,'#e89826');
      polygon([[px,py-44+bob],[px+width*.55,py-32+bob],[px,py-20+bob],[px-width*.55,py-32+bob]],'#fff0a2');
    }
    if(tile==='T') {
      for(const offset of [-15,0,15]) polygon([[px+offset-5,py+2],[px+offset,py-12],[px+offset+5,py+2]],'#ff997e');
    }
    if(tile==='K') {
      oval(px,py-26,11,11,'#ffdc71'); oval(px,py-26,5,5,'#51426a');
      ctx.fillStyle='#ffdc71';ctx.fillRect(px+8,py-29,23,6);ctx.fillRect(px+24,py-29,5,13);
    }
    if(tile==='E') {
      block(x0+.08,y0+.08,.84,.84,0,8,['#81a38b','#455d53','#607f6e']);
      ctx.fillStyle=key?'#88f4c5':'#aa775a';ctx.beginPath();ctx.roundRect(px-15,py-51,30,47,[15,15,2,2]);ctx.fill();
      ctx.fillStyle='#2c2340';ctx.beginPath();ctx.roundRect(px-10,py-45,20,41,[10,10,1,1]);ctx.fill();
    }
    if(occupied(x0,y0)) {
      const lift=Math.sin(now/125+x0)*5;
      oval(px,py,23,8,'#291c34');
      oval(px,py-23+lift,24,21,'#b64572');
      oval(px-5,py-28+lift,19,16,'#f077a0');
      oval(px-8,py-25+lift,4,6,'#321a36');oval(px+7,py-25+lift,4,6,'#321a36');
    }
    if(x0===x && y0===y) playerPosition = [px,py];
  }
  if (playerPosition) {
      const [px,py] = playerPosition;
      oval(px,py+1,33,15,'#8ff2d4');
      oval(px,py+1,29,12,'#3d5c66');
      oval(px,py,23,9,'#291e35');
      polygon([[px-19,py-3],[px-9,py-29],[px+10,py-29],[px+22,py-5],[px+5,py+4]],'#38aa9d');
      oval(px,py-34,13,12,'#ffd0a8');
      polygon([[px-20,py-37],[px+18,py-38],[px+7,py-43],[px+1,py-61],[px-9,py-43]],'#8ce2d0');
      oval(px+4,py-34,2,3,'#302843');
  }
  requestAnimationFrame(draw);
}
requestAnimationFrame(draw);
