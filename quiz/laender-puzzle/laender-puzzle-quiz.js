(()=>{
const $=s=>document.querySelector(s),N=puzzleLaender,codes=Object.keys(N),FONT='Inter,system-ui,sans-serif',RAD=Math.PI/180;
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const REG={eu:{l:'Europa',b:[-25,34,50,72],g:['eu']},as:{l:'Asien & Ozeanien',b:[25,-11,150,62],g:['as']},af:{l:'Afrika',b:[-20,-36,55,38],g:['af']},na:{l:'Nord- & Mittelamerika',b:[-170,6,-50,75],g:['na']},sa:{l:'Südamerika',b:[-84,-56,-33,14],g:['sa']},all:{l:'Welt',b:[-170,-58,180,80],g:['eu','as','af','na','sa']}};
const DIFF={easy:{n:6,snap:true,ctx:true,outline:true,rot:false,min:.035,h:'6 Länder. Nachbarn sind sichtbar, die Lücken sind umrandet und Teile rasten ein.'},med:{n:8,snap:false,ctx:true,outline:false,rot:false,min:.025,h:'8 Länder. Nachbarn sind sichtbar, aber ohne Umrandung der Lücken und ohne Einrasten.'},hard:{n:10,snap:false,ctx:false,outline:false,rot:true,min:.015,h:'10 Länder auf leerer Karte, die Teile sind verdreht (Mausrad, Q/E oder Drehen-Knöpfe).'}};
const cfg={region:'eu',diff:'med',puzzles:3};

/* ---------- Setup ---------- */
const regBox=$('#regs');
Object.entries(REG).forEach(([k,r])=>{const b=document.createElement('button');b.type='button';b.className='chip';b.dataset.k=k;b.textContent=r.l;b.onclick=()=>{cfg.region=k;sync()};regBox.append(b)});
document.querySelectorAll('#setup .seg').forEach(s=>s.onclick=e=>{const b=e.target.closest('button');if(!b)return;const k=s.dataset.k;cfg[k]=k==='puzzles'?+b.dataset.v:b.dataset.v;sync()});
const poolOf=()=>{const R=REG[cfg.region],D=DIFF[cfg.diff],K=kOf(R.b),rs=Math.max((R.b[2]-R.b[0])*K,R.b[3]-R.b[1]);
 return codes.filter(cc=>{const o=N[cc];if(!o.p||o.w||!R.g.includes(o.g))return false;const b=GEO[cc].b,f=Math.max((b[2]-b[0])*K,b[3]-b[1])/rs,cx=(b[0]+b[2])/2,cy=(b[1]+b[3])/2;return f>=D.min&&f<=.55&&cx>=R.b[0]&&cx<=R.b[2]&&cy>=R.b[1]&&cy<=R.b[3]})};
function sync(){
 regBox.querySelectorAll('.chip').forEach(b=>b.classList.toggle('on',b.dataset.k===cfg.region));
 document.querySelectorAll('#setup .seg').forEach(s=>s.querySelectorAll('button').forEach(b=>b.classList.toggle('on',String(cfg[s.dataset.k])===b.dataset.v)));
 $('#dh').textContent=DIFF[cfg.diff].h;const n=poolOf().length;$('#ph').textContent=n+' passende Länder in dieser Region'+(n<DIFF[cfg.diff].n?' – es werden nur '+n+' Teile pro Puzzle verwendet.':'.');$('#go').disabled=n<3;
}

/* ---------- Geometrie ---------- */
const GEO={};
const plist=sh=>sh?(sh.type==='Polygon'?[sh.coordinates]:sh.coordinates):[];
codes.forEach(cc=>{const o=N[cc],core=plist(o.s),extra=plist(o.x);let b=[1e9,1e9,-1e9,-1e9],a=[1e9,1e9,-1e9,-1e9];
 const grow=(bb,x,y)=>{if(x<bb[0])bb[0]=x;if(y<bb[1])bb[1]=y;if(x>bb[2])bb[2]=x;if(y>bb[3])bb[3]=y};
 core.forEach(p=>p[0].forEach(([x,y])=>{grow(b,x,y);grow(a,x,y)}));extra.forEach(p=>p[0].forEach(([x,y])=>grow(a,x,y)));GEO[cc]={core,extra,b,all:a}});
const kOf=b=>Math.max(.45,Math.cos(clamp((b[1]+b[3])/2,-60,60)*RAD));
const LPC={};
function LP(cc,K){const key=K+'|'+cc;if(LPC[key])return LPC[key];const g=GEO[cc],ax=(g.b[0]+g.b[2])/2*K,ay=(g.b[1]+g.b[3])/2;
 const ov=g.all[2]>180,mk=(polys,dup)=>{if(!polys.length)return null;const p=new Path2D();polys.forEach(pl=>pl.forEach(r=>{r.forEach(([x,y],i)=>i?p.lineTo(x*K-ax,y-ay):p.moveTo(x*K-ax,y-ay));p.closePath();
  if(dup&&ov){r.forEach(([x,y],i)=>i?p.lineTo((x-360)*K-ax,y-ay):p.moveTo((x-360)*K-ax,y-ay));p.closePath()}}));return p};
 let rad=0;g.core.forEach(p=>p[0].forEach(([x,y])=>{rad=Math.max(rad,Math.hypot(x*K-ax,y-ay))}));
 return LPC[key]={core:mk(g.core,true),extra:mk(g.extra,true),ax,ay,rad,w:(g.b[2]-g.b[0])*K,h:g.b[3]-g.b[1]}}

/* ---------- Spielzustand ---------- */
const cv=$('#cv'),ctx=cv.getContext('2d'),wrap=$('#mapwrap'),tray=$('#tray');
let P=null,hist=[],pzIdx=0,dpr=1,V={s:1,ox:0,oy:0,K:.7},drag=null,anim=null,ghost=null;
$('#go').onclick=()=>{hist=[];pzIdx=0;show('game');newPuzzle()};
$('#back').onclick=()=>show('setup');$('#tosetup').onclick=()=>show('setup');$('#again').onclick=()=>$('#go').click();
const show=id=>{['setup','game','result'].forEach(s=>$('#'+s).hidden=s!==id);if(id==='game')resize()};
const colorOf=i=>`hsla(${(i*53+160)%360},42%,52%,.62)`;
function newPuzzle(){
 anim=null;const R=REG[cfg.region],D=DIFF[cfg.diff],K=kOf(R.b);V.K=K;
 const pool=poolOf().sort(()=>Math.random()-.5).slice(0,D.n);
 P={R,D,K,done:false,sel:-1,pieces:pool.map((cc,i)=>({cc,i,placed:false,hidden:false,X:0,Y:0,rot:D.rot?(Math.random()<.5?-1:1)*(40+Math.random()*140)*RAD:0,locked:false,res:null}))};
 const b=R.b,diagKm=Math.hypot((b[2]-b[0])*K,b[3]-b[1])*111.19;P.tol=.05*diagKm;P.snap=.035*diagKm;P.z=[];
 $('#ttl').textContent='Puzzle '+(pzIdx+1)+' / '+cfg.puzzles;$('#sub').textContent=R.l+' · '+{easy:'Leicht',med:'Mittel',hard:'Schwer'}[cfg.diff];
 $('#rn').textContent='Puzzle '+(pzIdx+1)+' / '+cfg.puzzles;$('#pb').style.width=pzIdx/cfg.puzzles*100+'%';
 $('#avg').textContent=hist.length?Math.round(hist.reduce((a,h)=>a+h.avg,0)/hist.length)+' %':'–';
 $('#fb').hidden=true;$('#chk').hidden=false;$('#hintTxt').textContent=D.rot?'Mausrad/Q/E dreht das Teil':'Teile aus dem Fach auf die Karte ziehen';
 ['rl','rr'].forEach(id=>$('#'+id).style.display=D.rot?'':'none');
 buildTray();resize();ui();
}
function buildTray(){
 tray.innerHTML='';
 P.pieces.forEach(p=>{const d=document.createElement('div');d.className='tp';const c=document.createElement('canvas');c.width=c.height=128;const t=document.createElement('span');t.textContent=N[p.cc].n;d.append(c,t);p.el=d;p.tc=c;
  d.addEventListener('pointerdown',e=>{e.preventDefault();if(P.done)return;if(p.placed&&!p.hidden){select(p.i);return startDrag(p,e,'tray-placed')}startDrag(p,e,'tray')});tray.append(d)});
 P.pieces.forEach(drawThumb);
}
function drawThumb(p){
 const c=p.tc.getContext('2d'),l=LP(p.cc,P.K),s=104/Math.max(l.rad*2,.001);c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,128,128);
 c.translate(64,64);c.rotate(p.rot);c.scale(s,-s);c.fillStyle=colorOf(p.i);c.fill(l.core,'evenodd');c.lineWidth=1.4/s;c.strokeStyle=getComputedStyle(document.documentElement).getPropertyValue('--edge');c.stroke(l.core);
}
function ui(){
 P.pieces.forEach(p=>{p.el.classList.toggle('used',p.placed);p.el.classList.toggle('sel',p.i===P.sel)});
 const left=P.pieces.filter(p=>!p.placed).length;$('#chk').textContent=left?'Prüfen ('+left+' im Fach)':'Prüfen';
 $('#rl').disabled=$('#rr').disabled=P.sel<0||P.done;$('#rs').disabled=P.done;draw();
}
function select(i){P.sel=i;ui()}
$('#rs').onclick=()=>{P.pieces.forEach(p=>{p.placed=false;p.locked=false});P.z=[];ui()};
const rot=d=>{const p=P.pieces[P.sel];if(!p||P.done||!P.D.rot)return;p.rot+=d*RAD;p.locked=false;drawThumb(p);if(ghost&&drag&&drag.p===p)drawGhost();ui()};
$('#rl').onclick=()=>rot(-15);$('#rr').onclick=()=>rot(15);
document.addEventListener('keydown',e=>{if($('#game').hidden||!P)return;if(e.key==='q'||e.key==='Q')rot(-15);else if(e.key==='e'||e.key==='E')rot(15)});
window.addEventListener('wheel',e=>{if(drag&&P.D.rot){e.preventDefault();rot(e.deltaY>0?15:-15)}},{passive:false});

/* ---------- Ziehen ---------- */
function mapRect(){return cv.getBoundingClientRect()}
function startDrag(p,e,from){
 const r=mapRect();drag={p,from,x0:e.clientX,y0:e.clientY,moved:0,id:e.pointerId};
 if(from!=='tray')p.hidden=true;
 P.sel=p.i;makeGhost(p);moveGhost(e.clientX,e.clientY);
 window.addEventListener('pointermove',onMove);window.addEventListener('pointerup',onUp);window.addEventListener('pointercancel',onUp);ui();
}
function makeGhost(p){const l=LP(p.cc,P.K),R=Math.ceil(l.rad*V.s)+6,sz=Math.min(1200,R*2);ghost=document.createElement('canvas');ghost.className='ghostpc';ghost.width=Math.ceil(sz*dpr);ghost.height=Math.ceil(sz*dpr);ghost.style.width=sz+'px';ghost.style.height=sz+'px';ghost._r=sz/2;document.body.append(ghost);drawGhost()}
function drawGhost(){
 if(!ghost||!drag)return;const p=drag.p,l=LP(p.cc,P.K),c=ghost.getContext('2d');c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,ghost.width,ghost.height);
 c.translate(ghost.width/2,ghost.height/2);c.rotate(p.rot);c.scale(V.s*dpr,-V.s*dpr);c.fillStyle=colorOf(p.i);c.fill(l.core,'evenodd');c.lineWidth=2/V.s;c.strokeStyle=getComputedStyle(document.documentElement).getPropertyValue('--accent');c.stroke(l.core);
}
function moveGhost(x,y){if(ghost){ghost.style.left=x-ghost._r+'px';ghost.style.top=y-ghost._r+'px'}}
function onMove(e){if(!drag||e.pointerId!==drag.id)return;drag.moved=Math.max(drag.moved,Math.hypot(e.clientX-drag.x0,e.clientY-drag.y0));moveGhost(e.clientX,e.clientY)}
function onUp(e){
 if(!drag||e.pointerId!==drag.id)return;window.removeEventListener('pointermove',onMove);window.removeEventListener('pointerup',onUp);window.removeEventListener('pointercancel',onUp);
 const p=drag.p,r=mapRect(),inside=e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom&&e.type==='pointerup';
 const click=drag.moved<5,from=drag.from;drag=null;if(ghost){ghost.remove();ghost=null}p.hidden=false;
 if(click){ui();return}   // nur auswählen
 if(inside){const mx=e.clientX-r.left,my=e.clientY-r.top;p.X=(mx-V.ox)/V.s;p.Y=(V.oy-my)/V.s;p.placed=true;p.locked=false;
  if(P.D.snap){const l=LP(p.cc,P.K),dx=p.X-l.ax,dy=p.Y-l.ay;if(Math.hypot(dx,dy)*111.19<P.snap){p.X=l.ax;p.Y=l.ay;p.locked=true}}
  P.z=P.z.filter(i=>i!==p.i);P.z.push(p.i)}
 else{p.placed=false;p.locked=false;P.z=P.z.filter(i=>i!==p.i)}
 ui();
}
cv.addEventListener('pointerdown',e=>{if(P.done)return;e.preventDefault();const r=mapRect(),mx=e.clientX-r.left,my=e.clientY-r.top;
 for(let k=P.z.length-1;k>=0;k--){const p=P.pieces[P.z[k]];if(!p.placed||p.hidden)continue;const l=LP(p.cc,P.K);
  ctx.save();ctx.setTransform(dpr,0,0,dpr,(V.ox+p.X*V.s)*dpr,(V.oy-p.Y*V.s)*dpr);ctx.rotate(p.rot);ctx.scale(V.s*dpr,-V.s*dpr);const hit=ctx.isPointInPath(l.core,mx*dpr,my*dpr,'evenodd');ctx.restore();
  if(hit){startDrag(p,e,'map');return}}
});

