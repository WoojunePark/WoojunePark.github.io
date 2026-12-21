'use strict';
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const indicators={
 mosaic:{label:'IF 9.7',year:2024,source:'https://topj.lib.whu.edu.cn/show.asp?cat=sci&id=4611'},
 array:{label:'SCIE',source:'https://onlinelibrary.wiley.com/page/journal/22337326/homepage/productinformation.html'},
 structured:{caption:'IEEE CAS Society 대표 학술대회|IEEE CAS Society flagship conference',description:'IEEE 회로·시스템학회(CASS)의 대표 국제학술대회|Flagship conference of the IEEE Circuits and Systems Society',source:'https://2026.ieee-iscas.org/about/index.html'}
};
function loadProjects(list){
 return list.map(p=>{
   const fields=[...new Set(p.fields.map(x=>['3D 비전','AI','그래픽스','시뮬레이션'].indexOf(x)))].sort();
   if(!fields.length||fields.includes(-1))throw Error(p.id+'의 분야 또는 id를 확인하세요.');
   const w={...p,fields,tags:[...new Set(p.tags.map(t=>t.trim()).filter(Boolean))],date:p.date};
   for(const [key,name] of Object.entries({heading:'heading',intro:'summary',title:'title',detail:'paragraphs',result:'result'})){
     const get=l=>{const v=p[l]?.[name]??'';return (Array.isArray(v)?v.join('\n'):v).replaceAll('|','￨')};
     const a=get('ko'),b=get('en');
     if(a||b||name!=='result')w[key]=(a||b)+'|'+(b||a)
   }
   return w
 })
}
const work=loadProjects(JSON.parse(document.getElementById('timeline-data').textContent));
const $=s=>document.querySelector(s), all=s=>Array.from(document.querySelectorAll(s));
const colors=['#00a680','#9753e9','#2677ef','#f28825'], labels=['3D 비전|3D Vision','AI','그래픽스|Graphics','시뮬레이션|Simulation'];
const query=new URLSearchParams(location.search),focusKey=query.get('focus');
const home=JSON.parse(document.getElementById('homepage-data')?.textContent||'{}');
if(home.ipiuHistory)indicators.sisr={
 caption:'국내 대표 영상처리·컴퓨터 비전 학술행사|A leading Korean workshop on image processing and computer vision',
 short:'국내 대표 비전 학술행사|Korean vision workshop',
 source:'https://oia.ajou.ac.kr/kr/ajou/studentNews.do?article.offset=60&articleLimit=12&articleNo=339730&mode=view'
};
const roles=home.roles||{'applied-ai':['nexa','views','scene','mosaic'],'3d-vision':['robot','nexa','mosaic'],graphics:['display','mesh','cloth']};
let en=query.has('lang')?query.get('lang')==='en':!!roles[focusKey]||!navigator.language.startsWith('ko'),active=-1,field=-1;
const mobile=matchMedia('(max-width:900px)');
const systemMotion=matchMedia('(prefers-reduced-motion:reduce)');
// Local design review defaults to motion, without changing the system preference.
const localReview=['127.0.0.1','localhost','[::1]'].includes(location.hostname);
const mode=query.get('motion')||(localReview?'on':'system');
const reduce={matches:false};
function setMotion(){
 reduce.matches=mode==='off'||(mode!=='on'&&systemMotion.matches);
 document.documentElement.dataset.motion=reduce.matches?'off':'on'
}
setMotion();
const t=s=>(s.split('|')[en?1:0]||s.split('|')[0]).replaceAll('￨','|');
const detail=$('#detail'),stream=$('#stream'),graph=$('#graph');
const dot=i=>'<i class="dot" style="--color:'+colors[i]+'"></i>';
// Parametric illustrations. All geometry is generated locally.
const canvas=$('canvas'), ctx=canvas.getContext('2d');
const {sin,cos,PI,sqrt,abs,max,min,pow}=Math, TAU=PI*2;
const palette=['#327deb','#079b9a','#8255df','#f09032','#202a46','#849ab7','#9dbeee','#455a81','#3753b2'];
let faces=[],samples=[],angle,tilt,zoom,seed;
const random=()=>((seed=seed*16807%2147483647)/2147483647);
function patch(fn,nu,nv,shade=0,den=4){
 const at=(i,j)=>fn(i/nu,j/nv);
 for(let i=0;i<nu;i++)for(let j=0;j<nv;j++){
  const p=at(i,j),q=at(i+1,j),r=at(i+1,j+1),s=at(i,j+1);
  faces.push([p,q,r,s,shade]);
  for(let n=0;n<den;n++){
   const u=random(),v=random(),p=at(i+u,j+v);
   const fuzz=random()>.96?random()**3*.26:random()*.009;
   const off=()=>fuzz*(random()*2-1);
   samples.push([p[0]+off(),p[1]+off(),p[2]+off(),shade,.45+random()*.8,random(),fuzz]);
  }
 }
}
function box(x,y,z,w,h,d,c=0,n=4){
 const a=max(1,Math.ceil(w*n)),b=max(1,Math.ceil(h*n)),f=max(1,Math.ceil(d*n)),den=n>=9?13:6;
 for(const k of [-1,1]){
  patch((u,v)=>[x+w*(u-.5),y+h*(v-.5),z+k*d/2],a,b,c,den);
  patch((u,v)=>[x+k*w/2,y+h*(v-.5),z+d*(u-.5)],f,b,c===6?0:c,den);
  patch((u,v)=>[x+w*(u-.5),y+k*h/2,z+d*(v-.5)],a,f,c,den);
 }
}
function ring(x,y,z,R,r,c=4){
 patch((u,v)=>[x+(R+r*cos(v*TAU))*cos(TAU*u),y+(R+r*cos(v*TAU))*sin(TAU*u),z+r*sin(v*TAU)],40,8,c,6)
}
function ball(x,y,z,r,c=0,h=r,d=r){
 patch((u,v)=>[x+r*cos(TAU*u)*sin(PI*v),y+h*cos(PI*v),z+d*sin(TAU*u)*sin(PI*v)],32,16,c,5)
}
function beam(a,b,r,c){
 const [x,y,z]=a,[X,Y,Z]=b,l=Math.hypot(X-x,Y-y),nx=(Y-y)/l,ny=(x-X)/l;
 patch((u,v)=>[x+u*(X-x)+r*nx*cos(v*TAU),y+u*(Y-y)+r*ny*cos(v*TAU),z+u*(Z-z)+r*sin(v*TAU)],10,20,c,8)
}
function model(id){
 faces=[];samples=[];seed=78;tilt=.23;angle=-.53;zoom=1;
 if(paperModel(id))return;
 if(id==='nexa'||id==='views'){
  // Front-loading appliance with door, gasket, controls and feet.
  box(0,0,0,1.47,1.92,1.26,6,12);
  box(0,.98,0,1.5,.045,1.29,5,6);
  box(0,.737,.644,1.47,.34,.04,5,9);
  box(-.49,.743,.671,.419,.28,.024,6,8);
  box(-.49,.77,.69,.28,.032,.012,7,12);
  box(.416,.745,.67,.522,.218,.032,4,16);
  for(let i=0;i<5;i++)box(.24+i*.081,.70,.70,.048,.012,.006,1,6);
  ball(-.05,.744,.69,.126,4,.126,.06);ring(-.05,.744,.724,.105,.015,0);
  ring(0,-.11,.667,.535,.051,5);ring(0,-.11,.71,.474,.064,4);
  ball(0,-.11,.70,.435,7,.435,.111);ring(0,-.11,.77,.398,.023,8);
  ball(0,-.13,.75,.364,4,.364,.069);
  box(0,-.779,.639,1.46,.012,.01,5,8);
  for(const k of [-1,1])box(k*.58,-.99,.44,.18,.06,.16,7);
  if(id==='views'){angle=.63;tilt=.36;zoom=.84}
 }else if(id==='robot'){
  zoom=.98;angle=-.38;
  box(-.4,-.88,0,.93,.16,.69,4,9);
  const joints=[[-.4,-.74,0],[-.8,.12,0],[-.06,.81,0],[.69,.42,0],[.8,.04,0]];
  joints.forEach((p,i)=>{if(i)beam(joints[i-1],p,.204-i*.018,i%2?1:6);ball(...p,.24-i*.024,4);ring(p[0],p[1],.196-i*.02,.113-i*.013,.022,1)});
  for(const k of [-1,1])beam([.8,.04,0],[.8+.14*k,-.22,0],.043,2);
 }else if(id==='scene'){
  tilt=.45;angle=-.65;zoom=.87;
  box(0,-.82,0,2.46,.067,2.3,5,8);
  box(0,-.19,-.98,2.37,1.2,.065,6,6);
  box(-.33,-.56,-.33,1.47,.34,.83,2,10);
  for(let i of [-1,1])box(-.33+i*.34,-.185,-.656,.651,.56,.215,2,10);
  box(.31,-.49,.58,1.1,.092,.52,3,12);
  for(let i of [-1,1])box(.31+.45*i,-.668,.58,.07,.29,.42,4,5);
  box(.85,-.08,-.52,.08,1.44,.08,4,8);ball(.85,.64,-.52,.29,3);
 }else if(id==='display'||id==='ar'){
  angle=id==='ar'?.55:-.35;tilt=.16;
  box(0,.05,-.16,2.8,1.63,.107,4,9);
  box(0,.05,-.087,2.71,1.54,.031,0,10);
  for(let k of [-1,1])beam([k*.94,-.71,-.15],[k*1.05,-.92,.105],.033,4);
  if(id==='display'){box(.03,0,.55,.78,.78,.78,1,13);ring(.03,0,.41,.67,.024,6)}
  else patch((u,v)=>[2.689*(u-.5),.05+.39*sin(6*u+v*2)+.29*v-.16,-.056+.05*sin(v*3)],48,16,1,7)
 }else if(id==='agent'||id==='mesh'){
  angle=-.28;tilt=.06;zoom=.89;
  patch((u,v)=>{
   const a=u*TAU,b=v*TAU,R=.87+.31*cos(3*a),r=.21+.04*cos(a*3);
   return [(R+r*cos(b))*sin(2*a),(R+r*cos(b))*cos(2*a),.53*sin(3*a)+r*sin(b)]
  },id==='mesh'?45:108,id==='mesh'?6:14,id==='mesh'?0:2,15)
 }else if(id==='cloth'){
  tilt=.52;angle=-.65;
  patch((u,v)=>{const x=(u-.5)*2.36,z=(v-.5)*2.1;return [x,.36*sin(4*x+z)+.23*cos(5*z-2*x)-.25*x,z]},34,34,3,15)
 }else if(id==='shirt'){
  angle=-.35;tilt=.02;
  patch((u,v)=>{const a=TAU*u,R=.61+.051*sin(a*8+v*2)+.05*cos(v*6);return [R*cos(a),.62-v*1.57+.045*cos(6*a)*v,.52*R*sin(a)]},36,25,3,11);
  for(let k of [-1,1])beam([.48*k,.59,0],[1.03*k,.21,0],.334,3);
  ball(0,.593,0,.76,3,.287,.36);ball(0,.831,0,.263,4,.062,.186)
 }else{
  tilt=.58;zoom=.94;
  for(let i=0;i<10;i++){const a=TAU*i/10,x=1.01*cos(a),z=1.01*sin(a);box(x,0,z,.35,.4,.35,1,12);ball(x*1.23,0,z*1.23,.155,4)}
  for(let h of [-.23,.23])patch((u,v)=>[(1+.035*cos(TAU*v))*cos(TAU*u),h+.035*sin(TAU*v),(1+.035*cos(TAU*v))*sin(TAU*u)],60,5,5)
 }
}

// Parametric studies for the papers. No screen-space screenshots are interpolated.
function paperModel(id){
 if(['array','structured','light'].includes(id)){
  angle=-.53;tilt=.25;zoom=.96;
  let curved=id==='light',n=id==='array'?4:5;
  for(let i=0;i<n;i++)for(let j=-1;j<=1;j++){
   let x=(i-(n-1)*.5)*(n===4?.63:.51),y=j*.62,z=curved?.55*x*x:0;
   box(x,y,z,.415,.36,.28,curved?2:1,11);ball(x,y,z+.165,.145,4,.145,.105);ring(x,y,z+.223,.135,.018,6)
  }
  return true
 }
 if(id==='mosaic'||id==='sfm'){
  angle=id==='mosaic'?-.7:.7;tilt=.34;zoom=.92;
  for(const k of [-1,1])patch((u,v)=>[k===1?2.4*(u-.5):-1.2,1.8*(v-.5),k===1?-1.2:2.4*(u-.5)],30,20,k===1?1:6,8);
  box(0,-.91,0,2.42,.04,2.4,5,7);
  if(id==='mosaic'){
   box(-.31,-.36,-.2,1.13,1.1,.73,2,9);ball(.55,-.47,.64,.43,1);box(.75,.16,-.68,.57,1.98,.56,7,7)
  }else{
   patch((u,v)=>[cos(u*TAU)*(.42+.21*cos(8*v)),v*1.73-.88,sin(u*TAU)*(.42+.21*cos(8*v))],39,26,1,12)
  }
  return true
 }
 if(id==='sisr'){
  tilt=.29;angle=-.42;
  for(let layer=0;layer<3;layer++){
   let n=4+layer*3;
   for(let i=0;i<n;i++)for(let j=0;j<n;j++){
    let x=i/n-.5,y=j/n-.5;
    box(x*1.88,y*1.88,(layer-1)*.74,1.64/n,1.64/n,.08,(x*x+y*y<.11?2:6),4)
   }
  }
  return true
 }
 return false
}

