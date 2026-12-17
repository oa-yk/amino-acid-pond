const SIM=(()=>{
const W=900,H=540,SKY=26,D=9,RC=11,REP=8,PM=0.003;let RT=220,RR=90,KP=0.12;
const Rg=8.314;
const KH25=Math.log(2)/(400*365.25*86400);
const KH100=Math.log(2)/(5.5*7*86400);
const EA=Rg*Math.log(KH100/KH25)/(1/298.15-1/373.15);
const K25=2.51e-3,DH=10.2e3;
const kh=T=>KH25*Math.exp(-EA/Rg*(1/(T+273.15)-1/298.15));
const Keq=T=>K25*Math.exp(-DH/Rg*(1/(T+273.15)-1/298.15));
const psat=T=>3.17*Math.exp(40660/Rg*(1/298.15-1/(T+273.15)));
const RH=0.2,CFILM=20,CAT=30,KA=0.3,KW=1e-3,KACT=1/60,KWF=1e-5,THOT=225;
const PHS={7:1,10:8.4/1.4},PHD={7:10,10:0.05};
const TY=['G','A','D','E'];
const st={T:130,water:100,ph:10,salt:false,clay:false,vent:false,gas:0,tf:1,phys:true,speed:8,wetdry:true,freeze:false,flow:false,flowRate:1/3600,feed:false,c0:0.1};
let chains=[],flat=[],uid=0,clock=0,ETA=0.5,nRingMade=0,nTmpl=0,flash=0,boltX=0;
const CS=12,GX=Math.ceil(W/CS),GY=Math.ceil(H/CS);
const gh=new Int32Array(GX*GY),gn=new Int32Array(6000);
const gs=()=>(Math.random()+Math.random()+Math.random()-1.5)*2;
function cellXY(b){return[Math.min(GX-1,Math.max(0,b.x/CS|0)),Math.min(GY-1,Math.max(0,b.y/CS|0))]}
function grid(list){gh.fill(-1);for(let i=0;i<list.length;i++){const[cx,cy]=cellXY(list[i]);const k=cy*GX+cx;gn[i]=gh[k];gh[k]=i}}
function near(b,list,cb){const[cx,cy]=cellXY(b);for(let y=cy-1;y<=cy+1;y++){if(y<0||y>=GY)continue;for(let x=cx-1;x<=cx+1;x++){if(x<0||x>=GX)continue;let j=gh[y*GX+x];while(j>=0){cb(list[j],j);j=gn[j]}}}}
function mk(b){return{id:++uid,b,act:false,ring:false,tmpl:false,seq:null,gone:false,done:false,tg:null,cp:null,to:0}}
function seqOf(c){if(c.seq===null)c.seq=c.b.map(x=>TY[x.t]).join('');return c.seq}
function rtype(w){const r=Math.random();let a=0;for(let i=0;i<4;i++){a+=w[i];if(r<a)return i}return 0}
function reindex(){flat=[];for(const c of chains)for(let i=0;i<c.b.length;i++){const b=c.b[i];b.c=c;b.i=i;flat.push(b)}}
function alive(){let M=0,n=0;for(const c of chains)if(!c.ring){M+=c.b.length;n++}return[M,n]}
let topNow=SKY;
function env(){
  let[M]=alive();M=Math.max(M,1);
  const cb=st.c0*M/300,wsat=Math.min(1,cb/3);
  let L=1,c,aw,Af,film=false,ice=0,state;
  if(st.water>=40){const t=(100-st.water)/60;L=Math.exp(Math.log(wsat)*t);c=cb/L;aw=1/(1+0.018*c);Af=Math.max(0.2,L);state=L>0.5?'池':'濃い液'}
  else{const t=(40-st.water)/40;const ad=Math.min(0.95,Math.max(1e-3,RH*psat(25)/psat(st.T)));c=3*Math.pow(CFILM/3,t);aw=0.95*Math.pow(ad/0.95,t);Af=0.2;film=true;state=aw>0.3?'湿った膜':'乾いた膜'}
  if(!film&&st.T<0){const cl=Math.min(3,-st.T/1.86);if(cl>c){ice=1-c/cl;Af=Math.max(0.2,Af*(1-ice));c=cl}aw=Math.min(aw,Math.exp(-0.00969*-st.T));state='氷の間の水'}
  const top=H-(H-SKY)*Af,area=W*(H-top),kap=ETA*Math.PI*RC*RC/area;
  const cat=st.salt?CAT:1,phs=PHS[st.ph],vent=st.vent&&!film;
  const rate=T=>{const k=kh(T)*cat*phs;return{kS:k*aw,kF:k*Keq(T)*c/(kap*M),kA:KA*c/(kap*M),kD:(st.dkpOff?1e-30:PHD[st.ph])*kh(T)*cat,kO:k*aw,kAc:st.gas/100*KACT,kW:KW}};
  const actOn=st.gas>0||(st.feed&&st.flow)||chains.some(x=>x.act);const fastAct=st.gas>0||chains.some(x=>x.act&&!x.slow);
  const zs=[rate(st.T)];if(vent)zs.push(rate(THOT));
  const Fc=Math.min(Math.max(st.tf,1),1000);
  let dt=Infinity;
  for(const z of zs){dt=Math.min(dt,PM/z.kS,PM/z.kD,0.9/(z.kF*Fc));if(actOn){if(z.kAc>0)dt=Math.min(dt,0.01/z.kAc);if(fastAct)dt=Math.min(dt,0.01/z.kW);dt=Math.min(dt,0.01/KWF,0.9/(z.kA*Fc))}}
  if(st.flow)dt=Math.min(dt,3e-4/st.flowRate);
  const pr=z=>({s:z.kS*dt,pf:z.kF*dt,pa:z.kA*dt,dkp:z.kD*dt,op:z.kO*dt,ac:z.kAc*dt,de:z.kW*dt,deF:KWF*dt});
  const bulk=pr(zs[0]),hot=vent?pr(zs[1]):bulk;
  const lam=Keq(st.T)*c/aw;
  return{fl:st.flow?st.flowRate*dt:0,M,c,aw,Af,film,ice,state,top,area,kap,dt,bulk,hot,vent,lam,xth:(1+Math.sqrt(1+4*lam))/2,hl:Math.log(2)/(kh(st.T)*cat*phs*aw),
    zone:b=>vent&&Math.abs(b.x-W/2)<50?hot:bulk};
}
function place(e,n,w,yTop){for(let i=0;i<n;i++){const y0=yTop??e.top;chains.push(mk([{x:8+Math.random()*(W-16),y:y0+6+Math.random()*(H-y0-12),t:rtype(w)}]))}}
const W0=[.4,.3,.15,.15];
function frag(e,str,act){const x0=10+Math.random()*(W-60),y0=(e.top+8)+Math.random()*(H-e.top-16);const c=mk(str.split('').map((ch,i)=>({x:x0+i*D,y:y0,t:TY.indexOf(ch)})));c.act=act;c.slow=act;chains.push(c)}
function reset(seed,fr){motif=seed||'';chains=[];uid=0;clock=0;nRingMade=0;nTmpl=0;const e=env();topNow=e.top;
  if(fr){const h=seed.length>>1;for(let i=0;i<36;i++){frag(e,seed.slice(0,h),true);frag(e,seed.slice(h),false)}}else place(e,300,W0);
  if(seed){for(let k=0;k<(fr?2:3);k++){const x0=120+Math.random()*(W-300),y0=topNow+40+Math.random()*(H-topNow-80);chains.push(mk(seed.split('').map((ch,i)=>({x:x0+i*D,y:y0,t:TY.indexOf(ch)}))))}}
  reindex()}
let sub=0;
function assign(){for(const c of chains){c.tg=null;c.cp=null}if(st.tf<=1)return;
  const temps=chains.filter(c=>!c.ring&&c.b.length>=4);
  const cs=chains.filter(c=>!c.ring).sort((a,b)=>b.b.length-a.b.length);
  for(const A of cs){if(A.cp)continue;const s=seqOf(A),n=s.length,m=A.b[n-1];let best=null,bo=0,bd=RT*RT;
    for(const T of temps){if(T===A||T.cp||T.tg||T.b.length<=n)continue;const ts=seqOf(T);const o=n===1?(ts[0]===s?0:-1):ts.indexOf(s);if(o<0||o+n>=ts.length)continue;
      const q=T.b[o+n];const d=(q.x-m.x)**2+(q.y-m.y)**2;if(d<bd){best=T;bo=o;bd=d}}
    if(best){A.tg=best;A.to=bo;best.cp=A}}}
function nrm(T,i){const a=T.b[Math.max(0,i-1)],b=T.b[Math.min(T.b.length-1,i+1)];let dx=b.x-a.x,dy=b.y-a.y;const d=Math.hypot(dx,dy)||1;return[-dy/d*10,dx/d*10]}
function pull(){if(st.tf<=1)return;const kp=KP*Math.min(1,Math.log10(st.tf)/2);
  for(const A of chains){const T=A.tg;if(!T)continue;if(T.gone||T.ring||A.gone||A.to+A.b.length>T.b.length){A.tg=null;continue}const n=A.b.length,o=A.to;
    for(let i=0;i<n;i++){const[nx,ny]=nrm(T,o+i),p=A.b[i],q=T.b[o+i];p.x+=(q.x+nx-p.x)*kp;p.y+=(q.y+ny-p.y)*kp}
    if(o+n<T.b.length){const[nx,ny]=nrm(T,o+n),q=T.b[o+n],tx=q.x+nx,ty=q.y+ny,ts=seqOf(T);
      for(const M of chains){const L=M.b.length;if(L>4||M.ring||M.tg||M===A||M===T||o+n+L>ts.length)continue;const b=M.b[0];if(L===1?b.t!==q.t:ts.substr(o+n,L)!==seqOf(M))continue;const d2=(b.x-tx)**2+(b.y-ty)**2;if(d2<RR*RR){b.x+=(tx-b.x)*kp*1.5;b.y+=(ty-b.y)*kp*1.5}}}}}
function move(e){if(sub++%10===0)assign();
  topNow=e.top;const sig=1.15*Math.sqrt((Math.max(st.T,-20)+273)/298),cx=W/2;
  for(const b of flat){let m=1;if(st.clay&&b.y>H-16)m=.25;b.x+=gs()*sig*m;b.y+=gs()*sig*m;
    if(st.clay&&b.y>H-110)b.y+=.22;
    if(e.vent){const dx=b.x-cx,sg=dx>0?1:-1;if(Math.abs(dx)<42)b.y-=1.3;else if(b.y<e.top+50)b.x+=sg*.6;else if(b.y>H-50)b.x-=sg*.6;else b.y+=.35}}
  pull();
  for(let it=0;it<3;it++)for(const c of chains){const a=c.b;for(let i=1;i<a.length;i++){const p=a[i-1],q=a[i];let dx=q.x-p.x,dy=q.y-p.y;const d=Math.hypot(dx,dy)||.01,k=(d-D)/d*.5;dx*=k;dy*=k;p.x+=dx;p.y+=dy;q.x-=dx;q.y-=dy}}
  grid(flat);
  for(let i=0;i<flat.length;i++){const b=flat[i];near(b,flat,(o,j)=>{if(j<=i)return;if(o.c===b.c&&Math.abs(o.i-b.i)===1)return;let dx=o.x-b.x,dy=o.y-b.y;const d2=dx*dx+dy*dy;if(d2>=REP*REP||d2===0)return;const d=Math.sqrt(d2),k=(REP-d)/d*.5;dx*=k;dy*=k;b.x-=dx;b.y-=dy;o.x+=dx;o.y+=dy})}
  for(const b of flat){if(b.x<4)b.x=4;if(b.x>W-4)b.x=W-4;if(b.y<e.top+4)b.y=e.top+4;if(b.y>H-4)b.y=H-4}
}
function react(e){
  for(const c of chains)c.done=false;
  const ends=[];for(const c of chains)if(!c.ring)ends.push(c.b[0]);
  grid(ends);
  const F=Math.max(1,st.tf);let contacts=0;
  for(const A of chains){if(A.ring||A.done||A.gone)continue;const ce=A.b[A.b.length-1],z=e.zone(ce);const cand=[];
    near(ce,ends,f=>{const B=f.c;if(B===A||B.done||B.gone||B.ring)return;if((f.x-ce.x)**2+(f.y-ce.y)**2>RC*RC)return;cand.push(B)});
    for(const B of cand){contacts++;const base=A.act?z.pa:z.pf,r=Math.random();let ok=r<base,tm=false;
      if(!ok&&F>1&&A.tg&&r<Math.min(1,base*F)&&seqOf(A.tg).substr(A.to,A.b.length+B.b.length)===seqOf(A)+seqOf(B)){ok=true;tm=true}
      if(ok){if(B.cp&&B.cp.tg===B)B.cp.tg=null;A.b=A.b.concat(B.b);A.act=B.act;A.slow=B.slow;A.seq=null;A.tmpl=tm;if(tm)nTmpl++;A.done=true;B.gone=true;break}}}
  const L=chains.length;
  for(let k=0;k<L;k++){const A=chains[k];if(A.gone||A.ring)continue;const n=A.b.length;if(n<2)continue;let tc=null;
    for(let i=0;i<n-1;i++){const z=e.zone(A.b[i]),r=Math.random();let cut=r<z.s;
      if(!cut&&st.phys&&F>1&&A.tg&&r<Math.min(1,z.s*F))cut=true
      if(cut){A.tg=null;const C=mk(A.b.slice(i+1));C.act=A.act;C.slow=A.slow;A.act=false;A.b=A.b.slice(0,i+1);A.seq=null;A.tmpl=false;chains.push(C);break}}}
  const L2=chains.length;
  for(let k=0;k<L2;k++){const A=chains[k];if(A.gone)continue;const z=e.zone(A.b[0]);
    if(A.ring){if(Math.random()<z.op)A.ring=false;continue}
    if(A.b.length>=2&&Math.random()<z.dkp){nRingMade++;if(A.b.length===2){A.ring=true;A.act=false;A.tmpl=false}else{const R=mk(A.b.slice(0,2));R.ring=true;chains.push(R);A.b=A.b.slice(2);A.seq=null;A.tmpl=false}continue}
    if(!A.act){if(z.ac>0&&Math.random()<z.ac){A.act=true;A.slow=false}}else if(Math.random()<(A.slow?z.deF:z.de))A.act=false}
  chains=chains.filter(c=>!c.gone&&c.b.length>0);
  reindex();return contacts;
}
function calibrate(){const keep=st.water;st.water=100;chains=[];const e=env();place(e,300,W0);reindex();let tot=0,stp=0;const e2={...e,vent:false};
  const saveT=st.T;
  for(let s=0;s<60;s++){move(e2);if(s<10)continue;grid(flat);let cnt=0;for(const b of flat)near(b,flat,o=>{if(o!==b&&(o.x-b.x)**2+(o.y-b.y)**2<=RC*RC)cnt++});tot+=cnt;stp++}
  const n=flat.length,expct=n*(n-1)*Math.PI*RC*RC/e.area;ETA=tot/stp/expct;st.water=keep;st.T=saveT;return ETA}
function flow(e){if(!st.flow)return;for(const c of chains)if(Math.random()<e.fl)c.gone=true;chains=chains.filter(c=>!c.gone);let u=0;for(const c of chains)u+=c.b.length;
  if(st.feed&&motif){const h=motif.length>>1;if(u<300-motif.length){frag(e,motif.slice(0,h),true);frag(e,motif.slice(h),false)}}
  else if(u<300){const k=Math.min(300-u,3);for(let i=0;i<k;i++)chains.push(mk([{x:8+Math.random()*(W-16),y:e.top+6+Math.random()*30,t:rtype(W0)}]))}}
function step(e){move(e);react(e);flow(e);reindex();clock+=e.dt}
function lightning(e){if(flat.length>1400)return;boltX=60+Math.random()*(W-120);flash=1;place(e,40,[.5,.3,.1,.1],e.top);reindex()}
let motif='';function setMotif(m){motif=m}
function stats(){let mot=0;const hist=new Array(22).fill(0);let M=0,n=0,mx=0,rings=0,tmpl=0;const seqs=new Map();
  for(const c of chains){if(c.ring){rings++;continue}const L=c.b.length;M+=L;n++;mx=Math.max(mx,L);hist[Math.min(L,21)]+=L;if(c.tmpl)tmpl++;if(motif&&seqOf(c)===motif)mot++;
    if(L>=4){const s=seqOf(c);const o=seqs.get(s)||{n:0,t:0};o.n++;if(c.tmpl)o.t++;seqs.set(s,o)}}
  const reps=[...seqs].filter(([s,o])=>o.n>=2&&o.t>=1).sort((a,b)=>b[1].n-a[1].n||b[0].length-a[0].length);
  return{xn:M/Math.max(n,1),mx,n,M,rings,tmpl,hist,reps,mot}}
return{tune(a,b,c){RT=a;RR=b;KP=c},W,H,SKY,D,st,env,reset,step,move,react,calibrate,lightning,stats,TY,kh,Keq,
  get chains(){return chains},get clock(){return clock},set clock(v){clock=v},get nRingMade(){return nRingMade},get nTmpl(){return nTmpl},
  get flash(){return flash},set flash(v){flash=v},get boltX(){return boltX},get ETA(){return ETA}};
})();
if(typeof module!=='undefined')module.exports=SIM;