/* ---------- Zeichnen ---------- */
function resize(){const w=cv.clientWidth,h=cv.clientHeight;if(!w||!P)return;dpr=window.devicePixelRatio||1;cv.width=w*dpr;cv.height=h*dpr;
 const b=P.R.b,K=P.K,pad=12,s=Math.min((w-2*pad)/((b[2]-b[0])*K),(h-2*pad)/(b[3]-b[1]));V.s=s;V.ox=w/2-((b[0]+b[2])/2*K)*s;V.oy=h/2+((b[1]+b[3])/2)*s;draw()}
new ResizeObserver(resize).observe(wrap);
function drawPiece(c,p,x,y,rt,fill,stroke,lw){const l=LP(p.cc,P.K);c.save();c.setTransform(dpr,0,0,dpr,x*dpr,y*dpr);c.rotate(rt);c.scale(V.s*dpr,-V.s*dpr);
 if(fill){c.fillStyle=fill;c.fill(l.core,'evenodd')}if(stroke){c.lineWidth=lw/V.s;c.strokeStyle=stroke;c.lineJoin='round';c.stroke(l.core)}c.restore()}
function draw(){
 if(!P)return;const W=cv.clientWidth,H=cv.clientHeight;if(!W)return;
 const cs=getComputedStyle(document.documentElement),v=n=>cs.getPropertyValue(n).trim();
 ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,W,H);const{s,ox,oy}=V,K=P.K,b=P.R.b;
 const scr=(X,Y)=>[ox+X*s,oy-Y*s];
 if(!P.D.ctx){ // Gradnetz
  ctx.strokeStyle=v('--grid');ctx.lineWidth=1;const st=(b[2]-b[0])>150?30:(b[2]-b[0])>70?10:5;ctx.beginPath();
  for(let lo=Math.ceil(b[0]/st)*st;lo<=b[2];lo+=st){const[x]=scr(lo*K,0);ctx.moveTo(x,0);ctx.lineTo(x,H)}
  for(let la=Math.ceil(b[1]/st)*st;la<=b[3];la+=st){const[,y]=scr(0,la);ctx.moveTo(0,y);ctx.lineTo(W,y)}ctx.stroke()}
 const pcs=new Set(P.pieces.map(p=>p.cc));
 if(P.D.ctx)for(const cc of codes){const g=GEO[cc].all;if(g[2]<b[0]-5||g[0]>b[2]+5||g[3]<b[1]-5||g[1]>b[3]+5)continue;const l=LP(cc,K),[x,y]=scr(l.ax,l.ay);
  ctx.save();ctx.setTransform(dpr*s,0,0,-dpr*s,dpr*x,dpr*y);ctx.lineJoin='round';ctx.fillStyle=v('--land');ctx.strokeStyle=v('--edge');ctx.lineWidth=.8/s;
  if(!pcs.has(cc)&&l.core){ctx.fill(l.core,'evenodd');ctx.stroke(l.core)}if(l.extra){ctx.fill(l.extra,'evenodd');ctx.stroke(l.extra)}ctx.restore()}
 if(P.D.outline&&!P.done)P.pieces.forEach(p=>{const l=LP(p.cc,K),[x,y]=scr(l.ax,l.ay);ctx.save();ctx.setLineDash([5,5]);drawPiece(ctx,p,x,y,0,null,v('--muted'),1.1);ctx.restore()});
 const order=[...P.z];if(P.done)P.pieces.forEach(p=>{if(!order.includes(p.i))order.push(p.i)});
 const boxes=[];
 order.forEach(i=>{const p=P.pieces[i];if(p.hidden||(!p.placed&&!P.done))return;const l=LP(p.cc,K);let X=p.X,Y=p.Y,rt=p.rot;
  if(anim){const t=anim.t,e=1-Math.pow(1-t,3),fx=p.placed?p.X:anim.cx,fy=p.placed?p.Y:anim.cy;X=fx+(l.ax-fx)*e;Y=fy+(l.ay-fy)*e;rt=p.rot*(1-e)}
  else if(P.done){X=l.ax;Y=l.ay;rt=0}
  const[x,y]=scr(X,Y);drawPiece(ctx,p,x,y,rt,colorOf(i),p.i===P.sel&&!P.done?v('--accent'):p.locked?v('--good'):v('--text'),p.i===P.sel&&!P.done?2.4:1.3);
  ctx.font='600 11.5px '+FONT;const t=N[p.cc].n,w=ctx.measureText(t).width,lx=x-w/2,ly=y+4,bx=[lx-2,ly-11,lx+w+2,ly+4];
  if(!boxes.some(q=>bx[0]<q[2]&&bx[2]>q[0]&&bx[1]<q[3]&&bx[3]>q[1])){boxes.push(bx);ctx.lineWidth=3;ctx.lineJoin='round';ctx.strokeStyle=v('--sea');ctx.strokeText(t,lx,ly);ctx.fillStyle=v('--text');ctx.fillText(t,lx,ly)}
  if(P.done&&!anim&&p.res){const[tx,ty]=scr(l.ax,l.ay),lab=p.res.pct+' %';ctx.font='700 12px '+FONT;const w2=ctx.measureText(lab).width;ctx.fillStyle=v('--surface');ctx.strokeStyle=v('--line');ctx.lineWidth=1;
   const rx=tx-w2/2-6,ry=ty-26;ctx.beginPath();ctx.roundRect?ctx.roundRect(rx,ry,w2+12,20,8):ctx.rect(rx,ry,w2+12,20);ctx.fill();ctx.stroke();ctx.fillStyle=p.res.pct>=85?v('--good'):p.res.pct>=55?'#c99a2e':v('--bad');ctx.fillText(lab,tx-w2/2,ry+14)}
 });
 if(P.done&&!anim)P.pieces.forEach(p=>{if(p.res&&p.res.line){const l=LP(p.cc,K),[x0,y0]=scr(p.res.fx,p.res.fy),[x1,y1]=scr(l.ax,l.ay);ctx.setLineDash([4,4]);ctx.strokeStyle=v('--bad');ctx.lineWidth=1.2;ctx.beginPath();ctx.moveTo(x0,y0);ctx.lineTo(x1,y1);ctx.stroke();ctx.setLineDash([])}});
}

