// 星尘地球 v3：光点正交投影地球（示意分布，不是真实出生数据）。新增 pause()/resume()，离开首页与出生页后停掉 rAF。
function rng(seed){let s=seed>>>0||1;return()=>{s^=s<<13;s^=s>>>17;s^=s<<5;return((s>>>0)%1e6)/1e6}}
const BLOBS=[[23,80,7,8,9],[31,108,9,13,8],[12,104,7,8,4],[4,22,16,15,7],[9,2,5,9,4],[50,15,7,16,3],[40,-95,11,20,3],[-12,-58,14,11,3],[28,45,7,10,3],[36,138,3,4,1.2],[-4,114,4,14,3],[23.5,90,2,2.2,3],[-28,135,8,14,.6],[60,90,8,40,.8],[-25,25,6,8,1.5],[18,-98,6,8,1.5]];
function makeDots(n,seed=7){const r=rng(seed),tot=BLOBS.reduce((a,b)=>a+b[4],0),pts=[];
 const g=()=>{let u=0;for(let i=0;i<3;i++)u+=r();return(u-1.5)/.87};
 for(let i=0;i<n;i++){let x=r()*tot,b=BLOBS[0];for(const B of BLOBS){if((x-=B[4])<=0){b=B;break}}
  pts.push([ (b[0]+g()*b[2])*Math.PI/180,(b[1]+g()*b[3])*Math.PI/180, r()])}
 // Cache each unit vector once; camera rotation no longer recomputes the same
 // latitude/longitude trigonometry for every star on every frame.
 for(const d of pts){const cl=Math.cos(d[0]);d.push(cl*Math.cos(d[1]),cl*Math.sin(d[1]),Math.sin(d[0]));}
 return pts}
export function projectDot(d,camera){const [sinLat,cosLat,sinLon,cosLon]=camera,forward=d[3]*cosLon+d[4]*sinLon;return[d[4]*cosLon-d[3]*sinLon,sinLat*forward-cosLat*d[5],sinLat*d[5]+cosLat*forward];}
function Globe(cv,opt={}){const c=cv.getContext('2d');const dpr=Math.min(2,window.devicePixelRatio||1);
 const st={lon0:opt.lon0??60,lat0:opt.lat0??15,R:0,zoom:0,target:opt.target||null,spin:opt.spin??.06,t:0,cx:.5,cy:.5,dots:makeDots(opt.n||(innerWidth<600?4500:9000))};
 function size(){cv.width=cv.clientWidth*dpr;cv.height=cv.clientHeight*dpr}size();addEventListener('resize',size);
 function proj(lat,lon,lat0,lon0){const cl=Math.cos(lat),x=cl*Math.sin(lon-lon0),y=Math.cos(lat0)*Math.sin(lat)-Math.sin(lat0)*cl*Math.cos(lon-lon0),z=Math.sin(lat0)*Math.sin(lat)+Math.cos(lat0)*cl*Math.cos(lon-lon0);return[x,-y,z]}
 function draw(){const W=cv.width,H=cv.height;c.clearRect(0,0,W,H);
  const base=Math.min(W,H)*(opt.scale||.36),R=base*Math.exp(st.zoom*5.2);const cx=W*st.cx,cy=H*st.cy;
  const lat0=st.lat0*Math.PI/180,lon0=st.lon0*Math.PI/180,camera=[Math.sin(lat0),Math.cos(lat0),Math.sin(lon0),Math.cos(lon0)];
  // 大气光晕
  if(st.zoom<.6){const gr=c.createRadialGradient(cx,cy,R*.9,cx,cy,R*1.25);gr.addColorStop(0,'rgba(120,170,255,.16)');gr.addColorStop(1,'rgba(120,170,255,0)');c.fillStyle=gr;c.beginPath();c.arc(cx,cy,R*1.25,0,7);c.fill();
   c.fillStyle='rgba(20,34,60,.55)';c.beginPath();c.arc(cx,cy,R,0,7);c.fill()}
  const fade=Math.max(0,1-st.zoom*1.1);
  for(const d of st.dots){const p=projectDot(d,camera);if(p[2]<0)continue;const x=cx+p[0]*R,y=cy+p[1]*R;if(x<-20||y<-20||x>W+20||y>H+20)continue;
   const tw=.55+.45*Math.sin(st.t*2+d[2]*40);const a=(.25+.6*p[2])*tw*(.25+.75*fade);
   c.fillStyle=`rgba(255,${200+d[2]*55|0},${150+d[2]*90|0},${a})`;const s=(1+d[2]*1.2)*dpr*(1+st.zoom*3);c.fillRect(x,y,s,s)}
  if(st.target){const p=proj(st.target[0]*Math.PI/180,st.target[1]*Math.PI/180,lat0,lon0);if(p[2]>0){const x=cx+p[0]*R,y=cy+p[1]*R;
   const pulse=document.documentElement.dataset.soft==='1'?0.25:(st.t*0.8)%1;c.strokeStyle=`rgba(244,185,66,${1-pulse})`;c.lineWidth=1.5*dpr;c.beginPath();c.arc(x,y,(8+pulse*40)*dpr*(1+st.zoom*2),0,7);c.stroke();
   const g2=c.createRadialGradient(x,y,0,x,y,22*dpr*(1+st.zoom*4));g2.addColorStop(0,'rgba(255,230,160,1)');g2.addColorStop(.25,'rgba(244,185,66,.7)');g2.addColorStop(1,'rgba(244,185,66,0)');c.fillStyle=g2;c.beginPath();c.arc(x,y,22*dpr*(1+st.zoom*4),0,7);c.fill()}}
 }
 // Keep simulation time on rAF; limit decorative canvas repainting to 30fps.
 let last=performance.now(),lastDraw=-Infinity,raf=0;function loop(now){const dt=Math.min(.05,(now-last)/1000);last=now;st.t+=dt;if(!st.lock)st.lon0+=st.spin*dt*60*.25;if(st.onTick)st.onTick(dt);if(now-lastDraw>=1000/30-1){draw();lastDraw=now;}raf=requestAnimationFrame(loop)}
 st.pause=()=>{cancelAnimationFrame(raf);raf=0};st.resume=()=>{if(!raf){last=performance.now();raf=requestAnimationFrame(loop)}};st.draw=draw;st.resume();
 document.addEventListener('visibilitychange',()=>{if(document.hidden)st.pause();else if(st.active)st.resume()});
 return st}

export function createGlobe(cv){const st=Globe(cv,{n:innerWidth<600?2600:4800,scale:.36});st.active=!matchMedia("(prefers-reduced-motion:reduce)").matches;const pause=st.pause,resume=st.resume;st.pause=()=>{st.active=false;pause();st.draw();};st.resume=()=>{st.active=true;resume();};if(!st.active)st.pause();return st;}
