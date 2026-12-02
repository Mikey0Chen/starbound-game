const assert=require('node:assert/strict');
const {Game,UPGRADES,hash,biome}=require('./engine.js');
let seed=14;const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
const g=new Game(random);
assert.equal(hash(-4000,9203),hash(-4000,9203));assert.notEqual(hash(-4000,9203),hash(4000,9203));
for(const pos of [[0,0],[1e7,-1e7],[-1e8,1e8]])assert([0,1,2].includes(biome(...pos)));
g.award(500);assert(g.pending>1);const frozen=g.time;g.update(.05,{x:1});assert.equal(g.time,frozen);
while(g.pending){const options=g.choices();assert(options.length>0&&options.length<=3);assert.equal(new Set(options.map(u=>u.id)).size,options.length);assert(g.upgrade(options[0].id))}
assert(!g.upgrade('bolt'));g.reset();g.award(g.need());assert(g.upgrade('nova'));assert(g.nova());assert(!g.nova());g.update(.05);assert(g.novaCd>0);
g.reset();g.enemies.push({id:1,x:25,y:0,hp:1,maxHp:1,type:0,elite:false,radius:12,speed:0,slow:0,flash:0,orbitCd:0});g.hit(g.enemies[0],20);assert.equal(g.kills,1);g.hit(g.enemies[0],20);assert.equal(g.kills,1);assert(g.gems.length);
g.reset();g.gems.push({x:0,y:0,value:g.need(),kind:'xp'});g.update(.05);assert.equal(g.p.level,2);assert.equal(g.pending,1);assert.equal(g.gems.length,0);
g.reset();g.pending=1;g.upgrade('vital');assert.equal(g.p.maxHp,125);assert.equal(g.p.hp,125);
g.reset();g.p.hp=1;g.enemies.push({id:1,x:0,y:0,hp:100,maxHp:100,type:0,elite:false,radius:12,speed:0,slow:0,flash:0,orbitCd:0});g.update(.05);assert(g.dead);const deadTime=g.time;g.update(.05);assert.equal(g.time,deadTime);
g.reset();g.p.hp=1e9;g.p.maxHp=1e9;for(let i=0;i<6000;i++){g.update(.05,{x:1,y:Math.sin(i/300)});while(g.pending){const opts=g.choices();g.upgrade(opts[0].id)}}assert(g.bestRadius>30000);assert(g.enemies.length<=240);assert(g.gems.length<=600);assert(g.visited.size>30);assert(g.kills>0);assert(g.claimed.size>0);
console.log(`PASS: deterministic infinite terrain, upgrades, freeze, skills, cooldowns, loot, healing, death, 5-minute simulation; ${g.kills} kills, ${Math.round(g.bestRadius)} world distance, ${g.visited.size} explored sectors.`);
// Each learned weapon must fire without any input or manual skill call.
for(const id of ['nova','frost','lightning','fire','petal','lance','orbit']){
 const auto=new Game(()=>.5);auto.up[id]=1;auto.boltClock=100;auto.spawnClock=100;auto.frostClock=0;
 auto.enemies.push({id:1,x:68,y:0,hp:1e6,maxHp:1e6,type:0,elite:false,radius:17,speed:0,slow:0,flash:0,orbitCd:0});
 for(let i=0;i<80;i++)auto.update(.05);
 assert(auto.enemies[0].hp<1e6,`${id} must damage enemies automatically`);
}
const rapid=new Game(()=>.5);rapid.spawnClock=100;rapid.enemies.push({id:1,x:200,y:0,hp:1e6,maxHp:1e6,type:0,elite:false,radius:17,speed:0,slow:0,flash:0,orbitCd:0});for(let i=0;i<20;i++)rapid.update(.05);assert(rapid.totalShots>=2&&rapid.totalShots<=3,'starting weapon fires a modest single shot about twice per second');assert(rapid.enemies[0].hp<1e6-20&&rapid.enemies[0].hp>1e6-100);
const crowd=new Game(()=>.5);crowd.p.hp=crowd.p.maxHp=1e9;for(const u of UPGRADES)crowd.up[u.id]=u.max;for(let i=0;i<2400;i++){crowd.update(.05);while(crowd.pending)crowd.upgrade(crowd.choices()[0].id)}assert(crowd.kills>300);assert(crowd.shots.length<=700);assert(crowd.fx.length<=250);assert(crowd.enemies.length<=240);assert(crowd.bestCombo>20);
console.log(`PASS: all 7 automatic skills, balanced starting fire, bounded full-build combat; ${crowd.kills} kills / 2 minutes, best combo ${crowd.bestCombo}.`);
for(const id of ['beam','storm','familiar']){const auto=new Game(()=>.5);auto.up[id]=1;auto.boltClock=100;auto.spawnClock=100;auto.enemies.push({id:1,x:100,y:0,hp:1e6,maxHp:1e6,type:0,radius:17,speed:0,slow:0,flash:0,orbitCd:0});for(let i=0;i<60;i++)auto.update(.05);assert(auto.enemies[0].hp<1e6,`${id} fires automatically`)}
for(const [time,maxType] of [[0,2],[30,3],[60,4],[90,5],[150,6]]){const types=new Set();for(let i=0;i<100;i++){const wave=new Game(()=>i/100);wave.time=time;wave.spawn();types.add(wave.enemies[0].type)}assert.equal(Math.max(...types),maxType);assert.equal(types.size,maxType+1)}
const scaling=new Game(()=>.5);scaling.spawn(false,0);const evolving=scaling.enemies[0];evolving.x=800;evolving.y=0;evolving.speed=0;evolving.hp*=.5;const firstHp=evolving.maxHp,firstAttack=evolving.attack;scaling.time=300;scaling.spawnClock=100;scaling.update(.05);assert(evolving.maxHp>firstHp*4);assert(evolving.attack>firstAttack*3);assert(Math.abs(evolving.hp/evolving.maxHp-.5)<1e-9);
for(const type of [3,4,5,6]){const enemyGame=new Game(()=>.5);enemyGame.spawn(false,type);const e=enemyGame.enemies[0];e.x=220;e.y=0;e.hp=e.maxHp=1e6;e.baseHp=undefined;e.speed=0;e.skillCd=0;enemyGame.boltClock=100;enemyGame.spawnClock=100;for(let i=0;i<20;i++)enemyGame.update(.05);if(type===4){assert(enemyGame.hazards.length);assert.equal(enemyGame.p.hp,100,'warning cannot cause damage');for(let i=0;i<20;i++)enemyGame.update(.05);assert(enemyGame.p.hp<100,'telegraphed area attack must damage')}else if(type===5){assert(e.charge>0||e.x<0,'boar must charge along its aim')}else{assert(enemyGame.enemyShots.length>= (type===6?5:1))}}
const contactDamage=time=>{const battle=new Game(()=>.5);battle.time=time;battle.spawn(false,0);const e=battle.enemies[0];e.x=e.y=0;e.hp=e.maxHp=1e6;e.baseHp=undefined;e.speed=0;battle.spawnClock=100;battle.boltClock=100;battle.update(.05);return 100-battle.p.hp};assert(contactDamage(300)>contactDamage(0)*3);
console.log('PASS: 3 new automatic skills, timed monster unlocks, continuous health/attack growth, wounded health ratio, ranged attacks, warning-before-damage and boar charge.');
// Expanded builds must work automatically; later monsters retain distinct attacks.
for(const id of ['blade','vortex','shield']){const auto=new Game(()=>.5);auto.up[id]=2;auto.spawnClock=100;auto.boltClock=100;auto.enemies.push({id:1,x:80,y:0,hp:1e6,maxHp:1e6,type:0,radius:17,speed:0,slow:0,flash:0,orbitCd:0});for(let i=0;i<60;i++)auto.update(.05);assert(auto.enemies[0].hp<1e6,`${id} must damage automatically`);if(id==='shield')assert(auto.p.shield>0);if(id==='vortex')assert(auto.fields.some(f=>f.kind==='vortex'))}
for(const [time,maxType] of [[210,7],[270,8],[360,9]]){const types=new Set();for(let i=0;i<100;i++){const wave=new Game(()=>i/100);wave.time=time;wave.spawn();types.add(wave.enemies[0].type)}assert.equal(Math.max(...types),maxType);assert.equal(types.size,maxType+1)}
for(const type of [7,8,9]){const battle=new Game(()=>.5);battle.time=400;battle.spawn(false,type);const e=battle.enemies[0];e.x=240;e.y=0;e.speed=0;e.skillCd=0;battle.spawnClock=battle.boltClock=100;for(let i=0;i<20;i++)battle.update(.05);if(type===8)assert.equal(battle.enemyShots.length,7);else{assert.equal(battle.hazards.length,type===7?3:6);assert.equal(battle.p.hp,100)}}
const shielded=new Game(()=>.5);shielded.p.shield=40;shielded.hurt(25);assert.equal(shielded.p.hp,100);assert.equal(shielded.p.shield,15);shielded.p.inv=0;shielded.hurt(30);assert.equal(shielded.p.hp,85);assert.equal(shielded.p.shield,0);
const live=new Game(()=>.5);live.spawnClock=live.boltClock=100;live.enemyShots.push({x:500,y:0,vx:0,vy:0,t:10,radius:6,baseDamage:20,damage:20});live.hazards.push({x:500,y:0,r:50,warning:5,t:10,baseDamage:30,damage:30});live.time=400;live.update(.05);assert.equal(live.enemyShots[0].damage,20*live.strength().attack);assert.equal(live.hazards[0].damage,30*live.strength().attack);
const ice=new Game(()=>.5);ice.spawnClock=ice.boltClock=100;ice.hazards.push({x:0,y:0,r:60,warning:0,t:1,damage:5,slow:true});ice.update(.05);assert(ice.p.chilled>0);ice.hazards=[];const x=ice.p.x;ice.update(.05,{x:1});assert(ice.p.x-x<ice.p.speed*.05);ice.pending=1;const clock=ice.time,shield=ice.p.shield;ice.update(.05);assert.equal(ice.time,clock);assert.equal(ice.p.shield,shield);
console.log('PASS: returning blades, vortex, shield absorption, 10 timed enemy types, ice webs, dragon volley, tree king hazards, live projectile and area damage scaling.');