const count=19200,cache=new Map(),limit=(n,a=0,b=1)=>min(b,max(a,n)),ease=n=>n*n*(3-2*n);
const noise=new Float32Array(count*6),projected=new Float32Array(count*4),cloud=new Float32Array(count*3);
let prng=31;
for(let i=0;i<noise.length;i++)noise[i]=(prng=prng*16807%2147483647)/2147483647;
function spin(p,a,b,s){
 const x=p[0]*cos(a)+p[2]*sin(a),z=p[2]*cos(a)-p[0]*sin(a);
 return [x*s,(p[1]*cos(b)-z*sin(b))*s,(p[1]*sin(b)+z*cos(b))*s]
}
function getShape(id){
 if(cache.has(id))return cache.get(id);
 const detailed=ProjectScenes.build(id,count)||Studio?.sample(id,count);
 if(detailed){cache.set(id,detailed);return detailed}
 model(id);
 const xyz=new Float32Array(count*3),shades=new Uint8Array(count),parts=new Uint8Array(count),light=new Float32Array(count);
 const pool=[];
 for(let i=0;i<count;i++){
  let p=samples[Math.floor((i+random())*samples.length/count)],v=spin(p,angle,tilt,zoom);
  if(id==='cloth'){
   const u=(i%160)/159-.5,w=Math.floor(i/160)/119-.5;
   const x=2.96*u,z=2.3*w;
   const y=.34*sin(x*3.4+z*1.62)+.129*sin(z*5.83-x*2.6)-.23*x+.081*cos(x*5.54-z);
   v=spin([x,y,z],-.43,.52,.975);
   p=[0,0,0,w<-.399?0:4]
  }else if(id==='agent'||id==='mesh'){
   const a=i%240*TAU/240,b=Math.floor(i/240)*TAU/80;
   const R=.88+.33*cos(3*a),r=.24+.06*sin(a*3);
   v=spin([(R+r*cos(b))*sin(2*a),(R+r*cos(b))*cos(2*a),.65*sin(3*a)+r*sin(b)],id==='agent'?-.32:.9,.29,.845);
   p=[0,0,0,cos(b)>.87?0:4]
  }
  pool.push([v[0],v[1],v[2],p[3]])
 }
 pool.sort((a,b)=>a[1]-b[1]);
 for(let start=0;start<count;start+=320)pool.slice(start,start+320).sort((a,b)=>a[0]-b[0]).forEach((p,k)=>{
  const i=start+k;xyz[i*3]=p[0];xyz[i*3+1]=p[1];xyz[i*3+2]=p[2];shades[i]=p[3]===0?2:0;light[i]=p[2]*.5
 });
 const result={id,xyz,shades,light,parts};cache.set(id,result);samples=[];faces=[];return result
}
let shape=null,turn=0,pitch=0,holding=null,drawPending=0,shownId='',aShape,bShape,amount=0;
let W=0,H=0,S=1,D=1,depth,pixels,bits,cols,depthRows;
const raster=document.createElement('canvas'),buf=raster.getContext('2d');
function metrics(){
 const w=canvas.clientWidth,h=canvas.clientHeight,d=min(2,Math.max(1.5,devicePixelRatio||1));
 if(W===w&&H===h&&D===d)return;
 W=w;H=h;D=d;S=min((H-28)*.386,W*.238);
 canvas.width=raster.width=Math.round(W*D);canvas.height=raster.height=Math.round(H*D);
 cols=Math.ceil(W/2);depthRows=Math.ceil(H/2);depth=new Float32Array(cols*depthRows);
 pixels=buf.createImageData(raster.width,raster.height);bits=new Uint32Array(pixels.data.buffer);
}
const comparison=id=>!!Studio&&(id==='robot'||!!ProjectScenes.labels[id]);
function status(){modelUI(shownId||work[active].id)}
// The idle camera lives after shape sampling. Never bake a clock into the reversible morph.
let peek=null,pausePose=false,resumePose,compareTimer=0,justEntered=false;
const entryDelay=1000,compareInterval=3800,transitionDuration=820;
// Multi-stage stories play forward. Dissolve back to the input without
// running the steps backwards or moving the user's camera.
const processDuration={shirt:1320,sisr:1250,scene:2160,views:2260,nexa:2260};
const dissolveDuration=360;
let dissolve=null;
function beginDissolve(duration){
 const frame=document.createElement('canvas');
 frame.width=canvas.width;frame.height=canvas.height;
 frame.getContext('2d').drawImage(raster,0,0);
 dissolve={frame,start:performance.now(),duration,pose:Studio.values[shownId]}
}
function blendReturn(){
 if(!dissolve)return 1;
 const {frame,start,duration}=dissolve;
 const t=limit((performance.now()-start)/duration);
 if(t>=1||reduce.matches||frame.width!==canvas.width||frame.height!==canvas.height){
  dissolve=null;return 1
 }
 // Blend the transparent frames with complementary weights. Points shared
 // by both images retain their original opacity.
 ctx.save();ctx.resetTransform();ctx.globalAlpha=1-ease(t);
 ctx.globalCompositeOperation='destination-out';ctx.fillStyle='#000';
 ctx.fillRect(0,0,canvas.width,canvas.height);
 ctx.globalCompositeOperation='lighter';ctx.drawImage(frame,0,0);
 ctx.restore();requestPaint();return t
}
const hint=document.createElement('span');
hint.className='hold-hint';hint.setAttribute('aria-hidden','true');
hint.innerHTML='<i></i><span data-i="꾹 눌러 비교|Hold to compare"></span>';
$('.stage').append(hint);
const orbit={time:0,last:0,frame:0,visible:false,manual:false,resume:0,yaw:0,tilt:0,viewer:-.76};
const cameraIdleDelay=1200;
function scheduleOrbit(){
 const ready=shape&&!pausePose&&orbit.visible&&!document.hidden&&!reduce.matches&&
  !orbit.manual&&(amount===0||amount===1);
 if(!ready){
  if(orbit.frame)cancelAnimationFrame(orbit.frame);
  orbit.frame=orbit.last=0;
 }else if(!orbit.frame)orbit.frame=requestAnimationFrame(advanceOrbit)
}
function advanceOrbit(now){
 orbit.frame=0;
 if(!orbit.last)orbit.last=now;
 const dt=now-orbit.last;
 // Limit idle CPU work. Scrolling and pointer input still paint at native cadence.
 if(dt>=30){
  orbit.last=now;
  orbit.time+=Math.min(dt,80);
  const phase=TAU*orbit.time/9200;
  const ramp=ease(limit(orbit.time/(mobile.matches?320:720)));
  // Keep the chosen angle. At a rotation limit, ease inward first so the
  // camera has room to swing without clipping or snapping back to the front.
  function sway(start,amplitude,angle,bound){
   const center=limit(start,amplitude-bound,bound-amplitude);
   const direction=start>center?-1:1;
   return start+(center-start)*ease(limit(orbit.time/2300))+direction*amplitude*sin(angle)*ramp
  }
  turn=sway(orbit.yaw,.203,phase,inHead()?.4:Infinity);
  pitch=sway(orbit.tilt,.043,2*phase,inHead()?.19:1.12);
  paint()
 }
 scheduleOrbit()
}
function viewerOffset(){
 // The display uses lateral head position instead of yaw. Resume the
 // sinusoid at the last position, moving toward the center.
 const start=orbit.viewer,span=max(.76,abs(start));
 const phase=Math.acos(-start/span)*(start>0?-1:1);
 return -span*cos(phase+TAU*orbit.time/9200)
}
function takeCamera(){
 dissolve=null;
 clearTimeout(orbit.resume);
 if(orbit.manual)return;
 if(inTV()&&!reduce.matches)Studio.move(viewerOffset());
 orbit.manual=true;
 scheduleOrbit()
}
function releaseCamera(delay=cameraIdleDelay){
 if(!orbit.manual)return;
 clearTimeout(orbit.resume);
 orbit.resume=setTimeout(()=>{
  if(holding)return;
  orbit.manual=false;
  orbit.yaw=turn;orbit.tilt=pitch;
  if(inTV())orbit.viewer=Studio.slide;
  orbit.time=orbit.last=0;
  scheduleOrbit()
 },delay)
}
new IntersectionObserver(([entry])=>{
 orbit.visible=entry.isIntersecting;scheduleOrbit();cueCompare()
}).observe(canvas);
document.addEventListener('visibilitychange',()=>{
 if(document.hidden)cancelGesture();
 else requestPaint();
 scheduleOrbit();cueCompare()
});
window.addEventListener('pageshow',requestPaint);
canvas.addEventListener('contextrestored',requestPaint);
raster.addEventListener('contextrestored',requestPaint);
// An intermediate cloud has its own drag pose, independent of both endpoint cameras.
let inspection=null;
const between=()=>amount>0&&amount<1;
function inspectPose(){
 if(!inspection)return [0,0];
 const {anchor,yaw,tilt}=inspection;
 const fade=ease(limit(amount<anchor?amount/anchor:(1-amount)/(1-anchor)));
 return [yaw*fade,tilt*fade]
}
function startInspection(){
 cancelLanding();
 const [yaw,tilt]=inspectPose();
 inspection={anchor:amount,yaw,tilt}
}
function updateCloud(left,right,t){
 if(t>0&&t<1||work[t<.5?left:right].id!==shownId)leaveCompare();
 if(inspection&&(!t||t===1||aShape.id!==work[left].id||bShape.id!==work[right].id))inspection=null;
 aShape=getShape(work[left].id);bShape=getShape(work[right].id);amount=t;
 shape=t<.5?aShape:bShape;
 if(shownId!==shape.id){
  shownId=shape.id;
  if(comparison(shownId)){
   justEntered=true;
   correctedAt=-Infinity;
   Studio.setStep(shownId,0,between()?175:0);
  }
  clearTimeout(orbit.resume);
  turn=pitch=orbit.yaw=orbit.tilt=orbit.time=orbit.last=0;
  orbit.viewer=-.76;
  orbit.manual=false;holding=null;
  status()
 }
 scheduleOrbit();cueCompare();
 const alpha=limit(1-min(t,1-t)*4);
 $('.model-tools').style.opacity=String(alpha);
 $('.model-tools').inert=alpha<.15;
 paint()
}
function requestPaint(){if(!drawPending)drawPending=requestAnimationFrame(paint)}
// Compact antialiased kernels in one backing store. Fixed noise makes the path exactly reversible.
function splat(x,y,r,alpha,col){
 const radius=r+.46,w=pixels.width,h=pixels.height,rr=radius*radius;
 if(x<radius||x>w-radius||y<radius||y>h-radius||alpha<.013)return;
 for(let j=(y-radius)|0;j<=y+radius;j++){
  const dy=j+.5-y;
  for(let k=(x-radius)|0;k<=x+radius;k++){
   const dx=k+.5-x,m=1-(dx*dx+dy*dy)/rr;
   if(m<=0)continue;
   const a=alpha*min(1,m*1.48),ptr=j*w+k,old=bits[ptr]>>>24;
   if(a*255<old*.27)continue;
   bits[ptr]=col|((old+(255-old)*a)<<24)
  }
 }
}
// Cobalt at the tips, graphite towards the body, with a smooth transition at the wrist.
const tones=Array.from({length:101},(_,i)=>(32+Math.round(219*i/100))<<16|(17+Math.round(54*i/100))<<8|2+Math.round(4*i/100));
const ink=0x201102,blueInk=0xff5300,mist=0xc99767;
// Keep the original shaded point colour underneath the temporary error / correction overlay.
let correctedAt=-Infinity;
function highlightCorrection(){
 if(comparison(shownId)&&!between())correctedAt=performance.now()
}
function mixPoint(a,b,t){
 const channel=shift=>Math.round(((a>>shift)&255)*(1-t)+((b>>shift)&255)*t);
 return channel(0)|(channel(8)<<8)|(channel(16)<<16)
}
const translateScene=t;
function paint(){
 if(drawPending)cancelAnimationFrame(drawPending);
 drawPending=0;metrics();if(!W||!H||!shape)return;
 // Restoring a 2D context resets its transform even when the size is unchanged.
 ctx.setTransform(D,0,0,D,0,0);
 const t=amount,u=1-t,blend=4*t*u,values=Studio?.values||{};
 const weight=id=>(aShape.id===id?u:0)+(bShape.id===id?t:0);
 const tv=weight('display'),hand=weight('robot');
 const aligned=values.robot??1;
 const age=performance.now()-correctedAt;
 const pulse=!between()&&(hand===1||shape.hasCorrection)&&!reduce.matches&&age<1700;
 const green=pulse?ease(limit(age/140))*(1-ease(limit((age-550)/1150)))*(values[shownId]||0):0;
 const red=hand?ease(limit((1-aligned)*1.4))*hand:0;
 // Fade the camera out before the midpoint, where the next model takes over.
 const gain=1-ease(limit(min(t,u)*2));
 const yaw=turn*gain,tiltAngle=pitch*gain;
 const slide=orbit.manual||reduce.matches?Studio?.slide||0:viewerOffset();
 const pose=obj=>obj.pose?.(values[obj.id]||0,slide);
 if(u)pose(aShape);
 if(t)pose(bShape);
 const [lookX,lookY]=inspectPose();
 const a=yaw*(1-tv)+lookX+(aShape.baseYaw||0)*u+(bShape.baseYaw||0)*t;
 const b=tiltAngle*(1-tv)+lookY+(aShape.basePitch||0)*u+(bShape.basePitch||0)*t;
 const ca=cos(a),sa=sin(a),ct=cos(b),st=sin(b);
 const eyeX=-8*sa*ct,eyeY=8*st,eyeZ=8*ca*ct;
 const reveal=limit((abs(yaw)+abs(tiltAngle))*(1-hand-tv)*1.6);
 const scale=S*(.92+.132*hand-.16*blend),cy=(H-25)*(.499-.065*hand);
 // Orbit the appliance in place, leaving the magnified detail beside it.
 const cx=W*.5+scale*(.81*weight('scene')-.59*(weight('views')+weight('nexa')));
 bits.fill(0);depth.fill(-10);
 const unit=limit(S/125,.645,1.19),size=unit*D,flow=blend*blend;
 for(let i=0,j=0,k=0,l=0;i<count;i++,j+=3,k+=4,l+=6){
  let x=aShape.xyz[j]*u+bShape.xyz[j]*t,y=aShape.xyz[j+1]*u+bShape.xyz[j+1]*t,z=aShape.xyz[j+2]*u+bShape.xyz[j+2]*t,fade=1;
  fade=(aShape.opacity?.[i]??1)*u+(bShape.opacity?.[i]??1)*t;
  if(shape.occlude)fade*=1-gain*(1-shape.occlude(shape.parts[i],x,y,z,eyeX,eyeY,eyeZ));
  if(hand){
   fade*=1-hand*ease(limit((-y-.32)/.66));
   if(noise[l+2]<.25){
    x+=hand*.158*(1-aligned);y-=hand*.081*(1-aligned)
   }
  }
  // A small fraction of the outer grains disperse as if caught by a light current.
  const f=noise[l+1]**(31-hand*23),sp=f*(.155+.85*hand*limit(-y+.34))+.078*flow;
  const wave=flow*(.23+.065*noise[l])*sin(y*4.5+x*1.27+t*4.1+z);
  x+=wave+sp*(noise[l+4]-.5)*1.95;
  y+=flow*.32*cos(x*3.2+t*3.1+z*.51)+sp*(noise[l+5]-.49)*1.7;
  z+=flow*.34*sin(4*y+z*1.9)+(noise[l]-.5)*sp;
  cloud[j]=x;cloud[j+1]=y;cloud[j+2]=z;
  const X=x*ca+z*sa,Z=z*ca-x*sa,Y=y*ct-Z*st,d=Z*ct+y*st;
  const r=scale*8/(8-d),px=cx+X*r,py=cy-Y*r;
  projected[k]=px;projected[k+1]=py;projected[k+2]=d;projected[k+3]=fade*(1-f*.61);
  if(px<0||py<0||px>=W||py>=H||fade<.28||f>.24)continue;
  const q=(py*.5|0)*cols+(px*.5|0);
  if(depth[q]<d)depth[q]=d
 }
 for(let i=0,k=0,l=0;i<count;i++,k+=4,l+=6){
  const x=projected[k],y=projected[k+1],d=projected[k+2],f=projected[k+3];
  if(x<0||y<0||x>=W||y>=H||!f)continue;
  const shade=noise[l]<t?bShape.shades[i]:aShape.shades[i];
  const light=aShape.light[i]*u+bShape.light[i]*t;
  const cover=limit((depth[(y*.5|0)*cols+(x*.5|0)]-d-.035)*8);
  const hue=(hand>.01&&noise[l+2]<(.25-.22*aligned)*hand)||shade===2||shade===3||noise[l+2]<.019+.19*blend;
  const surface=aShape.hidden?.[i]?u:0,occ=surface+(bShape.hidden?.[i]?t:0);
  const visibility=1-occ*.97*(1-blend)*(1-reveal);
  const intensity=shade===5?.24:shade===3?.52:shade===1?.96:shade===4?.73:.535;
  const alpha=limit((intensity+.47*light+.136*hand+.04*d)*(.875+noise[l+4]*.25),.09,.99);
  const radius=(.455+.16*hand+.135*noise[l]+.05*d+.04*hue)*size;
  let col=hue?blueInk:shade===5?mist:hand?tones[Math.floor(100*hand*ease(limit((cy-y)/scale*1.45+.095)))]:ink;
  let boost=1;
  if(shape.marks?.[i]&&!between()){
   const error=1-(values[shownId]||0);
   if(error)col=mixPoint(col,0x3737e5,error);
   if(green)col=mixPoint(col,0x69ae00,green);
   boost+=.55*max(green,error)
  }
  if(hand&&noise[l+2]<.25&&f>.57&&(green||red)){
   if(green)col=mixPoint(col,0x69ae00,green);
   if(red)col=mixPoint(col,0x3737e5,red);
   boost+=.66*max(green,red)
  }
  splat(x*D,y*D,radius*boost,min(1,alpha*f*visibility*(1-cover*.46)*(1-.21*blend)*boost),col)
 }
 buf.putImageData(pixels,0,0);ctx.clearRect(0,0,W,H);ctx.drawImage(raster,0,0,W,H);
 const reset=blendReturn();
 if(shape.draw){
  const project=(x,y,z)=>{
   const Z=z*ca-x*sa,r=scale*8/(8-Z*ct-y*st);
   return [cx+(x*ca+z*sa)*r,cy-(y*ct-Z*st)*r]
  };
  // Fade annotations in sequence so words from different frames never overlap.
  const alpha=(1-ease(limit(min(t,u)*3.8)))*ease(abs(2*reset-1));
  shape.draw(ctx,project,scale,alpha,translateScene,green,eyeZ,eyeX,eyeY,reset<.5?dissolve.pose:undefined)
 }
 updateReadout(reset);
 // Continue fading even when a drag has stopped the idle camera.
 if(pulse)requestPaint()
}
const inTV=()=>Studio&&shownId==='display';
const inHead=()=>Studio&&shownId==='robot';
function rotate(a,b){
 turn=inHead()?limit(a,-.4,.4):a;
 pitch=inHead()?limit(b,-.19,.19):limit(b,-1.12,1.12);
 requestPaint()
}
const canCompare=()=>comparison(shownId)&&!between();
function freezePose(){
 clearTimeout(resumePose);pausePose=true;scheduleOrbit()
}
function freePose(delay=0){
 clearTimeout(resumePose);
 const release=()=>{pausePose=false;scheduleOrbit()};
 if(delay)resumePose=setTimeout(release,delay);else release()
}
// The requested step can lead the visible pose by more than two seconds.
// Only settled frames carry endpoint measurements. During a dissolve the
// captions change sides with the annotations at the midpoint.
const progressCopy={
 robot:'보정 중|Calibrating',views:'카메라 배치 중|Placing cameras',
 nexa:'점군 복원 중|Reconstructing points',scene:'공간 구성 중|Generating room',
 shirt:'의상 착용 중|Dressing avatar',sisr:'해상도 복원 중|Upscaling'
};
function updateReadout(reset=1){
 const chip=topTools.querySelector('.compare-state');if(!chip)return;
 const pose=reset<.5?dissolve.pose:Studio.values[shownId]||0;
 const forward=!!Studio.states[shownId];
 const moving=pose>0&&pose<1;
 const phase=moving?(forward?'forward':'back'):(pose===1?'after':'before');
 if(chip.dataset.phase===phase)return;
 chip.dataset.phase=phase;
 const after=phase==='after';
 const labels=ProjectScenes.labels[shownId];
 chip.setAttribute('aria-pressed',String(after));
 chip.setAttribute('aria-busy',String(moving));
 chip.setAttribute('aria-label',labels?t(labels[0])+' ↔ '+t(labels[2]):t('카메라 보정 적용|Apply camera calibration'));
 if(moving){
  const action=forward?progressCopy[shownId]:shownId==='robot'?'보정 해제 중|Removing correction':null;
  chip.querySelector('b').textContent=action?t(action):t(labels[forward?0:2]);
  chip.querySelector('span').textContent=action?'':'→ '+t(labels[forward?2:0]);
  return
 }
 if(labels){
  chip.querySelector('b').textContent=t(labels[after*2]);
  chip.querySelector('span').textContent=t(labels[after*2+1]);
  return
 }
 chip.querySelector('b').textContent=t(after?'보정 후|After':'보정 전|Before');
 chip.querySelector('span').textContent=t(after?'오차 5px 미만|Error < 5px':'오차 20px 초과|Error > 20px');
}
function changeView(value,duration=['shirt','scene','views','nexa'].includes(shownId)?650:320){
 dissolve=null;
 if(!value&&processDuration[shownId]&&duration&&!reduce.matches){
  beginDissolve(min(duration,dissolveDuration));
  duration=0
 }
 if(!value)correctedAt=-Infinity;
 Studio.setStep(shownId,value,duration)
}
function stopCue(){
 clearTimeout(compareTimer);compareTimer=0
}
function cueCompare(delay=justEntered?entryDelay:compareInterval){
 const ready=canCompare()&&orbit.visible&&!document.hidden&&!holding&&!peek;
 hint.classList.toggle('visible',ready&&!hint.dataset.tried);
 if(!ready||reduce.matches){stopCue();return}
 if(compareTimer)return;
 compareTimer=setTimeout(()=>{
  compareTimer=0;
  if(!canCompare()||!orbit.visible||document.hidden||holding||peek||reduce.matches)return;
  justEntered=false;
  freezePose();
  const next=1-(Studio.states[shownId]||0);
  const forward=processDuration[shownId]??transitionDuration;
  const back=processDuration[shownId]?dissolveDuration:transitionDuration;
  const duration=next?forward:back;
  changeView(next,duration);
  freePose(duration);
  // Give both endpoints equal reading time within the original cycle.
  cueCompare(duration+compareInterval-(forward+back)/2)
 },delay)
}
function leaveCompare(){
 dissolve=null;
 correctedAt=-Infinity;
 stopCue();
 hint.classList.remove('visible');
 if(peek)finishPeek(false);
 if(pausePose)freePose()
}
function takeOver(){
 stopCue();justEntered=false;freezePose()
}
function toggleCompare(){
 if(!canCompare()||peek)return;
 takeOver();changeView(1-(Studio.states[shownId]||0));freePose(650);cueCompare()
}
function finishPeek(tap){
 if(!peek)return;
 const {timer,preview,original}=peek;peek=null;clearTimeout(timer);
 if(preview)changeView(original,260);
 else if(tap)changeView(1-original);
 freePose(430)
}
canvas.oncontextmenu=e=>{if(canCompare())e.preventDefault()};
canvas.onpointerdown=e=>{
 if(!e.isPrimary||e.button!==0)return;
 if(canCompare()){
  takeOver();hint.classList.remove("visible");
  peek={original:(Studio.states[shownId]||0),preview:false,timer:setTimeout(()=>{
   peek.preview=true;hint.dataset.tried="yes";changeView(1-peek.original,220)
  },240)}
 }
 canvas.setPointerCapture(e.pointerId);
 holding={id:e.pointerId,x:e.clientX,y:e.clientY,dragging:false}
};
canvas.onpointermove=e=>{
 if(holding){
  if(holding.id!==e.pointerId)return;
  const dx=e.clientX-holding.x,dy=e.clientY-holding.y;
  if(peek&&!peek.preview&&dx*dx+dy*dy>(e.pointerType==='touch'?64:9))finishPeek(false);
  if(!holding.dragging){
   // Ignore small sideways drift while a finger starts a vertical scroll.
   if(e.pointerType==='touch'?abs(dx)<10||abs(dy)>abs(dx):dx*dx+dy*dy<9)return;
   if(between()){
    startInspection();
    Object.assign(holding,{dragging:true,pose:inspection,turn:inspection.yaw,pitch:inspection.tilt})
   }else{
    takeCamera();
    Object.assign(holding,{dragging:true,turn,pitch,slide:Studio?.slide})
   }
  }
  if(holding.pose){
   holding.pose.yaw=holding.turn+dx*.011;
   holding.pose.tilt=limit(holding.pitch+dy*.008,-1.12,1.12);
   requestPaint()
  }else if(inTV())Studio.move(holding.slide+dx*3.5/W);
  else rotate(holding.turn+dx*.011,holding.pitch+dy*.008)
 }else if(!between()&&inTV()&&e.pointerType==='mouse'&&(e.movementX||e.movementY)){
  takeCamera();
  Studio.move(((e.clientX-canvas.getBoundingClientRect().left)/W*2-1)*1.75);
  releaseCamera()
 }
};
function endGesture(tap){
 if(!holding)return;
 finishPeek(tap&&!holding.dragging);
 holding=null;releaseCamera();cueCompare();
 if(!mobile.matches&&between())finishDesktop(650)
}
function cancelGesture(){endGesture(false)}
canvas.onpointerup=e=>{if(holding?.id===e.pointerId)endGesture(true)};
canvas.onpointercancel=canvas.onlostpointercapture=e=>{if(holding?.id===e.pointerId)cancelGesture()};
window.addEventListener('blur',cancelGesture);
canvas.onkeydown=e=>{
 if(canCompare()&&(e.key==='Enter'||e.key===' ')){e.preventDefault();if(!e.repeat)toggleCompare();return}
 if(!e.key.startsWith('Arrow'))return;
 e.preventDefault();
 if(between()){
  startInspection();
  inspection.yaw+=e.key==='ArrowLeft'?-.22:e.key==='ArrowRight'?.22:0;
  inspection.tilt=limit(inspection.tilt+(e.key==='ArrowUp'?-.14:e.key==='ArrowDown'?.14:0),-1.12,1.12);
  if(!mobile.matches)finishDesktop(650);
  requestPaint();return
 }
 takeCamera();
 const dir=e.key==='ArrowLeft'||e.key==='ArrowUp'?-1:1;
 if(inTV())Studio.move(Studio.slide+dir*.16);
 else rotate(turn+(e.key==='ArrowLeft'?-.22:e.key==='ArrowRight'?.22:0),pitch+(e.key==='ArrowUp'?-.14:e.key==='ArrowDown'?.14:0));
 releaseCamera()
};


