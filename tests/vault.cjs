const assert=require('node:assert/strict');const fs=require('node:fs'),vm=require('node:vm');const ui=()=>({getContext:()=>({}),blur(){}});const v=vm.createContext({document:{getElementById:ui,querySelectorAll:()=>[]},window:{addEventListener(){}},performance,requestAnimationFrame(){},assert});vm.runInContext(fs.readFileSync('game.js','utf8')+`
function go(k,seconds){keys.clear();keys.add(k);for(let i=0;i<Math.round(seconds*100);i++)step(.01);keys.clear();}
reset();go('w',1.54);go('d',2.02);go('a',2.02);go('s',1.54);assert.equal(result,'行动成功','入口撤离');
reset();go('w',1.54);go('d',2.02);toss({x:280,y:145});go('s',.89);go('d',2.02);go('s',.65);assert.equal(result,'行动成功','侧门撤离');
reset();toss({x:285,y:435});go('',.55);assert.ok(point,'守卫调查铜币落点');assert.equal(coin,0);
reset();p.x=363;p.y=164;step(.01);assert.equal(result,'行动失败','贴近守卫会被抓住');
`,v);
console.log('Vault logic checks passed');
