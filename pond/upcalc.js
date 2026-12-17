const UPC=(()=>{
const Rg=8.314,KH25=Math.log(2)/(400*365.25*86400),KH100=Math.log(2)/(5.5*7*86400);
const EA=Rg*Math.log(KH100/KH25)/(1/298.15-1/373.15),K25=2.51e-3,DH=10.2e3;
const kh=T=>KH25*Math.exp(-EA/Rg*(1/(T+273.15)-1/298.15));
const Keq=T=>K25*Math.exp(-DH/Rg*(1/(T+273.15)-1/298.15));
const psat=T=>3.17*Math.exp(40660/Rg*(1/298.15-1/(T+273.15)));
// set values (置いた)
const C1=1e-8,EVAP=0.005,DEPTH=1,MONO=1e-5,CFILM=20,RH=0.2,TW=12*3600,CLAYX=10,CAT=30,HCOS=0.024,PCOS=1e-3,KAW=300;
const xn=l=>(1+Math.sqrt(1+4*l))/2;
function calc(p){
  const day=86400,tau=p.tau*day,td=p.td*3600;
  const F=1/(1-Math.min(0.9,EVAP*p.tau/DEPTH));
  const cin=C1*p.L,cp=cin*F,cw=cp*(p.clay?CLAYX:1);
  const G=cp*1000*DEPTH,cov=Math.min(1,G/MONO),cd=CFILM*cov;
  const aw=Math.min(0.95,Math.max(1e-3,RH*psat(25)/psat(p.T)));
  const f=(p.ph-7)/3,phs=Math.pow(6,f),R=10*Math.pow(0.005,f),cat=p.salt?CAT:1;
  const k=kh(p.T)*cat*phs,K=Keq(p.T);
  const lamD=K*cd/aw,lamW=K*cw;
  let Nd=1,t2=Infinity,frac=0;
  if(p.wet&&cd>0){
    const pe=1-1/xn(lamD),tauR=1/(k*(2*K*cd*(1-pe)+aw)),kw=kh(Math.min(p.Tw,100))*cat*phs;
    const n=Math.max(1,Math.min(5000,Math.floor(tau/(td+TW))));let q=0;
    const a=Math.exp(-td/tauR),b=Math.exp(-kw*TW);
    for(let i=0;i<n;i++){q=pe+(q-pe)*a;if(i<n-1)q*=b}
    const j=phs*K*cd;Nd=1+(1/(1-q)-1)*j/(j+R);frac=q/pe;t2=tauR;
  }
  const A=HCOS*PCOS*(p.G/100)*F,Na=Math.max(1,0.72*Math.sqrt(KAW*A));
  const Nw=xn(lamW);
  return{N:Math.max(Nd,Na,Nw),Nd,Na,Nw,cin,cp,cov,cd,aw,lamD,A,F,tauR:t2,frac,hl:Math.log(2)/(kh(p.T)*cat*phs),ringRatio:R/(phs*K*cd||1e-30)};
}
const LEVERS=[
 {k:'wet',name:'乾かすかどうか',ll:'乾かさない',hl:'乾かす',lo:false,hi:true},
 {k:'T',name:'乾かす場所の温度',ll:'低い',hl:'高い',lo:25,hi:150},
 {k:'ph',name:'pH(中性→アルカリ)',ll:'中性',hl:'アルカリ',lo:7,hi:10},
 {k:'td',name:'1回に乾いている時間',ll:'短い',hl:'長い',lo:1,hi:720},
 {k:'Tw',name:'濡れている間の温度',ll:'熱い',hl:'冷たい',lo:100,hi:25},
 {k:'tau',name:'流れの速さ',ll:'遅い',hl:'速い',lo:3650,hi:1/24},
 {k:'L',name:'雷の回数(原料の量)',ll:'少ない',hl:'多い',lo:0.01,hi:1e4},
 {k:'G',name:'火山ガス(つなぐ材料)',ll:'なし',hl:'多い',lo:0,hi:100},
 {k:'salt',name:'塩と銅',ll:'なし',hl:'あり',lo:false,hi:true},
 {k:'clay',name:'粘土',ll:'なし',hl:'あり',lo:false,hi:true}];
function rank(p){return LEVERS.map(l=>{const a=calc({...p,[l.k]:l.lo}).N,b=calc({...p,[l.k]:l.hi}).N;return{...l,a,b,eff:Math.log10(Math.max(a,b)/Math.min(a,b)),better:b>=a?'hi':'lo'}}).sort((x,y)=>y.eff-x.eff)}
return{calc,rank,LEVERS,kh,Keq};
})();
if(typeof module!=='undefined')module.exports=UPC;
