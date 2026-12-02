const $=id=>document.getElementById(id);
const same=(a,b)=>a[0]===b[0]&&a[1]===b[1];
function guardAt(g,t){const n=g.path.length,cycle=2*(n-1),k=(t+g.offset)%cycle;return g.path[k<n?k:cycle-k]}
function laserOn(l,t){return (t+l.offset)%l.period<l.on}
function advance(level,s,dx,dy){const p=[s.p[0]+dx,s.p[1]+dy];if(level.map[p[1]]?.[p[0]]!=='.')return null;const t=s.t+1;let reason='';for(const g of level.guards){const old=guardAt(g,s.t),next=guardAt(g,t);if(same(p,next))reason='你走进了守卫的位置。';else if(same(p,old)&&same(s.p,next))reason='你与守卫交换了位置。'}for(const l of level.lasers)if(laserOn(l,t)&&l.cells.some(c=>same(c,p)))reason='下一回合光束开启，你留在了光束上。';return {p,t,reason,won:!reason&&same(p,level.exit)}}
let saved={best:{},unlocked:0};try{const v=JSON.parse(localStorage.getItem('one-step-v1'));if(v&&typeof v.best==='object')saved={best:v.best||{},unlocked:Math.max(0,Math.min(5,Number(v.unlocked)||0))}}catch{}
let index=0,state,history=[],locked=false,sound=false,audio,preview=true,moveTimer;
function save(){try{localStorage.setItem('one-step-v1',JSON.stringify(saved))}catch{}}
function tone(kind){if(!sound)return;try{audio ||= new(window.AudioContext||window.webkitAudioContext)();audio.resume();const o=audio.createOscillator(),g=audio.createGain();o.connect(g);g.connect(audio.destination);o.type='sine';o.frequency.value=kind==='win'?660:kind==='fail'?130:300;g.gain.setValueAtTime(.05,audio.currentTime);g.gain.exponentialRampToValueAtTime(.001,audio.currentTime+.15);o.start();o.stop(audio.currentTime+.16)}catch{}}
function load(i){clearTimeout(moveTimer);index=i;state={p:[...LEVELS[i].start],t:0,reason:'',won:false};history=[];locked=false;render()}
function act(dx,dy){if(locked||state.reason||state.won)return;const next=advance(LEVELS[index],state,dx,dy);if(!next){$('board').classList.remove('bump');void $('board').offsetWidth;$('board').classList.add('bump');$('status').textContent='这里是墙壁。时间没有推进。';return}history.push(state);state=next;if(state.won){saved.best[index]=Math.min(saved.best[index]??Infinity,state.t);saved.unlocked=Math.max(saved.unlocked,Math.min(index+1,5));save()}tone(state.won?'win':state.reason?'fail':'move');locked=true;render();moveTimer=setTimeout(()=>locked=false,160)}
function undo(){if(!history.length)return;clearTimeout(moveTimer);state=history.pop();locked=false;render()}
function render(){const l=LEVELS[index];$('title').textContent=l.name;$('chapter').textContent=`CHAPTER 0${index+1} / 06`;$('steps').textContent=String(state.t).padStart(2,'0');$('journey-label').textContent=`森林旅途 · ${Object.keys(saved.best).length} / 6 已完成`;$('journey-dots').innerHTML=LEVELS.map((_,i)=>`<i class="${i===index?'current ':''}${saved.best[i]!=null?'complete':''}"></i>`).join('');$('world-state').textContent=state.won?'石门已开启':state.reason?'时间裂隙':state.t?'第 '+state.t+' 回合 · 时间静止':'时间静止中';$('hint-step').disabled=!!(state.reason||state.won);$('board').classList.toggle('hide-preview',!preview);$('hint-title').textContent=l.hint;$('hint').textContent=l.text;$('chapter-tip').textContent=l.text;$('undo').disabled=!history.length;$('wait').disabled=!!(state.reason||state.won);$('board').setAttribute('aria-label',`第${index+1}章：${l.name}。旅人位于第${state.p[0]}列、第${state.p[1]}行，已走${state.t}步。`);$('status').textContent=state.reason|| (state.won?'旅途完成。你掌握了时间。':'时间已静止 · 等你迈出下一步');
 $('levels').replaceChildren();LEVELS.forEach((level,i)=>{const b=document.createElement('button');b.className=i===index?'active':'';b.innerHTML=`<small>0${i+1}</small><span>${level.name}<sub>${saved.best[i]!=null?'最佳 '+saved.best[i]+' 步':level.tag}</sub></span><em>${saved.best[i]!=null?'✓':'↗'}</em>`;b.onclick=()=>load(i);$('levels').append(b)});
 const board=$('board');board.replaceChildren();board.style.gridTemplateColumns=`repeat(${l.map[0].length},1fr)`;board.classList.toggle('dead',!!state.reason);const future=l.guards.map(g=>guardAt(g,state.t+1));
 l.map.forEach((row,y)=>[...row].forEach((v,x)=>{const p=[x,y],c=document.createElement('div');c.className='cell'+(v==='#'?' wall':'');if(l.guards.some(g=>g.path.some(k=>same(k,p))))c.classList.add('route');if(same(p,l.exit))c.classList.add('exit');const laser=l.lasers.find(g=>g.cells.some(k=>same(k,p)));if(laser)c.classList.add('laser',laserOn(laser,state.t)?'on':'off');if(future.some(k=>same(k,p))){const f=document.createElement('div');f.className='future';c.append(f)}l.guards.forEach(g=>{if(same(guardAt(g,state.t),p)){const a=guardAt(g,state.t),b=guardAt(g,state.t+1),piece=document.createElement('span');piece.className='piece guard';piece.dataset.direction=b[0]>a[0]?'▸':b[0]<a[0]?'◂':b[1]>a[1]?'▾':'▴';piece.textContent='';c.append(piece)}});if(same(state.p,p)){const piece=document.createElement('span');piece.className='piece player';piece.textContent='';const prev=history[history.length-1];if(prev&&prev.t===state.t-1){piece.style.setProperty('--step-x',((prev.p[0]-state.p[0])*90.9)+'%');piece.style.setProperty('--step-y',((prev.p[1]-state.p[1])*89.3)+'%')}c.append(piece)}board.append(c)}));
 $('forecast').innerHTML=l.lasers.length?'<b>下一回合 · 光束预告</b><br>'+l.lasers.map((g,i)=>`${String.fromCharCode(65+i)} 区 ${laserOn(g,state.t+1)?'● 开启':'○ 关闭'}`).join('　'):'<b>下一步 · 守卫预告</b><br>守卫将移到金色虚线框内';
 // Label laser zones directly on the map to match the forecast.
 l.lasers.forEach((g,i)=>{const [x,y]=g.cells[0];const label=document.createElement('small');label.textContent=String.fromCharCode(65+i);label.style.cssText='position:absolute;top:2px;left:4px;color:#ffe0a7;background:#273e28;padding:1px 3px;font:9px Georgia;z-index:7';board.children[y*l.map[0].length+x].append(label)});
 const overlay=$('overlay');overlay.hidden=!(state.won||state.reason);overlay.replaceChildren();if(!overlay.hidden){overlay.innerHTML=`<span class="badge">${state.won?'✦':'↶'}</span><h3>${state.won?(index===5?'你掌握了时间':'漂亮的一步。'):'换个思路，再试一次'}</h3><p>${state.won?`用 ${state.t} 步抵达出口 · 最佳 ${saved.best[index]} 步`:state.reason}</p>`;const b=document.createElement('button');b.textContent=state.won?(index===5?'从第一关再挑战':'进入下一关 →'):'撤销这一步';b.onclick=()=>state.won?load(index===5?0:index+1):undo();overlay.append(b);const r=document.createElement('button');r.className='secondary';r.textContent='重新挑战本关';r.onclick=()=>load(index);overlay.append(r)}}
