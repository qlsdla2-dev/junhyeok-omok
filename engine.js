export const SIZES=[13,15,19];
const dirs=[[1,0],[0,1],[1,1],[1,-1]];
export function empty(n=15){if(!SIZES.includes(n)&&n!==9)throw Error('판 크기');return Array(n*n).fill(0)}
export function line(b,n,i,s){const x=i%n,y=Math.floor(i/n),out=[];
 for(const [dx,dy] of dirs){let a=0,c=0,open=0;
  for(const sign of [-1,1]){let u=x+dx*sign,v=y+dy*sign,k=0;
   while(u>=0&&u<n&&v>=0&&v<n&&b[v*n+u]===s){k++;u+=dx*sign;v+=dy*sign}
   if(u>=0&&u<n&&v>=0&&v<n&&!b[v*n+u])open++;
   if(sign<0)a=k;else c=k}
  out.push({length:1+a+c,open,dx,dy})}
 return out}
export function wins(b,n,i,s){return line(b,n,i,s).some(d=>d.length>=5)}
export function replay(n,moves){const b=empty(n);if(!Array.isArray(moves)||moves.length>n*n)throw Error('기보');let s=1,done='';
 for(const i of moves){if(done||!Number.isInteger(i)||i<0||i>=b.length||b[i])throw Error('불법 수');
 b[i]=s;if(wins(b,n,i,s))done=(s===1?'흑':'백')+' 승리!';else if(!b.includes(0))done='무승부';s=-s}
 return {b,s,done}}
export function candidates(b,n){if(!b.some(Boolean))return [Math.floor(n/2)*n+Math.floor(n/2)];
 const seen=new Set();b.forEach((v,i)=>{if(!v)return;const x=i%n,y=Math.floor(i/n);
 for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++){const u=x+dx,w=y+dy;if(u>=0&&u<n&&w>=0&&w<n&&!b[w*n+u])seen.add(w*n+u)}});
 return [...seen]}