// Local coordinates run from 0 to 1, with a .2 margin for airborne ink.
const TAU=Math.PI*2, count=128000;
const photos = ['portrait','raven',null,null,'poppy',null];
const frames = [[0,0,1],[-.02,.09,.76],[0,0,0],[0,0,0],[-.01,.06,.82],[0,0,0]];
const rand=Math.random, sin=Math.sin, cos=Math.cos;
const clamp=x=>Math.max(0,Math.min(1,x));
const images=photos.map(name=>{
  if(!name)return;
  const image=new Image();
  image.src=name+'.webp';
  return image;
});
function cloud(id){
  const data=new Float32Array(4*count);
  let pixels;
  if(images[id]){
    const c=document.createElement('canvas'); c.width=c.height=960;
    const ctx=c.getContext('2d');
    ctx.drawImage(images[id],0,0,960,960);
    pixels=ctx.getImageData(0,0,960,960).data;
  }
  for(let i=0;i<data.length;i+=4){
    let x,y,z,w;
    if(pixels){
      // Use the actual ink density as a probability distribution.
      const [l,t,s]=frames[id];
      do{x=rand();y=rand()}while(pixels[4*(Math.floor(y*960)*960+Math.floor(x*960))]>252*rand());
      w=.82;z=rand()-.5;
      x=l+s*x; y=t+s*y;
    }else if(id===2){
      // Frenet frame of a trefoil with fine streaks traveling along the knot.
      const a=rand()*TAU,b=Math.floor(rand()*136)/136*TAU;
      const path=u=>[sin(u)+2*sin(2*u),cos(u)-2*cos(2*u),-1.32*sin(3*u)];
      const p=path(a),q=path(a+.001);
      let [u,v,h]=q.map((k,j)=>k-p[j]);
      let d=Math.hypot(u,v,h); u/=d;v/=d;h/=d;
      const l=Math.hypot(u,v),r=.81+.065*sin(9*b+5*a)+.015*rand();
      x=.102*(p[0]+r*(v*cos(b)+h*u*sin(b))/l);
      y=.102*(p[1]+r*(-u*cos(b)+h*v*sin(b))/l);
      z=.102*(p[2]-r*l*sin(b));
      w=.28+.55*(.5+.5*sin(b))+.15*cos(3*a);
    }else if(id===3){
      // A Menger sponge. Each face carries a different weight of ink.
      let cells;
      do{cells=[0,0,0].map(()=>Math.floor(rand()*3)-1)}while(cells.filter(c=>!c).length>1);
      const face=i/4%3, side=rand()>.5?1:-1;
      [x,y,z]=cells.map((c,j)=>(c*1.2+(face===j?.5*side:rand()-.5))*.14);
      w=[.98,.09,.52][face];
    }else{
      // Eclipse. The unlit edge frays into a spray of points.
      const a=rand()*TAU,r=Math.sqrt(rand()),s=.334*r;
      x=s*cos(a);y=s*sin(a);z=.33*Math.sqrt(1-r*r);
      const fade=clamp((x+.1)*2.7);
      x+=fade*fade*(rand()-.25)*.31;
      y+=fade*fade*(rand()-.5)*.19;
      w=(.5+.48*r)*(1-.75*fade);
    }
    data[i]=x;data[i+1]=y;data[i+2]=z;data[i+3]=w;
  }
  return data;
}

