importScripts('./rapfi-single-simd128.js');
let busy=false;
self.onmessage=async event=>{
 if(busy)return;busy=true;
 const {b,n,level}=event.data;
 try{
  self.postMessage({loading:true});
  const engine=await Rapfi({locateFile:file=>new URL(file,self.location.href).href,onReceiveStdout:line=>{
   const m=String(line).trim().match(/^(\d+),(\d+)$/);
   if(m)self.postMessage({i:Number(m[2])*n+Number(m[1]),done:true});
  }});
  self.postMessage({ready:true});
  engine.sendCommand('START '+n);
  engine.sendCommand('INFO rule 0');
  engine.sendCommand('INFO timeout_turn '+(level<11?180+level*35:565+(level-11)*65));
  engine.sendCommand('BOARD');
  for(let i=0;i<b.length;i++)if(b[i])engine.sendCommand((i%n)+','+Math.floor(i/n)+','+(b[i]===1?1:2));
  engine.sendCommand('DONE');
 }catch(error){self.postMessage({error:true,done:true})}
};
