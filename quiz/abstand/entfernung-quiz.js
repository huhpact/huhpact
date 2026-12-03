(()=>{
const $=s=>document.querySelector(s),C=entfernungStaedte,S=entfernungGrenzen,FONT='Inter,system-ui,sans-serif',RAD=Math.PI/180;
const nf=new Intl.NumberFormat('de-DE');
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const codes=Object.keys(C).sort((a,b)=>C[a].n.localeCompare(C[b].n,'de'));
const GR=[['eu','Europa'],['as','Asien'],['af','Afrika'],['na','Nord- & Mittelamerika'],['sa','Südamerika'],['oc','Ozeanien']];
const PRE={eu:['eu'],as:['as'],af:['af'],am:['na','sa'],oc:['oc']};
const DIFF={easy:{pop:300000,map:true,scale:true,h:'Nur Großstädte (ab 300.000 Einwohnern), mit Karte und Maßstab.'},med:{pop:100000,map:true,scale:false,h:'Städte ab 100.000 Einwohnern, mit Karte, aber ohne Maßstab.'},hard:{pop:0,map:false,scale:false,h:'Alle Städte ab 20.000 Einwohnern, ohne Karte. Nur Namen und Wissen.'}};
const cfg={mode:'single',single:'DE',multi:new Set(codes.filter(c=>C[c].g==='eu')),diff:'med',rounds:10};

/* ---------- Geografie ---------- */
function hav(a,b){const p=(b.lat-a.lat)*RAD,l=(b.lon-a.lon)*RAD,h=Math.sin(p/2)**2+Math.cos(a.lat*RAD)*Math.cos(b.lat*RAD)*Math.sin(l/2)**2;return 12742*Math.asin(Math.min(1,Math.sqrt(h)))}
const acc=(g,t)=>{const e=Math.abs(g-t)/(t+30);return Math.round(100*Math.exp(-Math.pow(e/.45,1.3)))};
const tier=p=>p>=85?'g':p>=55?'m':'b';
function geodesic(a,b,n=72){const v=c=>[Math.cos(c.lat*RAD)*Math.cos(c.lon*RAD),Math.cos(c.lat*RAD)*Math.sin(c.lon*RAD),Math.sin(c.lat*RAD)],p=v(a),q=v(b);
 const w=Math.acos(clamp(p[0]*q[0]+p[1]*q[1]+p[2]*q[2],-1,1)),out=[];let prev=a.lon;
 for(let i=0;i<=n;i++){const t=i/n,A=w?Math.sin((1-t)*w)/Math.sin(w):1-t,B=w?Math.sin(t*w)/Math.sin(w):t,x=A*p[0]+B*q[0],y=A*p[1]+B*q[1],z=A*p[2]+B*q[2];
  let lon=Math.atan2(y,x)/RAD;while(lon-prev>180)lon-=360;while(lon-prev<-180)lon+=360;prev=lon;out.push([lon,Math.asin(clamp(z,-1,1))/RAD])}return out}
const niceCeil=v=>{const e=Math.pow(10,Math.floor(Math.log10(v))),m=v/e;return(m<=1?1:m<=2?2:m<=5?5:10)*e};

/* ---------- Setup ---------- */
const sel=$('#selC'),chips=$('#chips');
GR.forEach(([g,l])=>{const og=document.createElement('optgroup');og.label=l;codes.filter(c=>C[c].g===g).forEach(c=>og.appendChild(new Option(C[c].n+' ('+C[c].c.length+' Städte)',c)));if(og.children.length)sel.appendChild(og);
 const h=document.createElement('div');h.className='cg';h.textContent=l;
 const cc=codes.filter(c=>C[c].g===g);if(!cc.length)return;chips.append(h);
 cc.forEach(c=>{const b=document.createElement('button');b.type='button';b.className='chip';b.textContent=C[c].n;b.dataset.c=c;b.onclick=()=>{cfg.multi.has(c)?cfg.multi.delete(c):cfg.multi.add(c);syncUI()};chips.append(b)})});
sel.value='DE';sel.onchange=()=>cfg.single=sel.value;
document.querySelectorAll('.presets button').forEach(b=>b.onclick=()=>{const p=b.dataset.p;cfg.multi=new Set(codes.filter(c=>p==='all'||(p!=='none'&&PRE[p].includes(C[c].g))));syncUI()});
document.querySelectorAll('#setup .seg').forEach(s=>s.onclick=e=>{const b=e.target.closest('button');if(!b)return;const k=s.dataset.k;cfg[k]=k==='rounds'?+b.dataset.v:b.dataset.v;syncUI()});
const pool=()=>cfg.mode==='single'?[cfg.single]:[...cfg.multi];
function syncUI(){
 document.querySelectorAll('#setup .seg').forEach(s=>s.querySelectorAll('button').forEach(b=>b.classList.toggle('on',String(cfg[s.dataset.k])===b.dataset.v)));
 $('#pSingle').hidden=cfg.mode!=='single';$('#pMulti').hidden=cfg.mode!=='multi';
 chips.querySelectorAll('.chip').forEach(b=>b.classList.toggle('on',cfg.multi.has(b.dataset.c)));
 const n=cfg.multi.size,cn=[...cfg.multi].reduce((a,c)=>a+C[c].c.length,0);
 $('#cnt').textContent=n+' Länder ausgewählt · '+nf.format(cn)+' Städte';
 $('#dh').textContent=DIFF[cfg.diff].h;$('#go').disabled=cfg.mode==='multi'&&!n;
}
$('#stat').textContent=codes.length+' Länder · '+nf.format(codes.reduce((a,c)=>a+C[c].c.length,0))+' Städte ab 20.000 Einwohnern';
syncUI();
const show=id=>['setup','game','result'].forEach(s=>$('#'+s).hidden=s!==id);

/* ---------- Karten-Daten ---------- */
const GEO={};
codes.forEach(cc=>{const sh=S[cc];if(!sh)return;const polys=sh.type==='Polygon'?[sh.coordinates]:sh.coordinates;let b=[1e9,1e9,-1e9,-1e9];
 polys.forEach(p=>p[0].forEach(([x,y])=>{if(x<b[0])b[0]=x;if(y<b[1])b[1]=y;if(x>b[2])b[2]=x;if(y>b[3])b[3]=y}));GEO[cc]={polys,b}});
const PATHS={};
function pathsFor(K){if(PATHS[K])return PATHS[K];const o={};for(const cc in GEO){const p=new Path2D();GEO[cc].polys.forEach(pl=>pl.forEach(r=>{r.forEach(([x,y],i)=>i?p.lineTo(x*K,y):p.moveTo(x*K,y));p.closePath()}));o[cc]=p}return PATHS[K]=o}

/* ---------- Spiel ---------- */
let R=null,hist=[],used=new Set(),cities={},maxD=20000,minD=1,dpr=1;
const cv=$('#cv'),ctx=cv.getContext('2d'),rg=$('#rg'),num=$('#num');
$('#go').onclick=()=>{hist=[];used=new Set();prepare();show('game');round()};
$('#back').onclick=()=>show('setup');$('#tosetup').onclick=()=>show('setup');$('#again').onclick=()=>$('#go').click();

function prepare(){
 cities={};const thr=DIFF[cfg.diff].pop,sample=[];
 pool().forEach(cc=>{let l=C[cc].c.filter(c=>c[3]>=thr);if(l.length<8)l=C[cc].c.slice(0,8);cities[cc]=l.map(c=>({n:c[0],lat:c[1],lon:c[2],pop:c[3],cc}));sample.push(...cities[cc].slice(0,25))});
 let m=60;for(let i=0;i<sample.length;i++)for(let j=i+1;j<sample.length;j++){const d=hav(sample[i],sample[j]);if(d>m)m=d}
 maxD=Math.min(20100,niceCeil(m*1.15));
 const t=$('#ticks');t.innerHTML='';[1,10,100,1000,10000].filter(v=>v<=maxD).forEach(v=>{const s=document.createElement('span');s.textContent=nf.format(v);t.append(s)});
 const e=document.createElement('span');e.textContent=nf.format(maxD);t.append(e);
}
const rc=cc=>{const l=cities[cc];return l[Math.random()*l.length|0]};
function pick(){
 const P=pool();
 for(let t=0;t<400;t++){let a,b;
  if(cfg.mode==='single'){a=rc(P[0]);b=rc(P[0])}
  else{const c1=P[Math.random()*P.length|0],c2=Math.random()<.4?c1:P[Math.random()*P.length|0];a=rc(c1);b=rc(c2)}
  if(a===b||a.n===b.n)continue;const d=hav(a,b);if(d<20||used.has(a.n+b.n+a.cc))continue;used.add(a.n+b.n+a.cc);return{a,b,d}}
 const a=rc(P[0]);let b=rc(P[0]);while(b===a)b=rc(P[0]);return{a,b,d:hav(a,b)};
}
const toKm=t=>Math.exp(Math.log(minD)+t/1000*(Math.log(maxD)-Math.log(minD)));
const toT=km=>clamp((Math.log(clamp(km,minD,maxD))-Math.log(minD))/(Math.log(maxD)-Math.log(minD))*1000,0,1000);
function setKm(km,fromNum){km=Math.max(1,Math.round(km));R.guess=km;if(!fromNum)num.value=km;rg.value=toT(km);rg.style.setProperty('--p',rg.value/10+'%')}
function round(){
 const{a,b,d}=pick();R={a,b,d,guess:0,done:false,ok:0};
 $('#from').textContent=a.n;$('#fromc').textContent=C[a.cc].n;$('#to').textContent=b.n;$('#toc').textContent=C[b.cc].n;
 $('#rn').textContent='Runde '+(hist.length+1)+' / '+cfg.rounds;$('#pb').style.width=hist.length/cfg.rounds*100+'%';
 $('#avg').textContent=hist.length?Math.round(hist.reduce((s,h)=>s+h.acc,0)/hist.length)+' %':'–';
 $('#fb').hidden=true;$('#ctl').hidden=false;$('#blind').hidden=DIFF[cfg.diff].map;
 setKm(Math.sqrt(minD*maxD)*(DIFF[cfg.diff].map?1:1));if(DIFF[cfg.diff].map)resize();else ctx.clearRect(0,0,cv.width,cv.height);
 if(!matchMedia('(pointer:coarse)').matches)rg.focus();
}
rg.oninput=()=>setKm(toKm(+rg.value));
num.oninput=()=>{const v=parseFloat(num.value);if(v>0)setKm(v,true)};num.onblur=()=>setKm(R.guess);
$('#m5').onclick=()=>setKm(Math.max(1,R.guess*.95-.5));$('#p5').onclick=()=>setKm(R.guess*1.05+.5);
function confirm(){
 if(!R||R.done)return;R.done=true;const t=Math.round(R.d),g=R.guess;R.ok=acc(g,R.d);
 hist.push({a:R.a,b:R.b,d:R.d,g,acc:R.ok});
 $('#ctl').hidden=true;$('#fb').hidden=false;$('#fb').classList.toggle('bad',R.ok<55);$('#blind').hidden=true;
 const el=$('#pct');el.className='pct '+tier(R.ok);const t0=performance.now();
 (function f(now){const p=clamp((now-t0)/600,0,1),v=Math.round(R.ok*(1-Math.pow(1-p,3)));el.innerHTML=v+'<small> %</small>';if(p<1)requestAnimationFrame(f)})(t0);
 const dev=Math.round((g-R.d)/R.d*100);
 $('#ft').innerHTML='';const b=document.createElement('b');b.textContent=nf.format(t)+' km';$('#ft').append(b,document.createTextNode(' Luftlinie. Du lagst '+(Math.abs(dev)<1?'fast genau richtig.':nf.format(Math.abs(dev))+' % '+(dev>0?'zu hoch.':'zu niedrig.'))));
 const mx=Math.max(g,t);$('#bm').style.width='0';$('#bt').style.width='0';$('#bmv').textContent=nf.format(g)+' km';$('#btv').textContent=nf.format(t)+' km';
 requestAnimationFrame(()=>requestAnimationFrame(()=>{$('#bm').style.width=g/mx*100+'%';$('#bt').style.width=t/mx*100+'%'}));
 $('#pb').style.width=hist.length/cfg.rounds*100+'%';$('#avg').textContent=Math.round(hist.reduce((s,h)=>s+h.acc,0)/hist.length)+' %';
 $('#nx').textContent=hist.length>=cfg.rounds?'Ergebnis':'Weiter';resize();$('#nx').focus();
}
$('#ok').onclick=confirm;$('#nx').onclick=()=>hist.length>=cfg.rounds?finish():round();
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&!$('#game').hidden&&R&&!R.done&&e.target.tagName!=='BUTTON'){e.preventDefault();confirm()}});