const moves={ArrowUp:[0,-1],w:[0,-1],ArrowDown:[0,1],s:[0,1],ArrowLeft:[-1,0],a:[-1,0],ArrowRight:[1,0],d:[1,0]};
document.addEventListener('keydown',e=>{if(e.target instanceof HTMLButtonElement&&[' ','Enter'].includes(e.key))return;const k=e.key.length===1?e.key.toLowerCase():e.key;if(moves[k]||[' ','z','r'].includes(k)){e.preventDefault();if(e.repeat)return;if(moves[k])act(...moves[k]);else if(k===' ')act(0,0);else if(k==='z')undo();else load(index)}});
$('wait').onclick=()=>act(0,0);$('undo').onclick=undo;$('reset').onclick=()=>load(index);document.querySelectorAll('[data-move]').forEach(b=>b.onclick=()=>act(...b.dataset.move.split(',').map(Number)));$('sound').onclick=()=>{sound=!sound;$('sound').textContent=`声音：${sound?'开':'关'}`;if(sound)tone('move')};document.addEventListener('visibilitychange',()=>{if(document.hidden&&audio)audio.suspend()});load(0);

// Search from the current turn; periodic states keep waiting paths finite.
function findHint(level,current){
 const gcd=(a,b)=>b?gcd(b,a%b):a;
 const period=[...level.guards.map(g=>2*(g.path.length-1)),...level.lasers.map(l=>l.period)].reduce((a,b)=>a*b/gcd(a,b),1);
 const queue=[{s:current,first:null}],seen=new Set();
 for(let n=0;n<queue.length;n++){
  const {s,first}=queue[n],key=s.p+':'+s.t%period;
  if(seen.has(key))continue;seen.add(key);if(s.won)return first;
  for(const d of [[0,-1],[1,0],[0,1],[-1,0],[0,0]]){const next=advance(level,s,...d);if(next&&!next.reason)queue.push({s:next,first:first||d})}
 }
 return null;
}
$('preview-toggle').onclick=()=>{preview=!preview;$('preview-toggle').textContent='◈ 路线预览：'+(preview?'开':'关');$('preview-toggle').setAttribute('aria-pressed',String(preview));render()};
$('hint-step').onclick=()=>{
 const d=findHint(LEVELS[index],state);
 $('board').querySelectorAll?.('.suggested').forEach(c=>c.classList.remove('suggested'));
 if(!d){$('status').textContent='暂时没有安全路线。试试撤销上一步。';return}
 const name=d[0]===1?'右':d[0]===-1?'左':d[1]===1?'下':d[1]===-1?'上':'等待';
 $('status').textContent=name==='等待'?'✦ 先等待一回合，让危险经过。':'✦ 试着向'+name+'走一步。';
 const [x,y]=[state.p[0]+d[0],state.p[1]+d[1]];
 $('board').children[y*LEVELS[index].map[0].length+x].classList.add('suggested');
};
let touchStart=null;
$('board').addEventListener('touchstart',e=>{if(e.touches.length===1)touchStart=[e.touches[0].clientX,e.touches[0].clientY];else touchStart=null},{passive:true});
$('board').addEventListener('touchend',e=>{if(!touchStart)return;const t=e.changedTouches[0],dx=t.clientX-touchStart[0],dy=t.clientY-touchStart[1];touchStart=null;if(Math.max(Math.abs(dx),Math.abs(dy))<24)return;act(...(Math.abs(dx)>Math.abs(dy)?[Math.sign(dx),0]:[0,Math.sign(dy)]))},{passive:true});
$('board').addEventListener('touchcancel',()=>touchStart=null,{passive:true});
