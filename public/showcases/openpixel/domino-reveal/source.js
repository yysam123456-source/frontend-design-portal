// SPDX-License-Identifier: MIT
// Copyright (c) 2026 喵老弟 / MarkMFFF

"use strict";
// ================= helpers =================
const fl=Math.floor, rd=Math.round, PI=Math.PI, D2R=PI/180;
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
function R(g,x,y,w,h,c){g.fillStyle=c;g.fillRect(fl(x),fl(y),fl(w),fl(h))}

function L(g,x0,y0,x1,y1,c,th){th=th||1;x0=rd(x0);y0=rd(y0);x1=rd(x1);y1=rd(y1);g.fillStyle=c;
  const dx=Math.abs(x1-x0),sx=x0<x1?1:-1,dy=-Math.abs(y1-y0),sy=y0<y1?1:-1;let e=dx+dy;const o=(th-1)>>1;
  for(let i=0;i<2000;i++){g.fillRect(x0-o,y0-o,th,th);if(x0===x1&&y0===y1)break;const e2=2*e;if(e2>=dy){e+=dy;x0+=sx}if(e2<=dx){e+=dx;y0+=sy}}}

function poly(g,pts,c){let y0=1e9,y1=-1e9;for(const p of pts){if(p[1]<y0)y0=p[1];if(p[1]>y1)y1=p[1]}g.fillStyle=c;
  for(let y=fl(y0);y<=Math.ceil(y1);y++){const yc=y+0.5,xs=[];
    for(let i=0,j=pts.length-1;i<pts.length;j=i++){const a=pts[i],b=pts[j];if((a[1]>yc)!==(b[1]>yc))xs.push(a[0]+(yc-a[1])/(b[1]-a[1])*(b[0]-a[0]))}
    xs.sort((a,b)=>a-b);for(let k=0;k+1<xs.length;k+=2){const xa=rd(xs[k]),xb=rd(xs[k+1]);if(xb>xa)g.fillRect(xa,y,xb-xa,1)}}}
function hash(a,b,c){let h=Math.imul(a|0,374761393)^Math.imul((b|0)+0x9e37,668265263)^Math.imul((c|0)+0x7f4a,1274126177);
  h=Math.imul(h^(h>>>13),1103515245);h^=h>>>16;h=Math.imul(h,0x45d9f3b);h^=h>>>15;return (h>>>0)/4294967296}

const hx=h=>[parseInt(h.slice(1,3),16),parseInt(h.slice(3,5),16),parseInt(h.slice(5,7),16)];

const U=h=>{const a=hx(h);return((255<<24)|(a[2]<<16)|(a[1]<<8)|a[0])>>>0};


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

// stepped fade to black: brightness snapped to quarters, applied to the finished frame
function fadeK(g,w,h,k){k=Math.round(clamp(k,0,1)*4)/4;if(k>=1)return;if(k<=0){R(g,0,0,w,h,'#000000');return}
  const im=g.getImageData(0,0,w,h),d=im.data;for(let i=0;i<d.length;i+=4){d[i]=d[i]*k;d[i+1]=d[i+1]*k;d[i+2]=d[i+2]*k}g.putImageData(im,0,0)}
// recolor every pixel inside a mask through a cached palette map (used for light beams: a lit pixel becomes a lighter solid colour, never a blend)
function litMap(cache,u,tint,amt){let v=cache.get(u);if(v===undefined){const r=u&255,gg=(u>>8)&255,b=(u>>16)&255,T=hx(tint);
  const q=x=>Math.round(x/8)*8;v=((255<<24)|(clamp(q(b+(T[2]-b)*amt),0,255)<<16)|(clamp(q(gg+(T[1]-gg)*amt),0,255)<<8)|clamp(q(r+(T[0]-r)*amt),0,255))>>>0;cache.set(u,v)}return v}
const ease=t=>t<0?0:t>1?1:t*t*(3-2*t);

// light a polygon on a canvas: every opaque pixel inside steps toward the tint through a cached map (stays a solid colour)
function lightPoly(ctx,pts,tint,amt,w,h){let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(const p of pts){x0=Math.min(x0,p[0]);y0=Math.min(y0,p[1]);x1=Math.max(x1,p[0]);y1=Math.max(y1,p[1])}
  x0=clamp(fl(x0),0,w-1);y0=clamp(fl(y0),0,h-1);x1=clamp(Math.ceil(x1),0,w);y1=clamp(Math.ceil(y1),0,h);if(x1<=x0||y1<=y0)return;
  const im=ctx.getImageData(x0,y0,x1-x0,y1-y0),u=new Uint32Array(im.data.buffer),cache=new Map();
  for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){let inside=false;const yc=y+0.5,xc=x+0.5;for(let i=0,j=pts.length-1;i<pts.length;j=i++){const a=pts[i],b=pts[j];if((a[1]>yc)!==(b[1]>yc)&&xc<a[0]+(yc-a[1])/(b[1]-a[1])*(b[0]-a[0]))inside=!inside}
    if(!inside)continue;const k=(y-y0)*(x1-x0)+(x-x0);if((u[k]>>>24)!==255)continue;u[k]=litMap(cache,u[k],tint,amt)}
  ctx.putImageData(im,x0,y0)}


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

