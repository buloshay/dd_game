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

  $('board').replaceChildren(...map.flatMap((row,j) => row.map((tile,i) => {
    const el = document.createElement('span');
    const player = i === x && j === y;
    const enemy = occupied(i,j);
    el.className = 'tile ' + (player ? 'player' : enemy ? 'enemy' : ({ '#':'wall', T:'trap', E:'exit' })[tile] || '');
    const glyph = player ? '♟' : enemy ? '👁' : ({C:'✦',K:'🔑',E:key?'🚪':'🔒',T:'▲'})[tile];
    if (glyph) {
      const token = document.createElement('span');
      token.className = 'token' + (tile === 'C' && !player && !enemy ? ' coin' : '');
      token.textContent = glyph;
      el.append(token);
    }
    return el;
  })));
  $('energy').textContent = `冲刺 ${energy} / 2`;
  $('dash').setAttribute('aria-pressed', String(armed));
  $('dash').textContent = armed ? '冲刺就绪 · 选方向' : '冲刺 · 空格';
  $('time').textContent = `⏱ ${seconds} 秒`;
  $('coins').textContent = `🪙 ${coins} / 3`;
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
window.addEventListener('keydown', event => {
  if (active && event.code === 'Space' && !event.target.closest('button')) { event.preventDefault(); if (!event.repeat) toggleDash(); return; }
  const dir = directions.get(event.key.toLowerCase());
  if (active && dir && !event.ctrlKey && !event.metaKey && !event.altKey) { event.preventDefault(); move(...dir); }
});
for (const button of document.querySelectorAll('[data-dir]')) button.onclick = () => move(...button.dataset.dir.split(',').map(Number));
$('start').onclick = () => { reset(true); $('start').blur(); };
reset(false);
