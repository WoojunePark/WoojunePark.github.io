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
let en=false,active=-1,field=-1;
const mobile=matchMedia('(max-width:900px)');
const systemMotion=matchMedia('(prefers-reduced-motion:reduce)');
const explicitMotion=new URLSearchParams(location.search).get('motion')==='on';
const reduce={matches:!explicitMotion&&systemMotion.matches};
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
const count=11400, cache=new Map(), limit=(n,a=0,b=1)=>min(b,max(a,n)),ease=n=>n*n*(3-2*n);
const pointColors=['#136bdc','#008b80','#803be2','#df701a','#142646','#4c6387','#3783e0','#324d76','#1a50a1'];
const radial=new Float32Array(count*3);
for(let n=0;n<count;n++){radial[n*3]=sin(n*48.15);radial[n*3+1]=cos(n*2.1);radial[n*3+2]=sin(n*5.21)}
function spin(p,a,b,s){
 const x=p[0]*cos(a)+p[2]*sin(a),z=p[2]*cos(a)-p[0]*sin(a);
 return [x*s,(p[1]*cos(b)-z*sin(b))*s,(p[1]*sin(b)+z*cos(b))*s]
}
function getShape(id){
 if(cache.has(id))return cache.get(id);
 model(id);
 if(id==='display'){angle=0;tilt=0}
 const xyz=new Float32Array(count*3),shades=new Uint8Array(count);
 // Pair similar spatial neighborhoods so swaps keep their volume.
 const pool=[];
 for(let i=0;i<count;i++){
  let p=samples[Math.floor((i+random())*samples.length/count)],v=spin(p,angle,tilt,zoom);
  pool.push([v[0],v[1],v[2],p[3],(Math.floor(v[1]*13)*64+Math.floor(v[0]*11))*10+v[2]])
 }
 pool.sort((a,b)=>a[4]-b[4]);
 for(let i=0;i<count;i++){let p=pool[i];xyz[i*3]=p[0];xyz[i*3+1]=p[1];xyz[i*3+2]=p[2];shades[i]=p[3]}
 let mesh=work.find(w=>w.id===id).mesh?faces.map(f=>[...f.slice(0,4).map(v=>spin(v,angle,tilt,zoom)),f[4]]):null;
 const result={xyz,shades,mesh};cache.set(id,result);samples=[];faces=[];return result
}
const cloud=new Float32Array(count*3);
let shape=null,turn=0,pitch=0,holding=null,drawPending=0;
const wireCanvas=document.createElement('canvas');
let wireDirty=true,mix=0,meshWanted=false;
const raster=document.createElement('canvas'),buf=raster.getContext('2d');
let pixels,bits;
const rgb=pointColors.map(hex=>{let v=parseInt(hex.slice(1),16);return (v>>16)|v&65280|(v&255)<<16});
// Rasterize a frame into one buffer, avoiding a canvas command and style change per particle.
function splat(x,y,l,opacity,color){
 const x0=x-l*.5,x1=x+l*.5,y0=y-l*.5,y1=y+l*.5,w=pixels.width,h=pixels.height;
 for(let row=max(0,y0|0);row<y1&&row<h;row++){
  const a=opacity*(min(row+1,y1)-max(row,y0))*255;
  for(let col=max(0,x0|0);col<x1&&col<w;col++){
   const i=row*w+col,alpha=a*(min(col+1,x1)-max(col,x0)),old=bits[i]>>>24;
   if(alpha<old*.45)continue;
   bits[i]=color|((alpha+old*(1-alpha/255))<<24)
  }
 }
}
let W=0,H=0,S=1,D=1;
function metrics(){
 const w=canvas.clientWidth,h=canvas.clientHeight,d=min(devicePixelRatio||1,1.75);
 if(W===w&&H===h&&D===d)return;
 W=w;H=h;D=d;S=min((H-38)*.345,W*.275);
 canvas.width=Math.round(W*D);canvas.height=Math.round(H*D);
 raster.width=canvas.width;raster.height=canvas.height;
 pixels=buf.createImageData(raster.width,raster.height);bits=new Uint32Array(pixels.data.buffer);
 wireDirty=true;ctx.setTransform(D,0,0,D,0,0)
}