const mtof=m=>440*Math.pow(2,(m-69)/12);

// ================= N1. 翻片屏的一夜 =================
// a 72x34 flip-disc departure board in a night station hall. Every frame of the board's 1-bit content is precomputed
// (it contains small simulations), each disc then flips between its old and new face over ~2.5 frames, swept column
// by column the way the driver boards scan. The camera is a pitch (pixels per disc) plus a centre in disc units,
// so the same renderer draws the wide hall shot (2 px per disc) and the macro shots (16+ px per disc).


// ================= N2. 毛衣 =================
// every "pixel" is a knitted stitch, 8x7 screen pixels drawn from a hand-tuned V template with yarn ply, shading and fuzz.
// The panel is knitted row by row from the ribbing up (alternating direction, as in flat knitting), then the Fair Isle
// motifs come alive, then a cat hooks the yarn end and the whole thing unravels from the top. 60 s loop.


// ================= N3. 万人翻花 =================
// a card stunt: 200 x 60 = 12,000 people in a stand, each holding a booklet of coloured cards. Each card is one pixel of a
// stadium-sized picture that changes on cue. The camera runs from a close-up of one girl (about 90 screen px per seat)
// to the whole stand (2.25 px per seat) and back, so the renderer has three levels: people with faces, cards with gaps,
// and plain per-pixel cards. Every card has its own flip delay; a few people are always late. 72 s loop.


// ================= N4. 多米诺 =================
// a child's domino run on a gym floor at night: a chain of ~400 dominoes (fork, S-bends, a staircase bridge), then a
// field of 96 x 64 = 6144 dominoes whose hidden north faces are a child's drawing. Each domino is a real box (8 corners,
// rotated about its front bottom edge, culled faces, shaded by a light), projected with an oblique orthographic camera.
(function(){
const W=480,H=270,LOOP=1440,SA=Math.sin(55*D2R),CA=Math.cos(55*D2R);
const DW=1.0,DT=0.22,DH=2.0;
const LV=(()=>{const v=[-0.4,-0.3,1.0],l=Math.hypot(...v);return v.map(x=>x/l)})();
// ---------- colour ramps (5 levels) ----------
const RAMPS={iv:['#5a5248','#8e8474','#c4b8a2','#e6dcc6','#fbf4e2'],rd:['#4a0e10','#7e1a1c','#b8282a','#e0443a','#f87a64'],or:['#5a2408','#9a4410','#d8701e','#f89a3a','#ffc070'],
  ye:['#5a4408','#9a7a12','#d8b020','#f6d43a','#fff07e'],gr:['#0e3a16','#1a6026','#2a8a38','#48b04e','#86d47a'],bl:['#0c1a4a','#18307e','#2450b4','#3a74dc','#6ea0f4'],
  sk:['#1a4a6a','#2a72a0','#46a2d0','#74c6ec','#aee4fc'],pu:['#2a103e','#4a2068','#70349a','#9654c4','#c084e6'],pk:['#5a1a34','#9a3458','#d05a84','#f08aac','#ffbcd2'],
  br:['#2a160a','#4a2a14','#744420','#9a6234','#c08a58'],bk:['#060608','#121216','#1e1e24','#2e2e36','#44444e'],sn:['#5a3a26','#9a6a4a','#d4a07a','#f0c49e','#ffe2c4'],
  pa:['#6a6458','#a29a88','#d8cfb8','#f0e8d2','#fffaea']};
const RU={};for(const k in RAMPS)RU[k]=RAMPS[k];
// ---------- the chain path ----------
const PATH=[];// segments of points; each branch is its own list with a start arc length
function linePts(a,b,n){const o=[];for(let i=0;i<=n;i++){const t=i/n;o.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]==null?0:a[2]+((b[2]||0)-(a[2]||0))*t])}return o}
// sample a polyline at fixed spacing -> dominoes [x,y,z,dirx,diry,s]
function place(pts,sp,s0,out,col0){let acc=0,cs=s0,ci=col0||0;const res=[];let carry=0;
  for(let i=0;i<pts.length-1;i++){const a=pts[i],b=pts[i+1],dx=b[0]-a[0],dy=b[1]-a[1],L=Math.hypot(dx,dy);if(L<1e-6)continue;let u=carry;
    while(u<=L){const t=u/L;res.push([a[0]+dx*t,a[1]+dy*t,a[2]+(b[2]-a[2])*t,dx/L,dy/L,cs+u]);u+=sp}carry=u-L;cs+=L}
  for(const r of res)out.push(r);return cs}
