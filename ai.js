import {line,wins,candidates} from './engine.js';
const patterns=[[0,0,0],[0,2,5],[0,22,85],[0,260,2200],[0,18000,160000]];
function value(b,n,i,s){
 let total=0,threes=0,fours=0;
 for(const d of line(b,n,i,s)){if(d.length>=5)return 100000000;
  total+=patterns[d.length][Math.min(2,d.open)];
  if(d.length===3&&d.open===2)threes++;
  if(d.length===4&&d.open>0)fours++;
 }
 if(threes>=2)total+=18000;
 if(fours>=2||fours&&threes)total+=50000;
 const x=i%n,y=Math.floor(i/n),mid=(n-1)/2;
 return total+Math.max(0,n-Math.abs(x-mid)-Math.abs(y-mid))*.6;
}
function ranked(b,n,s,limit=16){return candidates(b,n).map(i=>({i,attack:value(b,n,i,s),defend:value(b,n,i,-s)}))
 .sort((a,b)=>Math.max(b.attack,b.defend*.99)-Math.max(a.attack,a.defend*.99)).slice(0,limit)}
self.onmessage=e=>{try{
 const {b,n,s,level}=e.data,lv=Math.max(1,Math.min(20,+e.data.level||1)),list=ranked(b,n,s,Math.max(14,Math.floor(n*1.2)));
 if(!list.length){self.postMessage({done:true});return}
 const win=list.find(v=>v.attack>=100000000),block=list.find(v=>v.defend>=100000000);
 if(win||block){self.postMessage({done:true,i:(win||block).i});return}
 if(lv<=2){const k=Math.min(list.length,lv===1?14:8);self.postMessage({done:true,i:list[Math.floor(Math.random()*k)].i});return}
 const width=lv<=5?6:lv<=9?8:lv<=14?11:15;
 const replyWidth=lv<=9?4:lv<=14?7:10;
 const depth=lv<=5?0:lv<=10?1:2;
 const noise=lv<=5?100:lv<=9?35:lv<=14?8:0;
 const end=Date.now()+(lv>=15?1700:lv>=10?1200:700);
 let best=-Infinity,choice=list[0].i;
 for(const v of list.slice(0,width)){
  b[v.i]=s;
  let score=v.attack+v.defend*.95;
  if(depth>=1){const replies=ranked(b,n,-s,replyWidth);const worst=Math.max(0,...replies.map(r=>r.attack));
   score-=worst*(lv>=15?.98:.82);
   if(depth>=2&&worst<100000000&&lv>=15){const reply=replies[0];if(reply){b[reply.i]=-s;
    const next=ranked(b,n,s,5);score+=Math.max(0,...next.map(q=>q.attack))*.28;b[reply.i]=0}}
  }
  b[v.i]=0;
  const adjusted=score+(noise?Math.random()*noise:0);
  if(adjusted>best){best=adjusted;choice=v.i}
  self.postMessage({i:choice,done:false});if(Date.now()>end)break
 }
 self.postMessage({i:choice,done:true});
 }catch(err){self.postMessage({done:true,error:true})}
};