/* ---------- Prüfen ---------- */
const tier=p=>p>=85?'g':p>=55?'m':'b';
$('#chk').onclick=check;
function check(){
 if(P.done)return;P.done=true;P.sel=-1;let sum=0;const W=cv.clientWidth,H=cv.clientHeight;
 P.pieces.forEach(p=>{const l=LP(p.cc,P.K);let pct=0,km=null,dr=0;
  if(p.placed){km=Math.hypot(p.X-l.ax,p.Y-l.ay)*111.19;pct=100*Math.exp(-Math.pow(km/P.tol,1.3));
   if(P.D.rot){const d=Math.abs(((p.rot/RAD)%360+540)%360-180);dr=d;pct*=.3+.7*Math.exp(-Math.pow(d/30,1.3))}}
  p.res={pct:Math.round(pct),km,dr,fx:p.X,fy:p.Y,line:p.placed&&km>P.snap*.6};sum+=p.res.pct});
 const avg=Math.round(sum/P.pieces.length);
 P.pieces.forEach(p=>hist.push({cc:p.cc,pct:p.res.pct,km:p.res.km,placed:p.placed}));
 hist.push({avg,pz:pzIdx+1,reg:P.R.l,diff:cfg.diff,sum:true});
 $('#chk').hidden=true;$('#fb').hidden=false;
 const el=$('#pct');el.className='pct '+tier(avg);const t0=performance.now();(function f(now){const q=clamp((now-t0)/700,0,1);el.innerHTML=Math.round(avg*(1-Math.pow(1-q,3)))+'<small> %</small>';if(q<1)requestAnimationFrame(f)})(t0);
 const pl=P.pieces.filter(p=>p.placed&&p.res.km!=null).sort((a,b)=>a.res.km-b.res.km),mis=P.pieces.length-pl.length;
 let txt=pl.length?'Am genauesten: '+N[pl[0].cc].n+' (≈ '+Math.round(pl[0].res.km)+' km daneben). Am weitesten daneben: '+N[pl[pl.length-1].cc].n+' (≈ '+Math.round(pl[pl.length-1].res.km)+' km).':'';
 if(mis)txt+=' '+mis+' Teil'+(mis>1?'e':'')+' lag'+(mis>1?'en':'')+' noch im Fach (0 %).';$('#ft').textContent=txt;
 $('#nx').textContent=pzIdx+1>=cfg.puzzles?'Ergebnis':'Nächstes Puzzle';
 $('#pb').style.width=(pzIdx+1)/cfg.puzzles*100+'%';$('#avg').textContent=Math.round(hist.filter(h=>h.sum).reduce((a,h)=>a+h.avg,0)/hist.filter(h=>h.sum).length)+' %';
 const A={t:0,cx:(W/2-V.ox)/V.s,cy:(V.oy-H/2)/V.s};anim=A;const t1=performance.now();
 (function f(now){if(anim!==A)return;A.t=clamp((now-t1)/1000,0,1);draw();if(A.t<1)requestAnimationFrame(f);else{anim=null;draw()}})(t1);
 ui();
}
$('#nx').onclick=()=>{pzIdx++;if(pzIdx>=cfg.puzzles)finish();else newPuzzle()};