function status(){
 const w=work[active];
 $('.hint span').textContent=t(w.id==='display'?'드래그로 시점 이동|Drag to move':'드래그로 회전|Drag to rotate');
 canvas.setAttribute('aria-label',t(w.heading)+t(' 3D. 방향키로 조작| 3D. Use arrow keys'))
}
// Scroll controls every point. No clock, threshold-triggered morph, or remembered source frame.
let shownId='';
let aShape,bShape,amount=0,parallax=0,orbitAlpha=0;
function updateCloud(left,right,t){
 const a=work[left],b=work[right];
 aShape=getShape(a.id);bShape=getShape(b.id);amount=t;
 const main=t<.5?a:b;
 const nearest=t<.5?aShape:bShape;
 if(shape!==nearest){shape=nearest;wireDirty=true}
 meshWanted=!!shape.mesh;
 mix=meshWanted?ease(limit(1-min(t,1-t)/.25)):0;
 const weight=pred=>(pred(a)?1-t:0)+(pred(b)?t:0);
 parallax=weight(w=>w.id==='display');
 orbitAlpha=weight(w=>w.id==='nexa'||w.id==='views');
 for(let j=0;j<cloud.length;j++)cloud[j]=aShape.xyz[j]*(1-t)+bShape.xyz[j]*t;
 if(shownId!==main.id){shownId=main.id;status()}
 paint()
}
function projection(x,y,z){
 const r=8*S/(8-z);
 return [W/2+x*r,H*.49-y*r,z]
}