const DOM=[];// all chain dominoes: {x,y,z,dx,dy,t0,col,last}
const SP=0.9,V=0.55,T0=48;
{
  const chain=[];let s=0;
  // 1. straight line east
  const startPts=[[-128,-36,0],[-110,-22,0]];for(let i=1;i<=10;i++){const a=PI/4*(1-i/10);const prev=startPts[startPts.length-1];startPts.push([prev[0]+Math.cos(a)*1.8,prev[1]+Math.sin(a)*1.8,0])}
  startPts.push([-92,-18,0]);
  s=place(startPts,SP,s,chain);
  const sFork=s;
  // 2. an eye: two branches that part and meet again
  const eyeA=[],eyeB=[];for(let i=0;i<=40;i++){const u=i/40;eyeA.push([-92+u*30,-18+7*Math.sin(PI*u),0]);eyeB.push([-92+u*30,-18-7*Math.sin(PI*u),0])}
  const brA=[],brB=[];const sA=place(eyeA,SP,sFork+SP,brA);place(eyeB,SP,sFork+SP,brB);
  for(const d of brA)chain.push(d);for(const d of brB)chain.push(d);
  s=sA;
  // 3. a big S-bend northward
  const sb=[];for(let i=0;i<=120;i++){const u=i/120;const a=u*PI*2;sb.push([-62+Math.sin(a)*16+u*2,-18+u*82,0])}
  s=place(sb,SP,s+SP,chain);
  // 4. staircase bridge: up four steps, across, down four steps
  const st=[];const y=64+2;let x=-60;st.push([x,y,0]);for(let k=0;k<4;k++){st.push([x+3.6,y,k*0.44]);st.push([x+3.6,y,(k+1)*0.44]);x+=3.6}
  st.push([x+10,y,4*0.44]);x+=10;for(let k=4;k>0;k--){st.push([x+3.6,y,k*0.44]);st.push([x+3.6,y,(k-1)*0.44]);x+=3.6}
  // dominoes on a step stand on its top: fold the vertical jumps into the sampling by keeping z of the segment start
  const stairs=[];s=place(st.filter((p,i,a)=>!(i>0&&a[i-1][0]===p[0])),SP,s+SP,stairs);
  for(const d of stairs){// snap z to the step under the domino
    const xs=d[0]-(-60);let k=xs<4*3.6?fl(xs/3.6)+1:xs<4*3.6+10?4:Math.max(0,4-fl((xs-14.4-10)/3.6)-1);if(xs<0.6)k=0;d[2]=k*0.44}
  for(const d of stairs)chain.push(d);
  // 5. along to the field and turn south into its north edge
  const tail=[[x,y,0],[-6,y,0]];for(let i=0;i<=16;i++){const a=i/16*PI/2;tail.push([-6+Math.sin(a)*6,y-6+Math.cos(a)*6,0])}tail.push([0,64.9,0]);
  s=place(tail,SP,s+SP,chain);
  const cols=['rd','or','ye','gr','bl','pu'];
  chain.forEach((d,i)=>{DOM.push({x:d[0],y:d[1],z:d[2],dx:d[3],dy:d[4],t0:T0+d[5]/V,col:cols[fl(d[5]/9)%6],c2:null,rest:68*D2R})});
}
const T_FIELD=DOM.reduce((m,d)=>Math.max(m,d.t0),0)+2;
// the steps themselves: stacks of flat dominoes under the stair section
const STEPS=[];{let x=-60;for(let k=0;k<4;k++){STEPS.push([x+1.8,66,k,3.6]);x+=3.6}STEPS.push([x+5,66,4,10]);x+=10;for(let k=4;k>0;k--){STEPS.push([x+1.8,66,k-1,3.6]);x+=3.6}}
// ---------- the field and the child's drawing hidden on the north faces ----------
const FC=96,FR=64,FX=1.12,FY=1.0;const PIC=[];
function drawing(){const xa=FC*FX/(FR*FY*SA)/1;// picture aspect on screen
  const Gt=zglyphs('My home.',13,true);const tset=new Set();for(let q=0;q<Gt.px.length;q+=2)for(const [ax,ay] of [[0,0],[1,0]])tset.add((Gt.px[q]+ax+fl(FC/2-Gt.w/2)+4)+','+(Gt.px[q+1]+ay+1));
  const cell=(i,j)=>{const x=(i+0.5)/FC*xa,y=(j+0.5)/FR;// j=0 is the south (near) row
    if(tset.has(i+','+(FR-1-j)))return 'bk';
    // sun with rays and a smile
    const sx=0.3,sy=0.8,sr=0.12,dsx=x-sx,dsy=y-sy,dr=Math.hypot(dsx,dsy);
    if(dr<sr){if(dr>sr-0.03)return 'or';if(Math.abs(Math.hypot(dsx,dsy+0.01)-0.06)<0.014&&dsy<-0.02)return 'bk';if(Math.hypot(Math.abs(dsx)-0.04,dsy-0.03)<0.016)return 'bk';return 'ye'}
    {const a=Math.atan2(dsy,dsx);if(dr<sr+0.1&&dr>sr+0.025&&Math.abs(((a/(2*PI)*10)%1+1)%1-0.5)<0.12)return 'or'}
    // grass and flowers
    if(y<0.12){if(hash(i,j,3)<0.06&&y>0.04)return hash(i,j,4)<0.5?'rd':'ye';return 'gr'}
    // house
    if(x>0.55&&x<1.0&&y>0.12&&y<0.5){if(x>0.73&&x<0.83&&y<0.33)return Math.abs(x-0.81)<0.012&&Math.abs(y-0.23)<0.02?'ye':'br';
      if(x>0.6&&x<0.7&&y>0.32&&y<0.44)return Math.abs(x-0.65)<0.008||Math.abs(y-0.38)<0.01?'bk':'sk';
      if(x<0.565||x>0.985||y>0.485)return 'bk';return 'rd'}
    if(y>=0.5&&y<0.78&&Math.abs(x-0.775)<(0.78-y)/0.28*0.27){if(Math.abs(x-0.775)>(0.78-y)/0.28*0.27-0.02)return 'bk';return 'br'}
    // mum: long hair, pink dress, holding the child's hand
    {const hx=1.3,hy=0.64;const d=Math.hypot(x-hx,y-hy);if(d<0.065)return d>0.055?'bk':(Math.hypot(Math.abs(x-hx)-0.025,y-hy-0.01)<0.01?'bk':(Math.abs(Math.hypot(x-hx,y-hy+0.005)-0.03)<0.007&&y<hy-0.01?'rd':'sn'));
      if(Math.abs(x-hx)<0.085&&y>hy-0.1&&y<hy+0.06&&Math.hypot((x-hx)/0.09,(y-hy)/0.09)<1.05&&Math.abs(x-hx)>0.05)return 'br';
      if(y<0.57&&y>0.26&&Math.abs(x-hx)<(0.57-y)*0.4+0.02)return Math.abs(x-hx)>(0.57-y)*0.4?'bk':'pk';
      if(y<=0.26&&y>0.13&&(Math.abs(x-hx-0.04)<0.01||Math.abs(x-hx+0.04)<0.01))return 'bk';
      if(Math.abs(y-(0.5-(x-hx)*0.3))<0.012&&x>hx&&x<hx+0.2)return 'bk';if(Math.abs(y-(0.5+(x-hx)*0.6))<0.012&&x<hx&&x>hx-0.12)return 'bk'}
    // the child
    {const hx=1.56,hy=0.5;const d=Math.hypot(x-hx,y-hy);if(d<0.055)return d>0.045?'bk':(Math.hypot(Math.abs(x-hx)-0.02,y-hy-0.01)<0.009?'bk':(Math.abs(Math.hypot(x-hx,y-hy+0.005)-0.025)<0.007&&y<hy-0.008?'rd':'sn'));
      if(y<hy+0.06&&y>hy+0.035&&Math.abs(x-hx)<0.05)return 'bk';
      if(x>hx-0.045&&x<hx+0.045&&y>0.3&&y<0.445)return 'bl';if(y<=0.3&&y>0.14&&(Math.abs(x-hx-0.025)<0.01||Math.abs(x-hx+0.025)<0.01))return 'bk';
      if(Math.abs(y-(0.42-(hx-x)*0.25))<0.012&&x<hx&&x>hx-0.07)return 'bk';if(Math.abs(y-(0.42+(x-hx)*0.5))<0.012&&x>hx&&x<hx+0.09)return 'bk'}
    // dog
    {const dx_=x-1.82,dy_=y-0.21;if(Math.hypot(dx_/0.09,dy_/0.045)<1)return 'br';if(Math.hypot((dx_-0.1)/0.04,(dy_-0.05)/0.035)<1)return Math.hypot(dx_-0.115,dy_-0.06)<0.01?'bk':'br';
      if(Math.hypot((dx_-0.085)/0.015,(dy_-0.08)/0.03)<1)return 'bk';if((Math.abs(dx_+0.06)<0.012||Math.abs(dx_-0.05)<0.012)&&dy_<-0.03&&dy_>-0.09)return 'br';if(Math.abs(dy_-(0.03+(-dx_-0.09)*0.8))<0.012&&dx_<-0.09&&dx_>-0.15)return 'br'}
    // a heart over the family
    {const hx=1.43,hy=0.8,u=(x-hx)/0.07,v=(y-hy)/0.07;if(Math.pow(u*u+v*v-1,3)-u*u*v*v*v<0)return 'rd'}
    // rainbow
    {const rx=1.75,ry=0.32,rr=Math.hypot(x-rx,(y-ry)*1.0);if(y>ry){const b=['rd','or','ye','gr','bl','pu'];const k=fl((0.78-rr)/0.055);if(k>=0&&k<6)return b[k]}}
    return 'pa'};
  for(let j=0;j<FR;j++)for(let i=0;i<FC;i++)PIC.push(cell(i,j))}
