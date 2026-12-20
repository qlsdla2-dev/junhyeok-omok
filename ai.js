import {line,wins,candidates} from './engine.js';
function value(b,n,i,s){let total=0,threes=0,fours=0;
 for(const d of line(b,n,i,s)){if(d.length>=5)return 10000000;
  const table=[[0,0,0],[0,2,3],[0,15,60],[0,180,1300],[0,12000,80000]];
  total+=table[d.length][d.open];if(d.length===3&&d.open===2)threes++;if(d.length===4&&d.open>0)fours++;
 }
 if(threes>=2||fours>=2||fours&&threes)total+=15000;
 const x=i%n,y=Math.floor(i/n),mid=(n-1)/2;return total+Math.max(0,n-Math.abs(x-mid)-Math.abs(y-mid))*.4}
function ranked(b,n,s){const list=candidates(b,n).map(i=>{const a=value(b,n,i,s),d=value(b,n,i,-s);return {i,a,d,score:a+d*.85}});
 return list.sort((a,b)=>b.score-a.score)}
self.onmessage=e=>{try{const {b,n,s,level}=e.data,list=ranked(b,n,s);
 if(!list.length){self.postMessage({done:true});return}
 if(level<=3){const k=Math.min(list.length,level===1?12:level===2?7:4);self.postMessage({done:true,i:list[Math.floor(Math.random()*k)].i});return}
 const win=list.find(v=>v.a>=10000000),block=list.find(v=>v.d>=10000000);
 if(win||block){self.postMessage({done:true,i:(win||block).i});return}
 let choice=list[0].i,best=-Infinity;const end=Date.now()+1300;
 for(const v of list.slice(0,Math.min(12,3+Math.floor(level/2)))){
  b[v.i]=s;let score=v.score;
  if(level>=9){const reply=ranked(b,n,-s)[0];if(reply)score-=reply.a*(level>=15?.75:.5)}
  b[v.i]=0;score+=Math.random()*(21-level)*12;
  if(score>best){best=score;choice=v.i}self.postMessage({i:choice,done:false});if(Date.now()>end)break
 }self.postMessage({i:choice,done:true});
 }catch(e){self.postMessage({done:true,error:true})}};