// SPDX-License-Identifier: MIT
// Copyright (c) 2026 喵老弟 / MarkMFFF

"use strict";
// ================= helpers =================
const fl=Math.floor, rd=Math.round, PI=Math.PI, D2R=PI/180;
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
function R(g,x,y,w,h,c){g.fillStyle=c;g.fillRect(fl(x),fl(y),fl(w),fl(h))}
function P(g,x,y,c){g.fillStyle=c;g.fillRect(fl(x),fl(y),1,1)}

function disc(g,cx,cy,r,c){cx=rd(cx);cy=rd(cy);r=rd(r);g.fillStyle=c;if(r<=0){g.fillRect(cx,cy,1,1);return}
  for(let y=-r;y<=r;y++){const w=fl(Math.sqrt(r*r-y*y)+0.35);g.fillRect(cx-w,cy+y,w*2+1,1)}}
function ell(g,cx,cy,rx,ry,c){cx=rd(cx);cy=rd(cy);g.fillStyle=c;if(ry<1){g.fillRect(cx-rx,cy,rx*2+1,1);return}
  for(let y=-ry;y<=ry;y++){const w=fl(rx*Math.sqrt(Math.max(0,1-(y*y)/(ry*ry)))+0.3);g.fillRect(cx-w,cy+y,w*2+1,1)}}

function poly(g,pts,c){let y0=1e9,y1=-1e9;for(const p of pts){if(p[1]<y0)y0=p[1];if(p[1]>y1)y1=p[1]}g.fillStyle=c;
  for(let y=fl(y0);y<=Math.ceil(y1);y++){const yc=y+0.5,xs=[];
    for(let i=0,j=pts.length-1;i<pts.length;j=i++){const a=pts[i],b=pts[j];if((a[1]>yc)!==(b[1]>yc))xs.push(a[0]+(yc-a[1])/(b[1]-a[1])*(b[0]-a[0]))}
    xs.sort((a,b)=>a-b);for(let k=0;k+1<xs.length;k+=2){const xa=rd(xs[k]),xb=rd(xs[k+1]);if(xb>xa)g.fillRect(xa,y,xb-xa,1)}}}
function hash(a,b,c){let h=Math.imul(a|0,374761393)^Math.imul((b|0)+0x9e37,668265263)^Math.imul((c|0)+0x7f4a,1274126177);
  h=Math.imul(h^(h>>>13),1103515245);h^=h>>>16;h=Math.imul(h,0x45d9f3b);h^=h>>>15;return (h>>>0)/4294967296}
