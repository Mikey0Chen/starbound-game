/* Deterministic world, bounded simulation and upgrade rules, shared with checks. */
(function(root){
'use strict';
const ElectricRay=root.ElectricRay||(typeof require==='function'?require('./ray-system.js'):null);
const hash=(x,y,s=0)=>{let n=Math.imul(x,374761393)^Math.imul(y,668265263)^Math.imul(s,1442695041);n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967296};
const biome=(x,y)=>{const r=hash(Math.floor(x/1800),Math.floor(y/1800),8);return r<.33?0:r<.66?1:2};
// Smooth world-space terrain; neighboring samples share coastlines and ridges.
const noise=(x,y,seed)=>{const ix=Math.floor(x),iy=Math.floor(y),fx=x-ix,fy=y-iy,u=fx*fx*(3-2*fx),v=fy*fy*(3-2*fy);return (hash(ix,iy,seed)*(1-u)+hash(ix+1,iy,seed)*u)*(1-v)+(hash(ix,iy+1,seed)*(1-u)+hash(ix+1,iy+1,seed)*u)*v};
const terrain=(x,y)=>{const warpX=(noise(x/600,y/600,31)-.5)*240,warpY=(noise(x/600,y/600,32)-.5)*240;const height=noise((x+warpX)/480,(y+warpY)/480,42)*.65+noise(x/190,y/190,43)*.25+noise(x/75,y/75,44)*.1;const climate=noise(x/1600,y/1600,51),ridge=noise(x/270,y/270,52);return {height,climate,ridge,water:height<.35,region:climate<.4?0:climate>.61?2:1}};
const UPGRADES=[
 {id:'bolt',name:'电光射线',icon:'✧',type:'基础武器',max:8,desc:'瞬发锯齿雷光。Lv3 穿透 +1，Lv5 双分叉连锁，Lv8 交叉双发与麻痹电痕。'},
 {id:'boltEvolution',name:'雷霆万钧',icon:'ϟ',type:'电光射线进化',max:1,desc:'电光射线 Lv8 后可进化：环身电环，每三次释放召来范围落雷。'},
 {id:'haste',name:'闪电斗气',icon:'ϟ',type:'被动模块',max:5,desc:'自动攻击间隔缩短 16%。'},
 {id:'multi',name:'雷光分裂',icon:'⋔',type:'武器进化',max:5,desc:'电光射线额外分裂两束，攻击更多目标。'},
 {id:'orbit',name:'环身雷刃',icon:'❋',type:'环绕技能',max:5,desc:'环绕电刃持续打击靠近的精灵。'},
 {id:'nova',name:'瞬雷天闪',icon:'✦',type:'自动范围技能',max:5,desc:'蓄能后爆发环形雷电，击退周围精灵。'},
 {id:'frost',name:'雷电麻痹',icon:'❄',type:'自动技能',max:5,desc:'释放电磁波，伤害并短暂减速附近精灵。'},
 {id:'lightning',name:'极电千鸟',icon:'ϟ',type:'自动连锁技能',max:5,desc:'蓄集电能后释放跳跃雷电，连续击中多个精灵。'},
 {id:'fire',name:'雷祭',icon:'☄',type:'自动范围技能',max:5,desc:'召来数道落雷，在目标位置产生范围电击。'},
 {id:'petal',name:'万雷散射',icon:'❀',type:'自动弹幕技能',max:5,desc:'向四周发射穿透电芒。'},
 {id:'lance',name:'雷霆突刺',icon:'➤',type:'自动穿透技能',max:5,desc:'向怪群发射高速穿透电刺。'},
 {id:'beam',name:'雷神天明闪',icon:'☀',type:'自动贯穿技能',max:5,desc:'短暂蓄能后释放金色贯穿雷光，攻击前方整条路径。'},
 {id:'storm',name:'雷暴领域',icon:'☁',type:'自动持续技能',max:5,desc:'在怪群中形成持续落雷区域。'},
 {id:'familiar',name:'雷灵伙伴',icon:'☾',type:'自动召唤技能',max:5,desc:'召唤雷灵自动发射追踪电球。'},
 {id:'blade',name:'回旋雷刃',icon:'◒',type:'自动回旋技能',max:5,desc:'释放往返电刃，飞出与回程分别命中精灵。'},
 {id:'vortex',name:'磁暴漩涡',icon:'◎',type:'自动控制技能',max:5,desc:'磁场牵引、减速并持续伤害敌人。'},
 {id:'shield',name:'雷神觉醒',icon:'⬡',type:'自动防护技能',max:5,desc:'周期唤起雷电护盾，同时电击靠近的敌人。'},
 {id:'power',name:'充电',icon:'◆',type:'被动模块',max:5,desc:'所有武器与技能伤害增加 20%。'},
 {id:'speed',name:'雷走',icon:'➶',type:'被动模块',max:5,desc:'移动速度提高 10%。'},
 {id:'vital',name:'强韧体魄',icon:'♡',type:'被动模块',max:5,desc:'生命上限增加 25，同时恢复 35 点生命。'},
 {id:'regen',name:'电能复苏',icon:'❧',type:'被动模块',max:5,desc:'每秒恢复 0.7 点生命。'},
 {id:'magnet',name:'电磁吸引',icon:'◎',type:'被动模块',max:5,desc:'经验拾取半径增加 45。'},
 {id:'crit',name:'精准锁定',icon:'◈',type:'被动模块',max:5,desc:'暴击概率增加 10%，暴击造成双倍伤害。'},
 {id:'armor',name:'合金装甲',icon:'⬡',type:'被动模块',max:5,desc:'受到的伤害减少 12%，最多减免 60%。'}
];
class Game{
 constructor(random=Math.random){this.random=random;this.reset()}
 reset(){this.p={x:0,y:0,hp:100,maxHp:100,xp:0,level:1,speed:170,inv:0,shield:0,dx:0,dy:1};this.time=0;this.castLabelCd=0;this.casts=[];this.castPose=0;this.kills=0;this.distance=0;this.enemies=[];this.enemyShots=[];this.hazards=[];this.fields=[];this.stage=0;this.shots=[];this.gems=[];this.fx=[];this.texts=[];this.visited=new Set();this.claimed=new Set();this.up={bolt:1};this.pending=0;this.dead=false;this.spawnClock=0;this.boltClock=.2;this.frostClock=3;this.novaCd=0;this.eliteClock=45;this.clocks={lightning:0,fire:0,petal:0,lance:0,beam:0,storm:0,familiar:0,blade:0,vortex:0,shield:0};this.combo=0;this.comboClock=0;this.bestCombo=0;this.totalShots=0;this.events=[];this.nextId=1;this.bestRadius=0;ElectricRay.reset(this)}
 need(){return 8+this.p.level*5+Math.floor(this.p.level*this.p.level*.55)}
 terrainAt(x,y){return terrain(x,y)}
 eligible(u){return this.stat(u.id)<u.max&&(u.id!=='boltEvolution'||this.stat('bolt')>=8)}
 stat(id){return this.up[id]||0}
 award(xp){this.p.xp+=xp;while(this.p.xp>=this.need()){this.p.xp-=this.need();this.p.level++;this.pending++;this.p.hp=Math.min(this.p.maxHp,this.p.hp+15);this.events.push('level')}}
 recommendation(pool=UPGRADES.filter(u=>this.eligible(u))){
 const urgent=this.p.hp/this.p.maxHp<.4;
 const order=urgent?['vital','shield','regen','lightning','multi','bolt','nova','beam']:['boltEvolution','lightning','multi','bolt','nova','beam','haste','shield','power','storm'];
 const score=u=>{const i=order.indexOf(u.id);return (i<0?10:100-i*7)-this.stat(u.id)*9+(u.id==='lightning'&&!this.stat(u.id)?30:0)};
 const best=[...pool].sort((a,b)=>score(b)-score(a))[0];
 if(!best)return null;
 const reason=urgent&&['vital','shield','regen'].includes(best.id)?'生命偏低，优先提升生存能力':!this.stat(best.id)?'补充新雷电招式，提高对怪群的压制':'强化当前主力，提升持续输出';
 return {...best,recommended:true,reason};
 }
 choices(){const pool=UPGRADES.filter(u=>this.eligible(u)),result=[];while(pool.length&&result.length<3){const i=Math.floor(this.random()*pool.length);result.push(pool.splice(i,1)[0])}const weapons=['bolt','boltEvolution','multi','orbit','nova','frost','lightning','fire','petal','lance','beam','storm','familiar','blade','vortex','shield'];if(result.length&&!result.some(u=>weapons.includes(u.id))){const weapon=pool.find(u=>weapons.includes(u.id));if(weapon)result[0]=weapon}if(!result.length)result.push({id:'heal',name:'电能补给',icon:'♡',type:'成长奖励',desc:'恢复全部生命，基础雷电伤害增加 10%。',max:Infinity});const best=this.recommendation(result);return best?[best,...result.filter(u=>u.id!==best.id)]:result}

 cast(id,action){this.casts.push({id,t:.24,action});this.castPose=.38;if(!this.castLabelCd){this.texts.push({x:this.p.x,y:this.p.y-62,t:.8,label:UPGRADES.find(u=>u.id===id)?.name||'雷电蓄能',color:'#fff4a3'});this.castLabelCd=.8}this.fx.push({kind:'charge',x:this.p.x,y:this.p.y,r:38,t:.24,max:.24,color:'#ffe769'});}

 upgrade(id){if(!this.pending)return false;const u=UPGRADES.find(u=>u.id===id);if(id!=='heal'&&(!u||!this.eligible(u)))return false;this.up[id]=this.stat(id)+1;if(id==='vital'){this.p.maxHp+=25;this.p.hp=Math.min(this.p.maxHp,this.p.hp+35)}if(id==='heal')this.p.hp=this.p.maxHp;if(this.clocks[id]!==undefined)this.clocks[id]=0;if(id==='nova')this.novaCd=0;if(id==='frost')this.frostClock=0;this.pending--;return true}
 nova(){if(!this.stat('nova')||this.novaCd>0||this.dead||this.pending)return false;const n=this.stat('nova');this.cast('nova',()=>this.burst(190+n*28,65+n*35,'#ffe769'));this.novaCd=Math.max(.9,3.4-n*.45)*Math.pow(.84,this.stat('haste'));this.events.push('nova');return true}
 burst(radius,damage,color,slow=false,x=this.p.x,y=this.p.y){this.fx.push({kind:'electric',x,y,r:radius,t:.5,max:.5,color});for(const e of this.enemies){if(e.hp>0&&Math.hypot(e.x-x,e.y-y)<radius){this.hit(e,damage);if(slow)e.slow=2.5;const d=Math.hypot(e.x-x,e.y-y)||1;e.x+=(e.x-x)/d*12;e.y+=(e.y-y)/d*12}}}
 hit(e,damage,feedback={}){if(e.hp<=0)return;const critical=this.random()<this.stat('crit')*.1;damage*=(critical?2:1)*(1+.2*this.stat('power'));e.hp-=damage;e.flash=feedback.electric?ElectricRay.CONFIG.hit.flash:.1;
 if(feedback.electric){e.shake=ElectricRay.CONFIG.hit.shake;const dx=e.x-feedback.originX,dy=e.y-feedback.originY,d=Math.hypot(dx,dy)||1,k=ElectricRay.CONFIG.hit.knockback*(e.elite?.4:1);e.x+=dx/d*k;e.y+=dy/d*k}
 const life=ElectricRay.CONFIG.hit.digitLife;this.texts.push({x:e.x,y:e.y-25,baseY:e.y-25,t:life,max:life,critical,damage:true,label:String(Math.round(damage)),color:critical?'#ffae52':'#fff0a5'});if(e.hp<=0){this.kills++;this.combo++;this.comboClock=2.8;this.bestCombo=Math.max(this.bestCombo,this.combo);if(feedback.electric)ElectricRay.kill(this,e);else this.fx.push({x:e.x,y:e.y,r:24,t:.22,max:.22,color:e.elite?'#ffd575':'#b6e29c'});this.gems.push({x:e.x,y:e.y,value:e.elite?55:e.type===2?7:4,kind:'xp',flash:ElectricRay.CONFIG.kill.gemFlash});if(e.elite||this.random()<.05)this.gems.push({x:e.x+12,y:e.y,value:20,kind:'heal'});this.events.push(e.elite?'elite':'kill')}}
 projectile(a,speed,damage,color,pierce){this.shots.push({x:this.p.x,y:this.p.y,vx:Math.cos(a)*speed,vy:Math.sin(a)*speed,t:1.7,damage,color,pierce,hits:new Set()});this.totalShots++}
 strength(){return {hp:1+this.time/100+(this.time/240)**2,attack:1+this.time/150+(this.time/360)**2}}
 hurt(damage){if(this.dead||this.p.inv>0)return false;const reduced=Math.max(1,damage*(1-.12*this.stat('armor'))),absorbed=Math.min(this.p.shield,reduced);this.p.shield-=absorbed;this.p.hp=Math.max(0,this.p.hp-(reduced-absorbed));this.p.inv=.55;this.events.push('hurt');if(!this.p.hp){this.dead=true;this.events.push('dead')}return true}
 spawn(elite=false,forcedType){if(this.enemies.length>=240)return;const a=this.random()*Math.PI*2,r=280+this.random()*160;
 const unlocked=3+(this.time>=30?1:0)+(this.time>=60?1:0)+(this.time>=90?1:0)+(this.time>=150?1:0)+(this.time>=210?1:0)+(this.time>=270?1:0)+(this.time>=360?1:0),type=forcedType??(elite?(this.time>=360?9:this.time>=270?8:this.time>=210?7:this.time>=150?6:this.time>=60?4:2):Math.floor(this.random()*unlocked));
 const hp=[28,23,75,50,95,130,170,220,320,550][type]*(elite?3:1),attack=[12,9,20,13,19,26,23,25,32,40][type]*(elite?1.5:1),scale=this.strength();
 this.enemies.push({id:this.nextId++,x:this.p.x+Math.cos(a)*r,y:this.p.y+Math.sin(a)*r,type,elite,baseHp:hp,baseAttack:attack,hp:hp*scale.hp,maxHp:hp*scale.hp,attack:attack*scale.attack,speed:[68,110,44,62,52,85,100,92,74,38][type]+Math.min(45,this.time/16),radius:elite?25:[14,12,19,15,17,20,18,21,26,32][type],slow:0,flash:0,orbitCd:0,skillCd:1+this.random()*2,windup:0,charge:0,aimX:0,aimY:0})
 }
 enemySkill(e,dt){e.skillCd-=dt;const p=this.p,d=Math.hypot(e.x-p.x,e.y-p.y);if(e.windup>0){e.windup=Math.max(0,e.windup-dt);if(!e.windup){if(e.type===5){const n=Math.hypot(e.aimX-e.x,e.aimY-e.y)||1;e.charge=.65;e.chargeX=(e.aimX-e.x)/n;e.chargeY=(e.aimY-e.y)/n}else if([4,7,9].includes(e.type)){const count=e.type===9?6:e.type===7?3:1;for(let i=0;i<count;i++){const a=i*Math.PI*2/count,r=i?e.type===9?115:65:0;this.hazards.push({x:e.aimX+Math.cos(a)*r,y:e.aimY+Math.sin(a)*r,r:e.type===9?58:e.type===7?42:e.elite?90:65,warning:e.type===9?1.1:.75,t:e.type===7?2.5:1.5,damage:e.attack,baseDamage:e.baseAttack,color:e.type===7?'#8bdced':e.type===9?'#e6b56d':null,slow:e.type===7})}}else{const angle=Math.atan2(e.aimY-e.y,e.aimX-e.x),count=e.type===8?7:e.type===6?5:e.elite?3:1;for(let i=0;i<count;i++){const a=angle+(i-(count-1)/2)*.19;this.enemyShots.push({x:e.x,y:e.y,vx:Math.cos(a)*190,vy:Math.sin(a)*190,t:4,damage:e.attack,baseDamage:e.baseAttack,color:e.type===8?'#ff965b':e.type===6?'#db9bff':'#badd67',radius:e.type===8?9:6})}}}return}
 if(e.skillCd<=0&&d<550&&[3,4,5,6,7,8,9].includes(e.type)){e.aimX=p.x;e.aimY=p.y;e.windup=e.type===5?.8:.6;e.skillCd=Math.max(1.2,3.8-this.time/180)+(e.type===4?1:0)}
 }
 update(dt,input={x:0,y:0}){
 if(this.dead||this.pending)return;dt=Math.min(.05,Math.max(0,dt));this.time+=dt;const p=this.p;const stage=this.time>=360?7:this.time>=270?6:this.time>=210?5:this.time>=150?4:this.time>=90?3:this.time>=60?2:this.time>=30?1:0;if(stage!==this.stage){this.stage=stage;this.events.push('stage')}const strength=this.strength();for(const e of this.enemies){if(e.baseHp){const next=e.baseHp*strength.hp;e.hp*=next/e.maxHp;e.maxHp=next;e.attack=e.baseAttack*strength.attack}}for(const b of [...this.enemyShots,...this.hazards])if(b.baseDamage)b.damage=b.baseDamage*strength.attack;
 ElectricRay.update(this,dt);
 this.castLabelCd=Math.max(0,this.castLabelCd-dt);this.castPose=Math.max(0,this.castPose-dt);const ready=[];this.casts=this.casts.filter(c=>{c.t-=dt;if(c.t<=0){ready.push(c);return false}return true});for(const c of ready)c.action();
 this.comboClock=Math.max(0,this.comboClock-dt);if(!this.comboClock)this.combo=0;p.inv=Math.max(0,p.inv-dt);this.novaCd=Math.max(0,this.novaCd-dt);p.hp=Math.min(p.maxHp,p.hp+this.stat('regen')*.7*dt);
 let nx=input.x||0,ny=input.y||0,n=Math.hypot(nx,ny);if(n>1){nx/=n;ny/=n}if(n){p.dx=nx/(Math.hypot(nx,ny)||1);p.dy=ny/(Math.hypot(nx,ny)||1)}p.chilled=Math.max(0,(p.chilled||0)-dt);const speed=p.speed*(1+this.stat('speed')*.1)*(p.chilled?.65:1);
 p.x+=nx*speed*dt;p.y+=ny*speed*dt;
 this.distance+=Math.hypot(nx,ny)*speed*dt;this.bestRadius=Math.max(this.bestRadius,Math.hypot(p.x,p.y));this.visited.add(Math.floor(p.x/500)+','+Math.floor(p.y/500));
 // Landmarks regenerate by coordinate; only collected landmarks need storage.
 const cx=Math.floor(p.x/500),cy=Math.floor(p.y/500);for(let y=cy-1;y<=cy+1;y++)for(let x=cx-1;x<=cx+1;x++){const key=x+','+y;if(this.claimed.has(key)||hash(x,y,91)>.26||(x===0&&y===0))continue;const lx=x*500+100+hash(x,y,92)*300,ly=y*500+100+hash(x,y,93)*300;if(Math.hypot(lx-p.x,ly-p.y)<42){this.claimed.add(key);this.award(15+Math.floor(this.time/30));p.hp=Math.min(p.maxHp,p.hp+15);this.events.push('shrine')}}
 this.spawnClock-=dt;if(this.spawnClock<=0){const count=this.time<.1?5:2+Math.floor(Math.min(10,this.time/35));for(let i=0;i<count;i++)this.spawn();this.spawnClock=Math.max(.35,1.35-this.time/420)}this.eliteClock-=dt;if(this.eliteClock<=0){this.spawn(true);this.eliteClock=40;this.events.push('elite-spawn')}
 const targets=this.enemies.filter(e=>e.hp>0&&Math.hypot(e.x-p.x,e.y-p.y)<620).sort((a,b)=>(a.x-p.x)**2+(a.y-p.y)**2-((b.x-p.x)**2+(b.y-p.y)**2));
 const haste=Math.pow(.84,this.stat('haste'));
 this.boltClock-=dt;if(this.boltClock<=0&&targets.length){ElectricRay.fire(this,targets);this.boltClock=ElectricRay.stage(this.stat('bolt')).interval*haste}
 if(this.stat('nova')&&targets.some(e=>Math.hypot(e.x-p.x,e.y-p.y)<190+this.stat('nova')*28))this.nova();
 this.frostClock-=dt;if(this.stat('frost')&&this.frostClock<=0&&targets.length){this.cast('frost',()=>this.burst(155+this.stat('frost')*24,25+this.stat('frost')*18,'#ffee85',true));this.frostClock=Math.max(.8,2.8-this.stat('frost')*.3)*haste}
 for(const id of Object.keys(this.clocks))this.clocks[id]-=dt;
 const lightning=this.stat('lightning');if(lightning&&this.clocks.lightning<=0&&targets.length){this.cast('lightning',()=>{let x=p.x,y=p.y;for(const e of targets.slice(0,3+lightning*2)){this.fx.push({x,y,x2:e.x,y2:e.y,r:0,t:.22,max:.22,color:'#fff18a',kind:'thunder'});this.hit(e,40+lightning*22);x=e.x;y=e.y}});this.clocks.lightning=Math.max(.3,1.3-lightning*.12)*haste}
 const fire=this.stat('fire');if(fire&&this.clocks.fire<=0&&targets.length){this.cast('fire',()=>{for(const e of targets.slice(0,1+fire)){this.fx.push({x:e.x-70,y:e.y-160,x2:e.x,y2:e.y,r:0,t:.3,max:.3,color:'#fff18a',kind:'thunder'});this.burst(65+fire*12,45+fire*22,'#ffe769',false,e.x,e.y)}});this.clocks.fire=Math.max(.6,2.1-fire*.2)*haste}
 const petal=this.stat('petal');if(petal&&this.clocks.petal<=0&&targets.length){const count=8+petal*4;for(let i=0;i<count;i++)this.projectile(this.time*.7+i*Math.PI*2/count,400,24+petal*16,'#ffe77c',3);this.clocks.petal=Math.max(.4,1.5-petal*.15)*haste}
 const lance=this.stat('lance');if(lance&&this.clocks.lance<=0&&targets.length){for(let i=0;i<1+lance;i++){const e=targets[i%targets.length];this.projectile(Math.atan2(e.y-p.y,e.x-p.x),820,55+lance*28,'#ffe77c',8)}this.clocks.lance=Math.max(.3,1.1-lance*.12)*haste}
 const beam=this.stat('beam');if(beam&&this.clocks.beam<=0&&targets.length){this.cast('beam',()=>{for(const target of targets.slice(0,1+Math.floor(beam/2))){const a=Math.atan2(target.y-p.y,target.x-p.x),dx=Math.cos(a),dy=Math.sin(a);this.fx.push({x:p.x,y:p.y,x2:p.x+dx*600,y2:p.y+dy*600,r:0,t:.35,max:.35,color:'#fff3ad',kind:'beam'});for(const e of targets){const x=e.x-p.x,y=e.y-p.y,along=x*dx+y*dy;if(along>=0&&along<600&&Math.abs(x*dy-y*dx)<e.radius+16)this.hit(e,65+beam*35)}}});this.clocks.beam=1.5*haste}
 const storm=this.stat('storm');if(storm&&this.clocks.storm<=0&&targets.length){const e=targets[0];this.fields.push({x:e.x,y:e.y,r:90+storm*14,t:2.5,tick:0,damage:18+storm*12});this.clocks.storm=2.2*haste}
 const familiar=this.stat('familiar');if(familiar&&this.clocks.familiar<=0&&targets.length){for(let i=0;i<1+Math.floor(familiar/2);i++){const e=targets[i%targets.length],a=Math.atan2(e.y-p.y,e.x-p.x);this.projectile(a,450,30+familiar*18,'#ffe77c',1);this.shots[this.shots.length-1].homing=true}this.clocks.familiar=.35*haste}
 const blade=this.stat('blade');if(blade&&this.clocks.blade<=0&&targets.length){for(let i=0;i<1+blade;i++){const e=targets[i%targets.length];this.projectile(Math.atan2(e.y-p.y,e.x-p.x)+(i%2?.15:-.15),360,35+blade*22,'#ffe77c',99);const b=this.shots[this.shots.length-1];b.returning=true;b.age=0;b.t=2.4}this.clocks.blade=1.8*haste}
 const vortex=this.stat('vortex');if(vortex&&this.clocks.vortex<=0&&targets.length){const e=targets[0];this.fields.push({x:e.x,y:e.y,r:100+vortex*18,t:3,tick:0,damage:12+vortex*12,kind:'vortex',pull:75+vortex*25});this.clocks.vortex=3.6*haste}
 const shield=this.stat('shield');if(shield&&this.clocks.shield<=0){p.shield=25+shield*20;this.burst(105+shield*18,35+shield*25,'#ffe77c');this.clocks.shield=6*haste;this.events.push('shield')}
 for(const f of this.fields){f.t-=dt;f.tick-=dt;if(f.kind==='vortex')for(const e of this.enemies){const d=Math.hypot(e.x-f.x,e.y-f.y);if(e.hp>0&&d<f.r&&d>5&&!e.charge){const pull=Math.min(d-5,f.pull*dt*(e.elite?.35:1));e.x+=(f.x-e.x)/d*pull;e.y+=(f.y-e.y)/d*pull;e.slow=Math.max(e.slow,.3)}}if(f.tick<=0){for(const e of this.enemies)if(e.hp>0&&Math.hypot(e.x-f.x,e.y-f.y)<f.r)this.hit(e,f.damage);f.tick=.25}}this.fields=this.fields.filter(f=>f.t>0).slice(-20);
 const orbit=this.stat('orbit');for(const e of this.enemies){if(e.hp<=0)continue;e.slow=Math.max(0,e.slow-dt);e.flash=Math.max(0,e.flash-dt);e.orbitCd=Math.max(0,e.orbitCd-dt);if(!e.paralyzed)this.enemySkill(e,dt);const dx=p.x-e.x,dy=p.y-e.y,d=Math.hypot(dx,dy);if(e.paralyzed){}else if(e.charge>0){e.charge=Math.max(0,e.charge-dt);e.x+=e.chargeX*420*dt;e.y+=e.chargeY*420*dt}else if(d&&!e.windup){e.x+=dx/d*e.speed*(e.slow? .4:1)*dt;e.y+=dy/d*e.speed*(e.slow? .4:1)*dt}if(orbit&&!e.orbitCd){for(let i=0;i<orbit+1;i++){const a=this.time*4+i*Math.PI*2/(orbit+1);if(Math.hypot(e.x-p.x-Math.cos(a)*68,e.y-p.y-Math.sin(a)*68)<e.radius+12){this.hit(e,22+orbit*14);e.orbitCd=.2;break}}}if(e.hp>0&&Math.hypot(e.x-p.x,e.y-p.y)<e.radius+13)this.hurt(e.attack??(e.elite?24:e.type===2?18:12));}
 for(const b of this.enemyShots){b.x+=b.vx*dt;b.y+=b.vy*dt;b.t-=dt;if(Math.hypot(b.x-p.x,b.y-p.y)<b.radius+12){this.hurt(b.damage);b.t=0}}this.enemyShots=this.enemyShots.filter(b=>b.t>0&&Math.hypot(b.x-p.x,b.y-p.y)<1000).slice(-320);
 for(const h of this.hazards){h.warning-=dt;if(h.warning<=0){h.t-=dt;if(Math.hypot(h.x-p.x,h.y-p.y)<h.r){this.hurt(h.damage);if(h.slow)p.chilled=1.2}}}this.hazards=this.hazards.filter(h=>h.t>0).slice(-50);
 for(const b of this.shots){if(b.returning){b.age+=dt;if(b.age>=.65){if(!b.reversed){b.hits.clear();b.reversed=true}const d=Math.hypot(p.x-b.x,p.y-b.y)||1;b.vx=(p.x-b.x)/d*440;b.vy=(p.y-b.y)/d*440;if(d<18)b.t=0}}if(b.homing){const target=targets.find(e=>e.hp>0&&!b.hits.has(e.id));if(target){const a=Math.atan2(target.y-b.y,target.x-b.x);b.vx=Math.cos(a)*450;b.vy=Math.sin(a)*450}}b.x+=b.vx*dt;b.y+=b.vy*dt;b.t-=dt;for(const e of this.enemies)if(e.hp>0&&!b.hits.has(e.id)&&Math.hypot(b.x-e.x,b.y-e.y)<e.radius+8){b.hits.add(e.id);this.hit(e,b.damage);if(b.pierce--<=0){b.t=0;break}}}
 const magnet=145+this.stat('magnet')*45;for(const g of this.gems){g.flash=Math.max(0,(g.flash||0)-dt);const d=Math.hypot(g.x-p.x,g.y-p.y);if(d<magnet&&d){g.x+=(p.x-g.x)/d*340*dt;g.y+=(p.y-g.y)/d*340*dt}if(d<20){if(g.kind==='heal')p.hp=Math.min(p.maxHp,p.hp+g.value);else this.award(g.value);g.collected=true}}
 this.enemies=this.enemies.filter(e=>e.hp>0&&Math.hypot(e.x-p.x,e.y-p.y)<1500);this.shots=this.shots.filter(b=>b.t>0).slice(-700);this.gems=this.gems.filter(g=>!g.collected&&Math.hypot(g.x-p.x,g.y-p.y)<1800).slice(-600);this.fx=this.fx.filter(f=>(f.t-=dt)>0).slice(-250);this.texts=this.texts.filter(f=>{if(!f.damage)f.y-=dt*20;return(f.t-=dt)>0}).slice(-120);
 }
}
root.Forest={Game,UPGRADES,hash,biome,terrain,ElectricRay};if(typeof module!=='undefined')module.exports=root.Forest;
})(typeof globalThis!=='undefined'?globalThis:this);
