'use strict';
window.makePortfolioSculpture = function(host) {
  const canvas=document.createElement('canvas'); canvas.id='sculpture'; canvas.setAttribute('aria-hidden','true');
  const gl=canvas.getContext('webgl',{alpha:true,antialias:true,premultipliedAlpha:true,depth:true,powerPreference:'low-power'});
  if(!gl)return makeSoftwareSculpture(host,canvas);
  const vertex=`
    attribute vec3 pos; attribute vec3 normal; attribute vec2 uv;
    uniform mat3 orient; uniform vec3 warp; uniform vec2 offset; uniform vec2 scale; uniform float time;
    varying vec3 point; varying vec3 N; varying vec2 param;
    void main(){
      vec3 p=pos;
      p.x*=warp.x; p.y/=warp.x;
      p*=warp.y;
      p+=warp.z*0.13*sin(pos*5.2+vec3(0.,2.0,4.0));
      point=orient*p;
      N=orient*normalize(normal*vec3(1./warp.x,warp.x,1.));param=uv;
      float W=4.7-point.z;
      gl_Position=vec4(offset*W+vec2(point.x,-point.y)*scale*4.7,-.44*point.z,W);
    }`;
  const fragment=`
    precision highp float;
    varying vec3 point; varying vec3 N; varying vec2 param;
    uniform float time; uniform float opacity;
    float sat(float x){return clamp(x,0.,1.);}
    float spec(vec3 n,vec3 l,vec3 v,float p){return pow(sat(dot(n,normalize(l+v))),p);}
    void main(){
      vec3 n=normalize(N);
      vec3 v=normalize(vec3(0.,0.,4.7)-point);
      vec3 k=normalize(vec3(-.63,-.57,.78));
      vec3 f=normalize(vec3(.76,.06,.62));
      vec3 b=normalize(vec3(.13,.64,-.62));
      float facing=sat(dot(n,v));
      float rim=pow(1.-facing,3.0);
      float blend=.5+.5*sin(param.x*3.+n.z*1.75+time*.46+.10*cos(param.y+param.x*1.5));
      vec3 deep=vec3(.095,.031,.24), blue=vec3(.31,.25,.69), violet=vec3(.56,.20,.69), rose=vec3(.62,.22,.46);
      vec3 coat=mix(blue,violet,smoothstep(.12,.81,blend));
      coat=mix(coat,rose,.28*smoothstep(.25,1.,n.x));
      vec3 reflected=reflect(-v,n);
      float silk=.32+.54*sat(dot(n,k))+.22*sat(dot(n,f))+.1*sat(dot(n,b));
      float studio=pow(sat(1.-abs(reflected.x+.51)*2.25),5.)*smoothstep(-.10,.48,-reflected.y)*smoothstep(-.18,.68,reflected.z);
      float strip=pow(sat(1.-abs(reflected.y-.44)*4.8),9.)*smoothstep(-.75,.64,reflected.x);
      vec3 col=mix(deep,coat,silk)+vec3(.39,.43,.63)*studio+vec3(.47,.30,.44)*strip;
      col+=vec3(.78,.78,.96)*spec(n,k,v,55.)*.74;
      col+=vec3(.81,.48,.59)*spec(n,f,v,76.)*.50;
      col+=mix(vec3(.22,.39,.69),vec3(.62,.27,.53),blend)*rim*.43;
      col+=vec3(.17,.11,.24)*spec(n,b,v,14.)*.46;
      col=vec3(1.)-exp(-col*1.42);
      col=pow(clamp(col,0.,1.),vec3(.78));
      gl_FragColor=vec4(col*opacity,opacity);
    }`;
  function shader(type,src) {
    const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);
    if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)){const why=gl.getShaderInfoLog(s);gl.deleteShader(s);throw new Error(why);}
    return s;
  }
  let program;
  try{
    program=gl.createProgram();gl.attachShader(program,shader(gl.VERTEX_SHADER,vertex));gl.attachShader(program,shader(gl.FRAGMENT_SHADER,fragment));gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(program));
  }catch(e){host.dataset.sculpture='fallback';console.warn('Sculpture initialization:',e.message);return makeSoftwareSculpture(host,document.createElement('canvas'));}
  const a=192,b=36,tau=2*Math.PI;
  const mesh=[],indices=[];
  const add=(p,q)=>p.map((x,i)=>x+q[i]), number=(p,q)=>p.map(x=>x*q), sub=(p,q)=>p.map((x,i)=>x-q[i]);
  const cross=([x,y,z],[X,Y,Z])=>[y*Z-z*Y,z*X-x*Z,x*Y-y*X];
  const unit=p=>number(p,1/(Math.hypot(...p)||1));
  function axis(u){const r=.79+.32*Math.cos(3*u);return [r*Math.cos(2*u),r*Math.sin(2*u),.38*Math.sin(3*u)];}
  function surf(u,v){
    const tang=unit(sub(axis(u+.001),axis(u-.001))),side=unit(cross(tang,[0,0,1])),up=cross(tang,side);
    const phase=v+u*1.5, thick=.151+.050*Math.sin(u*5), width=thick*(1+.06*Math.cos(u*3));
    return add(axis(u),add(number(side,width*Math.sin(phase)),number(up,thick*Math.cos(phase))));
  }
  // Duplicated seam rings coincide after a half-turn of the cross-section.
  for(let i=0;i<=a;i++)for(let j=0;j<=b;j++){
    const u=i*tau/a,v=j*tau/b,p=surf(u,v);
    const tu=sub(surf(u+.0008,v),surf(u-.0008,v)),tv=sub(surf(u,v+.0008),surf(u,v-.0008));
    let n=unit(cross(tu,tv));
    if(n.reduce((acc,x,k)=>acc+x*(p[k]-axis(u)[k]),0)<0)n=number(n,-1);
    mesh.push(...p,...n,u,v);
    if(i<a&&j<b){const k=i*(b+1)+j;indices.push(k,k+b+1,k+1,k+1,k+b+1,k+b+2);}
  }
  gl.useProgram(program);
  const loc=Object.fromEntries(['orient','warp','offset','scale','time','opacity'].map(k=>[k,gl.getUniformLocation(program,k)]));
  const ab=gl.createBuffer(),ib=gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER,ab);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(mesh),gl.STATIC_DRAW);
  for(const [k,n,o] of [['pos',3,0],['normal',3,3],['uv',2,6]]){
    const i=gl.getAttribLocation(program,k);gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,gl.FLOAT,false,32,o*4);
  }
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(indices),gl.STATIC_DRAW);
  gl.enable(gl.DEPTH_TEST);gl.clearColor(0,0,0,0);gl.clearDepth(1);
  host.append(canvas);host.dataset.sculpture='smooth';
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();host.dataset.sculpture='fallback';canvas.hidden=true;});
  return function(w,h,cx,cy,sc,rotate,t,ease,stretch){
    if(gl.isContextLost())return false;
    const d=Math.min(w<720?1.75:1.6,window.devicePixelRatio||1);
    const W=Math.round(w*d),H=Math.round(h*d);
    if(canvas.width!==W||canvas.height!==H){canvas.width=W;canvas.height=H;gl.viewport(0,0,W,H);}
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    gl.uniformMatrix3fv(loc.orient,false,new Float32Array([...rotate([1,0,0]),...rotate([0,1,0]),...rotate([0,0,1])]));
    gl.uniform3f(loc.warp,stretch,1+(1-ease)*.54,1-ease);
    gl.uniform2f(loc.offset,cx/w*2-1,1-2*cy/h);
    gl.uniform2f(loc.scale,2*sc/w,2*sc/h);
    gl.uniform1f(loc.time,t);gl.uniform1f(loc.opacity,.65+.35*ease);
    gl.drawElements(gl.TRIANGLES,indices.length,gl.UNSIGNED_SHORT,0);
    return true;
  };
};

