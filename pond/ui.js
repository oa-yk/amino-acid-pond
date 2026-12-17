{
const S=SIM,st=S.st,W=S.W,H=S.H,$=id=>document.getElementById(id);
const COL=['#eef3f1','#5fd3b8','#ff7b5a','#ffd24a'];
const BASE={T:25,water:100,ph:7,salt:false,clay:false,vent:false,gas:0,tf:1,phys:true,wetdry:false,freeze:false,flow:false,feed:false,c0:0.1};
const PRESETS=[
 {id:'pond',name:'池のまま(25℃)',set:{}},
 {id:'dry7',name:'乾かす(130℃・中性)',set:{T:130,water:0}},
 {id:'wd',name:'乾湿のくり返し(130℃・pH10)',set:{T:130,ph:10,wetdry:true}},
 {id:'vent',name:'熱水の噴き出し口',set:{T:5,vent:true}},
 {id:'ft',name:'凍結と融解',set:{T:-10,freeze:true}},
 {id:'gas',name:'火山ガスと粘土',set:{gas:60,clay:true}},
 {id:'rep',name:'鋳型で写す(断片をつなぐ)',set:{ph:10,tf:1000,flow:true,feed:true,c0:0.003},seed:'GADEAGDE',frag:true}];
let cur=PRESETS[2],running=true,last=null,frame=0,series=[],wdT=0,wdH=0,ftT=20,ftH=0;
const icePts=Array.from({length:70},()=>[Math.random(),Math.random(),6+Math.random()*10,Math.random()*6]);
const saltPts=Array.from({length:160},()=>[Math.random(),Math.random()]);
const cv=$('pond'),ctx=cv.getContext('2d');
const pre=$('presets');
pre.innerHTML=PRESETS.map(p=>`<button data-p="${p.id}" aria-pressed="false">${p.name}</button>`).join('');
function fmtN(x){if(!isFinite(x))return'—';if(x>=1000)return Math.round(x).toLocaleString('ja-JP');if(x>=1)return String(Number(x.toPrecision(3)));if(x>=0.01)return String(Number(x.toPrecision(2)));
  const ex=Math.floor(Math.log10(x)),m=x/10**ex,sup='⁰¹²³⁴⁵⁶⁷⁸⁹';return m.toFixed(1)+'×10⁻'+String(-ex).split('').map(d=>sup[d]).join('')}
function fmtT(s){if(!isFinite(s))return'—';const y=s/31557600,p=v=>Number(v.toPrecision(2)).toLocaleString('ja-JP');
  if(s<60)return p(s)+'秒';if(s<3600)return p(s/60)+'分';if(s<86400)return p(s/3600)+'時間';if(y<1)return p(s/86400)+'日';if(y<1e4)return p(y)+'年';if(y<1e8)return p(y/1e4)+'万年';if(y<1e12)return p(y/1e8)+'億年';return'1兆年以上'}
function sync(){
  $('i-water').value=st.water;$('i-T').value=st.T;$('i-c0').value=Math.log10(st.c0);$('i-gas').value=st.gas;$('i-tf').value=Math.log10(st.tf);$('i-speed').value=st.speed;
  $('o-water').textContent=st.water+'%';$('o-T').textContent=Math.round(st.T)+'℃'+(st.T>100&&st.water>=40?'(圧力をかけた水)':'');
  $('o-c0').textContent=fmtN(st.c0)+' M(水が満ちたとき)';$('o-gas').textContent=st.gas?st.gas+'%':'なし';
  $('o-tf').textContent=st.tf<=1.001?'なし':Math.round(st.tf)+'倍';$('o-speed').textContent='1こまに'+st.speed+'回';
  const pr={'b-ph':st.ph===10,'b-salt':st.salt,'b-clay':st.clay,'b-vent':st.vent,'b-wetdry':st.wetdry,'b-freeze':st.freeze,'b-flow':st.flow,'b-phys':st.phys,'pause':!running};
  for(const k in pr)$(k).setAttribute('aria-pressed',pr[k]);
  for(const b of pre.querySelectorAll('button'))b.setAttribute('aria-pressed',cur&&b.dataset.p===cur.id);
}
function apply(p){cur=p;Object.assign(st,BASE,p.set);wdT=0;wdH=0;ftT=-15;ftH=0;S.reset(p.seed,p.frag);series=[];last=S.env();sync();stats()}
pre.addEventListener('click',ev=>{const b=ev.target.closest('button');if(!b)return;apply(PRESETS.find(p=>p.id===b.dataset.p))});
const sl={'i-water':v=>{st.water=+v;st.wetdry=false},'i-T':v=>{st.T=+v;st.freeze=false},'i-c0':v=>{st.c0=10**+v},'i-gas':v=>{st.gas=+v},'i-tf':v=>{st.tf=10**+v},'i-speed':v=>{st.speed=+v}};
for(const id in sl)$(id).addEventListener('input',ev=>{sl[id](ev.target.value);if(id!=='i-speed')cur=null;sync()});
const tg={'b-ph':()=>st.ph=st.ph===10?7:10,'b-salt':()=>st.salt=!st.salt,'b-clay':()=>st.clay=!st.clay,'b-vent':()=>st.vent=!st.vent,'b-wetdry':()=>{st.wetdry=!st.wetdry;wdT=st.water>50?0:100;wdH=0},'b-freeze':()=>{st.freeze=!st.freeze;ftT=st.T>0?-15:20;ftH=0},'b-flow':()=>st.flow=!st.flow,'b-phys':()=>st.phys=!st.phys};
for(const id in tg)$(id).addEventListener('click',()=>{tg[id]();cur=null;sync()});
$('bolt').addEventListener('click',()=>{S.lightning(last||S.env())});
$('pause').addEventListener('click',()=>{running=!running;sync()});
$('restart').addEventListener('click',()=>{const k={...st};S.reset(cur?cur.seed:undefined,cur?cur.frag:false);Object.assign(st,k);series=[];last=S.env();stats()});
function autos(){
  if(st.wetdry){if(Math.abs(st.water-wdT)<0.6){st.water=wdT;if(++wdH>300){wdT=100-wdT;wdH=0}}else st.water+=st.water<wdT?0.6:-0.6;st.water=Math.round(st.water*10)/10}
  if(st.freeze){if(Math.abs(st.T-ftT)<0.3){st.T=ftT;if(++ftH>300){ftT=ftT<0?20:-15;ftH=0}}else st.T+=st.T<ftT?0.3:-0.3}
  if(st.wetdry||st.freeze){$('i-water').value=st.water;$('o-water').textContent=Math.round(st.water)+'%';$('i-T').value=st.T;$('o-T').textContent=Math.round(st.T)+'℃'}
}
const eqOK=()=>!(st.gas>0||last&&last.vent||st.feed);
function stats(){const s=S.stats(),e=last;if(!e)return;
  const set=(id,v)=>{$(id).textContent=v};
  set('r-state',e.state+'・'+Math.round(st.T)+'℃');set('r-c',fmtN(e.c)+' M');set('r-aw',fmtN(e.aw));set('r-lam',fmtN(e.lam));
  set('r-xn',s.xn.toFixed(2));set('r-th',eqOK()?e.xth.toFixed(2):'当てはまらない');set('r-mx',s.mx+'個');set('r-ring',s.rings+'組');
  set('r-cp',cur&&cur.seed&&cur.frag?s.mot+'本':s.tmpl+'本');set('r-hl',fmtT(e.hl));set('r-clock',fmtT(S.clock));set('r-rate',fmtT(e.dt*st.speed*60));
  series.push({xn:s.xn,th:eqOK()?e.xth:null,mx:s.mx,cp:cur&&cur.frag?s.mot:s.tmpl});if(series.length>300)series.shift();
  drawHist(s.hist,s.M);drawTS();
  const rl=$('replist');
  if(cur&&cur.frag){rl.innerHTML=`<span class="seq">${dots(cur.seed)}</span><span>この並びの鎖が ${s.mot} 本あります(最初は2本)。</span>`}
  else if(s.reps.length){rl.innerHTML=s.reps.slice(0,4).map(([q,o])=>`<span class="seq">${dots(q)}&nbsp;×${o.n}</span>`).join('')}
  else rl.textContent=st.tf>1?'鋳型で写された同じ並びの鎖は、まだ2本以上ありません。':'鋳型の強さを上げると、写された並びがここに出ます。';
}
function dots(q){return q.split('').map(ch=>`<i style="background:${COL[S.TY.indexOf(ch)]}"></i>`).join('')}
function cssv(n){return getComputedStyle(document.body).getPropertyValue(n).trim()}
function inkCol(){return getComputedStyle(document.body).color}
function prep(c,h){const w=c.clientWidth,d=devicePixelRatio||1;if(c.width!==Math.round(w*d)||c.height!==Math.round(h*d)){c.width=Math.round(w*d);c.height=Math.round(h*d)}const x=c.getContext('2d');x.setTransform(d,0,0,d,0,0);x.clearRect(0,0,w,h);return[x,w]}
function drawHist(hist,M){const c=$('hist'),h=170,[x,w]=prep(c,h);const ink=inkCol(),pl=34,pb=22,pw=w-pl-6,ph=h-pb-8;
  let mx=0.25;for(let i=1;i<22;i++)mx=Math.max(mx,hist[i]/M);mx=Math.ceil(mx*4)/4;
  x.font='12px "Zen Kaku Gothic New",sans-serif';x.fillStyle=ink;x.strokeStyle=ink;x.globalAlpha=.18;
  for(let k=0;k<=4;k++){const y=8+ph-ph*k/4;x.beginPath();x.moveTo(pl,y);x.lineTo(pl+pw,y);x.stroke()}x.globalAlpha=.7;
  for(let k=0;k<=4;k+=2){const y=8+ph-ph*k/4;x.fillText(Math.round(mx*k/4*100)+'%',0,y+4)}
  const bw=pw/21;for(let i=1;i<22;i++){const v=hist[i]/M,bh=ph*v/mx;x.globalAlpha=1;x.fillStyle=i===1?'#8fa9ab':'#ff6a4d';x.fillRect(pl+(i-1)*bw+1,8+ph-bh,bw-2,bh)}
  x.fillStyle=ink;x.globalAlpha=.7;for(const i of[1,5,10,15,20])x.fillText(String(i),pl+(i-1)*bw+bw/2-4,h-6);x.fillText('21+',pl+20*bw-2,h-6);x.globalAlpha=1}
function drawTS(){const c=$('ts'),h=170,[x,w]=prep(c,h);const ink=inkCol(),pl=34,pr=74,pb=10,pw=w-pl-pr,ph=h-pb-10;
  let mx=4;for(const p of series)mx=Math.max(mx,p.xn,p.th||0,p.mx,p.cp);mx=Math.ceil(mx/5)*5;
  x.font='12px "Zen Kaku Gothic New",sans-serif';x.strokeStyle=ink;x.fillStyle=ink;x.globalAlpha=.18;
  for(let k=0;k<=4;k++){const y=10+ph-ph*k/4;x.beginPath();x.moveTo(pl,y);x.lineTo(pl+pw,y);x.stroke()}x.globalAlpha=.7;for(let k=0;k<=4;k+=2)x.fillText(String(mx*k/4),0,10+ph-ph*k/4+4);x.globalAlpha=1;
  const n=Math.max(series.length,2),X=i=>pl+pw*i/(300-1)*(n<300?1:1),Y=v=>10+ph-ph*v/mx;
  const line=(key,col,wd,dash,lab)=>{x.strokeStyle=col;x.lineWidth=wd;x.setLineDash(dash);x.beginPath();let on=false,lx=0,ly=0;
    series.forEach((p,i)=>{const v=p[key];if(v==null){on=false;return}const px=X(i),py=Y(v);if(on)x.lineTo(px,py);else x.moveTo(px,py);on=true;lx=px;ly=py});x.stroke();x.setLineDash([]);
    if(series.length&&series[series.length-1][key]!=null){x.fillStyle=col;x.fillText(lab,lx+6,ly+4)}};
  line('mx','#3fa7a8',1.5,[],'最長');line('th',ink,1.5,[5,4],'理論');if(series.some(p=>p.cp>0))line('cp','#ff6fae',2,[],'写し');line('xn','#ff6a4d',2.5,[],'平均')}
function size(){const w=cv.clientWidth,d=devicePixelRatio||1;cv.width=Math.round(w*d);cv.height=Math.round(w*H/W*d);cv.style.height=(w*H/W)+'px'}
const ro=new ResizeObserver(()=>{size();if(last)stats()});ro.observe(cv);
function mix(a,b,t){const p=s=>[1,3,5].map(i=>parseInt(s.slice(i,i+2),16));const A=p(a),B=p(b);return`rgb(${A.map((v,i)=>Math.round(v+(B[i]-v)*t)).join(',')})`}
function draw(){const e=last;if(!e)return;const sc=cv.width/W;ctx.setTransform(sc,0,0,sc,0,0);
  ctx.fillStyle='#132429';ctx.fillRect(0,0,W,H);
  const top=e.top,g=ctx.createLinearGradient(0,top,0,H);
  if(e.film){const d=Math.min(1,Math.max(0,Math.log(e.aw/0.95)/Math.log(0.003/0.95)));g.addColorStop(0,mix('#3d6f6b','#b39a6a',d));g.addColorStop(1,mix('#21474a','#6f5a3a',d))}
  else{g.addColorStop(0,'#1b7d85');g.addColorStop(1,'#0a3843')}
  ctx.fillStyle=g;ctx.fillRect(0,top,W,H-top);
  if(st.T>40){ctx.fillStyle=`rgba(255,96,48,${Math.min(.22,(st.T-40)/900)})`;ctx.fillRect(0,top,W,H-top)}
  if(e.film){ctx.fillStyle='rgba(255,255,255,.35)';for(const[a,b]of saltPts)ctx.fillRect(a*W,top+b*(H-top),1.6,1.6)}
  if(st.salt){ctx.fillStyle='rgba(120,220,255,.55)';for(const[a,b]of saltPts.slice(0,60))ctx.fillRect(a*W+3,top+b*(H-top),2,2)}
  if(e.ice>0||(!e.film&&st.T<0)){const n=Math.round(icePts.length*Math.min(1,Math.max(e.ice,(-st.T)/15)));ctx.strokeStyle='rgba(230,248,255,.7)';ctx.fillStyle='rgba(220,244,255,.22)';
    for(const[a,b,r,ro2]of icePts.slice(0,n)){const cx=a*W,cy=top+b*(H-top);ctx.beginPath();for(let k=0;k<6;k++){const an=ro2+k*Math.PI/3;ctx.lineTo(cx+r*Math.cos(an),cy+r*Math.sin(an))}ctx.closePath();ctx.fill();ctx.stroke()}}
  ctx.strokeStyle='rgba(210,245,245,.55)';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(0,top);ctx.lineTo(W,top);ctx.stroke();
  if(st.clay){ctx.fillStyle='#9a6a42';ctx.fillRect(0,H-14,W,14);ctx.strokeStyle='rgba(60,35,15,.5)';ctx.lineWidth=1;for(let x=0;x<W;x+=14){ctx.beginPath();ctx.moveTo(x,H-14);ctx.lineTo(x+8,H);ctx.stroke()}}
  if(e.vent){const vg=ctx.createLinearGradient(W/2-50,0,W/2+50,0);vg.addColorStop(0,'rgba(255,120,40,0)');vg.addColorStop(.5,'rgba(255,120,40,.32)');vg.addColorStop(1,'rgba(255,120,40,0)');ctx.fillStyle=vg;ctx.fillRect(W/2-50,top,100,H-top);
    ctx.fillStyle='#2b1f1a';ctx.beginPath();ctx.moveTo(W/2-34,H);ctx.lineTo(W/2-12,H-34);ctx.lineTo(W/2+12,H-34);ctx.lineTo(W/2+34,H);ctx.fill()}
  const ch=S.chains;
  ctx.strokeStyle='rgba(255,111,174,.35)';ctx.lineWidth=1;ctx.setLineDash([2,3]);
  for(const c of ch){const T=c.tg;if(!T||T.gone)continue;const o=c.to||0;for(let i=0;i<c.b.length&&o+i<T.b.length;i++){ctx.beginPath();ctx.moveTo(c.b[i].x,c.b[i].y);ctx.lineTo(T.b[o+i].x,T.b[o+i].y);ctx.stroke()}}
  ctx.setLineDash([]);ctx.lineCap='round';
  for(const c of ch){if(c.b.length<2)continue;ctx.strokeStyle=c.ring?'#7d8b8f':c.tmpl?'#ff6fae':'rgba(232,245,243,.62)';ctx.lineWidth=c.tmpl?4:3;ctx.beginPath();ctx.moveTo(c.b[0].x,c.b[0].y);for(let i=1;i<c.b.length;i++)ctx.lineTo(c.b[i].x,c.b[i].y);ctx.stroke();
    if(c.ring){const a=c.b[0],b=c.b[1];ctx.strokeStyle='#9aa9ad';ctx.lineWidth=1.5;ctx.beginPath();ctx.arc((a.x+b.x)/2,(a.y+b.y)/2,8.5,0,7);ctx.stroke()}}
  for(const c of ch){for(const b of c.b){ctx.fillStyle=c.ring?'#7d8b8f':COL[b.t];ctx.beginPath();ctx.arc(b.x,b.y,4,0,7);ctx.fill()}
    if(c.act&&!c.ring){const b=c.b[c.b.length-1];ctx.strokeStyle='#fff7b0';ctx.lineWidth=2;ctx.beginPath();ctx.arc(b.x,b.y,7,0,7);ctx.stroke()}}
  if(S.flash>0){ctx.fillStyle=`rgba(255,250,220,${S.flash*.35})`;ctx.fillRect(0,0,W,H);ctx.strokeStyle=`rgba(255,240,150,${S.flash})`;ctx.lineWidth=3;ctx.beginPath();let x=S.boltX,y=0;ctx.moveTo(x,y);while(y<top){y+=22;x+=(Math.random()-.5)*36;ctx.lineTo(x,y)}ctx.stroke();S.flash=Math.max(0,S.flash-.04)}
  ctx.font='15px "Zen Kaku Gothic New",sans-serif';ctx.fillStyle='rgba(235,248,246,.9)';ctx.fillText(e.state+'  '+Math.round(st.T)+'℃'+(st.ph===10?'  pH10':'  中性'),12,Math.max(top+20,20));
  ctx.font='13px "Zen Kaku Gothic New",sans-serif';
  if(st.clay){ctx.fillStyle='#f3dcc0';ctx.fillText('粘土',W-44,H-20)}
  if(e.vent){ctx.fillStyle='#ffc9a8';ctx.fillText('噴き出し口 225℃',W/2+40,H-12)}
}
function loop(){if(running){autos();for(let s=0;s<st.speed;s++){last=S.env();S.step(last)}last=S.env();if(++frame%6===0)stats()}draw();requestAnimationFrame(loop)}
window.SENDPOND=o=>{cur=null;Object.assign(st,BASE,o);wdT=st.wetdry?0:100;wdH=0;ftT=-15;ftH=0;if(st.wetdry)st.water=100;S.reset();series=[];last=S.env();sync();stats()};
S.calibrate();size();apply(cur);requestAnimationFrame(loop);
}