function wireImage(){
 if(!wireDirty||!shape.mesh)return;
 wireCanvas.width=canvas.width;wireCanvas.height=canvas.height;
 const c=wireCanvas.getContext('2d');c.setTransform(D,0,0,D,0,0);
 const faces=shape.mesh.map(f=>{
  const p=f.slice(0,4).map(v=>projection(...spin(v,turn,pitch,1)));
  return [p,f[4],p.reduce((a,b)=>a+b[2],0)*.25]
 }).sort((a,b)=>a[2]-b[2]);
 c.lineJoin='round';
 for(const [v,k,z] of faces){
  const [a,b,d,e]=v;
  c.beginPath();c.moveTo(a[0],a[1]);c.lineTo(b[0],b[1]);c.lineTo(d[0],d[1]);c.lineTo(e[0],e[1]);c.closePath();
  c.fillStyle='#f6f9ff';c.globalAlpha=1;c.fill();
  c.fillStyle=palette[k];c.globalAlpha=limit(.34-.16*z+.1*(a[0]-W/2)/S,.09,.68);c.fill();
  c.moveTo(a[0],a[1]);c.lineTo(d[0],d[1]);c.strokeStyle=pointColors[k];c.globalAlpha=.86;c.lineWidth=.77;c.stroke()
 }
 wireDirty=false
}
function requestPaint(){if(!drawPending)drawPending=requestAnimationFrame(paint)}
function paint(){
 if(drawPending)cancelAnimationFrame(drawPending);
 drawPending=0;metrics();if(!W||!H||!shape)return;
 ctx.clearRect(0,0,W,H);
 ctx.save();ctx.translate(W*.5,H*.49+S*1.06);ctx.scale(1,.15);
 const shadow=ctx.createRadialGradient(0,0,0,0,0,1.38*S);
 shadow.addColorStop(0,'#1e37632c');shadow.addColorStop(1,'#1e376300');
 ctx.fillStyle=shadow;ctx.fillRect(-S*2,-S*2,S*4,S*4);ctx.restore();
 const ca=cos(turn),sa=sin(turn),ct=cos(pitch),st=sin(pitch),unit=limit(S*.0095,.55,1.42);
 if(mix<1){
  bits.fill(0);
  const paletteMix=new Uint32Array(rgb.length*rgb.length);
  for(let j=0;j<rgb.length;j++)for(let k=0;k<rgb.length;k++){
   let rgbVal=0;
   for(let shift=0;shift<24;shift+=8){
    const q=rgb[j]>>shift&255,r=rgb[k]>>shift&255;
    rgbVal|=Math.round(q+(r-q)*amount)<<shift
   }
   paletteMix[j*rgb.length+k]=rgbVal
  }
  const sx=3*sin(turn-.35),sy=2*sin(pitch+.16);
  for(let i=0,j=0;i<count;i++,j+=3){
   const x=cloud[j],y=cloud[j+1],z=cloud[j+2],u=x*ca+z*sa,v=z*ca-x*sa,b=y*ct-v*st;
   let d=y*st+v*ct,r=S*8/(8-d),X=u*r,Y=-b*r;
   if(parallax>0){
    const scale=S*4/(4-z);
    X+=(x*scale-sx*(scale-S)-X)*parallax;
    Y+=(-y*scale+sy*(scale-S)-Y)*parallax;
    d+=(z-d)*parallax
   }
   const alpha=limit(.71+.34*d,.26,.98)*(.88+.12*radial[j]);
   const l=unit*(1.55+.5*radial[j+1]+.38*d);
   splat((W*.5+X)*D,(H*.49+Y)*D,l*D,alpha,paletteMix[aShape.shades[i]*rgb.length+bShape.shades[i]])
  }
  buf.putImageData(pixels,0,0);ctx.globalAlpha=1-mix*mix;ctx.drawImage(raster,0,0,W,H)
 }
 if(mix>0){wireImage();ctx.globalAlpha=mix;ctx.drawImage(wireCanvas,0,0,W,H)}
 ctx.globalAlpha=1;
 if(orbitAlpha>0){
  ctx.save();ctx.translate(W/2,H*.49);ctx.rotate(-.24);ctx.globalAlpha=orbitAlpha;
  const rx=min(W*.44,S*1.95),ry=S*.62;
  ctx.lineWidth=1;ctx.strokeStyle='#277ff381';ctx.fillStyle='#2571e4';
  ctx.beginPath();ctx.ellipse(0,0,rx,ry,0,0,TAU);ctx.stroke();
  for(let k=0;k<12;k++){let a=k*TAU/12+turn*.35;ctx.beginPath();ctx.arc(rx*cos(a),ry*sin(a),2.5,0,TAU);ctx.fill()}
  ctx.restore()
 }
}

function rotate(a,b){turn=a;pitch=limit(b,-1.12,1.12);wireDirty=true;requestPaint()}
canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);holding=[e.clientX,e.clientY,turn,pitch]};
canvas.onpointermove=e=>{if(holding)rotate(holding[2]+(e.clientX-holding[0])*.011,holding[3]+(e.clientY-holding[1])*.008)};
canvas.onlostpointercapture=()=>holding=null;
canvas.onkeydown=e=>{if(!e.key.startsWith('Arrow'))return;e.preventDefault();rotate(turn+(e.key==='ArrowLeft'?-.22:e.key==='ArrowRight'?.22:0),pitch+(e.key==='ArrowUp'?-.14:e.key==='ArrowDown'?.14:0))};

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
   const tone=/^(Camera|C[+][+]|NumPy|OpenCV|Open3D|OCR|Gaussian|Structure|Multi-View|Bundle|Postshot|Forward)/.test(tag)?'jade':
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

