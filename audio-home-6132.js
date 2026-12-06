/* Original score and soundscapes: compose_soundscape.py. No third-party recordings. */
(()=>{'use strict';
const $=id=>document.getElementById(id),names=['click','blocked','door','water','repair','gather','rest','success','test','step','sealWood','sealStone','riceSimmer','riceLid','riceRake','riceCrust','bowlTouch','ferryPole','stallBoards','stepStone','stepWood','stepTile'];
const titleButton=$('titleMusic'),titleScreen=$('start'),titleKey='title-river-6110';
let enabled=true,volume=.75,started=false,scene=titleButton?'title':'gate',night=false,openingCue=null,playing=false,error='',lastClick=0,lastStep=0,dialogue=false;
let quiet=true;try{quiet=localStorage.getItem('nanlan_music_arrangement')!=='full';}catch(_){}
const levels={music:.46,ambient:.14,effect:.3},tracks={home:'灯下归家',village:'榕荫小路',town:'南街开市',mountain:'青岚寻径',sea:'潮生远帆','home-night':'月过回廊','village-night':'榕月虫声','town-night':'灯市渐阑','mountain-night':'青岚宿云','sea-night':'月照潮痕'};
const softHome={music:'eaves-strings-6132',ambient:'eaves-rain-6132',name:['檐外细雨','Rain Beyond the Eaves'],mix:{music:.39,ambient:.83}};
const softVillage={music:null,ambient:'soft-banyan-field',name:['榕荫微风','Banyan Breeze'],mix:{music:0,ambient:1}};
const softWharf={music:'soft-wharf-score',ambient:'soft-wharf-field',name:['远岸缓潮','Slow Water at the Wharf'],mix:{music:.38,ambient:.81}};
const sceneSounds={
  title:{music:titleKey,ambient:null,name:['榕下听水','Waters Beneath the Banyan'],mix:{music:.45,ambient:0}},
  gate:softHome,yard:softHome,hall:softHome,bed:softHome,study:softHome,store:softHome,backHall:softHome,
  eavesGallery:softHome,washingCourt:softHome,serviceKitchen:softHome,dryingLoft:softHome,
  village:softVillage,market:softVillage,wharf:softWharf,prefDock:softWharf
};
const openingScores={
  capital:{music:'opening-capital-6131',ambient:null,name:['京城折柳','Farewell to the Capital'],mix:{music:.47,ambient:0}},
  road:{music:'opening-road-6131',ambient:null,name:['一程南风','A Wind Along the Southern Road'],mix:{music:.48,ambient:0}},
  arrival:{music:'opening-arrival-6131',ambient:'soft-eaves-field',name:['门前初定','At the Courtyard Gate'],mix:{music:.45,ambient:.52}}
};
const customLevels={};
const channelInputs={master:'audioVolume',music:'musicVolume',ambient:'ambientVolume',effect:'effectVolume'};
const localText=(zh,en)=>window.NanlanI18n?.language==='en'?en:zh;
function level(name,place){
  if(name==='master')return volume;
  if(name==='music'&&!place.music)return 0;
  if(name==='ambient'&&!place.ambient)return 0;
  return customLevels[name]??place.mix?.[name]??levels[name];
}
const layers={music:{players:[],active:0,key:'',ticket:0},ambient:{players:[],active:0,key:'',ticket:0}};let effect,effectGain=1,environmentTicket=0;
try{enabled=localStorage.getItem('nanlan_sound')!=='off';const v=localStorage.getItem('nanlan_volume');if(v!==null)volume=Math.max(0,Math.min(1,Number(v)||0));for(const k in levels){const v=localStorage.getItem('nanlan_'+k+'_volume');if(v!==null)customLevels[k]=Math.max(0,Math.min(1,Number(v)||0));}}catch(_){}
function profile(s=scene,n=night,cue=openingCue){
  if(cue&&openingScores[cue])return openingScores[cue];
  if(sceneSounds[s])return sceneSounds[s];
  s=window.NANLAN_DATA?.world?.[s]?.soundScene||s;
  const sea=['coast','tidalflat','wharf','anchorage','qPier','qBamboo','qMaker','qFair','qSalt','qBeacon','qLodge'].includes(s),forest=['foothill','mountain','mountainside','summit','bambooGrove','oldTrail'].includes(s),room=['guild','backHall','bed','hall','study','store','pharmacy','generalStore','teahouse','workshop'].includes(s),town=['guild','qingxi','county','market','pharmacy','generalStore','teahouse','workshop'].includes(s),family=sea?'sea':forest?'mountain':town?'town':s==='village'?'village':'home';return {music:quiet?'quiet':n?family+'-night':family,ambient:room?'room':n?(sea?'sea-night':forest?'forest-night':'night'):sea?'sea':s==='summit'||s==='mountainside'?'highland':s==='bambooGrove'?'bamboo':forest?'forest':town?'market':s==='village'?'village':'courtyard'};}
function status(){
  const place=profile();
  if(titleButton){
    const silent=volume===0||level('music',sceneSounds.title)===0;
    const audible=enabled&&playing&&scene==='title'&&!silent;
    const label=silent?localText('调节音量','Volume'):!enabled?localText('开启声音','Sound on'):
      audible?localText('静音','Mute'):error?localText('重试题曲','Retry music'):localText('播放题曲','Play music');
    titleButton.querySelector('span:last-child').textContent=label;
    titleButton.title=label+' · '+localText(...sceneSounds.title.name);
    titleButton.setAttribute('aria-pressed',String(audible));
    titleButton.disabled=false;
  }
  const text=!enabled?'声音已关闭':error?'声音未启动 · 点击试听重试':playing?'声音已启动':'点击开启声音';
  for(const id of ['sound','startSound'])if($(id)){
    $(id).textContent=text;
    $(id).setAttribute('aria-pressed',String(enabled&&playing));
  }
  if($('audioToggle'))$('audioToggle').textContent=enabled&&playing?'关闭声音':'开启声音';
  if($('audioStatus')){
    const title=place.name?localText(...place.name):(quiet?'窗风慢调':tracks[place.music]);
    const details=scene==='title'||(openingCue&&!place.ambient)?localText('琴弦与箫声','plucked strings and flute'):place.name
      ?(place.music?localText('轻弦与环境声','soft strings and ambience'):localText('纯环境声','ambience only'))
      :(quiet?localText('疏缓独奏','sparse solo'):localText('原编曲','original score'));
    const line=playing?localText('正在播放《'+title+'》 · '+details,'Playing '+title+' · '+details):'点击开启或试听，启动本页声音。';
    $('audioStatus').textContent=error||(!enabled?'声音已关闭。':line);
  }
  for(const [key,id]of Object.entries(channelInputs)){
    const pct=Math.round(level(key,place)*100);
    $(id).value=pct;
    $(id+'Value').textContent=pct+'%';
  }
  $('musicVolume').disabled=!place.music;
  $('ambientVolume').disabled=!place.ambient;
  $('audioMusicOnly').disabled=!place.music;
  $('audioMusicTest').textContent=place.name?localText('试听此处声景','Preview this soundscape'):'播放当前地点音乐';
  if($('audioArrangement'))$('audioArrangement').hidden=!!place.name;
}
function media(id,loop){const p=new Audio();p.id=id;p.loop=loop;p.preload='auto';p.hidden=true;p.volume=0;document.body.append(p);return p;}
function init(){if(effect)return;try{if(navigator.audioSession)navigator.audioSession.type='playback';}catch(_){}effect=media('effectAudio',false);for(const [k,l]of Object.entries(layers))l.players=[media(k+'Audio',true),media(k+'AudioAlt',true)];}
// Music sits slightly behind the scene even when an older save has a high volume setting.
function target(k,place=profile()){
  const trim=place.mix?1:(k==='music'?.65:k==='ambient'&&quiet?.35:1);
  return volume*level(k,place)*trim*(k==='music'&&dialogue?.5:1);
}
function gains(){for(const [k,l] of Object.entries(layers))for(const p of l.players){const gain=target(k,p.soundProfile);p.muted=gain===0;p.volume=Math.max(0,Math.min(1,gain*(p.mix||0)));}if(effect){effect.muted=target('effect')===0;effect.volume=target('effect')*effectGain;}}
function silence(player){player.pause();player.mix=0;player.volume=0;}
function fade(layer,to,from,steps){
  clearInterval(layer.timer);
  const ticket=layer.ticket,initial=to.mix||0,previous=from?.mix||0;
  let step=0;
  const timer=setInterval(()=>{
    if(ticket!==layer.ticket||!enabled||document.hidden){clearInterval(timer);return;}
    const progress=Math.min(1,++step/steps),blend=from?progress*progress*(3-2*progress):progress;
    to.mix=initial+(1-initial)*blend;
    if(from)from.mix=previous*(1-blend);
    gains();
    if(progress===1){if(from)silence(from);clearInterval(timer);layer.timer=null;}
  },45);
  layer.timer=timer;
}
function layer(k,key,place){
  const l=layers[k];
  if(l.pending&&l.pendingKey===key)return l.pending;
  const current=l.players[l.active],spare=l.players[1-l.active];
  if(key&&l.key===key&&!l.pending&&!current.paused){current.soundProfile=place;gains();return Promise.resolve();}
  const token=++l.ticket;
  clearInterval(l.timer);l.timer=null;
  const reuse=!!key&&l.key===key;
  const homeTrack=softHome[k];
  const openingChange=k==='music'&&(l.key.startsWith('opening-')||key?.startsWith('opening-'));
  const crossfade=!!key&&!current.paused&&(openingChange||l.key===homeTrack||key===homeTrack);
  silence(spare);
  if(!crossfade&&!reuse)silence(current);
  l.pending=null;l.pendingKey='';
  if(!key){l.key='';return Promise.resolve();}
  const player=reuse?current:spare;
  player.owner=token;l.pendingKey=key;
  player.soundProfile=place;
  if(!reuse){
    const file=key===softHome[k]?key+'.mp3':key.startsWith('soft-')?key+'-6924.flac':k==='music'&&key==='quiet'?'music-quiet.wav':(k==='music'?'music-':'scape-')+key+'.mp3';
    const retry=l.failedKey===key&&typeof location!=='undefined'&&/^https?:$/.test(location.protocol);
    player.src=retry?file+'?retry='+token:file;
  }
  const request=player.play().then(()=>{
    if(token!==l.ticket){if(player.owner===token){player.pause();player.mix=0;}return;}
    if(!enabled||document.hidden){player.pause();return;}
    if(!reuse)l.active=1-l.active;
    l.key=key;l.failedKey='';
    fade(l,player,crossfade&&!reuse?current:null,crossfade?28:scene==='title'?20:60);
  }).catch(err=>{
    if(token===l.ticket&&err.name!=='NotAllowedError'&&err.name!=='AbortError')l.failedKey=key;
    throw err;
  }).finally(()=>{if(token===l.ticket){l.pending=null;l.pendingKey='';}});
  l.pending=request;return request;
}
async function environment(){if(!enabled||!started||document.hidden)return false;init();const ticket=++environmentTicket,p=profile();const results=await Promise.allSettled([layer('music',p.music,p),layer('ambient',p.ambient,p)]);if(ticket!==environmentTicket||!enabled||document.hidden)return false;playing=results.every(r=>r.status==='fulfilled');const needsGesture=(scene==='title'||openingCue)&&results.some(r=>r.status==='rejected'&&r.reason?.name==='NotAllowedError');error=playing||needsGesture?'':'音乐或环境音暂未播放，请点击试听重试。';status();return playing;}
async function play(name='click'){if(!enabled||!started||document.hidden||!names.includes(name))return false;init();if(name==='click'){const now=Date.now();if(now-lastClick<90)return false;lastClick=now;}effect.pause();effect.src=''+name+'.wav';effectGain=name.startsWith('step')?(name==='step'?.07:.30):name==='click'?.1:name==='blocked'?.4:name==='success'?.28:.65;effect.muted=target('effect')===0;effect.volume=target('effect')*effectGain;try{await effect.play();return true;}catch(e){if(e.name!=='AbortError'){error='操作音效暂未启动，请点击试听重试。';status();}return false;}}
function pause(){window.NanlanScenery?.quietSound();environmentTicket++;for(const l of Object.values(layers)){l.ticket++;l.pending=null;l.pendingKey='';clearInterval(l.timer);for(const p of l.players)silence(p);}effect?.pause();playing=false;status();}
async function unlock(){if(!enabled)return false;started=true;init();return environment();}
async function enable(test=false){enabled=true;started=true;try{localStorage.setItem('nanlan_sound','on');}catch(_){}init();await Promise.all([play(test?'test':'click'),environment()]);status();}
async function toggle(){if(!enabled||(!playing&&!Object.values(layers).some(l=>l.pending))){await enable();return;}enabled=false;error='';pause();try{localStorage.setItem('nanlan_sound','off');}catch(_){}status();}
function setEnvironment(next,isNight,walking){
  const cue=window.NanlanOpening?.cue?.()||null;
  if(titleButton&&!titleScreen.hidden&&!window.NanlanOpening?.running()){next='title';isNight=false;walking=false;}
  if(next!==scene||night!==isNight||cue!==openingCue){
    const before=profile();
    scene=next;night=isNight;openingCue=cue;
    const after=profile();
    if(before.music!==after.music||before.ambient!==after.ambient){
      if(started&&enabled&&!document.hidden)void environment();
      else status();
    }
  }
  if(window.NanlanScenery&&typeof state==='function')NanlanScenery.sound(state(),next==='yard'&&enabled&&started&&!document.hidden,target('ambient'));
  if(walking&&effect?.paused&&Date.now()-lastStep>650){lastStep=Date.now();const p=typeof state==='function'?state().player:null;const material=p&&window.NanlanHomewardRoad?.floor(next,p.x,p.y);void play(({wood:'stepWood',stone:'stepStone',tile:'stepTile'})[material]||'step');}
}
function setDialogue(value){dialogue=value;gains();}
function openPanel(){status();if(window.NanlanSettings){window.NanlanSettings.open('audio');return;}$('audioPanel').hidden=false;$('audioTest').focus();}
document.addEventListener('click',e=>{const b=e.target.closest?.('button');if(!b){if(enabled&&!playing&&(scene==='title'||openingCue)&&e.isTrusted)void unlock();return;}if(b.disabled||['sound','startSound','titleMusic','audioTest','audioMusicTest','audioMusicOnly','audioToggle','audioClose'].includes(b.id))return;if(enabled){if(!started||!playing)void unlock();void play('click');}},true);
document.addEventListener('keydown',e=>{if(e.target===titleButton)return;if(enabled&&(!started||(!playing&&scene==='title'))&&['Enter',' ','w','a','s','d','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key))void unlock();},{capture:true});
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();else if(started&&enabled){gains();void environment();}});window.addEventListener('pagehide',pause);window.addEventListener('pageshow',e=>{if(e.persisted&&started&&enabled)void environment();});
for(const id of ['sound','startSound'])if($(id))$(id).onclick=openPanel;$('audioClose').onclick=()=>{$('audioPanel').hidden=true;};$('audioToggle').onclick=toggle;$('audioTest').onclick=()=>enable(true);$('audioMusicTest').onclick=()=>enable(false);$('audioMusicOnly').onclick=()=>{if(!profile().music)return;customLevels.ambient=0;customLevels.effect=0;$('ambientVolume').value=0;$('effectVolume').value=0;try{localStorage.setItem('nanlan_ambient_volume','0');localStorage.setItem('nanlan_effect_volume','0');}catch(_){}gains();void enable(false);};
for(const [id,key]of [['audioVolume','master'],['musicVolume','music'],['ambientVolume','ambient'],['effectVolume','effect']]){const el=$(id);el.value=Math.round((key==='master'?volume:levels[key])*100);el.oninput=e=>{const v=Math.max(0,Math.min(1,Number(e.target.value)/100));if(key==='master')volume=v;else customLevels[key]=v;gains();try{localStorage.setItem(key==='master'?'nanlan_volume':'nanlan_'+key+'_volume',String(v));}catch(_){}status();};}
const arrangement=document.createElement('button');arrangement.id='audioArrangement';arrangement.type='button';function arrangementLabel(){arrangement.textContent=quiet?'配乐：疏缓独奏 · 切换原编曲':'配乐：原编曲 · 切换疏缓独奏';}arrangementLabel();$('audioStatus').after(arrangement);arrangement.onclick=()=>{quiet=!quiet;try{localStorage.setItem('nanlan_music_arrangement',quiet?'quiet':'full');}catch(_){}arrangementLabel();if(started)void environment();status();};
document.addEventListener('nanlanlanguagechange',status);
function stopKitchen(){if(effect&&/rice(?:Simmer|Lid|Rake|Crust)\.wav(?:[?#]|$)/.test(effect.src))effect.pause();}
window.NanlanAudio={stopKitchen,play,setEnvironment,setDialogue,toggle,unlock,profile};
if(titleButton){
  titleButton.onclick=()=>{
    if(volume===0||level('music',sceneSounds.title)===0){openPanel();return;}
    if(enabled&&!playing){void unlock();return;}
    void toggle();
  };
}
status();
if(titleButton&&enabled&&location.hash!=='#opening')void unlock();
})();