function rng(s){return function(){s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const hx=h=>[parseInt(h.slice(1,3),16),parseInt(h.slice(3,5),16),parseInt(h.slice(5,7),16)];
const toH=a=>'#'+a.map(v=>clamp(rd(v),0,255).toString(16).padStart(2,'0')).join('');
function mix(a,b,t){const A=hx(a),B=hx(b);return toH(A.map((v,i)=>v+(B[i]-v)*t))}


const SAMPLES=[];

// ================= cinema helpers =================
// bitmap CJK text: rasterize once with the system font, keep only pixels over an alpha threshold (no anti-aliasing reaches the stage)
const ZC={};
function zglyphs(str,size,bold){const key=str+'|'+size+'|'+(bold?1:0);if(ZC[key])return ZC[key];
  // supersample 4x, then keep a pixel when enough of its cell is covered: cleaner strokes than thresholding a small render
  const K=4,c=document.createElement('canvas'),tg=c.getContext('2d'),f=`${bold?'bold ':''}${size*K}px "PingFang SC","Hiragino Sans GB","Noto Sans SC","Microsoft YaHei","WenQuanYi Zen Hei",sans-serif`;
  tg.font=f;const w=Math.ceil(tg.measureText(str).width/K)+2,h=size+4;c.width=w*K;c.height=h*K;tg.font=f;tg.textBaseline='top';tg.fillStyle='#fff';tg.fillText(str,K,K);
  const d=tg.getImageData(0,0,w*K,h*K).data,px=[];for(let y=0;y<h;y++)for(let x=0;x<w;x++){let s=0;for(let j=0;j<K;j++)for(let i=0;i<K;i++)s+=d[((y*K+j)*w*K+x*K+i)*4+3];if(s/(K*K*255)>(bold?0.42:0.3))px.push(x,y)}
  return ZC[key]={w,h,px}}
function ztxt(g,str,x,y,c,size,oc,align,bold){const G=zglyphs(str,size||10,bold);if(align==='c')x-=fl(G.w/2);else if(align==='r')x-=G.w;x=rd(x);y=rd(y);const p=G.px;
  if(oc){g.fillStyle=oc;for(let i=0;i<p.length;i+=2){g.fillRect(x+p[i]-1,y+p[i+1],3,1);g.fillRect(x+p[i],y+p[i+1]-1,1,3)}}
  g.fillStyle=c;for(let i=0;i<p.length;i+=2)g.fillRect(x+p[i],y+p[i+1],1,1);return G.w}


// ================= masterwork helpers =================
function mkc(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');x.imageSmoothingEnabled=false;return[c,x]}


// ================= new frontiers: shared sound (copied from world-styles/modern-genres g0_sound.js) =================
// everything is synthesised in the browser: noise beds through filters, oscillators, a generated reverb; nothing is loaded
let SND=null,SND_WANT=false,SND_LAST=0;
function sndOn(ctx0){if(SND)return SND;let ctx=ctx0;if(!ctx){try{ctx=new (window.AudioContext||window.webkitAudioContext)()}catch(e){return null}}
  const sr=ctx.sampleRate,master=ctx.createGain();master.gain.value=ctx0?0.8:0;master.connect(ctx.destination);
  const lp=ctx.createBiquadFilter();lp.type='lowpass';lp.frequency.value=18000;lp.Q.value=0.5;lp.connect(master);
  const bus=ctx.createGain();bus.gain.value=1;bus.connect(lp);
  const ir=ctx.createBuffer(2,sr*3,sr);for(let c=0;c<2;c++){const d=ir.getChannelData(c);for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/d.length,2.6)*(i<sr*0.01?i/(sr*0.01):1)}
  const rev=ctx.createConvolver();rev.buffer=ir;const revG=ctx.createGain();revG.gain.value=0.6;rev.connect(revG);revG.connect(bus);
  const nb=(len,brown)=>{const b=ctx.createBuffer(1,sr*len,sr),d=b.getChannelData(0);let l=0;for(let i=0;i<d.length;i++){const w=Math.random()*2-1;if(brown){l=(l+0.02*w)/1.02;d[i]=l*3.5}else d[i]=w}return b};
  SND={ctx,master,bus,lp,rev,white:nb(2,false),brown:nb(4,true),beds:{},vol:0,clock:null,ks:new Map(),
    at(){return this.clock!=null?this.clock:this.ctx.currentTime+0.03}};
  if(!ctx0){ctx.resume&&ctx.resume();
    // the sound follows the picture: when the animation stops ticking (paused, tab hidden) it fades out
    SND.iv=setInterval(()=>{if(!SND)return;const live=performance.now()-SND_LAST<220,target=live?0.8:0;if(target!==SND.vol){SND.vol=target;const now=SND.ctx.currentTime;SND.master.gain.cancelScheduledValues(now);SND.master.gain.setTargetAtTime(target,now,live?0.12:0.04)}},60)}
  return SND}
function sndOff(){if(!SND)return;clearInterval(SND.iv);try{SND.ctx.close()}catch(e){}SND=null}
const SND_CTL={type:'toggle',key:'sound',label:'Sound',get def(){return SND_WANT}};
function sndInit(S){S.pu=null;if(S.opt.sound)sndOn()}
function sndOpt(S,k){if(k!=='sound')return;SND_WANT=!!S.opt.sound;if(SND_WANT)sndOn();else sndOff()}
// called from a piece's tick: works out the previous frame so events fire once when the loop crosses them
function sndTick(S,LOOPT,fn){if(!SND||!S.opt.sound)return;SND_LAST=performance.now();const u=S.t%LOOPT;let pu=S.pu==null?u-1:S.pu;
  if(u<pu)pu=(pu>=LOOPT-3&&u<3)?-1:u-1;else if(u-pu>30)pu=u-1;S.pu=u;fn(SND,S,u,pu,S.t)}
const crossed=(pu,u,x)=>pu<x&&u>=x;
// ---- building blocks ----
function bed(A,name,src,ft,f,q,freq){let b=A.beds[name];if(b)return b;const c=A.ctx;let s;
  if(src==='white'||src==='brown'){s=c.createBufferSource();s.buffer=A[src];s.loop=true;s.loopStart=Math.random()}else{s=c.createOscillator();s.type=src;s.frequency.value=freq||110}
  const fi=c.createBiquadFilter();fi.type=ft;fi.frequency.value=f;fi.Q.value=q||0.7;const g=c.createGain();g.gain.value=0;s.connect(fi);fi.connect(g);g.connect(A.bus);s.start();
  return A.beds[name]={s,f:fi,g}}
function bset(A,name,vol,f,tc,freq){const b=A.beds[name];if(!b)return;const t=A.at();b.g.gain.setTargetAtTime(Math.max(0,vol),t,tc||0.25);if(f)b.f.frequency.setTargetAtTime(f,t,tc||0.25);if(freq&&b.s.frequency)b.s.frequency.setTargetAtTime(freq,t,tc||0.25)}
function env(A,node,t0,a,peak,dur,out,wet){const g=A.ctx.createGain();g.gain.setValueAtTime(0.0001,t0);g.gain.linearRampToValueAtTime(peak,t0+a);g.gain.exponentialRampToValueAtTime(0.0001,t0+a+dur);node.connect(g);g.connect(out||A.bus);
  if(wet){const w=A.ctx.createGain();w.gain.value=wet;g.connect(w);w.connect(A.rev)}return g}
function tone(A,type,f,t0,dur,vol,o){o=o||{};const c=A.ctx,s=c.createOscillator();s.type=type;s.frequency.setValueAtTime(f,t0);if(o.to)s.frequency.exponentialRampToValueAtTime(o.to,t0+(o.glide||dur));if(o.det)s.detune.value=o.det;
  let n=s;if(o.ft){const fi=c.createBiquadFilter();fi.type=o.ft;fi.frequency.value=o.ff;fi.Q.value=o.q||0.7;s.connect(fi);n=fi}env(A,n,t0,o.a||0.005,vol,dur,null,o.wet);s.start(t0);s.stop(t0+(o.a||0.005)+dur+0.05)}
function noise(A,t0,dur,vol,ft,f,o){o=o||{};const c=A.ctx,s=c.createBufferSource();s.buffer=o.brown?A.brown:A.white;s.loop=true;const fi=c.createBiquadFilter();fi.type=ft;fi.frequency.setValueAtTime(f,t0);if(o.to)fi.frequency.exponentialRampToValueAtTime(o.to,t0+(o.glide||dur));fi.Q.value=o.q||0.7;s.connect(fi);
  env(A,fi,t0,o.a||0.003,vol,dur,null,o.wet);s.start(t0,Math.random()*1.5);s.stop(t0+(o.a||0.003)+dur+0.05)}

// a plucked string (Karplus-Strong), rendered once per pitch
function pluck(A,t0,f,vol,wet,out){const c=A.ctx,key=Math.round(f*10);let b=A.ks.get(key);if(!b){const sr=c.sampleRate,N=Math.round(sr/f),len=Math.floor(sr*2.8);b=c.createBuffer(1,len,sr);const d=b.getChannelData(0);
    for(let i=0;i<N;i++)d[i]=Math.random()*2-1;d[N]=d[0];for(let i=N+1;i<len;i++)d[i]=0.4985*(d[i-N]+d[i-N-1]);A.ks.set(key,b)}
  const s=c.createBufferSource();s.buffer=b;const g=c.createGain();g.gain.value=vol;s.connect(g);g.connect(out||A.bus);if(wet){const w=c.createGain();w.gain.value=wet;g.connect(w);w.connect(out?A.master:A.rev)}s.start(t0)}
// a slow analogue-style pad: detuned saws through a lowpass
function pad(A,t0,freqs,dur,vol,o){o=o||{};const c=A.ctx;for(const f of freqs)for(const det of [-7,6]){const s=c.createOscillator();s.type=o.type||'sawtooth';s.frequency.value=f;s.detune.value=det;
    const fi=c.createBiquadFilter();fi.type='lowpass';fi.frequency.setValueAtTime(o.ff||800,t0);fi.Q.value=0.6;const g=c.createGain();const at=o.a||2;
    g.gain.setValueAtTime(0.0001,t0);g.gain.linearRampToValueAtTime(vol,t0+at);g.gain.setValueAtTime(vol,t0+dur-(o.r||2));g.gain.linearRampToValueAtTime(0.0001,t0+dur);
    s.connect(fi);fi.connect(g);g.connect(A.bus);const w=c.createGain();w.gain.value=o.wet==null?0.7:o.wet;g.connect(w);w.connect(A.rev);s.start(t0);s.stop(t0+dur+0.1)}}
const mtof=m=>440*Math.pow(2,(m-69)/12);

// ================= E1. 水写的字 =================
// a digital water curtain: 128 valves on a steel rail release single drops. Every pixel is a drop of water that is
// falling right now; a picture is printed row by row (bottom row first) and stretches as it accelerates towards the
// grate. The whole show is a valve schedule (frame x nozzle -> colour), so any frame can be drawn from time alone.


// ================= E2. 八音盒纸带 =================
// a crank music box reads a punched paper strip. Each hole is one pixel of a picture AND one note: the row is the pitch,
// the column is the time. Melody, a moon, a sleeping cat, 生日快乐 and a cake are all punched into one looped strip.
// The 24 lanes are tuned to a pentatonic scale, so any picture punched into the strip sounds kind.


// ================= E3. 用字画画 =================
// an old Chinese typewriter types a picture of 《枫桥夜泊》 where every pixel is a character, and every character is the word
// for what it depicts: the moon is made of 月, the river of 江, the maples of 枫, the bell's sound drifting to the boat of 声.
// The typing starts slow (you see the lever pick each slug from the tray) and turns into a time-lapse as the camera pulls back.


// ================= E4. 杂物的影子 =================
// a heap of junk on a turntable under a gallery spotlight. The heap is a voxel set built so that its shadow along one axis
// is two people sitting back to back, and along the other axis the same two people turned to face each other, hands joined.
// Every voxel is kept only where both pictures agree, then most of them are carved away while each shadow ray stays blocked,
// so from the front it is a chaotic pile of cans, bottles, toys and wood; only the shadow knows what it is.
(function(){
const W=480,H=270,LOOP=1440;
const NX=40,NY=48,NZ=40;
// ---------- the two pictures (40 wide x 48 tall, row 0 at the top) ----------
function silhouette(parts){const m=new Uint8Array(NX*NY);for(let y=0;y<NY;y++)for(let x=0;x<NX;x++){const px=x+0.5,py=y+0.5;for(const p of parts){let inside=false;
  if(p[0]==='c'){const [,ax,ay,bx,by,r]=p;const dx=bx-ax,dy=by-ay,L2=dx*dx+dy*dy;const t=L2?clamp(((px-ax)*dx+(py-ay)*dy)/L2,0,1):0;const qx=px-ax-dx*t,qy=py-ay-dy*t;inside=qx*qx+qy*qy<=r*r}
  else if(p[0]==='e'){const [,cx,cy,rx,ry]=p;inside=((px-cx)/rx)**2+((py-cy)/ry)**2<=1}
  else if(p[0]==='b'){const [,x0,y0,x1,y1]=p;inside=px>=x0&&px<x1&&py>=y0&&py<y1}
  if(inside){m[y*NX+x]=1;break}}}return m}
// A: back to back. she (left) faces left, hugging her knees; he (right) faces right, leaning back
const PA=silhouette([
  ['e',13,10,4.3,4.6],['c',16,6,18.5,16,2.6],['c',15.5,16,17.5,32,4.6],['c',16,32,6.5,30,3.4],['c',6.5,30,5.5,44,2.4],['b',3,43,8,45.5],['c',13.5,19,7.5,28,1.8],// her
  ['e',27,9,4.6,4.8],['c',24.5,16,23,32,4.9],['c',24,32,33,31,3.6],['c',33,31,34,44,2.5],['b',32,43,38,45.5],['c',25.5,18,31,26,1.9],['c',31,26,33,29,1.7],// him
  ['b',11,34,29,46],['b',9,46,31,48]]);// the crate they sit on
// B: facing each other, hands joined, a little heart between them
const PB=silhouette([
  ['e',11.5,10,4.3,4.6],['c',9,6,7,15,2.4],['c',10.5,16,11.5,32,4.6],['c',12,32,19,31,3.4],['c',19,31,18.5,44,2.4],['b',17,43,22,45.5],['c',13,18,19,24,1.8],// her
  ['e',28.5,9,4.6,4.8],['c',29.5,16,28.5,32,4.9],['c',28,32,21.5,31,3.6],['c',21.5,31,21.5,44,2.5],['b',20,43,25,45.5],['c',27,18,21,24,1.9],// him
  ['e',20,3.6,1.6,1.5],['e',18.4,2.4,1.3,1.2],['e',21.6,2.4,1.3,1.2],
  ['b',8,34,32,46],['b',6,46,34,48]]);
// ---------- the sculpture: intersect, then carve ----------
const VOX=new Uint8Array(NX*NY*NZ),vi=(x,y,z)=>(y*NZ+z)*NX+x;
let LIST=null;// [x,y,z,colour index]
function build(){
  for(let y=0;y<NY;y++)for(let z=0;z<NZ;z++)for(let x=0;x<NX;x++)if(PA[y*NX+x]&&PB[y*NX+z])VOX[vi(x,y,z)]=1;
  // ray counts: along z for each (x,y) (picture A) and along x for each (z,y) (picture B)
  const ca=new Int16Array(NX*NY),cb=new Int16Array(NZ*NY);for(let y=0;y<NY;y++)for(let z=0;z<NZ;z++)for(let x=0;x<NX;x++)if(VOX[vi(x,y,z)]){ca[y*NX+x]++;cb[y*NZ+z]++}
  const order=[];for(let y=0;y<NY;y++)for(let z=0;z<NZ;z++)for(let x=0;x<NX;x++)if(VOX[vi(x,y,z)])order.push([x,y,z]);
  const r=rng(41);for(let i=order.length-1;i>0;i--){const j=fl(r()*(i+1));const tmp=order[i];order[i]=order[j];order[j]=tmp}
  for(const [x,y,z] of order){// keep the crate fairly solid; carve the rest hard
    const keep=y>=34?0.55:0.12;if(r()<keep)continue;if(ca[y*NX+x]>1&&cb[y*NZ+z]>1){VOX[vi(x,y,z)]=0;ca[y*NX+x]--;cb[y*NZ+z]--}}
  // junk objects: nearest of a few seeds decides what each voxel is part of
  const seeds=[];const r2=rng(7);for(let i=0;i<34;i++)seeds.push([r2()*NX,r2()*NY*0.75,r2()*NZ,fl(r2()*JUNK.length)]);
  LIST=[];for(let y=0;y<NY;y++)for(let z=0;z<NZ;z++)for(let x=0;x<NX;x++){if(!VOX[vi(x,y,z)])continue;let best=1e9,ty=0;
    if(y>=34)ty=(x+z)%7<3?0:1;// crate planks
    else for(const s of seeds){const d=(x-s[0])**2+(y-s[1])**2*0.6+(z-s[2])**2;if(d<best){best=d;ty=s[3]}}
    const k=hash(x*3+y,z,ty)<0.2?1:0;LIST.push([x-NX/2+0.5,y,z-NZ/2+0.5,ty,k,VOX[vi(x,y-1>=0?y-1:0,z)]&&y>0])}
  // how much of each picture survives (for the info line)
  let la=0,lb=0;for(let i=0;i<NX*NY;i++)if(PA[i]&&!ca[i])la++;for(let y=0;y<NY;y++)for(let z=0;z<NZ;z++)if(PB[y*NX+z]&&!cb[y*NZ+z])lb++;STATS={n:LIST.length,la,lb}}
let STATS=null;
// junk colours: [lit face, mid, dark]
const JUNK=[['#b07a48','#8a5a34','#5a3a20'],['#c89a5a','#a07840','#6a4a28'],// crate wood
  ['#d84a3a','#a83028','#6a1c18'],['#c8ccd4','#9a9ea8','#5a5e68'],['#4aa86a','#2e7a4a','#1a4a2e'],['#e8c43a','#c09a20','#7a6014'],['#4a7ad8','#2e54a8','#1a3068'],['#e8e0d0','#b8b0a0','#7a7468'],['#8a5ad0','#6a3aa8','#3e2268'],['#d88a3a','#a8642a','#6a3e18']];
// ---------- turntable angle (degrees) with holds at the two readings ----------
const PHI=16;// the light comes from the front left
const KEYS=[[0,PHI+38],[96,PHI+38],[300,PHI],[470,PHI],[650,PHI+90],[830,PHI+90],[1010,PHI+180],[1080,PHI+180],[1250,PHI+270],[1320,PHI+270],[LOOP,PHI+38+360]];
function angle(t){let k=0;while(k<KEYS.length-2&&KEYS[k+1][0]<=t)k++;const a=KEYS[k],b=KEYS[k+1];const u=clamp((t-a[0])/(b[0]-a[0]),0,1);const e=u<0.5?2*u*u:1-2*(1-u)*(1-u);return a[1]+(b[1]-a[1])*e}
function lightK(t){if(t<40)return 0;if(t<56)return Math.round((t-40)/16*3)/3;if(t>LOOP-40)return Math.max(0,Math.round((LOOP-t)/24*3)/3);return 1}
// ---------- the gallery ----------
const VS=3,CX=176,BASEY=206;// voxel size in px; sculpture centre x; floor line under the crate
const WALL=['#2a2a30','#3a3a42'],SPOT=[['#d8d2c4','#c8c2b4','#b0aa9c','#948e82'],['#2a2a30','#2e2e36','#33333c','#383842']];
let BGs=null;
function drawRoom(g,lk,t){// wall: dark; the spotlight's ellipse in stepped rings; the shadow is the unlit wall
  R(g,0,0,W,214,'#24242a');R(g,0,214,W,H-214,'#1a1816');
  if(lk>0){const ex=318,ey=118,rx=150,ry=112;for(let y=0;y<214;y++)for(let x=0;x<W;x++){const d=Math.hypot((x-ex)/rx,(y-ey)/ry);if(d>1.25)continue;const lvl=d<0.62?0:d<0.86?1:d<1.06?2:3;
      const lit=SPOT[0][lvl],dk=SPOT[1][lvl];g.fillStyle=lk>=1?lit:lk>0.6?mix(lit,'#24242a',0.35):mix(lit,'#24242a',0.65);g.fillRect(x,y,1,1)}
    // floor pool of light
    for(let y=214;y<H;y++)for(let x=60;x<340;x++){const d=Math.hypot((x-190)/130,(y-236)/30);if(d<1){g.fillStyle=d<0.6?(lk>=1?'#4a443c':'#2e2a26'):(lk>=1?'#36322c':'#24201c');g.fillRect(x,y,1,1)}}}
  // skirting, the track light, the label
  R(g,0,212,W,2,'#16161a');R(g,20,10,200,3,'#101012');const lx=42,ly=13;R(g,lx-2,ly,4,6,'#101012');poly(g,[[lx-6,ly+6],[lx+8,ly+3],[lx+14,ly+14],[lx-2,ly+18]],'#1a1a1e');if(lk>0)poly(g,[[lx+8,ly+6],[lx+13,ly+13],[lx+1,ly+16]],lk>=1?'#fff4d0':'#a89a70');
  R(g,384,150,58,26,lk>0?'#d8d2c4':'#3a3a40');if(lk>0){ztxt(g,'Together.',388,152,'#2a2622',8);ztxt(g,'Picked up groceries, wires.',388,163,'#5a544c',8)}}
// the plinth and turntable
function plinth(g,lk,ang){const c=lk>0?['#e8e4dc','#c8c4bc','#9a968e']:['#3a3a40','#2e2e34','#26262a'];
  R(g,CX-60,BASEY+4,120,40,c[1]);R(g,CX-60,BASEY+4,120,2,c[0]);R(g,CX+52,BASEY+4,8,40,c[2]);
  ell(g,CX,BASEY+4,64,7,'#5a5a62');ell(g,CX,BASEY+3,64,7,'#8a8a92');ell(g,CX,BASEY+2,62,6,lk>0?'#a8a8b0':'#4a4a50');
  for(let i=0;i<12;i++){const a=(ang+i*30)*D2R;const x=CX+Math.cos(a)*58,y=BASEY+2+Math.sin(a)*5.5;if(Math.sin(a)>0)P(g,x,y,'#5a5a62')}}
const ROOMC={};
function draw(S,g){if(!LIST)build();const t=((S.t%LOOP)+LOOP)%LOOP;const ang=angle(t),lk=lightK(t);
  const rk=Math.round(lk*3);if(!ROOMC[rk]){const [c,x]=mkc(W,H);drawRoom(x,rk/3,0);ROOMC[rk]=c}g.drawImage(ROOMC[rk],0,0);
  const th=ang*D2R,ct=Math.cos(th),st=Math.sin(th);
  // world coords: X right, Y down (row), Z into the wall. Light: parallel, along (sin PHI, 0, cos PHI)
  const tp=Math.tan(PHI*D2R),ZW=70,SC=1.32,SX=318,SY=118;
  const ox=CX,oy=BASEY-NY*VS;
  // the shadow on the wall
  if(lk>0){const sh=lk>=1?'#3e3c40':'#2c2c32';g.fillStyle=sh;const sz=Math.ceil(VS*SC)+1;
    for(const v of LIST){const X=v[0]*ct+v[2]*st,Z=-v[0]*st+v[2]*ct;const xw=(X-Z*tp)*VS*SC,yw=(v[1]-NY/2)*VS*SC;
      const sx=Math.round(SX+xw),sy=Math.round(SY+yw);g.fillRect(sx,sy,sz,sz)}}
  // the crate's shadow on the floor and the plinth
  plinth(g,lk,ang);
  // the voxels, far to near, bottom to top
  const draws=LIST.map(v=>{const X=v[0]*ct+v[2]*st,Z=-v[0]*st+v[2]*ct;return [X,v[1],Z,v]});draws.sort((a,b)=>b[2]-a[2]||b[1]-a[1]);
  for(const [X,Y,Z,v] of draws){const sx=Math.round(ox+X*VS),sy=Math.round(oy+Y*VS-Z*0.55);const col=JUNK[v[3]];
    // faces: the side turned to the light is lit; the others mid / dark
    const lit=lk>0;const front=lit?(Math.cos(th+0.3)>0?col[1]:col[2]):'#1e1e24',top=lit?col[0]:'#2a2a30';
    g.fillStyle=front;g.fillRect(sx,sy,VS,VS);g.fillStyle=top;g.fillRect(sx,sy,VS,1);if(lit&&v[4]){g.fillStyle=col[0];g.fillRect(sx,sy,1,VS)}}
  // a visitor on the bench in the foreground
  const vb=[60,250];R(g,0,252,170,18,'#0c0c0e');R(g,0,250,170,2,'#18181c');
  disc(g,vb[0]+40,vb[1]-40,12,'#0a0a0c');poly(g,[[vb[0]+12,H],[vb[0]+20,vb[1]-24],[vb[0]+58,vb[1]-26],[vb[0]+70,H]],'#0a0a0c');if(lk>0){R(g,vb[0]+46,vb[1]-52,6,1,'#3a3630');R(g,vb[0]+50,vb[1]-51,3,6,'#2a2622')}
}
// ---------- sound ----------
function sound(A,S,u,pu,t){const T=A.at();bed(A,'hum','sawtooth','lowpass',180,0.6,50);bed(A,'motor','brown','bandpass',220,3);bed(A,'room','brown','lowpass',300,0.5);
  const moving=Math.abs(angle(u)-angle(Math.max(0,u-1)))>0.02;bset(A,'hum',0.012);bset(A,'room',0.03);bset(A,'motor',moving?0.05:0,null,0.2);
  if(crossed(pu,u,40)){noise(A,T,0.04,0.12,'bandpass',2500,{q:2});tone(A,'square',60,T,0.08,0.03,{ft:'lowpass',ff:300})}
  if(crossed(pu,u,LOOP-40))noise(A,T,0.04,0.1,'bandpass',2200,{q:2});
  if(crossed(pu,u,300))pad(A,T,[mtof(57),mtof(64),mtof(69)],6,0.025,{ff:900});
  if(crossed(pu,u,650)){pad(A,T,[mtof(60),mtof(64),mtof(67),mtof(72)],7,0.03,{ff:1400});[72,76,79,84].forEach((m,i)=>pluck(A,T+0.6+i*0.3,mtof(m),0.05,0.6))}
  if(crossed(pu,u,1010))pad(A,T,[mtof(57),mtof(64),mtof(69)],5,0.022,{ff:800});if(crossed(pu,u,1250))pad(A,T,[mtof(60),mtof(67),mtof(72)],5,0.025,{ff:1200})}
SAMPLES.push({id:'shadow',name:'The shadow of the groceries.',w:W,h:H,thumb:640,
  tags:['Every pixel is a sundry thing.','Two clippings at three-dimensional intersections.','Keeps the body mass where every light is blocked.','The rest of it’s gone.','Look at the front, it’s a mess.','To a certain angle, the shadow is back to back.','Turn 90 degrees, they’re holding hands face to face.'],
  about:'On the night of the gallery, a lamp shines on a pile of groceries: a can, a bottle, a toy, wood, old shoes, welded in a wooden box. It does this: two clips, one on the back, one on the back, one on the back, the other on the face, and the other on the other hand, the other on the face, the other on the hands, and the other two on the other side, with only two clips in three-dimensionals, and the bulk of the squares, as long as each light is blocked by at least one square. So looking at the front is nothing, turning to one angle, the shadow on the wall is two on the back; then turning',
  controls:[SND_CTL,{type:'button',label:'Turn on the light.',act(s){s.t=0}},{type:'button',label:'Back to back.',act(s){s.t=300}},{type:'button',label:'Face-to-face.',act(s){s.t=650}},{type:'button',label:'Turn around again.',act(s){s.t=830}}],
  init(s){sndInit(s)},onOpt(s,k){sndOpt(s,k)},onLeave:sndOff,tick(s){sndTick(s,LOOP,sound)},draw,
  info(s){const t=((s.t%LOOP)+LOOP)%LOOP;return 'No. '+fl(t/24)+'Second / 60.'+(((Math.round(angle(t)-PHI)%360)+360)%360)+'° · '+(STATS?STATS.n+'':'')}});
})();

// ================= E5. 稻田画 =================
// rice-paddy art: every pixel of the picture is a rice plant, and the varieties (green, purple, yellow, red, pale) are planted
// so that the picture is only right from the viewing tower. The field is rendered by casting a ray per screen pixel onto the
// ground, so the same planting is seen from the tower, from the dike (squashed and wrong), and from straight above (stretched).
// One season: flooding, planting by hand, growing, wind, ripening, harvest, flooding again.


// ================= E6. 千机夜空 =================
// a Mid-Autumn drone show over a lake: 1200 drones, each one a single pixel of light in 3D space. They lift off a barge,
// become a rippling sheet, a turning globe, a humpback whale that swims across the sky and dives into the lake, a splash,
// the moon with its rabbit, 中秋快乐, fireworks, and land again. Each drone keeps its identity: shapes are matched by rank so
// the flights between shapes sweep instead of crossing at random. The lake mirrors whatever is low enough to reflect.


// ================= player =================
const cv=document.getElementById('cv'),g=cv.getContext('2d'),stage=document.getElementById('stage');
const $=id=>document.getElementById(id);
let cur=0,S=null,paused=false,speed=1,acc=0,last=performance.now(),visible=true;
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;if(reduce)paused=true;
function newState(def){const s={t:0,opt:{}};for(const c of def.controls||[])if(c.key)s.opt[c.key]=c.def;def.init(s);return s}
function fit(){const d=SAMPLES[cur],aw=stage.clientWidth-2,ah=Math.max(200,innerHeight*0.66);let sc=Math.min(aw/d.w,ah/d.h);if(sc>=2)sc=fl(sc);
  cv.style.width=fl(d.w*sc)+'px';cv.style.height=fl(d.h*sc)+'px';S.scale=sc}
function render(){g.imageSmoothingEnabled=false;SAMPLES[cur].draw(S,g);syncUI()}
function syncUI(){const d=SAMPLES[cur];$('info').textContent=(d.info?d.info(S)+' · ':'')+`${d.w}×${d.h}`+(S.scale>=2?` ×${S.scale}`:'');
  for(const el of $('ctls').querySelectorAll('[data-key]')){const k=el.dataset.key,v=S.opt[k];
    if(el.dataset.type==='seg')for(const b of el.querySelectorAll('button'))b.classList.toggle('on',String(b.dataset.v)===String(v));
    else if(el.dataset.type==='toggle'){el.classList.toggle('on',!!v);el.setAttribute('aria-pressed',!!v)}
    else if(el.dataset.type==='range'&&document.activeElement!==el)el.value=v}}
function tick(){SAMPLES[cur].tick(S);S.t++}
function select(i){if(SAMPLES[cur]&&S&&SAMPLES[cur].onLeave)SAMPLES[cur].onLeave(S);cur=i;const d=SAMPLES[i];cv.width=d.w;cv.height=d.h;S=newState(d);
  $('nm').textContent=d.name;$('about').textContent=d.about;
  $('tags').innerHTML='<li class="h">TECHNIQUES</li>'+d.tags.map(t=>`<li>${t}</li>`).join('');
  const box=$('ctls');box.innerHTML='';
  for(const c of d.controls||[]){
    if(c.type==='seg'){const lab=document.createElement('span');lab.className='lab';lab.textContent=c.label;const seg=document.createElement('div');seg.className='seg';seg.dataset.key=c.key;seg.dataset.type='seg';
      for(const[v,l]of c.options){const b=document.createElement('button');b.type='button';b.textContent=l;b.dataset.v=v;b.onclick=()=>{S.opt[c.key]=v;d.onOpt&&d.onOpt(S,c.key);render()};seg.appendChild(b)}
      box.append(lab,seg)}
    else if(c.type==='toggle'){const b=document.createElement('button');b.type='button';b.textContent=c.label;b.dataset.key=c.key;b.dataset.type='toggle';b.onclick=()=>{S.opt[c.key]=!S.opt[c.key];d.onOpt&&d.onOpt(S,c.key);render()};box.append(b)}
    else if(c.type==='range'){const lab=document.createElement('label');lab.className='lab';lab.textContent=c.label;lab.htmlFor='rg-'+c.key;const r=document.createElement('input');r.type='range';r.id='rg-'+c.key;r.min=c.min;r.max=c.max;r.step='0.1';r.dataset.key=c.key;r.dataset.type='range';
      r.oninput=()=>{S.opt[c.key]=+r.value;render()};box.append(lab,r)}
    else if(c.type==='button'){const b=document.createElement('button');b.type='button';b.textContent=c.label;b.onclick=()=>{c.act(S);render()};box.append(b)}}
  for(const[k,el]of [...$('tabs').children].entries())el.classList.toggle('on',k===i);
  cv.style.touchAction=d.onPointer?'none':'auto';fit();render();try{history.replaceState(null,'','#'+d.id)}catch(e){}}
// speed control
for(const[v,l]of [[0.25,'¼'],[0.5,'½'],[1,'1×'],[2,'2×'],[4,'4×']]){const b=document.createElement('button');b.type='button';b.textContent=l;b.dataset.v=v;b.onclick=()=>{speed=v;for(const x of $('spd').children)x.classList.toggle('on',+x.dataset.v===speed)};$('spd').appendChild(b)}
for(const x of $('spd').children)x.classList.toggle('on',+x.dataset.v===speed);
function setPaused(p){paused=p;$('play').textContent=p?'Play':'Pause'}
$('play').onclick=()=>setPaused(!paused);
$('stepb').onclick=()=>{setPaused(true);tick();render()};
function cpos(e){const r=cv.getBoundingClientRect(),d=SAMPLES[cur];return[(e.clientX-r.left)/r.width*d.w,(e.clientY-r.top)/r.height*d.h]}
cv.addEventListener('pointerdown',e=>{const d=SAMPLES[cur],p=cpos(e);if(d.onPointer){try{cv.setPointerCapture(e.pointerId)}catch(_){}d.onPointer(S,p[0],p[1],'down',1);e.preventDefault()}if(d.onClick)d.onClick(S,p[0],p[1]);render()});
cv.addEventListener('pointermove',e=>{const d=SAMPLES[cur];if(d.onPointer){const p=cpos(e);d.onPointer(S,p[0],p[1],'move',e.buttons)}});
cv.addEventListener('pointerup',e=>{const d=SAMPLES[cur];if(d.onPointer){const p=cpos(e);d.onPointer(S,p[0],p[1],'up',0)}});
addEventListener('keydown',e=>{if(e.target.tagName==='INPUT')return;const d=SAMPLES[cur];
  if(d.onKey&&d.onKey(S,e.key,true)){e.preventDefault();return}
  if(e.key===' '){e.preventDefault();setPaused(!paused)}else if(e.key==='ArrowRight'){e.preventDefault();setPaused(true);tick();render()}
  else{const k='1234567890-='.indexOf(e.key);if(k>=0&&k<SAMPLES.length)select(k);else if(e.key==='['||e.key===']')select((cur+(e.key===']'?1:SAMPLES.length-1))%SAMPLES.length)}});
addEventListener('keyup',e=>{const d=SAMPLES[cur];if(d.onKey)d.onKey(S,e.key,false)});
// thumbnails
SAMPLES.forEach((d,i)=>{const b=document.createElement('button');b.type='button';b.className='tab';const c=document.createElement('canvas');c.width=d.w;c.height=d.h;
  const st=newState(d);for(let k=0;k<(d.thumb||40);k++){d.tick(st);st.t++}const tg=c.getContext('2d');tg.imageSmoothingEnabled=false;d.draw(st,tg);
  const tl=document.createElement('span');tl.className='tl';tl.innerHTML=`<span class="k">${i+1}</span>${d.name}`;b.append(c,tl);b.onclick=()=>select(i);$('tabs').appendChild(b)});
new ResizeObserver(()=>{if(S){fit();render()}}).observe(stage);
new IntersectionObserver(es=>{visible=es[0].isIntersecting}).observe(stage);
const start=Math.max(0,SAMPLES.findIndex(d=>'#'+d.id===location.hash));select(start);setPaused(paused);
function loop(now){const dt=Math.min(0.25,(now-last)/1000);last=now;
  if(!paused&&visible){acc+=dt*24*speed;let n=0;while(acc>=1&&n<8){tick();acc-=1;n++}if(n)render()}
  requestAnimationFrame(loop)}
requestAnimationFrame(loop);