new ResizeObserver(requestPaint).observe(canvas);

const related={nexa:['display','views'],robot:['rig','scene'],views:['nexa','mosaic'],scene:['agent','robot'],display:['ar','nexa'],agent:['ar','scene'],ar:['mesh','agent'],mesh:['shirt','ar'],shirt:['cloth','mesh'],cloth:['shirt','mesh'],rig:['robot','mosaic'],mosaic:['rig','light'],array:['structured','robot'],structured:['array','sfm'],light:['mosaic','rig'],sfm:['structured','nexa'],sisr:['light','mosaic']};
let technology='',papersOnly=false;
const inScope=w=>!papersOnly||w.paper;
const read=$('#read'),byId=id=>work.findIndex(w=>w.id===id),matches=w=>inScope(w)&&(technology?w.tags.includes(technology):field<0||w.fields.includes(field));
const penIcon='<svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="m13 6 5 5-3 8-12 2 2-12zM13 6l3-3 5 5-3 3M3 21l6-6"/><circle cx="10.5" cy="13.5" r="2"/></svg>';
const paperIcon='<svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4"><path d="M3 1.5h6l4 4v9H3zM9 2v4h4M5 9h6M5 12h4"/></svg>';

const summary=document.createElement('button');
summary.className='filter-summary';summary.hidden=true;
const toolbar=document.createElement('div'),scope=document.createElement('div');
toolbar.className='timeline-toolbar';scope.className='scope';
scope.setAttribute('role','group');
const [allButton,paperButton]=['전체|All','논문|Papers'].map((label,i)=>{
 const button=document.createElement('button');
 button.type='button';button.setAttribute('aria-controls','stream');
 button.innerHTML=(i?paperIcon:'')+'<span data-i="'+label+'"></span>';
 button.onclick=()=>applyFilters('',-1,active,i===1&&!papersOnly);
 scope.append(button);return button
});
toolbar.append($('.bar h2'),summary,scope);
$('.bar').append(toolbar);
function chips(w,compact=false){
 const tags=w.tags;

 return '<span class="stack">'+tags.map(tag=>{
   const tone=Object.hasOwn(home.tags||{},tag)?home.tags[tag]:/^(Camera|C[+][+]|NumPy|OpenCV|Open3D|OCR|Gaussian|Structure|Multi-View|Bundle|Postshot|Forward)/.test(tag)?'jade':
    /^(MCP|LangGraph|Nemotron|Quantization|RapidCompact|Super-Resolution)/.test(tag)?'violet':
    /^(Unity|ELoom3D|VStitcher|Isaac Sim|Motion Tracking)/.test(tag)?'sand':'sky';
   return '<button type="button" class="tag '+tone+'" aria-pressed="'+(tag===technology)+'" data-tech="'+esc(tag)+'" title="'+esc(tag)+'">'+esc(tag)+'</button>'
 }).join('')+(compact&&tags.length>1?'<button type="button" class="more-tags" hidden>…</button>':'')+'</span>'
}