let filtering=null;
const boundsOf=i=>rows[i].getBoundingClientRect();
const mid=r=>r.top+r.height/2;
function finishFilter(){
 if(filtering)filtering()
}
function applyFilters(tag='',category=-1,keep=active,onlyPapers=papersOnly){
 if(tag===technology&&category===field&&papersOnly===onlyPapers)return;
 finishFilter();
 const before=new Map(visible.map(n=>[n,boundsOf(n)]));
 const old={routes,pins,centers,ids:visible,top:stream.getBoundingClientRect().top};
 const previous=graph.cloneNode(true);
 previous.removeAttribute('id'); previous.classList.add('old-graph');
 const oldY=scrollY;
 const oldCloud=cloud.slice(),oldShape=shape,oldMix=mix,oldAlpha=orbitAlpha;
 const oldActive=active;
 const clones=new Map(visible.map(i=>[i,rows[i].cloneNode(true)]));
 const scopeChanged=onlyPapers!==papersOnly;
 papersOnly=onlyPapers;technology=tag;field=category;
 if(!work.some(matches)){technology='';field=-1}
 let source=keep;
 const survivors=visible.filter(n=>matches(work[n]));
 if(!survivors.includes(keep)){
  source=keep=survivors.sort((a,b)=>Math.abs(a-active)-Math.abs(b-active))[0];
  if(scopeChanged){
   const nearest=work.map((_,i)=>i).filter(i=>matches(work[i])).sort((a,b)=>Math.abs(a-active)-Math.abs(b-active))[0];
   const r=before.get(nearest);
   // When no nearby paper is in view, bring the nearest one to the current reading position.
   keep=nearest;source=!r||r.bottom<$('.bar').getBoundingClientRect().bottom||r.top>innerHeight?oldActive:nearest
  }
 }
 const wanted=keep==null?null:{i:keep,y:mid(before.get(source)),oldY};
 expand(false);
 layout(wanted);
 if(!wanted)choose(visible[0],false,true);
 if(tag)summary.focus({preventScroll:true});
 else if(category<0)(papersOnly?paperButton:allButton).focus({preventScroll:true});
 if(reduce.matches)return;
 const endCloud=cloud.slice(),endMix=mix,endAlpha=orbitAlpha;
 const changeShape=oldShape!==shape||oldMix!==endMix||oldCloud.some((v,i)=>v!==endCloud[i]);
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
    const d='M'+p+' '+a+'C'+p+' '+(a+k)+' '+(p+dx)+' '+(b-k)+' '+(p+dx)+' '+b;
    path[j].setAttribute('d',d);path[j+data.routes.length].setAttribute('d',d)
   });
   data.pins.forEach(({n},j)=>{dots[j].style.translate='0 '+dy[data.ids.indexOf(n)]*q+'px'})
 }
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
   for(let j=0;j<cloud.length;j++)cloud[j]=oldCloud[j]+(endCloud[j]-oldCloud[j])*f;
   mix=oldShape===shape?oldMix+(endMix-oldMix)*f:endMix*ease(limit((t-.57)/.43));
   orbitAlpha=oldAlpha+(endAlpha-oldAlpha)*f;
   paint()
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
 return '<span class="full-name" data-i="'+esc(metric.caption)+'">'+t(metric.caption)+'</span><span class="short-name"><span class="society">CASS </span><span data-i="대표 학술대회|Flagship">'+t('대표 학술대회|Flagship')+'</span></span>'
}
const rows=work.map((w,i)=>{
 const r=document.createElement('div');r.className='row';r.dataset.id=w.id;
 const metric=indicators[w.id];
 const stamp=metric?.caption?'<span class="metric distinction">'+venueCaption(metric)+'</span>':metric?'<span class="metric">'+metricText(metric)+'</span>':'';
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
let expandedAt=0;
function expand(on){
 detail.classList.toggle('expanded',on&&mobile.matches);read.setAttribute('aria-expanded',String(on&&mobile.matches));
 if(on&&mobile.matches){
  expandedAt=scrollY;
  copyPanel.style.height='auto';
  copyPanel.replaceChildren(storyFor(active));
  pair='';
  detail.style.setProperty('--lift',(dock()-detail.offsetHeight)+'px')
 }
 detail.scrollTop=0;
}
read.onclick=()=>{if(detail.classList.contains('expanded')){expand(false);syncScroll()}else choose(active,true,true)};
document.addEventListener('keydown',e=>{if(e.key==='Escape'){if(detail.classList.contains('expanded')){expand(false);read.focus({preventScroll:true})}else if(technology||field>=0)applyFilters();else if(papersOnly)applyFilters('',-1,active,false)}});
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
 find('.tools').innerHTML=(w.paper?'<p>'+w.tech+(w.note?' · '+t(w.note):'')+'</p>':'')+chips(w);
 const metric=indicators[w.id];
 if(metric){
  const ref=document.createElement('a');ref.href=metric.source;ref.target='_blank';ref.rel='noopener';ref.className='metric-link';
  const line=find('.tools p');
  if(metric.caption){
   line.classList.add('conference');
   line.title=w.tech;
   line.textContent=w.venue;
   ref.classList.add('venue-source');
   ref.innerHTML=venueCaption(metric)+' ↗';
   ref.title=t(metric.description);
   ref.setAttribute('aria-label',ref.title)
  }else{
   ref.textContent=metricText(metric)+' ↗';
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
 const slot=read.firstChild,old=slot.lastElementChild,dir=i>titleShown?1:-1,first=titleShown<0;
 titleShown=i;
 const next=document.createElement('b');next.textContent=t(work[i].heading);
 if(first||reduce.matches||!old||!next.animate){slot.replaceChildren(next);return}
 for(const stale of Array.from(slot.children))if(stale!==old)stale.remove();
 slot.append(next);
 const timing={duration:300,easing:'cubic-bezier(.2,.7,.2,1)',fill:'both'};
 old.animate([{transform:'translateY(0)',opacity:1},{transform:'translateY('+(-dir*55)+'%)',opacity:0}],timing);
 setTimeout(()=>old.remove(),340);
 next.animate([{transform:'translateY('+(dir*55)+'%)',opacity:0},{transform:'translateY(0)',opacity:1}],timing)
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
 read.setAttribute('aria-label',t(work[active].heading))
}
const svgNS='http://www.w3.org/2000/svg';
function svg(parent,name,attrs){
 const el=document.createElementNS(svgNS,name);
 for(const [key,value] of Object.entries(attrs))el.setAttribute(key,value);
 parent.append(el);return el
}
// Keep the paper glyph inside one pin so it follows both copies of a reconnecting graph.
function markPaper(pin,small){
 const size=small?16:20,offset=small?17:26;
 const mark=svg(pin,'g',{class:'paper-mark',transform:'translate('+offset+' 0) scale('+(size/16)+') translate(-8 -8)'});
 svg(mark,'rect',{x:0,y:0,width:16,height:16,rx:3,fill:'white'});
 svg(mark,'polygon',{points:'3,1.5 9,1.5 13,5.5 13,14.5 3,14.5'});
 svg(mark,'polyline',{points:'9,1.5 9,5.5 13,5.5'});
 for(const y of [9,11.5])svg(mark,'line',{x1:5.5,y1:y,x2:y===9?10.5:9,y2:y})
}
function buildGraph(){
 graph.replaceChildren();pins=[];routes=[];
 const width=graph.clientWidth,small=width<=172;
 const left=graph.getBoundingClientRect().left;
 const tracks=filters.map(button=>{const r=button.querySelector('i').getBoundingClientRect();return r.left+r.width/2-left});
 const x=k=>tracks[k];
 const h=centers.at(-1)+32;graph.setAttribute('height',h);
 for(let k=0;k<4;k++)svg(graph,'path',{class:'rail',d:'M'+x(k)+' 0V'+h});
 const bg=svg(graph,'g',{}),fg=svg(graph,'g',{}),tail=svg(graph,'g',{class:'cursor'});
 const branch=(k,a,b,u,v)=>{
  const p=x(a),q=x(b),dy=v-u,dx=q-p;
  const path='M'+p+' '+u+' C'+p+' '+(u+dy*.55)+' '+q+' '+(v-dy*.55)+' '+q+' '+v;
  svg(bg,'path',{d:path,stroke:colors[k],opacity:.39});
  const el=svg(fg,'path',{d:path,stroke:colors[k],pathLength:1,'stroke-dasharray':'1 1','stroke-dashoffset':1});
  const cursor=svg(tail,'circle',{r:small?3.7:5,fill:colors[k]});
  const lengths=[0];
  for(let i=1;i<=64;i++){
   let s=(i-.5)/64;lengths.push(lengths[i-1]+Math.hypot(6*dx*s*(1-s),dy*(1.65-3.9*s*(1-s))))
  }
  routes.push({u,v,el,cursor,p,dx,dy,lengths,last:-1})
 };
 const lastVision=visible.findLastIndex(i=>work[i].fields.includes(0));
 const lanes=visible.map((i,j)=>field===-1&&!technology&&j<=lastVision?[...new Set([0,...work[i].fields])]:work[i].fields);
 const first=lanes[0],origin=first.includes(field)?field:first[0];
 for(const k of first)branch(k,origin,k,0,centers[0])
 // Each commit stays on its discipline's x. Curves carry a branch into a shared junction between milestones.
 for(let j=0;j<visible.length-1;j++){
  const f=lanes[j],g=lanes[j+1],y=centers[j],z=centers[j+1];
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
function trace(y){
 for(const a of routes){
  const fraction=reduce.matches?1:limit((y-a.u)/a.dy);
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
 for(const p of pins)p.node.style.strokeOpacity=p.y<=y+3||p.n===active||reduce.matches?'1':'.77'
}
// Read the same distance along each segment for the SVG and the point renderer.
// Text and geometry share one reversible scroll fraction.
let stops=[],progress=0,segment=0;
const settle=t=>limit((t-.28)/.44);
function syncScroll(){
 scrollFrame=0;
 if(!stops.length)return;
 if(detail.classList.contains('expanded')){
  if(Math.abs(scrollY-expandedAt)<15)return;
  expand(false)
 }
 const px=limit(scrollY,stops[0],stops.at(-1));
 let j=0;
 while(j+1<stops.length-1&&px>=stops[j+1])j++;
 const k=min(j+1,stops.length-1);
 const t=k===j?0:limit((px-stops[j])/(stops[k]-stops[j]));
 segment=j;progress=t;
 const nearest=t<.5?j:k;
 select(visible[nearest]);
 const blend=reduce.matches?Number(nearest===k):t,shown=reduce.matches?blend:settle(t);
 at=centers[j]+(centers[k]-centers[j])*blend;
 trace(at);
 for(const p of pins){
  const weight=p.n===visible[j]?1-shown:p.n===visible[k]?shown:0;
  p.g.style.setProperty('--blend',weight.toFixed(4))
 }
 renderText(visible[j],visible[k],shown);
 showTitle(visible[nearest]);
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
 finishFilter();
 stream.style.paddingTop="";
 const bar=$('.bar'),main=$('main');
 filters.forEach((b,i)=>b.disabled=!work.some(w=>inScope(w)&&w.fields.includes(i)));
 if(mobile.matches&&bar.parentNode!==main)main.insertBefore(bar,stream);
 if(!mobile.matches&&bar.parentNode===main)main.before(bar);
 document.documentElement.style.setProperty('--stage-height',dock()+'px');
 pair='';titleShown=-1;stories.clear();
 const nav=bar.offsetHeight;
 document.documentElement.style.setProperty('--nav',nav+'px');
 filters.forEach((b,i)=>b.setAttribute('aria-pressed',!technology&&field===i));
 visible=[];
 rows.forEach((r,i)=>{r.hidden=!matches(work[i]);if(!r.hidden)visible.push(i)});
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
 stops=lines.map((y,j)=>j?Math.round(topY+y-anchor):0);
 let goal;
 if(lock){
  const j=visible.indexOf(lock.i);
  const offset=topY+centers[j]-lock.y;
  const minY=Math.min(lock.oldY,document.querySelector('header').getBoundingClientRect().height);
  // Keep the chosen project at the same screen pixel where the shorter list allows it, never by adding space above the list.
  goal=Math.round(Math.max(offset,minY,j));
  // Gradually recover the usual reading line.
  const natural=lines.map(y=>topY+y-anchor);
  const shift=goal-natural[j];
  stops=natural.map((v,k)=>Math.round(v+shift*Math.max(0,1-Math.abs(k-j)/Math.max(3,Math.ceil(Math.abs(shift)/80)))));
  stops[j]=goal;
  for(let k=j-1;k>=0;k--)stops[k]=Math.max(k,Math.min(stops[k],stops[k+1]-1));
  for(let k=j+1;k<stops.length;k++)stops[k]=Math.max(stops[k-1]+1,stops[k]);
  if(j>0)stops[0]=0
 }
 fitEnd(lock?visible.indexOf(lock.i):-1);
 buildGraph();
 if(goal!=null)window.scrollTo({top:goal,behavior:'instant'});
 syncScroll()
}
window.addEventListener('scroll',()=>{if(!scrollFrame)scrollFrame=requestAnimationFrame(syncScroll)},{passive:true});
function choose(i,show,instant=false){
 finishFilter();
 expand(false);
 if(!matches(work[i])){papersOnly=false;field=-1;technology='';layout()}
 const target=stops[visible.indexOf(i)],inline=mobile.matches&&show;
 if(inline||instant||reduce.matches||abs(scrollY-target)<2){
  window.scrollTo({top:target,behavior:'instant'});syncScroll();
  if(inline)expand(true)
 }else window.scrollTo({top:target,behavior:'smooth'})
}
function language(){
 const i=segment,p=progress;
 document.documentElement.lang=en?'en':'ko';
 all('[data-i]').forEach(el=>el.textContent=t(el.dataset.i));
 scope.setAttribute('aria-label',t('목록 필터|Timeline filters'));
 $('.filters').setAttribute('aria-label',t('분야별 모아 보기|Filter by field'));
 filters.forEach((button,k)=>{const label=t(labels[k]);button.setAttribute('aria-label',label);button.title=label});
 rows.forEach((r,i)=>r.firstChild.setAttribute('aria-label',[work[i].date,t(work[i].heading),...(work[i].paper?[t(work[i].rank),work[i].venue,...(indicators[work[i].id]?.caption?[t(indicators[work[i].id].caption)]:[])]:[]),...work[i].fields.map(k=>t(labels[k])),...work[i].tags].join(', ')));
 expand(false);layout();
 if(stops[i]!=null)window.scrollTo({top:stops[i]+p*((stops[i+1]??stops[i])-stops[i]),behavior:'instant'});
 syncScroll();select(active,true);status()
}

$('.lang').onclick=()=>{en=!en;language()};
let resizeFrame;
function reflow(){cancelAnimationFrame(resizeFrame);resizeFrame=requestAnimationFrame(()=>{expand(false);layout()})}
window.addEventListener('resize',reflow);
// Motion follows the system setting. ?motion=on shows it regardless (local review).
systemMotion.onchange=()=>{if(!explicitMotion){reduce.matches=systemMotion.matches;layout();syncScroll()}};
new ResizeObserver(()=>detail.style.setProperty('--detail-height',detail.offsetHeight+'px')).observe(detail);
language();document.fonts.ready.then(()=>requestAnimationFrame(()=>{
 layout();

}));
function prepare(deadline){
 const next=work.find(w=>!cache.has(w.id));if(!next)return;
 getShape(next.id);idle(prepare)
}
const idle=window.requestIdleCallback||((fn)=>setTimeout(fn,100));idle(prepare);
