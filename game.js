'use strict';
const $ = id => document.getElementById(id);
const canvas = $('scene'), c = canvas.getContext('2d');
const cover = [{x:254,y:214,w:128,h:86},{x:579,y:210,w:120,h:84},{x:430,y:365,w:106,h:61}];
const exits = [{x:92,y:438,label:'入口'},{x:865,y:438,label:'侧门'}];
const gem = {x:480,y:145};
const route = [[365,164],[755,164],[755,352],[195,352],[195,164]];
const keys = new Set();
let p,g,loot,coin,detect,result,point,flight,ripple,note,lockdown;
function reset(){
  keys.clear(); p={x:96,y:437,dx:1,dy:0}; g={x:365,y:164,a:0,i:1,wait:0};
  loot=false;coin=1;detect=lockdown=0;result='';point=flight=ripple=null;
  note='穿过金库拿到宝物；两侧都能撤离。'; updateHud();
}
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function blocked(x,y,r=0){return x<55+r||x>905-r||y<105+r||y>490-r||cover.some(b=>x>b.x-r&&x<b.x+b.w+r&&y>b.y-r&&y<b.y+b.h+r);}
function walk(e,dx,dy,r){if(!blocked(e.x+dx,e.y,r))e.x+=dx;if(!blocked(e.x,e.y+dy,r))e.y+=dy;}
function ray(x,y,a,range){let d=0;for(;d<range;d+=5)if(blocked(x+Math.cos(a)*d,y+Math.sin(a)*d))break;return Math.min(d,range);}
function angle(a){return Math.atan2(Math.sin(a),Math.cos(a));}
function toss(target){
  if(!coin||result)return;
  const a=Math.atan2(target.y-p.y,target.x-p.x), d=ray(p.x,p.y,a,Math.min(220,dist(p,target)));
  if(d<20){note='这里太近，试着朝开阔地面投币。';return;}
  coin--;flight={x:p.x,y:p.y,to:{x:p.x+Math.cos(a)*(d-6),y:p.y+Math.sin(a)*(d-6)},t:0};
}
function updateHud(){
  $('mission').textContent=loot?'目标：撤离':'目标：拿到宝物';
  $('coin').textContent=`铜币 × ${coin}`;
  $('alert').textContent=result|| (detect>.08?`被发现 ${Math.ceil(detect*100)}%`:loot?'警铃已响':point?'守卫正在调查':'未被发现');
  $('status').textContent=note;
  $('toss').disabled=!coin||!!result;
}
function step(dt){
  if(result)return;
  const dx=+(keys.has('d')||keys.has('arrowright'))-+(keys.has('a')||keys.has('arrowleft'));
  const dy=+(keys.has('s')||keys.has('arrowdown'))-+(keys.has('w')||keys.has('arrowup'));
  if(dx||dy){const m=Math.hypot(dx,dy);p.dx=dx/m;p.dy=dy/m;walk(p,p.dx*190*dt,p.dy*190*dt,12);}
  if(!loot&&dist(p,gem)<29){loot=true;lockdown=2.4;note='警铃响了！入口将短暂落锁，侧门一直开放。';}
  if(lockdown>0){lockdown-=dt;if(lockdown<=0)note='入口解锁，两扇门都可以撤离。';}
  if(loot&&exits.some((e,i)=>(i||lockdown<=0)&&dist(p,e)<34)){result='行动成功';note='宝物已经到手。重开试试另一扇门，或不投币通关。';return;}
  if(flight){flight.t+=dt/.42;if(flight.t>=1){point=flight.to;ripple={...point,t:0};flight=null;g.wait=0;note='守卫听到了落地声；趁它转身移动。';}}
  if(ripple){ripple.t+=dt;if(ripple.t>1.1)ripple=null;}
  const a=Math.atan2(p.y-g.y,p.x-g.x), distance=dist(p,g), range=loot?245:195;
  const visible=distance<range&&Math.abs(angle(a-g.a))<.52&&ray(g.x,g.y,a,distance)>=distance;
  detect=clamp(detect+(visible?dt*(loot?1.65:1.25):-dt*1.1),0,1);
  if(detect>=1||distance<20){result='行动失败';note='被守卫抓住了。试着利用掩体挡住视线，或先投币再过走廊。';return;}
  if(visible){g.a+=angle(a-g.a)*Math.min(1,dt*9);return;}
  if(g.wait>0){g.wait-=dt;if(g.wait<=0&&point)point=null;return;}
  const target=point||{x:route[g.i][0],y:route[g.i][1]};
  if(dist(g,target)<13){if(!point)g.i=(g.i+1)%route.length;g.wait=point?1.35:.35;return;}
  // A small navigation grid lets the guard route around furniture to a sound.
  if(!g.next||g.repath<=0){g.next=waypoint(g,target);g.repath=.24;}
  g.repath-=dt;
  const next=g.next||target, heading=Math.atan2(next.y-g.y,next.x-g.x);
  g.a+=angle(heading-g.a)*Math.min(1,dt*9);
  const speed=(loot?112:86)*dt;
  walk(g,Math.cos(heading)*speed,Math.sin(heading)*speed,10);
}
function waypoint(from,to){
  const a=Math.atan2(to.y-from.y,to.x-from.x), d=dist(from,to);
  if(ray(from.x,from.y,a,d+10)>=d+10&&!cover.some(b=>{for(let t=0;t<=1;t+=.08){const x=from.x+(to.x-from.x)*t,y=from.y+(to.y-from.y)*t;if(x>b.x-12&&x<b.x+b.w+12&&y>b.y-12&&y<b.y+b.h+12)return true;}return false;}))return to;
  const nodes=[];for(let y=125;y<=475;y+=25)for(let x=75;x<=885;x+=25)if(!blocked(x,y,12))nodes.push({x,y});
  const nearest=o=>nodes.reduce((best,n)=>dist(o,n)<dist(o,best)?n:best,nodes[0]);
  const start=nearest(from), end=nearest(to), q=[start], seen=new Map([[start,null]]);
  for(let i=0;i<q.length;i++){const n=q[i];if(n===end)break;for(const k of nodes)if(!seen.has(k)&&Math.abs(k.x-n.x)+Math.abs(k.y-n.y)===25){seen.set(k,n);q.push(k);}}
  if(!seen.has(end)||end===start)return to;
  let n=end;while(seen.get(n)!==start)n=seen.get(n);return n;
}
function ellipse(x,y,rx,ry,color){c.fillStyle=color;c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fill();}
function rect(x,y,w,h,color){c.fillStyle=color;c.fillRect(x,y,w,h);}
function text(s,x,y,color,size=15){c.font=`bold ${size}px system-ui`;c.textAlign='center';c.fillStyle=color;c.fillText(s,x,y);}
function person(e,enemy){
  ellipse(e.x,e.y+4,18,8,'#10191a99');
  ellipse(e.x,e.y-8,14,18,enemy?'#9d4b42':'#369b85');
  ellipse(e.x,e.y-22,10,10,enemy?'#e9a078':'#ded7b5');
  ellipse(e.x+Math.cos(enemy?e.a:Math.atan2(e.dy,e.dx))*7,e.y-23+Math.sin(enemy?e.a:Math.atan2(e.dy,e.dx))*4,5,4,enemy?'#622b29':'#19574f');
  if(enemy&&detect>.08){text('!',e.x,e.y-38,'#ffbc66',20);rect(e.x-17,e.y-33,34,3,'#442924');rect(e.x-17,e.y-33,34*detect,3,'#ffb069');}
}
function draw(now){
  rect(0,0,960,560,'#10191c');rect(48,98,864,400,'#293b3b');
  for(let y=100;y<490;y+=26)for(let x=55;x<900;x+=38)rect(x,y,36,24,(x+y)%3?'#344747':'#3a4b49');
  rect(46,71,868,31,'#58645d');rect(46,65,868,12,'#89917b');rect(47,101,8,395,'#66746b');rect(905,101,8,395,'#66746b');rect(47,493,866,11,'#53665f');
  for(const x of [92,288,480,672,868]){const light=c.createRadialGradient(x,103,4,x,103,94);light.addColorStop(0,'#f8c17460');light.addColorStop(1,'#f8c17400');rect(x-94,65,188,135,light);ellipse(x,83,7,4,'#ffcf83');}
  c.beginPath();c.moveTo(g.x,g.y);for(let i=0;i<=36;i++){const a=g.a-.52+i*1.04/36,d=ray(g.x,g.y,a,loot?245:195);c.lineTo(g.x+Math.cos(a)*d,g.y+Math.sin(a)*d);}c.closePath();c.fillStyle=detect>.12?'#ff70474e':'#ffce7540';c.fill();
  exits.forEach((e,i)=>{const open=i||lockdown<=0;ellipse(e.x,e.y,31,22,loot&&open?'#62e5b754':'#162829');c.strokeStyle=open?'#81baa2':'#e48264';c.lineWidth=2;c.beginPath();c.ellipse(e.x,e.y,28,19,0,0,7);c.stroke();text(open?e.label:'封锁中',e.x,e.y+5,open?'#d0eed9':'#ffad89');});
  ellipse(gem.x,gem.y+3,30,16,'#17282a');ellipse(gem.x,gem.y-3,24,12,'#698177');
  if(!loot){const y=gem.y-20+Math.sin(now/240)*4; c.beginPath();c.moveTo(480,y-13);c.lineTo(493,y);c.lineTo(480,y+15);c.lineTo(467,y);c.closePath();c.fillStyle='#ffce72';c.fill();text('宝物',480,gem.y-42,'#f7d79a');}
  const layers=cover.map(b=>({y:b.y+b.h,draw(){rect(b.x+7,b.y+7,b.w+10,b.h+8,'#12242488');rect(b.x,b.y-22,b.w,b.h,'#6e6752');rect(b.x,b.y+b.h-22,b.w,22,'#444539');rect(b.x+4,b.y-18,b.w-8,b.h-8,'#82765a');for(let x=b.x+14;x<b.x+b.w;x+=21)rect(x,b.y-15,1,b.h-15,'#a28c6355');}}));
  layers.push({y:p.y,draw:()=>person(p,false)},{y:g.y,draw:()=>person(g,true)});layers.sort((a,b)=>a.y-b.y).forEach(o=>o.draw());
  if(flight){const t=flight.t;ellipse(flight.x+(flight.to.x-flight.x)*t,flight.y+(flight.to.y-flight.y)*t-Math.sin(t*Math.PI)*38,8,5,'#ffcc71');}
  if(ripple){c.beginPath();c.arc(ripple.x,ripple.y,6+ripple.t*85,0,7);c.strokeStyle=`rgba(255,204,113,${Math.max(0,1-ripple.t/1.1)})`;c.stroke();ellipse(ripple.x,ripple.y,7,4,'#eeb961');}
  if(result){rect(272,224,416,91,'#102022ec');text(result,480,264,'#ffdda6',28);text('点击「重新开始」或按 R',480,291,'#c1d6ca');}
}
window.addEventListener('keydown',e=>{const k=e.key.toLowerCase();if(k==='r'){reset();return;}if(k===' '&&e.target.tagName!=='BUTTON'){e.preventDefault();if(!e.repeat)toss({x:p.x+p.dx*190,y:p.y+p.dy*190});}if(['w','a','s','d','arrowup','arrowleft','arrowdown','arrowright'].includes(k)){e.preventDefault();keys.add(k);}});
window.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));window.addEventListener('blur',()=>keys.clear());
for(const b of document.querySelectorAll('[data-key]')){b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);keys.add(b.dataset.key);};b.onlostpointercapture=b.onpointerup=b.onpointercancel=()=>keys.delete(b.dataset.key);}
canvas.onclick=e=>{const r=canvas.getBoundingClientRect();toss({x:(e.clientX-r.left)*960/r.width,y:(e.clientY-r.top)*560/r.height});};
$('restart').onclick=()=>{reset();$('restart').blur();};$('toss').onclick=()=>{note='点击地面选择落点，或按空格向前投币。';$('toss').blur();};
reset();let last=performance.now();function frame(now){step(Math.min(.033,(now-last)/1000));last=now;draw(now);updateHud();requestAnimationFrame(frame);}requestAnimationFrame(frame);
