(() => {
 const $=id=>document.getElementById(id), canvas=$('obs-canvas'), ctx=canvas.getContext('2d');
 if(!ctx)return;
 const stations={
  globe:{x:0,z:-5,name:'Globe',tag:'01',link:'#model',copy:'Compare magnetic north and Earth’s spin axis with a year and response you choose.'},
  evidence:{x:-5,z:-2,name:'Earth system',tag:'02',link:'#earth-system',copy:'Follow warming, ice, water and spin through measurements and sourced estimates.'},
  wildlife:{x:-6,z:2,name:'Wildlife',tag:'03',link:'#wildlife',copy:'Compare changes in animal movement with their local magnetic and weather records.'},
  timeline:{x:6,z:2,name:'Timeline',tag:'04',link:'#space-timeline',copy:'Line up space weather, Earth exposure and what was actually recorded.'},
  combined:{x:5,z:-2,name:'Test chamber',tag:'05',link:'#combined',copy:'Put the calculations side by side at one year and check what changes.'},
  archive:{x:0,z:5,name:'Archive',tag:'06',link:'#archive',copy:'Take the dated thesis, data and runnable model with you.'}
 };
 const stationButtons=[...document.querySelectorAll('[data-station]')];
 const globe=new Image();globe.src='film/globe.png';
 let x=0,z=10,yaw=0,w=0,h=0,viewTarget=null,selected='globe',touched=false,spots=[];
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const keys=new Set();
 const LIMIT=13;
 const restrict=(v)=>Math.max(-LIMIT,Math.min(LIMIT,v));
 function select(id,go=true){
  const s=stations[id];if(!s)return;
  selected=id;
  for(const b of stationButtons)b.setAttribute('aria-pressed',String(b.dataset.station===id));
  $('obs-station-title').textContent=s.name;$('obs-station-copy').textContent=s.copy;
  $('obs-open').setAttribute('href',s.link);
  if(go){
   const len=Math.hypot(s.x,s.z)||1, tx=s.x*1.38,tz=s.z*1.38;
   const a=Math.atan2(-s.x/len,s.z/len);
   if(reduced){x=tx;z=tz;yaw=a;draw(0);}else viewTarget={x:tx,z:tz,yaw:a};
   $('obs-position').textContent='Station '+s.tag+' · '+s.name;
  }
 }
 function nudge(mode,dt){
  viewTarget=null;
  const v=dt*5;
  if(mode==='left')yaw-=dt*2.15;
  if(mode==='right')yaw+=dt*2.15;
  if(mode==='forward'||mode==='back'){
   const sign=mode==='forward'?1:-1;x=restrict(x+Math.sin(yaw)*v*sign);z=restrict(z-Math.cos(yaw)*v*sign);
  }
  if(mode==='strafeL'||mode==='strafeR'){
   const sign=mode==='strafeR'?1:-1;x=restrict(x+Math.cos(yaw)*v*sign);z=restrict(z+Math.sin(yaw)*v*sign);
  }
  $('obs-position').textContent='Exploring the deck';
 }
 const map={w:'forward',s:'back',a:'strafeL',d:'strafeR',arrowup:'forward',arrowdown:'back',arrowleft:'left',arrowright:'right'};
 canvas.addEventListener('keydown',ev=>{const key=ev.key.toLowerCase(), act=map[key];if(!act)return;ev.preventDefault();if(reduced){nudge(act,.21);draw(0);}else keys.add(act);});
 canvas.addEventListener('keyup',ev=>keys.delete(map[ev.key.toLowerCase()]));
 canvas.addEventListener('blur',()=>keys.clear());
 canvas.addEventListener('pointerdown',ev=>{touched={x:ev.clientX,y:ev.clientY,moved:false};canvas.setPointerCapture(ev.pointerId);});
 canvas.addEventListener('pointermove',ev=>{if(!touched)return;const d=ev.clientX-touched.x;if(Math.abs(d)>3||touched.moved){touched.moved=true;viewTarget=null;yaw-=d*.008;touched.x=ev.clientX;draw(0);}});
 canvas.addEventListener('pointerup',ev=>{
  if(touched&&!touched.moved){const box=canvas.getBoundingClientRect(),px=ev.clientX-box.left,py=ev.clientY-box.top;const a=spots.find(s=>Math.abs(s.px-px)<52&&Math.abs(s.py-py)<29);if(a)select(a.id);}
  touched=false;
 });
 canvas.addEventListener('pointercancel',()=>{touched=false;});
 for(const b of document.querySelectorAll('[data-step]'))b.addEventListener('click',()=>{nudge(b.dataset.step,.27);draw(0);});
 for(const b of stationButtons)b.addEventListener('click',()=>select(b.dataset.station));
 $('obs-reset').addEventListener('click',()=>{x=0;z=10;yaw=0;keys.clear();viewTarget=null;$('obs-position').textContent='Observation deck';select('globe',false);draw(0);});
 function project(wx,wy,wz){
  const dx=wx-x,dz=wz-z, s=Math.sin(yaw),c=Math.cos(yaw), d=dx*s-dz*c;
  if(d<.19)return null;
  const f=Math.min(w*.72,h*1.05)/d;return {x:w/2+(dx*c+dz*s)*f,y:h*.49-(wy-1.65)*f,d,f};
 }
 function wire(a,b,stroke,width=1){
  const p=project(...a),q=project(...b);if(!p||!q)return;
  ctx.beginPath();ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.moveTo(p.x,p.y);ctx.lineTo(q.x,q.y);ctx.stroke();
 }
 function circle(radius,height,stroke,width=1){
  for(let i=0;i<64;i++){
   const a=i*Math.PI/32,b=(i+1)*Math.PI/32;
   wire([radius*Math.cos(a),height,radius*Math.sin(a)],[radius*Math.cos(b),height,radius*Math.sin(b)],stroke,width);
  }
 }
 function draw(ms){
  if(!w||!h)return;
  const g=ctx.createLinearGradient(0,0,0,h);g.addColorStop(0,'#071421');g.addColorStop(.5,'#122c3d');g.addColorStop(1,'#060e19');ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
  ctx.fillStyle='#6a909f';
  for(let i=0;i<95;i++){const sx=((i*137+yaw*w*.7)%w+w)%w,sy=(i*53)%(h*.53);ctx.fillRect(sx,sy,i%7===0?2:1,1);}
  for(let i=-14;i<=14;i+=2)for(let j=-14;j<14;j+=2){
   wire([i,0,j],[i,0,j+2],'#274756');
   wire([j,0,i],[j+2,0,i],'#274756');
  }
  circle(2.8,.025,'#71bfb0',1.4);circle(6.1,.025,'#416f80');circle(10.8,.025,'#3b6677');
  circle(10.8,4.5,'#2d5266');circle(10.8,6,'#264657');
  for(let i=0;i<12;i++){const a=i*Math.PI/6,xx=Math.cos(a)*10.8,zz=Math.sin(a)*10.8;wire([xx,0,zz],[xx,4.5,zz],'#2b4a5e',2);}
  const features=Object.entries(stations).map(([id,s])=>({id,s,p:project(s.x,1.25,s.z)})).filter(n=>n.p);
  const earth=project(0,2.35,0);if(earth)features.push({id:'earth',p:earth});
  features.sort((a,b)=>b.p.d-a.p.d);spots=[];
  for(const {id,s,p} of features){
   if(id==='earth'){
    const r=Math.min(w*.49,h*.48,p.f*1.29);
    const glow=ctx.createRadialGradient(p.x,p.y,r*.55,p.x,p.y,r*1.45);glow.addColorStop(0,'#4bafa260');glow.addColorStop(1,'#4bafa200');ctx.fillStyle=glow;ctx.fillRect(p.x-r*1.5,p.y-r*1.5,r*3,r*3);
    ctx.strokeStyle='#6faab2';ctx.beginPath();ctx.ellipse(p.x,p.y,r*1.22,r*.38,-.31,0,Math.PI*2);ctx.stroke();
    if(globe.complete&&globe.naturalWidth)ctx.drawImage(globe,p.x-r,p.y-r,r*2,r*2);
    else{ctx.fillStyle='#307c8d';ctx.beginPath();ctx.arc(p.x,p.y,r,0,Math.PI*2);ctx.fill();}
    if(!reduced){const a=ms/1800;ctx.fillStyle='#b5ffe6';ctx.beginPath();ctx.arc(p.x+Math.cos(a)*r*1.16,p.y+Math.sin(a)*r*.43,3,0,Math.PI*2);ctx.fill();}
    continue;
   }
   if(p.x<-100||p.x>w+100||p.y<0||p.y>h)continue;
   const fw=Math.min(145,Math.max(73,p.f*1.9)),fh=Math.min(55,Math.max(29,p.f*.75));
   const cx=p.x-fw/2, cy=p.y-fh/2;
   const b=project(s.x,0,s.z);if(b){ctx.strokeStyle='#6b94a3';ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(b.x,b.y);ctx.stroke();}
   ctx.fillStyle=id===selected?'#9cead8':'#102e41';ctx.fillRect(cx,cy,fw,fh);
   ctx.strokeStyle='#83d6c2';ctx.strokeRect(cx,cy,fw,fh);
   ctx.fillStyle=id===selected?'#09222a':'#b7eadf';ctx.font='600 '+Math.max(10,Math.min(14,p.f*.19))+'px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(s.tag+' / '+s.name,p.x,p.y,fw-8);
   spots.unshift({id,px:p.x,py:p.y});
  }
 }
 function resize(){
  const bb=canvas.getBoundingClientRect(),ratio=Math.min(2,devicePixelRatio||1);
  w=bb.width;h=bb.height;canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);ctx.setTransform(ratio,0,0,ratio,0,0);draw(0);
 }
 let prev=0, visible=true;
 const block=new IntersectionObserver(entries=>{visible=entries.some(x=>x.isIntersecting);});block.observe(canvas);
 function loop(ms){
  const dt=prev?Math.min(.05,(ms-prev)/1000):0;prev=ms;
  if(visible){
   for(const k of keys)nudge(k,dt);
   if(viewTarget){
    const f=Math.min(1,dt*6),dif=Math.atan2(Math.sin(viewTarget.yaw-yaw),Math.cos(viewTarget.yaw-yaw));
    x+=(viewTarget.x-x)*f;z+=(viewTarget.z-z)*f;yaw+=dif*f;
    if(Math.abs(x-viewTarget.x)+Math.abs(z-viewTarget.z)+Math.abs(dif)<.025){x=viewTarget.x;z=viewTarget.z;yaw=viewTarget.yaw;viewTarget=null;}
   }
   draw(ms);
  }
  requestAnimationFrame(loop);
 }
 new ResizeObserver(resize).observe(canvas);globe.addEventListener('load',()=>draw(0));select('globe',false);resize();if(!reduced)requestAnimationFrame(loop);
})();