const FDOM=[];// field dominoes in row-major order, j=0 south
function buildField(){drawing();const vf=0.42,vl=0.22;
  for(let j=0;j<FR;j++)for(let i=0;i<FC;i++){const x=(i-(FC-1)/2)*FX,y=j*FY+0.5;const dt=Math.hypot((64.5-y)/vf,x/vl);
    FDOM.push({x,y,z:0,dx:0,dy:-1,t0:T_FIELD+dt+hash(i,j,5)*1.5,col:'iv',c2:PIC[j*FC+i],rest:j===0?88*D2R:66*D2R})}}
// ---------- drawing a box ----------
let CAM=null;
const PX=(x,y,z)=>[W/2+(x-CAM.cx)*CAM.s,H/2-((y-CAM.cy)*SA+z*CA)*CAM.s];
const VV=[0,-CA,SA];
function shade(ramp,n){const l=n[0]*LV[0]+n[1]*LV[1]+n[2]*LV[2];return RAMPS[ramp][l>0.75?4:l>0.45?3:l>0.12?2:l>-0.25?1:0]}
function boxFaces(d,th){
  const ex=-d.dy,ey=d.dx,c=Math.cos(th),s=Math.sin(th);
  const px=d.x+d.dx*DT/2,py=d.y+d.dy*DT/2;
  // corner from (a: width -1/1, dd: -DT..0 along d from pivot, zz: 0..DH)
  const cor=(a,dd,zz)=>{const d2=dd*c+zz*s,z2=-dd*s+zz*c;return PX(px+ex*a*DW/2+d.dx*d2,py+ey*a*DW/2+d.dy*d2,d.z+z2)};
  const nF=[d.dx*c,d.dy*c,-s],nT=[d.dx*s,d.dy*s,c],nS=[ex,ey,0];
  const out=[];const vis=n=>n[0]*VV[0]+n[1]*VV[1]+n[2]*VV[2]>0.001;
  // front (+d) face, back (-d), top, two sides
  const F=[[1,0,0],[-1,0,0],[-1,0,DH],[1,0,DH]],B=[[1,-DT,0],[-1,-DT,0],[-1,-DT,DH],[1,-DT,DH]],T=[[1,0,DH],[-1,0,DH],[-1,-DT,DH],[1,-DT,DH]],S1=[[1,0,0],[1,-DT,0],[1,-DT,DH],[1,0,DH]],S2=[[-1,0,0],[-1,-DT,0],[-1,-DT,DH],[-1,0,DH]];
  const pts=q=>q.map(v=>cor(v[0],v[1],v[2]));
  if(vis(nF))out.push([pts(F),shade(d.col,nF)]);
  const nB=[-nF[0],-nF[1],-nF[2]];if(vis(nB))out.push([pts(B),shade(d.c2||d.col,nB)]);
  if(vis(nT))out.push([pts(T),shade(d.col,nT)]);
  if(vis(nS))out.push([pts(S1),shade(d.col,nS)]);const nS2=[-ex,-ey,0];if(vis(nS2))out.push([pts(S2),shade(d.col,nS2)]);
  return out}
