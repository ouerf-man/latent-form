import {createArt} from './art.js';
const $=s=>document.querySelector(s);
const $$=s=>Array.from(document.querySelectorAll(s));
const sections=$$('section'), nav=$$('nav button'), info=$('dialog');
let page=0,paused=matchMedia('(prefers-reduced-motion: reduce)').matches;
const art=createArt($('canvas'),paused);
const sun=['translate(-9%,-10%)','translate(270%,70%) scale(1.7)','translate(90%,232%) scale(.64)','translate(250%,24%) scale(.9)','translate(258%,239%) scale(1.5)','translate(154%,124%) scale(3.18)'];
const tilt=[-29,22,-43,30,-42,12];
let tour=0;
function setTour(enabled){
  clearInterval(tour);
  if(enabled){
    if(paused)setPause(false);
    tour=setInterval(()=>{if(!info.open&&!document.hidden)go(page+1,true)},20000/sections.length);
  }else tour=0;
  $('#tour').textContent=tour?'Stop tour (A)':'20s tour (A)';
  document.body.classList.toggle('touring',!!tour);
}
$('#tour').onclick=()=>{setTour(!tour);info.close()};

function go(to,automatic=false){
  if(!automatic&&tour)setTour(false);
  to=(to+sections.length)%sections.length;
  if(to===page)return;
  const incoming=sections[to],direction=(to===page+1||to===0&&page===5)?1:-1;
  const refocus=sections[page].contains(document.activeElement);
  sections[page].hidden=true;
  nav[page].removeAttribute('aria-current');
  page=to;
  nav[page].setAttribute('aria-current','step');
  document.body.dataset.slide=page;
  $('#copy').setAttribute('aria-label',nav[page].textContent);
  document.body.dataset.palette=page===4?palette:0;
  incoming.hidden=false;
  if(refocus){incoming.tabIndex=-1;incoming.focus({preventScroll:true})}
  if(!paused){
    Array.from(incoming.children).forEach((el,i)=>el.animate([
      {opacity:0,transform:'translateY('+direction*20+'px)',filter:'blur(4px)'},
      {opacity:1,transform:'none',filter:'blur(0)'}
    ],{duration:620,easing:'cubic-bezier(.19,.77,.22,1)',delay:80+i*55,fill:'backwards'}));
  }
  $('#tag span').textContent='Fig. 0'+(page+1);
  $('#sun').style.transform=sun[page];
  $('#orbit').style.transform='translate(-50%,-50%) rotate('+tilt[page]+'deg)';
  art.change(page,page===4?palette:0);
  chord(page);
}
$$('[data-go]').forEach(b=>b.onclick=()=>go(+b.dataset.go));
$('#logo').onclick=()=>go(0);
$('#prev').onclick=()=>go(page-1);
$('#next').onclick=()=>go(page+1);
$('#about').onclick=()=>info.showModal();
$('.close').onclick=()=>info.close();
info.onclick=e=>{
  const r=info.getBoundingClientRect();
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)info.close();
};
function setPause(v){
  if(v&&tour)setTour(false);
  paused=v;
  $('#motion').textContent=paused?'Resume motion':'Pause motion';
  document.body.classList.toggle('paused',paused);
  art.pause(paused);
}
setPause(paused);
$('#motion').onclick=()=>setPause(!paused);
function clean(on){
  document.body.classList.toggle('clean',on);
  $$('header,footer,#copy').forEach(el=>el.inert=on);
}
document.addEventListener('keydown',e=>{
  if(info.open||e.ctrlKey||e.metaKey||e.altKey)return;
  if(e.code==='KeyA'&&!e.repeat)setTour(!tour);
  if(e.code==='KeyH'&&!e.repeat)clean(!document.body.classList.contains('clean'));
  if(e.key==='Escape'){clean(false);setTour(false)}
  if(e.code==='Space'&&!e.target.matches('button')){e.preventDefault();setPause(!paused)}
  if(e.target.matches('input'))return;
  if(e.key==='Home')go(0);
  if(e.key==='End')go(5);
  if(e.repeat)return;
  if(['ArrowLeft','ArrowUp','PageUp'].includes(e.key))go(page-1);
  if(['ArrowRight','ArrowDown','PageDown'].includes(e.key))go(page+1);
});
let wheelTime=-1000,lastWheel=0,sum=0,touch,lastTouch;
document.addEventListener('wheel',e=>{
  if(e.ctrlKey||info.open)return;
  const now=performance.now();
  if(now-lastWheel>150)sum=0;
  const y=Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY;
  const momentum=now-lastWheel<100&&Math.abs(y)<13;
  lastWheel=now;
  if(momentum&&now-wheelTime<1600||now-wheelTime<1000)return;
  sum+=y*(e.deltaMode===1?24:1);
  if(Math.abs(sum)>38){go(page+Math.sign(sum));wheelTime=now;sum=0}
},{passive:true});
document.addEventListener('touchstart',e=>{
  lastTouch=null;
  touch=info.open||e.target.closest('input,button')||e.touches.length>1?null:e.touches[0];
},{passive:true});
document.addEventListener('touchmove',e=>{
  if(touch&&e.touches.length===1)lastTouch=e.touches[0];
  else touch=null;
},{passive:true});
document.addEventListener('touchcancel',()=>{touch=lastTouch=null});
document.addEventListener('touchend',e=>{
  if(!touch||info.open)return;
  const end=lastTouch||e.changedTouches[0],x=touch.clientX-end.clientX,y=touch.clientY-end.clientY;
  const d=Math.abs(x)>Math.abs(y)?x:y;
  if(Math.abs(d)>55)go(page+Math.sign(d));
  touch=null;
});
function options(id,fn){
  const buttons=$$('#'+id+' button');
  buttons.forEach((b,i)=>b.onclick=()=>{
    buttons.forEach(c=>c.setAttribute('aria-pressed',b===c));
    fn(i);
    chord((page+i)%6);
  });
}
const samples=[$('blockquote').innerHTML,'06:14. A single raven leaves the fence, beats twice, then glides east over the field.','The bird took off at dawn. That left me, a muddy fence post, and one less witness.'];
options('genre',i=>{
  $('blockquote').innerHTML=samples[i];
  if(!paused)$('blockquote').animate([{opacity:.05},{opacity:1}],350);
});
options('guess',i=>{
  $('.answer').textContent=(i?'Surprisingly, yes. ':'Yes. ')+'The gap is about 16 cm. Since C = 2πr, one extra meter adds 1 ÷ 2π meters to the radius, whatever the size of the planet.';
});
let palette=0;
options('palette',i=>{
  palette=i;
  document.body.dataset.palette=i;
  art.change(4,i);
});
$$('input').forEach(input=>input.oninput=()=>{
  $('output[for='+input.id+']').value=(+input.value).toFixed(2);
  art.set(input.id,+input.value);
});
let audio,master,sounding=false;
function chord(i){
  if(!sounding)return;
  const root=[220,261.626,196,164.814,246.94,146.832][i];
  [1,1.5,2,3.01,4].forEach((k,j)=>{
    const wave=audio.createOscillator(),env=audio.createGain(),t=audio.currentTime+j*.116;
    wave.frequency.value=root*k;
    env.gain.setValueAtTime(0,t);
    env.gain.linearRampToValueAtTime(.088/(1+j*.5),t+.06);
    env.gain.exponentialRampToValueAtTime(.0001,t+4.7);
    wave.connect(env).connect(master);
    wave.start(t);wave.stop(t+5);
  });
}
$('#sound').onclick=()=>{
  if(!audio){
    audio=new AudioContext();
    master=audio.createGain();
    master.gain.value=0;master.connect(audio.destination);
    [110,164.81,220.15,329.51,440.2].forEach((hz,i)=>{
      const o=audio.createOscillator(),g=audio.createGain(),lfo=audio.createOscillator(),l=audio.createGain();
      o.frequency.value=hz;lfo.frequency.value=.047+i*.019;
      g.gain.value=.02;l.gain.value=.017;
      lfo.connect(l).connect(g.gain);o.connect(g).connect(master);o.start();lfo.start();
    });
  }
  audio.resume();sounding=!sounding;
  master.gain.setTargetAtTime(sounding?.8:0,audio.currentTime,.09);
  $('#sound').setAttribute('aria-pressed',sounding);
  $('#soundLabel').textContent=sounding?'Sound on':'Sound off';
  chord(page);
};
