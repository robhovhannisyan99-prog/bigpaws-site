'use strict';
const takes = {
  walk: {
    title: 'Walk v2', fps: 25, count: 40,
    description: 'From the side, follow the near forepaw from touchdown at frame 1. By frame 17 the shoulder has travelled over the pad. Switch to Front to see the chest shift across it.',
    reference: 'The adult polar bear in the supplied Anim Ref side-view footage repeats its near forepaw reach at about 4.70 and 6.31 seconds. Foreground rocks hide the sole. That interval sets the tempo. The four contact windows in the chart are the authored timings for Mom.',
    paws: {RF:[1,26], LF:[21,26], RH:[33,25], LH:[13,25]},
    beats: [[1,'Forepaw lands'],[17,'Shoulder passes'],[27,'Forepaw lifts']]
  },
  run: {
    title: 'Run v2', fps: 50, count: 26,
    description: 'Watch the hind paws load in succession. The forepaws take over at frames 10 and 14. At frame 22 the last forepaw leaves the floor and all four paws gather beneath Mom.',
    reference: 'The supplied Martin Cvetkov animation repeats in 13 frames at 25 fps (0.52 seconds). Mom’s run uses the same duration, sampled at 50 fps. Its staggered contacts, reach and flight are authored for this rig. The reference is a CG animation.',
    paws: {RF:[10,9], LF:[14,8], RH:[1,9], LH:[4,8]},
    beats: [[4,'Hind support'],[14,'Fore support'],[22,'Flight']]
  }
};
const cameras = {side:'Side', 'three-quarter':'Three-quarter', front:'Front'};
const labels = {RF:'Right fore', LF:'Left fore', RH:'Right hind', LH:'Left hind'};
const el = id => document.getElementById(id);
const query = new URLSearchParams(location.search);
let gait = query.get('gait') === 'run' ? 'run' : 'walk';
let view = Object.hasOwn(cameras,query.get('view')) ? query.get('view') : 'side';
let video, frame = 1;
let wantsPlay = !matchMedia('(prefers-reduced-motion: reduce)').matches;
function displayFrame(value) {
  frame = value;
  const count = takes[gait].count;
  el('frame').value = String(value);
  el('number').textContent = String(value).padStart(2,'0')+' / '+count;
  el('contacts').style.setProperty('--position',((value-.5)*100/count)+'%');
}
function seek(value) {
  const take = takes[gait];
  value = (value-1+take.count)%take.count+1;
  wantsPlay = false;
  video.pause();
  displayFrame(value);
  if (video.readyState >= 1) video.currentTime = (value-.5)/take.fps;
}
function drawChart(take) {
  el('contacts').replaceChildren();
  for (const [paw,[start,length]] of Object.entries(take.paws)) {
    const row = document.createElement('div'), label = document.createElement('span'), track = document.createElement('div');
    row.className='row'; label.textContent=labels[paw]; track.className='track';
    const end = start+length-1;
    const intervals = end<=take.count ? [[start,end]] : [[1,end-take.count],[start,take.count]];
    row.title = labels[paw]+' planted on frames '+intervals.map(pair=>pair.join('–')).join(' and ');
    row.setAttribute('aria-label',row.title);
    for(const [first,last] of intervals){
      const bar=document.createElement('i');
      bar.className='bar'; bar.style.left=(100*(first-1)/take.count)+'%'; bar.style.width=(100*(last-first+1)/take.count)+'%';
      track.append(bar);
    }
    const cursor=document.createElement('i'); cursor.className='cursor'; track.append(cursor);
    row.append(label,track); el('contacts').append(row);
  }
  el('beats').replaceChildren();
  for(const [f,label] of take.beats){
    const button=document.createElement('button'); button.textContent=f+' · '+label;
    button.addEventListener('click',()=>seek(f)); el('beats').append(button);
  }
}
function syncPlayback() {
  const current = video;
  if (!wantsPlay) { current.pause(); return; }
  current.play().catch(()=>{
    if (video===current && current.paused) { wantsPlay=false; el('play').textContent='Play'; }
  });
}
function loadTake(newGait,newView) {
  const keepFrame = newGait===gait ? frame : 1;
  gait=newGait; view=newView;
  const take=takes[gait];
  document.querySelectorAll('[data-gait]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.gait===gait)));
  document.querySelectorAll('[data-view]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.view===view)));
  el('takeName').textContent=take.title;
  el('timing').textContent=take.count+' frames · '+take.fps+' fps · '+(take.count/take.fps).toFixed(2)+' s';
  el('description').textContent=take.description; el('reference').textContent=take.reference;
  el('frame').max=take.count; drawChart(take); displayFrame(keepFrame);
  if(video) video.pause();
  const next = document.createElement('video'); video=next;
  next.loop=true; next.muted=true; next.defaultMuted=true; next.playsInline=true; next.preload='auto';
  next.setAttribute('aria-label',take.title+', '+cameras[view]+' view of Mom');
  next.poster='media/'+gait+'-'+view+'.jpg'; next.src='media/'+gait+'-'+view+'.mp4';
  next.playbackRate=Number(el('speed').value);
  el('screen').replaceChildren(next); el('error').hidden=true; el('play').textContent='Play';
  next.addEventListener('loadedmetadata',()=>{
    if(next!==video) return;
    if(frame>1) next.currentTime=(frame-.5)/take.fps;
    syncPlayback();
  },{once:true});
  next.addEventListener('play',()=>{if(next===video)el('play').textContent='Pause';});
  next.addEventListener('pause',()=>{if(next===video)el('play').textContent='Play';});
  next.addEventListener('error',()=>{
    if(next!==video)return;
    const link=document.createElement('a'); link.href=next.src; link.textContent='Open the film directly';
    el('error').replaceChildren('Playback unavailable. ',link); el('error').hidden=false;
  });
  const update = time => displayFrame(Math.min(take.count,Math.floor(time*take.fps+.0001)+1));
  if('requestVideoFrameCallback' in next){
    const tick=(_,meta)=>{
      if(next!==video)return;
      if(!next.paused && !next.seeking)update(meta.mediaTime);
      next.requestVideoFrameCallback(tick);
    };
    next.requestVideoFrameCallback(tick);
  } else next.addEventListener('timeupdate',()=>{if(next===video&&!next.paused&&!next.seeking)update(next.currentTime);});
  if(location.protocol.startsWith('http')){
    const url=new URL(location.href); url.searchParams.set('gait',gait); url.searchParams.set('view',view); history.replaceState(null,'',url);
  }
}
document.querySelectorAll('[data-gait]').forEach(b=>b.addEventListener('click',()=>{if(b.dataset.gait!==gait)loadTake(b.dataset.gait,view);}));
document.querySelectorAll('[data-view]').forEach(b=>b.addEventListener('click',()=>{if(b.dataset.view!==view)loadTake(gait,b.dataset.view);}));
el('play').addEventListener('click',()=>{wantsPlay=video.paused; syncPlayback();});
el('prev').addEventListener('click',()=>seek(frame-1));
el('next').addEventListener('click',()=>seek(frame+1));
el('frame').addEventListener('input',e=>seek(Number(e.target.value)));
el('speed').addEventListener('change',e=>{video.playbackRate=Number(e.target.value);});
loadTake(gait,view);
