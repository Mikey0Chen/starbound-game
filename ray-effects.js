/* Canvas-only presentation. Attack layers stay below enemies, bars and gems. */
(function(root){
'use strict';
const C=()=>root.ElectricRay.CONFIG;
function path(ctx,r){if(!r.points){const v=C().visual,dx=r.x2-r.x,dy=r.y2-r.y,len=Math.hypot(dx,dy)||1,n=Math.max(3,Math.ceil(len/v.jaggedStep));r.points=[];for(let i=0;i<=n;i++){const u=i/n,offset=i===0||i===n?0:Math.sin(i*8.3+r.seed)*v.jaggedAmplitude;r.points.push([r.x+dx*u-dy/len*offset,r.y+dy*u+dx/len*offset-15])}}ctx.beginPath();r.points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y))}
function ground(ctx,g){const s=g.rayState;ctx.save();for(const r of s.ripples){const u=1-r.t/r.max;ctx.globalAlpha=(1-u)*.4;ctx.strokeStyle=r.thunder?C().visual.gold:C().visual.blue;ctx.lineWidth=1.5;ctx.beginPath();ctx.ellipse(r.x,r.y,(r.thunder?C().evolution.radius:C().water.radius)*(.25+u), (r.thunder?C().evolution.radius:C().water.radius)*(.25+u)*.5,0,0,Math.PI*2);ctx.stroke()}
 for(const t of s.traces){ctx.globalAlpha=t.t/t.max*.32;ctx.strokeStyle='#dcb85b';ctx.lineWidth=2;ctx.setLineDash([3,9]);ctx.beginPath();ctx.moveTo(t.x,t.y);ctx.lineTo(t.x2,t.y2);ctx.stroke()}ctx.setLineDash([]);
 if(g.stat('boltEvolution')){ctx.globalAlpha=.65;ctx.strokeStyle=C().visual.gold;ctx.lineWidth=1.4;const r=C().evolution.ringRadius;ctx.beginPath();for(let i=0;i<=48;i++){const a=i*Math.PI/24,d=r+Math.sin(i*7+g.time*15)*2;const x=g.p.x+Math.cos(a)*d,y=g.p.y-12+Math.sin(a)*d*.7;i?ctx.lineTo(x,y):ctx.moveTo(x,y)}ctx.stroke()}
 ctx.restore();
}
function attacks(ctx,g){const s=g.rayState,v=C().visual;ctx.save();ctx.lineJoin='round';ctx.lineCap='round';
 for(const r of s.rays){const age=r.max-r.t,life=r.kind==='strike'?C().evolution.life:v.rayLife,live=age<life;
  if(!live&&!r.afterimage)continue;
  path(ctx,r);
  if(live){ctx.globalAlpha=Math.min(1,r.t/life);ctx.strokeStyle=v.gold;ctx.lineWidth=r.width+3;ctx.shadowColor=v.gold;ctx.shadowBlur=s.quality>.6?v.glow:0;ctx.stroke();ctx.shadowBlur=0;ctx.strokeStyle=v.core;ctx.lineWidth=r.width;ctx.stroke();ctx.fillStyle=v.core;ctx.beginPath();ctx.arc(r.x2,r.y2-15,v.tipRadius*(r.kind==='strike'?1.7:1),0,Math.PI*2);ctx.fill();
   if(s.quality>.8){ctx.strokeStyle=v.blue;ctx.lineWidth=1;for(let i=2;i<r.points.length-1;i+=5){const [x,y]=r.points[i];ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+3,y-5);ctx.lineTo(x+6,y-3);ctx.stroke()}}
  }else{ctx.globalAlpha=Math.max(0,r.t/v.afterimageLife)*.19;ctx.strokeStyle=v.blue;ctx.lineWidth=r.width+1;ctx.stroke()}
 }
 for(const c of s.corpses){const age=c.max-c.t;if(age>C().kill.skeletonLife)continue;ctx.globalAlpha=1-age/C().kill.skeletonLife;const r=c.r;ctx.save();ctx.translate(c.x,c.y-15);ctx.strokeStyle='#fcffdf';ctx.lineWidth=2;ctx.fillStyle='#243247';ctx.beginPath();ctx.ellipse(0,-r*.5,r*.35,r*.32,0,0,Math.PI*2);ctx.fill();ctx.stroke();ctx.beginPath();ctx.moveTo(0,-r*.2);ctx.lineTo(0,r*.6);for(const side of [-1,1]){ctx.moveTo(0,0);ctx.lineTo(side*r*.5,r*.2);ctx.moveTo(0,r*.5);ctx.lineTo(side*r*.5,r*.9)}for(let i=0;i<3;i++){ctx.moveTo(-r*.25,i*3);ctx.lineTo(r*.25,i*3)}ctx.stroke();ctx.restore()}
 for(const p of s.particles){if(p.delay>0)continue;ctx.globalAlpha=p.t/p.max;ctx.strokeStyle=p.color;ctx.lineWidth=p.color===C().kill.green?2.5:1.3;ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(p.x-p.vx*.025,p.y-p.vy*.025);ctx.stroke()}
 ctx.restore();
}
function chest(ctx,g){const s=g.rayState;if(!s.chest)return;const u=s.chest/C().visual.chestLife;ctx.save();ctx.globalAlpha=u;ctx.strokeStyle=C().visual.core;ctx.lineWidth=2;ctx.shadowColor=C().visual.gold;ctx.shadowBlur=8;ctx.beginPath();ctx.moveTo(-2,-30);ctx.lineTo(2,-29);ctx.lineTo(-2,-25);ctx.lineTo(2,-25);ctx.lineTo(-2,-20);ctx.stroke();ctx.restore()}
function numbers(ctx,g){ctx.save();ctx.textAlign='center';for(const t of g.texts){ctx.globalAlpha=Math.min(1,t.t*5);ctx.fillStyle=t.color;if(t.damage){const u=1-t.t/t.max,size=11*(t.critical?C().hit.critScale:1);ctx.font=`${t.critical?'bold':'normal'} ${size}px monospace`;ctx.strokeStyle='#283245';ctx.lineWidth=2;const y=t.baseY-4*C().hit.digitHeight*u*(1-u);ctx.strokeText(t.label,t.x,y);ctx.fillText(t.label,t.x,y)}else{ctx.font='bold 11px monospace';ctx.fillText(t.label,t.x,t.y)}}ctx.restore()}
function gems(ctx,g){ctx.save();for(const gem of g.gems){const xp=gem.kind==='xp';if(gem.flash>0){ctx.globalAlpha=gem.flash/C().kill.gemFlash;ctx.strokeStyle='#d6aaff';ctx.lineWidth=1;ctx.beginPath();ctx.arc(gem.x,gem.y,7+(1-ctx.globalAlpha)*7,0,Math.PI*2);ctx.stroke();ctx.globalAlpha=1}ctx.save();ctx.translate(gem.x,gem.y);ctx.rotate(Math.PI/4);ctx.fillStyle=xp?'#b87fea':'#dd9588';ctx.strokeStyle=xp?'#503074':'#743d39';ctx.lineWidth=1;ctx.fillRect(-4,-4,8,8);ctx.strokeRect(-4,-4,8,8);ctx.restore();ctx.fillStyle='#f9edff';ctx.fillRect(gem.x-2,gem.y-3,2,2)}ctx.restore()}
function exposure(ctx,g,w,h){if(!g.rayState.exposure)return;ctx.save();ctx.globalAlpha=C().evolution.exposureAlpha*g.rayState.exposure/C().evolution.exposure;ctx.fillStyle='#fff9d9';ctx.fillRect(0,0,w,h);ctx.restore()}
root.RayEffects={ground,attacks,chest,numbers,gems,exposure};
})(globalThis);