const common=`
precision highp float;
uniform float time,progress,spin,gap,pressure,ratio;
uniform int startId,endId;
uniform vec2 pointer;
uniform vec3 ink;
float push(vec2 p){return pressure*(1.-smoothstep(.0,.14,distance(p,pointer)));}
vec2 drift(vec2 p,int id){
 float f=smoothstep(.16,.95,p.x);
 return vec2(.004*sin(time*.68+p.y*5.)+.009*f*sin(7.*p.y-time),
    .007*sin(time*.8)+f*f*(.029*sin(9.*p.x+time*1.35)+.006*cos(25.*p.y-time*1.7)))*
    (id==0?1.:.56);
}
`;
const plane=`#version 300 es
out vec2 uv;
void main(){
 vec2 p=vec2(gl_VertexID==1?2.:0.,gl_VertexID==2?2.:0.);
 uv=vec2(p.x,1.-p.y)*1.4-.2;
 gl_Position=vec4(p*2.-1.,0.,1.);
}`;
const print=`#version 300 es
`+common+`
in vec2 uv;
out vec4 frag;
uniform sampler2D photo;
uniform vec3 frame;
uniform int id;
uniform float opacity;
void main(){
 vec2 p=(uv-frame.xy-drift(uv,id))/frame.z;
 if(min(p.x,p.y)<0.||max(p.x,p.y)>1.) discard;
 float density=1.-texture(photo,p).r;
 float trim=smoothstep(0.,.05,p.y)*(1.-smoothstep(.91,1.,p.y))*(1.-smoothstep(.93,1.,p.x));
 float mask=opacity*(1.-.98*push(uv));
 frag=vec4(ink,density*trim*mask);
}`;
const points=`#version 300 es
`+common+`
layout(location=0) in vec4 a;
layout(location=1) in vec4 b;
out float alpha;
out float red;
float hash(float x){return fract(sin(x*3.771)*3243.196);}
mat2 turn(float t){return mat2(cos(t),sin(t),-sin(t),cos(t));}
bool isPhoto(int id){return id==0||id==1||id==4;}
vec4 position(vec4 pt,int id,float k){
 vec3 p=pt.xyz;
 if(isPhoto(id)){
  p.xy+=drift(p.xy,id);
  pt.w*=smoothstep(0.,.05,p.y)*(1.-smoothstep(.91,1.,p.y));
 }else{
  if(id==2){
    p.xz=turn(.39*sin(time*.47)+.22)*p.xz;
    p.xy=turn(.36+.18*sin(time*.35))*p.xy;
    p.yz=turn(.22+.3*cos(time*.45))*p.yz;
  }else if(id==3){
    p+=round(p/.168)*gap*.087;
    p/=1.+.33*gap;
    p.xz=turn(.68+spin)*p.xz;
    p.yz=turn(.55)*p.yz;
  }else{
    p.xy=turn(time*.052)*p.xy;
    p.x+=.011*sin(16.*p.y+time)*smoothstep(.03,.27,p.x);
  }
  p.xy+=vec2(.36,.46);
 }
 return vec4(p,pt.w);
}
void main(){
 float n=float(gl_VertexID);
 float h=hash(n),k=hash(n+593.),j=hash(n+71.);
 vec4 p=mix(position(a,startId,k),position(b,endId,k),progress);
 float wave=sin(progress*3.14159265);
 vec2 spot=p.xy;
 p.xy+=wave*vec2(.24*sin(k*9.+spot.y*6.+progress*3.),.16*cos(k*8.+spot.x*10.+progress*4.))*(.5+h);
 float force=push(p.xy);
 float scatter=force*(.28+.72*k);
 vec2 delta=p.xy-pointer;
 p.xy+=scatter*(delta*2.5+vec2(cos(j*63.+time),sin(h*31.+time))*.072);
 float mask=mix(isPhoto(startId)?0.:1.,isPhoto(endId)?0.:1.,progress);
 float opacity=max(max(mask,force),smoothstep(.0,.66,wave));
 float width=1.36+.7*j+.55*mix(startId==3?1.:0.,endId==3?1.:0.,progress);
 red=0.;
 if(gl_VertexID<3400){
   // A loose boundary layer keeps circulating even when the print is still.
   float a1=h*6.283+time*(.035+.085*k);
   float radius=.384+.19*pow(j,3.)+.045*sin(3.*a1+time*.31);
   vec2 dust=vec2(.36,.46)+vec2(cos(a1),sin(a1))*radius;
   p.xy=mix(p.xy,dust,.16+.84*k);
   p.xy+=vec2(sin(time*1.4+h*33.),cos(time+j*23.))*.012;
   width=.6+2.*pow(j,7.);
   opacity=.16+.73*pow(h,3.);
   p.w=.88;
   red=step(.958,j);
 }
 gl_PointSize=max(1.,width*ratio);
 alpha=p.w*opacity*min(1.,width*ratio);
 gl_Position=vec4((p.xy-vec2(.5))*vec2(1.,-1.)/.7,0.,1.);
}`;
const dot=`#version 300 es
precision highp float;
in float alpha;
in float red;
out vec4 frag;
uniform vec3 ink,accent;
void main(){
 float f=1.-smoothstep(.24,.5,distance(gl_PointCoord,vec2(.5)));
 frag=vec4(mix(ink,accent,red),f*alpha);
}`;

