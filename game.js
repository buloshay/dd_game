'use strict';
const layout = [
  '#############',
  '#P..#...C...#',
  '#.#.#.#####.#',
  '#C#...#...#.#',
  '#.#####.#.#.#',
  '#.......#..K#',
  '#.###.#####.#',
  '#...#...C..E#',
  '#############',
];
const patrol = [[4,5],[5,5],[6,5],[7,5],[6,5],[5,5]];
const $ = id => document.getElementById(id);
let map, x, y, coins, key, step, seconds, deadline, timer, active;
function render() {
  const [ex,ey] = patrol[step];
  $('board').replaceChildren(...map.flatMap((row,j) => row.map((tile,i) => {
    const el = document.createElement('span');
    const player = i === x && j === y;
    const enemy = i === ex && j === ey;
    el.className = 'tile ' + (player ? 'player' : enemy ? 'enemy' : tile === '#' ? 'wall' : '');
    el.textContent = player ? '🧙' : enemy ? '👻' : ({C:'🪙',K:'🔑',E:key?'🚪':'🔒'})[tile] ?? '';
    return el;
  })));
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
  seconds = 60;
  active = play;
  $('status').textContent = play ? '找到钥匙，赶在倒计时结束前逃出去。' : '准备好了就开始吧。';
  $('start').textContent = play ? '重新开始' : '开始游戏';
  if (play) {
    deadline = performance.now() + 60000;
    timer = setInterval(() => {
      if (!checkTime()) return;
      step = (step + 1) % patrol.length;
      checkEnemy();
      render();
    }, 500);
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
  if (patrol[step][0] === x && patrol[step][1] === y) {
    finish('被巡逻怪抓住了！');
    return true;
  }
  return false;
}
function move(dx,dy) {
  if (!active || !checkTime()) return;
  const tile = map[y+dy]?.[x+dx];
  if (!tile || tile === '#') return;
  if (tile === 'E' && !key) { $('status').textContent = '出口锁着，先找钥匙。'; return; }
  x += dx; y += dy;
  if (checkEnemy()) return;
  if (tile === 'C') { coins++; map[y][x] = '.'; }
  if (tile === 'K') { key = true; map[y][x] = '.'; $('status').textContent = '钥匙到手！现在去出口。'; }
  if (tile === 'E') { finish(`成功逃脱！收集了 ${coins} / 3 枚金币，剩余 ${seconds} 秒。`); return; }
  render();
}
const directions = new Map([['arrowup',[0,-1]],['w',[0,-1]],['arrowdown',[0,1]],['s',[0,1]],['arrowleft',[-1,0]],['a',[-1,0]],['arrowright',[1,0]],['d',[1,0]]]);
window.addEventListener('keydown', event => {
  const dir = directions.get(event.key.toLowerCase());
  if (active && dir && !event.ctrlKey && !event.metaKey && !event.altKey) { event.preventDefault(); move(...dir); }
});
for (const button of document.querySelectorAll('[data-dir]')) button.onclick = () => move(...button.dataset.dir.split(',').map(Number));
$('start').onclick = () => reset(true);
reset(false);