function theta(d,t){const e=(t-d.t0)/7;if(e<=0)return 0;if(e>=1)return d.rest;return d.rest*(1-Math.cos(e*PI/2))}
function drawDom(g,d,t){const th=theta(d,t);
  // cheap path for tiny, still dominoes
  const s=CAM.s;if(s<4.5&&(th===0||th===d.rest)&&d.dy===-1){const p=PX(d.x,d.y,0);if(p[0]<-4||p[0]>W+4||p[1]<-12||p[1]>H+4)return;
    if(th===0){const h=DH*CA*s;R(g,p[0]-DW*s/2,p[1]-h,DW*s,h,RAMPS.iv[3]);R(g,p[0]-DW*s/2,p[1]-h-Math.max(1,DT*SA*s),DW*s,Math.max(1,DT*SA*s),RAMPS.iv[4])}
    else{const a=PX(d.x,d.y-DH*Math.sin(th),DH*Math.cos(th));R(g,p[0]-FX*s/2,a[1],FX*s+1,p[1]-a[1]+1,shade(d.c2,[0,-Math.cos(th),Math.sin(th)]))}return}
  const p=PX(d.x,d.y,d.z);if(p[0]<-3*s||p[0]>W+3*s||p[1]<-3*s||p[1]>H+3*s)return;
  for(const [q,c] of boxFaces(d,th))poly(g,q,c)}
function shadowOf(g,d,t,col){const th=theta(d,t);const ex=-d.dy,ey=d.dx;const top=DH*Math.cos(th),lean=DH*Math.sin(th);const k=top/LV[2];
  const tx=d.x+d.dx*lean-LV[0]*k,ty=d.y+d.dy*lean-LV[1]*k;
  const a=PX(d.x+ex*DW/2,d.y+ey*DW/2,d.z),b=PX(d.x-ex*DW/2,d.y-ey*DW/2,d.z),c=PX(tx-ex*DW/2,ty-ey*DW/2,d.z),e=PX(tx+ex*DW/2,ty+ey*DW/2,d.z);poly(g,[a,b,c,e],col)}
