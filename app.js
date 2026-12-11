(() => {
  'use strict';
  const root=document.querySelector('.maraseom-current'),stage=root.querySelector('.stage'),canvas=root.querySelector('.canvas');
  const scenes=[...root.querySelectorAll('.scene')],tabs=[...root.querySelectorAll('[data-select]')];
  const clips=[{start:0,end:3.35},{start:6,end:12.1}],outroDuration=.8;
  const ranges=[[0,2.6],[2.6,6.75],[6.75,13.65],[13.65,15.85],[15.85,18.05],[18.05,22.05],[22.05,26.05]],totalDuration=26.05;
  let interviewEnding=false,interviewWait=0;
  let renderedIndex=-1,outgoingIndex=-1,entryElapsed=0,entryDuration=.45;
  let time=0,index=-1,playing=false,last=0,raf=0,loop=null,sound=false,smokeTime=0;
  const players=[],ready=[],failed=[],pendingSeek=[],videoRevealed=[];
  let foodAnimations=[],captionAnimations=[],captionBeat=-1;
  function animateFood(sceneIndex){
    foodAnimations.forEach(a=>a.cancel());foodAnimations=[];
    if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
    if(sceneIndex===0){
      const seal=root.querySelector('.sales-seal');
      if(seal)foodAnimations.push(seal.animate([
        {opacity:0,transform:'translateY(-46px) scale(2.1) rotate(18deg)',filter:'blur(5px)'},
        {opacity:1,transform:'translateY(4px) scale(.94) rotate(6deg)',filter:'blur(0)',offset:.68},
        {opacity:1,transform:'translateY(-2px) scale(1.035) rotate(9deg)',offset:.85},
        {opacity:1,transform:'translateY(0) scale(1) rotate(8deg)'}
      ],{duration:600,delay:280,easing:'cubic-bezier(.18,.78,.25,1)',fill:'both'}));
      return;
    }

    const ids=sceneIndex===3?['I2044:1331;1:5528']:sceneIndex===4?['I2044:1342;1:5518']:sceneIndex===5?['I2044:1355;1:5528','I2044:1359;1:5520','I2044:1357;1:5518']:[];
    ids.forEach((id,i)=>{
      const el=root.querySelector('[data-layer="'+id+'"]'),base=el.style.transform;
      const lineup=sceneIndex===5;
      const offset=lineup?['translate(-80px,65px) rotate(-11deg)','translateY(90px) scale(.85)','translate(80px,65px) rotate(12deg)'][i]:'translate(8%,12%) scale(.85) rotate(-7deg)';
      const animation=el.animate([{opacity:0,transform:base+' '+offset},{opacity:1,transform:base}],{duration:lineup?(i===1?1100:1300):1250,delay:lineup?i*80:0,easing:lineup?'ease-out':'cubic-bezier(.16,.7,.3,1)',fill:'both'});
      foodAnimations.push(animation);
      animation.onfinish=()=>{
        if(lineup)return;
        const float=el.animate([{transform:base},{transform:base+' translateY(-12px) rotate(1.5deg)'}],{duration:5000,iterations:Infinity,direction:'alternate',easing:'ease-in-out'});
        foodAnimations.push(float);if(!playing)float.pause();
      };
    });
  }

  const smokeCanvases=[...root.querySelectorAll('.steam canvas')];
  function drawSmoke(){
    const scene=root.querySelector('.scene.active');if(!scene)return;
    const c=scene.querySelector('.steam canvas');if(!c)return;
    const ctx=c.getContext('2d'),w=c.width,h=c.height;ctx.clearRect(0,0,w,h);
    ctx.globalCompositeOperation='screen';
    for(let i=0;i<30;i++){
      const life=4.6+(i%5)*.33,phase=((smokeTime+i*.39)%life)/life;
      const column=i%3,drift=Math.sin(phase*7.4+i*1.7)*28+Math.sin(smokeTime*.5+i)*13;
      const x=w*(.23+column*.23)+drift,y=h*(.91-phase*.85);
      const radius=24+phase*83+(i%4)*5,alpha=Math.sin(Math.PI*phase)*(.19+(i%3)*.018);
      ctx.save();ctx.translate(x,y);ctx.scale(.64+phase*.22,1.35);
      const g=ctx.createRadialGradient(0,0,0,0,0,radius);
      g.addColorStop(0,'rgba(255,253,246,'+alpha+')');g.addColorStop(.4,'rgba(255,253,246,'+(alpha*.58)+')');g.addColorStop(1,'rgba(255,253,246,0)');
      ctx.fillStyle=g;ctx.beginPath();ctx.arc(0,0,radius,0,Math.PI*2);ctx.fill();ctx.restore();
    }
    ctx.globalCompositeOperation='source-over';
  }
  function resize(){canvas.style.transform='scale('+stage.clientWidth/1560+')'}new ResizeObserver(resize).observe(stage);resize();
  function sync(seek=false){players.forEach((p,i)=>{if(!ready[i])return;try{if(index===i+1){if(seek){const target=clips[i].start+Math.min(time-ranges[i+1][0],clips[i].end-clips[i].start);pendingSeek[i]={target,wait:0};videoRevealed[i]=false;root.querySelector('[data-video="'+i+'"]').classList.remove('playing');p.seekTo(target,true);}playing&&!interviewEnding?p.playVideo():p.pauseVideo()}else p.pauseVideo()}catch{}})}
  function advance(dt){
    smokeTime+=dt;
    if(index!==1&&index!==2){time+=dt;return}
    const i=index-1,clip=clips[i],start=ranges[index][0],speechDuration=clip.end-clip.start;
    if(interviewEnding){time+=dt;return}
    interviewWait+=dt;
    if(ready[i]&&!failed[i]){
      try{
        const sourceTime=players[i].getCurrentTime();
        // seekTo is asynchronous: the player can briefly report the previous clip end.
        // Keep the scene at its start until the requested position is playing.
        const pending=pendingSeek[i];
        if(pending){
          pending.wait+=dt;
          if(pending.wait>10){failed[i]=true;ready[i]=false;pendingSeek[i]=null;return;}
          if(pending.wait<.18||sourceTime<pending.target+.08||Math.abs(sourceTime-pending.target)>.65||players[i].getPlayerState()!==1)return;
          pendingSeek[i]=null;videoRevealed[i]=true;root.querySelector('[data-video="'+i+'"]').classList.add('playing');
        }
        if(sourceTime>=clip.start-.1&&sourceTime<=clip.end+1){
          time=start+Math.max(0,Math.min(sourceTime-clip.start,speechDuration));
          if(sourceTime>=clip.end){interviewEnding=true;players[i].pauseVideo();time=start+speechDuration}
          return;
        }
      }catch{}
    }
    if(failed[i]||location.protocol==='file:'||interviewWait>10){
      time+=dt;
      if(time>=start+speechDuration){time=start+speechDuration;interviewEnding=true}
    }
  }
  function render(){
    const current=ranges.findIndex(r=>time>=r[0]&&time<r[1]);
    if(current!==index){
      index=Math.max(0,current);
      outgoingIndex=renderedIndex>=0&&renderedIndex!==index?renderedIndex:-1;
      renderedIndex=index;entryElapsed=0;entryDuration=index===1?.75:index===2?.55:.45;
      interviewEnding=false;interviewWait=0;
      scenes.forEach((s,i)=>{s.classList.toggle('active',i===index);s.classList.toggle('outgoing',i===outgoingIndex);s.classList.remove('entering');s.setAttribute('aria-hidden',String(i!==index));s.inert=i!==index});
      tabs.forEach((t,i)=>t.setAttribute('aria-pressed',String(i===index)));
      sync(true);animateFood(index);resetCaptionMotion();
    }
    const entry=outgoingIndex<0?1:Math.min(1,entryElapsed/entryDuration);
    const entryEase=entry*entry*(3-2*entry);
    scenes[index].style.setProperty('--entry-opacity',String(entryEase));
    if(entry>=1&&outgoingIndex>=0){scenes[outgoingIndex].classList.remove('outgoing');outgoingIndex=-1;}
    root.querySelector('.time').textContent='00:'+String(Math.floor(time)).padStart(2,'0')+' / 00:'+String(Math.ceil(totalDuration)).padStart(2,'0');
    tabs.forEach((b,i)=>b.style.setProperty('--progress',Math.max(0,Math.min(1,(time-ranges[i][0])/(ranges[i][1]-ranges[i][0])))));
    const counter=root.querySelector('[data-counter] span');if(counter)counter.textContent=Math.round(8868*(1-Math.pow(1-Math.min(1,time/.72),4))).toLocaleString('ko-KR');
    const finale=root.querySelector('.revenue-finale');
    const showFinale=(index===0&&time>=1.42)||outgoingIndex===0;
    finale.classList.toggle('show',showFinale);
    scenes[0].classList.toggle('revenue-resolve',showFinale);
    renderCaptionMotion();
    scenes.forEach((scene,i)=>{
      const clip=clips[i-1];
      const progress=clip?Math.max(0,Math.min(1,(time-ranges[i][0]-(clip.end-clip.start))/outroDuration)):0;
      const eased=progress*progress*(3-2*progress);
      scene.style.setProperty('--exit-scale',String(1-eased*.055));
      scene.style.setProperty('--exit-opacity',String(1-eased));
    });
    const end=time-ranges[6][0];
    root.querySelectorAll('.end-keywords span').forEach((s,i)=>s.classList.toggle('show',index===6&&end>=i*.4&&end<(i+1)*.4));
    root.querySelector('.end-lockup').classList.toggle('show',index===6&&end>=1.2);
    drawSmoke();
  }
  function advanceEntry(dt){
    if(outgoingIndex<0)return;
    const i=index-1,isInterview=index===1||index===2;
    if(isInterview&&location.protocol!=='file:'&&!failed[i]){
      if(!videoRevealed[i])return;
      try{if(!interviewEnding&&players[i].getPlayerState()!==1)return;}catch{return;}
    }
    entryElapsed+=dt;
  }
  function tick(now){if(!playing)return;if(last){const dt=(now-last)/1000;advance(dt);advanceEntry(dt)}last=now;const end=loop===null?totalDuration:ranges[loop][1];if(time>=end){time=loop===null?time%totalDuration:ranges[loop][0]+(time-end);index=-1}render();raf=requestAnimationFrame(tick)}
  function play(value){playing=value;foodAnimations.forEach(a=>value?a.play():a.pause());captionAnimations.forEach(a=>{if(a.playState!=='finished')value?a.play():a.pause()});last=0;root.classList.toggle('paused',!value);root.querySelector('#play').textContent=value?'일시정지':'재생';cancelAnimationFrame(raf);sync();if(value)raf=requestAnimationFrame(tick)}
  tabs.forEach((b,i)=>b.addEventListener('click',()=>{loop=i;time=ranges[i][0];index=-1;render();play(true)}));
  root.querySelector('#play').addEventListener('click',()=>play(!playing));root.querySelector('#all').addEventListener('click',()=>{loop=null;time=0;index=-1;render();play(true)});
  root.querySelector('#sound').addEventListener('click',()=>{sound=!sound;const b=root.querySelector('#sound');b.setAttribute('aria-pressed',String(sound));b.textContent=sound?'인터뷰 소리 끄기':'인터뷰 소리 켜기';players.forEach(p=>{try{sound?p.unMute():p.mute()}catch{}})});
  let resume=false;document.addEventListener('visibilitychange',()=>{if(document.hidden){resume=playing;play(false)}else if(resume)play(true)});
  render();document.fonts.ready.then(()=>{if(!matchMedia('(prefers-reduced-motion: reduce)').matches)play(true)});
  function hideAutoCaptions(player){
    try{if(typeof player.unloadModule==='function')player.unloadModule('captions')}catch{}
    try{player.setOption('captions','track',{})}catch{}
  }
  function resetCaptionMotion(){
    captionAnimations.forEach(a=>a.cancel());captionAnimations=[];captionBeat=-1;
    root.querySelectorAll('[data-money]').forEach(el=>el.removeAttribute('data-beat'));
  }
  function renderCaptionMotion(){
    if(index!==1&&index!==2)return;
    const sourceTime=clips[index-1].start+Math.min(time-ranges[index][0],clips[index-1].end-clips[index-1].start);
    const scene=scenes[index];
    scene.querySelectorAll('.spoken-line').forEach(line=>line.classList.toggle('shown',sourceTime>=Number(line.dataset.at)&&sourceTime<Number(line.dataset.until)));
    const beats=index===1?[1.0,1.47]:[8.05,8.72,9.4];
    const beat=beats.findLastIndex(at=>sourceTime>=at);
    if(beat>=0&&beat!==captionBeat){
      captionBeat=beat;const line=scene.querySelector('[data-money]');line.dataset.beat=String(beat+1);
      if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
        const frames=index===1?[
          {filter:'brightness(1)',textShadow:'0 0 0 transparent'},
          {filter:'brightness(1.65)',textShadow:'0 0 15px #ffe3a660',offset:.28},
          {filter:'brightness(1)',textShadow:'0 0 0 transparent'}
        ]:[
          {filter:'brightness(1)',color:'#ffd362'},
          {filter:'brightness(1.2)',color:'#fff1b5',offset:.35},
          {filter:'brightness(1)',color:'#ffd362'}
        ];
        const a=line.animate(frames,{duration:index===1?360:470,easing:'cubic-bezier(.18,.8,.2,1)'});captionAnimations.push(a);
      }
    }
    if(index===2){const word=scene.querySelector('[data-money] b');word.textContent=sourceTime>=9.85?'천만원씩':sourceTime>=8.05?'천만원!':'천만원씩'}
  }
  function setupVideo(){
    if(location.protocol==='file:')return;
    const previous=window.onYouTubeIframeAPIReady;
    const init=()=>{
      ['B-5GnI8EyMA','jqXqxHOD6z4'].forEach((id,i)=>{
        const holder=root.querySelector('[data-video="'+i+'"]'),frame=document.createElement('iframe');
        frame.title='마라섬 점주 인터뷰 '+(i+1);frame.allow='autoplay; encrypted-media; picture-in-picture';frame.referrerPolicy='strict-origin-when-cross-origin';frame.src='https://www.youtube.com/embed/'+id+'?enablejsapi=1&playsinline=1&controls=0&disablekb=1&fs=0&iv_load_policy=3&rel=0&mute=1&cc_load_policy=0&start='+clips[i].start+'&origin='+encodeURIComponent(location.origin);holder.append(frame);
        players[i]=new YT.Player(frame,{events:{onReady:e=>{ready[i]=true;hideAutoCaptions(e.target);if(index===i+1)sync(true);else e.target.pauseVideo()},onApiChange:e=>hideAutoCaptions(e.target),onStateChange:e=>{if(e.data===YT.PlayerState.PLAYING){hideAutoCaptions(e.target)}},onError:()=>{failed[i]=true;ready[i]=false;holder.classList.remove('playing')}}});
      });
    };
    if(window.YT?.Player){init();return}window.onYouTubeIframeAPIReady=()=>{previous?.();init()};const s=document.createElement('script');s.src='https://www.youtube.com/iframe_api';document.head.append(s);
  }setupVideo();
})();
