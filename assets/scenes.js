// Original point studies. All dimensions, patterns and example data are illustrative.
// Each point owns its two poses. Scroll still blends two complete, independently posed clouds.
const ProjectScenes=(()=>{
const {sin,cos,sqrt,abs,max,min,PI,hypot}=Math,T=2*PI;
const labels={
 views:['위도·경도|Lat / long','균일 각도|Equal angles','외곽 메시|Outer mesh','조작부 집중|Panel focus'],
 nexa:['COLMAP','RGB · 희소|RGB · sparse','RGB + Depth','밀집 복원|Dense cloud'],
 scene:['프롬프트|Prompt','임의의 집|Generic home','구매 + 페르소나|Purchases + persona','가상 예시|Example'],
 display:['고정 시점|Fixed','정면|Front','시점 추적|Tracked','좌우로 이동|Move sideways'],
 agent:['3ds Max','원본|Source','자동 경량화|Automated','PBR + Mesh'],
 ar:['실제 공간|Room','배치 전|Before placement','모바일 AR|Mobile AR','TV 배치|Virtual TV'],
 mosaic:['전방위|Outward','시야 중첩 부족|Low overlap','유효 시점|Valid views','깊이 추정|Depth estimate'],
 mesh:['원본 메시|Original','고밀도|Dense','경량 메시|Simplified','표면 베이킹|Baked detail'],
 shirt:['VStitcher','봉제 전|Before sewing','아바타 착용|Dressed avatar','봉제와 주름|Seams & folds'],
 cloth:['펼친 원단|Flat fabric','낙하 전|Released','드레이프|Drape','구면 접촉|Sphere contact'],
 array:['정합 전|Before','카메라 배열|Camera array','정합 후|After','카메라 배열|Camera array'],
 rig:['카메라 배열|Camera array','여러 시점|Multi-view','깊이 추정|Depth estimation','시차 활용|Parallax'],
 sfm:['비정형 촬영|Unstructured','보정 오차|Pose error','정형 촬영|Structured','3D 복원|3D reconstruction'],
 structured:['보정 전|Before','투영 오차|Projection error','2DSfM','회전 제약|Rotation constraint'],
 light:['라이트 필드|Light field','입력 영상|Input views','포즈 추정|Pose estimation','딥러닝|Deep learning'],
 sisr:['입력 영상|Input','저해상도|Low resolution','초해상도|Super-resolution','계층별 양자화|Layer-wise quantization']
};
const navy='#193047',blue='#1263e5',grey='#8294aa',red='#d84242',green='#009b69';
const sat=x=>min(1,max(x,0)),smooth=x=>sat(x)**2*(3-2*sat(x));
const mix=(a,b,q)=>a+(b-a)*q,lerp=(a,b,q)=>a.map((v,i)=>mix(v,b[i],q));
function rot([x,y,z],a,b=0){
 const X=x*cos(a)+z*sin(a),Z=z*cos(a)-x*sin(a);
 return [X,y*cos(b)-Z*sin(b),Z*cos(b)+y*sin(b)]
}
const shifted=(p,o,s=1)=>p.map((v,i)=>v*s+o[i]);
const path=(n,f)=>Array.from({length:n+1},(_,i)=>f(i/n));
const ellipse=(x,y,z,w,h=w)=>path(48,u=>[x+w*cos(u*T),y+h*sin(u*T),z]);
const rect=(x,y,z,w,h)=>[[x-w/2,y+h/2,z],[x+w/2,y+h/2,z],[x+w/2,y-h/2,z],[x-w/2,y-h/2,z],[x-w/2,y+h/2,z]];
// Hairlines, optical rays and labels use the very same camera as the cloud.
function pen(ctx,project,scale,alpha,translate){
 function line(points,color=navy,opacity=1,width=1,dash=false,fill=false){
  if(opacity<=.002)return;
  ctx.globalAlpha=alpha*opacity;ctx.beginPath();
  for(const p of points)ctx.lineTo(...project(...p));
  if(fill){ctx.fillStyle=color;ctx.fill();return}
  ctx.strokeStyle=color;ctx.lineWidth=width;ctx.setLineDash(dash?[3,3]:[]);ctx.stroke()
 }
 function label(p,str,color=navy,opacity=1,size=11){
  if(opacity<.01)return;
  const [x,y]=project(...p);
  ctx.globalAlpha=alpha*opacity;
  ctx.font='610 '+(size*max(.92,min(1.24,scale/96)))+'px Pretendard, sans-serif';
  ctx.textAlign='center';ctx.textBaseline='middle';ctx.lineJoin='round';
  const s=translate(str);
  ctx.strokeStyle='#ffffffef';ctx.lineWidth=3;ctx.strokeText(s,x,y);ctx.fillStyle=color;ctx.fillText(s,x,y)
 }
 function inset(offset=.59){
  const [x,y]=project(0,0,0);
  return pen(ctx,(u,v)=>[x+(u+offset)*scale,y-v*scale],scale,alpha,translate)
 }
 function link(p,[u,v],color){
  const [x,y]=project(0,0,0);
  ctx.globalAlpha=alpha*.78;ctx.beginPath();ctx.strokeStyle=color;ctx.lineWidth=1;ctx.setLineDash([3,3]);
  ctx.moveTo(...project(...p));ctx.lineTo(x+(u+.59)*scale,y-v*scale);ctx.stroke()
 }
 function segments(edges,color,opacity,width){
  ctx.globalAlpha=alpha*opacity;ctx.beginPath();ctx.strokeStyle=color;ctx.lineWidth=width;ctx.setLineDash([]);
  for(const [a,b] of edges){ctx.moveTo(...project(...a));ctx.lineTo(...project(...b))}
  ctx.stroke()
 }
 return {link,inset,line,label,segments,fill:(p,c,o)=>line(p,c,o,1,false,true)}
}
function build(id,N){
 if(!labels[id]||!Studio)return null;
 let seed=337,group=0;
 const rand=()=>((seed=seed*16807%2147483647)/2147483647),pool=[];
 // shade codes match the site's original graphite / cobalt shading.
 function dot(p,c=0,l=0,end=p,a=1,b=a,delay=0,lift=0,mark=0,sewn=null){
  pool.push({p,c,l,end,a,b,delay,lift,mark,group,sewn})
 }
 function edge(p,q,n,c=1,light=0,fn=dot){
  for(let i=0;i<n;i++)fn(lerp(p,q,i/n),c,light)
 }
 function block(o,d,n,c=0,fn=dot){
  const [w,h,z]=d,A=h*z,B=w*z,C=w*h;
  for(let i=0;i<n;i++){
   const f=rand()*(A+B+C),axis=f<A?0:f<A+B?1:2,sign=rand()<.5?-1:1;
   const p=d.map((v,j)=>o[j]+v*(axis===j?sign*.5:rand()-.5));
   fn(p,c,[-.19,-.41,.04][axis]*sign)
  }
 }
 function oval(o,r,n,c=0,fn=dot){
  for(let i=0;i<n;i++){
   const y=2*(i+.5)/n-1,k=sqrt(1-y*y),a=i*2.3999632;
   fn(shifted([k*cos(a)*r[0],y*r[1],k*sin(a)*r[2]],o),c,.35*k*cos(a)-.34*y)
  }
 }
 function tube(p,q,r,s,n,c=0,fn=dot){
  const v=new THREE.Vector3(...q).sub(new THREE.Vector3(...p)).normalize();
  const u=new THREE.Vector3(abs(v.x)<.9?1:0,abs(v.x)<.9?0:1,0).cross(v).normalize();
  const w=v.clone().cross(u);
  for(let i=0;i<n;i++){
   const t=rand(),a=i*2.3999632,h=mix(r,s,t);
   const d=u.clone().multiplyScalar(cos(a)).addScaledVector(w,sin(a));
   fn(shifted(d.toArray(),lerp(p,q,t),h),c,.3*(d.x-d.y))
  }
 }
 let annotate,update,occlude,baseYaw=0,basePitch=0;
 const section=n=>{group=n};
 recipes[id]({dot,edge,block,oval,tube,rand,section,
  draw:f=>{annotate=f},occlusion:f=>{occlude=f},motion:f=>{update=f},tilt:(a,b=0)=>{baseYaw=a;basePitch=b}});
 pool.sort((a,b)=>a.end[1]-b.end[1]);
 const xyz=new Float32Array(3*N),src=xyz.slice(),dst=xyz.slice(),shades=new Uint8Array(N),parts=shades.slice(),marks=parts.slice();
 const sewn=id==='shirt'?xyz.slice():null;
 const light=new Float32Array(N),opacity=light.slice(),start=light.slice(),end=light.slice(),delay=light.slice(),lift=light.slice();
 for(let j=0;j<N;j+=320){
  const row=Array.from({length:min(320,N-j)},(_,i)=>pool[Math.floor((j+i+.5)*pool.length/N)]);
  row.sort((a,b)=>a.end[0]-b.end[0]).forEach((v,k)=>{
   const i=j+k;sewn?.set(v.sewn||v.p,i*3);src.set(v.p,i*3);dst.set(v.end,i*3);parts[i]=v.group;marks[i]=v.mark;
   shades[i]=v.c;light[i]=v.l;start[i]=v.a;end[i]=v.b;delay[i]=v.delay;lift[i]=v.lift
  })
 }
 let last=-1,at;
 function pose(q,x){
  if(last===q&&(id!=='display'||x===at))return;
  last=q;at=x;
  if(sewn){
   const [a,b,c]=garmentPhase(q);
   for(let j=0;j<xyz.length;j++)xyz[j]=a*src[j]+b*sewn[j]+c*dst[j];
   opacity.set(start);return
  }
  for(let i=0,j=0;i<N;i++,j+=3){
   const f=delay[i]?smooth((q-delay[i])/(1-delay[i])):q;
   xyz[j]=mix(src[j],dst[j],f);
   xyz[j+1]=mix(src[j+1],dst[j+1],f)+lift[i]*4*f*(1-f);
   xyz[j+2]=mix(src[j+2],dst[j+2],f);
   opacity[i]=mix(start[i],end[i],f)
  }
  if(update)update(q,x,xyz,parts,opacity,src,dst)
 }
 pose(0,0);
 return {id,xyz,shades,parts,light,marks,hasCorrection:marks.includes(1),opacity,pose,occlude,baseYaw,basePitch,
  draw(ctx,project,s,alpha,translate,flash,eyeZ,eyeX,eyeY,annotationPose=last){
   if(!annotate||alpha<=0)return;
   ctx.save();ctx.lineJoin=ctx.lineCap='round';
   annotate(pen(ctx,project,s,alpha,translate),annotationPose,at,flash,eyeZ,eyeX,eyeY);ctx.restore()
  }}
}
// A viewfinder, grip and stepped barrel point along the optical axis.
function lens({fill,line},p,target,r,color,opacity=1){
 const dir=new THREE.Vector3(...target).sub(new THREE.Vector3(...p)).normalize();
 const side=new THREE.Vector3(0,1,0).cross(dir);
 if(side.lengthSq()<.001)side.set(1,0,0);
 side.normalize();
 const up=dir.clone().cross(side);
 const pt=(a,b,z)=>shifted(side.clone().multiplyScalar(a).addScaledVector(up,b).addScaledVector(dir,z).toArray(),p,r);
 const silhouette=[[-1,-.61],[1,-.61],[1,.56],[.45,.56],[.29,.88],[-.38,.88],[-.54,.56],[-1,.56],[-1,-.61]];
 for(const z of [-.5,.32])fill(silhouette.map(([a,b])=>pt(a,b,z)),color,opacity);
 for(const h of [-.58,.58])line([pt(-1,h,-.5),pt(-1,h,.32),pt(1,h,.32),pt(1,h,-.5)],color,opacity,1);
 for(const z of [.33,.69,1.04,1.22]){
  const ring=path(14,t=>pt(.53*cos(T*t),.53*sin(T*t),z));
  fill(ring,color,opacity);line(ring,z===1.22?'white':color,opacity,.7)
 }
}
// One shared illustrative rig. Cast a sparse grid from each side of the appliance.
// The final camera budget stays fixed, including the close-ups.
let washerRig;
function captureRig(){
 const V=THREE.Vector3,rays=[],radius=.365,count=40;
 const extents=[.56,.795,.49],samples=[4,5,4];
 for(let axis=0;axis<3;axis++)for(const side of [-1,1]){
  const u=(axis+1)%3,v=(axis+2)%3;
  for(let i=0;i<samples[u];i++)for(let j=0;j<samples[v];j++){
   const origin=new V().setComponent(axis,side*1.42);
   origin.setComponent(u,extents[u]*(2*i/(samples[u]-1)-1));
   origin.setComponent(v,extents[v]*(2*j/(samples[v]-1)-1));
   rays.push({origin,direction:new V().setComponent(axis,-side)})
  }
 }
 const hits=Studio.rayHits('washer',rays);
 // For this star-shaped example the furthest exit along each radial line
 // traces the outside of the sphere union, discarding interior intersections.
 function outer(d){
  let exit=0;
  for(const {point} of hits){
   const b=d.dot(point),disc=b*b+radius*radius-point.lengthSq();
   if(disc>=0)exit=max(exit,b+sqrt(disc))
  }
  return d.multiplyScalar(exit)
 }
 // Weld the subdivided icosahedron before displacing it, so the approximation
 // has a closed triangle surface and each edge has two adjacent faces.
 const topology=new THREE.IcosahedronGeometry(1,6),attr=topology.attributes.position;
 const vertices=[],faces=[],indices=new Map(),edges=new Map();
 function vertex(i){
  const d=new V().fromBufferAttribute(attr,i).normalize();
  const key=d.toArray().map(v=>Math.round(v*1e5)).join(',');
  if(!indices.has(key))indices.set(key,vertices.push(outer(d))-1);
  return indices.get(key)
 }
 for(let i=0;i<attr.count;i+=3){
  const ids=[vertex(i),vertex(i+1),vertex(i+2)];
  const tri=new THREE.Triangle(...ids.map(j=>vertices[j]));
  const face={tri,center:tri.getMidpoint(new V()),area:tri.getArea(),index:faces.length};
  faces.push(face);
  ids.forEach((a,k)=>{
   const b=ids[(k+1)%3],key=min(a,b)*attr.count+max(a,b);
   if(!edges.has(key))edges.set(key,{a,b,left:face.index});
   else edges.get(key).right=face.index
  })
 }
 topology.dispose();
 // Start with Fibonacci directions. Relax against actual triangle areas and
 // project each centroid back onto the mesh, including the final panel sites.
 function closest(p){
  const q=new V(),best=new V();let dist=Infinity;
  for(const {tri} of faces){
   tri.closestPointToPoint(p,q);
   const d=p.distanceToSquared(q);
   if(d<dist){dist=d;best.copy(q)}
  }
  return best
 }
 const sites=Array.from({length:count},(_,i)=>{
  const y=1-2*(i+.5)/count,a=i*2.3999632,k=sqrt(1-y*y);
  return closest(outer(new V(k*sin(a),y,k*cos(a))))
 });
 for(let step=0;step<5;step++){
  const sums=sites.map(()=>new V()),weights=sites.map(()=>0);
  for(const {center,area} of faces){
   let winner=0,best=Infinity;
   for(let i=0;i<count;i++){
    const d=center.distanceToSquared(sites[i]);
    if(d<best){best=d;winner=i}
   }
   sums[winner].addScaledVector(center,area);weights[winner]+=area
  }
  for(let i=0;i<count;i++)if(weights[i])sites[i]=closest(sums[i].divideScalar(weights[i]))
 }
 const panel=new V(.24,.69,.65);
 const slots=sites.map((p,i)=>i).sort((a,b)=>sites[a].distanceToSquared(panel)-sites[b].distanceToSquared(panel));
 const closeUps=new Map();
 for(const y of [.55,.88])for(const x of [-.14,.23,.6]){
  const goal=closest(new V(x,y,1.06));
  const i=slots.slice(0,6-closeUps.size).sort((a,b)=>goal.distanceToSquared(sites[a])-goal.distanceToSquared(sites[b]))[0];
  closeUps.set(i,goal);slots.splice(slots.indexOf(i),1)
 }
 return {hits,radius,vertices,faces,edges:[...edges.values()],sites,closeUps}
}
function capture({dot,draw,rand},focus){
 const rig=washerRig??=captureRig();
 const origin=[0,-.03,0],size=.82;
 const local=p=>shifted(rot(p,-.31,.13),origin,size);
 const cam=p=>shifted(rot(p,.08,.2),origin,1.22);
 const mesh=rig.vertices.map(v=>local(v.toArray()));
 const faces=rig.faces.map(({tri})=>{
  const t=new THREE.Triangle(...[tri.a,tri.b,tri.c].map(v=>new THREE.Vector3(...local(v.toArray()))));
  return {p:t.a,n:t.getNormal(new THREE.Vector3())}
 });
 const hits=rig.hits.map(({origin,point})=>({start:local(origin.toArray()),p:local(point.toArray())}));
 const n=rig.sites.length;
 const sites=rig.sites.map((v,i)=>{
  const hit=rig.hits.reduce((best,h)=>v.distanceToSquared(h.point)<v.distanceToSquared(best.point)?h:best);
  const end=rig.closeUps.get(i);
  return {p:local(v.toArray()),target:local(hit.point.toArray()),end:end&&local(end.toArray())}
 });
 // Pair each old latitude band with the nearest remaining longitudes.
 const remaining=focus?sites.slice():[];
 for(let j=0;remaining.length;j++){
  const a=PI*(j+.5)/(n/8);
  remaining.sort((a,b)=>b.p[1]-a.p[1]);
  const row=remaining.splice(0,8);
  for(let k=0;k<8;k++){
   const angle=k*PI/4+.23;
   const old=cam([sin(a)*sin(angle),cos(a),sin(a)*cos(angle)]);
   const dist=({p})=>hypot(...p.map((v,i)=>v-old[i]));
   row.sort((a,b)=>dist(a)-dist(b));row.shift().old=old
  }
 }
 const eye=sites.reduce((a,b)=>b.p[2]>a.p[2]?b:a).p;
 const axis=origin.map((v,i)=>v-eye[i]),length=hypot(...axis);
 function pixel(p){
  const depth=((p[0]-eye[0])*axis[0]+(p[1]-eye[1])*axis[1]+(p[2]-eye[2])*axis[2])/length;
  return lerp(eye,p,.138/max(.138,depth))
 }
 const machine=Studio.sample('washer',19200);
 for(let i=0;i<machine.light.length;i++){
  const [x,y,z]=machine.xyz.subarray(i*3,i*3+3),control=y>.54&&y<.82&&z>.6&&x>-.17;
  const target=local([x,y,z]),hidden=machine.hidden[i]?.07:1;
  const sparse=focus?control?.28:1:rand()<(machine.light[i]>.35?.56:.129)?1:0;
  const from=focus||sparse?target:pixel(target);
  dot(from,control?2:machine.shades[i],machine.light[i]+.05,target,sparse*hidden,hidden,
   focus&&control?.78:sparse?0:.61+rand()*.19,0,control&&focus?1:0)
 }
 const panel=local([.27,.69,.66]);
 const allEdges=rig.edges.map(({a,b})=>[mesh[a],mesh[b]]);
 draw((pen,q,slide,flash,eyeZ,eyeX,eyeY)=>{
  const {line:stroke,fill:paint}=pen;
  const view=new THREE.Vector3(eyeX,eyeY,eyeZ),dir=view.clone().normalize();
  const depth=p=>dir.x*(p[0]-origin[0])+dir.y*(p[1]-origin[1])+dir.z*p[2];
  const grid=1-smooth(q/.115),ray=smooth(q/.12)*(1-smooth((q-.24)/.14));
  const grow=smooth((q-.18)/.2),balls=grow*(1-smooth((q-.48)/.14));
  const shell=smooth((q-.4)/.2),placed=smooth((q-.59)/.15),detail=smooth((q-.77)/.21);
  const color=q<.87?red:flash>.09?green:blue;
  if(focus&&grid){
   for(let j=0;j<n/8;j++){
    const a=PI*(j+.5)/(n/8);
    const ring=b=>cam([sin(a)*sin(b),cos(a),sin(a)*cos(b)]);
    stroke(path(64,t=>ring(t*T)),grey,.39*grid,.72);
    if(j<4)stroke(path(64,t=>cam([sin(t*T)*sin(j*PI/4+.23),cos(t*T),sin(t*T)*cos(j*PI/4+.23)])),grey,.3*grid,.72);
   }
  }
  // Draw view-facing circular silhouettes, so rotating does not flatten the balls.
  if(ray||balls){
   const u=new THREE.Vector3(0,1,0).cross(dir).normalize(),v=dir.clone().cross(u);
   const ring=path(24,t=>u.clone().multiplyScalar(cos(t*T)).addScaledVector(v,sin(t*T)).toArray());
   for(const {start,p} of hits){
    if(depth(p)<-.04)continue;
    const facing=depth(start)>depth(p)+.05;
    if(ray&&facing)stroke([start,lerp(start,p,smooth(q/.145))],blue,ray*.67,1);
    if(balls){
     const rim=ring.map(d=>shifted(d,p,size*rig.radius*grow));
     paint(rim,blue,.043*balls);stroke(rim,blue,(facing?.36:.16)*balls,.85)
    }
    paint(ring.map(d=>shifted(d,p,.025)),blue,max(balls,ray*smooth((q-.08)/.06)))
   }
  }
  if(shell){
   const front=faces.map(({p,n})=>view.dot(n)>p.dot(n));
   const outline=[],wire=[];
   rig.edges.forEach(({left,right},i)=>{
    if(front[left]!==front[right])outline.push(allEdges[i]);
    else if(front[left])wire.push(allEdges[i])
   });
   pen.segments(wire,blue,shell*(.245-.162*placed),.72);
   pen.segments(outline,blue,shell*(.84-.28*placed),1.35)
  }
  const reposition=smooth((q-.46)/.29);
  for(const {p,target,end,old} of sites){
   const close=focus&&end,highlight=close?detail:!focus&&eye===p?1:0;
   const pos=close&&detail?lerp(p,end,detail):focus?lerp(old,p,reposition):p;
   const aim=close&&detail?lerp(target,panel,detail):focus?lerp(origin,target,reposition):target;
   if(close)stroke([pos,aim],color,detail*.65,.95);
   lens(pen,pos,aim,.059+.01*highlight,highlight>.5?blue:navy,(.13+.87*(grid+placed))*(depth(pos)<0?.28:.84))
  }
  const inset=pen.inset(),{line,label,fill}=inset;
  const stage=q<.07?'':q<.25?'광선 교차점|Ray hits':q<.46?'교차점마다 구 생성|Spheres at hits':
   q<.63?'겹친 구의 외곽면|Outer mesh':q<.79?'메시 위 균등 배치|Uniform on mesh':'';
  if(!focus){
   label([1.25,.81,0],'3ds Max  ·  V-Ray',navy);
   // Cross-section of three adjacent hits. Keep the construction readable
   // after the big spheres fade off the appliance.
   const arc=.305,centers=[.91,1.25,1.59],base=.009;
   const rim=x=>base+sqrt(arc**2-min(...centers.map(c=>(x-c)**2)));
   line([[.65,base],[1.85,base]],navy,.55,1.7);
   for(const x of centers){
    const h=base+.59;
    line([[x,h],[x,base]],blue,.77-.55*grow,1,true);
    line([[x-.04,.107],[x,.041],[x+.04,.107]],blue,.85-.65*grow,1);
    fill(ellipse(x,base,0,.029),blue,1);
    const ball=ellipse(x,base,0,arc*grow);
    fill(ball,blue,.065*grow);line(ball,blue,.4*grow,.8)
   }
   line(path(68,t=>{const x=.68+1.14*t;return [x,rim(x)]}),blue,shell,1.7);
   for(const x of centers)lens(inset,[x,rim(x),0],[x,base,.25],.088,navy,placed);
   label([1.25,-.56,0],stage||(q<.07?'광선 교차점|Ray hits':'외곽면 균등 배치|Uniform on mesh'),blue);
   label([1.25,-.79,0],q<.25?'Sparse rays':q<.46?'Sphere union':q<.63?'Outer mesh':'Fibonacci',navy,.74,10.5);
   if(placed){
    for(const [x,y] of [[-.61,-.86],[.61,-.86],[.61,.83],[-.61,.83]])
     stroke([eye,local([x,y,.616])],blue,placed*(.2+.38*sin(PI*detail)),.9,true);
    if(detail<1)stroke(rect(0,0,.616,1.22,1.7).map(local).map(pixel),blue,placed*(1-detail),1.2)
   }
   return
  }
  label([1.25,-.76,.45],stage||(q<.07?'위도·경도 배치|Latitude grid':'조작부 집중|Panel focus'),blue);
  label([1.25,-.98,.45],'카메라 '+n+'대 · 예시|'+n+' cameras · example',navy,.8,10.5);
  // Enlarged sample of the display and its keys, anchored to the same panel.
  pen.link(panel,[.73,.13],color);
  const face=rect(1.25,-.15,.45,1.04,.69);
  fill(face,'#f9fbff',.96);line(face,grey,.64);
  label([1.25,.36,.45],'조작부 확대|Control panel',navy);
  const digits=['111101101101111','001001001001001','111001111100111','111001111001111'];
  for(const [j,d] of [1,2,3,0].entries())for(let i=0;i<15;i++){
   if(digits[d][i]==='0')continue;
   const a=1.25+(j-1.5)*.18+(i%3-1)*.042+(j<2?-.03:.03),b=.07-.047*Math.floor(i/3);
   const h=1-detail;
   fill(rect(a+h*.045*sin(i*8+j),b+h*.04*cos(i),.45,.035+.023*h,.036+.023*h),color,1-.63*h)
  }
  for(const b of [-.003,-.075])fill(ellipse(1.25,b,.45,.015),color,1);
  for(let j=0;j<4;j++)line(ellipse(.94+j*.205,-.32,.45,.057),color,.42+.58*detail,1.3)
 })
}

function household({block,oval,tube,dot,edge,draw,section,motion}){
 // Both examples generate a room. The second keeps purchases separate from
 // interests sampled for a fictional resident. Neither room depicts a home scan.
 const room=p=>shifted(rot(p,-.38,.35),[0,.015,0],.795);
 const surface=(p,c,l)=>dot(room(p),c,l);
 const box=(p,d,n,c=0)=>block(p,d,n,c,surface);
 const rod=(a,b,r,n,c=1)=>tube(a,b,r,r,n,c,surface);
 const border=(a,b,n=144,c=4)=>edge(room(a),room(b),n,c);
 const floor=-.79;
 for(const sign of [-1,1]){
  border([-1.22,floor,sign],[1.22,floor,sign]);
  border([1.22*sign,floor,-1],[1.22*sign,floor,1])
 }
 for(const x of [-1.22,1.22])border([x,floor,-1],[x,.99,-1]);
 border([-1.22,floor,1],[-1.22,.99,1]);
 border([-1.22,.99,-1],[1.22,.99,-1]);
 border([-1.22,.99,-1],[-1.22,.99,1]);
 box([0,floor-.024,0],[2.44,.048,2],2100,5);
 box([0,.1,-1],[2.44,1.78,.016],1500,5);
 box([-1.22,.1,0],[.016,1.78,2],1090,5);
 // Block-themed prompt example. Keep a common floor, walls and window.
 for(const y of [.12,.46,.8])border([-1.21,y,-.05],[-1.21,y,.81],100);
 for(const z of [-.05,.38,.81])border([-1.21,.12,z],[-1.21,.8,z],80);
 section(1);
 box([-.213,-.6,-.495],[1.796,.32,.789],1650,4);
 box([-.213,-.124,-.822],[1.8,.72,.205],1930,3);
 for(const x of [-.708,-.21,.288]){
  box([x,-.32,-.408],[.482,.245,.589],835,3);
  box([x,-.031,-.677],[.46,.48,.21],680,3)
 }
 for(const x of [-1.044,.633])box([x,-.265,-.463],[.19,.518,.766],830,2);
 // Pixelated landscape above the sofa and a stepped potted plant.
 box([-.215,.61,-.962],[1.24,.565,.065],845,4);
 for(let i=0;i<8;i++){
  const h=[.09,.16,.31,.235,.16,.235,.39,.31][i];
  box([-.74+i*.15,.347+h/2,-.92],[.15,h,.034],117,2)
 }
 box([.09,.728,-.912],[.13,.13,.027],162,1);
 box([.938,-.553,-.631],[.338,.466,.366],703,4);
 box([.943,-.114,-.63],[.085,.485,.082],220,1);
 for(const [x,y,z] of [[.94,.18,-.636],[.78,.067,-.671],[1.064,.057,-.517],[.94,.376,-.626]])
  box([x,y,z],[.227,.212,.236],358,3);
 box([-.19,-.744,.498],[1.837,.03,.914],1140,3);
 for(const x of [-.652,.23])for(const z of [.265,.703])box([x,-.566,z],[.099,.336,.1],163,1);
 box([-.209,-.362,.487],[1.124,.105,.648],1210,0);
 box([-.421,-.273,.477],[.356,.069,.242],302,1);
 box([.023,-.209,.487],[.137,.187,.146],232,2);

 // Purchases determine the appliances, independent of the sampled hobby.
 section(2);
 const sx=-.738,wx=.134;
 for(const side of [-1,1]){
  box([sx+side*.357,.057,-.59],[.054,1.691,.748],877);
  box([sx,.057+side*.817,-.59],[.748,.052,.75],496)
 }
 box([sx,.065,-.95],[.692,1.513,.032],643,5);
 box([sx,-.65,-.565],[.687,.265,.67],740,4);
 for(let i=0;i<3;i++)border([sx-.246,-.574-i*.045,-.225],[sx+.246,-.574-i*.045,-.225],68,1);
 block([0,0,.34],[.04,1.655,.707],970,0,(p,c,l)=>surface(shifted(rot(p,-.19),[sx-.361,.05,-.224]),c,l));
 rod([sx-.33,.76,-.39],[sx+.33,.76,-.39],.016,169);
 // Athletic shirt on its hanger.
 box([sx,.038,-.389],[.396,.824,.084],1217,3);
 for(const side of [-1,1])box([sx+side*.243,.335,-.389],[.133,.237,.084],276,3);
 box([wx,-.249,-.558],[.878,1.081,.771],3027);
 box([wx+.174,.156,-.145],[.384,.114,.037],357,1);
 rod([wx-.224,.155,-.166],[wx-.224,.155,-.088],.077,190);
 rod([wx,-.345,-.18],[wx,-.345,-.066],.338,1130);
 oval([wx,-.345,-.106],[.282,.282,.051],1046,4,surface);
 for(const y of [.48,.814])box([.372,y,-.808],[1.438,.046,.321],530,4);
 for(let i=0;i<3;i++)box([.105,.548+i*.082,-.797],[.478,.075,.258],212,i===1?3:0);
 for(const x of [.762,.992])rod([x,.507,-.769],[x,.718,-.769],.077,140,0);

 // These props are an example of how a preference can affect the scene.
 section(3);
 box([.078,-.758,.571],[1.733,.045,.667],1710,3);
 rod([.913,-.658,.571],[.913,-.658,.91],.098,309,2);
 rod([.913,-.658,.567],[.913,-.658,.236],.098,309,2);
 for(const x of [-.47,.05]){
  const p=(a,b)=>[x+a*.84-b*.54,-.632,.57+a*.54+b*.84];
  rod(p(-.21,0),p(.21,0),.031,199);
  for(const side of [-1,1])rod(p(side*.122,0),p(side*.218,0),.112,431)
 }
 // A second mat and a water bottle beside the washer.
 rod([.937,floor,-.659],[.937,.18,-.659],.164,928,3);
 rod([.907,floor,-.175],[.907,-.397,-.175],.094,441,4);
 rod([.907,-.397,-.175],[.907,-.337,-.175],.061,118,2);
 function phases(q){
  return [1,1-smooth(q/.36),smooth((q-.27)/.41),smooth((q-.64)/.34)]
 }
 motion((q,slide,xyz,parts,opacity,src)=>{
  const amount=phases(q);
  for(let i=0;i<parts.length;i++)if(parts[i]){
   const f=amount[parts[i]];
   opacity[i]=f;xyz[i*3+1]=src[i*3+1]+(1-f)*.244
  }
 });
 draw((pen,q)=>{
  const {line}=pen, {label,line:rule}=pen.inset(-.81);
  const [,plain,appliances,fitness]=phases(q);
  const x=-1.245;
  const txt=(y,text,c,a,size=11.6)=>label([x,y],text,c,a,size);
  const prompt=1-smooth(q/.144),input=smooth((q-.145)/.15),sample=smooth((q-.29)/.31);
  txt(.49,'프롬프트|Prompt',blue,prompt,11);
  txt(.191,'“블록 테마 거실”|“Block-style lounge”',navy,prompt,12);
  txt(-.46,'공간 생성 에이전트|Scene agent',navy,.85*prompt,10.7);
  txt(.822,'구매 정보 · 예시|Purchase example',blue,input,10.9);
  txt(.554,'세탁기 · 스타일러|Washer · Styler',navy,input);
  txt(.294,'서초구 · 40대 여성|Seocho · Woman, 40s',navy,input,10.7);
  const arrow=(y,h,o)=>{
   rule([[x,y],[x,y-h]],grey,o,1.2);
   rule([[x-.06,y-h+.065],[x,y-h],[x+.06,y-h+.065]],grey,o,1.2)
  };
  arrow(.025,.271,prompt);
  arrow(.134,.197,input);
  txt(-.228,'Nemotron',navy,.82*sample,10.6);
  arrow(-.364,.178,sample);
  txt(-.709,'가상 페르소나|Synthetic persona',blue,sample,10.85);
  txt(-.964,'운동이 취미|Fitness enthusiast',navy,sample,11.75);
  const outline=(x,y,z,w,h,alpha,c=navy)=>line(rect(x,y,z,w,h).map(room),c,alpha,.88);
  if(plain){
   for(const x of [-.708,-.21,.288]){
    outline(x,-.024,-.57,.457,.48,.73*plain,blue);
    line([[x-.233,-.19,-.57],[x-.233,-.19,-.12],[x+.233,-.19,-.12],[x+.233,-.19,-.57]].map(room),blue,.78*plain,.91)
   }
   for(const x of [-1.044,.633])outline(x,-.265,-.078,.19,.518,.85*plain);
   outline(-.215,.61,-.922,1.24,.565,.75*plain);
   line([[-.771,-.302,.163],[.353,-.302,.163],[.353,-.302,.811],[-.771,-.302,.811],[-.771,-.302,.163]].map(room),navy,.89*plain,1.14)
  }
  outline(sx,.057,-.207,.75,1.682,.76*appliances);
  outline(wx,-.249,-.169,.873,1.074,.73*appliances);
  const circle=(r,x,y,z)=>ellipse(x,y,z,r).map(room);
  line(circle(.333,wx,-.345,-.059),navy,appliances,.99);
  line(circle(.263,wx,-.345,-.054),blue,appliances,.94);
  line([[sx,.75,-.39],[sx,.63,-.39],[sx-.291,.43,-.39],[sx+.291,.43,-.39],[sx,.63,-.39]].map(room),navy,appliances,1.1);
  line([[sx-.067,.469,-.314],[sx-.299,.416,-.314],[sx-.327,.218,-.314],[sx-.198,.218,-.314],
   [sx-.198,-.364,-.314],[sx+.198,-.364,-.314],[sx+.198,.218,-.314],[sx+.327,.218,-.314],
   [sx+.299,.416,-.314],[sx+.067,.469,-.314],[sx,.407,-.314],[sx-.067,.469,-.314]].map(room),blue,appliances,1.04);
  line([[-.785,-.727,.239],[.86,-.727,.239],[.86,-.727,.907],[-.785,-.727,.907],[-.785,-.727,.239]].map(room),blue,fitness,1.16);
  line(circle(.096,.913,-.658,.918),blue,fitness,1.12);
  line(path(32,u=>room([.937+.164*cos(T*u),.18,-.659+.164*sin(T*u)])),blue,fitness,1.08)
 })
}
function parallax({block,oval,tube,dot,section,draw,motion}){
 const h=.39;
 for(const s of [-1,1]){
  block([0,h+s*.79,0],[2.83,.044,.087],1080,1);
  block([s*1.39,h,0],[.044,1.58,.087],630,1);
  block([s*1.33,1.265,0],[.16,.16,.14],410,1);
  oval([s*1.33,1.27,.08],[.03,.03,.015],60,2)
 }
 section(1);
 const v=Studio.sample('cleaner',8750);
 for(let i=0;i<v.light.length;i++){
  const [x,y,z]=v.xyz.subarray(i*3,i*3+3);
  dot([x*1.01,y+h+.03,z],v.shades[i],v.light[i],undefined,v.hidden[i]?.15:1)
 }
 // Two observers face the screen. The centre silhouette is a stationary reference.
 for(const k of [2,3]){
  section(k);
  const body=(p,c,l)=>dot(p,k===2?0:2,l,undefined,k===2?.49:1);
  oval([0,-.75,.53],[.142,.181,.147],1040,0,body);
  for(const s of [-1,1])oval([s*.138,-.765,.53],[.025,.045,.027],100,0,body);
  tube([0,-.99,.53],[0,-.83,.53],.087,.071,380,0,body);
  oval([0,-1.064,.53],[.301,.115,.148],1130,0,body)
 }
 motion((q,x,xyz,parts)=>{
  for(let i=0,j=0;i<parts.length;i++,j+=3){
   if(parts[i]===3)xyz[j]+=x*1.24;
   if(parts[i]!==1)continue;
   const k=1.9/(1.9-xyz[j+2]);
   xyz[j]=xyz[j]*k+(1-k)*x*q*1.24;xyz[j+1]=h+(xyz[j+1]-h)*k;xyz[j+2]=0
  }
 });
 draw(({line,label},q,x)=>{
  const left=x*1.24,front=[left,-.609,.54],back=left*.41*q;
  for(const s of [-1,1]){
   line([[s*1.33,1.265,0],front],blue,.14+.18*q,.92,true);
   for(const y of [-1,1])line([[s*1.37,h+.77*y,0],[s*.88+back,h+.49*y,0]],grey,.65);
   line([[s*1.37,-.36,0],[0,-.61,.53]],grey,.52,1,true)
  }
  line(rect(back,h,0,1.76,.98),grey,.62);
  // Dashed centre projection stays in place as the live image slides sideways.
  const ref=q*smooth((abs(x)-.22)*2);
  line(rect(0,h,0,.173,1.032),grey,ref,.96,true);
  line(ellipse(0,h+.23,0,.083),grey,ref,.96,true);
  line([front,[back,h,.02]],blue,.26+.46*q,1.2,true);
  label([0,-1.043,.78],'정면|Front',navy,smooth((abs(x)-.3)*6),10);
  label([left,-1.07,.78],'관람자|Viewer',blue,1,10)
 })
}
function mobileAR({block,oval,dot,edge,tube,draw,section,tilt,occlusion}){
 // One low console in world space, seen directly and through the phone camera.
 const deck=-.292,zFront=-.46,zBack=-1.07;
 const z=.38,cy=.116,half=1.07,top=.545,corner=.101;
 const screen=([x,y,d])=>{
  const f=1.24/(1.24-d);
  return [x*f,cy+(y-cy)*f,z+.044]
 };
 function furniture(p,c,l){
  section(5);dot(p,c,l,p,.68);
  const uv=screen(p);
  if(abs(uv[0])<1.018&&abs(uv[1]-cy)<.493){
   section(6);dot(uv,c,l,uv,.47)
  }
 }
 block([0,deck-.035,-.765],[3.66,.07,.61],1580,4,furniture);
 for(const side of [-1,1]){
  block([side*.895,deck-.233,-.768],[1.764,.32,.555],1260,0,furniture);
  block([side*.168,deck-.145,-.474],[.207,.023,.03],155,1,furniture);
  for(const d of [-.54,-.98])tube([side*1.54,deck-.39,d],[side*1.59,-.91,d],.044,.032,180,1,furniture)
 }
 // Books stay fixed beside the TV in both the direct and camera views.
 for(let i=0;i<3;i++)block([-1.11+.011*i,deck+.022+.046*i,-.72],[.323-.027*i,.043,.235],156,i===1?2:4,furniture);
 section(5);
 for(let j=0;j<4;j++)edge([-1.88,-.91,-1+j*.45],[1.88,-.91,-1+j*.45],165,4);
 for(let i=0;i<7;i++)edge([i*.6-1.8,-.91,-1],[i*.6-1.8,-.91,1],84,4);
 tilt(-.06,.046);
 // Landscape phone. Round both the display glass and the aluminium rim.
 function rim(u,inset,depth){
  const a=half-inset,b=top-inset,r=corner-inset;
  const x=a-r,y=b-r,arc=PI*r/2,perimeter=4*(x+y+arc);
  let s=u*perimeter;
  for(let k=0;k<4;k++){
   const ang=k*PI/2,dx=cos(ang),dy=sin(ang),len=2*(k%2?x:y);
   const A=k%2?y:x,B=k%2?x:y;
   if(s<=len)return [dx*(A+r)-dy*(s-B),cy+dy*(A+r)+dx*(s-B),depth];
   s-=len;
   if(s<arc)return [dx*A-dy*B+r*cos(ang+s/r),cy+dy*A+dx*B+r*sin(ang+s/r),depth];
   s-=arc
  }
  return [a,cy-y,depth]
 }
 section(3);
 for(let i=0;i<3850;i++){
  const u=i/3850,v=(i*.618034)%1;
  dot(i%2?rim(u,v*.047,z+.049):rim(u,0,z+.098*(v-.5)),1,-.04)
 }
 // Sweep a tapered elliptical section through wrist, thenar pad and curled fingers.
 // Palms stay outside the glass. Only the thumbs touch its front.
 function sweep(s,knots,n,shade,opacity=1,sectionIndex=0){
  const curve=new THREE.CatmullRomCurve3(knots.map(([x,y,z])=>new THREE.Vector3(s*x,y,z)));
  const V=THREE.Vector3,normal=new V(0,0,1),binormal=new V(),tangent=new V(),center=new V();
  for(let j=0;j<55;j++){
   const t=j/54,w=t*(knots.length-1),k=min(knots.length-2,Math.floor(w));
   const a=knots[k],b=knots[k+1],rx=mix(a[3],b[3],w-k),rz=mix(a[4],b[4],w-k);
   curve.getPoint(t,center);curve.getTangent(t,tangent);
   binormal.crossVectors(tangent,normal).normalize();normal.crossVectors(binormal,tangent).normalize();
   for(let i=0;i<n;i++){
    const theta=T*(i+j*.38197)/n;
    const p=center.clone().addScaledVector(binormal,rx*cos(theta)).addScaledVector(normal,rz*sin(theta));
    if(sectionIndex===4&&s<0)p.y+=.069*smooth((p.y+.46)/.41);
    const density=opacity*(1-.87*smooth((-p.y-.81)/.31));
    dot(p.toArray(),shade,.21*cos(theta)-.14*sin(theta),undefined,density)
   }
  }
 }
 for(const s of [-1,1]){
  // Latched fingers lie against the rear glass. Centre the wrists below each grip.
  section(1);
  for(let i=1;i<4;i++){
   const y=.555-i*.175,tip=.63+i*.052;
   sweep(s,[[1.208,y-.114,.253,.078,.069],[1.14,y,.227,.071,.071],
    [1.008,y+.024,.245,.068,.067],[tip+.074,y+.018,.263,.06,.056],
    [tip,y+.016,.28,.051,.046],[tip-.042,y+.012,.277,.009,.013]],6,4,.9)
  }
  // The first knuckle cups the top corner, with the index tip resting along the back.
  sweep(s,[[1.18,.273,.252,.082,.076],[1.156,.451,.255,.078,.076],
   [1.088,.582,.271,.08,.073],[.985,.651,.274,.071,.065],
   [.845,.638,.273,.064,.056],[.747,.59,.272,.055,.053],
   [.698,.564,.272,.011,.013]],12,4,.91);
  section(0);
  sweep(s,[[1.47,-1.082,.65,.167,.146],[1.386,-.776,.553,.148,.14],
    [1.303,-.561,.448,.152,.15],[1.255,-.361,.355,.197,.186],
    [1.238,-.168,.321,.176,.174],[1.234,.061,.298,.15,.14],
    [1.19,.256,.273,.12,.126],[1.167,.374,.258,.095,.09],
    [1.158,.437,.255,.068,.067]],32,4,.89);
  // Thumb narrows towards the distal joint and ends in a rounded pad.
  section(4);
  sweep(s,[[1.287,-.472,.45,.12,.115],[1.22,-.343,.483,.145,.109],
   [1.147,-.217,.527,.13,.09],[1.075,-.099,.534,.106,.085],
   [1.007,.015,.517,.089,.076],[.951,.111,.507,.081,.065],
   [.93,.15,.507,.061,.052],[.919,.176,.508,.031,.031],
   [.916,.183,.508,.007,.009]],23,0,1,4)
 }
 // Project the TV and its feet through the same lens as the console.
 const tvZ=-.735,footZ=-.639,tvBottom=deck+.112,tvY=tvBottom+.45;
 const virtual=(p,c,l)=>{const a=screen(p);dot(a,c,l,a,0,1)};
 section(2);
 block([0,tvY,tvZ],[1.60,.9,.028],3380,2,virtual);
 for(const x of [-.603,.603])tube([x,tvBottom,tvZ],[x*1.155,deck,footZ],.022,.024,162,1,virtual);
 // Intersect sight lines with the handset so rear fingertips cannot show
 // through the display. The virtual TV disappears when viewing the back.
 function thumbClear(x,y,depth,ex,ey,ez){
  if(ez<.62)return 1;
  const t=(.52-depth)/(ez-depth),u=x+t*(ex-x),v=y+t*(ey-y)-(u<0?.069:0);
  const a=sat((abs(u)-.942)*2.25+(.128-v)*3.24);
  const dist=hypot(abs(u)-(.942+.202*a),v-(.128-.345*a));
  return smooth((dist-.074-.039*a)/.023)
 }
 occlusion((part,x,y,depth,ex,ey,ez)=>{
  if(part===2||part===6)return smooth((ez-z)*.7);
  if(part===3&&ez>z)return thumbClear(x,y,depth,ex,ey,ez);
  if(!(((part===1||part===5)&&ez>z&&depth<z)||(part===4&&ez<z&&depth>z)))return 1;
  const t=(z-depth)/(ez-depth);
  const dx=max(0,abs(mix(x,ex,t))-half+corner),dy=max(0,abs(mix(y,ey,t)-cy)-top+corner);
  return smooth((hypot(dx,dy)-corner)/.024)
 });
 draw(({line,fill,label},q,slide,flash,eyeZ,eyeX,eyeY)=>{
  function outline(inset){
   let stroke=[];
   for(const p of path(260,u=>rim(u,inset,z+.049))){
    if(thumbClear(...p,eyeX,eyeY,eyeZ)>.58)stroke.push(p);
    else if(stroke.length){line(stroke,navy,.85,1.1);stroke=[]}
   }
   if(stroke.length)line(stroke,navy,.85,1.1)
  }
  outline(0);
  if(eyeZ<=z)return;
  outline(.043);
  for(const side of [-1,1]){
   const offset=side<0?.069:0;
   line(path(24,u=>{
    const a=u*T,x=.046*cos(a),y=.063*sin(a);
    return [side*(.969+x*.86-y*.51),.09+offset+x*.51+y*.86,.577]
   }),navy,.61,.92)
  }
  const A=screen([-1,deck,zBack]),B=screen([1,deck,zFront]);
  const plane=z+.046;
  const topY=B[1],frontTop=topY-.051;
  // The feed contains the same tabletop, two drawer fronts and a stack of books.
  fill(rect(0,(topY+A[1])/2,plane,1.991,A[1]-topY),'#c4d3e2',.66);
  fill(rect(0,topY-.023,plane,1.994,.046),navy,.46);
  for(const s of [-1,1]){
   const drawer=rect(s*.5,(frontTop-.36)/2,plane,.985,frontTop+.36);
   fill(drawer,'#f5f8fc',.76);line(drawer,grey,.61,.79);
  }
  for(let i=0;i<3;i++){
   const book=rect(-1.11+.011*i,deck+.022+.046*i,-.603,.323-.027*i,.043).map(screen);
   fill(book,i===1?blue:navy,.79);line(book,'#fff',.8,.75)
  }
  line([[-1.01,A[1],A[2]],[1.01,A[1],A[2]]],grey,.6,.8);
  line([[-1.01,B[1],B[2]],[1.01,B[1],B[2]]],navy,.95,1.36);
  line([[0,B[1]-.05,B[2]],[0,-.369,B[2]]],navy,.81,.87);
  for(const side of [-1,1]){
   line([[.06*side,-.263,B[2]],[.203*side,-.263,B[2]]],navy,.9,1.9);
   const foot=screen([side*.603*1.155,deck,footZ]);
   line([screen([side*.603,tvBottom,tvZ]),foot],navy,q,2);
   line([[foot[0]-.053,foot[1],foot[2]],[foot[0]+.053,foot[1],foot[2]]],navy,q,2)
  }
  const face=rect(0,tvY,tvZ,1.60,.9).map(screen);
  fill(face,blue,q*.18);line(face,navy,q,1.9);
  for(let i=0;i<4;i++)line(path(46,u=>screen([-.798+1.596*u,tvY+.18*sin(u*5+i*.31)-.035*i,tvZ])),blue,.53*q,.89);
  for(const s of [-1,1])for(const v of [-1,1]){
   const y=tvY+v*.526;
   line([[s*.83,y,tvZ],[s*.92,y,tvZ],[s*.92,y-v*.111,tvZ]].map(screen),blue,.82,1.34)
  }
  line([[-.34,-.342,z+.054],[.34,-.342,z+.054]],navy,.63,1.68);
  label([0,1.039,0],q<.5?'카메라에 비친 거실장|Console in camera view':'거실장 위에 TV 배치|TV on the console',q<.5?navy:blue)
 })
}

function optimization({dot,block,tube,oval,draw,tilt,rand},agent){
 tilt(-.28,.112);
 const x=agent?-.68:0,w=agent?1.88:2.86,h=w*9/16;
 // Same silhouette in both states. Edge samples survive the reduction.
 const frame=(p,c,l)=>dot(p,c,l,p,1,rand()<.32?1:.08);
 for(const side of [-1,1]){
  block([x+side*w/2,.1,0],[.056,h+.052,.138],1300,1,frame);
  block([x,.1+side*h/2,0],[w,.043,.138],2100,1,frame);
  const leg=[x+side*w*.33,.1-h*.5,0];
  for(const z of [-1,1])tube(leg,[x+side*w*.38,-.085-h*.5,.23*z],.024,.018,440,1)
 }
 for(let i=0;i<8500;i++){
  const u=rand(),v=rand(),a=x+w*(u-.5),b=.1+h*(v-.5),z=.021+.019*sin(14*u+5*v);
  const band=.52+.14*sin(6*u+1.32)+.12*cos(4*u);
  const k=abs(v-band);
  dot([a,b,z],k<.119?2:5,.17*cos(14*k),[a,b,.021],.69,k<.12?.97:.35)
 }
 if(agent){
  for(let j=0;j<3;j++){
   const o=[.67+.472*j,.494,.06];
   oval(o,[.183,.183,.183],1030,j?1:2,(p,c,l)=>{
    const d=(p[0]-o[0])**2+(p[1]-o[1])**2;
    dot(p,c,l+(j===1?.24:.01),p,.26,j===2&&d<.008?.05:j===1?.51:1)
   })
  }
 }
 draw(({line,label},q)=>{
  // Decimation collapses intermediate grid edges without deleting the rim.
  function triangles(nx,k,color,opacity,width){
   const ny=Math.round(nx*9/16);
   const P=(i,j)=>[x+w*(i/nx-.5),.1+h*(j/ny-.5),.07];
   for(let j=0;j<=ny;j++)line([P(0,j),P(nx,j)],color,opacity,width);
   for(let i=0;i<=nx;i++)line([P(i,0),P(i,ny)],color,opacity,width);
   for(let j=0;j<ny;j++)for(let i=0;i<nx;i++)
    line([P(i,j+((i+j)%2)),P(i+1,j+1-((i+j)%2))],color,opacity*k,width)
  }
  if(q<1)triangles(agent?16:26,.92,navy,.48*(1-q),.67);
  if(q>0)triangles(agent?4:6,.83,blue,.78*q,1);
  line(rect(x,.1,.075,w,h),navy,.89,1.42);
  if(agent){
   label([x,1,0],q<.5?'3ds Max · .max':'웹용 모델|Web model',navy);
   const hub=[.37,.06,.09];
   for(const y of [.49,-.41])line([[.21,.06,.09],hub,[.37,y,.09],[.53,y,.09]],blue,.68,1.14);
   label([1.13,.92,0],'PBR 변환|PBR conversion',blue);
   label([1.14,.16,0],'색상 · 거칠기 · 금속성|Color · Roughness · Metal',navy,1,9.4);
   label([1.13,-.84,0],'메시 단순화|Decimation',blue);
   const count=12-Math.round(q*8);
   for(let j=0;j<3;j++){
    const pt=(i,j)=>[.62+1.04*i/count,-.257-j*.118,.04];
    for(let i=0;i<count;i++)line([pt(i,j),pt(i+1,j),pt(i,j+1),pt(i,j),pt(i+1,j+1)],navy,.61,.86);
    line([pt(0,j+1),pt(count,j+1),pt(count,j)],navy,.64)
   }
   label([x,-.94,.08],q<.5?'측정|Measure':'목표 용량 확인|Check file size',blue)
  }else{
   for(let i=0;i<7;i++)line(path(54,u=>[x+w*(u-.5),.1+h*(.02+.14*sin(6*u+1.32)+.12*cos(4*u)+.015*(i-3)),.079]),blue,.67*q,1);
   label([0,1.16,0],q<.5?'촘촘한 삼각형|Dense triangles':'윤곽 유지 · 표면 무늬 보존|Same outline and surface detail',navy)
  }
 })
}
function mosaic({dot,edge,rand,draw}){
 // Two plan views: converging lenses on the left, diverging cameras in a room on the right.
 const rig=[-.98,.94],n=8;
 const polar=(cx,a,r,z=0)=>[cx+r*sin(a),r*cos(a)-.04,z];
 for(let i=0;i<2;i++){
  const cx=rig[i],radius=i?.36:.674;
  for(let j=0;j<n;j++){
   const a=T*j/n;
   for(let k=0;k<400;k++){
    const p=polar(cx,a,radius+(rand()-.5)*.1,(rand()-.5)*.131);
    const v=(rand()-.5)*.167;p[0]+=cos(a)*v;p[1]-=sin(a)*v;
    dot(p,1)
   }
  }
  for(let j=0;j<5200;j++){
   const a=T*rand(),k=i?.799+.054*sin(a*5):.214+.036*cos(3*a),d=.027*(rand()-.5);
   const p=polar(cx,a,k+d,rand()*.29-.14);
   const gap=i&&abs(cos(a*4))<.45;
   const start=gap?polar(cx,a,k-.21*rand(),p[2]):p;
   dot(start,i?2:0,0,p,gap?.3:.78,.78,0,0,gap?1:0)
  }
 }
 draw((pen,q,slide,flash)=>{
  const {fill,line,label}=pen;
  for(let i=0;i<2;i++){
   const cx=rig[i],radius=i?.36:.674;
   label([cx,1.057,0],i?'바깥쪽 · 적은 중첩|Outward · low overlap':'안쪽 · 넓은 중첩|Inward · high overlap');
   for(let j=0;j<n;j++){
    const a=T*j/n,P=polar(cx,a,radius),target=polar(cx,a,i?.81:0);
    const dir=i?1:-1,length=i?.46:.84;
    const end=s=>[P[0]+dir*length*sin(a)+s*length*.82*cos(a),P[1]+dir*length*cos(a)-s*length*.82*sin(a),0];
    const hit=i&&(j===0||j===1);
    const color=hit&&q>.5?flash>.12?green:blue:i?grey:blue;
    fill([P,end(1),end(-1)],color,i?.108+(hit?.11*q:0):.064);
    line([end(-1),P,end(1)],color,i?.62:.44,.89);
    lens(pen,P,target,.089,hit&&q>.5?blue:navy)
   }
   if(i){
    const v=polar(cx,PI/8,.838,.084),c=q<.5?red:flash>.14?green:blue;
    for(let j=0;j<2;j++)line([polar(cx,j*T/n,radius,.084),v],c,.9,1.45);
    line(ellipse(...v,.064),c,1,1.5);
    label([cx,-1.092,0],q<.5?'불확실한 깊이|Uncertain depth':'보이는 시점만 비교|Only visible views',c)
   }else label([cx,-1.092,0],'공통 피사체|Shared subject',grey)
  }
 })
}

function cloth({oval,dot,tilt,draw,motion}){
 tilt(-.36,.27);
 const radius=.633,cy=-.26;
 oval([0,cy,0],[radius,radius,radius],4850,0);
 // Follow a meridian for a quarter circumference. Beyond contact, extra
 // material hangs in radial pleats. The hem arrives later than the centre.
 const grid=120;
 function drape(u,v){
  const x=2.38*u,z=2.38*v,d=hypot(x,z),a=Math.atan2(z,x);
  const angle=min(1.325,d/radius),free=max(0,d-angle*radius);
  const ripple=cos(a*12+.7*sin(4*a)+free*.82);
  const r=(radius+.014)*sin(angle)+free*(.298+.23*ripple);
  return [r*cos(a),cy+(radius+.014)*cos(angle)-free*(.93+.064*ripple),r*sin(a)]
 }
 for(let i=0;i<grid;i++)for(let j=0;j<grid;j++){
  const u=i/(grid-1)-.5,v=j/(grid-1)-.5,p=drape(u,v);
  const hem=max(abs(u),abs(v))>.48;
  dot([u*2.38,.768,v*2.38],hem||i%12===0||j%12===0?2:3,.28*sin(13*Math.atan2(v,u)),p,1,1,.27*hypot(u,v),.06)
 }
 motion((q,slide,xyz,parts)=>{
  // Enforce nonpenetration throughout the fall, including the reverse animation.
  for(let i=0;i<xyz.length;i+=3){
   const y=xyz[i+1]-cy;
   if(y<0)continue;
   const h=(radius+.011)**2-xyz[i]**2-xyz[i+2]**2;
   if(h>y*y)xyz[i+1]=cy+sqrt(h)
  }
 });
 draw(({line},q)=>{
  for(let j=0;j<2;j++)for(let i=0;i<=10;i++){
   const v=i/10-.5;
   const pts=path(64,k=>{
    const [x,z]=j?[v,k-.5]:[k-.5,v],d=.27*hypot(x,z),s=smooth((q-d)/(1-d));
    const p=lerp([2.38*x,.768,2.38*z],drape(x,z),s);p[1]+=.24*s*(1-s);
    if(p[1]>cy)p[1]=max(p[1],cy+sqrt(max(0,(radius+.011)**2-p[0]**2-p[2]**2)));
    return p
   });
   line(pts,blue,i%10?.18:.74,i%10?.69:1.23)
  }
 })
}
// Three poses share the same pattern coordinates. Close the seams before
// gravity pulls the loose fabric down. The small rebound vanishes at rest.
function garmentPhase(q){
 const sew=smooth(q/.47);
 const fall=sat((q-.47)/.53),drop=smooth(fall*1.38)+.092*sin(PI*fall*2.5)*sin(PI*fall)**2;
 return [1-sew,sew-drop,drop]
}
function garment({oval,tube,draw,dot,tilt}){
 tilt(-.245,.065);
 // T pose. Shoulder, elbow and wrist share the sleeve's horizontal axis.
 const axis=.525;
 oval([0,.967,0],[.157,.212,.173],1010,4);
 oval([0,.927,.16],[.028,.043,.037],59,0);
 tube([0,.625,0],[0,.842,0],.108,.084,300);
 tube([0,.58,0],[0,-.21,0],.238,.193,930,5);
 oval([0,.551,0],[.34,.108,.16],440,5);
 oval([0,-.234,0],[.252,.147,.165],518,4);
 for(const s of [-1,1]){
  oval([s*.154,.95,0],[.023,.043,.029],54);
  oval([s*.306,axis,0],[.11,.102,.108],210,0);
  tube([s*.31,axis,0],[s*.745,axis,0],.093,.073,435,0);
  tube([s*.743,axis,0],[s*1.104,axis,0],.079,.045,484,4);
  oval([s*1.172,axis,.008],[.099,.037,.071],173,0);
  for(let j=0;j<4;j++)tube([s*1.22,axis,.044-.031*j],[s*(1.326-.014*(j-1)**2),axis-.008,.055-.038*j],.018,.013,42,0);
  tube([s*1.141,axis,.047],[s*1.214,axis-.019,.11],.027,.018,67,0);
  tube([s*.125,-.25,0],[s*.163,-.738,.013],.124,.088,756,1);
  tube([s*.163,-.738,.013],[s*.187,-1.136,-.021],.088,.056,572,1);
  oval([s*.187,-1.173,.029],[.086,.052,.151],228,1)
 }
 // Each half armhole runs from shoulder (v=0) to underarm (v=1).
 // Reuse those exact points on both pieces once the stitches close.
 function armhole(side,face,v,k,sleeve){
  const angle=v*PI,open=k===0,rest=k===2;
  const x=open?(sleeve?.704:.405):rest?.312:.355;
  const ry=open?.203:rest?.158:.185,rz=open?.226:rest?.167:.195;
  const y=axis+(rest?-.035:.024)+ry*cos(angle);
  return [side*(x+.021*cos(angle)),y,face*(rz*sin(angle)+(open&&!sleeve?.095:0))]
 }
 function bodice(face,u,v,k){
  const open=k===0,rest=k===2,side=u<0?-1:1,a=abs(u),phi=PI*u*.5;
  const width=open?.405:rest?.312:.355;
  const clear=open?.095:0;
  const neck=1-smooth((a-.08)/.34);
  const seam=armhole(side,face,0,k,false);
  const collar=[u*(width+.021),seam[1]+.044*(1-a)-neck*(face>0?.103:.027),face*(clear+neck*.127)];
  const pit=armhole(side,face,1,k,false);
  const chest=[sin(phi)*(width-.021),pit[1],face*(clear+cos(phi)*(open?.28:rest?.264:.307))];
  if(v<=.36){
   const f=v/.36,arc=armhole(side,face,f,k,false);
   const p=lerp(collar,chest,f);
   const edge=lerp(seam,pit,f);
   // A curved sleeve opening, with a gently rounded chest either side.
   for(let j=0;j<3;j++)p[j]+=(arc[j]-edge[j])*a*a;
   p[2]+=face*.112*(1-a*a)*sin(f*PI);
   return p
  }
  const f=(v-.36)/.64;
  const ripple=rest?f*(.016*sin(12*phi+3*f)+.009*cos(23*phi-4*f))+.014*f*f*sin(25*f+3*phi):0;
  const r=width-.021+f*.012-(rest?.039*sin(PI*f):0)+ripple;
  const hem=rest?-.327+.023*sin(5*phi)+.014*cos(8*phi):-.102;
  return [r*sin(phi),mix(pit[1],hem,f),face*(clear+cos(phi)*(open?.28:rest?.264+ripple-.033*f:.307))]
 }
 function sleeve(side,face,u,v,k){
  const root=armhole(side,face,v,k,true),theta=v*PI;
  const cuff=[side*(k===0?.99:k===1?.714:.664),axis+(k===2?-.058:.024)+(k===2?.147:.2)*cos(theta),
   face*((k===2?.146:.197)*sin(theta)+(k===0?.067*v**4:0))];
  const p=lerp(root,cuff,u);
  if(k===0)p[2]+=face*.067*v**4*(1-u);
  if(k===2){
   const wrinkle=.013*sin(14*u+2*theta)*sin(u*PI);
   p[1]+=.004*sin(PI*u)+cos(theta)*wrinkle;
   p[2]+=face*sin(theta)*wrinkle;
   p[0]+=side*.017*u*u*cos(3*theta)
  }
  return p
 }
 // The same pattern function drives the grains and the visible seam lines.
 const pieces=[];
 for(const face of [-1,1]){
  pieces.push({fn:(u,v,k)=>bodice(face,2*u-1,v,k),m:65,n:73,body:true,face});
  for(const side of [-1,1])pieces.push({fn:(u,v,k)=>sleeve(side,face,u,v,k),m:29,n:37,face})
 }
 for(const {fn,m,n,body,face} of pieces){
  for(let i=0;i<m;i++)for(let j=0;j<n;j++){
   const u=i/(m-1),v=j/(n-1);
   const seam=i===0||j===0||i===m-1||j===n-1;
   const trim=(body?v:u)>.94;
   dot(fn(u,v,0),seam?1:trim?3:2,.21*cos((body?u:v)*T)+.065*face,
    fn(u,v,2),.94,.94,0,0,0,fn(u,v,1))
  }
 }
 draw(({line},q)=>{
  const weights=garmentPhase(q);
  const point=(fn,u,v)=>{
   const a=fn(u,v,0),b=fn(u,v,1),c=fn(u,v,2);
   return a.map((x,i)=>x*weights[0]+b[i]*weights[1]+c[i]*weights[2])
  };
  for(const {fn,body,face} of pieces){
   const opacity=face===1?.89:.38;
   for(const u of [0,1])line(path(44,v=>point(fn,u,v)),navy,opacity,.93);
   for(const v of [0,1])line(path(44,u=>point(fn,u,v)),navy,opacity,1.04);
   line(path(48,r=>point(fn,body?r:.94,body?.94:r)),navy,opacity*.79,.86,true)
  }
  if(weights[0]>.01)for(const side of [-1,1]){
   for(let i=0;i<=4;i++){
    const v=i/4;
    const a=point((u,v,k)=>bodice(1,side,v*.36,k),0,v);
    const b=point((u,v,k)=>sleeve(side,1,0,v,k),0,v);
    line([a,b],blue,.9*weights[0],1.1,true);
    const y=.38+.61*v;
    line([point((u,v,k)=>bodice(1,u,v,k),side,y),point((u,v,k)=>bodice(-1,u,v,k),side,y)],blue,.75*weights[0],1,true)
   }
  }
 })
}
// Camera poses are illustrative. Reuse one stepped lens and viewfinder in the
// optical studies so that the barrel continues to indicate direction on drag.
function cameraCloud(g,start,end,r,accent=1,budget=1,from=1,to=1){
 const {dot,block,tube,oval}=g;
 function add(p,c,l){
  dot(start(p),c,l,end(p),from,to)
 }
 const n=k=>Math.ceil(k*budget);
 block([0,0,0],[2*r,1.24*r,.79*r],n(470),0,add);
 block([-.65*r,0,.35*r],[.55*r,1.27*r,.51*r],n(110),1,add);
 block([.1*r,.747*r,0],[.74*r,.28*r,.64*r],n(90),1,add);
 block([-.667*r,.672*r,.08*r],[.27*r,.116*r,.32*r],n(28),2,add);
 for(const [z,h,w,c] of [[.36,.61,.586,1],[.61,1.13,.515,0],[1.13,1.24,.541,accent]])
  tube([.11*r,0,r*z],[.11*r,0,r*h],r*w,r*w,n(175),c,add);
 oval([.11*r,0,1.25*r],[.42*r,.42*r,.042*r],n(145),2,add)
}
function poseAt(origin,yaw,pitch=0){
 return p=>shifted(rot(p,yaw,pitch),origin)
}
const correctedColor=(q,flash)=>q<.45?red:flash>.12?green:blue;

// ETRI Journal — correspondences along rows and columns are checked
// together. The stray triangulations are removed, not moved onto the house.
function arrayStudy(g){
 const {draw,dot,rand,block,edge}=g;
 const cell=(i,j)=>[-.982+i*.532,.01+j*.553,-.151*i*i-.039*j*j];
 const drift=(i,j)=>shifted([.103*sin(i+2*j),.111*cos(i*3-j),0],cell(i,j));
 for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
  const origin=cell(i,j),target=poseAt(origin,i*.28,-j*.17);
  const start=poseAt(drift(i,j),i*.28+.3*cos(i-j),-.17*j);
  cameraCloud(g,start,target,.156,!i||!j?2:1,.77)
 }
 const home=poseAt([.978,-.086,0],-.43,.17);
 const add=(p,c,l)=>dot(home(p),c,l);
 block([0,-.114,0],[1.09,.895,.817],2770,0,add);
 for(const s of [-1,1]){
  for(let j=0;j<1550;j++){
   const u=rand();add([s*.66*u,.854-.54*u,rand()-.5],2,.1*(s+1))
  }
  for(const p of [-.35,.35])block([p,-.034,s*.422],[.192,.221,.022],210,1,add)
 }
 block([0,-.327,.429],[.2,.478,.04],383,1,add);
 block([-.334,.664,-.175],[.141,.434,.141],221,0,add);
 for(let j=0;j<460;j++){
  const a=rand()*T,h=rand()*1.66-.759;
  const p=home([cos(a)*(.723+rand()*.28),h,sin(a)*.75]);
  dot(p,1,.25,p,1,0,0,0,1)
 }
 for(const side of [-1,1])edge(home([side*.62,.335,.496]),home([0,.85,.496]),104,2);
 draw(({line,label},q,slide,flash)=>{
  for(const j of [-1,0,1])for(const sign of [-1,1]){
   const a=cell(sign,j),b=cell(0,j),c=cell(j,sign),d=cell(j,0);
   line([a,b],j?grey:blue,q*.88,j?.84:1.6);
   line([c,d],j?grey:blue,q*.88,j?.84:1.6,true)
  }
  const apex=home([0,.85,.5]);
  for(const j of [-1,1]){
   const dest=lerp(home([.49*j,.61+.32*j,.38]),apex,q);
   line([lerp(drift(1,j),cell(1,j),q),dest],correctedColor(q,flash),.68,.88,true);
   line(ellipse(...dest,.05),correctedColor(q,flash),.93,1.38)
  }
  label([-.99,-1.116,0],q<.5?'개별 정합|Separate matches':'가로 + 세로 정합|Row + column',navy);
  label([.99,-1.116,0],q<.5?'잘못된 공간 점|Outliers':'이상점 제거|Outliers removed',correctedColor(q,flash))
 })
}

// Master’s research overview — two cameras see one feature along different rays.
// Depth is measured from the rig, not by moving the subject.
function depthRig(g){
 const {dot,tube,oval,block,tilt,draw}=g;
 tilt(-.19,.137);
 const hub=[-.973,.055,0],view=(a,y,r=.565)=>shifted([sin(a)*r,y,cos(a)*r],hub);
 const target=[.796,.48,.226],far=[1.378,-.508,-.824];
 const baseLine=.217;
 for(const level of [-baseLine,baseLine]){
  const origin=view(0,level,0);
  for(let j=0;j<8;j++){
   const a=T*j/8,P=poseAt(view(a,level),a);
   cameraCloud(g,P,P,.146,j===2?2:1,.528);
   tube(origin,view(a,level),.023,.023,76,4)
  }
  tube(origin,shifted([0,.054,0],origin),.453,.453,480,4)
 }
 tube(view(0,baseLine,0),[hub[0],-.537,0],.058,.052,485,1);
 for(let j=0;j<3;j++)tube([hub[0],-.44,0],[hub[0]+.487*cos(j*T/3),-.927,.487*sin(j*T/3)],.036,.023,341,1);
 const shade=(p,c,l)=>dot(p,c,l,p,.62,1);
 oval(target,[.303,.303,.303],3120,2,shade);
 block(far,[.605,.61,.605],2890,4,shade);
 draw(({line,label,fill},q)=>{
  const pin=shifted([-.24,.098,.159],target);
  const base=shifted([-.27,.23,.28],far);
  for(const [p,c] of [[pin,blue],[base,navy]])for(const level of [-baseLine,baseLine]){
   const eye=view(PI/2,level,.757);
   const guess=lerp(eye,p,.17+.83*q);
   line([eye,guess],c,.84,1.16);
   line([guess,p],c,.28*(1-q),.92,true);
   fill(ellipse(...eye,.044),c,1);
   fill(ellipse(...guess,.036),c,.94)
  }
  label([-.931,.914,0],'전방위 카메라|360° camera rig',navy);
  label([.798,1.047,0],q<.5?'같은 특징점|Shared feature':'가까움|Near',blue);
  label([1.337,-1.076,0],'멀리 있는 물체|Far object',navy,q)
 })
}

// ITC-CSCC — keep the furniture fixed. Misregistration doubles edges
// across views; a structured capture brings the reconstructions into register.
function reconstruction(g){
 const {block,tube,dot,tilt,draw}=g;
 tilt(-.24,.143);
 let k=0;
 function sample(p,c,l){
  const second=++k%2;
  const a=second?shifted(rot(p,.177,-.073),[-.168,.103,.081]):p;
  dot(a,c,l,p,.89,.94,0,0,second&&k%9===1?1:0)
 }
 // Reading chair with slatted back, side table and task lamp.
 const chair=(p,c,l)=>sample(shifted(rot(p,.22),[-.434,0,0]),c,l);
 block([0,.059,0],[1.077,.142,.931],2140,2,chair);
 for(const s of [-1,1])for(const z of [-1,1]){
  tube([s*.425,.062,z*.342],[s*.498,-.665,z*.403],.042,.035,475,1,chair)
 }
 for(let i=-2;i<=2;i++)tube([.225*i,.074,-.366],[.225*i,.905,-.476],.036,.036,423,0,chair);
 block([0,.926,-.471],[1.062,.149,.141],1080,2,chair);
 tube([.865,-.014,-.239],[.865,.047,-.239],.408,.408,770,0,sample);
 for(let j=0;j<3;j++)tube([.865,-.011,-.239],[.865+.335*sin(T*j/3),-.664,-.239+.335*cos(T*j/3)],.032,.029,280,1,sample);
 tube([.865,.064,-.239],[.865,.112,-.239],.151,.15,338,0,sample);
 tube([.865,.105,-.239],[.865,.639,-.239],.019,.019,264,1,sample);
 tube([.865,.442,-.239],[.865,.758,-.239],.274,.159,1300,2,sample);
 const views=[];
 for(let j=-2;j<=2;j++){
  const s=[.588*j-.061*sin(7*j),-.912+.168*sin(4*j),.39+.342*cos(3*j)];
  const e=[j*.529,-.926,.32-.091*j*j];
  cameraCloud(g,poseAt(s,PI-.21*j+.4*sin(5*j),-.26),poseAt(e,PI-.21*j,-.37),.109,2,.64);
  views.push([s,e])
 }
 draw(({line,label},q,slide,flash)=>{
  line(views.map(([a,b])=>lerp(a,b,q)),blue,.57,.86,true);
  const c=correctedColor(q,flash);
  label([.04,1.191,0],q<.5?'겹쳐 보이는 윤곽|Double contours':'일치하는 윤곽|Aligned contours',c);
  for(const [a,b] of views.filter((_,j)=>j===0||j===4))
   line([lerp(a,b,q),[-.414,.086,.46]],grey,.43,1,true)
 })
}

// ISCAS — estimate a consistent rotation step, while also refining 3D points.
// Compare the projected centres with observations on a curved strip.
function rotations(g){
 const {dot,draw,tilt,rand}=g;
 tilt(.053,.198);
 const strip=(a,y)=>[2.19*sin(a),y,2.19*cos(a)-1.83];
 const eye=a=>[1.67*sin(a),-.674,1.67*cos(a)-1.73];
 const cams=[];
 for(let i=-2;i<=2;i++){
  const a=i*.339,err=[-.162,.219,-.186,.133,-.20][i+2];
  const p=eye(a),drift=shifted([.056*sin(3*i),.112*cos(i*3),.015],p);
  const c=strip(a,.473);
  const wrong=shifted([err,.151*sin(i*5+1),.025],c);
  cameraCloud(g,poseAt(drift,a+err*1.42,-.73),poseAt(p,a,-1.02),.187,2,1.51);
  cams.push({p,drift,c,wrong,a});
  for(let j=0;j<1220;j++){
   const angle=a+(rand()-.5)*.323,y=.478+(rand()-.5)*.795;
   const pp=strip(angle,y),edge=abs(angle-a)>.153||abs(y-.478)>.374;
   dot(pp,edge?4:5,0,pp,edge?.68:.35)
  }
  for(let j=0;j<236;j++){
   const delta=[(rand()-.5)*.055,(rand()-.5)*.055,rand()*.035];
   dot(shifted(delta,wrong),2,0,shifted(delta,c),1,1,0,0,1)
  }
 }
 draw(({line,label},q,slide,flash)=>{
  const color=correctedColor(q,flash);
  line(cams.map(v=>lerp(v.drift,v.p,q)),blue,.61,.81,true);
  for(const {p,drift,c,wrong,a} of cams){
   const est=lerp(wrong,c,q),origin=lerp(drift,p,q);
   for(const v of [-1,1]){
    const corner=strip(a+v*.158,.081);
    line([origin,shifted([corner[0]-c[0],-.392,corner[2]-c[2]],est)],blue,.28,.84)
   }
   line([origin,est],color,.84,1.16);
   line([est,c],red,.67*(1-q),.96,true);
   line(ellipse(...c,.067),navy,.91,1.14);
   line(ellipse(...est,.04),color,1,1.5)
  }
  label([0,1.177,0],q<.5?'관측점과 투영점의 차이|Reprojection error':'투영점 정렬|Aligned projections',color);
  label([0,-1.153,0],q<.5?'불규칙한 회전|Uneven rotation':'회전 제약 적용|Rotation constraint',navy)
 })
}

// KIBME — parallax distinguishes the views of a single landscape.
// Estimate a pose for each image instead of flattening them into one picture.
function lightField(g){
 const {draw,rand,dot,tilt}=g;
 tilt(-.095,.116);
 const frames=[];
 for(let i=-1;i<=1;i++){
  const a=i*.469,centre=[2.552*sin(a),.374,2.552*cos(a)-2.38];
  const front=poseAt(centre,a),flat=poseAt([i*1.158,.312+.16*cos(i*4),-.112],-i*.21,i*.245);
  const p=[.845*sin(a),-.68,.845*cos(a)-.738];
  const pose=poseAt(p,a,-.4);
  cameraCloud(g,pose,pose,.121,2,.76,.085,1);
  frames.push({front,flat,p});
  const u=i*.157,treeX=-.129-u;
  for(let j=0;j<5300;j++){
   const x=(rand()-.5)*1.08,y=(rand()-.5)*.836;
   const b=x+.25*u,baseline=-.24+.019*cos(x*12+u);
   const peak=.238-abs(b-.103)*.85;
   const hills=max(peak,.074-abs(b+.332)*.7,-.082+.061*cos(11*b));
   const trunk=abs(x-treeX)<.014&&y<.164&&y>-.301;
   const pine=[0,1,2].some(k=>y<.247-k*.136-abs(x-treeX)*(1.86-.28*k)&&y>-.016-.101*k);
   const sun=hypot(x-.337+u*.14,y-.235)<.063;
   const c=trunk||pine?2:sun?1:y<baseline?4:y<hills?0:5;
   const opacity=c===5?.19:c===0?.4:c===4?.64:1;
   dot(flat([x,y,0]),c,.09,front([x,y,0]),opacity,opacity)
  }
 }
 draw(({line,label},q)=>{
  for(const {front,flat,p} of frames){
   const frame=v=>lerp(flat(v),front(v),q);
   line(rect(0,0,.01,1.095,.845).map(frame),navy,.83,1.02);
   for(const x of [-.54,.54])line([p,frame([x,-.418,0])],blue,.68*q,.96);
   line([p,frame([0,0,.018])],blue,.51*q,1,true)
  }
  line(path(60,t=>[1.28*sin(T*t),-.691,1.28*cos(T*t)-.091]),grey,.66*q,.98,true);
  label([0,1.153,0],q<.5?'시점마다 달라지는 장면|Parallax between views':'시점별 위치와 방향|Position and orientation',navy);
  label([0,-1.098,0],q<.5?'입력 영상|Input views':'딥러닝 기반 포즈 추정|Learned pose estimation',blue)
 })
}

function resolution({dot,draw,tilt}){
 tilt(-.085,.01);
 // A procedurally drawn kingfisher. Low-resolution blocks subdivide into
 // fine samples. Only the network weights below the picture are quantized.
 const pixel=(x,y)=>{
  const dx=x-.25,dy=y-.23;
  if(hypot(dx+.157,dy-.038)<.024)return 1;
  if(hypot(dx+.157,dy-.038)<.049)return 5;
  if(hypot(dx+.165,dy-.034)<.078)return 1;
  if(x>.215&&x<.857&&abs(y-.213+.075*(x-.21))<(.865-x)*.112)return 1;
  if(hypot(dx+.223,dy+.024)<.307){
   if(y>.387&&cos(x*84+y*24)>.52)return 5;
   if(y<.15&&x>-.094)return 5;
   return 2
  }
  if(x<-.274&&x>-1.08&&abs(y-.63*x-.169)<.119&&sin(x*12-y*17)>-.85)return 1;
  if(((x+.188)/.522)**2+((y-.354*x+.106)/.385)**2<1){
   if(y>-.32&&x<-.05){
    if(abs(sin(34*y-14*x))<.18)return 5;
    return 2
   }
   return y>-.17?5:4
  }
  if(abs(y+.536-.079*sin(x*3)-.119*x)<.038||abs(x+.189)<.024&&y<-.37&&y>-.626)return 1;
  return 0
 };
 for(let i=0;i<168;i++)for(let j=0;j<112;j++){
  const u=i/168-.5,v=j/112-.5,x=u*2.57,y=v*1.74;
  const c=pixel(x,y),low=pixel((Math.floor(i/7)*7+3)/168*2.57-1.285,(Math.floor(j/7)*7+3)/112*1.74-.87);
  const goal=[x*.729,y*.71+.579,.05],src=goal;
  const a=low?(i%7===6||j%7===6?.075:.68):.023;
  // A separate low sample prevents colour leakage across the block boundary.
  if(low!==c)dot(src,low,.21,goal,a,0);
  dot(src,c,.24,goal,low===c?a:0,c?1:.029,.28*(u+.5))
 }
 // Toy weights, not the poster's layer count, precision or measured output.
 // Compare continuous values with their nearest per-layer levels.
 const weights=[[.18,.76,.33,.66,.45,.87,.26,.57,.38],[.81,.27,.56,.34,.16,.94,.67,.08,.39],[.32,.92,.42,.11,.64,.23,.85,.76,.57]];
 draw(({line,fill,label},q)=>{
  line(rect(0,.58,.04,1.92,1.264),grey,.54);
  label([0,-.228,0],q<.47?'계층별 가중치 · 예시|Layer weights · example':'계층마다 다른 눈금에 맞추기 · 예시|Quantized by layer · example',navy,1,11.7);
  for(let i=0;i<3;i++){
   const x=(i-1)*1.19,n=2**(i+1),h=.565,base=-.965;
   const phase=smooth((q-i*.13)/.66);
   for(let j=0;j<n;j++){
    const y=base+j*h/(n-1);
    line([[x-.485,y,0],[x+.485,y,0]],blue,.09+.36*phase,.91);
    line([[x-.498,y,0],[x-.445,y,0]],blue,.28+.64*phase,1.38)
   }
   for(let j=0;j<weights[i].length;j++){
    const raw=weights[i][j],snapped=Math.round(raw*(n-1))/(n-1);
    const px=x+(j-4)*.1,py=base+h*mix(raw,snapped,phase);
    line([[px,base+h*raw,.014],[px,py,.014]],navy,.42,1);
    fill(ellipse(px,base+h*raw,.017,.019),grey,.55*phase);
    fill(ellipse(px,py,.022,.033),phase>.68?blue:navy,1)
   }
   label([x,-1.144,0],'계층 '+(i+1)+' · '+n+'단계|L'+(i+1)+' · '+n+' levels',q>.5?blue:navy,1,11)
  }
 })
}
const recipes={array:arrayStudy,rig:depthRig,sfm:reconstruction,structured:rotations,light:lightField,
 views:g=>capture(g,true),nexa:g=>capture(g,false),scene:household,display:parallax,
 agent:g=>optimization(g,true),mesh:g=>optimization(g,false),ar:mobileAR,mosaic,cloth,shirt:garment,sisr:resolution};
return {build,labels}
})();