// ---------- camera ----------
function chainFront(t){// position of the falling front along the main route
  let best=DOM[0];for(const d of DOM){if(d.t0<=t&&d.t0>best.t0&&d.y<-18.5+90&&!(d.x>-92&&d.x<-62&&d.y<-18.2))best=d}return best}
function camAt(t){
  if(t<60)return {s:24-t*0.05,cx:-125,cy:-32};
  if(t<T_FIELD+10){const f=chainFront(t);const k=ease(clamp((t-60)/40,0,1));const tgt={s:9,cx:f.x+f.dx*5,cy:f.y+f.dy*5+1};const st={s:21,cx:-125,cy:-32};
    return {s:st.s+(tgt.s-st.s)*k,cx:st.cx+(tgt.cx-st.cx)*k,cy:st.cy+(tgt.cy-st.cy)*k}}
  const k=ease(clamp((t-T_FIELD-10)/260,0,1));const f0={s:9,cx:0,cy:58};const f1={s:3.55,cx:0,cy:33};
  return {s:Math.exp(Math.log(f0.s)+(Math.log(f1.s)-Math.log(f0.s))*k),cx:f0.cx+(f1.cx-f0.cx)*k,cy:f0.cy+(f1.cy-f0.cy)*k}}
// smooth the chase: average the camera over a few frames
function cam(t){const a=camAt(t);if(t<100||t>T_FIELD+10)return a;let s=0,cx=0,cy=0,n=0;for(let k=-12;k<=12;k+=3){const b=camAt(t+k);s+=b.s;cx+=b.cx;cy+=b.cy;n++}return {s:s/n,cx:cx/n,cy:cy/n}}
// ---------- floor ----------
let IMG=null;
function floor(g,t,door){if(!IMG)IMG=g.createImageData(W,H);const u=new Uint32Array(IMG.data.buffer);const s=CAM.s;
  for(let y=0;y<H;y++){const Y=CAM.cy+(H/2-y)/(SA*s);const plank=fl(Y/1.6);const seam=((Y/1.6-plank)*1.6*s*SA)<0.9;const off=hash(plank,3,1)*60;
    for(let x=0;x<W;x++){const X=CAM.cx+(x-W/2)/s;
      // a single lamp over the middle of the floor, stepped
      const d=Math.hypot((X-(-10))/1.3,Y-26);let k=d<80?4:d<125?3:d<170?2:1;
      if(seam&&s>3)k-=1;else{const jx=(((X+off)%48)+48)%48;if(jx*s<0.9&&s>3)k-=1;else if(hash(plank,fl((X+off)/48),2)<0.3&&k>1)k-=0}
      u[y*W+x]=FLR[k][(plank&1)?0:1]}}
  g.putImageData(IMG,0,0)}
const FLR=[['#120c08','#140e09'],['#3a2616','#3e2a18'],['#5c3e22','#624426'],['#7e5830','#845e34'],['#9c7040','#a27644']].map(r=>r.map(U));
// ---------- the finger ----------
function finger(g,t){if(t>110)return;const d0=DOM[0];const s=CAM.s;
  let off=t<38?(38-t)*3.2:t<52?Math.max(0,6-(t-38)*1.2)-((t>44&&t<50)?2:0):(t-52)*2.4;
  const p=PX(d0.x-d0.dx*(DT/2+0.15),d0.y-d0.dy*(DT/2+0.15),1.5);let ux=d0.dx,uy=-d0.dy*SA;const l=Math.hypot(ux,uy);ux/=l;uy/=l;
  const tx=p[0]-ux*off,ty=p[1]-uy*off,r=0.55*s,len=260;const sk=['#5a3424','#a0644a','#d89a78','#f0bc98','#ffdcc0'].map(U);
  const x0=Math.max(0,fl(Math.min(tx,tx-ux*len)-r-2)),x1=Math.min(W,Math.ceil(Math.max(tx,tx-ux*len)+r+2)),y0=Math.max(0,fl(Math.min(ty,ty-uy*len)-r-2)),y1=Math.min(H,Math.ceil(Math.max(ty,ty-uy*len)+r+2));
  if(x1<=x0||y1<=y0)return;const im=g.getImageData(x0,y0,x1-x0,y1-y0),u=new Uint32Array(im.data.buffer),IW=x1-x0;
  for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){const dx=x+0.5-tx,dy=y+0.5-ty;const a=-(dx*ux+dy*uy),b=-dx*uy+dy*ux;
    if(a<-r||a>len)continue;const rr=a<0?Math.sqrt(Math.max(0,r*r-a*a)):r;if(Math.abs(b)>rr)continue;const sh=b/r;
    let c=sk[sh<-0.55?4:sh<0.05?3:sh<0.6?2:sh<0.88?1:0];
    // nail on the upper side near the tip, a crease at the knuckle
    if(a>-r*0.6&&a<r*1.1&&sh<-0.1&&sh>-0.8)c=a<-r*0.35||sh<-0.7?U('#e8b0a0'):U('#f8dcd0');
    if(Math.abs(a-r*2.6)<0.7&&Math.abs(sh)<0.7)c=sk[1];
    u[(y-y0)*IW+(x-x0)]=c}
  g.putImageData(im,x0,y0)}