// Measure all rows together. Leave the complete, clickable list in the detail view.
function fitRowTags(){
 const stacks=visible.map(i=>rows[i].querySelector('.stack')).filter(s=>s.childElementCount>1);
 for(const stack of stacks){
  for(const el of stack.children)el.hidden=el.classList.contains('more-tags')
 }
 const sizes=stacks.map(stack=>{
  const tags=Array.from(stack.querySelectorAll('.tag'));
  const gap=parseFloat(getComputedStyle(stack).columnGap);
  const available=stack.getBoundingClientRect().width;
  const ends=tags.map(el=>el.getBoundingClientRect().right-stack.getBoundingClientRect().left);
  return {tags,available,gap,ends}
 });
 stacks.forEach((stack,i)=>{
  const {tags,available,gap,ends}=sizes[i];
  if(ends.at(-1)<=available+.1)return;
  const count=Math.max(1,ends.filter(end=>end+gap+28<=available).length);
  const extra=tags.slice(count);
  extra.forEach(tag=>tag.hidden=true);
  const more=stack.lastElementChild;
  more.hidden=false;
  more.title=extra.map(tag=>tag.dataset.tech).join(', ');
  more.setAttribute('aria-label',t('기술 전체 보기|Show all technologies')+' · '+more.title)
 })
}