function gpu(canvas,gl){
  const sources=[],textures=[];
  function program(vs,fs){
    const program=gl.createProgram();
    for(const [type,src] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){
      const shader=gl.createShader(type);
      gl.shaderSource(shader,src);gl.compileShader(shader);
      if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));
      gl.attachShader(program,shader);
    }
    gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
    const uniform={};
    for(let i=0;i<gl.getProgramParameter(program,gl.ACTIVE_UNIFORMS);i++){
      const {name,type}=gl.getActiveUniform(program,i);
      const loc=gl.getUniformLocation(program,name);
      const setter=({[gl.INT]:'uniform1i',[gl.FLOAT]:'uniform1f',[gl.FLOAT_VEC2]:'uniform2fv',[gl.FLOAT_VEC3]:'uniform3fv'})[type];
      if(setter)uniform[name]=value=>gl[setter](loc,value);
    }
    return args=>{
      gl.useProgram(program);
      for(const name in uniform)uniform[name](args[name]);
    };
  }
  const renderImage=program(plane,print), renderPoints=program(points,dot);
  gl.enable(gl.BLEND);
  gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
  function prepare(id){
    if(sources[id])return;
    if(images[id]){
      textures[id]=gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D,textures[id]);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,images[id]);
      gl.generateMipmap(gl.TEXTURE_2D);
    }
    sources[id]=gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER,sources[id]);
    gl.bufferData(gl.ARRAY_BUFFER,cloud(id),gl.STATIC_DRAW);
  }
  return state=>{
    const {startId,endId,progress,pressure}=state;
    prepare(endId);prepare(startId);
    gl.viewport(0,0,canvas.width,canvas.height);
    gl.clear(gl.COLOR_BUFFER_BIT);
    const id=progress<.5?startId:endId;
    const opacity=clamp(1-Math.min(progress,1-progress)*4);
    if(images[id]&&opacity){
      gl.bindTexture(gl.TEXTURE_2D,textures[id]);
      renderImage({...state,id,frame:frames[id],opacity});
      gl.drawArrays(gl.TRIANGLES,0,3);
    }
    renderPoints({...state,ratio:canvas.width/1100});
    [startId,endId].forEach((id,i)=>{
      gl.bindBuffer(gl.ARRAY_BUFFER,sources[id]);
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i,4,gl.FLOAT,false,0,0);
    });
    const idle=progress===1&&images[endId]&&pressure<.001;
    gl.drawArrays(gl.POINTS,0,idle?3400:count);
  };
}

