{
const U=UPC,$=id=>document.getElementById(id);
const P={L:1,G:0,tau:30,T:25,Tw:25,td:12,wet:false,ph:7,salt:false,clay:false};
const BEST={L:1,G:0,tau:365,T:130,Tw:25,td:12,wet:true,ph:10,salt:false,clay:false};
const PLAIN={L:1,G:0,tau:30,T:25,Tw:25,td:12,wet:false,ph:7,salt:false,clay:false};
const sup='⁰¹²³⁴⁵⁶⁷⁸⁹⁻';
function sci(x){if(x>=0.01&&x<1000)return String(Number(x.toPrecision(2)));const e=Math.floor(Math.log10(x)),m=x/10**e;return m.toFixed(1)+'×10'+String(e).split('').map(d=>d==='-'?'⁻':sup[d]).join('')}
function dur(h){if(h<1)return Math.round(h*60)+'分';if(h<48)return Number(h.toPrecision(2))+'時間';const d=h/24;if(d<365)return Number(d.toPrecision(2))+'日';const y=d/365;return y<1e4?Number(y.toPrecision(2))+'年':'1万年以上'}
const SL={'u-L':[v=>P.L=10**v,()=>Math.log10(P.L),()=>'×'+sci(P.L)+(P.L===1?'(地球の平均)':'')],
 'u-G':[v=>P.G=+v,()=>P.G,()=>P.G?P.G+'%(火口の近くで100%)':'なし'],
 'u-tau':[v=>P.tau=10**v,()=>Math.log10(P.tau),()=>dur(P.tau*24)+'で池の水が入れ替わる'],
 'u-T':[v=>P.T=+v,()=>P.T,()=>P.T+'℃'],'u-Tw':[v=>P.Tw=+v,()=>P.Tw,()=>P.Tw+'℃'],
 'u-td':[v=>P.td=10**v,()=>Math.log10(P.td),()=>'1回に'+dur(P.td)+'(濡れるのは12時間)'],
 'u-ph':[v=>P.ph=+v,()=>P.ph,()=>'pH '+P.ph.toFixed(1)]};
function sync(){for(const id in SL){$(id).value=SL[id][1]();$(id.replace('u-','uo-')).textContent=SL[id][2]()}
  $('ub-wet').setAttribute('aria-pressed',P.wet);$('ub-salt').setAttribute('aria-pressed',P.salt);$('ub-clay').setAttribute('aria-pressed',P.clay);
  const dis=!P.wet;for(const id of['u-T','u-Tw','u-td'])$(id).closest('.row').style.opacity=dis?.45:1;
  out()}
let R=null;
function out(){R=U.calc(P);const s=(id,v)=>{$(id).textContent=v};
  s('u-cin',sci(R.cin)+' M');s('u-cp',sci(R.cp)+' M');
  s('u-cov',P.wet?(R.cov>=1?'1層以上':sci(R.cov)+'層'):'乾かない');
  s('u-aw',P.wet?sci(R.aw):'1(水の中)');
  s('u-ring',P.wet?sci(R.ringRatio)+(R.ringRatio>1?'(輪が勝つ)':'(鎖が勝つ)'):'—');
  s('u-tr',P.wet?dur(R.tauR/3600):'—');s('u-A',P.G?sci(R.A)+' M':'なし');s('u-N',R.N.toFixed(2)+'個');
  bars()}
function bars(){const r=U.rank(P),mx=Math.max(1,...r.map(x=>x.eff));
  $('ubars').innerHTML=r.map(l=>{const f=10**l.eff,w=Math.max(0.6,l.eff/mx*100),end=l.better==='hi'?l.hi:l.lo;
    const lab=l.better==='hi'?l.hl:l.ll;
    const tx=f<1.05?'ほぼ変わらない':'×'+Number(f.toPrecision(2))+'(「'+lab+'」が長い)';
    return`<div class="bar"><span class="bn">${l.name}</span><span class="bt"><i style="width:${w}%"></i></span><span class="bv">${tx}</span></div>`}).join('')}
for(const id in SL)$(id).addEventListener('input',e=>{SL[id][0](e.target.value);sync()});
$('ub-wet').addEventListener('click',()=>{P.wet=!P.wet;sync()});$('ub-salt').addEventListener('click',()=>{P.salt=!P.salt;sync()});$('ub-clay').addEventListener('click',()=>{P.clay=!P.clay;sync()});
$('u-best').addEventListener('click',()=>{Object.assign(P,BEST);sync()});$('u-plain').addEventListener('click',()=>{Object.assign(P,PLAIN);sync()});
$('u-send').addEventListener('click',()=>{if(typeof window.SENDPOND==='function')window.SENDPOND({T:P.wet?P.T:25,ph:P.ph>=8.5?10:7,wetdry:P.wet,salt:P.salt,clay:P.clay,gas:Math.round(100*Math.min(1,R.A/0.5)),c0:Math.min(1,Math.max(1e-3,R.cp))});
  const t=document.querySelector('.stage');if(t)t.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'})});
// drawing
const cv=$('upc'),cx=cv.getContext('2d'),UW=900,UH=300;let tk=0,bolt=0,bx=0,lvl=1,dir=-1;
const pts=Array.from({length:90},()=>({u:Math.random(),o:(Math.random()-.5)*10,k:Math.random()<.5?0:1}));
const riv=u=>{const x=170+u*600,y=150+Math.sin(u*5)*18+u*60;return[x,y]};
function size(){const w=cv.clientWidth,d=devicePixelRatio||1;cv.width=Math.round(w*d);cv.height=Math.round(w*UH/UW*d);cv.style.height=(w*UH/UW)+'px'}
new ResizeObserver(size).observe(cv);
function draw(){const sc=cv.width/UW;cx.setTransform(sc,0,0,sc,0,0);tk++;
  const sky=cx.createLinearGradient(0,0,0,UH);sky.addColorStop(0,'#1d3b55');sky.addColorStop(1,'#2f5c5a');cx.fillStyle=sky;cx.fillRect(0,0,UW,UH);
  cx.fillStyle='rgba(255,236,170,.5)';cx.beginPath();cx.arc(830,40,18,0,7);cx.fill();
  cx.fillStyle='rgba(220,230,235,.55)';for(const[x,y,r]of[[300,40,26],[330,34,30],[365,42,24],[560,30,22],[590,26,28]]){cx.beginPath();cx.arc(x,y,r,0,7);cx.fill()}
  const rate=Math.min(0.5,0.02*Math.pow(P.L,0.35));if(Math.random()<rate&&bolt<=0){bolt=1;bx=280+Math.random()*340}
  if(bolt>0){cx.strokeStyle=`rgba(255,240,150,${bolt})`;cx.lineWidth=2.5;cx.beginPath();let x=bx,y=55;cx.moveTo(x,y);while(y<150){y+=16;x+=(Math.random()-.5)*26;cx.lineTo(x,y)}cx.stroke();bolt-=.08}
  cx.fillStyle='#3b2c25';cx.beginPath();cx.moveTo(0,260);cx.lineTo(70,110);cx.lineTo(120,110);cx.lineTo(220,260);cx.fill();
  cx.fillStyle='#ff7a3c';cx.fillRect(78,106,34,6);
  if(P.G>0){for(let i=0;i<6;i++){const t=(tk*0.6+i*40)%240;cx.fillStyle=`rgba(230,220,150,${(1-t/240)*P.G/160})`;cx.beginPath();cx.arc(95+t*0.5,100-t*0.35,10+t*0.12,0,7);cx.fill()}}
  cx.fillStyle='#41604a';cx.fillRect(0,250,UW,50);
  cx.strokeStyle='#2c7f8d';cx.lineWidth=16;cx.lineCap='round';cx.beginPath();for(let u=0;u<=1;u+=0.02){const[x,y]=riv(u);u?cx.lineTo(x,y):cx.moveTo(x,y)}cx.stroke();
  if(P.wet){lvl+=dir*0.004;if(lvl<0.05){lvl=0.05;dir=1}if(lvl>1){lvl=1;dir=-1}}else lvl=1;
  cx.fillStyle='#8a7350';cx.beginPath();cx.ellipse(800,262,92,26,0,0,7);cx.fill();
  const wg=cx.createLinearGradient(0,240,0,290);wg.addColorStop(0,'#2a97a3');wg.addColorStop(1,'#145a66');cx.fillStyle=wg;cx.beginPath();cx.ellipse(800,262,88*Math.sqrt(lvl),24*Math.sqrt(lvl),0,0,7);cx.fill();
  if(P.wet&&P.T>60){cx.fillStyle=`rgba(255,110,60,${Math.min(.35,(P.T-60)/250)})`;cx.beginPath();cx.ellipse(800,262,92,26,0,0,7);cx.fill()}
  const sp=0.0008*Math.pow(30/P.tau,0.3),den=Math.min(90,Math.max(6,30+8*Math.log10(P.L)));
  for(let i=0;i<pts.length;i++){const p=pts[i];if(p.k===1&&!P.G)continue;if(p.k===0&&i>den)continue;p.u+=sp*(0.8+0.4*((i%5)/5));if(p.u>1)p.u-=1;
    const[x,y]=riv(p.u);cx.fillStyle=p.k?'#ffd24a':'#eef3f1';cx.beginPath();cx.arc(x,y+p.o*0.8,p.k?2.4:2.8,0,7);cx.fill()}
  cx.font='13px "Zen Kaku Gothic New",sans-serif';cx.fillStyle='rgba(240,248,246,.92)';
  cx.fillText('火山ガス',40,92);cx.fillText('雷',bx||420,175);cx.fillText('川',420,215);cx.fillText(P.wet?(lvl<0.3?'池(乾いた膜)':'池(濡れている)'):'池',760,232);cx.fillText('↓ 下の池へ',780,296);
  cx.fillStyle='rgba(240,248,246,.7)';cx.fillText('白: アミノ酸　黄: つなぐ材料(硫化カルボニル)',12,22);
  requestAnimationFrame(draw)}
sync();size();requestAnimationFrame(draw);
}