function makeSoftwareSculpture(host,canvas) {
  canvas.id='sculpture';canvas.setAttribute('aria-hidden','true');
  const context=canvas.getContext('2d',{alpha:true});
  if(!context)return null;
  const U=144,V=30,T=2*Math.PI, points=[], faces=[];
  const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],diff=(a,b)=>a.map((x,i)=>x-b[i]);
  const cross=([a,b,c],[x,y,z])=>[b*z-c*y,c*x-a*z,a*y-b*x];
  const norm=(v)=>{const len=Math.hypot(...v)||1;return v.map(x=>x/len);};
  const center=u=>{const r=.79+.32*Math.cos(3*u);return [r*Math.cos(2*u),r*Math.sin(2*u),.38*Math.sin(3*u)];};
  function ring(u,v){
    const t=norm(diff(center(u+.001),center(u-.001))),side=norm(cross(t,[0,0,1])),up=cross(t,side),r=.151+.05*Math.sin(u*5);
    return center(u).map((x,k)=>x+side[k]*r*(1+.06*Math.cos(u*3))*Math.sin(v+u*1.5)+up[k]*r*Math.cos(v+u*1.5));
  }
  for(let j=0;j<=U;j++)for(let k=0;k<=V;k++){
    const u=j/U*T,v=k/V*T,p=ring(u,v),n=norm(cross(diff(ring(u+.001,v),ring(u-.001,v)),diff(ring(u,v+.001),ring(u,v-.001))));
    const n2=dot(n,diff(p,center(u)))<0?n.map(x=>-x):n;
    points.push({p,n:n2,s:3*u+.10*Math.cos(v+u*1.5),warp:p.map((x,k)=>Math.sin(x*5.2+k*2))});
    const i=j*(V+1)+k;
    if(j<U&&k<V)faces.push(i,i+V+1,i+1,i+1,i+V+1,i+V+2);
  }
  canvas.className='sculpture-soft';host.append(canvas);host.dataset.sculpture='software-smooth';
  const colorsX=new Float32Array(points.length),colorsY=new Float32Array(points.length),colorsZ=new Float32Array(points.length),red=new Float32Array(points.length),green=new Float32Array(points.length),blue=new Float32Array(points.length);
  let side=0,data,buff,depth,frame=0;
  const sat=x=>Math.max(0,Math.min(1,x));
  const L=norm([-.65,-.53,.71]),F=norm([.68,.19,.58]),B=norm([.2,.57,-.68]);
  return function(w,h,cx,cy,sc,rotate,t,ease,stretch){
    const half=sc*1.82, paper=w<720?440:730;
    canvas.style.left=(cx-half)+'px';canvas.style.top=(cy-half)+'px';
    canvas.style.width=(half*2)+'px';canvas.style.height=(half*2)+'px';canvas.style.opacity=String(.65+.35*ease);
    if(paper!==side){side=paper;canvas.width=side;canvas.height=side;data=context.createImageData(side,side);buff=data.data;depth=new Float32Array(side*side);}
    const scale=side/3.64,infl=1-ease, zoom=1+infl*.54;
    buff.fill(0);depth.fill(-Infinity);
    for(let i=0;i<points.length;i++){
      const {p,n,s,warp}=points[i];
      const q=rotate([p[0]*stretch*zoom+infl*.13*warp[0],p[1]/stretch*zoom+infl*.13*warp[1],p[2]*zoom+infl*.13*warp[2]]);
      const N=norm(rotate([n[0]/stretch,n[1]*stretch,n[2]]));
      const V=norm([-q[0],-q[1],4.7-q[2]]);
      const K=norm([L[0]+V[0],L[1]+V[1],L[2]+V[2]]),J=norm([F[0]+V[0],F[1]+V[1],F[2]+V[2]]);
      const factor=4.7/(4.7-q[2]), f=sat(dot(N,V)), rim=(1-f)**3;
      const u=.5+.5*Math.sin(s+N[2]*1.6+t*.46), shine=.31+.57*sat(dot(N,L))+.22*sat(dot(N,F))+.11*sat(dot(N,B));
      const rX=2*f*N[0]-V[0],rY=2*f*N[1]-V[1],rZ=2*f*N[2]-V[2];
      const reflect= Math.pow(sat(1-Math.abs(rX+.50)*2.35),5)*sat((-.06-rY)*2.4)*sat((rZ+.16)*1.4);
      const edge=Math.pow(sat(1-Math.abs(rY-.38)*5),6)*sat((rX+.50)*1.17);
      const spec=Math.pow(sat(dot(N,K)),46)*.77, spec2=Math.pow(sat(dot(N,J)),76)*.44;
      const tone=x=>255*Math.pow(1-Math.exp(-x*1.43),.78);
      red[i]=tone(.10+shine*(.22+.33*u)+.19*rim+.62*reflect+.58*edge+.79*spec+.7*spec2);
      green[i]=tone(.025+shine*(.16-.035*u)+.115*rim+.60*reflect+.44*edge+.8*spec+.4*spec2);
      blue[i]=tone(.19+shine*(.46-.125*u)+.28*rim+.88*reflect+.54*edge+.94*spec+.54*spec2);
      colorsX[i]=side*.5+q[0]*factor*scale;colorsY[i]=side*.5+q[1]*factor*scale;colorsZ[i]=factor;
    }
    for(let i=0;i<faces.length;i+=3){
      const ia=faces[i],ib=faces[i+1],ic=faces[i+2];
      const ax=colorsX[ia],ay=colorsY[ia],bx=colorsX[ib],by=colorsY[ib],cx=colorsX[ic],cy=colorsY[ic];
      const den=(by-cy)*(ax-cx)+(cx-bx)*(ay-cy);
      if(Math.abs(den)<.002)continue;
      const loX=Math.max(0,Math.ceil(Math.min(ax,bx,cx)-.5)),hiX=Math.min(side-1,Math.floor(Math.max(ax,bx,cx)-.5)),loY=Math.max(0,Math.ceil(Math.min(ay,by,cy)-.5)),hiY=Math.min(side-1,Math.floor(Math.max(ay,by,cy)-.5));
      const da=(by-cy)/den,db=(cy-ay)/den,za=colorsZ[ia],zb=colorsZ[ib],zc=colorsZ[ic];
      for(let y=loY;y<=hiY;y++){
        let a=da*(loX+.5-cx)+(cx-bx)*(y+.5-cy)/den,b=db*(loX+.5-cx)+(ax-cx)*(y+.5-cy)/den;
        for(let x=loX;x<=hiX;x++,a+=da,b+=db){
          const c=1-a-b;
          if(a<-.00008||b<-.00008||c<-.00008)continue;
          const z=za*a+zb*b+zc*c,p=y*side+x;
          if(z<depth[p])continue;
          depth[p]=z;const k=p*4;
          buff[k]=red[ia]*a+red[ib]*b+red[ic]*c;buff[k+1]=green[ia]*a+green[ib]*b+green[ic]*c;buff[k+2]=blue[ia]*a+blue[ib]*b+blue[ic]*c;buff[k+3]=255;
        }
      }
    }
    context.putImageData(data,0,0);canvas.dataset.draws=String(++frame);
    return true;
  };
}
