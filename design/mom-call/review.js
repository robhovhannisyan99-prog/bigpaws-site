'use strict';
const byId=id=>document.getElementById(id);
const bear=byId('bear'), params=new URLSearchParams(location.search);
const poses=[[0,'Rest'],[6,'Load'],[20,'First call'],[32,'Second call'],[53,'Catch'],[63,'Settle']];
const takes={
  v2:{name:'Mom_call_v2',title:'Revised call',text:'Mom looks toward Cub and shifts back before the forepaws lift. The second call opens the jaw farther. The paws return to the floor in succession.',watch:'In Side, compare the muzzle and chest at frames 6 and 20. In Three-quarter, follow the gaps between her wrists and belly through both calls. Step from 53 to 55 for the landing.'},
  original:{name:'Mom_call',title:'Original call',text:'The torso rises in a single motion, then holds through two small jaw pulses before lowering.',watch:'Pause at frame 6 and switch takes to compare the preparation. Compare frame 32 from Three-quarter to see how much the jaw opens and where the forepaws hang.'}
};
const cameras={side:'88deg 87deg 2.45m','three-quarter':'-40deg 83deg 2.45m',front:'0deg 86deg 2.45m'};
let take=Object.hasOwn(takes,params.get('take'))?params.get('take'):'v2';
let view=Object.hasOwn(cameras,params.get('view'))?params.get('view'):'three-quarter';
let ready=false, running=!matchMedia('(prefers-reduced-motion: reduce)').matches, frame=0, raf, revision=0;
function updateURL(){
 if(!location.protocol.startsWith('http'))return;
 const u=new URL(location.href);u.searchParams.set('take',take);u.searchParams.set('view',view);history.replaceState(null,'',u);
}
function display(f){frame=f;byId('frame').value=f;byId('number').textContent=String(f).padStart(2,'0')+' / 63';}
function clock(){if(!running||!ready)return;display(Math.max(0,Math.min(63,Math.round(bear.currentTime*30))));raf=requestAnimationFrame(clock);}
function playing(on){
 running=on;cancelAnimationFrame(raf);byId('play').textContent=on?'Pause':'Play';
 if(!ready)return;
 if(on){bear.play();clock();}else bear.pause();
}
function applyFrame(f){
 // The viewer scales absolute seeks by its mixer speed. Seek in clip time.
 bear.timeScale=1;
 bear.currentTime=Math.min(f/30,bear.duration-.000001);
 bear.timeScale=Number(byId('speed').value);
}
function seek(f){
 playing(false);display((f+64)%64);
 if(ready)applyFrame(frame);
}
async function choose(next){
 const f=frame,on=running,request=++revision;take=next;
 document.querySelectorAll('[data-take]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.take===take)));
 byId('takeName').textContent=takes[take].title;byId('description').textContent=takes[take].text;byId('watch').textContent=takes[take].watch;
 if(ready){
  cancelAnimationFrame(raf);bear.pause();
  bear.animationName=takes[take].name;
  await bear.updateComplete;
  if(request!==revision)return;
  applyFrame(f);
  playing(on);if(!on)display(f);
 }
 updateURL();
}
function camera(next){view=next;document.querySelectorAll('[data-view]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.view===view)));bear.cameraOrbit=cameras[view];if(ready)bear.jumpCameraToGoal();updateURL();}
function fail(){byId('feedback').textContent='The 3D model could not load. The revised film is available below.';}
bear.addEventListener('load',()=>{
 ready=Object.values(takes).every(t=>bear.availableAnimations.includes(t.name));
 if(!ready){fail();return;}
 byId('feedback').textContent='';for(const id of ['play','prev','next','frame'])byId(id).disabled=false;
 choose(take);camera(view);
});
bear.addEventListener('error',fail);
bear.addEventListener('camera-change',event=>{
 if(event.detail.source==='user-interaction')document.querySelectorAll('[data-view]').forEach(b=>b.setAttribute('aria-pressed','false'));
});
for(const [f,label] of poses){const b=document.createElement('button');b.textContent=f+' · '+label;b.onclick=()=>seek(f);byId('beats').append(b);}
document.querySelectorAll('[data-take]').forEach(b=>b.onclick=()=>choose(b.dataset.take));
document.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>camera(b.dataset.view));
byId('play').onclick=()=>playing(!running);byId('prev').onclick=()=>seek(frame-1);byId('next').onclick=()=>seek(frame+1);
byId('frame').oninput=e=>seek(Number(e.target.value));byId('speed').onchange=e=>bear.timeScale=Number(e.target.value);
choose(take);camera(view);
async function start(){
 await customElements.whenDefined('model-viewer');
 if(location.protocol!=='file:'){bear.src='Mom-call.glb';return;}
 // The studio's embedded library is also usable when the mockup is opened from disk.
 for(const src of ['../../anim/study-clips.js','../../anim/study-models.js','../mom-call.js','../mom-call-v2.js']){
  await new Promise((ok,fail)=>{const s=document.createElement('script');s.onload=ok;s.onerror=fail;s.src=src;document.head.append(s);});
 }
 bear.src=await window.bearStudyModel('Mom_call_v2');
}
start().catch(fail);
