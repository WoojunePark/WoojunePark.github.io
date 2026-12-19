// Original point studies. All dimensions, patterns and example data are illustrative.
// Each point owns its two poses. Scroll still blends two complete, independently posed clouds.
const ProjectScenes=(()=>{
const {sin,cos,sqrt,abs,max,min,PI,hypot}=Math,T=2*PI;
const labels={
 views:['위도·경도|Lat / long','균일 각도|Equal angles','피보나치|Fibonacci','조작부 집중|Panel focus'],
 nexa:['COLMAP','RGB · 희소|RGB · sparse','RGB + Depth','밀집 복원|Dense cloud'],
 scene:['구매 기록|Purchase','가상 예시|Example','배치와 동선|Layout & path','가상 예시|Example'],
 display:['고정 시점|Fixed','정면|Front','시점 추적|Tracked','좌우로 이동|Move sideways'],
 agent:['3ds Max','원본|Source','자동 경량화|Automated','PBR + Mesh'],
 ar:['실제 공간|Room','배치 전|Empty wall','모바일 AR|Mobile AR','TV 배치|Virtual TV'],
 mosaic:['전방위|Outward','시야 중첩 부족|Low overlap','유효 시점|Valid views','깊이 추정|Depth estimate'],
 mesh:['원본 메시|Original','고밀도|Dense','경량 메시|Simplified','표면 베이킹|Baked detail'],
 shirt:['VStitcher','재단한 옷본|Pattern pieces','아바타 착용|Dressed avatar','봉제와 주름|Seams & folds'],
 cloth:['펼친 원단|Flat fabric','낙하 전|Released','드레이프|Drape','구면 접촉|Sphere contact'],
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
 return {line,label,fill:(p,c,o)=>line(p,c,o,1,false,true)}
}
function build(id,N){
 if(!labels[id]||!Studio)return null;
 let seed=337,group=0;
 const rand=()=>((seed=seed*16807%2147483647)/2147483647),pool=[];
 // shade codes match the site's original graphite / cobalt shading.
 function dot(p,c=0,l=0,end=p,a=1,b=a,delay=0,lift=0,mark=0){
  pool.push({p,c,l,end,a,b,delay,lift,mark,group})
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
 let annotate,update,baseYaw=0,basePitch=0;
 const section=n=>{group=n};
 recipes[id]({dot,edge,block,oval,tube,rand,section,
  draw:f=>{annotate=f},motion:f=>{update=f},tilt:(a,b=0)=>{baseYaw=a;basePitch=b}});
 pool.sort((a,b)=>a.end[1]-b.end[1]);
 const xyz=new Float32Array(3*N),src=xyz.slice(),dst=xyz.slice(),shades=new Uint8Array(N),parts=shades.slice(),marks=parts.slice();
 const light=new Float32Array(N),opacity=light.slice(),start=light.slice(),end=light.slice(),delay=light.slice(),lift=light.slice();
 for(let j=0;j<N;j+=320){
  const row=Array.from({length:min(320,N-j)},(_,i)=>pool[Math.floor((j+i+.5)*pool.length/N)]);
  row.sort((a,b)=>a.end[0]-b.end[0]).forEach((v,k)=>{
   const i=j+k;src.set(v.p,i*3);dst.set(v.end,i*3);parts[i]=v.group;marks[i]=v.mark;
   shades[i]=v.c;light[i]=v.l;start[i]=v.a;end[i]=v.b;delay[i]=v.delay;lift[i]=v.lift
  })
 }
 let last=-1,at;
 function pose(q,x){
  if(last===q&&(id!=='display'||x===at))return;
  last=q;at=x;
  for(let i=0,j=0;i<N;i++,j+=3){
   const f=delay[i]?smooth((q-delay[i])/(1-delay[i])):q;
   xyz[j]=mix(src[j],dst[j],f);
   xyz[j+1]=mix(src[j+1],dst[j+1],f)+lift[i]*4*f*(1-f);
   xyz[j+2]=mix(src[j+2],dst[j+2],f);
   opacity[i]=mix(start[i],end[i],f)
  }
  if(update)update(q,x,xyz,parts,opacity)
 }
 pose(0,0);
 return {id,xyz,shades,parts,light,marks,opacity,pose,baseYaw,basePitch,
  draw(ctx,project,s,alpha,translate,flash){
   if(!annotate||alpha<=0)return;
   ctx.save();ctx.lineJoin=ctx.lineCap='round';
   annotate(pen(ctx,project,s,alpha,translate),last,at,flash);ctx.restore()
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
function sphere(i,n,grid){
 const y=grid?cos(PI*(Math.floor(i/8)+.5)/(n/8)):1-2*(i+.5)/n;
 const a=grid?T*(i%8)/8+.23:i*2.3999632,k=sqrt(1-y*y);
 return [k*sin(a),y,k*cos(a)]
}
function capture({dot,draw,rand},focus){
 const origin=focus?[-.52,-.07,0]:[.04,-.06,0],size=focus?.78:1.025;
 const local=p=>shifted(rot(p,-.31,.13),origin,size);
 const cam=p=>shifted(rot(p,focus?.08:-.34,focus?.2:-.07),origin,focus?1.2:1.34);
 const eye=cam(sphere(13,32,false)),axis=origin.map((v,i)=>(v-eye[i])/1.34);
 // Project onto the optical plane first. Restoring depth takes these samples
 // back along the same rays, not along a common world-space Z offset.
 function pixel(p){
  const depth=(p[0]-eye[0])*axis[0]+(p[1]-eye[1])*axis[1]+(p[2]-eye[2])*axis[2];
  return lerp(eye,p,.138/max(.138,depth))
 }
 // Match each latitude band to its Fibonacci targets by longitude.
 // Renormalize interpolated directions to keep every camera outside the product.
 const n=focus?40:32,dirs=Array.from({length:n},(_,i)=>sphere(i,n,false));
 const longitude=([x,,z])=>(Math.atan2(x,z)+T)%T;
 if(focus)for(let start=0;start<n;start+=8){
  const row=dirs.slice(start,start+8).sort((a,b)=>longitude(a)-longitude(b));
  dirs.splice(start,8,...row)
 }
 const grid=dirs.map((v,i)=>focus?sphere(i,n,true):v);
 const machine=Studio.sample('washer',19200);
 for(let i=0;i<machine.light.length;i++){
  const [x,y,z]=machine.xyz.subarray(i*3,i*3+3),control=y>.54&&y<.82&&z>.6&&x>-.17;
  const target=local([x,y,z]),hidden=machine.hidden[i]?.07:1;
  const sparse=focus?control?.28:1:rand()<(machine.light[i]>.35?.56:.129)?1:0;
  // Points on the RGB plane expand along their rays using the sampled depth.
  const from=focus||sparse?target:pixel(target);
  dot(from,control?2:machine.shades[i],machine.light[i]+.05,target,sparse*hidden,hidden,sparse?0:rand()*.42,0,control&&focus?1:0)
 }
 draw((pen,q,slide,flash)=>{
  const {line,label,fill}=pen;
  if(focus)for(let j=0;j<5;j++){
   const a=PI*(j+.5)/5;
   line(path(64,t=>cam([sin(a)*sin(t*T),cos(a),sin(a)*cos(t*T)])),grey,.39*(1-q),.72)
   if(j<4)line(path(64,t=>cam([sin(t*T)*sin(j*PI/4+.23),cos(t*T),sin(t*T)*cos(j*PI/4+.23)])),grey,.3*(1-q),.72)
  }
  for(let i=0;i<n;i++){
   const dir=lerp(grid[i],dirs[i],q),norm=hypot(...dir);
   const pos=cam(dir.map(v=>v/norm));
   lens(pen,pos,origin,focus?.064:.059,navy,pos[2]<0?.42:.81)
  }
  if(!focus){
   label([-1.41,.94,0],'3ds Max',navy);label([-1.41,.76,0],'V-Ray',blue);
   label([1.48,-.87,0],'Fibonacci',blue);
   const source=eye;
   for(const [x,y] of [[-.61,-.86],[.61,-.86],[.61,.83],[-.61,.83]])
    line([source,local([x,y,.616])],blue,.21+.38*sin(PI*q),.9,true);
   if(q>0&&q<1)line(rect(0,0,.616,1.22,1.7).map(local).map(pixel),blue,sin(PI*q),1.2);
   lens(pen,source,origin,.085,blue);return
  }
  const panel=local([.27,.69,.66]),color=q<.55?red:flash>.09?green:blue;
  for(let j=0;j<8;j++){
   const c=[.18+.79*(j%4)/3,.84-(j>>2)*.27,.96+.21*cos(j)];
   line([c,local([j%2?.37:0,.69,.662])],color,q*.46,.93);
   lens(pen,c,panel,.066,blue,q)
  }
  // Enlarged sample of the display and its keys, anchored to the same panel.
  line([panel,[.46,.13,.63],[.8,.13,.45]],color,.86,1,true);
  const face=rect(1.25,-.15,.45,.98,.69);
  fill(face,'#f9fbff',.96);line(face,grey,.64);
  label([1.25,.36,.45],'조작부 확대|Control panel',navy);
  const digits=['111101101101111','001001001001001','111001111100111','111001111001111'];
  for(const [j,d] of [1,2,3,0].entries())for(let i=0;i<15;i++){
   if(digits[d][i]==='0')continue;
   const a=1.25+(j-1.5)*.18+(i%3-1)*.042+(j<2?-.03:.03),b=.07-.047*Math.floor(i/3);
   const h=1-q;
   fill(rect(a+h*.045*sin(i*8+j),b+h*.04*cos(i),.45,.035+.023*h,.036+.023*h),color,1-.63*h)
  }
  for(const b of [-.003,-.075])fill(ellipse(1.25,b,.45,.015),color,1);
  for(let j=0;j<4;j++)line(ellipse(.94+j*.205,-.32,.45,.057),color,.42+.58*q,1.3)
 })
}

function household({block,oval,tube,dot,rand,edge,draw}){
 // A fictional purchase, conversation and proposed task, not a recorded simulation.
 const room=p=>shifted(rot(p,-.61,.48),[.66,-.12,0],.75);
 const fixed=(p,c,l)=>dot(room(p),c,l,room(p),.29,.68);
 const place=(delay,c)=> (p,k,l)=>{
  const a=room(p);
  dot([a[0],a[1]+.36,a[2]],c??k,l,a,0,1,delay,.16)
 };
 for(const sign of [-1,1]){
  edge(room([-1,-.69,sign]),room([1,-.69,sign]),300);
  edge(room([sign,-.69,-1]),room([sign,-.69,1]),300)
 }
 for(const p of [[-1,0,-1],[-1,0,1],[1,0,-1]])edge(room([p[0],-.69,p[2]]),room([p[0],.85,p[2]]),160);
 block([0,-.72,0],[2,.06,2],2600,5,fixed);
 block([0,.06,-1],[2,1.55,.03],2200,5,fixed);
 block([-1,.06,0],[.03,1.55,2],2100,5,fixed);
 // Washer, laundry basket, a low bench and the robot's path.
 const washer=place(.19),seat=place(.34,4);
 block([.56,-.14,-.65],[.72,1.1,.65],3650,0,washer);
 block([.67,.27,-.309],[.29,.127,.03],320,1,washer);
 tube([.56,-.2,-.34],[.56,-.2,-.24],.295,.295,960,1,washer);
 oval([.56,-.2,-.239],[.246,.246,.04],1060,2,washer);
 block([-.71,-.43,-.36],[.48,.55,1.15],1330,0,seat);
 block([-.87,-.04,-.36],[.18,.36,1.15],870,4,seat);
 const basket=place(.42,2);
 tube([-.61,-.68,.64],[-.61,-.29,.64],.17,.24,850,2,basket);
 for(let i=0;i<7;i++)oval([-.61+.125*cos(i),-.3+.04*rand(),.64+.12*sin(i)],[.094,.079,.095],150,0,place(.45));
 const route=u=>room([-.41+1.02*u,-.65,.48+.2*sin(PI*u)-.53*u]);
 for(let i=0;i<920;i++){
  const u=rand(),p=route(u);p[2]+=.026*(rand()-.5);
  if((u*14)%1<.67)dot(p,2,.25,p,0,1,.54+.32*u)
 }
 draw(({line,label,fill},q)=>{
  const receipt=rect(-1.23,.11,0,1.13,1.45);
  fill(receipt,'#f7faff',.99);line(receipt,grey,.68);
  label([-1.23,.62,0],'구매 내역|Receipt');
  line([[-1.67,.47,0],[-.79,.47,0]],grey,.7,.8,true);
  for(const [i,item] of ['세탁기|Washer','빨래 바구니|Basket'].entries()){
   label([-1.35,.29-i*.24,0],item,navy,1,10);label([-.86,.29-i*.24,0],'×1',blue,1,10)
  }
  for(let i=0;i<35;i++)if(i%4!==1)line([[-1.65+i*.024,-.22,0],[-1.65+i*.024,-.42,0]],navy,.68,i%3?1:2);
  line([[-.68,.65,0],[-.5,.98,0],[-.34,.98,0]],blue,.57*smooth(q*4),.9,true);
  label([.52,1.09,0],'가족 대화|Family conversation',grey,1-smooth(q*4));
  label([.57,1.09,0],'“아이 옷은 따로 빨자”|“Wash the baby clothes separately”',navy,smooth(q*4));
  label([.49,-1.19,0],'아기 옷을 세탁기로 옮기기|Take baby clothes to the washer',blue,smooth((q-.48)*2));
  line([route(.86),route(1),room([.41,-.65,-.04])],blue,q,1.6)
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
function mobileAR({block,oval,dot,edge,tube,draw}){
 const room=(p,c,l)=>dot(p,0,l,p,.41);
 block([0,-.61,-.84],[3.72,.49,.57],3400,0,room);
 for(let j=0;j<5;j++)edge([-1.88,-.91,-1+j*.45],[1.88,-.91,-1+j*.45],240,4);
 for(let i=0;i<7;i++)edge([i*.6-1.8,-.91,-1],[i*.6-1.8,-.91,1],110,4);
 tube([-1.44,-.37,-.75],[-1.44,.04,-.75],.119,.17,590);
 for(let i=0;i<12;i++){
  const a=i*2.4;
  tube([-1.44,-.06,-.75],[-1.44+.29*cos(a),.43+.29*sin(i),-.75+.25*sin(a)],.034,.004,115,4)
 }
 const z=.54;
 for(const s of [-1,1]){
  block([0,.12+s*.611,z],[2.19,.065,.096],1340,1);
  block([s*1.104,.12,z],[.067,1.23,.096],820,1)
 }
 oval([-.96,.12,.596],[.041,.041,.012],155,1);
 // The thumb crosses the bezel; four curled fingers grip the rear.
 const hand=(p,c,l)=>dot(p,4,l+.05);
 tube([1.46,-1.12,.37],[1.21,-.31,.26],.19,.275,1600,0,hand);
 oval([1.15,-.21,.29],[.279,.398,.2],1360,0,hand);
 for(let i=0;i<4;i++){
  const a=[1.26-i*.014,.46-.194*i,.38],b=[1.12,.49-.194*i,.17];
  tube(a,b,.077,.074,300,1,hand);tube(b,[1.04,b[1]-.026,.15],.075,.063,250,1,hand)
 }
 tube([1.27,-.4,.47],[.95,-.08,.653],.11,.076,800,0,hand);
 oval([.935,-.046,.651],[.075,.11,.076],440,0,hand);
 const virtual=(p,c,l)=>dot([p[0],p[1]-.05,p[2]],c,l,p,0,1);
 block([-.012,.161,.541],[1.35,.76,.029],3410,2,virtual);
 for(const x of [-.48,.48])tube([x,-.21,z],[x*1.14,-.347,z],.016,.021,120,1,virtual);
 draw(({line,fill,label},q)=>{
  line(rect(0,.12,.59,2.16,1.174),navy,.95,1.6);
  line(rect(-.014,.161,.567,1.36,.77),navy,q,2);
  for(let i=0;i<6;i++)line(path(46,u=>[-.669+1.31*u,.12+.145*sin(u*5+i*.24)+i*.027,.577]),'#fff',.82*q,1);
  for(const s of [-1,1])for(const v of [-1,1])line([[s*.72,.12+v*.441,.57],[s*.801,.12+v*.441,.57],[s*.801,.12+v*.362,.57]],blue,.86,1.4);
  label([0,1.039,0],q<.5?'빈 벽|Empty wall':'휴대폰 속 TV|TV in the phone view',q<.5?navy:blue)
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
function garment({oval,tube,draw,dot,tilt}){
 tilt(-.07);
 // A dress form with articulated limbs, base layer and trousers.
 oval([0,.97,0],[.18,.237,.188],1350,4);
 oval([0,.929,.166],[.032,.049,.046],70,0);
 tube([0,.66,0],[0,.85,0],.116,.099,390);
 tube([0,.591,0],[0,-.201,0],.289,.229,1960,0);
 oval([0,-.25,0],[.288,.188,.188],740,1);
 for(const s of [-1,1]){
  oval([s*.171,.953,0],[.023,.05,.042],72);
  oval([s*.296,.551,0],[.124,.127,.122],305);
  tube([s*.301,.551,0],[s*.494,.166,0],.11,.081,615,4);
  tube([s*.494,.166,0],[s*.585,-.225,.077],.085,.046,493,4);
  oval([s*.59,-.293,.08],[.064,.104,.055],220);
  tube([s*.135,-.26,0],[s*.162,-.737,.011],.145,.098,865,1);
  tube([s*.162,-.733,.011],[s*.188,-1.15,-.026],.098,.065,665,1);
  oval([s*.188,-1.177,.034],[.092,.063,.17],284,1)
 }
 function pattern(s,sleeve,u,v){
  const a=PI*u/2,neck=max(0,1-(u/.374)**2);
  const shoulder=.696-.097*abs(u)-neck*(s>0?.136:.06);
  const y=mix(shoulder,-.293,v),fold=.014*sin(14*a+v*5)*v+.014*sin(v*26+a*4)*v**3;
  if(!sleeve){
   const w=.336+.067*max(0,1-v*3)-.041*sin(v*PI);
   const src=[s*1.22+u*(.411-.068*Math.exp(-((v-.24)**2)/.016)),y-.19,.14];
   const dst=[sin(a)*(w+fold),y+.023*sin(a*6)*v**5,s*cos(a)*(.298-.046*v+fold)];
   return [src,dst]
  }
  const angle=PI*u;
  return [[s*1.277+u*(.286+.064*v),.977-.104*u*u-v*.306,.12],
   [s*(.298+v*.156+.155*cos(angle)),.558-v*.302+.093*cos(angle),.165*sin(angle)]]
 }
 for(const s of [-1,1])for(const sleeve of [false,true]){
  const n=sleeve?34:66,m=sleeve?30:67;
  for(let i=0;i<n;i++)for(let j=0;j<m;j++){
   const u=i/(n-1)*2-1,v=j/(m-1),[p,b]=pattern(s,sleeve,u,v);
   const seam=i===0||j===0||i===n-1||j===m-1;
   dot(p,seam||v>.912&&v<.953?1:2,.28*sin(u*12+v*2),b,1,s<0&&!sleeve?.71:1,sleeve?.09:.17*v,sleeve?.07:.142)
  }
 }
 draw(({line},q)=>{
  for(const s of [-1,1])for(const sleeve of [false,true]){
   const P=(u,v)=>{
    const [a,b]=pattern(s,sleeve,u,v),d=sleeve?.09:.17*v,k=smooth((q-d)/(1-d));
    const p=lerp(a,b,k);p[1]+=4*k*(1-k)*(sleeve?.07:.142);return p
   };
   for(const v of [0,.948,1])line(path(60,u=>P(2*u-1,v)),navy,s<0?.51:.81,1,v===.948);
   for(const u of [-1,1])line(path(40,v=>P(u,v)),navy,.6)
  }
 })
}
function resolution({dot,draw,tilt}){
 tilt(-.16,.04);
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
  const goal=[x,y+.271,.05],src=[x,y+.271,.05];
  const a=low?(i%7===6||j%7===6?.075:.68):.023;
  // A separate low sample prevents colour leakage across the block boundary.
  if(low!==c)dot(src,low,.21,goal,a,0);
  dot(src,c,.24,goal,low===c?a:0,c?1:.029,.28*(u+.5))
 }
 draw(({line,fill,label},q)=>{
  line(rect(0,.27,.04,2.62,1.78),grey,.57);
  for(let i=0;i<4;i++){
   const x=-.669+i*.446;
   if(i<3)line([[x+.145,-.858,0],[x+.302,-.858,0]],grey,.82);
   for(let j=0;j<7;j++){
    const v=.088+.073*cos(i*31+j*4)+.054;
    const h=mix(v,Math.round(v*(i+1)*6)/((i+1)*6),q);
    fill(rect(x-.12+j*.04,-.952+h/2,0,.026,h),q>.5?blue:navy,.8)
   }
  }
  label([0,-1.138,0],q<.5?'신경망 가중치|Network weights':'계층별 가중치 양자화|Per-layer weight quantization',blue)
 })
}
const recipes={views:g=>capture(g,true),nexa:g=>capture(g,false),scene:household,display:parallax,
 agent:g=>optimization(g,true),mesh:g=>optimization(g,false),ar:mobileAR,mosaic,cloth,shirt:garment,sisr:resolution};
return {build,labels}
})();