let filtering=null,categoryAnchor=null;
const boundsOf=i=>rows[i].getBoundingClientRect();
const mid=r=>r.top+r.height/2;
function finishFilter(){
 if(filtering)filtering()
}
function applyFilters(tag='',category=-1,keep=active,onlyPapers=papersOnly){
 if(tag===technology&&category===field&&papersOnly===onlyPapers)return;
 interruptJump();finishFilter();
 if(glide||scrollFrame)syncScroll();
 const before=new Map(visible.map(n=>[n,boundsOf(n)]));
 const old={routes,pins,centers,ids:visible,top:stream.getBoundingClientRect().top};
 const previous=graph.cloneNode(true);
 previous.removeAttribute('id'); previous.classList.add('old-graph');
 const oldY=scrollY;
 const oldCloud=cloud.slice(),oldShape=shape;
 const oldActive=active;
 const clones=new Map(visible.map(i=>[i,rows[i].cloneNode(true)]));
 const previousField=field,previousTag=technology,scopeChanged=onlyPapers!==papersOnly;
 papersOnly=onlyPapers;technology=tag;field=category;
 if(!work.some(matches)){technology='';field=-1}
 const categoryAction=(previousField>=0||category>=0)&&!tag&&!previousTag&&!scopeChanged;
 // A category is a temporary lens. Keep the original reading position across
 // category switches until the reader actually scrolls or picks another item.
 if(!categoryAction||categoryAnchor?.selected!==active||abs((categoryAnchor?.scroll??oldY)-oldY)>2)
  categoryAnchor=null;
 if(categoryAction&&!categoryAnchor){
  categoryAnchor={i:active,y:mid(before.get(active)),top:oldY,base:previousField<0,stops:[...stops],width:innerWidth,height:innerHeight}
 }
 const options=work.map((_,i)=>i).filter(i=>matches(work[i]));
 const origin=categoryAnchor?.i??keep;
 const target=options.includes(origin)?origin:options.reduce((a,b)=>abs(b-origin)<abs(a-origin)?b:a);
 const reset=categoryAction&&category<0&&categoryAnchor.base&&categoryAnchor.width===innerWidth&&categoryAnchor.height===innerHeight;
 const from=before.get(keep)||before.get(active);
 const wanted={i:target,y:categoryAnchor?.y??mid(from),oldY,categoryAction};
 if(reset)wanted.restore=categoryAnchor;
 expand(false);
 layout(wanted);
 if(categoryAnchor){
  if(category<0)categoryAnchor=null;
  else {categoryAnchor.selected=active;categoryAnchor.scroll=scrollY}
 }
 if(tag)summary.focus({preventScroll:true});
 else if(category<0)(papersOnly?paperButton:allButton).focus({preventScroll:true});
 if(reduce.matches)return;
 const endCloud=cloud.slice();
 const changeShape=oldShape!==shape||oldCloud.some((v,i)=>v!==endCloud[i]);
 const after=new Map(visible.map(n=>[n,boundsOf(n)]));
 const y0=stream.getBoundingClientRect().top;
 const current={routes,pins,centers,ids:visible,top:y0};
 const viewport=innerHeight, ghosts=[];
 function projected(n,from,to){
   if(to.has(n))return mid(to.get(n));
   const i=[...to.keys()].filter(j=>from.has(j)).sort((a,b)=>Math.abs(n-a)-Math.abs(n-b))[0];
   return i==null?mid(from.get(n)):mid(to.get(i))+.54*(mid(from.get(n))-mid(from.get(i)))
 }
 function offsets(data,from,to){return data.ids.map(n=>projected(n,from,to)-mid(from.get(n)))}
 const outgoing=offsets(old,before,after), incoming=offsets(current,after,before);
 const movers=[];
 previous.style.top=(old.top-y0)+'px';previous.setAttribute('inert','');stream.append(previous);
 for(const [n,r] of before){
  if(after.has(n)||r.bottom< -300||r.top>viewport+300)continue;
  const node=clones.get(n);node.inert=true;node.classList.add('leaving');
  node.style.top=(r.top-y0)+'px';node.style.width=r.width+'px';
  stream.append(node);ghosts.push(node);
  movers.push([node,outgoing[old.ids.indexOf(n)],-1])
 }
 visible.forEach((n,j)=>movers.push([rows[n],incoming[j],before.has(n)?0:1]));
 // Remap both ends of every cubic to the moving commit positions.
 function morph(root,data,dy,q){
   const path=root.querySelectorAll('path:not(.rail)'), dots=root.querySelectorAll('.pin');
   const c=data.centers;
   function Y(y){
    if(y===0)return 0;
    let j=0;while(j<c.length-1&&c[j]<y)j++;
    const t=(y-(c[j-1]||0))/(c[j]-(c[j-1]||0));
    return y+q*((dy[j-1]||0)*(1-t)+dy[j]*t)
   }
   data.routes.forEach(({p,dx,u,v},j)=>{
    const a=Y(u),b=Y(v),k=.55*(b-a);
    const d='M'+p+' '+b+'C'+p+' '+(b-k)+' '+(p+dx)+' '+(a+k)+' '+(p+dx)+' '+a;
    path[j].setAttribute('d',d);path[j+data.routes.length].setAttribute('d',d)
   });
   data.pins.forEach(({n},j)=>{dots[j].style.translate='0 '+dy[data.ids.indexOf(n)]*q+'px'})
 }
 revealHistory();
 let frameId;
 const baseScroll=scrollY,started=performance.now();
 filtering=()=>{
  cancelAnimationFrame(frameId);previous.remove();ghosts.forEach(el=>el.remove());
  graph.style.opacity='';graph.classList.remove('reconnecting');morph(graph,current,incoming,0);
  for(const [el] of movers){el.style.transform='';el.style.opacity=''}
  filtering=null;
  copyPanel.style.opacity='';copyPanel.style.translate='';
  if(changeShape)updateCloud(visible[segment],visible[Math.min(segment+1,visible.length-1)],reduce.matches?Math.round(progress):settle(progress))
 };
 graph.classList.add('reconnecting');
 function animate(now){
  const t=limit((now-started)/490),q=1-Math.pow(1-t,3);
  if(t>=1||Math.abs(scrollY-baseScroll)>1){finishFilter();return}
  const blend=ease(limit((t-.02)/.76));
  if(changeShape){
   const f=ease(limit(t/.94));
   const endA=aShape,endB=bShape,endAmount=amount;
   aShape=oldShape;bShape=shape;amount=f;
   paint();
   aShape=endA;bShape=endB;amount=endAmount
  }
  if(oldActive!==active){copyPanel.style.opacity=.2+.8*q;copyPanel.style.translate='0 '+(10*(1-q))+'px'}
  previous.style.opacity=1-blend;graph.style.opacity=blend;
  morph(previous,old,outgoing,q);morph(graph,current,incoming,1-q);
  for(const [node,d,side] of movers){
   node.style.transform='translateY('+(d*(side===-1?q:1-q))+'px)';
   if(side)node.style.opacity=side===1?ease(limit((t-.13)/.78)):1-ease(limit(t/.58))
  }
  frameId=requestAnimationFrame(animate)
 }
 animate(started)
}
summary.onclick=()=>applyFilters();
document.addEventListener('click',e=>{
 const btn=e.target.closest('button.tag');
 if(!btn)return;
 const item=btn.closest('[data-id]'),i=item?byId(item.dataset.id):active;
 const tag=btn.dataset.tech;
 applyFilters(tag===technology?'':tag,-1,i)
});
function metricText(metric){
 return metric.year?metric.label+' ('+metric.year+')':metric.label
}
function venueCaption(metric){
 if(metric.short)return '<span class="full-name" data-i="'+esc(metric.caption)+'">'+t(metric.caption)+'</span><span class="short-name" data-i="'+esc(metric.short)+'">'+t(metric.short)+'</span>';
 return '<span class="full-name" data-i="'+esc(metric.caption)+'">'+t(metric.caption)+'</span><span class="short-name"><span class="society">CASS </span><span data-i="대표 학술대회|Flagship">'+t('대표 학술대회|Flagship')+'</span></span>'
}
const rows=work.map((w,i)=>{
 const r=document.createElement('div');r.className='row';r.dataset.id=w.id;
 const metric=indicators[w.id];
 const stamp=metric?.caption?'<span class="metric distinction">'+venueCaption(metric)+'</span>':metric?'<span class="metric" data-i="'+esc(metricText(metric))+'"></span>':'';
 const venue=w.paper?'<span class="credit"><span class="venue" title="'+esc(w.tech)+'">'+paperIcon+'<span data-i="'+esc(w.venue)+'"></span></span>'+stamp+'</span>':'';
 const author=w.paper?'<span class="authorship">'+penIcon+'<span data-i="'+esc(w.rank)+'"></span></span>':'';
 r.classList.toggle('publication',!!w.paper);
 const result=w.result?'<span class="outcome"><svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><circle cx="8" cy="8" r="6.6"/><path d="m5.1 8 2.1 2.1 3.8-4.2"/></svg><span data-i="'+esc(w.result)+'"></span></span>':'';
 r.innerHTML='<button class="commit"><time>'+esc(w.date)+author+'</time><strong data-i="'+esc(w.heading)+'"></strong><small data-i="'+esc(w.intro)+'"></small>'+venue+result+'</button>'+chips(w,true);
 r.firstChild.onclick=()=>choose(i,true);
 const more=r.querySelector('.more-tags');
 if(more)more.onclick=()=>choose(i,true);
 stream.append(r);return r
});
// Milestones take space in the graph but never become a scroll stop or model.
const milestones=(home.milestones||[]).map(m=>{
 const row=document.createElement('div');
 row.className='milestone'; if(!m.fields.length)row.classList.add('year-rating');
 if(m.logo)row.dataset.logo=m.logo;
 const date=document.createElement('time'),label=document.createElement('span');
 date.textContent=m.date;label.dataset.i=m.label;
 row.append(date,label);
 return {...m,row}
});
function placeMilestones(){
 for(const m of milestones){
  m.row.remove();m.row.lastChild.textContent=t(m.label);
  if(papersOnly||technology||field>=0&&!m.fields.includes(field))continue;
  const next=m.before==='end'?undefined:visible.find(i=>i>=byId(m.before));
  if(next!==undefined)rows[next].before(m.row);
  else stream.append(m.row)
 }
}
function showFilters(){
 $('.bar h2').hidden=!!technology;
 allButton.setAttribute('aria-pressed',String(!papersOnly&&!technology&&field===-1));
 paperButton.setAttribute('aria-pressed',String(papersOnly));
 paperButton.disabled=!work.some(w=>w.paper);
 summary.hidden=!technology;
 if(technology){
  summary.title=technology;
  summary.innerHTML='<b>'+esc(technology)+'</b><span>'+visible.length+'</span><span aria-hidden="true">×</span>';
  summary.setAttribute('aria-label',technology+' · '+visible.length+t('건, 필터 해제| results, clear filter'))
 }
 rows.forEach((r,i)=>{
  const w=work[i];
  if(!r.hidden)for(const button of r.querySelectorAll('.tag'))button.setAttribute('aria-pressed',String(button.dataset.tech===technology));
  r.firstChild.setAttribute('aria-label',[w.date,t(w.heading),t(w.intro),t(w.result||w.venue||''),t(w.rank||''),...w.fields.map(k=>t(labels[k]))].join(', '));
 });
}
const filters=labels.map((s,i)=>{
 const b=document.createElement('button');
 b.innerHTML='<span data-i="'+s+'"></span><span class="abbr">'+['3D','AI','CG','Sim'][i]+'</span>'+dot(i);
 b.onclick=()=>applyFilters('',field===i?-1:i);
 $('.filters').append(b);return b
});
let visible=[],centers=[],lines=[],routes=[],pins=[],topY=0,anchor=0,at=0,scrollFrame=0;
const dock=()=>$('.stage').offsetHeight+read.offsetHeight+parseFloat(getComputedStyle(detail).paddingTop);
let expandedAt=0,cardMotion=null;
const shade=document.createElement('div');
shade.className='project-shade';shade.hidden=true;
document.body.append(shade);
shade.onclick=()=>read.click();
const readAction=read.querySelector('.read-action span');
function labelDetail(){
 const action=read.getAttribute('aria-expanded')==='true'?t('닫기|Close'):t('상세|Details');
 readAction.textContent=action;
 if(active>=0)read.setAttribute('aria-label',t(work[active].heading)+' · '+action)
}
function expand(on){
 const opening=on&&mobile.matches&&!detail.classList.contains('expanded');
 if(cardMotion){cardMotion.cancel();cardMotion=null}
 const originTop=opening?detail.getBoundingClientRect().top:0;
 shade.hidden=!(on&&mobile.matches);
 detail.style.removeProperty('--sheet-y');
 detail.style.removeProperty('--lift');
 detail.classList.toggle('expanded',on&&mobile.matches);read.setAttribute('aria-expanded',String(on&&mobile.matches));
 labelDetail();
 if(on&&mobile.matches){
  expandedAt=scrollY;
  copyPanel.style.height='auto';copyPanel.style.removeProperty('--edge');
  copyPanel.replaceChildren(storyFor(active));
  pair='';
  // Preserve the collapsed footprint, then center from the actual sticky position.
  detail.style.setProperty('--lift',(dock()-detail.offsetHeight)+'px');
  const rect=detail.getBoundingClientRect();
  const offset=Math.round((innerHeight-rect.height)/2)-rect.top;
  detail.style.setProperty('--sheet-y',offset+'px');
  if(opening&&!reduce.matches){
   const startClip=Math.max(0,detail.offsetHeight-dock());
   cardMotion=detail.animate([
    {transform:'translateY('+(originTop-rect.top)+'px)',clipPath:'inset(0 0 '+startClip+'px 0 round 12px)'},
    {transform:'translateY('+offset+'px)',clipPath:'inset(0 round 19px)'}
   ],{duration:305,easing:'cubic-bezier(.2,.78,.22,1)'});
   copyPanel.animate([{opacity:0,transform:'translateY(-8px)'},{opacity:1,transform:'none'}],
     {duration:255,easing:'ease-out'});
   shade.animate([{opacity:0},{opacity:1}],{duration:210})
  }
 }
 detail.scrollTop=0;
}
function closeDetail(){
 if(!detail.classList.contains('expanded'))return;
 const finish=()=>{expand(false);syncScroll();read.focus({preventScroll:true})};
 if(reduce.matches){finish();return}
 cardMotion?.cancel();
 const cut=Math.max(0,detail.offsetHeight-dock());
 cardMotion=detail.animate([
  {clipPath:'inset(0 round 19px)',transform:getComputedStyle(detail).transform},
  {clipPath:'inset(0 0 '+cut+'px 0 round 12px)',transform:'translateY(0)'}
 ],{duration:190,easing:'ease-out',fill:'forwards'});
 shade.animate([{opacity:1},{opacity:0}],{duration:190});
 cardMotion.onfinish=finish
}
read.onclick=()=>{if(detail.classList.contains('expanded'))closeDetail();else choose(active,true)};
document.addEventListener('keydown',e=>{if(e.key==='Escape'){if(detail.classList.contains('expanded')){closeDetail()}else if(technology||field>=0)applyFilters();else if(papersOnly)applyFilters('',-1,active,false)}});
function select(i,force=false){
 if(active===i&&!force)return;
 if(active>=0)rows[active].firstChild.removeAttribute('aria-current');
 active=i;rows[i].firstChild.setAttribute('aria-current','true');
 pins.forEach(({g,n})=>g.classList.toggle('active',n===i));
 if(!mobile.matches&&detail.scrollTop)detail.scrollTop=0;

}

