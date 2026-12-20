import {empty,replay,wins,line,candidates,SIZES} from './engine.js';
import {lessons} from './lessons.js';
import {getGrowthLevel,setGrowthLevel,growthLabel,recordGrowth} from './growth.js';
const $=id=>document.getElementById(id);
const names=['유치원',...Array.from({length:6},(_,i)=>'초등 '+(i+1)+'학년'),...Array.from({length:3},(_,i)=>'중학생 '+(i+1)+'학년'),...Array.from({length:3},(_,i)=>'고등학생 '+(i+1)+'학년'),...Array.from({length:4},(_,i)=>'대학생 '+(i+1)+'학년'),'박사','교수','프로 선수'];
const hints=['자유롭게 돌을 골라요.','내 돌을 조금 더 이어요.','가까운 돌을 살펴요.','네 돌을 만들 자리를 봐요.','상대의 네 돌을 살펴요.','공격과 수비를 비교해요.','중앙의 자리를 살펴요.','열린 세 돌을 살펴요.','상대의 응수를 예상해요.','여러 후보를 비교해요.','두 방향의 공격을 살펴요.','상대의 승리 자리를 막아요.','끊어진 줄을 살펴요.','다음 수의 위협을 비교해요.','공격과 수비를 함께 봐요.','유력한 응수를 살펴요.','여러 후보를 깊게 봐요.','두 갈래 위협을 비교해요.','위협을 더 꼼꼼히 살펴요.','현재 가장 깊게 비교해요.'];
const growthKey='junhyeok-omok-player-level',fixedKey='junhyeok-omok-fixed-level',modeKey='junhyeok-omok-ai-mode';let aiMode=localStorage.getItem(modeKey)==='fixed'?'fixed':'adaptive';
let soundPosition=null;let view='home',mode='ai',side=1,level=getGrowthLevel(aiMode==='adaptive'?growthKey:fixedKey,aiMode==='adaptive'?1:9),size=15,active={mode,side,level:getGrowthLevel(growthKey,1),size},state=replay(15,[]),moves=[],started=false,worker=null,timer=null,thinking=false,elapsed=0,clock=null,li=0,attempt=false,finished=false,exampleBoard=null,growthRecorded=false;
function show(v){if(view==='game'&&clock!==null){elapsed+=Date.now()-clock;clock=null}view=v;
 for(const id of ['home','setup','game','learn'])$(id).hidden=id!==v;
 $('nav').hidden=v==='home';document.querySelectorAll('[data-view]').forEach(b=>b.classList.toggle('selected',b.closest('nav')&&b.dataset.view===v));
 document.querySelectorAll('[data-resume]').forEach(b=>b.hidden=!started);
 if(v==='game'){if(!state.done)clock=Date.now();render();maybeAI()}window.scrollTo(0,0)}
document.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>show(b.dataset.view));
document.querySelectorAll('[data-resume]').forEach(b=>b.onclick=()=>show('game'));
function choices(){for(const b of document.querySelectorAll('[data-mode]'))b.classList.toggle('selected',b.dataset.mode===mode);
 for(const b of document.querySelectorAll('[data-side]'))b.classList.toggle('selected',+b.dataset.side===side);
 for(const b of document.querySelectorAll('[data-size]'))b.classList.toggle('selected',+b.dataset.size===size);
 $('aiPanel').hidden=mode!=='ai';document.querySelectorAll('[data-ai-mode]').forEach(b=>{b.classList.toggle('selected',b.dataset.aiMode===aiMode);b.setAttribute('aria-pressed',String(b.dataset.aiMode===aiMode))});$('levelSetting').hidden=aiMode==='adaptive';$('hint').textContent=aiMode==='adaptive'?'AI 모드 · '+level+'단계 '+growthLabel(level)+' · 이기면 +1, 지면 −1':'수준 선택 · '+level+'단계 '+growthLabel(level)+'로 고정'}
for(const b of document.querySelectorAll('[data-mode]'))b.onclick=()=>{mode=b.dataset.mode;choices()};for(const b of document.querySelectorAll('[data-ai-mode]'))b.onclick=()=>{aiMode=b.dataset.aiMode;try{localStorage.setItem(modeKey,aiMode)}catch(e){};level=getGrowthLevel(aiMode==='adaptive'?growthKey:fixedKey,aiMode==='adaptive'?1:9);$('level').value=level;choices()};
for(const b of document.querySelectorAll('[data-side]'))b.onclick=()=>{side=+b.dataset.side;choices()};
for(const b of document.querySelectorAll('[data-size]'))b.onclick=()=>{size=+b.dataset.size;choices()};
names.forEach((n,i)=>{const o=document.createElement('option');o.value=i+1;o.textContent=(i+1)+'단계 · '+n;$('level').append(o);
 const p=document.createElement('p');p.textContent=(i+1)+'단계 · '+n+' — '+hints[i];$('descriptions').append(p)});
