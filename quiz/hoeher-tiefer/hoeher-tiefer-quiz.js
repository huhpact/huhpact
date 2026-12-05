(()=>{
const $=s=>document.querySelector(s),L=hoeherTieferLaender,CT=hoeherTieferStaedte;
const nf=new Intl.NumberFormat('de-DE'),clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),RAD=Math.PI/180,BER={lat:52.52,lon:13.405};
const hav=(a,b)=>{const p=(b.lat-a.lat)*RAD,l=(b.lon-a.lon)*RAD,h=Math.sin(p/2)**2+Math.cos(a.lat*RAD)*Math.cos(b.lat*RAD)*Math.sin(l/2)**2;return 12742*Math.asin(Math.min(1,Math.sqrt(h)))};
const f1=v=>nf.format(Math.round(v*10)/10),f0=v=>nf.format(Math.round(v));
const fBig=v=>v>=1e9?nf.format(Math.round(v/1e7)/100)+' Mrd.':v>=1e6?nf.format(Math.round(v/1e5)/10)+' Mio.':f0(v);
const fLat=v=>f1(Math.abs(v))+'° '+(v>=0?'N':'S'),fLon=v=>f1(Math.abs(v))+'° '+(v>=0?'O':'W');
const fGdp=v=>v>=1e6?nf.format(Math.round(v/1e4)/100)+' Bio. $':v>=1e3?nf.format(Math.round(v/100)/10)+' Mrd. $':f0(v)+' Mio. $';
const C=(id,t,lab,up,dn,top,bot,val,fmt,k)=>({id,t,lab,up,dn,top,bot,val,fmt,k});
const CATS=[
 C('s_pop','stadt','Einwohner','Welche Stadt hat mehr Einwohner?','Welche Stadt hat weniger Einwohner?','meiste Einwohner','wenigste Einwohner',x=>x.pop,v=>f0(v)+' Einw.','rel'),
 C('s_lat','stadt','Nord–Süd-Lage','Welche Stadt liegt weiter nördlich?','Welche Stadt liegt weiter südlich?','weiter nördlich','weiter südlich',x=>x.lat,fLat,'abs'),
 C('s_lon','stadt','West–Ost-Lage','Welche Stadt liegt weiter östlich?','Welche Stadt liegt weiter westlich?','weiter östlich','weiter westlich',x=>x.lon,fLon,'abs'),
 C('s_eq','stadt','Abstand zum Äquator','Welche Stadt liegt weiter vom Äquator entfernt?','Welche Stadt liegt näher am Äquator?','weiter vom Äquator','näher am Äquator',x=>Math.abs(x.lat),v=>f1(v)+'° Breite','abs'),
 C('s_ber','stadt','Entfernung zu Berlin','Welche Stadt ist weiter von Berlin entfernt?','Welche Stadt liegt näher an Berlin?','weiter von Berlin','näher an Berlin',x=>hav(x,BER),v=>f0(v)+' km','rel'),
 C('l_pop','land','Einwohner','Welches Land hat mehr Einwohner?','Welches Land hat weniger Einwohner?','meiste Einwohner','wenigste Einwohner',x=>x.pop,v=>fBig(v),'rel'),
 C('l_area','land','Fläche','Welches Land hat die größere Fläche?','Welches Land hat die kleinere Fläche?','größte Fläche','kleinste Fläche',x=>x.area,v=>f0(v)+' km²','rel'),
 C('l_dens','land','Bevölkerungsdichte','Welches Land ist dichter besiedelt?','Welches Land ist dünner besiedelt?','am dichtesten besiedelt','am dünnsten besiedelt',x=>x.pop/x.area,v=>(v<10?f1(v):f0(v))+' Einw./km²','rel'),
 C('l_gdp','land','Wirtschaftsleistung (BIP)','Welches Land hat das höhere Bruttoinlandsprodukt?','Welches Land hat das niedrigere Bruttoinlandsprodukt?','höchstes BIP','niedrigstes BIP',x=>x.gdp,fGdp,'rel'),
 C('l_gdppc','land','BIP pro Kopf','Welches Land hat das höhere BIP pro Kopf?','Welches Land hat das niedrigere BIP pro Kopf?','höchstes BIP pro Kopf','niedrigstes BIP pro Kopf',x=>x.gdp?x.gdp*1e6/x.pop:null,v=>f0(v)+' $','rel'),
 C('l_nb','land','Nachbarländer','Welches Land hat mehr Nachbarländer?','Welches Land hat weniger Nachbarländer?','meiste Nachbarn','wenigste Nachbarn',x=>x.nb,v=>f0(v)+' Nachbarn','int'),
 C('l_lat','land','Nord–Süd-Lage','Welches Land liegt weiter nördlich?','Welches Land liegt weiter südlich?','weiter nördlich','weiter südlich',x=>x.lat,fLat,'abs'),
 C('l_lon','land','West–Ost-Lage','Welches Land liegt weiter östlich?','Welches Land liegt weiter westlich?','weiter östlich','weiter westlich',x=>x.lon,fLon,'abs'),
 C('l_eq','land','Abstand zum Äquator','Welches Land liegt weiter vom Äquator entfernt?','Welches Land liegt näher am Äquator?','weiter vom Äquator','näher am Äquator',x=>Math.abs(x.lat),v=>f1(v)+'° Breite','abs'),
 C('l_big','land','Größte Stadt','In welchem Land hat die größte Stadt mehr Einwohner?','In welchem Land hat die größte Stadt weniger Einwohner?','größte Großstadt','kleinste Großstadt',x=>x.big,v=>f0(v)+' Einw.','rel'),
];
const GAP={rel:{easy:2.5,med:1.4,hard:1.12},abs:{easy:12,med:5,hard:1.5},int:{easy:3,med:2,hard:1}};
const DIFF={easy:{h:'Bekannte Städte (ab 500.000 Einwohnern) und die 70 einwohnerreichsten Länder, große Unterschiede.'},med:{h:'Städte ab 100.000 Einwohnern und die 130 einwohnerreichsten Länder, mittlere Unterschiede.'},hard:{h:'Alle Städte ab 20.000 Einwohnern und alle Länder, auch knappe Unterschiede.'}};
const cfg={mode:'duel',obj:'stadt',cats:new Set(CATS.map(c=>c.id)),diff:'med',rounds:10};

/* ---------- Setup ---------- */
const catBox=$('#cats');
[['stadt','Städte'],['land','Länder']].forEach(([t,l])=>{const h=document.createElement('div');h.className='cg';h.dataset.t=t;h.textContent=l;catBox.append(h);
 CATS.filter(c=>c.t===t).forEach(c=>{const b=document.createElement('button');b.type='button';b.className='chip';b.dataset.id=c.id;b.dataset.t=t;b.textContent=c.lab;b.onclick=()=>{cfg.cats.has(c.id)?cfg.cats.delete(c.id):cfg.cats.add(c.id);sync()};catBox.append(b)})});
document.querySelectorAll('#setup .seg').forEach(s=>s.onclick=e=>{const b=e.target.closest('button');if(!b)return;const k=s.dataset.k;cfg[k]=k==='rounds'?+b.dataset.v:b.dataset.v;sync()});
const active=()=>CATS.filter(c=>cfg.cats.has(c.id)&&(cfg.obj==='mix'||c.t===cfg.obj));
function sync(){
 document.querySelectorAll('#setup .seg').forEach(s=>s.querySelectorAll('button').forEach(b=>b.classList.toggle('on',String(cfg[s.dataset.k])===b.dataset.v)));
 catBox.querySelectorAll('[data-t]').forEach(el=>{const vis=cfg.obj==='mix'||el.dataset.t===cfg.obj;el.hidden=!vis;if(el.dataset.id)el.classList.toggle('on',cfg.cats.has(el.dataset.id))});
 const a=active().length;$('#catHint').textContent=a+(a===1?' Kategorie aktiv':' Kategorien aktiv');$('#go').disabled=!a;
 $('#dh').textContent=DIFF[cfg.diff].h;
 $('#rh').textContent=cfg.rounds?'':'Du hast 3 Leben. '+(cfg.mode==='duel'?'Ein Fehler kostet ein Leben.':'Unter 70 % kostet ein Leben.');
}
const nCities=Object.values(CT).reduce((a,c)=>a+c.c.length,0);
$('#stat').textContent=nf.format(nCities)+' Städte · '+Object.keys(L).length+' Länder · '+CATS.length+' Kategorien';
sync();
const show=id=>['setup','game','result'].forEach(s=>$('#'+s).hidden=s!==id);

/* ---------- Pools & Auswahl ---------- */
let cityPool=[],landPool=[];
function buildPools(){
 const thr={easy:5e5,med:1e5,hard:0}[cfg.diff];cityPool=[];
 for(const cc in CT)CT[cc].c.forEach(c=>{if(c[3]>=thr)cityPool.push({n:c[0],sub:CT[cc].n,lat:c[1],lon:c[2],pop:c[3]})});
 const top={easy:70,med:130,hard:999}[cfg.diff];
 landPool=Object.values(L).map(l=>({...l,n:l.n,sub:l.r})).sort((a,b)=>b.pop-a.pop).slice(0,top);
}
const poolOf=cat=>(cat.t==='stadt'?cityPool:landPool).filter(x=>{const v=cat.val(x);return v!=null&&isFinite(v)});
const RELAX=[1,.8,.6,.45,.3,.15];
function gapOk(cat,a,b,r){const g=GAP[cat.k][cfg.diff];if(cat.k==='rel'){const lo=Math.min(a,b),hi=Math.max(a,b);return lo>0&&hi/lo>=1+(g-1)*r}return Math.abs(a-b)>=g*r}
const rnd=a=>a[Math.random()*a.length|0];
function pickDuel(cat){const P=poolOf(cat);
 for(const r of RELAX)for(let t=0;t<160;t++){const a=rnd(P),b=rnd(P);if(a===b||a.n===b.n)continue;if(gapOk(cat,cat.val(a),cat.val(b),r))return[a,b]}
 let a=rnd(P),b=rnd(P);while(a===b||cat.val(a)===cat.val(b))b=rnd(P);return[a,b]}
function pickRank(cat,n=5){const P=poolOf(cat);
 for(const r of RELAX)for(let t=0;t<300;t++){const s=new Set();while(s.size<n)s.add(rnd(P));const arr=[...s].sort((a,b)=>cat.val(a)-cat.val(b));
  if(new Set(arr.map(x=>x.n)).size<n)continue;let ok=true;for(let i=1;i<n&&ok;i++)ok=gapOk(cat,cat.val(arr[i-1]),cat.val(arr[i]),r);if(ok)return[...s]}
 const s=new Set();while(s.size<n)s.add(rnd(P));return[...s]}
const diffTxt=(cat,a,b)=>{const lo=Math.min(a,b),hi=Math.max(a,b);return cat.k==='rel'?'Faktor '+f1(hi/lo):cat.k==='abs'?'Unterschied '+f1(hi-lo)+'°':'Unterschied '+f0(hi-lo)};

/* ---------- Spielzustand ---------- */
let R=null,hist=[],score=0,streak=0,best=0,lives=3,drag=null;
const arena=$('#arena'),fbw=$('#fbw');
$('#go').onclick=()=>{hist=[];score=0;streak=0;best=0;lives=3;buildPools();show('game');next()};
$('#back').onclick=()=>show('setup');$('#tosetup').onclick=()=>show('setup');$('#again').onclick=()=>$('#go').click();
const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};
function header(){
 $('#rn').textContent=cfg.rounds?'Runde '+Math.min(hist.length+1,cfg.rounds)+' / '+cfg.rounds:'Runde '+(hist.length+1);
 $('#pb').style.width=cfg.rounds?hist.length/cfg.rounds*100+'%':'0';
 $('#lv').textContent=cfg.rounds?'':'♥'.repeat(lives)+'♡'.repeat(3-lives);
 $('#sc').textContent=score;$('#st').textContent=streak;
}
function next(){
 if((cfg.rounds&&hist.length>=cfg.rounds)||(!cfg.rounds&&lives<=0))return finish();
 const acts=active(),cat=rnd(acts),dir=Math.random()<.5?'up':'dn';
 // Bei "Gemischt" Stadt/Land gleich gewichten
 let c2=cat;if(cfg.obj==='mix'){const t=Math.random()<.5?'stadt':'land',sub=acts.filter(c=>c.t===t);if(sub.length)c2=rnd(sub)}
 R={cat:c2,dir,done:false};fbw.innerHTML='';header();
 $('#qk').textContent=(c2.t==='stadt'?'Städte':'Länder')+' · '+c2.lab;
 $('#qt').textContent=c2[dir];
 cfg.mode==='duel'?duel():rank();
}
/* Duell */
function duel(){
 const[a,b]=pickDuel(R.cat),va=R.cat.val(a),vb=R.cat.val(b);R.items=[a,b];
 R.right=(R.dir==='up'?va>vb:va<vb)?0:1;arena.innerHTML='';
 const box=el('div','duel');
 const mk=(it,i)=>{const o=el('button','opt');o.type='button';o.dataset.i=i;o.append(el('span','nm',it.n),el('span','sub',it.sub),el('span','val',''));o.onclick=()=>answer(i);return o};
 box.append(mk(a,0),el('span','vs','VS'),mk(b,1));arena.append(box);
}
function answer(i){
 if(R.done)return;R.done=true;const ok=i===R.right,cat=R.cat,[a,b]=R.items,va=cat.val(a),vb=cat.val(b);
 document.querySelectorAll('.opt').forEach((o,k)=>{o.disabled=true;o.classList.add('rev');o.classList.add(k===R.right?'ok':'no');if(k===i)o.classList.add('pick');o.querySelector('.val').textContent=cat.fmt(k?vb:va)});
 record(ok,ok?100:0,{a:a.n,b:b.n});
 feedback(ok?100:0,ok,(ok?'Richtig. ':'Leider falsch. ')+diffTxt(cat,va,vb)+'.');
}
/* Rangliste */
const ROW=62,GP=8,STEP=ROW+GP;
function rank(){
 const cat=R.cat,items=pickRank(cat);R.items=items;
 R.correct=[...items].sort((a,b)=>R.dir==='up'?cat.val(b)-cat.val(a):cat.val(a)-cat.val(b));
 R.order=[...items].sort(()=>Math.random()-.5);if(R.order.every((x,i)=>x===R.correct[i]))R.order.reverse();
 arena.innerHTML='';
 const hint=el('div','rhint');hint.append(el('span','','↑ oben: '+(R.dir==='up'?cat.top:cat.bot)),el('span','','↓ unten: '+(R.dir==='up'?cat.bot:cat.top)));
 const box=el('div','rank');box.style.height=items.length*STEP-GP+'px';R.box=box;R.rows=new Map();
 R.order.forEach(it=>{
  const r=el('div','row'),n=el('span','n',''),t=el('div','t');t.append(el('b','',it.n),el('small','',it.sub));
  const mv=el('div','mv'),up=el('button','','▲'),dn=el('button','','▼');up.type=dn.type='button';up.setAttribute('aria-label','nach oben');dn.setAttribute('aria-label','nach unten');mv.append(up,dn);
  r.append(n,t,el('span','v',''),mv);box.append(r);R.rows.set(it,r);
  const shift=d=>{if(R.done)return;const i=R.order.indexOf(it),j=i+d;if(j<0||j>=R.order.length)return;R.order.splice(i,1);R.order.splice(j,0,it);layout()};
  up.onclick=()=>shift(-1);dn.onclick=()=>shift(1);
  r.addEventListener('pointerdown',e=>{if(R.done||e.target.closest('.mv'))return;r.setPointerCapture(e.pointerId);const rc=box.getBoundingClientRect();drag={r,it,dy:e.clientY-rc.top-R.order.indexOf(it)*STEP};r.classList.add('drag')});
  r.addEventListener('pointermove',e=>{if(!drag||drag.r!==r)return;const rc=box.getBoundingClientRect(),y=clamp(e.clientY-rc.top-drag.dy,0,(R.order.length-1)*STEP);r.style.transform='translateY('+y+'px)';
   const t2=clamp(Math.round(y/STEP),0,R.order.length-1),cur=R.order.indexOf(it);if(t2!==cur){R.order.splice(cur,1);R.order.splice(t2,0,it);layout(r)}});
  const end=()=>{if(drag&&drag.r===r){drag=null;r.classList.remove('drag');layout()}};r.addEventListener('pointerup',end);r.addEventListener('pointercancel',end);
 });
 const act=el('div','rank-act'),ok=el('button','primary','Prüfen');ok.id='chk';ok.onclick=check;act.append(ok);
 arena.append(hint,box,act);layout();
}
function layout(skip){R.order.forEach((it,i)=>{const r=R.rows.get(it);if(r!==skip)r.style.transform='translateY('+i*STEP+'px)';r.querySelector('.n').textContent=i+1})}
function check(){
 if(R.done)return;R.done=true;const n=R.order.length,cat=R.cat;let sum=0,right=0;
 R.order.forEach((it,i)=>{const c=R.correct.indexOf(it);sum+=Math.abs(i-c);if(i===c)right++;const r=R.rows.get(it);r.classList.add('rev',i===c?'ok':'no');r.querySelector('.v').textContent=cat.fmt(cat.val(it))});
 const pct=Math.round(100*(1-sum/Math.floor(n*n/2)));$('#chk').hidden=true;
 const rr=R;setTimeout(()=>{if(R===rr){rr.order=[...rr.correct];layout()}},900);
 record(pct>=70,pct,{list:R.order.map(x=>x.n)});
 feedback(pct,pct>=70,right===n?'Perfekte Reihenfolge!':right+' von '+n+' Plätzen richtig. Die richtige Reihenfolge siehst du oben.');
}
/* gemeinsam */
function record(ok,pct,d){hist.push({cat:R.cat,dir:R.dir,ok,pct,...d});if(ok){score++;streak++;best=Math.max(best,streak)}else{streak=0;lives--}header();if(cfg.rounds)$('#pb').style.width=hist.length/cfg.rounds*100+'%'}
const tier=p=>p>=85?'g':p>=55?'m':'b';
function feedback(pct,ok,text){
 fbw.innerHTML='';const f=el('div','fbx'+(ok?'':' bad')),p=el('div','pct '+tier(pct),'');p.innerHTML=pct+'<small style="font-size:16px;color:var(--muted)"> %</small>';
 const t=el('p','',text),nx=el('button','primary',(cfg.rounds&&hist.length>=cfg.rounds)||(!cfg.rounds&&lives<=0)?'Ergebnis':'Weiter');nx.onclick=next;nx.id='nx';
 f.append(p,t,nx);fbw.append(f);nx.focus({preventScroll:true});
}
document.addEventListener('keydown',e=>{if($('#game').hidden||!R)return;
 if(!R.done&&cfg.mode==='duel'){if(e.key==='ArrowLeft'||e.key==='1')answer(0);else if(e.key==='ArrowRight'||e.key==='2')answer(1)}
 else if(!R.done&&cfg.mode==='rank'&&e.key==='Enter')check()});