/* ---------- Zeichnen ---------- */
function resize(){const w=cv.clientWidth,h=cv.clientHeight;if(!w)return;dpr=window.devicePixelRatio||1;cv.width=w*dpr;cv.height=h*dpr;draw()}
new ResizeObserver(resize).observe($('.mapwrap'));
function draw(){
 if(!R)return;const W=cv.clientWidth,H=cv.clientHeight;if(!W)return;ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,W,H);
 if(!DIFF[cfg.diff].map&&!R.done)return;
 const cs=getComputedStyle(document.documentElement),v=n=>cs.getPropertyValue(n).trim(),ar=v('--accent-rgb'),tr=v('--target-rgb');
 const A=R.a,Bc={...R.b};while(Bc.lon-A.lon>180)Bc.lon-=360;while(Bc.lon-A.lon<-180)Bc.lon+=360;
 const gp=geodesic(A,Bc);let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;gp.forEach(([x,y])=>{x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y)});
 const latMid=(y0+y1)/2,K=Math.max(.3,Math.round(Math.cos(clamp(latMid,-75,75)*RAD)*20)/20);
 let lw=Math.max(x1-x0,.5/K),lh=Math.max(y1-y0,.35);const padF=.3,vw=lw*(1+2*padF),vh=lh*(1+2*padF);
 const s=Math.min(W/(vw*K),H/vh),cx=(x0+x1)/2,cy=(y0+y1)/2,ox=W/2-cx*K*s,oy=H/2+cy*s;
 const P=pathsFor(K),T=ctx,vl=(0-ox)/(K*s),vr=(W-ox)/(K*s),vb=(oy-H)/s,vt=oy/s;
 const home=new Set([A.cc,R.b.cc]);
 T.setTransform(dpr*s,0,0,-dpr*s,dpr*ox,dpr*oy);T.lineJoin='round';
 for(const off of[-360,0,360])for(const cc in GEO){const b=GEO[cc].b;if(b[2]+off<vl||b[0]+off>vr||b[3]<vb||b[1]>vt)continue;
  T.save();T.translate(off*K,0);T.fillStyle=home.has(cc)?v('--pool'):v('--land');T.fill(P[cc],'evenodd');T.lineWidth=.9/s;T.strokeStyle=v('--edge');T.stroke(P[cc]);T.restore()}
 T.setTransform(dpr,0,0,dpr,0,0);
 const S2=(lon,lat)=>[ox+lon*K*s,oy-lat*s],pxKm=s/111.19;
 if(R.done){ // Tipp-Kreis und echte Linie
  const[ax,ay]=S2(A.lon,A.lat),rr=R.guess*pxKm;ctx.beginPath();ctx.ellipse(ax,ay,rr*K/Math.max(.2,Math.cos(A.lat*RAD)),rr,0,0,7);
  ctx.fillStyle=`rgba(${ar},.07)`;ctx.fill();ctx.setLineDash([7,6]);ctx.lineWidth=2;ctx.strokeStyle=v('--accent');ctx.stroke();ctx.setLineDash([])}
 ctx.beginPath();gp.forEach(([lo,la],i)=>{const[x,y]=S2(lo,la);i?ctx.lineTo(x,y):ctx.moveTo(x,y)});ctx.lineWidth=2.6;ctx.lineCap='round';ctx.strokeStyle=R.done?v('--text'):`rgba(${tr},.9)`;ctx.setLineDash(R.done?[]:[2,7]);ctx.stroke();ctx.setLineDash([]);
 const[ax,ay]=S2(A.lon,A.lat),[bx,by]=S2(Bc.lon,Bc.lat);
 const pin=(x,y,col)=>{ctx.beginPath();ctx.arc(x,y,7,0,7);ctx.fillStyle=col;ctx.fill();ctx.lineWidth=2.5;ctx.strokeStyle=v('--sea');ctx.stroke()};
 pin(ax,ay,v('--text'));pin(bx,by,v('--target'));
 const boxes=[],label=(t,x,y,col)=>{ctx.font='650 13px '+FONT;const w=ctx.measureText(t).width;
  for(const[dx,dy]of[[12,4],[-12-w,4],[-w/2,-14],[-w/2,22]]){const bx0=x+dx,b=[bx0-2,y+dy-12,bx0+w+2,y+dy+4];
   if(b[0]<4||b[2]>W-4||b[1]<2||b[3]>H-2||boxes.some(q=>b[0]<q[2]&&b[2]>q[0]&&b[1]<q[3]&&b[3]>q[1]))continue;
   boxes.push(b);ctx.lineWidth=3.5;ctx.lineJoin='round';ctx.strokeStyle=v('--sea');ctx.strokeText(t,bx0,y+dy);ctx.fillStyle=col;ctx.fillText(t,bx0,y+dy);return}};
 label(A.n,ax,ay,v('--text'));label(R.b.n,bx,by,v('--target'));
 if(R.done){const m=gp[gp.length>>1],[mx,my]=S2(m[0],m[1]),t=nf.format(Math.round(R.d))+' km';ctx.font='650 14px '+FONT;const w=ctx.measureText(t).width;
  ctx.fillStyle=v('--surface');ctx.strokeStyle=v('--line');ctx.lineWidth=1;const bx0=mx-w/2-9,by0=my-31;ctx.beginPath();ctx.roundRect?ctx.roundRect(bx0,by0,w+18,24,8):ctx.rect(bx0,by0,w+18,24);ctx.fill();ctx.stroke();ctx.fillStyle=v('--text');ctx.fillText(t,mx-w/2,my-14)}
 if(DIFF[cfg.diff].scale){const targets=[1,2,5,10,20,50,100,200,500,1000,2000,5000,10000],km=targets.find(t=>t*pxKm>=70)||5000,len=km*pxKm,x=16,y=H-18;
  ctx.strokeStyle=v('--text');ctx.lineWidth=2;ctx.lineCap='butt';ctx.beginPath();ctx.moveTo(x,y-5);ctx.lineTo(x,y);ctx.lineTo(x+len,y);ctx.lineTo(x+len,y-5);ctx.stroke();
  ctx.font='500 12px '+FONT;ctx.lineWidth=3;ctx.strokeStyle=v('--sea');ctx.strokeText(nf.format(km)+' km',x+len/2-14,y-9);ctx.fillStyle=v('--text');ctx.fillText(nf.format(km)+' km',x+len/2-14,y-9)}
}