$('level').onchange=()=>{level=setGrowthLevel(fixedKey,+$('level').value,9);choices()};$('help').onclick=()=>$('helpDialog').showModal();$('level').value=level;choices();
for(const b of document.querySelectorAll('[data-close]'))b.onclick=()=>$(b.dataset.close).close();
function stop(){if(worker){worker.terminate();worker=null}clearTimeout(timer);thinking=false}
function duration(){return elapsed+(clock===null?0:Date.now()-clock)}
setInterval(()=>{const s=Math.floor(duration()/1000);$('time').textContent='대국 시간 '+String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0')},250);
function grid(n){let d='';for(let i=0;i<n;i++){d+='M'+(i+.5)+' .5V'+(n-.5)+' M.5 '+(i+.5)+'H'+(n-.5)+' '}
 let dots='';const a=n>=15?3:3;for(const x of [a,Math.floor(n/2),n-1-a])for(const y of [a,Math.floor(n/2),n-1-a])dots+='<circle cx="'+(x+.5)+'" cy="'+(y+.5)+'" r=".13" fill="#80552e"/>';
 return '<svg class="gridlines" viewBox="0 0 '+n+' '+n+'" aria-hidden="true"><path d="'+d+'" fill="none" stroke="#80552e" stroke-width=".035"/>'+dots+'</svg>'}
function coord(i,n){return String.fromCharCode(65+i%n)+(Math.floor(i/n)+1)}
function board(el,b,n,last,click,mark=-1){el.style.setProperty('--n',n);el.innerHTML=grid(n);const frag=document.createDocumentFragment();
 for(let i=0;i<b.length;i++){const p=b[i],bt=document.createElement('button');bt.className='point'+(i===last?' last':'')+(i===mark?' wrong':'');
 bt.setAttribute('aria-label',coord(i,n)+' '+(p===1?'흑돌':p===-1?'백돌':'빈 점'));
 if(p){const st=document.createElement('span');st.className='stone '+(p===1?'black':'white');bt.append(st)}
 bt.onclick=()=>click(i);frag.append(bt)}el.append(frag)}
function human(){return active.mode==='human'||state.s===active.side}
function render(){if(!started)return;const position=state.b.join("");if(soundPosition!==null&&position!==soundPosition)playMoveSound();soundPosition=position;
 board($('board'),state.b,active.size,moves.at(-1)??-1,i=>{if(!thinking&&!state.done&&human()&&!state.b[i])play(i)});
 const bottom=active.mode==='human'?1:active.side;
 for(const [id,s,label] of [['bottom',bottom,active.mode==='human'?'1P':'플레이어'],['top',-bottom,active.mode==='human'?'2P':'AI · '+active.level+'단계 '+growthLabel(active.level)]]){
  const e=$(id);e.textContent=label+' · '+(s===1?'⚫ 흑':'⚪ 백')+(!state.done&&s===state.s?' · 차례':'');e.classList.toggle('active',!state.done&&s===state.s)}
 let status=state.done||(thinking?'컴퓨터가 생각 중…':(state.s===1?'흑':'백')+' 차례예요.');
 if(active.mode==='ai'&&!growthRecorded&&state.done){growthRecorded=true;if(state.done==='무승부')status+=' · AI 단계 유지';else{const winner=state.done.startsWith('흑')?1:-1,aiWon=winner===-active.side;if(active.aiMode==='adaptive'){const result=recordGrowth(growthKey,aiWon,1);level=result.next;$('level').value=level;choices();status+=' · 다음 AI 단계 '+level+' '+growthLabel(level)}else status+=' · '+active.level+'단계 유지'}}
 $('status').textContent=status;
 $('undo').disabled=!moves.length;
}
function play(i){if(!Number.isInteger(i)||i<0||i>=state.b.length||state.b[i]||state.done)return;
 moves.push(i);state=replay(active.size,moves);
 if(state.done&&clock!==null){elapsed+=Date.now()-clock;clock=null}render();maybeAI()}
function maybeAI(){if(!started||view!=='game'||state.done||human()||thinking)return;
 thinking=true;render();let latest=null;const strong=active.level>=9;let usedFallback=false;
 function finish(){if(!thinking)return;stop();const i=Number.isInteger(latest)&&!state.b[latest]?latest:candidates(state.b,active.size)[0];if(i!==undefined)play(i);else render()}
 function localFallback(){if(!strong||usedFallback){finish();return}usedFallback=true;clearTimeout(timer);if(worker)worker.terminate();try{worker=new Worker('./ai.js',{type:'module'});worker.onmessage=e=>{if(Number.isInteger(e.data.i))latest=e.data.i;if(e.data.done&&strong&&!Number.isInteger(e.data.i)){localFallback();return}if(e.data.done)finish()};worker.onerror=finish;worker.postMessage({b:state.b,n:active.size,s:state.s,level:active.level});timer=setTimeout(finish,2200)}catch(e){finish()}}
 try{worker=new Worker(strong?'./rapfi-worker.js':'./ai.js',strong?undefined:{type:'module'});worker.onmessage=e=>{if(e.data.loading){$('status').textContent='오목 엔진을 처음 불러오고 있어요. (약 40MB)';return}if(e.data.ready){$('status').textContent='Rapfi가 수를 읽고 있어요.';clearTimeout(timer);timer=setTimeout(localFallback,Math.max(12000,active.level*1300));return}if(e.data.error){localFallback();return}if(Number.isInteger(e.data.i))latest=e.data.i;if(e.data.done)finish()};worker.onerror=localFallback;worker.postMessage({b:state.b.slice(),n:active.size,s:state.s,level:active.level});timer=setTimeout(localFallback,strong?120000:2200)}catch(e){localFallback()}
}
$('start').onclick=()=>{stop();level=getGrowthLevel(aiMode==='adaptive'?growthKey:fixedKey,aiMode==='adaptive'?1:9);$('level').value=level;choices();active={mode,side,level,size,aiMode};state=replay(size,[]);moves=[];elapsed=0;clock=null;growthRecorded=false;started=true;show('game')};
$('undo').onclick=()=>{if(!moves.length)return;stop();moves.pop();state=replay(active.size,moves);
 if(active.mode==='ai'&&state.s!==active.side&&moves.length){moves.pop();state=replay(active.size,moves)}
 if(clock===null&&!state.done&&view==='game')clock=Date.now();render();maybeAI()};
function leave(){ $('app').classList.remove('full');$('fullMenu').hidden=true;if(document.fullscreenElement)document.exitFullscreen().catch(()=>{})}
$('fullscreen').onclick=()=>{$('app').classList.add('full');$('fullMenu').hidden=false;if($('app').requestFullscreen)$('app').requestFullscreen().catch(()=>{})};
document.addEventListener('fullscreenchange',()=>{if(!document.fullscreenElement)leave()});
$('fullMenu').onclick=()=>$('menu').showModal();$('exit').onclick=()=>{$('menu').close();leave()};
$('settings').onclick=()=>{leave();stop();show('setup')};
for(const b of document.querySelectorAll('[data-action]'))b.onclick=()=>{$('menu').close();$(b.dataset.action).click()};
const key='junhyeok-omok-saves';
function saves(){try{return JSON.parse(localStorage.getItem(key)||'[]')}catch(e){return []}}
function record(){return {version:1,active,moves,elapsed:duration(),date:new Date().toISOString()}}
function load(r){if(!r||r.version!==1||!SIZES.includes(r.active?.size))throw Error();const next=replay(r.active.size,r.moves);
 stop();active={mode:r.active.mode==='human'?'human':'ai',side:r.active.side===-1?-1:1,level:Math.min(20,Math.max(1,+r.active.level||1)),size:r.active.size,aiMode:r.active.aiMode==='fixed'?'fixed':'adaptive'};
 ({mode,side,level,size}=active);$('level').value=level;choices();state=next;moves=r.moves.slice();elapsed=Math.max(0,Number(r.elapsed)||0);clock=null;started=true;growthRecorded=!!next.done;
 $('saveDialog').close();leave();show('game')}
function list(){const box=$('saves');box.textContent='';saves().forEach(r=>{const row=document.createElement('div');row.className='save-row';const p=document.createElement('span'),b=document.createElement('button');
 p.textContent=new Date(r.date).toLocaleString('ko-KR');b.textContent='이어 두기';b.onclick=()=>{try{load(r)}catch(e){$('saveMsg').textContent='기보를 읽지 못했어요.'}};row.append(p,b);box.append(row)})}
function openSave(){$('localSave').hidden=!started;$('export').hidden=!started;$('saveMsg').textContent='';list();$('saveDialog').showModal()}
$('save').onclick=$('load').onclick=$('homeLoad').onclick=openSave;
$('localSave').onclick=()=>{try{const a=saves();if(a.length>=30){$('saveMsg').textContent='기보 파일을 받아 주세요.';return}a.unshift(record());localStorage.setItem(key,JSON.stringify(a));$('saveMsg').textContent='저장했어요!';list()}catch(e){$('saveMsg').textContent='저장하지 못했어요.'}};
$('export').onclick=()=>{const url=URL.createObjectURL(new Blob([JSON.stringify(record())],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download='junhyeok.omok';a.click();setTimeout(()=>URL.revokeObjectURL(url),30000)};
$('file').onchange=async function(){const f=this.files[0];if(!f)return;try{if(f.size>1000000)throw Error();load(JSON.parse(await f.text()))}catch(e){$('saveMsg').textContent='기보 파일을 읽지 못했어요.'}finally{this.value=''}};
let results={};try{results=JSON.parse(localStorage.getItem('junhyeok-omok-lessons')||'{}')||{}}catch(e){}
function mark(v){results[li]=v;try{localStorage.setItem('junhyeok-omok-lessons',JSON.stringify(results))}catch(e){}numbers()}
function numbers(){const el=$('numbers');el.textContent='';lessons.forEach((l,i)=>{const b=document.createElement('button');b.textContent=i+1;b.title=l.title;b.classList.toggle('selected',i===li);if(results[i])b.dataset.result=results[i];b.onclick=()=>{li=i;lesson()};el.append(b)})}
function feedback(ok){$('feedback').className=ok?'good':'bad';$('feedback').textContent=ok?'잘했어요!':'다시 생각해 봐요.';
 if(ok){finished=true;if(!attempt)mark('O');$('next').disabled=false}else{attempt=true;mark('X')}}
function lesson(){attempt=false;finished=false;const l=lessons[li];$('lessonTitle').textContent=(li+1)+'강 · '+l.title;$('lessonText').textContent=l.text;$('feedback').textContent='';$('answers').textContent='';$('example').hidden=!l.goal;
 const q=document.createElement('p');q.textContent=l.question||l.q;$('answers').append(q);
 if(l.goal){exampleBoard=empty(9);for(const [x,y,s] of l.stones)exampleBoard[y*9+x]=s;
  board($('example'),exampleBoard,9,-1,i=>{if(finished||exampleBoard[i])return;
   const b=exampleBoard.slice(),s=l.goal==='block'?-1:1;b[i]=s;
   const ok=l.goal==='open'?line(b,9,i,s).some(d=>d.length===4&&d.open===2):wins(b,9,i,s);
   if(ok){exampleBoard[i]=1;board($('example'),exampleBoard,9,i,()=>{});feedback(true)}else feedback(false);
  });
 }else l.a.forEach((a,i)=>{const b=document.createElement('button');b.textContent=a;b.onclick=()=>{if(!finished)feedback(i===l.correct)};$('answers').append(b)});
 $('prev').disabled=li===0;$('next').disabled=true;$('next').textContent=li===lessons.length-1?'대국하기':'다음 →';numbers()}
$('prev').onclick=()=>{if(li>0){li--;lesson()}};$('next').onclick=()=>{if(!finished)return;if(li===lessons.length-1)show('setup');else{li++;lesson()}};
lesson();show('home');

function toHome(){if(started&&!state.done&&!confirm("대국이 끝나지 않았어요. 대국을 종료하고 메인 화면으로 갈까요?"))return;document.getElementById("menu").close();stop();leave();show("home")}
function restartMatch(){if(started&&!state.done&&!confirm("진행 중인 대국을 다시 시작할까요?"))return;document.getElementById("menu").close();document.getElementById("start").click()}
document.getElementById("homeGame").onclick=toHome;document.getElementById("restart").onclick=document.getElementById("menuRestart").onclick=restartMatch;

let moveSoundContext=null;function playMoveSound(){try{if(!moveSoundContext)moveSoundContext=new(window.AudioContext||window.webkitAudioContext)();if(moveSoundContext.state==="suspended")moveSoundContext.resume();const c=moveSoundContext,o=c.createOscillator(),g=c.createGain();o.type="sine";o.frequency.value=420;g.gain.setValueAtTime(.05,c.currentTime);g.gain.exponentialRampToValueAtTime(.001,c.currentTime+.09);o.connect(g);g.connect(c.destination);o.start();o.stop(c.currentTime+.1)}catch(e){}}document.getElementById("board").addEventListener("pointerdown",()=>{try{if(!moveSoundContext)moveSoundContext=new(window.AudioContext||window.webkitAudioContext)();if(moveSoundContext.state==="suspended")moveSoundContext.resume()}catch(e){}});