function cpu(canvas){
  const ctx=canvas.getContext('2d'),clouds=[];
  return ({endId:id,time,spin,gap,pointer,pressure,ink})=>{
    const s=canvas.width/1.4;
    ctx.setTransform(s,0,0,s,.2*s,.2*s);
    ctx.clearRect(-.2,-.2,1.4,1.4);
    if(images[id]){
      const [x,y,w]=frames[id];
      ctx.globalAlpha=1;
      ctx.drawImage(images[id],x,y+sin(time)*.01,w,w);
      
      ctx.fillStyle='rgb('+ink.map(k=>k*255).join(',')+')';
      ctx.globalCompositeOperation='lighten';
      ctx.fillRect(x,y+sin(time)*.01,w,w);
      ctx.globalCompositeOperation='source-over';
    }
    const data=clouds[id]??=cloud(id),t=id===3?.68+spin:.6*sin(.6*time);
    const total=images[id]?4000:180000;
    ctx.fillStyle='#181815';
    for(let i=0;i<total;i+=4){
      let x=data[i],y=data[i+1],z=data[i+2];
      if(images[id]){
        x+=.08*cos(i+time);y+=.08*sin(i+time);
      }else{
        if(id===3){
          const move=k=>(k+Math.round(k/.168)*gap*.087)/(1+.33*gap);
          x=move(x);y=move(y);z=move(z);
        }
        if(id!==5){
          const a=cos(t)*x+sin(t)*z,b=cos(t)*z-sin(t)*x;
          x=a;y=.85*y+.526*b;
        }
        x+=.36;y+=.46;
      }
      const f=pressure*clamp(1-Math.hypot(x-pointer[0],y-pointer[1])/.16);
      ctx.globalAlpha=data[i+3]*.87;
      ctx.fillRect(x+f*.09*cos(i),y+f*.09*sin(i),.0028,.0028);
    }
  };
}

export function createArt(canvas,paused){
  let gl=canvas.getContext('webgl2',{antialias:false,alpha:true});
  let paint;
  try{if(gl)paint=gpu(canvas,gl)}catch(e){console.warn(e)}
  if(!paint){
    if(gl){const next=document.createElement('canvas');canvas.replaceWith(next);canvas=next}
    paint=cpu(canvas);
  }
  const s={startId:0,endId:0,time:0,spin:0,gap:.35,pointer:[2,2],progress:1,pressure:0};
  const palettes=[[[.04,.04,.034],[.92,.27,.15]],[[.015,.14,.54],[1,.4,.15]],[[.4,.03,.24],[.91,.58,.2]]];
  let speed=.2,last=0,changed=0,dirty=true,over=0,frame,request=0,live=false;
  function refresh(){
    dirty=true;
    if(!frame)frame=requestAnimationFrame(tick);
  }
  function tick(now){
    frame=0;
    const dt=Math.min(.05,(now-last)*.001);
    if(live&&(dirty||(!paused&&(gl||dt>=.03)))){
      last=now;
      if(!paused){s.time+=dt;if(s.endId===3||s.startId===3)s.spin+=dt*speed}
      s.pressure+=((now-over<400&&over>0&&!paused?1:0)-s.pressure)*.16;
      const u=paused?1:clamp((now-changed)/1250);
      s.progress=changed?u*u*(3-2*u):1;
      if(s.progress===1)s.startId=s.endId;
      paint(s);
      dirty=false;
    }
    if(!paused&&live)frame=requestAnimationFrame(tick);
  }
  new ResizeObserver(()=>{
    canvas.width=canvas.height=Math.min(2160,Math.round(canvas.clientWidth*Math.min(2,devicePixelRatio)));
    refresh();
  }).observe(canvas);
  function scatter(e){
    const r=canvas.getBoundingClientRect();
    s.pointer=[(e.clientX-r.left)/r.width*1.4-.2,(e.clientY-r.top)/r.height*1.4-.2];
    over=performance.now();
  }
  document.addEventListener('pointermove',scatter);
  document.addEventListener('pointerdown',scatter);
  async function change(id,palette=0){
    const revision=++request;
    if(images[id])await images[id].decode();
    if(request!==revision)return;
    if(live&&s.endId!==id){
      s.startId=s.progress>.45?s.endId:s.startId;
      changed=performance.now();
    }else if(!live)s.startId=id;
    s.endId=id;
    [s.ink,s.accent]=palettes[palette];
    live=true;
    document.querySelector('#fallback').hidden=true;
    refresh();
  }
  change(0);
  return {change,pause(v){paused=v;s.pressure=0;refresh()},set(key,v){
    if(key==='spin')speed=v;
    else s.gap=v;
    refresh();
  }};
}