// outlines in a unit box: x -0.5..0.5 across, y 0..1 from the feet up
const MUM=[[-0.12,0],[-0.04,0],[-0.03,0.3],[0.03,0.3],[0.04,0],[0.12,0],[0.1,0.3],[0.26,0.36],[0.3,0.44],[0.2,0.4],[0.14,0.62],[0.18,0.66],[0.17,0.78],[0.13,0.82],[0.1,0.86],[0.09,0.96],[0,1],[-0.1,0.96],[-0.12,0.86],[-0.16,0.8],[-0.18,0.66],[-0.14,0.62],[-0.17,0.5],[-0.22,0.3],[-0.1,0.3]];
const KID=[[-0.1,0],[-0.03,0],[-0.02,0.38],[0.02,0.38],[0.03,0],[0.1,0],[0.08,0.4],[0.14,0.62],[0.08,0.64],[0.11,0.74],[0.1,0.86],[0.05,0.95],[-0.05,0.95],[-0.11,0.86],[-0.12,0.74],[-0.09,0.64],[-0.26,0.58],[-0.38,0.62],[-0.38,0.56],[-0.24,0.52],[-0.1,0.6],[-0.08,0.4]];
function silhouette(g,base,dir,len,wid,shape,col){const l=Math.hypot(dir[0],dir[1]),ux=dir[0]/l,uy=dir[1]/l,px=-uy,py=ux;
  poly(g,shape.map(([a,b])=>[base[0]+px*a*wid*(1+b*0.6)+ux*b*len,base[1]+py*a*wid*(1+b*0.6)+uy*b*len]),col)}
