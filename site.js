'use strict';
const hero=document.querySelector('.hero'), toggle=document.querySelector('#motion'), main=document.body;
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const choices=[...document.querySelectorAll('[data-work]')], exhibit=id=>document.getElementById(id);
const tau=2*Math.PI, clamp=(v,l=0,h=1)=>Math.min(h,Math.max(l,v)), mix=(a,b,t)=>a+(b-a)*t;
let paused=reduced.matches, frame=0, time=0, prev=0, scroll=0, targetScroll=0, px=0,py=0, ax=0,ay=0;
const glide=(a,b,t=.09)=>a+(b-a)*t;
function choose(id){
  for(const b of choices){
    const active=b.dataset.work===id;b.setAttribute('aria-pressed',String(active));exhibit(b.dataset.work).hidden=!active;
  }
  requestAnimationFrame(refresh);
}
const hashProject=()=>choices.find(b=>('#'+b.dataset.work)===location.hash)?.dataset.work;
choices.forEach((b,i)=>{
  b.addEventListener('click',()=>choose(b.dataset.work));
  b.addEventListener('keydown',e=>{
    let k={ArrowRight:(i+1)%choices.length,ArrowLeft:(i+choices.length-1)%choices.length,Home:0,End:choices.length-1}[e.key];
    if(k===undefined)return;e.preventDefault();choices[k].focus();choose(choices[k].dataset.work);
  });
});
addEventListener('hashchange',()=>{const id=hashProject();if(id)choose(id)});
const seeded=n=>{const f=Math.sin(n*127.1+19.5)*43758.5453;return f-Math.floor(f)};
const orbits=Array.from({length:107},(_,i)=>[seeded(i+1),seeded(i+111),seeded(i+244),seeded(i+351)]);
const base=(u)=>{const r=.79+.32*Math.cos(3*u);return [r*Math.cos(2*u),r*Math.sin(2*u),.38*Math.sin(3*u)]};
const sub=(a,b)=>a.map((v,i)=>v-b[i]), cross=([a,b,c],[x,y,z])=>[b*z-c*y,c*x-a*z,a*y-b*x];
const norm=a=>{const d=Math.hypot(...a)||1;return a.map(v=>v/d)};
const mesh=[], n=88, m=10;
for(let j=0;j<n;j++){
  const u=j/n*tau,p=base(u), tangent=norm(sub(base(u+.001),base(u-.001))), out=norm(cross(tangent,[0,0,1])), up=cross(tangent,out);
  for(let k=0;k<m;k++){
    const v=k/m*tau+u*1.5,r=.149+.055*Math.sin(5*u);
    mesh.push(p.map((val,i)=>val+r*(Math.sin(v)*out[i]+Math.cos(v)*up[i])));
  }
}
const faceIds=[];
for(let j=0;j<n;j++)for(let k=0;k<m;k++)faceIds.push([j*m+k,((j+1)%n)*m+k,((j+1)%n)*m+(k+1)%m,j*m+(k+1)%m]);
function makeLayer(el){
  const ctx=el.getContext('2d',{alpha:true});
  return {el,ctx,w:0,h:0,p:el.parentElement,visible:true,x:0,y:0,tx:0,ty:0};
}
const fineSculpture=window.makePortfolioSculpture?.(hero);
const stage=makeLayer(document.querySelector('#prism')), artifacts=[...document.querySelectorAll('.artifact')].map(makeLayer), layers=[stage,...artifacts].filter(l=>l.ctx);
function size(l){
  const w=l.p.clientWidth,h=l.p.clientHeight;
  if(!w||!h)return false;
  const d=Math.min(l===stage?1.65:1.45,devicePixelRatio||1);
  if(l.w!==w||l.h!==h||l.d!==d){
    l.w=w;l.h=h;l.d=d;l.el.width=Math.round(w*d);l.el.height=Math.round(h*d);l.ctx.setTransform(d,0,0,d,0,0);
  }return true;
}
function line(ctx,a,b){ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);ctx.stroke()}
function shape(ctx,pts){
  ctx.beginPath();pts.forEach((p,i)=>i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]));ctx.closePath();
}
function halo(ctx,x,y,r,c){
  const g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,c);g.addColorStop(1,'#0000');
  ctx.fillStyle=g;ctx.fillRect(x-r,y-r,2*r,2*r);
}
function drawStage(t,progress){
  const {ctx,w,h}=stage;if(!w||!h)return;
  const mob=w<=710,cx=w*(mob ? .5 : .72)+ax*(mob ? 10 : 15),cy=h*(mob ? .53 : .48)+ay*12-progress*h*.055;
  const sc=Math.min(w*(mob ? .255 : .148),h*(mob ? .235 : .30))*(1+progress*.13);
  const intro=paused?1:clamp(t/.95), ease=1-(1-intro)**3;
  const twist=.7+t*.76+ax*.9+progress*1.2, tilt=-.47+Math.sin(t*.65)*.39+ay*.43+progress*.28, roll=-.36+t*.22;
  const a=Math.cos(twist),b=Math.sin(twist),c=Math.cos(tilt),d=Math.sin(tilt),e=Math.cos(roll),f=Math.sin(roll);
  function rotate(p){
    const [x,y,z]=p,xx=a*x+b*z,zz=-b*x+a*z,yy=c*y-d*zz;
    return [e*xx-f*yy,f*xx+e*yy,c*zz+d*y];
  }
  function proj(p){
    const zz=4.7/(4.7-p[2]);
    return [cx+p[0]*zz*sc,cy+p[1]*zz*sc+Math.sin(t*.95)*8,p[2]];
  }
  ctx.clearRect(0,0,w,h);ctx.globalAlpha=.65+.35*ease;
  halo(ctx,cx,cy,sc*1.8,'#ac66ff69');halo(ctx,cx-sc*.65,cy+sc*.62,sc*.9,'#f358bc32');
  for(let i=0;i<orbits.length;i++){
    const [o,k,l,v]=orbits[i], ang=o*tau+t*(.05+k*.2), r=.94+l*.97+progress*.64+k*(1-ease);
    const p=proj(rotate([Math.cos(ang)*r,Math.sin(ang)*r,Math.sin(ang*2+v*6)*(.24+k*.62)]));
    const opacity=Math.round(20+(100+p[2]*45)*(0.35+v*.65)).toString(16).padStart(2,'0');
    ctx.fillStyle=(i%9===0?'#ebffaf':'#e2cbff')+opacity;
    const s=i%9===0?2:1+l;
    ctx.fillRect(p[0],p[1],s,s);
  }
  for(let row=0;row<3;row++){
    let last=null;
    for(let j=0;j<=104;j++){
      const u=j/104*tau,r=1.59+row*.11+progress*.19,point=proj(rotate([Math.cos(u)*r,Math.sin(u)*r,.32*Math.cos(u*2+row*.63)]));
      if(last&&(j+row*7)%24<16){ctx.strokeStyle=row===2?'#e4ffa84c':'#dac0ff50';ctx.lineWidth=.7;line(ctx,last,point);}
      last=point;
    }
  }
  const inflate=1-ease;
  const stretch=1+progress*.18;
  if(fineSculpture?.(w,h,cx,cy+Math.sin(t*.95)*8,sc,rotate,t,ease,stretch)){ctx.globalAlpha=1;hero.classList.add('ready');return;}
  const points=mesh.map((p,i)=>rotate(p.map((v,j)=>v*(1+inflate*1.2)*(j===0?stretch:j===1?1/stretch:1)+inflate*Math.sin(i*.073+j*2)*.57)));
  const pp=points.map(proj), faces=[];
  for(let j=0;j<faceIds.length;j++){
    const ids=faceIds[j],v=ids.map(i=>points[i]), nm=norm(cross(sub(v[1],v[0]),sub(v[3],v[0])));
    faces.push({ids,nm,z:(v[0][2]+v[2][2])/2,j});
  }
  faces.sort((a,b)=>a.z-b.z);
  ctx.lineJoin='round';
  for(const {ids,nm,z,j} of faces){
    const p=ids.map(i=>pp[i]);
    const l=clamp(.46-.68*nm[0]-.36*nm[1]+.18*Math.abs(nm[2]));
    const sheen=Math.pow(1-Math.abs(nm[2]),2), spec=Math.pow(clamp(.74*nm[2]-.56*nm[1]-.37*nm[0]),9);
    const wave=Math.sin(j*.032+t*2.1)*.5+.5;
    const hue=mix(254,308,clamp(wave*.51+nm[1]*.34+.22));
    const light=clamp(18+l*45+sheen*17+spec*29+z*6,19,92);
    shape(ctx,p);
    ctx.fillStyle='hsl('+hue+' 72% '+light+'% / '+(.86+spec*.14)+')';ctx.fill();
    ctx.strokeStyle='hsl('+(hue-12)+' 90% '+Math.min(94,light+11)+'% / '+(.20+sheen*.43)+')';ctx.lineWidth=.58;ctx.stroke();
  }
  ctx.globalAlpha=1;
  for(let i=0;i<4;i++){
    const p=pp[((Math.floor((t*.14+i*.233)%1*n)+n)%n)*m+2];
    if(p[2]<.12)continue;
    const k=9+(Math.sin(t*2+i)*.5+.5)*13;
    halo(ctx,p[0],p[1],k*1.9,'#fff0ff9a');
    ctx.strokeStyle=i===2?'#efffbd':'#fff1ffb9';ctx.lineWidth=.8;
    line(ctx,[p[0]-k,p[1]],[p[0]+k,p[1]]);line(ctx,[p[0],p[1]-k],[p[0],p[1]+k]);
  }
  hero.classList.add('ready');
}
function drawArtifact(l,t){
  const {ctx,w,h,p,x,y}=l;
  if(!w||!h)return;
  const research=p.classList.contains('research-visual'),mode=research?3:p.classList.contains('trust')?1:p.classList.contains('jarvis')?2:0;
  const mobile=w<600, cx=w*(research?.5:mobile?.57:.735)+x*27,cy=h*(research?.46:mobile?.28:.51)+y*21;
  const r=Math.min(w*(research?.23:mobile?.35:.26),h*(research?.53:mobile?.28:.42)), color=['#bfa0ff','#a4ffe4','#ffb9e0','#e7ffa3'][mode];
  ctx.clearRect(0,0,w,h);halo(ctx,cx,cy,r*1.85,color+'37');
  if(mode===3){
    let last=[];
    for(let j=0;j<=12;j++){
      const u=j/12,xx=w*(.095+.81*u);
      const curr=[];
      for(let k=0;k<19;k++){
        const a=k/19*tau+u*1.4+t*.55,rr=r*(.38+Math.sin(u*Math.PI)*.47);
        const point=[xx+Math.cos(a)*rr*.27,cy+Math.sin(a)*rr*(.52+.39*Math.sin(u*8+t*.8)**2)];
        curr.push(point);
        if(last[k]){ctx.lineWidth=.75;ctx.strokeStyle=color+'58';line(ctx,last[k],point);}
        if(k>0){ctx.strokeStyle='#c8abff56';line(ctx,curr[k-1],point);}
        if(k%3===0){ctx.fillStyle=k%2?'#e8ffa7':'#e2c7ff';ctx.fillRect(point[0]-1,point[1]-1,2,2);}
      }last=curr;
    }
    return;
  }
  ctx.save();ctx.translate(cx,cy);
  for(let j=0;j<5;j++){
    const rad=r*(.37+j*.17);
    ctx.beginPath();ctx.ellipse(0,0,rad,rad*(mode===2?.36:mode===0?.69:1),mode===1?0:j*.33+t*.13,0,tau);
    ctx.strokeStyle=color+(j===4?'80':'42');ctx.setLineDash(j%2===0?[2,6]:[]);ctx.lineWidth=1;ctx.stroke();
  }
  ctx.setLineDash([]);
  if(mode===0){
    const pts=Array.from({length:19},(_,i)=>{
      const a=i*2.39996+t*.49, k=.24+seeded(i+459)*.75;
      return [Math.cos(a)*r*k,Math.sin(a)*r*k*.84];
    });
    for(let i=0;i<pts.length;i++){
      const p=pts[i],q=pts[(i+6)%pts.length];
      ctx.strokeStyle=color+'89';line(ctx,p,q);line(ctx,p,[0,0]);
      const f=(t*.55+i*.39)%1;ctx.fillStyle='#eee3ff';ctx.fillRect(mix(p[0],q[0],f),mix(p[1],q[1],f),2,2);
      halo(ctx,p[0],p[1],8,color+'c0');
    }
  }else if(mode===1){
    ctx.rotate(t*.86);const g=ctx.createLinearGradient(0,0,r,0);g.addColorStop(0,color+'00');g.addColorStop(1,color+'9a');ctx.fillStyle=g;ctx.beginPath();ctx.moveTo(0,0);ctx.arc(0,0,r,0,.67);ctx.fill();
    ctx.strokeStyle=color;line(ctx,[0,0],[r,0]);
    for(let i=0;i<7;i++){const a=i*2.39996-t*.86,rr=r*(.34+seeded(i+551)*.59);halo(ctx,Math.cos(a)*rr,Math.sin(a)*rr,9,color+'c0');}
  }else{
    for(let j=0;j<6;j++){
      const rr=r*(.38+j*.11), yy=(j-2.5)*r*.19+Math.sin(t*2+j*.6)*r*.11;
      ctx.strokeStyle=color+'a0';ctx.lineWidth=1.5;ctx.beginPath();ctx.ellipse(0,yy,rr,rr*.26,-.18,0,tau);ctx.stroke();
      const a=t*1.48+j*.83;halo(ctx,Math.cos(a)*rr,yy+Math.sin(a)*rr*.26,11,color);
    }
  }
  ctx.restore();
}
function settle(){
  for(const name of ['--gx','--gy','--drift','--floor'])hero.style.removeProperty(name);
  for(const l of artifacts){l.p.style.removeProperty('--dx');l.p.style.removeProperty('--dy')}
}
function refresh(){
  for(const l of layers)if(size(l)){if(l===stage)drawStage(paused?1.1:time,paused?0:scroll);else drawArtifact(l,paused?2.3:time);}
}
function animate(ms){
  frame=0;if(paused||document.hidden)return;
  time+=prev?clamp((ms-prev)/1000,0,.05):0;prev=ms;
  scroll=glide(scroll,targetScroll);ax=glide(ax,px);ay=glide(ay,py);
  if(stage.visible){
    hero.style.setProperty('--gx',(ay*-11+scroll*15)+'deg');
    hero.style.setProperty('--gy',ax*14+'deg');hero.style.setProperty('--drift',-scroll*65+'px');
    hero.style.setProperty('--floor',(time*21)%50+'px');
    if(stage.ctx)drawStage(time,scroll);
  }
  for(const l of artifacts){
    if(!l.ctx||!l.visible||l.p.closest('[hidden]'))continue;
    l.x=glide(l.x,l.tx);l.y=glide(l.y,l.ty);
    l.p.style.setProperty('--dx',l.x*19+'px');l.p.style.setProperty('--dy',l.y*13+'px');
    drawArtifact(l,time);
  }
  frame=requestAnimationFrame(animate);
}
function resume(){if(!frame&&!paused&&!document.hidden)frame=requestAnimationFrame(animate)}
function setPaused(value){
  paused=value;main.classList.toggle('motion-on',!paused);
  document.documentElement.classList.toggle('motion-paused',paused);
  toggle.textContent=paused?'Play motion':'Pause motion';toggle.setAttribute('aria-pressed',String(paused));
  if(paused){cancelAnimationFrame(frame);frame=0;prev=0;settle();refresh();}else{time=Math.max(time,.02);resume();}
}
function bindPointer(el,move,leave){
  el.addEventListener('pointermove',e=>{
    if(e.pointerType==='touch'||paused)return;
    const r=el.getBoundingClientRect();move((e.clientX-r.left)/r.width*2-1,(e.clientY-r.top)/r.height*2-1);
  });el.addEventListener('pointerleave',leave);
}
bindPointer(hero,(x,y)=>{px=x;py=y},()=>{px=py=0});
for(const l of artifacts)bindPointer(l.p,(x,y)=>{l.tx=x;l.ty=y},()=>{l.tx=l.ty=0});
function onScroll(){targetScroll=clamp(window.scrollY/(hero.clientHeight||1));}
addEventListener('scroll',onScroll,{passive:true});
if('ResizeObserver' in window){const ro=new ResizeObserver(refresh);layers.forEach(l=>ro.observe(l.p));}else addEventListener('resize',refresh);
if('IntersectionObserver' in window){
  const io=new IntersectionObserver(entries=>entries.forEach(entry=>{
    const l=layers.find(l=>l.p===entry.target);if(l)l.visible=entry.isIntersecting;
  }),{rootMargin:'35px'});layers.forEach(l=>io.observe(l.p));
  const reveals=document.querySelectorAll('main section:not(.hero) h2,.research-visual');
  const observer=new IntersectionObserver(entries=>entries.forEach(entry=>{
    if(entry.isIntersecting){entry.target.classList.add('in-view');observer.unobserve(entry.target);}
  }),{threshold:.12});
  reveals.forEach(el=>{el.classList.add('reveal-ready');observer.observe(el)});
}
document.addEventListener('visibilitychange',()=>{prev=0;resume()});
toggle.hidden=false;toggle.addEventListener('click',()=>setPaused(!paused));
reduced.addEventListener('change',e=>setPaused(e.matches));
if(choices.length)choose(hashProject()||choices[0].dataset.work);
onScroll();refresh();setPaused(paused);
