/* Electric Ray: tunable mechanics and bounded effect data, independent of Canvas. */
(function(root){
'use strict';
const CONFIG={
 stages:{
  1:{width:1.4,damage:22,damageGrowth:.35,pierce:0,chains:0,beams:1,interval:.54,splitDamage:.75},
  3:{width:2.2,damage:22,damageGrowth:.25,pierce:1,chains:0,beams:1,interval:.48,splitDamage:.75},
  5:{width:2.6,damage:22,damageGrowth:.35,pierce:1,chains:2,chainRadius:150,chainDamage:.45,beams:1,interval:.48,splitDamage:.75},
  8:{width:3,damage:22,damageGrowth:.35,pierce:1,chains:2,chainRadius:170,chainDamage:.45,beams:2,crossOffset:9,beamDamage:.7,interval:.48,splitDamage:.75,traceLife:1,traceWidth:12,paralysis:.22}
 },
 visual:{rayLife:.13,afterimageLife:.2,jaggedStep:24,jaggedAmplitude:4,glow:10,tipRadius:2.5,core:'#fffef0',gold:'#ffdb52',blue:'#93baff',sparkLife:.16,chestLife:.15},
 hit:{flash:.065,shake:.09,shakePixels:2,knockback:5,hitstop:.035,hitstopCooldown:.3,digitLife:.65,digitHeight:16,critScale:1.45},
 kill:{skeletonLife:.075,life:.3,particles:7,particleSpeed:65,green:'#6db772',gemFlash:.32},
 water:{life:.5,radius:29,sampleStep:42,maxPerRay:2},
 evolution:{every:3,radius:150,damage:210,life:.18,exposure:.1,exposureAlpha:.13,ringRadius:35},
 budget:{rays:64,particles:180,corpses:36,ripples:24,traces:32,soft:24,hard:45,frameMs:24},
 audio:{life:.075,gain:.028,pitch:1600,pitchJitter:.18,minGap:.065}
};
function stage(level){const key=level>=8?8:level>=5?5:level>=3?3:1;return {...CONFIG.stages[key],level,key}}
function reset(g){g.rayState={rays:[],particles:[],corpses:[],ripples:[],traces:[],casts:0,chest:0,exposure:0,hitstop:0,stopCooldown:0,quality:1,frameMs:16,rippleCooldown:0}}
function trim(list,max){if(list.length>max)list.splice(0,list.length-max)}
function quality(g){const s=g.rayState,b=CONFIG.budget,load=s.rays.length+s.particles.length/8;return load>b.hard||s.frameMs>b.frameMs*1.5?.3:load>b.soft||s.frameMs>b.frameMs?.6:1}
function particles(g,x,y,count,color,speed=100,life=CONFIG.visual.sparkLife,delay=0){const s=g.rayState;for(let i=0;i<count;i++){const a=(i+.17)*Math.PI*2/Math.max(count,1)+g.time*7;s.particles.push({x,y,vx:Math.cos(a)*speed,vy:Math.sin(a)*speed,t:life,max:life,color,delay})}trim(s.particles,CONFIG.budget.particles)}
function segment(g,x,y,x2,y2,width,kind='ray'){
 const s=g.rayState,v=CONFIG.visual;s.quality=quality(g);
 s.rays.push({x,y,x2,y2,width,kind,t:v.rayLife+v.afterimageLife,max:v.rayLife+v.afterimageLife,seed:s.casts*17+s.rays.length,afterimage:s.quality>.4});trim(s.rays,CONFIG.budget.rays);
 if(s.quality>.4){const n=Math.max(1,Math.ceil(Math.hypot(x2-x,y2-y)/CONFIG.water.sampleStep));let count=0;for(let i=0;i<=n&&count<CONFIG.water.maxPerRay;i++){const u=i/n,wx=x+(x2-x)*u,wy=y+(y2-y)*u;if(g.terrainAt(wx,wy).water&&!s.ripples.some(r=>Math.hypot(r.x-wx,r.y-wy)<35)){s.ripples.push({x:wx,y:wy,t:CONFIG.water.life,max:CONFIG.water.life});count++}}trim(s.ripples,CONFIG.budget.ripples)}
}
function hit(g,e,damage,x,y){if(e.hp<=0)return;g.hit(e,damage,{electric:true,originX:x,originY:y});const s=g.rayState;if(s.stopCooldown<=0){s.hitstop=CONFIG.hit.hitstop;s.stopCooldown=CONFIG.hit.hitstopCooldown}if(s.quality>.4){particles(g,e.x,e.y-12,2,CONFIG.visual.gold);if(s.quality>.8)particles(g,e.x,e.y-12,1,CONFIG.visual.blue,80)}}
function kill(g,e){const s=g.rayState,k=CONFIG.kill;s.corpses.push({x:e.x,y:e.y,type:e.type,r:e.radius,t:k.life,max:k.life});trim(s.corpses,CONFIG.budget.corpses);particles(g,e.x,e.y-12,Math.max(2,Math.floor(k.particles*s.quality)),k.green,k.particleSpeed,k.life,k.skeletonLife)}
function fire(g,targets){const alive=targets.filter(e=>e.hp>0).sort((a,b)=>Math.hypot(a.x-g.p.x,a.y-g.p.y)-Math.hypot(b.x-g.p.x,b.y-g.p.y));if(!alive.length)return false;const s=g.rayState,p=g.p,c=stage(g.stat('bolt')),primary=alive[0],damage=c.damage*(1+c.damageGrowth*(c.level-1)+.1*g.stat('heal'));
 s.casts++;s.chest=CONFIG.visual.chestLife;s.quality=quality(g);g.events.push('ray');
 const count=c.beams+2*g.stat('multi'),allHit=new Set();
 for(let i=0;i<count;i++){
  const target=i<c.beams?primary:alive[(i-c.beams+1)%alive.length],aim=Math.atan2(target.y-p.y,target.x-p.x),dx=Math.cos(aim),dy=Math.sin(aim),offset=c.beams===2&&i<2?(i?1:-1)*c.crossOffset:0;
  const x=p.x-dy*offset,y=p.y+dx*offset,dist=Math.hypot(target.x-x,target.y-y),a=Math.atan2(target.y-y,target.x-x),vx=Math.cos(a),vy=Math.sin(a),range=620;
  const candidates=alive.filter(e=>{const ex=e.x-x,ey=e.y-y,t=ex*vx+ey*vy;return e.hp>0&&t>=0&&t<=range&&Math.abs(ex*vy-ey*vx)<=e.radius+c.width}).sort((a,b)=>(a.x-x)*vx+(a.y-y)*vy-((b.x-x)*vx+(b.y-y)*vy)).slice(0,1+c.pierce);
  let end=candidates.length?Math.min(range,Math.max(dist,...candidates.map(e=>(e.x-x)*vx+(e.y-y)*vy))+10):Math.min(range,dist+10);
  const x2=x+vx*end,y2=y+vy*end;segment(g,x,y,x2,y2,c.width);g.totalShots++;
  for(const e of candidates){allHit.add(e.id);hit(g,e,damage*(c.beamDamage||1)*(i>=c.beams?c.splitDamage:1),x,y)}
  if(c.chains&&candidates.length){const from=candidates[candidates.length-1];const chained=alive.filter(e=>e.hp>0&&!allHit.has(e.id)&&Math.hypot(e.x-from.x,e.y-from.y)<c.chainRadius).sort((a,b)=>Math.hypot(a.x-from.x,a.y-from.y)-Math.hypot(b.x-from.x,b.y-from.y)).slice(0,c.chains);for(const e of chained){allHit.add(e.id);segment(g,from.x,from.y,e.x,e.y,c.width*.65,'chain');hit(g,e,damage*c.chainDamage,from.x,from.y)}}
  if(c.traceLife){s.traces.push({x,y,x2,y2,t:c.traceLife,max:c.traceLife,width:c.traceWidth,paralysis:c.paralysis,affected:new Set()});trim(s.traces,CONFIG.budget.traces)}
 }
 if(g.stat('boltEvolution')&&s.casts%CONFIG.evolution.every===0){const q=CONFIG.evolution,x=primary.x,y=primary.y;s.rays.push({x,y:y-230,x2:x,y2:y,width:8,kind:'strike',t:q.life,max:q.life,seed:s.casts,afterimage:false});trim(s.rays,CONFIG.budget.rays);s.exposure=q.exposure;particles(g,x,y,Math.floor(9*s.quality),CONFIG.visual.gold,140,.22);for(const e of g.enemies)if(e.hp>0&&Math.hypot(e.x-x,e.y-y)<q.radius)hit(g,e,q.damage,x,y);s.ripples.push({x,y,t:q.life,max:q.life,thunder:true});trim(s.ripples,CONFIG.budget.ripples);g.events.push('ray-strike')}
 return true;
}
function update(g,dt){const s=g.rayState;for(const k of ['chest','exposure','stopCooldown'])s[k]=Math.max(0,s[k]-dt);
 for(const k of ['rays','corpses','ripples','traces'])s[k]=s[k].filter(v=>(v.t-=dt)>0);
 for(const p of s.particles){if(p.delay>0){p.delay-=dt;continue}p.x+=p.vx*dt;p.y+=p.vy*dt;p.t-=dt} s.particles=s.particles.filter(p=>p.t>0);
 for(const e of g.enemies){e.shake=Math.max(0,(e.shake||0)-dt);e.paralyzed=Math.max(0,(e.paralyzed||0)-dt);if(e.hp<=0)continue;for(const t of s.traces){const dx=t.x2-t.x,dy=t.y2-t.y,length2=dx*dx+dy*dy;if(!length2)continue;const u=Math.max(0,Math.min(1,((e.x-t.x)*dx+(e.y-t.y)*dy)/length2));if(!t.affected.has(e.id)&&Math.hypot(e.x-t.x-u*dx,e.y-t.y-u*dy)<e.radius+t.width){e.paralyzed=t.paralysis;t.affected.add(e.id)}}}
}
const api={CONFIG,stage,reset,fire,update,kill,particles};root.ElectricRay=api;if(typeof module!=='undefined')module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:this);