/* ---------- Ergebnis ---------- */
function finish(){
 show('result');const n=hist.length,avg=Math.round(hist.reduce((s,h)=>s+h.acc,0)/n),dev=hist.map(h=>Math.abs(h.g-h.d)/h.d*100).sort((a,b)=>a-b),med=Math.round(dev[n>>1]);
 $('#rs').textContent=avg+' %';
 $('#rt').textContent='Durchschnittliche Genauigkeit – '+(avg>=90?'ein menschlicher Kilometerzähler.':avg>=75?'sehr gutes Gefühl für Distanzen.':avg>=55?'solide.':'da ist noch Luft nach oben.');
 const best=hist.reduce((a,h)=>h.acc>a.acc?h:a),worst=hist.reduce((a,h)=>h.acc<a.acc?h:a);
 const st=$('#rst');st.innerHTML='';
 [['Mittlere Abweichung',med+' %'],['Beste Runde',best.a.n+' – '+best.b.n+' · '+best.acc+' %'],['Schwächste Runde',worst.a.n+' – '+worst.b.n+' · '+worst.acc+' %'],['Treffer ≥ 90 %',hist.filter(h=>h.acc>=90).length+' von '+n]].forEach(([l,v])=>{const d=document.createElement('div');d.className='stat';d.textContent=l;const b=document.createElement('b');b.textContent=v;d.append(b);st.append(d)});
 const L=$('#rl');L.innerHTML='';
 hist.forEach(h=>{const r=document.createElement('div');r.className='li';
  const nm=document.createElement('span');nm.className='nm';nm.textContent=h.a.n+' → '+h.b.n;const sm=document.createElement('small');sm.textContent=C[h.a.cc].n+(h.a.cc!==h.b.cc?' → '+C[h.b.cc].n:'');nm.append(sm);
  const mv=document.createElement('span');mv.className='mvs';mv.textContent='Tipp '+nf.format(h.g)+' km';const real=document.createElement('div');real.textContent='real '+nf.format(Math.round(h.d))+' km';mv.append(real);
  const p=document.createElement('span');p.className='p '+tier(h.acc);p.textContent=h.acc+' %';r.append(nm,mv,p);L.append(r)});
}
})();