const copyPanel=$('#copy'), stories=new Map();
function storyFor(i){
 if(stories.has(i))return stories.get(i);
 const w=work[i],el=document.createElement('section');
 el.className='story'+(w.paper?' paper':'');el.dataset.id=w.id;
 el.append($('#story').content.cloneNode(true));
 const find=s=>el.querySelector(s);
 find('.topics').innerHTML=w.fields.map(k=>'<span>'+dot(k)+t(labels[k])+'</span>').join('')+(w.paper?'<span>'+penIcon+t(w.rank)+'</span>':'');
 find('h3').textContent=t(w.title);find('.words').innerHTML=t(w.detail).split('\n').map(p=>'<p>'+esc(p)+'</p>').join('');
 if(studies[w.id]?.length>1)find('.words').after(buildStudy(w.id));
 if(w.id==='shirt')find('.words p').after(storeCollection());
 if(w.id==='ar')find('.words p').after(tvExample());
 find('.tools').innerHTML=(w.paper?'<p><strong>'+esc(w.tech)+'</strong>'+(w.note?' · '+t(w.note):'')+'</p>':'')+chips(w);
 const metric=indicators[w.id];
 if(metric){
  const ref=document.createElement('a');ref.href=metric.source;ref.target='_blank';ref.rel='noopener';ref.className='metric-link';
  const line=find('.tools p');
  if(metric.caption){
   line.classList.add('conference');
   line.title=w.tech;
   line.querySelector('strong').textContent=t(w.venue);
   ref.classList.add('venue-source');
   ref.innerHTML=esc(t(metric.caption))+' ↗';
   ref.title=t(metric.description||metric.caption);
   ref.setAttribute('aria-label',ref.title)
  }else{
   ref.textContent=t(metricText(metric))+' ↗';
   ref.title=metric.label==='SCIE'?'Science Citation Index Expanded · Wiley':t('게재처 지표 출처|Venue metric source')
  }
  line.append(' · ',ref)
 }
 const a=find('.visit'),doi=w.link.startsWith('https://doi.org/');
 a.hidden=!w.link;a.href=doi?w.link:'./'+(w.link==='publications'?'publications':'portfolio/'+w.link)+'/';
 find('.visit span').textContent=t(doi?'논문 원문 보기|View paper':w.link==='publications'?'논문 목록 보기|Browse publications':'프로젝트 자세히 보기|Read the case study');
 const linked=find('.connected');linked.replaceChildren();
 for(const ref of related[w.id]){
  const j=byId(ref);if(!matches(work[j]))continue;
  const other=work[j],button=document.createElement('button');
  button.innerHTML=dot(other.fields.find(k=>w.fields.includes(k))??other.fields[0])+esc(t(other.heading));
  button.onclick=()=>{choose(j,false);rows[j].firstChild.focus({preventScroll:true})};linked.append(button)
 }

 if(!linked.children.length)linked.hidden=true;
 stories.set(i,el);
 return el
}
let pair='',heights=[],titleShown=-1;
// The mobile title never rests between two projects. It changes once, at the midpoint.
function showTitle(i){
 if(titleShown===i)return;
 labelDetail();
 const slot=read.querySelector('.read-title'),old=slot.lastElementChild,dir=i>titleShown?1:-1,first=titleShown<0;
 titleShown=i;
 const next=document.createElement('b');next.textContent=t(work[i].heading);
 if(first||reduce.matches||!old||!next.animate){slot.replaceChildren(next);return}
 for(const stale of Array.from(slot.children))if(stale!==old)stale.remove();
 old.getAnimations().forEach(anim=>anim.cancel());
 old.setAttribute('aria-hidden','true');
 slot.append(next);
 // Both titles are centred. Keep their line boxes apart even for a two-line heading.
 const distance=dir*((old.offsetHeight+next.offsetHeight)/2+4);
 const timing={duration:300,easing:'cubic-bezier(.2,.7,.2,1)'};
 const atRest={transform:'none',opacity:1};
 const away=y=>({transform:'translateY('+y+'px)',opacity:0});
 const exit=old.animate([atRest,away(-distance)],{...timing,fill:'forwards'});
 exit.onfinish=()=>old.remove();
 next.animate([away(distance),atRest],timing)
}
function renderText(a,b,fraction){
 const key=a+','+b;
 if(key!==pair){
  pair=key;
  const next=a===b?[storyFor(a)]:[storyFor(a),storyFor(b)];
  for(const old of Array.from(copyPanel.children))if(!next.includes(old))old.remove();
  next.forEach((el,i)=>{if(copyPanel.children[i]!==el)copyPanel.insertBefore(el,copyPanel.children[i]||null)});
  heights=Array.from(copyPanel.children,node=>node.offsetHeight);
 }
 // One reversible vertical movement. Each block has its own height and a soft edge.
 const f=a===b?0:ease(limit((fraction-.10)/.8));
 if(mobile.matches&&detail.classList.contains('expanded'))return;
 const [h,k=h]=heights;
 const offset=f*h;
 copyPanel.style.height=(h+(k-h)*f)+'px';
 const [first,second]=copyPanel.children;
 function place(node,y,weight){
  node.style.transform='translate3d(0,'+y+'px,0)';
  node.style.opacity=String(weight);
  if(node.inert!==(weight<.08))node.inert=weight<.08;
  node.style.visibility=weight===0?'hidden':'visible'
 }
 place(first,-offset,1-f*f);
 if(second)place(second,h-offset,1-(1-f)*(1-f));
 copyPanel.style.setProperty('--edge',Math.min(24,Math.min(f,1-f)*320)+'px');
}
const svgNS='http://www.w3.org/2000/svg';
function svg(parent,name,attrs){
 const el=document.createElementNS(svgNS,name);
 for(const [key,value] of Object.entries(attrs))el.setAttribute(key,value);
 parent.append(el);return el
}
// Keep the paper glyph inside one pin so it follows both copies of a reconnecting graph.
function markPaper(pin,small){
 const size=small?20:24,offset=small?20:29;
 const mark=svg(pin,'g',{class:'paper-mark',transform:'translate('+offset+' 0) scale('+(size/20)+') translate(-10 -10)'});
 svg(mark,'rect',{x:0,y:-1,width:20,height:22,rx:4,fill:'white'});
 svg(mark,'polygon',{class:'page',points:'2,1 12,1 18,7 18,19 2,19'});
 svg(mark,'polygon',{fill:'#bbc1cd',points:'12,1 12,7 18,7'});
 svg(mark,'polygon',{class:'ribbon',points:'5,0 9,0 9,8 7,6.4 5,8'});
 for(const y of [11,14.5])svg(mark,'line',{x1:5,y1:y,x2:y===11?15:12,y2:y,stroke:'white','stroke-width':1.5})
}
function buildGraph(){
 graph.replaceChildren();pins=[];routes=[];
 const width=graph.clientWidth,small=width<=172;
 const left=graph.getBoundingClientRect().left;
 const tracks=filters.map(button=>{const r=button.querySelector('i').getBoundingClientRect();return r.left+r.width/2-left});
 const x=k=>tracks[k];
 const top=stream.getBoundingClientRect().top;
 const events=milestones.filter(m=>m.row.isConnected && m.fields.length).map(m=>{
  const box=m.row.getBoundingClientRect();
  return {fields:m.fields,y:box.top-top+box.height/2}
 });
 const h=Math.max(centers.at(-1),...events.map(m=>m.y))+32;graph.setAttribute('height',h);
 for(let k=0;k<4;k++)svg(graph,'path',{class:'rail',d:'M'+x(k)+' 0V'+h});
 const bg=svg(graph,'g',{}),fg=svg(graph,'g',{class:'history'}),tail=svg(graph,'g',{class:'cursor'});
 const branch=(k,a,b,u,v)=>{
  const p=x(b),q=x(a),dy=v-u,dx=q-p;
  const path='M'+p+' '+v+' C'+p+' '+(v-dy*.55)+' '+q+' '+(u+dy*.55)+' '+q+' '+u;
  svg(bg,'path',{d:path,stroke:colors[k],opacity:field>=0&&k!==field?.16:.29});
  const el=svg(fg,'path',{d:path,stroke:colors[k],opacity:field>=0&&k!==field?.5:1,pathLength:1,'stroke-dasharray':'1 1','stroke-dashoffset':1});
  const cursor=svg(tail,'circle',{r:small?3.7:5,fill:colors[k]});
  const lengths=[0];
  for(let i=1;i<=64;i++){
   let s=(i-.5)/64;lengths.push(lengths[i-1]+Math.hypot(6*dx*s*(1-s),dy*(1.65-3.9*s*(1-s))))
  }
  routes.push({u,v,el,cursor,p,dx,dy,lengths,last:-1})
 };
 const points=visible.map((n,j)=>({fields:work[n].fields,y:centers[j]})).concat(events).sort((a,b)=>a.y-b.y);
 const lastVision=points.findLastIndex(m=>m.fields.includes(0));
 const lanes=points.map(({fields},j)=>field===-1&&!technology&&j<=lastVision?[...new Set([0,...fields])]:fields);
 for(const m of events)for(const k of m.fields){
  svg(graph,'circle',{class:'milestone-dot',cx:x(k),cy:m.y,r:small?3.8:4.6,fill:'#868e9b',stroke:'white','stroke-width':1.8})
 }
 const first=lanes[0],origin=first.includes(field)?field:first[0];
 for(const k of first)branch(k,origin,k,0,points[0].y)
 // Each commit stays on its discipline's x. Curves carry a branch into a shared junction between milestones.
 for(let j=0;j<points.length-1;j++){
  const f=lanes[j],g=lanes[j+1],y=points[j].y,z=points[j+1].y;
  const shared=f.filter(k=>g.includes(k)),trunk=shared.includes(field)?field:shared[0];
  if(trunk!=null){
   for(const k of shared)branch(k,k,k,y,z);
   const near=k=>shared.reduce((a,b)=>abs(a-k)<=abs(b-k)?a:b);
   for(const k of f)if(!shared.includes(k))branch(k,k,near(k),y,y+.44*(z-y));
   for(const k of g)if(!shared.includes(k))branch(k,near(k),k,y+.56*(z-y),z)
  }else{
   const mid=y+.5*(z-y);
   const pair=f.flatMap(k=>g.map(l=>[k,l])).sort((a,b)=>abs(a[0]-a[1])-abs(b[0]-b[1]))[0];
   const [a]=pair;
   for(const k of f)branch(k,k,a,y,mid);
   for(const k of g)branch(k,a,k,mid,z)
  }
 }
 visible.forEach((n,j)=>{
  const w=work[n],y=centers[j],radius=small?5.1:7.4;
  w.fields.forEach(k=>{
   const g=svg(graph,'g',{'class':'pin'+(n===active?' active':''),'data-node':n,'data-field':k,transform:'translate('+x(k)+' '+y+')'});
   svg(g,'circle',{r:small?10:18,fill:'transparent'});
   svg(g,'circle',{class:'halo',r:radius*2.2,fill:colors[k]});
   const node=svg(g,'circle',{class:'node',r:radius,stroke:colors[k]});
   svg(g,'circle',{class:'core',r:radius*.55,fill:colors[k]});
   if(w.paper&&k===Math.max(...w.fields))markPaper(g,small);
   g.onclick=()=>choose(n,true);pins.push({g,n,node,y,k})
  })
 });
}
// The saturated region follows the accumulated work up to the selected commit.
function trace(y){
 for(const a of routes){
  const fraction=limit((a.v-y)/a.dy);
  if(a.last===fraction)continue;
  a.last=fraction;
  if(fraction===0||fraction===1){
   a.el.setAttribute('stroke-dashoffset',1-fraction);a.cursor.style.display='none';continue
  }
  a.cursor.style.display='';
  // Parameterize by vertical distance, keeping all simultaneous branches level.
  let lo=0,hi=1;
  for(let t=0;t<9;t++){let v=(lo+hi)*.5;if(v*(1.65+v*(-1.95+1.3*v))<fraction)lo=v;else hi=v}
  const u=(lo+hi)*.5;
  a.cursor.setAttribute('cx',a.p+a.dx*ease(u));a.cursor.setAttribute('cy',y);
  const k=Math.floor(64*u),v=64*u-k,d=a.lengths;
  a.el.setAttribute('stroke-dashoffset',1-((1-v)*d[k]+v*d[k+1])/d[64])
 }
 for(const p of pins)p.node.style.strokeOpacity=p.y>=y-3||p.n===active?'1':'.77'
}
// Read the same distance along each segment for the SVG and the point renderer.
// Text and geometry share one reversible scroll fraction.
let stops=[],progress=0,segment=0;
// Let an almost complete model finish after the finger stops. Keep the
// adjusted edge until the midpoint so resuming a scroll never jumps back.
const mobileEdge=1/3,desktopEdge=.25;
let restEdge=mobileEdge,restTimer=0,restFrame=0;
function settle(t,edge=mobile.matches?restEdge:desktopEdge){
 if(t<=edge)return 0;
 if(t>=1-edge)return 1;
 return ease((t-edge)/(1-2*edge))
}
function cancelLanding(){
 clearTimeout(restTimer);
 cancelAnimationFrame(restFrame)
}
// A wheel detent can end anywhere, including exactly halfway. Finish only
// the illustration, branch and copy. Never move the page or eat a wheel event.
function finishDesktop(delay=160){
 cancelLanding();
 const j=segment,k=j+1;
 if(mobile.matches||reduce.matches||!between()||k>=stops.length)return;
 const span=stops[k]-stops[j],from=shownY,origin=scrollY;
 const end=progress<.5?0:1;
 const to=stops[j]+span*(end?1-desktopEdge:desktopEdge);
 restTimer=setTimeout(()=>{
  const start=performance.now();
  function step(now){
   if(holding||filtering||jumpFrame||glide||scrollFrame||scrollY!==origin)return;
   const f=limit((now-start)/190);
   shownY=from+(to-from)*ease(f);
   paintBlend(j,k,f===1?end:settle((shownY-stops[j])/span));
   if(f<1)restFrame=requestAnimationFrame(step)
  }
  restFrame=requestAnimationFrame(step)
 },delay)
}
function finishNearModel(j,k,t){
 const target=min(t,1-t);
 const interrupted=()=>holding||filtering||jumpFrame||glide||
  scrollFrame||abs(scrollY-shownY)>1||detail.classList.contains('expanded');
 restTimer=setTimeout(()=>{
  const start=performance.now(),from=restEdge;
  function step(now){
   if(interrupted())return;
   const f=limit((now-start)/180);
   restEdge=f===1?target:from+(target-from)*ease(f);
   paintBlend(j,k,settle(t));
   if(f<1)restFrame=requestAnimationFrame(step)
  }
  restFrame=requestAnimationFrame(step)
 },110)
}
// Smooth large wheel steps in the illustration only. Native scrolling still
// controls the list, and any new input can interrupt a project jump.
const headerGlass=$('.bar');
let glassBottom=0,shownY=0, lastY=0, jumpFrame=0, glide=null;
let firstTrace=true;
function revealHistory(){
 if(reduce.matches)return;
 const layer=graph.querySelector('.history');
 if(!layer?.animate)return;
 const bottom=Math.min(centers.at(-1)+8,scrollY+innerHeight-topY+10);
 if(bottom-at<36)return;
 const clip=y=>'inset('+Math.round(y)+'px -12px -12px -12px)';
 layer.animate([{clipPath:clip(bottom)},{clipPath:clip(Math.max(0,at-4))}],
   {duration:580,easing:'cubic-bezier(.32,.03,.2,1)'})
}
function syncScroll(){
 cancelAnimationFrame(scrollFrame);scrollFrame=0;glide=null;
 lastY=scrollY;
 paintPosition(lastY)
}
function updateHeader(){
 const overlap=scrollY-topY+glassBottom;
 // While the intro is visible, keep the entire scrollable detail inside the viewport.
 if(!mobile.matches)detail.style.setProperty('--intro-remaining',max(0,-overlap)+'px');
 headerGlass.classList.toggle('over-list',overlap>1)
}
function paintPosition(y){
 cancelLanding();
 updateHeader();
 shownY=y;
 if(!stops.length)return;
 if(detail.classList.contains('expanded')){
  if(abs(scrollY-expandedAt)<15)return;
  expand(false)
 }
 const px=limit(y,stops[0],stops.at(-1));
 let j=0;
 while(j+1<stops.length-1&&px>=stops[j+1])j++;
 const k=min(j+1,stops.length-1);
 const t=k===j?0:limit((px-stops[j])/(stops[k]-stops[j]));
 if(j!==segment||(t-.5)*(progress-.5)<=0||!mobile.matches||t<=mobileEdge||t>=1-mobileEdge)restEdge=mobileEdge;
 segment=j;progress=t;
 const nearest=t<.5?j:k;
 select(visible[nearest]);
 const shown=reduce.matches?Number(nearest===k):settle(t);
 showTitle(visible[nearest]);
 paintBlend(j,k,shown);
 if(!mobile.matches&&between()&&!glide&&!jumpFrame)finishDesktop();
 else if(mobile.matches&&between()&&settle(min(t,1-t),mobileEdge)<=.25)finishNearModel(j,k,t)
}
function paintBlend(j,k,shown){
 at=centers[j]+(centers[k]-centers[j])*shown;
 trace(at);
 for(const p of pins){
  const weight=p.n===visible[j]?1-shown:p.n===visible[k]?shown:0;
  p.g.style.setProperty('--blend',weight.toFixed(4))
 }
 renderText(visible[j],visible[k],shown);
 updateCloud(visible[j],visible[k],shown)
}
// Let the reading line slide down over the last rows, so the page ends at the last row and not on an empty screen.
function fitEnd(fixed){
 const gap=mobile.matches?6:12,n=stops.length,main=$('main');
 stream.style.paddingBottom=gap+'px';main.style.paddingBottom='';
 // Beside a short filtered list the page length would follow the text panel, so that list keeps its full scroll room.
 if(!mobile.matches&&stream.offsetHeight<innerHeight){
  stream.style.paddingBottom=Math.max(60,Math.ceil(innerHeight+stops[n-1]-topY-centers[n-1]-rows[visible[n-1]].offsetHeight*.5))+'px';
  return
 }
 // The page's own length, also when it is shorter than the screen.
 const end=$('footer').getBoundingClientRect().bottom+scrollY-innerHeight;
 let over=stops[n-1]-end;
 if(over<=0)return;
 let a=n-1;
 while(a>0&&stops[n-1]-stops[a]<2.5*over)a--;
 a=Math.max(a,fixed,0);
 // A short list cannot absorb the difference. The rest becomes space under the list.
 const zone=stops[n-1]-stops[a],need=Math.min(zone,64*(n-1-a)),extra=Math.max(0,Math.ceil(need-(zone-over)));
 if(extra){main.style.paddingBottom=(parseFloat(getComputedStyle(main).paddingBottom)+extra)+'px';over-=extra}
 if(!zone)return;
 const from=stops[a],ratio=(zone-over)/zone;
 for(let k=a+1;k<n;k++)stops[k]=Math.max(stops[k-1]+1,Math.round(from+(stops[k]-from)*ratio))
}
function layout(lock=null){
 restEdge=mobileEdge;
 interruptJump();
 finishFilter();
 stream.style.paddingTop="";
 const bar=$('.bar'),main=$('main');
 filters.forEach((b,i)=>b.disabled=!work.some(w=>inScope(w)&&w.fields.includes(i)));
 if(mobile.matches&&bar.parentNode!==main)main.insertBefore(bar,stream);
 if(!mobile.matches&&bar.parentNode===main)main.before(bar);
 document.documentElement.style.setProperty('--stage-height',dock()+'px');
 pair='';titleShown=-1;stories.clear();
 const nav=bar.offsetHeight;
 glassBottom=nav+(mobile.matches?dock():0);
 document.documentElement.style.setProperty('--nav',nav+'px');
 filters.forEach((b,i)=>b.setAttribute('aria-pressed',!technology&&field===i));
 visible=[];
 rows.forEach((r,i)=>{r.hidden=!matches(work[i]);if(!r.hidden)visible.push(i)});
 placeMilestones();
 showFilters();
 fitRowTags();
 topY=stream.getBoundingClientRect().top+scrollY;
 const base=stream.getBoundingClientRect().top;
 const half=visible.map(i=>rows[i].offsetHeight/2);
 centers=visible.map(i=>{const r=rows[i].getBoundingClientRect();return r.top-base+r.height/2});
 // On a phone every row stops with its top just under the branch header. On a wide screen its middle meets the reading line.
 lines=centers.map((y,j)=>mobile.matches?y-half[j]:y);
 anchor=mobile.matches?nav+dock()+4:min(topY+centers[0],max(nav+centers[0]+30,innerHeight*.37));
 document.documentElement.style.setProperty('--focus',anchor+'px');
 // The mobile intro scrolls away before the first project reaches the bar.
 // Do not count its height as travel towards the second model.
 stops=lines.map((y,j)=>j===0&&!mobile.matches?0:max(0,Math.round(topY+y-anchor)));
 let goal;
 if(lock){
  const j=visible.indexOf(lock.i);
  const safeY=lock.y<glassBottom+half[j]-1?glassBottom+half[j]+4:lock.y;
  const offset=topY+centers[j]-safeY;
  const minY=Math.min(lock.oldY,Math.max(0,Math.ceil(topY-glassBottom)));
  // Keep the chosen project at the same screen pixel where the shorter list allows it, never by adding space above the list.
  const headerVisible=lock.oldY<topY-glassBottom;
  goal=lock.categoryAction&&headerVisible&&j===0?lock.oldY:Math.round(Math.max(offset,minY,j));
  // Gradually recover the usual reading line.
  const natural=lines.map(y=>topY+y-anchor);
  const shift=goal-natural[j];
  stops=natural.map((v,k)=>Math.round(v+shift*Math.max(0,1-Math.abs(k-j)/Math.max(3,Math.ceil(Math.abs(shift)/80)))));
  stops[j]=goal;
  for(let k=j-1;k>=0;k--)stops[k]=Math.max(k,Math.min(stops[k],stops[k+1]-1));
  for(let k=j+1;k<stops.length;k++)stops[k]=Math.max(stops[k-1]+1,stops[k]);
  if(j>0&&!mobile.matches)stops[0]=0
 }
 if(lock?.restore&&lock.restore.stops.length===visible.length){
  stops=lock.restore.stops.slice();goal=lock.restore.top
 }
 fitEnd(lock?.restore?-1:(lock?visible.indexOf(lock.i):-1));
 buildGraph();
 if(goal!=null)window.scrollTo({top:goal,behavior:'instant'});
 syncScroll()
}
function interruptJump(){
 cancelAnimationFrame(jumpFrame);jumpFrame=0;
}
for(const event of ['wheel','touchstart','pointerdown','keydown']){
 window.addEventListener(event,interruptJump,{passive:true})
}
function stepScroll(now){
 if(scrollY!==lastY)graph.querySelector('.history')?.getAnimations().forEach(anim=>anim.cancel());
 scrollFrame=0;
 if(jumpFrame)return;
 const target=scrollY,delta=abs(target-lastY);
 if(reduce.matches||filtering||delta>360){syncScroll();return}
 // Resume from the visible position after settling, even on a fine trackpad.
 const resuming=!mobile.matches&&!glide&&abs(shownY-lastY)>1;
 if(delta>38||resuming){
  glide={from:shownY,start:now-9,duration:min(225,128+delta*.44),resuming}
 }else if(delta>0&&glide&&!glide.resuming&&delta<22){
  glide=null
 }
 lastY=target;
 if(!glide){paintPosition(target);return}
 const q=limit((now-glide.start)/glide.duration);
 if(q===1){syncScroll();return}
 paintPosition(glide.from+(target-glide.from)*(1-(1-q)**2));
 scrollFrame=requestAnimationFrame(stepScroll)
}
window.addEventListener('scroll',()=>{
 if(!jumpFrame&&!scrollFrame)scrollFrame=requestAnimationFrame(stepScroll)
},{passive:true});
function choose(i,show,instant=false){
 categoryAnchor=null;
 interruptJump();
 finishFilter();
 expand(false);
 if(!matches(work[i])){papersOnly=false;field=-1;technology='';layout()}
 const target=stops[visible.indexOf(i)],inline=mobile.matches&&show;
 if(inline&&active===i&&(amount===0||amount===1)){expand(true);return}
 const from=scrollY,dist=abs(from-target);
 const arrive=()=>{
  jumpFrame=0;
  window.scrollTo({top:target,behavior:'instant'});syncScroll();
  if(inline)expand(true)
 };
 if(instant||reduce.matches||dist<2){arrive();return}
 cancelAnimationFrame(scrollFrame);scrollFrame=0;glide=null;
 const duration=min(1150,410+dist*.45),start=performance.now();
 function travel(now){
  const f=limit((now-start)/duration);
  if(f>=1){arrive();return}
  window.scrollTo({top:from+(target-from)*ease(f),behavior:'instant'});
  lastY=scrollY;paintPosition(lastY);
  jumpFrame=requestAnimationFrame(travel)
 }
 jumpFrame=requestAnimationFrame(travel)
}
function language(){
 categoryAnchor=null;
 const i=segment,p=progress,inIntro=!stops.length||scrollY<stops[0];
 document.documentElement.lang=en?'en':'ko';
 const cvLink = $('a[data-cv]');
 if (cvLink) {
  const file = en ? cvLink.dataset.en : cvLink.dataset.ko;
  cvLink.href = new URL(file, cvLink.href).href;
  cvLink.download = file;
 }
 all('[data-i]').forEach(el=>el.textContent=t(el.dataset.i));
 scope.setAttribute('aria-label',t('목록 필터|Timeline filters'));
 $('.filters').setAttribute('aria-label',t('분야별 모아 보기|Filter by field'));
 filters.forEach((button,k)=>{const label=t(labels[k]);button.setAttribute('aria-label',label);button.title=label});
 rows.forEach((r,i)=>r.firstChild.setAttribute('aria-label',[work[i].date,t(work[i].heading),...(work[i].paper?[t(work[i].rank),t(work[i].venue),...(indicators[work[i].id]?.caption?[t(indicators[work[i].id].caption)]:[])]:[]),...work[i].fields.map(k=>t(labels[k])),...work[i].tags].join(', ')));
 expand(false);layout();
 if(!inIntro&&stops[i]!=null)window.scrollTo({top:stops[i]+p*((stops[i+1]??stops[i])-stops[i]),behavior:'instant'});
 syncScroll();select(active,true);status()
}

