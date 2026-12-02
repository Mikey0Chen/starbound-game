const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
class El{constructor(){this.children=[];this.style={setProperty(){}};this.dataset={};this.classList={add(){},remove(){},toggle(){}}}addEventListener(){}setAttribute(){}append(...e){this.children.push(...e)}replaceChildren(){this.children=[]}set innerHTML(v){this.html=v}get innerHTML(){return this.html}}
const elements={},ctx=vm.createContext({console,clearTimeout(){},setTimeout:f=>f(),document:{getElementById:id=>elements[id]??=new El(),createElement:()=>new El(),querySelectorAll:()=>[],addEventListener(){}},HTMLButtonElement:El,localStorage:{getItem:()=>null,setItem(){}},window:{}});
vm.runInContext(fs.readFileSync('levels.js','utf8')+'\n'+fs.readFileSync('game.js','utf8'),ctx);
vm.runInContext(`
const assert=(b,m)=>{if(!b)throw Error(m)};
LEVELS.forEach((l,i)=>{
 const initial={p:l.start,t:0,reason:'',won:false},queue=[{s:initial,path:[]}],seen=new Set();let solution;
 for(let n=0;n<queue.length;n++){
  const {s,path}=queue[n],key=s.p+':'+(s.t%12);if(seen.has(key))continue;seen.add(key);
  if(s.won){solution=path;break}
  for(const d of [[1,0],[-1,0],[0,1],[0,-1],[0,0]]){const next=advance(l,s,...d);if(next&&!next.reason)queue.push({s:next,path:[...path,d]})}
 }
 assert(solution,'Unsolvable level '+i);load(i);
 for(const d of solution)act(...d);
 assert(state.won,'UI playback did not win '+i);assert(saved.best[i]===solution.length,'Best score');
 undo();assert(!state.won&&state.t===solution.length-1,'Undo must restore all state');
 load(i);let hintMoves=0;while(!state.won&&hintMoves<100){const d=findHint(l,state);assert(d,'Hint must find a safe route '+i);act(...d);assert(!state.reason,'Hint must be safe '+i);hintMoves++}assert(state.won,'Hints must reach exit '+i);assert(hintMoves===solution.length,'Hints must take shortest path '+i);
 console.log('Level '+(i+1)+': solved and replayed in '+solution.length+' steps');
});
const l={map:['#####','#...#','#####'],start:[1,1],exit:[3,1],guards:[{path:[[2,1],[1,1]],offset:0}],lasers:[]},s={p:[1,1],t:0};
assert(advance(l,s,0,-1)===null,'Wall must not advance');
assert(advance(l,s,1,0).reason.includes('交换'),'Swap collision');
assert(advance(l,s,0,0).reason,'Guard moving into stationary player');
const laser={...l,guards:[],lasers:[{cells:[[2,1]],period:2,on:1,offset:0}]};
assert(!advance(laser,s,1,0).reason,'Enter laser as it turns off');
assert(advance(laser,{p:[2,1],t:1},0,0).reason,'Waiting on laser when it turns on');
load(0);act(1,0);const before=JSON.stringify(state);act(0,0);undo();assert(JSON.stringify(state)===before,'Waiting undo');
console.log('PASS: six levels, UI playback, wall, swap, guard, laser timing, wait, undo and hint routes');
`,ctx);
