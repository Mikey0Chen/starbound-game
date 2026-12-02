'use strict';
const assert=require('node:assert/strict');
const {Game,ElectricRay:R,UPGRADES}=require('./engine.js');
const enemy=(id,x,y,hp=10000)=>({id,x,y,hp,maxHp:hp,type:0,elite:false,radius:12,speed:0,slow:0,flash:0,orbitCd:0,skillCd:100});
function scene(level,points){const g=new Game(()=>.9);g.up.bolt=level;g.spawnClock=g.boltClock=100;g.enemies=points.map(([x,y],i)=>enemy(i+1,x,y));return g}
let g=scene(1,[[100,0],[180,0],[80,65]]);
R.fire(g,[g.enemies[1],g.enemies[2],g.enemies[0]]);
assert(g.enemies[0].hp<10000);assert.equal(g.enemies[1].hp,10000);assert.equal(g.enemies[2].hp,10000);assert.equal(g.shots.length,0);assert.equal(g.rayState.rays.length,1);assert(g.enemies[0].flash&&g.enemies[0].shake);assert.equal(g.rayState.hitstop,R.CONFIG.hit.hitstop);
const stop=g.rayState.stopCooldown;R.fire(g,g.enemies);assert.equal(g.rayState.stopCooldown,stop,'hitstop must not stack');
g=scene(3,[[100,0],[180,0],[260,0]]);R.fire(g,g.enemies);assert(g.enemies[0].hp<10000&&g.enemies[1].hp<10000);assert.equal(g.enemies[2].hp,10000);
g=scene(5,[[100,0],[180,0],[210,60],[210,-60],[320,110]]);R.fire(g,g.enemies);assert.equal(g.rayState.rays.filter(r=>r.kind==='chain').length,2);assert(g.enemies[2].hp<10000&&g.enemies[3].hp<10000);assert.equal(g.enemies[4].hp,10000);
g=scene(8,[[100,0],[180,0]]);R.fire(g,g.enemies);assert.equal(g.rayState.rays.filter(r=>r.kind==='ray').length,2);assert.equal(g.rayState.traces.length,2);assert(g.rayState.rays[0].y*g.rayState.rays[1].y<0);R.update(g,.01);assert(g.enemies[0].paralyzed>0);const end=g.rayState.traces[0].max;for(let i=0;i<30;i++)R.update(g,.05);assert.equal(g.rayState.traces.length,0);assert.equal(g.enemies[0].paralyzed,0);assert.equal(end,1);
g=scene(1,[[100,0]]);g.terrainAt=()=>({water:true});R.fire(g,g.enemies);assert(g.rayState.ripples.length>0);assert(g.rayState.ripples.every(r=>r.max===.5));g=scene(1,[[100,0]]);g.terrainAt=()=>({water:false});R.fire(g,g.enemies);assert.equal(g.rayState.ripples.length,0);
g=scene(8,[[100,0],[180,0],[100,80]]);assert(!new Game().upgrade('boltEvolution'));g.pending=1;assert(g.upgrade('boltEvolution'));R.fire(g,g.enemies);R.fire(g,g.enemies);assert(!g.rayState.rays.some(r=>r.kind==='strike'));R.fire(g,g.enemies);assert.equal(g.rayState.rays.filter(r=>r.kind==='strike').length,1);assert(g.rayState.exposure>0);assert(g.enemies[2].hp<10000);
g=scene(1,[[100,0]]);g.enemies[0].hp=1;R.fire(g,g.enemies);assert.equal(g.kills,1);assert.equal(g.rayState.corpses.length,1);assert(g.rayState.particles.some(p=>p.color===R.CONFIG.kill.green&&p.delay>0));assert(g.gems[0].flash>0);assert.equal(g.rayState.corpses[0].max,R.CONFIG.kill.life);
g=scene(1,[[100,0]]);g.up.crit=5;g.random=()=>0;R.fire(g,g.enemies);assert(g.texts[0].critical);assert.equal(g.texts[0].color,'#ffae52');
g=scene(8,Array.from({length:40},(_,i)=>[100+(i%8)*30,(Math.floor(i/8)-2)*30]));g.up.multi=5;g.up.boltEvolution=1;g.terrainAt=()=>({water:true});for(const e of g.enemies)e.hp=e.maxHp=1e12;
for(let i=0;i<1500;i++){R.fire(g,g.enemies);if(i%5===0)R.update(g,.01);const s=g.rayState,b=R.CONFIG.budget;for(const key of ['rays','particles','corpses','ripples','traces'])assert(s[key].length<=b[key],key+' budget');}
assert(g.rayState.quality<1);g.rayState.frameMs=60;R.fire(g,g.enemies);assert.equal(g.rayState.quality,.3);const before=g.rayState.rays[0].t;g.pending=1;g.update(.05);assert.equal(g.rayState.rays[0].t,before);g.reset();assert.equal(g.rayState.rays.length,0);assert.equal(g.rayState.casts,0);
assert.equal(new Game().eligible(UPGRADES.find(u=>u.id==='boltEvolution')),false);
console.log('PASS: instant nearest hit; Lv1/Lv3/Lv5/Lv8, chains, crossing traces and bounded paralysis; water-only ripples; every-third evolution; kill/crit feedback; 1500 casts with strict budgets and adaptive degradation; pause/reset.');