/* ---------- Ergebnis ---------- */
function finish(){
 show('result');const n=hist.length;if(!n){show('setup');return}
 const avg=Math.round(hist.reduce((a,h)=>a+h.pct,0)/n),duelMode=cfg.mode==='duel';
 $('#rs').textContent=duelMode?avg+' %':avg+' %';
 $('#rt').textContent=(duelMode?'Trefferquote':'Ø Genauigkeit der Reihenfolge')+(cfg.rounds?'':' · Endlos-Serie: '+best)+' – '+(avg>=90?'außergewöhnlich.':avg>=75?'stark.':avg>=55?'solide.':'da ist noch Luft nach oben.');
 const st=$('#rst');st.innerHTML='';
 const stats=[[duelMode?'Treffer':'Gute Ranglisten (≥ 70 %)',score+' von '+n],['Beste Serie',best+''],['Beste Kategorie',bestCat()],['Schwierigste Kategorie',worstCat()]];
 stats.forEach(([l,v])=>{const d=el('div','stat',l);d.append(el('b','',v));st.append(d)});
 const Ls=$('#rl');Ls.innerHTML='';
 hist.forEach(h=>{const r=el('div','li');const t=el('span','');t.textContent=duelMode?h.a+' ↔ '+h.b:h.list.join(' › ');const sm=el('small','',h.cat[h.dir]);t.append(sm);r.append(t,el('span','p '+tier(h.pct),h.pct+' %'));Ls.append(r)});
}
function agg(){const m={};hist.forEach(h=>{const k=(h.cat.t==='stadt'?'Städte · ':'Länder · ')+h.cat.lab;(m[k]=m[k]||[]).push(h.pct)});return Object.entries(m).map(([k,v])=>[k,v.reduce((a,b)=>a+b,0)/v.length,v.length])}
const bestCat=()=>{const a=agg().sort((x,y)=>y[1]-x[1]||y[2]-x[2])[0];return a?a[0]+' ('+Math.round(a[1])+' %)':'–'};
const worstCat=()=>{const a=agg().sort((x,y)=>x[1]-y[1]||y[2]-x[2])[0];return a?a[0]+' ('+Math.round(a[1])+' %)':'–'};
})();