// ---------- draw ----------
let built=false,ORDER=null;
function draw(S,g){if(!built){buildField();built=true}
  const t=((S.t%LOOP)+LOOP)%LOOP;CAM=cam(t);const door=t>1180?ease(clamp((t-1180)/60,0,1)):0;
  floor(g,t,door);
  const s=CAM.s;
  // stair blocks (stacks of flat dominoes)
  for(const [x,y,k,len] of STEPS){for(let q=0;q<=k;q++){const z0=q*0.44;const a=PX(x-len/2,y-0.6,z0),b=PX(x+len/2,y-0.6,z0+0.44),c=PX(x-len/2,y+0.6,z0+0.44);
    R(g,a[0],b[1],b[0]-a[0],a[1]-b[1],RAMPS.iv[2]);R(g,a[0],c[1],b[0]-a[0],b[1]-c[1],RAMPS.iv[4])}}
  // shadows first, then dominoes: standing far-to-near, fallen near-to-far on top of the ones they lean on
  const sc='#3a2818';
  if(s>4){for(const d of DOM)shadowOf(g,d,t,sc)}
  const fall=[],stand=[];for(const d of DOM){(theta(d,t)>0?fall:stand).push(d)}
  // chain: later dominoes lie under earlier ones
  for(let i=fall.length-1;i>=0;i--)drawDom(g,fall[i],t);
  stand.sort((a,b)=>b.y-a.y);for(const d of stand)drawDom(g,d,t);
  // field: fallen rows from the near side up, then the standing rows from the far side down
  if(t>T_FIELD-60){const vis=[];for(const d of FDOM){const p=PX(d.x,d.y,0);if(p[0]>-8&&p[0]<W+8&&p[1]>-8&&p[1]<H+30)vis.push(d)}
    if(s>4){for(const d of vis)if(theta(d,t)<d.rest)shadowOf(g,d,t,sc)}
    for(const d of vis)if(theta(d,t)>0)drawDom(g,d,t);
    for(let k=vis.length-1;k>=0;k--){const d=vis[k];if(theta(d,t)===0)drawDom(g,d,t)}}
  finger(g,t);
  // the door opens behind the camera: a wedge of warm light with two shadows in it, then the loop fades out
  if(door>0){const a=[W*0.18,H],b=[W*0.62,H],c=[W*0.5+40*door,H*(1-0.9*door)],dd=[W*0.3-20*door,H*(1-0.9*door)];
    lightPoly(g,[a,b,c,dd],'#ffd8a0',0.38*door,W,H);
    if(t>1220){const k=ease(clamp((t-1220)/40,0,1));
      // mum and child as long shadows stretching up the light, holding hands
      silhouette(g,[W*0.37,H+4],[0.22,-1],128*k,52,MUM,'#2a1c10');silhouette(g,[W*0.47,H+4],[0.22,-1],84*k,44,KID,'#2a1c10')}}
  if(t>1380)fadeK(g,W,H,1-(t-1380)/50);if(t<12)fadeK(g,W,H,t/12);
}
// ---------- sound ----------
function sound(A,S,u,pu,t){const T=A.at();bed(A,'room','brown','lowpass',300,0.6);bset(A,'room',0.05);
  // every domino that starts falling this frame is a click; a whole field is a roar of them
  let n=0;for(const d of DOM)if(d.t0>u-1&&d.t0<=u)n++;let nf=0;if(u>T_FIELD-2&&FDOM.length)for(let k=0;k<FDOM.length;k+=4){const d=FDOM[k];if(d.t0>u-1&&d.t0<=u)nf+=4}
  for(let i=0;i<Math.min(n,4);i++){const tt=T+Math.random()*0.04;noise(A,tt,0.006,0.14,'bandpass',3400+Math.random()*1800,{q:2});tone(A,'triangle',900+Math.random()*500,tt,0.012,0.04)}
  if(nf>0){const k=Math.min(1,nf/120);noise(A,T,0.06,0.03+k*0.12,'bandpass',3000,{q:0.7,a:0.005});for(let i=0;i<Math.min(8,nf/4);i++)noise(A,T+Math.random()*0.05,0.004,0.06,'bandpass',4000+Math.random()*2000,{q:2})}
  if(crossed(pu,u,40)){noise(A,T,0.15,0.03,'lowpass',400)}
  // a toy piano: one note per few rows of the field, then a little tune when the drawing is done
  const MEL=[72,76,79,84,79,76,77,81,84,81,77,74,76,79,72];
  if(u>T_FIELD&&u<T_FIELD+300&&(u-T_FIELD)%20===0){const i=((u-T_FIELD)/20)|0;const m=MEL[i%MEL.length];tone(A,'sine',mtof(m),T,0.6,0.06,{a:0.003,wet:0.4});tone(A,'sine',mtof(m)*4.1,T,0.1,0.015,{a:0.001})}
  if(crossed(pu,u,1180)){noise(A,T,0.3,0.05,'lowpass',700,{wet:0.7});tone(A,'sine',mtof(60),T+0.4,2.4,0.05,{wet:0.8});tone(A,'sine',mtof(64),T+0.6,2.2,0.04,{wet:0.8});tone(A,'sine',mtof(67),T+0.8,2.0,0.04,{wet:0.8})}
}
SAMPLES.push({id:'domino',name:'Down with the painting.',w:W,h:H,thumb:900,
  tags:['About 6,500 dominoes, each of which is a real square.','Every domino goes down at its own moment.','Fork, S bend, step bridge.','The camera is chasing down the front line.','One side is white and one side is colored: the painting is only revealed when it falls down.','Illumination, projection and face removal.','"My Home" by a child.','The door is open, two shadows.'],
  about:'At night, the stadium was full of dominoes on the floor. A child’s finger came in and dropped the first piece lightly. The camera ran down the front: a straight line divided into two paths, separated and closed up like one eye, and a large S bended up on a four-tier step, walked through a small bridge, then fell down, and then turned into a large square. The 6144 dominos in the square fell down the line of the camera, each colored north, stood up blind, fell down and showed up: the sun, rainbows, red houses, mothers, themselves, puppies, and wrote "my house" on it. Each of the dominos was eight-angled',
  controls:[SND_CTL,{type:'button',label:'Push the first piece.',act(s){s.t=0}},{type:'button',label:'Fork.',act(s){s.t=100}},{type:'button',label:'Step.',act(s){s.t=fl(T_FIELD-110)}},{type:'button',label:'Flank.',act(s){s.t=fl(T_FIELD)}},{type:'button',label:'The whole painting.',act(s){s.t=1000}}],
  init(s){sndInit(s)},onOpt:sndOpt,onLeave:sndOff,tick(s){sndTick(s,LOOP,sound)},draw,
  info(s){const t=((s.t%LOOP)+LOOP)%LOOP;return 'No. '+fl(t/24)+'sec / 60.'}});
})();

// ================= N5. 看不见的猫 =================
// every frame is nothing but random two-colour noise. The sky's noise is re-rolled every frame; every object carries its
// own noise texture with it (offset by its own motion), so it only exists in time: while it plays you see a cat on the
// rooftops, the moment you pause there is nothing but static. A "显形" toggle tints each layer to show what was there.


// ================= N6. 借你的眼睛 =================
// three pictures that finish themselves inside the viewer's eye:
// 1. stare at a colour-negative lighthouse for 20 s, then it turns grey and the eye paints the colours back in;
// 2. stare at a waterfall for 20 s, then it stops and the rocks seem to drift upward (motion aftereffect);
// 3. a ring of fuzzy pink dots with one missing at a time: stare and a green dot runs round while the pink fades.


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