// Opening waves must reward movement without requiring an upgraded starting weapon.
let mobileSurvivors=0,stationarySurvivors=0;
for(const moving of [false,true])for(let run=1;run<=20;run++){
 let n=run;const opening=new Game(()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296});
 for(let frame=0;frame<1200&&!opening.dead;frame++){
  const a=opening.time*.15;opening.update(.05,moving?{x:Math.cos(a),y:Math.sin(a)}:{});
  while(opening.pending){const priorities=['multi','bolt','orbit','lightning','nova','fire','power','haste'];const rank=id=>priorities.includes(id)?priorities.indexOf(id):99;const pick=opening.choices().sort((a,b)=>rank(a.id)-rank(b.id))[0];opening.upgrade(pick.id)}
 }
 if(opening.time>59){if(moving)mobileSurvivors++;else stationarySurvivors++}
}
assert(mobileSurvivors>=18,'moving players should reliably survive the opening minute');
assert(stationarySurvivors<mobileSurvivors/2,'standing still must carry meaningful risk');
console.log(`PASS: opening balance across 20 seeds: moving ${mobileSurvivors}/20, stationary ${stationarySurvivors}/20 survive one minute.`);
// Recommendations remain eligible, explain their choice and never auto-select.
const recommendGame=new Game(()=>.5);
let choices=recommendGame.choices();
assert.equal(choices.filter(u=>u.recommended).length,1);assert(choices[0].reason);assert.equal(recommendGame.pending,0);
recommendGame.p.hp=10;
assert.equal(recommendGame.recommendation(UPGRADES.filter(u=>['bolt','vital','shield'].includes(u.id))).id,'vital');
for(const u of UPGRADES)recommendGame.up[u.id]=u.max;
choices=recommendGame.choices();assert.equal(choices[0].id,'heal');assert(choices[0].recommended);
// Windup freezes during level selection, damage follows release, reset cancels casts.
const windup=new Game(()=>.5);windup.spawnClock=100;windup.boltClock=100;windup.up.nova=1;
const dummy={id:1,x:50,y:0,hp:10000,maxHp:10000,type:0,elite:false,radius:12,speed:0,slow:0,flash:0,orbitCd:0,skillCd:100};windup.enemies=[dummy];
assert(windup.nova());assert.equal(dummy.hp,10000);assert(windup.castPose>0);
windup.update(.05);assert.equal(dummy.hp,10000);
windup.pending=1;const remaining=windup.casts[0].t;windup.update(.05);assert.equal(windup.casts[0].t,remaining);
windup.pending=0;for(let i=0;i<5;i++)windup.update(.05);assert(dummy.hp<10000);assert(windup.fx.some(f=>f.kind==='electric'));
windup.cast('beam',()=>{throw Error('reset must discard queued attacks')});windup.reset();assert.equal(windup.casts.length,0);
console.log('PASS: eligible recommendations, low-health advice, full-build fallback, cast windup, upgrade freeze, release damage and reset cancellation.');
