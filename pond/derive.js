const U=require('./upcalc.js');
const bases={
 '池のまま':{L:1,G:0,tau:30,T:25,td:12,wet:false,Tw:25,ph:7,salt:false,clay:false},
 '乾湿・80℃・中性':{L:1,G:0,tau:365,T:80,td:12,wet:true,Tw:25,ph:7,salt:false,clay:false},
 '乾湿・80℃・pH10':{L:1,G:0,tau:365,T:80,td:12,wet:true,Tw:25,ph:10,salt:false,clay:false},
 '乾湿・130℃・pH10・雷多':{L:100,G:0,tau:365,T:130,td:12,wet:true,Tw:25,ph:10,salt:false,clay:false},
 '乾湿・130℃・pH10・熱いまま濡れる':{L:1,G:0,tau:365,T:130,td:12,wet:true,Tw:100,ph:10,salt:false,clay:false},
 '乾湿・130℃・中性':{L:1,G:0,tau:365,T:130,td:12,wet:true,Tw:25,ph:7,salt:false,clay:false},
 '池+火山ガス':{L:1,G:100,tau:30,T:25,td:12,wet:false,Tw:25,ph:7,salt:false,clay:false}};
for(const[n,p]of Object.entries(bases)){const r=U.calc(p);console.log('\n##',n,'N=',r.N.toFixed(2),'Nd',r.Nd.toFixed(2),'cov',r.cov.toExponential(1),'aw',r.aw.toExponential(1),'frac',r.frac.toFixed(2),'tauR h',(r.tauR/3600).toPrecision(2),'ring',r.ringRatio.toPrecision(2));
 for(const l of U.rank(p))console.log(l.name.padEnd(18),l.a.toFixed(2),'->',l.b.toFixed(2),'x'+(10**l.eff).toPrecision(3),l.better)}
