(()=>{
const $=s=>document.querySelector(s),N=NACHBARN,codes=Object.keys(N),FONT='Inter,system-ui,sans-serif';
const norm=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ß/g,'ss').replace(/[.'’\-–]/g,' ').replace(/\s+/g,' ').trim();
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const GRP=[['eu','Europa',[-25,34,50,72]],['as','Asien & Ozeanien',[25,-11,150,62]],['af','Afrika',[-20,-36,55,38]],['na','Nord- & Mittelamerika',[-170,6,-50,75]],['sa','Südamerika',[-84,-56,-33,14]]];
const DIFF={easy:{r:[2,4],h:'2–4 Grenzübertritte. Die Nachbarländer deines Standorts sind hervorgehoben und beschriftet.'},med:{r:[3,6],h:'3–6 Grenzübertritte. Keine Hervorhebung, Namen nur bei Auswahl oder Mouseover.'},hard:{r:[5,9],h:'5–9 Grenzübertritte, keine Hilfen und ein Zug-Limit. Namen erscheinen nur nach der Auswahl.'}};
const cfg={cats:new Set(['eu']),diff:'med',rounds:10};
const search={};codes.forEach(c=>search[c]=[N[c].n,N[c].e,...(N[c].a||[])].map(norm));

/* ---------- Geometrie ---------- */
const G={};
codes.forEach(cc=>{const sh=N[cc].s,polys=sh.type==='Polygon'?[sh.coordinates]:sh.coordinates;let best=null,ba=-1,B=[1e9,1e9,-1e9,-1e9];
 const pl=polys.map(p=>{const r=p[0];let b=[1e9,1e9,-1e9,-1e9],a=0,cx=0,cy=0;
  for(let i=0;i<r.length;i++){const[x,y]=r[i];if(x<b[0])b[0]=x;if(y<b[1])b[1]=y;if(x>b[2])b[2]=x;if(y>b[3])b[3]=y;
   if(i<r.length-1){const[x2,y2]=r[i+1],cr=x*y2-x2*y;a+=cr;cx+=(x+x2)*cr;cy+=(y+y2)*cr}}
  a/=2;const o={rings:p,b,a:Math.abs(a),c:a?[cx/(6*a),cy/(6*a)]:[r[0][0],r[0][1]]};
  B=[Math.min(B[0],b[0]),Math.min(B[1],b[1]),Math.max(B[2],b[2]),Math.max(B[3],b[3])];if(o.a>ba){ba=o.a;best=o}return o});
 G[cc]={polys:pl,label:best.c,b:B}});
let K=.7;
function buildPaths(){codes.forEach(cc=>{const p=new Path2D(),ov=G[cc].b[2]>180;G[cc].polys.forEach(pl=>pl.rings.forEach(r=>{
 r.forEach(([x,y],i)=>i?p.lineTo(x*K,y):p.moveTo(x*K,y));p.closePath();
 if(ov){r.forEach(([x,y],i)=>i?p.lineTo((x-360)*K,y):p.moveTo((x-360)*K,y));p.closePath()}}));G[cc].path=p})} // Ränder jenseits 180° erscheinen zusätzlich am linken Kartenrand
const inRing=(r,x,y)=>{let c=false;for(let i=0,j=r.length-1;i<r.length;j=i++){const[xi,yi]=r[i],[xj,yj]=r[j];if((yi>y)!==(yj>y)&&x<(xj-xi)*(y-yi)/(yj-yi)+xi)c=!c}return c};
function countryAt(lon,lat){return countryAt1(lon,lat)||(lon<-100?countryAt1(lon+360,lat):null)}
function countryAt1(lon,lat){let hit=null,ha=1e9;for(const cc of codes){const b=G[cc].b;if(lon<b[0]||lon>b[2]||lat<b[1]||lat>b[3])continue;
 for(const p of G[cc].polys){if(lon<p.b[0]||lon>p.b[2]||lat<p.b[1]||lat>p.b[3])continue;if(inRing(p.rings[0],lon,lat)&&p.a<ha){ha=p.a;hit=cc}}}return hit}

/* ---------- Graph ---------- */
const pool=()=>{const gs=cfg.cats;const P=new Set(codes.filter(c=>gs.has(N[c].g)));return new Set([...P].filter(c=>N[c].nb.some(x=>P.has(x))))};
function bfs(src,P){const dist={[src]:0},prev={},q=[src];while(q.length){const u=q.shift();for(const v of N[u].nb)if(P.has(v)&&!(v in dist)){dist[v]=dist[u]+1;prev[v]=u;q.push(v)}}return{dist,prev}}
const pathTo=(prev,t)=>{const p=[t];while(prev[p[0]]!==undefined)p.unshift(prev[p[0]]);return p};
function diameter(P){let m=0;for(const s of P){const d=bfs(s,P).dist;m=Math.max(m,...Object.values(d))}return m}

/* ---------- Setup ---------- */
const catBox=$('#cats');
GRP.forEach(([k,l])=>{const b=document.createElement('button');b.type='button';b.className='chip';b.dataset.k=k;b.textContent=l;
 b.onclick=()=>{cfg.cats.has(k)?cfg.cats.delete(k):cfg.cats.add(k);sync()};catBox.append(b)});
const all=document.createElement('button');all.type='button';all.className='chip';all.textContent='Alle';all.onclick=()=>{cfg.cats=new Set(GRP.map(g=>g[0]));sync()};catBox.append(all);
document.querySelectorAll('#setup .seg').forEach(s=>s.onclick=e=>{const b=e.target.closest('button');if(!b)return;const k=s.dataset.k;cfg[k]=k==='rounds'?+b.dataset.v:b.dataset.v;sync()});
let dia=0;
function sync(){
 catBox.querySelectorAll('.chip[data-k]').forEach(b=>b.classList.toggle('on',cfg.cats.has(b.dataset.k)));
 all.classList.toggle('on',cfg.cats.size===GRP.length);
 document.querySelectorAll('#setup .seg').forEach(s=>s.querySelectorAll('button').forEach(b=>b.classList.toggle('on',String(cfg[s.dataset.k])===b.dataset.v)));
 const P=pool();dia=P.size?diameter(P):0;
 $('#catHint').textContent=P.size?P.size+' Länder · längste Route: '+dia+' Grenzübertritte':'Wähle mindestens eine Region.';
 const lo=DIFF[cfg.diff].r[0];
 $('#dh').textContent=DIFF[cfg.diff].h+(dia>=2&&dia<lo?' In dieser Auswahl sind nur Routen bis '+dia+' möglich, die Aufgaben werden angepasst.':'');
 $('#go').disabled=dia<2;
}
$('#stat').textContent=codes.filter(c=>N[c].nb.length).length+' Länder mit Landgrenzen · '+codes.reduce((a,c)=>a+N[c].nb.length,0)/2+' Grenzen. Inseln ohne Landgrenze zählen nicht.';
sync();
const show=id=>['setup','game','result'].forEach(s=>$('#'+s).hidden=s!==id);

/* ---------- Spielzustand ---------- */
const cv=$('#cv'),ctx=cv.getContext('2d'),inp=$('#q'),sug=$('#sug'),wrap=$('#mapwrap');
let P=new Set(),R=null,hist=[],used=new Set(),dpr=1,view={s:1,ox:0,oy:0},fitS=1,fitB=null,hover=null,pulse=null,raf=0;
$('#go').onclick=()=>{hist=[];used=new Set();P=pool();show('game');setupMap();round()};
$('#back').onclick=()=>show('setup');$('#tosetup').onclick=()=>show('setup');$('#again').onclick=()=>$('#go').click();

function setupMap(){
 let b=[1e9,1e9,-1e9,-1e9];GRP.forEach(([k,,bb])=>{if(cfg.cats.has(k)){b=[Math.min(b[0],bb[0]),Math.min(b[1],bb[1]),Math.max(b[2],bb[2]),Math.max(b[3],bb[3])]}});
 fitB=b;K=Math.max(.45,Math.cos(clamp((b[1]+b[3])/2,-60,60)*Math.PI/180));buildPaths();resize(true);
}
function resize(refit){
 const w=cv.clientWidth,h=cv.clientHeight;if(!w||!fitB)return;dpr=window.devicePixelRatio||1;cv.width=w*dpr;cv.height=h*dpr;
 const x0=fitB[0]*K,x1=fitB[2]*K,y0=fitB[1],y1=fitB[3],pad=14;
 fitS=Math.min((w-2*pad)/(x1-x0),(h-2*pad)/(y1-y0));
 if(refit||!view.s){view.s=fitS;view.ox=w/2-((x0+x1)/2)*fitS;view.oy=h/2+((y0+y1)/2)*fitS}
 draw();
}
new ResizeObserver(()=>resize(false)).observe(wrap);

function pickPair(){
 const[lo,hi]=DIFF[cfg.diff].r,arr=[...P];
 for(let t=0;t<300;t++){const s=arr[Math.random()*arr.length|0],b=bfs(s,P);
  const c=arr.filter(x=>b.dist[x]>=lo&&b.dist[x]<=hi&&!used.has(s+x));
  if(c.length){const x=c[Math.random()*c.length|0];used.add(s+x);return{s,t:x,b}}}
 for(let t=0;t<300;t++){const s=arr[Math.random()*arr.length|0],b=bfs(s,P),m=Math.max(...Object.values(b.dist));
  if(m<2)continue;const c=arr.filter(x=>b.dist[x]>=Math.max(2,Math.min(lo,m)));const x=c[Math.random()*c.length|0];return{s,t:x,b}}
}
function round(){
 const{s,t,b}=pickPair(),opt=pathTo(b.prev,t);
 R={s,t,opt,optN:b.dist[t],path:[s],moves:0,hint:null,sel:null,done:false,acc:0,ok:false,gave:false,limit:cfg.diff==='hard'?Math.ceil(b.dist[t]*1.8)+1:0};
 $('#from').textContent=N[s].n;$('#to').textContent=N[t].n;
 $('#rn').textContent='Runde '+(hist.length+1)+' / '+cfg.rounds;$('#pb').style.width=hist.length/cfg.rounds*100+'%';
 $('#avg').textContent=hist.length?Math.round(hist.reduce((a,h)=>a+h.acc,0)/hist.length)+' %':'–';
 $('#fb').hidden=true;$('#ctl').hidden=false;inp.value='';sug.hidden=true;hover=null;pulse=null;
 // Ansicht auf Start zentrieren, wenn die Karte zu weit weg ist
 view.s=fitS;resize(true);ui();
}
function ui(){
 const cur=R.path[R.path.length-1];$('#mv').textContent=R.moves;$('#lim').textContent=R.limit?' / '+R.limit:'';
 const c=$('#crumbs');c.innerHTML='';
 R.path.forEach((cc,i)=>{if(i){const a=document.createElement('span');a.className='ar';a.textContent='›';c.append(a)}
  const s=document.createElement('span');s.className='cr'+(i===0?' s':'')+(cc===cur&&!R.done?' c':'');s.textContent=N[cc].n;c.append(s)});
 if(!R.done&&cur!==R.t){const a=document.createElement('span');a.className='ar';a.textContent='›';c.append(a);const t=document.createElement('span');t.className='cr t';t.textContent='Ziel: '+N[R.t].n;c.append(t)}
 const m=$('#msg');m.className='msg';
 if(R.done)m.textContent='';
 else if(R.sel){const nb=N[cur].nb.includes(R.sel)&&P.has(R.sel);
  if(nb)m.textContent=N[R.sel].n+' grenzt an '+N[cur].n+'. Nochmal klicken oder „Reisen“.';
  else{m.className='msg warn';m.textContent=!P.has(R.sel)?N[R.sel].n+' liegt außerhalb deiner Auswahl.':N[R.sel].n+' grenzt nicht an '+N[cur].n+'.'}}
 else m.textContent='Du bist in '+N[cur].n+'. Wähle ein Nachbarland auf der Karte oder über die Suche.';
 $('#trav').disabled=R.done||!R.sel||!(N[cur].nb.includes(R.sel)&&P.has(R.sel));
 $('#undo').disabled=R.path.length<2;draw();
}

/* ---------- Aktionen ---------- */
function select(cc){if(!R||R.done||!cc)return;if(cc===R.sel){travel(cc);return}R.sel=cc;ui()}
function travel(cc){
 const cur=R.path[R.path.length-1];if(R.done)return;
 if(!(N[cur].nb.includes(cc)&&P.has(cc)))return ui();
 R.moves++;R.path.push(cc);R.sel=null;R.hint=null;pulse={cc,t0:performance.now()};anim();
 if(cc===R.t)return finishRound(true);
 if(R.limit&&R.moves>=R.limit)return finishRound(false);
 ui();
}
function undo(){if(R.done||R.path.length<2)return;R.path.pop();R.moves++;R.sel=null;R.hint=null;if(R.limit&&R.moves>=R.limit)return finishRound(false);ui()}
function tip(){if(R.done)return;const cur=R.path[R.path.length-1],b=bfs(cur,P),pth=pathTo(b.prev,R.t);if(pth.length<2)return;R.hint=pth[1];R.moves++;
 if(R.limit&&R.moves>=R.limit)return finishRound(false);ui();$('#msg').textContent='Tipp: Reise nach '+N[R.hint].n+' (kostet einen Zug).'}
function finishRound(ok){
 R.done=true;R.ok=ok;R.acc=ok?Math.round(100*R.optN/Math.max(R.moves,R.optN)):0;R.sel=null;R.hint=null;
 hist.push({s:R.s,t:R.t,moves:R.moves,opt:R.optN,acc:R.acc,ok,gave:R.gave});
 $('#ctl').hidden=true;$('#fb').hidden=false;$('#fb').classList.toggle('bad',!ok);
 const el=$('#pct');el.className='pct '+(R.acc>=85?'g':R.acc>=55?'m':'b');const t0=performance.now();
 (function f(now){const p=clamp((now-t0)/600,0,1),v=Math.round(R.acc*(1-Math.pow(1-p,3)));el.innerHTML=v+'<small> %</small>';if(p<1)requestAnimationFrame(f)})(t0);
 const optNames=R.opt.map(c=>N[c].n).join(' › ');
 $('#ft').textContent=(ok?'Ziel erreicht in '+R.moves+' Zügen (optimal: '+R.optN+'). ':R.gave?'Aufgegeben. ':'Zug-Limit erreicht. ')+'Kürzeste Route: '+optNames+'.';
 $('#pb').style.width=hist.length/cfg.rounds*100+'%';$('#avg').textContent=Math.round(hist.reduce((a,h)=>a+h.acc,0)/hist.length)+' %';
 $('#nx').textContent=hist.length>=cfg.rounds?'Ergebnis':'Weiter';ui();$('#nx').focus();
}
$('#trav').onclick=()=>R.sel&&travel(R.sel);$('#undo').onclick=undo;$('#tip').onclick=tip;
$('#giveup').onclick=()=>{if(R&&!R.done){R.gave=true;finishRound(false)}};
$('#nx').onclick=()=>hist.length>=cfg.rounds?finish():round();

/* ---------- Suche ---------- */
let items=[],hi=0;
function renderSug(){
 const q=norm(inp.value);sug.textContent='';if(!q||!R||R.done){sug.hidden=true;return}
 const res=[];for(const cc of P){let sc=-1;const s=search[cc];if(s.some(x=>x.startsWith(q)))sc=0;else if(s.some(x=>x.split(' ').some(w=>w.startsWith(q))))sc=1;else if(s.some(x=>x.includes(q)))sc=2;if(sc>=0)res.push([sc,cc])}
 res.sort((a,b)=>a[0]-b[0]||N[a[1]].n.localeCompare(N[b[1]].n,'de'));items=res.slice(0,6).map(r=>r[1]);hi=0;sug.hidden=false;
 if(!items.length){const d=document.createElement('div');d.className='muted';d.textContent='Kein Land mit Landgrenze gefunden.';sug.append(d);return}
 items.forEach((cc,i)=>{const b=document.createElement('button');b.type='button';if(!i)b.className='hi';
  const a=document.createElement('span');a.textContent=N[cc].n;const e=document.createElement('em');e.textContent=N[cc].nb.length+' Nachbarn';b.append(a,e);
  b.onmousedown=ev=>ev.preventDefault();b.onclick=()=>choose(cc);sug.append(b)});
}
function choose(cc){inp.value='';sug.hidden=true;items=[];if(R.sel===cc)return travel(cc);R.sel=cc;focusOn(cc);ui()}
inp.oninput=renderSug;
inp.onkeydown=e=>{
 if(e.key==='ArrowDown'&&items.length){hi=(hi+1)%items.length;[...sug.children].forEach((b,i)=>b.classList.toggle('hi',i===hi));e.preventDefault()}
 else if(e.key==='ArrowUp'&&items.length){hi=(hi-1+items.length)%items.length;[...sug.children].forEach((b,i)=>b.classList.toggle('hi',i===hi));e.preventDefault()}
 else if(e.key==='Enter'){if(!sug.hidden&&items[hi])choose(items[hi]);else if(R.sel)travel(R.sel)}
 else if(e.key==='Escape'){inp.value='';sug.hidden=true}
};

/* ---------- Karte: Ansicht & Eingabe ---------- */
function focusOn(cc){const b=G[cc].b,w=cv.clientWidth,h=cv.clientHeight,cx=(b[0]+b[2])/2*K,cy=(b[1]+b[3])/2;
 const need=Math.min((w*.35)/Math.max((b[2]-b[0])*K,.001),(h*.35)/Math.max(b[3]-b[1],.001));
 view.s=clamp(Math.max(view.s,need),fitS*.7,fitS*120);view.ox=w/2-cx*view.s;view.oy=h/2+cy*view.s;draw()}
function zoomAt(mx,my,f){const s=clamp(view.s*f,fitS*.7,fitS*120),r=s/view.s;view.ox=mx-(mx-view.ox)*r;view.oy=my-(my-view.oy)*r;view.s=s;draw()}
$('#zi').onclick=()=>zoomAt(cv.clientWidth/2,cv.clientHeight/2,1.5);$('#zo').onclick=()=>zoomAt(cv.clientWidth/2,cv.clientHeight/2,1/1.5);$('#zf').onclick=()=>{view.s=fitS;resize(true)};
cv.addEventListener('wheel',e=>{e.preventDefault();const r=cv.getBoundingClientRect();zoomAt(e.clientX-r.left,e.clientY-r.top,e.deltaY<0?1.2:1/1.2)},{passive:false});
const ptrs=new Map();let moved=0;
const world=(mx,my)=>[(mx-view.ox)/view.s/K,(view.oy-my)/view.s];
cv.addEventListener('pointerdown',e=>{cv.setPointerCapture(e.pointerId);ptrs.set(e.pointerId,[e.clientX,e.clientY]);moved=0;wrap.classList.add('drag')});
cv.addEventListener('pointermove',e=>{
 const r=cv.getBoundingClientRect();
 if(!ptrs.has(e.pointerId)){if(e.pointerType==='mouse'&&R&&!R.done){const[lo,la]=world(e.clientX-r.left,e.clientY-r.top),c=countryAt(lo,la);if(c!==hover){hover=c;draw()}}return}
 const p=ptrs.get(e.pointerId);
 if(ptrs.size===1){const dx=e.clientX-p[0],dy=e.clientY-p[1];moved+=Math.abs(dx)+Math.abs(dy);view.ox+=dx;view.oy+=dy;ptrs.set(e.pointerId,[e.clientX,e.clientY]);draw()}
 else if(ptrs.size===2){const o=[...ptrs.entries()].find(([id])=>id!==e.pointerId)[1],d0=Math.hypot(p[0]-o[0],p[1]-o[1]);ptrs.set(e.pointerId,[e.clientX,e.clientY]);
  const d1=Math.hypot(e.clientX-o[0],e.clientY-o[1]);moved+=10;if(d0>0)zoomAt((e.clientX+o[0])/2-r.left,(e.clientY+o[1])/2-r.top,d1/d0)}
});
const endP=e=>{const had=ptrs.has(e.pointerId);ptrs.delete(e.pointerId);if(!ptrs.size)wrap.classList.remove('drag');
 if(had&&moved<6&&e.type==='pointerup'&&R&&!R.done){const r=cv.getBoundingClientRect(),[lo,la]=world(e.clientX-r.left,e.clientY-r.top),c=countryAt(lo,la);if(c)select(c);else{R.sel=null;ui()}}};
cv.addEventListener('pointerup',endP);cv.addEventListener('pointercancel',endP);
cv.addEventListener('pointerleave',()=>{if(hover){hover=null;draw()}});
cv.addEventListener('dblclick',e=>{e.preventDefault()});

/* ---------- Zeichnen ---------- */
function anim(){cancelAnimationFrame(raf);(function f(now){draw();if(pulse&&now-pulse.t0<700)raf=requestAnimationFrame(f);else pulse=null})(performance.now())}
function draw(){
 if(!R||!fitB)return;const W=cv.clientWidth,H=cv.clientHeight;if(!W)return;
 const cs=getComputedStyle(document.documentElement),v=n=>cs.getPropertyValue(n).trim(),ar=v('--accent-rgb'),tr=v('--target-rgb');
 ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,W,H);
 const s=view.s,cur=R.path[R.path.length-1],visited=new Set(R.path),nbs=new Set(cfg.diff==='easy'&&!R.done?N[cur].nb.filter(x=>P.has(x)):[]);
 const T=ctx;T.setTransform(dpr*s,0,0,-dpr*s,dpr*view.ox,dpr*view.oy);
 const px=1/s;
 for(const cc of codes){const inP=P.has(cc);T.fillStyle=inP?v('--pool'):v('--land');T.fill(G[cc].path,'evenodd')}
 const paint=(cc,col)=>{T.fillStyle=col;T.fill(G[cc].path,'evenodd')};
 nbs.forEach(cc=>paint(cc,`rgba(${ar},.16)`));
 R.path.forEach(cc=>paint(cc,cc===R.s?`rgba(127,127,127,.35)`:`rgba(${ar},.30)`));
 paint(R.t,`rgba(${tr},.5)`);
 if(!R.done)paint(cur,`rgba(${ar},.62)`);
 if(R.done)R.opt.forEach(cc=>{if(!visited.has(cc)&&cc!==R.t)paint(cc,`rgba(${tr},.22)`)});
 if(R.hint)paint(R.hint,`rgba(${tr},.4)`);
 T.lineJoin='round';T.lineWidth=px*.8;T.strokeStyle=v('--edge');for(const cc of codes)T.stroke(G[cc].path);
 const edge=(cc,col,w)=>{T.lineWidth=px*w;T.strokeStyle=col;T.stroke(G[cc].path)};
 nbs.forEach(cc=>edge(cc,`rgba(${ar},.9)`,1.4));
 if(R.hint)edge(R.hint,v('--target'),2.4);
 edge(R.t,v('--target'),2.2);if(!R.done)edge(cur,v('--accent'),2.4);
 if(R.sel)edge(R.sel,v('--text'),2.4);
 // Linien & Marker in Bildschirmkoordinaten
 T.setTransform(dpr,0,0,dpr,0,0);
 const S=cc=>{const[x,y]=G[cc].label;return[view.ox+x*K*s,view.oy-y*s]};
 const line=(arr,col,w,dash)=>{ctx.beginPath();arr.forEach((cc,i)=>{const[x,y]=S(cc);i?ctx.lineTo(x,y):ctx.moveTo(x,y)});ctx.strokeStyle=col;ctx.lineWidth=w;ctx.setLineDash(dash||[]);ctx.lineCap='round';ctx.stroke();ctx.setLineDash([])};
 if(R.done)line(R.opt,`rgba(${tr},.95)`,2.2,[6,5]);
 if(R.path.length>1)line(R.path,v('--accent'),2.6);
 R.path.forEach(cc=>{const[x,y]=S(cc);ctx.beginPath();ctx.arc(x,y,3.5,0,7);ctx.fillStyle=v('--accent');ctx.fill()});
 {const[x,y]=S(R.s);ctx.beginPath();ctx.arc(x,y,6,0,7);ctx.fillStyle=v('--text');ctx.fill();ctx.lineWidth=2;ctx.strokeStyle=v('--sea');ctx.stroke()}
 {const[x,y]=S(R.t);ctx.beginPath();ctx.arc(x,y,7,0,7);ctx.fillStyle=v('--target');ctx.fill();ctx.lineWidth=2;ctx.strokeStyle=v('--sea');ctx.stroke();ctx.beginPath();ctx.arc(x,y,13,0,7);ctx.strokeStyle=`rgba(${tr},.55)`;ctx.lineWidth=1.5;ctx.stroke()}
 if(!R.done){const[x,y]=S(cur);ctx.beginPath();ctx.arc(x,y,9,0,7);ctx.fillStyle=v('--accent');ctx.fill();ctx.lineWidth=2.5;ctx.strokeStyle=v('--sea');ctx.stroke()}
 if(pulse){const k=clamp((performance.now()-pulse.t0)/700,0,1),[x,y]=S(pulse.cc);ctx.beginPath();ctx.arc(x,y,9+k*34,0,7);ctx.strokeStyle=`rgba(${ar},${(1-k)*.8})`;ctx.lineWidth=2.5;ctx.stroke()}
 // Beschriftung
 const boxes=[],label=(cc,col,bold)=>{const[x,y]=S(cc);if(x<-40||y<-20||x>W+40||y>H+20)return;ctx.font=(bold?'650 13px ':'500 11.5px ')+FONT;const t=N[cc].n,w=ctx.measureText(t).width;
  for(const[dx,dy]of[[0,-14],[0,18],[12,4],[-12-w,4]]){const bx=dx===0?x-w/2:x+dx,b=[bx-2,y+dy-11,bx+w+2,y+dy+4];
   if(!boxes.some(q=>b[0]<q[2]&&b[2]>q[0]&&b[1]<q[3]&&b[3]>q[1])){boxes.push(b);ctx.lineWidth=3.5;ctx.lineJoin='round';ctx.strokeStyle=v('--sea');ctx.strokeText(t,bx,y+dy);ctx.fillStyle=col;ctx.fillText(t,bx,y+dy);return}}};
 const done=new Set(),L=(cc,col,b)=>{if(!done.has(cc)){done.add(cc);label(cc,col,b)}};
 L(R.t,v('--target'),true);L(R.s,v('--text'),true);if(!R.done)L(cur,v('--text'),true);
 if(R.sel)L(R.sel,v('--text'),true);if(hover&&cfg.diff!=='hard'&&!R.done)L(hover,v('--muted'),false);
 R.path.forEach(cc=>L(cc,v('--text'),false));if(R.done)R.opt.forEach(cc=>L(cc,v('--target'),false));
 nbs.forEach(cc=>L(cc,v('--accent'),false));
}

/* ---------- Ergebnis ---------- */
function finish(){
 show('result');const n=hist.length,avg=Math.round(hist.reduce((a,h)=>a+h.acc,0)/n),won=hist.filter(h=>h.ok).length,perfect=hist.filter(h=>h.ok&&h.moves===h.opt).length;
 $('#rs').textContent=avg+' %';
 $('#rt').textContent='Durchschnittliche Effizienz – '+(avg>=90?'ein echter Navigator.':avg>=75?'sehr stark.':avg>=55?'solide Route.':'da geht noch eine kürzere Route.');
 const st=$('#rst');st.innerHTML='';
 [['Ziel erreicht',won+' von '+n],['Perfekte Route',perfect+' von '+n],['Längste gelöste Route',Math.max(0,...hist.filter(h=>h.ok).map(h=>h.opt))+' Grenzen']].forEach(([l,v])=>{const d=document.createElement('div');d.className='stat';d.textContent=l;const b=document.createElement('b');b.textContent=v;d.append(b);st.append(d)});
 const L=$('#rl');L.innerHTML='';
 hist.forEach(h=>{const r=document.createElement('div');r.className='li';
  const nm=document.createElement('span');nm.className='nm';nm.textContent=N[h.s].n+' → '+N[h.t].n;const sm=document.createElement('small');sm.textContent=h.ok?'optimal: '+h.opt+' Grenzen':h.gave?'aufgegeben (optimal: '+h.opt+')':'Limit erreicht (optimal: '+h.opt+')';nm.append(sm);
  const mv=document.createElement('span');mv.className='mvs';mv.textContent=h.moves+' Züge';
  const p=document.createElement('span');p.className='p '+(h.acc>=85?'g':h.acc>=55?'m':'b');p.textContent=h.acc+' %';r.append(nm,mv,p);L.append(r)});
}
})();