/* ---------- Ergebnis ---------- */
function finish(){
 show('result');const sums=hist.filter(h=>h.sum),pcs=hist.filter(h=>!h.sum),avg=Math.round(sums.reduce((a,h)=>a+h.avg,0)/sums.length);
 $('#rsum').textContent=avg+' %';
 $('#rt').textContent='Durchschnittliche Genauigkeit – '+(avg>=85?'du hast die Weltkarte im Kopf.':avg>=65?'sehr gutes Gefühl für die Karte.':avg>=40?'solide, viele Teile sitzen schon.':'da ist noch Luft nach oben.');
 const best=pcs.filter(h=>h.placed).sort((a,b)=>b.pct-a.pct)[0],worst=[...pcs].sort((a,b)=>a.pct-b.pct)[0];
 const st=$('#rst');st.innerHTML='';
 [['Beste Platzierung',best?N[best.cc].n+' · '+best.pct+' %':'–'],['Schwächstes Teil',worst?N[worst.cc].n+' · '+worst.pct+' %':'–'],['Teile ≥ 90 %',pcs.filter(h=>h.pct>=90).length+' von '+pcs.length]].forEach(([l,v])=>{const d=document.createElement('div');d.className='stat';d.textContent=l;const b=document.createElement('b');b.textContent=v;d.append(b);st.append(d)});
 const L=$('#rlst');L.innerHTML='';
 let buf=[];hist.forEach(h=>{if(h.sum){const hd=document.createElement('div');hd.className='li h';hd.append(Object.assign(document.createElement('span'),{textContent:'Puzzle '+h.pz+' · '+h.reg}),document.createElement('span'),Object.assign(document.createElement('span'),{className:'p '+tier(h.avg),textContent:h.avg+' %'}));L.append(hd);buf.sort((a,b)=>b.pct-a.pct).forEach(x=>L.append(x.el));buf=[]}
  else{const r=document.createElement('div');r.className='li';const n=document.createElement('span');n.textContent=N[h.cc].n;const k=document.createElement('span');k.className='k';k.textContent=h.placed&&h.km!=null?'≈ '+Math.round(h.km)+' km daneben':'nicht gesetzt';const p=document.createElement('span');p.className='p '+tier(h.pct);p.textContent=h.pct+' %';r.append(n,k,p);buf.push({pct:h.pct,el:r})}});
}
$('#stat').textContent=codes.filter(c=>N[c].p&&!N[c].w).length+' Länder als Puzzleteile · 6 Regionen';
sync();
})();