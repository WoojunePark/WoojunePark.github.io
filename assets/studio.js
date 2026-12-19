// Local, original schematic 3D studies. Positions are illustrative, not device telemetry.
const Studio=(()=>{
const T=window.THREE, scenes=new Map(),PI=Math.PI;
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),Y=V(0,1,0);
const porcelain=0xf3f5f7,silver=0xbac6d4,steel=0x8495aa,graphite=0x26334a,black=0x131c2a,teal=0x009e93,blue=0x217bff,orange=0xff9040,glass=0x223954;
if(!T)return null;
const mats=new Map(),geos=new Map();
function mat(c){if(c?.isMaterial)return c;
 if(!mats.has(c))mats.set(c,new T.MeshStandardMaterial({color:c,metalness:c===silver?.29:.1,roughness:c===black?.31:.53}));return mats.get(c)}
const solid=c=>new T.MeshBasicMaterial({color:c});
function geo(key,fn){if(!geos.has(key))geos.set(key,fn());return geos.get(key)}
function add(g,o,x=0,y=0,z=0){g?.add(o);o.position.set(x,y,z);return o}
const grp=(g,...v)=>add(g,new T.Group(),...v);
const mesh=(g,geom,c,...v)=>add(g,new T.Mesh(geom,mat(c)),...v);
function box(g,c,x,y,z,w,h,d,r=0){
 r=Math.min(r,w*.49,h*.49,d*.49);
 const geom=geo([w,h,d,r].join(','),()=>{
  if(!r)return new T.BoxGeometry(w,h,d);
  const shape=new T.Shape(),a=w/2-r,b=h/2-r;
  shape.moveTo(-a,-b);shape.lineTo(a,-b);shape.lineTo(a,b);shape.lineTo(-a,b);shape.closePath();
  const obj=new T.ExtrudeGeometry(shape,{depth:d-r*2,bevelSegments:4,bevelThickness:r,bevelSize:r,bevelEnabled:true,steps:1});
  obj.center();return obj
 });return mesh(g,geom,c,x,y,z)
}
function ball(g,c,x,y,z,w,h=w,d=w){const m=mesh(g,geo('ball',()=>new T.SphereGeometry(1,20,14)),c,x,y,z);m.scale.set(w,h,d);return m}
function tube(g,c,a,b,r,s=r,n=24){
 const A=V(...a),B=V(...b),m=mesh(g,geo(['c',r,s,n].join(),()=>new T.CylinderGeometry(s,r,1,n)),c);
 m.position.lerpVectors(A,B,.5);m.scale.y=A.distanceTo(B);m.quaternion.setFromUnitVectors(Y,B.sub(A).normalize());return m
}
const barrel=(g,c,x,y,z,r,d,n=36)=>tube(g,c,[x,y,z-d/2],[x,y,z+d/2],r,r,n);
function rim(g,c,x,y,z,r,t,n=52){return mesh(g,geo('rim'+[r,t,n].join(),()=>new T.TorusGeometry(r,t,8,n)),c,x,y,z)}
function line(g,pts,c,a=.65,dash=0){
 const material=dash?new T.LineDashedMaterial({color:c,dashSize:dash,gapSize:dash*.68}):new T.LineBasicMaterial({color:c});
 material.transparent=true;material.opacity=a;material.depthWrite=false;
 const path=new T.Line(new T.BufferGeometry().setFromPoints(pts.map(p=>V(...p))),material);
 g.add(path);if(dash)path.computeLineDistances();return path
}
function hand(g,side){
 // Hand-local +Y points toward the fingertips. The thumb is medial on each hand.
 const arm=grp(g);arm.scale.x=side;
 arm.position.y=side===1?.068:-.083;arm.position.x=side*.056;
 const joint=(p,s)=>{ball(arm,silver,...p,s);barrel(arm,porcelain,p[0],p[1],p[2]+s*.52,s*.845,s*.67);barrel(arm,0xdfe4eb,p[0],p[1],p[2]+s*.87,s*.65,s*.09)};
 const e=[1.79,-1.05,.53],w=[.89,-.17,-.08];
 tube(arm,porcelain,[2.12,-1.85,.80],e,.251,.175);
 joint(e,.198);
 tube(arm,0xb1bdcc,e,w,.137,.105);
 const at=t=>e.map((q,i)=>q+t*(w[i]-q));
 tube(arm,porcelain,at(.16),at(.79),.167,.137);
 tube(arm,0xd1d9e4,at(.76),at(.8),.14);
 tube(arm,porcelain,at(.80),at(.94),.152,.135);
 ball(arm,porcelain,...w,.143);
 const palm=grp(arm,...w);palm.rotation.z=side===1?.51:.77;palm.rotation.x=side===1?-.27:.05;palm.rotation.y=side===1?-.32:-.45;palm.scale.setScalar(side===1?1.48:1.42);
 tube(palm,steel,[0,.01,0],[0,.12,0],.092);
 box(palm,porcelain,0,.254,0,.333,.382,.185,.086);
 for(let i=0;i<4;i++){
  const length=[1.14,1.09,.97,.81][i],x=(i-1.5)*.077;
  const finger=grp(palm,x,.435-.013*Math.abs(i-1),.002);
  finger.rotation.z=(1.5-i)*.129;finger.rotation.x=-.02-.106*i;
  let y=0,z=0;
  for(let j=0;j<3;j++){
   const n=[.147,.103,.084][j]*length,rad=.035-.003*j-(i===3?.004:0);
   const a=[0,y,z],b=[0,y+n*Math.cos(j*(.058+i*.087)),z-n*Math.sin(j*(.058+i*.087))];
   ball(finger,black,...a,rad*1.04);tube(finger,j===0?graphite:black,a,b,rad,rad*.87,14);
   tube(finger,0x536176,a,a.map((v,k)=>v+(b[k]-v)*.10),rad*1.025);
   y=b[1];z=b[2];if(j===2)ball(finger,black,...b,rad*.89)
  }
 }
 const a=[-.127,.19,-.017],b=[-.255,.225,-.06],c=[-.347,.288,-.065],d=[-.387,.396,-.098];
 tube(palm,porcelain,a,b,.089,.067);ball(palm,porcelain,...b,.067);
 tube(palm,black,b,c,.049,.041);ball(palm,graphite,...c,.042);tube(palm,black,c,d,.042,.037);ball(palm,black,...d,.037)
}
function robot(g){
 const a=grp(g);hand(a,1);hand(a,-1);
 return {arms:a}
}
function washer(g,x=0,y=0,z=0,level=0){
 const p=grp(g,x,y,z),n=level?16:72;
 box(p,0xe4e9f0,0,0,0,1.31,1.78,1.16,.045);
 box(p,silver,0,.898,0,1.328,.045,1.18,.022);
 box(p,porcelain,0,.018,.585,1.294,1.681,.042,.02);
 box(p,silver,0,.545,.614,1.283,.008,.015);
 box(p,steel,-.41,.699,.608,.369,.215,.026,.012);
 box(p,porcelain,-.41,.699,.622,.356,.205,.022,.009);
 box(p,graphite,-.41,.74,.639,.224,.014,.012);
 box(p,black,.381,.698,.622,.423,.185,.036,.016);
 for(let i=0;i<4;i++)box(p,solid(0x9eddff),.282+i*.06,.66,.645,.03,.011,.008);
 barrel(p,steel,-.047,.694,.642,.109,.068,n);barrel(p,porcelain,-.047,.694,.679,.096,.025,n);
 barrel(p,black,0,-.086,.627,.534,.073,n);rim(p,steel,0,-.086,.671,.514,.024,n);
 rim(p,graphite,0,-.086,.696,.465,.036,n);barrel(p,glass,0,-.086,.681,.432,.032,n);
 const lens=ball(p,0x172639,0,-.086,.686,.407,.407,.047);lens.material=mat(glass);
 rim(p,steel,0,-.086,.697,.398,.008,n);
 box(p,silver,.403,-.706,.607,.328,.144,.01,.004);
 box(p,porcelain,.403,-.706,.613,.315,.138,.01,.004);
 for(const side of [-1,1]){
  box(p,black,side*.49,-.901,.391,.161,.074,.15,.015);
  for(let i=0;i<5;i++)box(p,0xced6e1,side*.658,0,.29-i*.14,.013,1.263,.071,.006)
 }
 return p
}
function camera(g,x,y,z,yaw,tip,s,accent=blue){
 const c=grp(g,x,y,z);c.rotation.order='YXZ';c.rotation.set(tip,yaw,0,'YXZ');c.scale.setScalar(s);
 box(c,graphite,0,0,0,1.30,.78,.45,.075);
 box(c,black,-.531,-.018,.186,.302,.742,.51,.092);
 box(c,0x41516a,.055,.34,0,1.106,.114,.449,.025);
 box(c,black,.04,.421,0,.481,.264,.44,.074);
 box(c,silver,.04,.556,0,.248,.025,.223);
 box(c,black,.032,.025,-.235,1.02,.55,.046);
 box(c,0x36628c,.032,.025,-.27,.90,.47,.04);
 for(let i of [-1,1])tube(c,black,[.49*i,.354,0],[.49*i,.46,0],.132);
 tube(c,silver,[-.5,.356,.213],[-.5,.434,.213],.084);
 for(const [depth,r,l,color] of [[.247,.396,.09,silver],[.3,.369,.045,accent],[.466,.349,.29,black],[.596,.364,.16,0x324154],[.742,.354,.18,black],[.848,.364,.063,steel],[.89,.334,.054,graphite],[.921,.282,.04,black],[.946,.213,.02,0x18486f]]){
  barrel(c,color,.061,0,depth,r,l,24)
 }
 for(let i=0;i<4;i++)rim(c,0x4e5b72,.061,0,.51+i*.042,.358,.009,24);
 ball(c,0x10345b,.061,0,.95,.186,.186,.041);
 ball(c,solid(0x8adfff),-.002,.069,.994,.038,.031,.012);
 ball(c,solid(0xff8f54),.523,.214,.234,.038);
 return c
}
function tracker(g){
 const target=grp(g,0,-.982,.07);target.rotation.x=.67;
 barrel(target,black,0,0,0,.17,.081);
 barrel(target,graphite,0,0,.05,.104,.022);
 for(let k=0;k<3;k++){
  const a=k*2*PI/3,unit=grp(target);unit.rotation.z=a;
  const pod=box(unit,graphite,0,.155,.04,.111,.159,.125,.042);pod.rotation.x=.63;
  for(const i of [-1,1])barrel(unit,black,i*.026,.162,.115,.015,.032,10)
 }
 line(target,[[-.055,.03,.072],[0,-.05,.072],[.055,.03,.072],[-.055,.03,.072]],0x8ccfff,1);
 ball(target,solid(0x74f3c0),0,.09,.066,.009);return target
}
function vacuum(g){
 const v=grp(g,.03,-.056,-.888);
 // Upright appliance in a tower dock, with a silver motor cap and the roller visible under the foot.
 box(v,0xe2e4e8,0,0,-.03,.211,1.403,.231,.022);
 box(v,black,0,0,.089,.145,1.38,.03,.013);
 box(v,graphite,0,.708,-.027,.224,.019,.248,.009);
 box(v,silver,0,-.698,.044,.32,.03,.355,.013);
 for(const k of [-1,1])box(v,porcelain,k*.067,-.115,.105,.067,.911,.049,.015);
 const pipe=[[0,-.627,.172],[0,.23,.172]];
 tube(v,graphite,...pipe,.024);
 tube(v,0xe4e4e4,[0,-.454,.178],[0,.219,.178],.017);
 tube(v,black,[0,.266,.18],[0,.564,.18],.047);
 tube(v,0x4f5961,[0,.409,.18],[0,.542,.18],.036);
 tube(v,black,[-.057,.405,.144],[-.057,.528,.144],.015);
 for(const [z,r,depth,c] of [[.165,.097,.104,black],[.222,.091,.075,porcelain],[.265,.082,.024,steel],[.278,.072,.008,silver],[.284,.05,.005,0xcdd2d9]]){
  barrel(v,c,0,.354,z,r,depth)
 }
 rim(v,0x626874,0,.354,.281,.078,.004);
 box(v,black,0,-.586,.183,.057,.127,.074,.025);
 tube(v,graphite,[0,-.595,.188],[0,-.649,.291],.036);
 box(v,0x303338,0,-.659,.295,.317,.083,.141,.023);
 box(v,0x161b26,0,-.659,.364,.299,.067,.018,.008);
 tube(v,0x384459,[-.132,-.665,.381],[.132,-.665,.381],.025);
 for(let i=0;i<6;i++)line(v,[[-.13+i*.045,-.684,.405],[-.105+i*.045,-.645,.405]],0x9cacbe,.98);
 return v
}
function display(g){
 const frame=grp(g);frame.userData.group=1;
 for(const k of [-1,1]){
  box(frame,black,k*1.68,0,0,.025,1.904,.051);
  box(frame,black,0,k*.943,0,3.38,.025,.051);
  box(frame,graphite,k*1.576,1.046,.014,.17,.18,.137,.024)
 }
 const tag=tracker(g);tag.scale.setScalar(.79);tag.position.set(0,-1.196,.32);tag.userData.group=2;
 const chamber=grp(g);chamber.userData.group=3;vacuum(chamber);
 const wall=grp(g);wall.userData.group=4;
 for(const k of [-1,1]){
  for(const v of [-1,1])line(wall,[[k*1.663,v*.93,0],[k*1.663,v*.93,-2.2]],graphite);
  line(wall,[[k*1.66,.93,-2.2],[k*1.66,-.93,-2.2]],graphite);
  line(wall,[[-1.66,k*.93,-2.2],[1.66,k*.93,-2.2]],graphite);
  for(let j=0;j<26;j++)line(wall,[[-1.66,-.93,-j*.082],[1.66,-.93,-j*.082]],silver)
 }
 return {}
}
const cameraWork=['mosaic','array','structured','rig','sfm','light'];
function research(g,id){
 if(id==='array'||id==='structured'){
  const rig=grp(g);rig.rotation.set(.29,id==='array'?-.34:.41,-.054);
  for(let j=-1;j<=1;j++)for(let k=-1;k<=1;k++){
   const z=id==='array'?Math.cos(k*.79)*.47:0;
   camera(rig,k*.867,j*.662,z,(id==='array'?k*.58:0)-.16,.02,j===0&&k===0?.504:.405,j===0&&k===0?teal:blue);
   if(k<1)line(rig,[[k*.867,j*.662,z],[(k+1)*.867,j*.662,id==='array'?Math.cos((k+1)*.79)*.47:0]],0x096dfb,.8,.058);
   if(j<1)line(rig,[[k*.867,j*.662,z],[k*.867,(j+1)*.662,z]],0x0a9d91,.78,.05)
  }
  return {}
 }
 if(id==='rig'||id==='light'){
  const rig=grp(g);rig.rotation.set(.22,-.52,.01);
  camera(rig,0,.19,.34,-.16,-.035,1.08,teal);
  const ring=[];
  for(let i=0;i<=80;i++){
   let a=2*PI*i/80;ring.push([1.64*Math.sin(a),-.37,1.64*Math.cos(a)]);
   if(i%5===0)ball(rig,solid(i%2===0?teal:blue),...ring.at(-1),.037)
  }
  line(rig,ring,blue,.7);
  for(let i=-2;i<=2;i++){
   const a=i*.75,x=1.64*Math.sin(a),z=1.64*Math.cos(a);
   line(rig,[[0,-.4,0],[x,-.37,z]],blue,.6,.08);
   if(id==='light'){
    const plane=grp(rig,x,.055,z);plane.rotation.y=a;box(plane,0xbad9e8,0,0,0,.504,.36,.018);
    line(plane,[[-.25,-.16,.01],[0,.1,.01],[.23,-.16,.01]],teal,1)
   }
  }
  if(id==='rig'){
   tube(rig,graphite,[0,-.71,.31],[0,-.21,.31],.061);
   for(let i=0;i<3;i++)tube(rig,steel,[0,-.51,.31],[.63*Math.sin(i*PI*2/3),-.93,.31+.624*Math.cos(i*PI*2/3)],.038)
  }
  return {}
 }
 const dome=grp(g),multi=id==='mosaic'||id==='sfm',span=id==='structured'?1.17:id==='light'?1.48:1.33;
 const root=grp(dome,0,multi?-.18:-.22,-1.02);
 for(const a of [-.41,0,.41,.85,1.22]){
  const arc=[];for(let i=-42;i<=42;i++){const yaw=i*span/39;arc.push([1.62*Math.cos(a)*Math.sin(yaw),1.62*Math.sin(a),1.62*Math.cos(a)*Math.cos(yaw)])}
  line(root,arc,0x5c89be,.56)
 }
 for(let k=-4;k<=4;k++){
  const yaw=k*span/4;
  const arc=[];
  for(let j=-10;j<=28;j++){const a=j*PI/56;arc.push([1.62*Math.cos(a)*Math.sin(yaw),1.62*Math.sin(a),1.62*Math.cos(a)*Math.cos(yaw)])}
  line(root,arc,0x4275ae,.47);
  for(const j of [-1,1,2])ball(root,solid(0x4386d5),...arc[10+j*7],.023)
 }

 for(const k of [-1,0,1]){
  const theta=.719*k,px=1.62*Math.sin(theta),pz=1.62*Math.cos(theta);
  camera(root,px,0,pz,theta-.24,.14,k===0?.86:.59,k===0?teal:blue);

 }
 if(multi){
  const points=[],colors=[];
  for(let i=0;i<1650;i++){
   const x=(i%66-33)/25,y=Math.floor(i/66)/48;
   const h=.28*Math.exp(-6*(x-.24)**2)+.07*Math.cos(x*7);
   points.push(x,-.88+y*.5+h,1.27-y*.95);
   colors.push(.03+.28*h,.37+.56*y,.93-.85*y)
  }
  const geom=new T.BufferGeometry();geom.setAttribute('position',new T.Float32BufferAttribute(points,3));geom.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  dome.add(new T.Points(geom,new T.PointsMaterial({size:.019,vertexColors:true})))
 }
 if(id==='light'||id==='array')dome.rotation.y=.24;
 if(id==='sfm'){dome.rotation.y=-.42;dome.rotation.x=.26}
 if(id==='rig')dome.rotation.x=.24;
 dome.scale.setScalar(.91);return {}
}
function appliance(g,id){
 const main=grp(g),obj=washer(main,0,0,0,id==='mesh'?1:0);main.rotation.set(.20,id==='mesh'?.48:-.48,.01);
 const view=id==='views';
 main.scale.setScalar(view?.75:.99);
 if(view){
  const arc=[];
  for(let i=0;i<=110;i++){const a=i/110*PI*2;arc.push([Math.sin(a)*1.97,.09,Math.cos(a)*1.75])}
  line(main,arc,blue,.72);
  for(let k=0;k<18;k++)ball(main,solid(k%2?blue:teal),...arc[Math.floor(k*110/18)],.029);
  for(const sign of [-1,1]){
   const spot=[sign*1.68,.33,.96];
   camera(main,...spot,-sign*2.04,.14,.412);
   line(main,[spot,[sign*.385,.65,.62]],blue,.67,.054)
  }
 }
 return {}
}
function room(g,id){
 const a=grp(g);a.rotation.set(.31,-.52,0);a.scale.setScalar(.85);
 box(a,porcelain,0,-.81,0,2.93,.092,2.07,.035);
 for(let i=0;i<9;i++)line(a,[[-1.45,-.76,i*.23-1],[1.45,-.76,i*.23-1]],0xabb9c8,.63);
 box(a,0xacc5da,0,.14,-1.014,2.95,1.85,.085,.04);
 box(a,0xd5dfef,-1.424,.14,0,.08,1.85,2.07,.038);
 const tv=grp(a);tv.userData.group=5;box(tv,porcelain,.2,-.574,-.69,1.85,.32,.52,.036);
 box(tv,black,.2,.233,-.91,1.74,1,.049,.022);
 box(tv,glass,.2,.233,-.87,1.69,.956,.042,.02);
 for(let i=0;i<22;i++)line(tv,Array.from({length:43},(_,j)=>[(j-21)/26+.2,.23+Math.sin(j*.187+i*.09)*(.18+i*.004),-.841+i*.0005]),i<11?0x007aff:0x00c7ab,.85)
 box(a,0x6b8fb6,.1,-.76,.31,1.81,.018,1.03,.008);
 for(const k of [-1,1])tube(a,graphite,[.05+k*.39,-.76,.18],[.05+k*.39,-.42,.18],.028);
 box(a,0xf6d8b0,.05,-.398,.18,1.04,.064,.54,.031);
 for(const k of [-1,1])box(a,0xf1b866,-1,-.49,k*.293,.582,.39,.57,.12);
 box(a,0xeaa14b,-1.25,-.23,0,.192,.686,1.225,.091);
 tube(a,silver,[1.14,-.756,-.16],[1.14,.46,-.16],.025);ball(a,porcelain,1.14,.5,-.16,.175);
 if(id==='ar'){line(a,[[-.67,.869,-.77],[1.07,.869,-.77]],blue);for(const k of [-1,1])line(a,[[.2+k*.87,.8,-.77],[.2+k*.87,.937,-.77]],blue)}
 return {tv}
}
function make(id){
 if(scenes.has(id))return scenes.get(id);
 const g=grp(null);
 let obj;
 if(id==='agent'||id==='mesh')return null;
 if(id==='washer')obj=washer(g);
 else if(id==='cleaner')obj=vacuum(g);
 else if(id==='robot')obj=robot(g);
 else if(id==='display')obj=display(g);
 else if(cameraWork.includes(id))obj=research(g,id);
 else if(['views','nexa','agent','mesh'].includes(id))obj=appliance(g,id);
 else if(['scene','ar'].includes(id))obj=room(g,id);
 else return null;
 const s={g,id,...obj};scenes.set(id,s);return s
}
// Use the same appliance triangles for the placement study and its point cloud.
function rayHits(id,rays){
 const {g}=make(id),caster=new T.Raycaster(),hits=[];
 g.updateMatrixWorld(true);
 for(const {origin,direction} of rays){
  caster.set(origin,direction);
  const hit=caster.intersectObject(g,true)[0];
  if(hit)hits.push({origin,point:hit.point})
 }
 return hits
}
// Intersect triangles with parallel laser sheets. The sheet is oblique to the
// viewing direction, so the spacing of the dots conveys curvature and depth.
function sample(id,N){
 const entry=make(id);if(!entry)return null;
 const {g}=entry;g.updateMatrixWorld(true);
 const pool=[],segments=[];
 const size=640,unit=155,Z=new Float32Array(size*size).fill(-9);
 let seed=701;
 const rand=()=>((seed=seed*16807%2147483647)/2147483647);
 const sheet=p=>id==='robot'?p.y+.71*p.z-.74*Math.abs(p.x):p.y+p.z*.45+p.x*.07;
 const raster=p=>[unit*p.x+320,unit*p.y+320,p.z];
 function depth(A,B,C){
  const [x,y,z]=raster(A),[x1,y1,z1]=raster(B),[x2,y2,z2]=raster(C);
  const dx=x1-x,dy=y1-y,ex=x2-x,ey=y2-y,det=dx*ey-dy*ex;
  if(Math.abs(det)<1e-6)return;
  const l=Math.max(0,Math.ceil(Math.min(x,x1,x2))),r=Math.min(size-1,Math.max(x,x1,x2));
  const up=Math.max(0,Math.ceil(Math.min(y,y1,y2))),down=Math.min(size-1,Math.max(y,y1,y2));
  for(let j=up;j<=down;j++)for(let i=l;i<=r;i++){
   const f=((i-x)*ey-(j-y)*ex)/det,h=((j-y)*dx-(i-x)*dy)/det;
   if(f>=0&&h>=0&&f+h<=1){
    const index=i+j*size;Z[index]=Math.max(Z[index],z+(z1-z)*f+(z2-z)*h)
   }
  }
 }
 let length=0;
 function segment(a,b,tone,group,light,weight=1){
  const dist=a.distanceTo(b)*weight;
  if(dist>1e-7)segments.push([a,b,tone,group,light,length+=dist])
 }
 g.traverse(m=>{
  if(!(m.isMesh||m.isLine||m.isPoints))return;
  const {index,attributes:{position}}=m.geometry,n=index?.count||position.count;
  const read=i=>V().fromBufferAttribute(position,index?index.getX(i):i).applyMatrix4(m.matrixWorld);
  let group=0;for(let p=m;p;p=p.parent)if(p.userData.group)group=p.userData.group;
  const color=m.material.color;
  const tone=color.g>.38?0:color.b>.42&&color.r<.13?2:color.b<.12?1:4;
  if(!m.isMesh){
   let a=read(0);
   for(let i=1;i<n;i++){
    const end=read(i);
    if(!m.isPoints||i%66)segment(a,end,m.isPoints?2:group===4?5:3,group,0,m.isPoints?.65:group===4?.32:id==='views'?2.9:1.1);
    a=end
   }
   return
  }
  const inv=m.matrixWorld.determinant()<0?-1:1;
  const pitch=id==='robot'?.028:id==='display'?.017:.026;
  for(let i=0;i<n;i+=3){
   let a=read(i),b=read(i+1),c=read(i+2);
   const normal=V().crossVectors(V().subVectors(b,a),V().subVectors(c,a)).normalize().multiplyScalar(inv);
   if(normal.z>0)depth(a,b,c);
   if(sheet(a)>sheet(b))[a,b]=[b,a];
   if(sheet(b)>sheet(c))[b,c]=[c,b];
   if(sheet(a)>sheet(b))[a,b]=[b,a];
   const l=sheet(a),m=sheet(b),h=sheet(c),light=normal.x*.58-normal.y*.72-normal.z*.37;
   for(let n=Math.ceil(l/pitch);n*pitch<h;n++){
    const y=n*pitch,p=a.clone().lerp(c,(y-l)/(h-l));
    const q=y<m?a.clone().lerp(b,(y-l)/(m-l)):b.clone().lerp(c,(y-m)/(h-m));
    segment(p,q,tone,group,light,normal.z<-.01?.14:1)
   }
  }
 });
 let ix=0;
 for(let i=0;i<N;i++){
  const v=(i+.425+rand()*.15)/N*length;
  while(ix<segments.length-1&&v>segments[ix][5])ix++;
  const [a,b,k,group,light,to]=segments[ix],from=segments[ix-1]?.[5]||0;
  const r=a.clone().lerp(b,(v-from)/(to-from));
  const q=Math.round(320+r.x*unit)+Math.round(320+r.y*unit)*size;
  const hidden=k!==5&&k!==2&&Z[q]>r.z+.016;
  const edge=Z[q-2]<r.z-.038||Z[q+2]<r.z-.038||Z[q-2*size]<r.z-.038||Z[q+2*size]<r.z-.038;
  pool.push([r.x,r.y,r.z,k,group,light+(edge?.86:0),hidden?1:0])
 }
 // Match horizontal bands in rank order so nearby samples travel together during the scroll.
 pool.sort((a,b)=>a[1]-b[1]);
 const xyz=new Float32Array(N*3),shades=new Uint8Array(N),light=new Float32Array(N),hidden=new Uint8Array(N),parts=new Uint8Array(N);
 for(let start=0;start<N;start+=320){
  pool.slice(start,start+320).sort((a,b)=>a[0]-b[0]).forEach((p,k)=>{
   const i=start+k;xyz[i*3]=p[0];xyz[i*3+1]=p[1];xyz[i*3+2]=p[2];
   shades[i]=p[3];parts[i]=p[4];light[i]=p[5];hidden[i]=p[6]
  })
 }
 scenes.delete(id);
 return {id,xyz,shades,parts,light,hidden}
}
let slide=-.41,animation;
const states={robot:0},values={robot:0};
function setStep(id,n,duration=520){
 states[id]=n;
 cancelAnimationFrame(animation);
 const from=values[id]||0,start=performance.now();
 Object.assign(values,states);
 const tick=now=>{
  const a=reduce.matches||!duration?1:Math.max(0,Math.min((now-start)/duration,1));
  values[id]=from+(n-from)*a*a*(3-2*a);
  if(a===1&&id===shownId&&n===1&&from<1&&!reduce.matches)highlightCorrection();
  requestPaint();if(a<1)animation=requestAnimationFrame(tick)
 };tick(start)
}
function move(x){slide=Math.max(-1,Math.min(1,x));requestPaint()}
return {sample,rayHits,states,values,move,setStep,get slide(){return slide}}
})();