$('.lang').onclick=()=>{en=!en;language();setLink(scrollY>0?work[active].id:'')};
let resizeFrame;
function reflow(){
 categoryAnchor=null;
 const id=work[active]?.id,portion=segment,fraction=progress,inIntro=scrollY<stops[0];
 cancelAnimationFrame(resizeFrame);
 resizeFrame=requestAnimationFrame(()=>{
  expand(false);layout();
  if(id&&!inIntro&&stops[portion]!=null){
   window.scrollTo({top:stops[portion]+fraction*((stops[portion+1]??stops[portion])-stops[portion]),behavior:'instant'});
   syncScroll()
  }
 })
}
window.addEventListener('resize',reflow);

systemMotion.onchange=()=>{if(mode==='system'){setMotion();layout();syncScroll()}};
new ResizeObserver(()=>detail.style.setProperty('--detail-height',detail.offsetHeight+'px')).observe(detail);
// This preview uses only facts already present in the public portfolio.
const studies=home.studies||{
 robot:['두 팔로 카메라를 보정하는 과정|Calibrating from both arms',
 ['관측|Observe','머리 카메라가 본 양팔의 윤곽을 SAM2로 분리했습니다.|SAM2 extracted the arm silhouettes in the head camera image.'],
 ['비교|Compare','관절 각도로 계산한 팔의 위치를 카메라 영상에 투영했습니다. 파란 점이 실제 팔의 윤곽에서 벗어난 부분을 확인했습니다.|The arm positions computed from joint angles were projected into the image. Blue points show the misalignment.'],
 ['보정|Correct','두 윤곽이 겹치도록 렌즈 왜곡과 카메라 자세를 조정했습니다. CLOiD의 투영 오차는 20px 초과에서 5px 미만으로 줄었습니다.|Adjusting distortion and camera pose brought the two contours together. Projection error on CLOiD dropped from over 20 px to under 5 px.']],
 views:['사진을 세 배로 늘려도 부족했던 이유|Why three times the images fell short',
 ['가설|Hypothesis','일정한 간격으로 촬영하는 위치를 더 촘촘히 배치하면 작은 글자와 테두리도 잘 복원될까?|Would denser, uniformly spaced views recover fine print and edges?'],
 ['실험|Test','사진을 300장에서 900장으로 늘렸지만 PSNR 개선 폭은 최대 0.14 dB였습니다.|Moving from 300 to 900 images improved PSNR by at most 0.14 dB.'],
 ['방향 전환|Decision','글자와 경계가 있는 위치를 3D 공간에 표시하고 그 부분이 잘 보이는 각도를 찾았습니다.|I marked lettering and edges in 3D and searched for angles that showed those regions clearly.'],
 ['실패와 수정|Recovery','한 장면의 초기 실험에서 근접 사진을 그대로 추가하자 화질이 떨어졌습니다. 사진을 잘라 학습해 손실을 회복했습니다. 다른 장면에서도 같은 효과가 나는지는 이 실험만으로 알 수 없습니다.|In one preliminary scene, adding close-ups directly hurt quality. Training with cropped images recovered the loss. This single scene does not establish generalization.']],
 agent:['마케터의 요청을 실행하는 에이전트|Turning a marketer’s request into a job',
 ['도구 연결|Tools','MCP 도구만 사용한 자연어 시나리오 5개 중 4개가 성공했습니다. 서버 스레드에서 Blender 실행 환경 오류가 나서 별도 백그라운드 작업으로 분리했습니다.|Four of five scenarios passed with plain MCP tools. Blender context errors in server threads led to isolated headless jobs.'],
 ['측정|Measure','“웹용으로 최적화해 줘.” 입력을 검증하고 glTF Transform으로 자산의 상태를 측정합니다. 그림은 예시입니다. 테스트 모델은 207.54 MB, 삼각형 2,607,777개였습니다.|“Optimize for web.” Validate the input and measure it with glTF Transform. The illustrative model represents a test asset that started at 207.54 MB and 2,607,777 triangles.'],
 ['판단|Decide','제가 설계한 LangGraph 상태 머신에서 LLM은 측정값과 목표를 보고 프리셋이나 조정 단계를 선택합니다. RapidCompact 실행 후 다시 측정하며 조정 단계는 최대 5회입니다.|In the LangGraph state machine I designed, the LLM chooses a preset or an adjustment based on measurements and targets. It measures again after RapidCompact, with up to five adjustment steps.'],
 ['결과|Result','테스트 모델 한 개가 한 번의 실행으로 4.80 MB, 삼각형 231,456개가 됐습니다. 화면은 원리 설명용입니다. LG.com에 적용한 200여 개 모델은 별도의 자동화 파이프라인 실적입니다.|One test asset reached 4.80 MB and 231,456 triangles in one iteration. The illustration is schematic. The 200+ LG.com assets belong to a separate automation pipeline.']],
 nexa:['입력 점군만 바꾼 비교 실험|Changing only the input points',
 ['문제|Problem','무늬가 없는 가전 표면에서는 사진끼리 같은 지점을 찾기가 어렵습니다.|Featureless appliance surfaces make it hard to match points between images.'],
 ['설계|Design','3ds Max 플러그인으로 설계 파일에서 카메라 위치와 표면 점을 직접 추출했습니다.|I built a 3ds Max plugin to obtain camera poses and surface points from the original design.'],
 ['검증|Test','LG 가전 데이터셋에서 학습 설정을 유지한 채 입력 점군만 교체했습니다. NuRec 평균 PSNR이 37.74 dB에서 39.27 dB로 올랐습니다.|Holding training settings fixed across LG appliance datasets, changing only the input points raised mean NuRec PSNR from 37.74 to 39.27 dB.']],
 display:['평면 TV 안에 깊이가 생기는 원리|How a flat screen shows depth',
 ['시점 추적|Tracking','TV 위 양쪽 모서리에 베이스 스테이션을 설치하고 VIVE Tracker의 위치를 관람자의 시점으로 사용합니다.|Two base stations sit on the top corners of the TV. The VIVE Tracker position represents the viewer’s eye.'],
 ['투영|Projection','Unreal Engine의 가상 카메라가 관람자의 위치를 따라갑니다. 화면 모서리는 그대로 두고 그 창 너머의 물체가 보이는 방향을 바꿉니다.|A virtual camera in Unreal Engine follows the viewer. The screen edges stay fixed as the view into the space beyond them changes.'],
 ['시연|Demo','V-Ray 렌더로 복원한 3DGS 장면을 A2X센터와 디자인센터 임원들에게 여러 차례 시연했습니다. 위 모형은 고개를 움직일 때 화면 속 가전의 옆면이 어떻게 드러나는지 보여 줍니다.|I demonstrated the 3DGS scene reconstructed from V-Ray renders to executives at LG’s A2X Center and Design Center on several occasions. The model shows how moving your head reveals the side of the appliance.']]
};
const topTools=document.createElement('div');
topTools.className='model-tools';$('.stage').append(topTools);
function modelUI(id){
 hint.dataset.scene=id;
 topTools.replaceChildren();topTools.hidden=!comparison(id);
 if(!topTools.hidden){
   const chip=document.createElement('button');chip.className='compare-state';
   chip.innerHTML='<i aria-hidden="true"></i><b></b><span></span><svg aria-hidden="true" viewBox="0 0 18 18" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><path d="M2 6h13l-3-3M16 12H3l3 3"/></svg>';
   chip.title=t('탭하여 전환 · 길게 눌러 비교|Tap to switch · Hold to compare');
   chip.onclick=toggleCompare;topTools.append(chip);requestPaint()
 }
 const label=id==='display'?'좌우로 시점 이동, 탭으로 전환, 꾹 눌러 비교|Move side to side, tap to switch or hold to compare':
  comparison(id)?'탭으로 전환, 꾹 눌러 비교, 화살표 키로 회전|Tap to switch, hold to compare. Arrow keys rotate, space switches views':'화살표 키로 회전|Use arrow keys to rotate';
 canvas.setAttribute('aria-label',t(work[byId(id)].heading)+' · '+t(label))
}
// The walkthrough shares the project canvas. Paging holds the chosen view
// for reading, then hands back to the normal comparison and camera timers.
function showStudyPose(id,i,count){
 if(!Studio||holding||peek||id!==shownId||between())return;
 const readingTime=2*compareInterval;
 stopCue();justEntered=false;
 if(id==='display'){
  takeCamera();Studio.move([-.74,.68,0][i]??0);releaseCamera(readingTime)
 }
 const after=id==='display'?i>0:id==='views'?i>1:i===count-1;
 changeView(Number(after),reduce.matches?0:420);
 requestPaint();cueCompare(readingTime)
}
function panelArrow(head,delta,name,move){
 const button=document.createElement('button');
 button.type='button';button.setAttribute('aria-label',t(name));
 button.innerHTML='<svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="'+(delta<0?'M10 3 5 8l5 5':'M6 3l5 5-5 5')+'"/></svg>';
 button.onclick=()=>move(delta);
 head.append(button);
 return button
}
function tvExample(){
 // Link to LG's viewer so the model, QR code and device handoff stay on LG.com.
 const block=document.createElement('aside');
 block.className='tv-example';
 const external='<svg aria-hidden="true" width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M3 13 13 3M4 3h9v9"/></svg>';
 block.innerHTML=`
  <a class="tv-demo" href="https://www.lg.com/us/3d/TV_OLED65G6WUA_360.html" target="_blank" rel="noopener noreferrer">
   <span class="tv-preview" aria-hidden="true"></span>
   <span class="tv-label">
    <small>${t('미국 LG.com 서비스 예시|Live example on LG.com US')}</small>
    <strong>LG OLED evo G6 65″</strong>
    <span class="tv-open">${t('3D · AR로 보기|View in 3D & AR')} ${external}</span>
   </span>
  </a>
  <div class="tv-info">
   <dl>
    <dt>${t('PC|Desktop')}</dt><dd><span>View In Real Life</span> <span>→ ${t('QR 코드 스캔|Scan QR code')}</span></dd>
    <dt>${t('모바일|Mobile')}</dt><dd><span>Press To Activate AR</span></dd>
   </dl>
   <a href="https://www.lg.com/us/tvs/lg-oled65g6wua-oled-4k-tv" target="_blank" rel="noopener noreferrer">${t('LG 미국 제품 페이지|LG US product page')} ${external}</a>
  </div>`;
 return block
}
function storeCollection(){
 // Sprite row numbers follow the original listing. The gallery has its own display order.
 const pieces=[
  [5,'시스루 뉴트로 플레어 한복 드레스|Sheer flared hanbok dress'],
  [6,'세일러 칼라 트위드 자켓|Sailor collar tweed jacket'],
  [2,'뉴트로 니트 셋업|Newtro knit set'],
  [0,'Black chain skirt'],
  [4,'뉴트로 라이트진|Newtro light jeans'],
  [1,'Black top pink leopard'],
  [3,'뉴트로 플라워 패턴|Newtro floral print'],
  [7,'RYSM Jewelry Top']
 ];
 const section=document.createElement('section');
 section.className='store-collection';
 section.innerHTML='<div class="study-head"><h4></h4></div><ul tabindex="0"></ul>';
 const [head,rail]=section.children;
 const title=t('ZEPETO 스토어 출시 의상 일부|Selected ZEPETO store releases');
 head.firstChild.textContent=title;
 rail.setAttribute('aria-label',title);
 for(const [row,name] of pieces){
  const item=document.createElement('li');
  item.style.setProperty('--row',row);
  item.textContent=t(name);
  rail.append(item)
 }
 function move(direction){
  const gap=parseFloat(getComputedStyle(rail).columnGap);
  rail.scrollBy({left:direction*(rail.clientWidth+gap),behavior:reduce.matches?'instant':'smooth'})
 }
 const prev=panelArrow(head,-1,'이전 의상|Previous outfits',move);
 const next=panelArrow(head,1,'다음 의상|Next outfits',move);
 function sync(){
  prev.setAttribute('aria-disabled',rail.scrollLeft<=1);
  next.setAttribute('aria-disabled',rail.scrollLeft+rail.clientWidth>=rail.scrollWidth-1)
 }
 rail.addEventListener('scroll',sync,{passive:true});
 new ResizeObserver(sync).observe(rail);
 rail.addEventListener('keydown',e=>{
  if(e.altKey||e.ctrlKey||e.metaKey)return;
  if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
   e.preventDefault();move(e.key==='ArrowLeft'?-1:1)
  }
 });
 return section
}
function buildStudy(id){
 const [title,...steps]=studies[id];
 const label=t(id==='display'?'작동 원리|How it works':id==='agent'?'실행 과정|Walkthrough':'판단 과정|Decisions');
 const section=document.createElement('section');
 section.className='study';
 section.setAttribute('aria-label',label);
 section.innerHTML='<div class="study-head"><h4><span>'+label+'</span>'+esc(t(title))+'</h4></div><div class="study-steps"></div><div class="study-pages" aria-live="polite"></div>';
 const [head,bar,pages]=section.children;
 const last=steps.length-1;
 let selected=0;
 const move=delta=>go(selected+delta);
 const prev=panelArrow(head,-1,'이전 단계|Previous step',move),next=panelArrow(head,1,'다음 단계|Next step',move);
 steps.forEach(([name,description],i)=>{
  const button=document.createElement('button'),page=document.createElement('p');
  button.type='button';button.textContent=t(name);
  button.onclick=()=>go(i);
  page.textContent=t(description);
  bar.append(button);pages.append(page)
 });
 function mark(i){
  selected=i;
  prev.setAttribute('aria-disabled',String(i===0));
  next.setAttribute('aria-disabled',String(i===last));
  steps.forEach((_,k)=>{
   bar.children[k].setAttribute('aria-pressed',String(k===i));
   pages.children[k].setAttribute('aria-hidden',String(k!==i))
  })
 }
 function go(i){
  if(i<0||i>last)return;
  const smooth=!reduce.matches&&Math.abs(i-selected)===1;
  mark(i);
  pages.scrollTo({left:i*pages.clientWidth,behavior:smooth?'smooth':'instant'});
  showStudyPose(id,i,steps.length)
 }
 // Native snap scrolling leaves vertical gestures with the detail panel.
 function settlePage(){
  if(!pages.clientWidth)return;
  const i=limit(Math.round(pages.scrollLeft/pages.clientWidth),0,last);
  if(i!==selected){mark(i);showStudyPose(id,i,steps.length)}
 }
 if('onscrollend' in pages)pages.addEventListener('scrollend',settlePage);
 else{
  let idle;
  pages.addEventListener('scroll',()=>{clearTimeout(idle);idle=setTimeout(settlePage,100)})
 }
 section.addEventListener('keydown',e=>{
  if(e.altKey||e.ctrlKey||e.metaKey)return;
  const i={ArrowLeft:selected-1,ArrowRight:selected+1,Home:0,End:last}[e.key];
  if(i===undefined)return;
  e.preventDefault();go(i);
  if(bar.contains(e.target))bar.children[selected].focus({preventScroll:true})
 });
 // A cached story can lose its scroll offset when hidden or detached.
 new ResizeObserver(()=>{
  if(pages.clientWidth)pages.scrollLeft=selected*pages.clientWidth
 }).observe(pages);
 mark(0);
 return section
}
const jump=document.createElement('section');
const featuredIds=roles[Object.hasOwn(roles,focusKey)?focusKey:'applied-ai'];
jump.className='highlights'+(featuredIds.length===4?' four':'');
jump.innerHTML='<p data-i="3D 비전과 AI로 로봇 학습 환경을 만듭니다.|I build robot learning environments with 3D vision and AI."></p><div></div>';
const goTo=id=>{const i=byId(id);if(i>=0)choose(i,false,true)};
function setLink(id){
 const u=new URL(location.href);u.searchParams.set('lang',en?'en':'ko');u.hash=id||'';history.replaceState(null,'',u)
}
if(home.lead)jump.firstChild.dataset.i=home.lead;
for(const id of featuredIds){
 const b=document.createElement('button'),item=work[byId(id)];
 const [title,caption]=home.cards?.[id]||[];
 b.innerHTML='<b data-i="'+esc(!title||title==='|'?item.heading:title)+'"></b><span data-i="'+esc(!caption||caption==='|'?item.intro:caption)+'"></span><i aria-hidden="true">↘</i>';
 b.onclick=()=>{choose(byId(id),false);setLink(id)};jump.lastChild.append(b)
}
document.querySelector('header').after(jump);

if('scrollRestoration' in history)history.scrollRestoration='manual';
let entryHash=location.hash.slice(1);
for(const event of ['wheel','keydown','pointerdown','touchstart'])window.addEventListener(event,()=>{entryHash=''}, {passive:true});
function restoreEntry(){if(entryHash)goTo(entryHash)}
window.addEventListener('load',()=>requestAnimationFrame(restoreEntry));
window.addEventListener('hashchange',()=>{const i=byId(location.hash.slice(1));entryHash='';if(i>=0)choose(i,false)});
language();document.fonts.ready.then(()=>requestAnimationFrame(()=>{
 layout();syncScroll();
 restoreEntry();
 if(firstTrace){firstTrace=false;revealHistory()}
}));
function prepare(deadline){
 const next=work.find(w=>!cache.has(w.id));if(!next)return;
 getShape(next.id);idle(prepare)
}
const idle=window.requestIdleCallback||((fn)=>setTimeout(fn,100));idle(prepare);
