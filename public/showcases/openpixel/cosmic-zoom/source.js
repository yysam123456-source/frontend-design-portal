// SPDX-License-Identifier: MIT
// Copyright (c) 2026 喵老弟 / MarkMFFF

"use strict";
// ================= helpers =================
const fl=Math.floor, rd=Math.round, PI=Math.PI, D2R=PI/180;
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
function R(g,x,y,w,h,c){g.fillStyle=c;g.fillRect(fl(x),fl(y),fl(w),fl(h))}
function P(g,x,y,c){g.fillStyle=c;g.fillRect(fl(x),fl(y),1,1)}
function L(g,x0,y0,x1,y1,c,th){th=th||1;x0=rd(x0);y0=rd(y0);x1=rd(x1);y1=rd(y1);g.fillStyle=c;
  const dx=Math.abs(x1-x0),sx=x0<x1?1:-1,dy=-Math.abs(y1-y0),sy=y0<y1?1:-1;let e=dx+dy;const o=(th-1)>>1;
  for(let i=0;i<2000;i++){g.fillRect(x0-o,y0-o,th,th);if(x0===x1&&y0===y1)break;const e2=2*e;if(e2>=dy){e+=dy;x0+=sx}if(e2<=dx){e+=dx;y0+=sy}}}
function disc(g,cx,cy,r,c){cx=rd(cx);cy=rd(cy);r=rd(r);g.fillStyle=c;if(r<=0){g.fillRect(cx,cy,1,1);return}
  for(let y=-r;y<=r;y++){const w=fl(Math.sqrt(r*r-y*y)+0.35);g.fillRect(cx-w,cy+y,w*2+1,1)}}
function ell(g,cx,cy,rx,ry,c){cx=rd(cx);cy=rd(cy);g.fillStyle=c;if(ry<1){g.fillRect(cx-rx,cy,rx*2+1,1);return}
  for(let y=-ry;y<=ry;y++){const w=fl(rx*Math.sqrt(Math.max(0,1-(y*y)/(ry*ry)))+0.3);g.fillRect(cx-w,cy+y,w*2+1,1)}}
function ring(g,cx,cy,rx,c,ry){ry=ry==null?rx:ry;cx=rd(cx);cy=rd(cy);g.fillStyle=c;const n=Math.max(16,fl((rx+ry)*5));
  for(let i=0;i<n;i++){const a=i/n*2*PI;g.fillRect(cx+rd(Math.cos(a)*rx),cy+rd(Math.sin(a)*ry),1,1)}}
function poly(g,pts,c){let y0=1e9,y1=-1e9;for(const p of pts){if(p[1]<y0)y0=p[1];if(p[1]>y1)y1=p[1]}g.fillStyle=c;
  for(let y=fl(y0);y<=Math.ceil(y1);y++){const yc=y+0.5,xs=[];
    for(let i=0,j=pts.length-1;i<pts.length;j=i++){const a=pts[i],b=pts[j];if((a[1]>yc)!==(b[1]>yc))xs.push(a[0]+(yc-a[1])/(b[1]-a[1])*(b[0]-a[0]))}
    xs.sort((a,b)=>a-b);for(let k=0;k+1<xs.length;k+=2){const xa=rd(xs[k]),xb=rd(xs[k+1]);if(xb>xa)g.fillRect(xa,y,xb-xa,1)}}}
function hash(a,b,c){let h=Math.imul(a|0,374761393)^Math.imul((b|0)+0x9e37,668265263)^Math.imul((c|0)+0x7f4a,1274126177);
  h=Math.imul(h^(h>>>13),1103515245);h^=h>>>16;h=Math.imul(h,0x45d9f3b);h^=h>>>15;return (h>>>0)/4294967296}
function rng(s){return function(){s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const hx=h=>[parseInt(h.slice(1,3),16),parseInt(h.slice(3,5),16),parseInt(h.slice(5,7),16)];

const U=h=>{const a=hx(h);return((255<<24)|(a[2]<<16)|(a[1]<<8)|a[0])>>>0};

// 3x5 pixel font
const F3={'D':'110101101101110','E':'111100111100111','O':'111101101101111','C':'111100100100111','L':'100100100100111','A':'111101111101101','R':'110101110101101','0':'111101101101111','1':'010110010010111','2':'111001111100111','3':'111001111001111','4':'101101111001001','5':'111100111001111','6':'111100111101111','7':'111001001010010','8':'111101111101111','9':'111101111001111','+':'000010111010000','-':'000000111000000','M':'101111111101101','K':'101101110101101','H':'101101111101101','/':'001001010100100',' ':'000000000000000'};
function txt(g,s,x,y,c,sc,oc){sc=sc||1;if(oc){for(const d of [[-1,0],[1,0],[0,-1],[0,1],[-1,-1],[1,1],[-1,1],[1,-1]])txt(g,s,x+d[0]*sc,y+d[1]*sc,oc,sc)}
  g.fillStyle=c;let cx=x;for(const ch of s){const b=F3[ch]||F3[' '];for(let i=0;i<15;i++)if(b[i]==='1')g.fillRect(fl(cx+(i%3)*sc),fl(y+fl(i/3)*sc),sc,sc);cx+=4*sc}}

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


// ================= shared noise for the micro/macro pieces =================
function h3(x,y,z,s){let h=Math.imul(x,374761393)^Math.imul(y,668265263)^Math.imul(z,1274126177)^Math.imul(s,2246822519);h=Math.imul(h^(h>>>13),1103515245);h^=h>>>16;return(h&0xffff)/65535}
function vn3(x,y,z,s){const xi=Math.floor(x),yi=Math.floor(y),zi=Math.floor(z);let fx=x-xi,fy=y-yi,fz=z-zi;fx=fx*fx*(3-2*fx);fy=fy*fy*(3-2*fy);fz=fz*fz*(3-2*fz);
  const a=h3(xi,yi,zi,s),b=h3(xi+1,yi,zi,s),c=h3(xi,yi+1,zi,s),d=h3(xi+1,yi+1,zi,s),e=h3(xi,yi,zi+1,s),f=h3(xi+1,yi,zi+1,s),g=h3(xi,yi+1,zi+1,s),k=h3(xi+1,yi+1,zi+1,s);
  const x1=a+(b-a)*fx,x2=c+(d-c)*fx,x3=e+(f-e)*fx,x4=g+(k-g)*fx,y1=x1+(x2-x1)*fy,y2=x3+(x4-x3)*fy;return(y1+(y2-y1)*fz)*2-1}
function vn2(x,y,s){const xi=Math.floor(x),yi=Math.floor(y);let fx=x-xi,fy=y-yi;fx=fx*fx*(3-2*fx);fy=fy*fy*(3-2*fy);
  const a=h3(xi,yi,0,s),b=h3(xi+1,yi,0,s),c=h3(xi,yi+1,0,s),d=h3(xi+1,yi+1,0,s);return(a+(b-a)*fx+(c-a+(a-b+d-c)*fx)*fy)*2-1}

// ================= 1. 细胞里的搬运工 =================


// ================= 2. 一滴露水 =================


// ================= 3. 黑烟囱 =================


// ================= 4. 星系相撞 =================


// ================= 5. 十的二十六次方 =================
(function(){
const W=320,H=180,N=W*H;
const RE=6.371e6,AU=1.496e11,LY=9.461e15,KPC=3.086e19;
const SUN=[-0.93,0.2,-0.3];{const l=Math.hypot(...SUN);SUN[0]/=l;SUN[1]/=l;SUN[2]/=l}
const SUNP=[SUN[0]*AU,SUN[1]*AU];
const UC={},UU=c=>UC[c]||(UC[c]=U(c)); // the Sun's place in the top-down plane, 1 AU from her
// ---------- 3D value noise with per-pixel octave selection ----------
function h3(x,y,z,s){let h=Math.imul(x,374761393)^Math.imul(y,668265263)^Math.imul(z,1274126177)^Math.imul(s,2246822519);h=Math.imul(h^(h>>>13),1103515245);h^=h>>>16;return(h&0xffff)/65535}
function vn3(x,y,z,s){const xi=Math.floor(x),yi=Math.floor(y),zi=Math.floor(z);let fx=x-xi,fy=y-yi,fz=z-zi;fx=fx*fx*(3-2*fx);fy=fy*fy*(3-2*fy);fz=fz*fz*(3-2*fz);
  const a=h3(xi,yi,zi,s),b=h3(xi+1,yi,zi,s),c=h3(xi,yi+1,zi,s),d=h3(xi+1,yi+1,zi,s),e=h3(xi,yi,zi+1,s),f=h3(xi+1,yi,zi+1,s),g=h3(xi,yi+1,zi+1,s),k=h3(xi+1,yi+1,zi+1,s);
  const x1=a+(b-a)*fx,x2=c+(d-c)*fx,x3=e+(f-e)*fx,x4=g+(k-g)*fx,y1=x1+(x2-x1)*fy,y2=x3+(x4-x3)*fy;return(y1+(y2-y1)*fz)*2-1}
function vn2(x,y,s){const xi=Math.floor(x),yi=Math.floor(y);let fx=x-xi,fy=y-yi;fx=fx*fx*(3-2*fx);fy=fy*fy*(3-2*fy);
  const a=h3(xi,yi,0,s),b=h3(xi+1,yi,0,s),c=h3(xi,yi+1,0,s),d=h3(xi+1,yi+1,0,s);return(a+(b-a)*fx+(c-a+(a-b+d-c)*fx)*fy)*2-1}
// fbm split in two: octaves coarser than the grid are evaluated on a coarse grid and interpolated, finer ones per pixel down to ~2.5 px
const GS=8,GW=W/GS+1,GH=H/GS+2;
function octs(l0,lmin,lmax){const o=[];let l=l0,a=1;while(l>lmin){if(l<=lmax)o.push([l,a]);l*=0.5;a*=0.5}return o}
function fb(P,o,s){let v=0;for(const[l,a]of o)v+=a*vn3(P[0]/l,P[1]/l,P[2]/l,s);return v}
function fb2(x,y,o,s){let v=0;for(const[l,a]of o)v+=a*vn2(x/l,y/l,s);return v}
// ---------- scale timeline: key widths (log10 metres) and how long each leg takes ----------
const KEY=[[0,0.85],[3,0.85],[9,3.3],[13,5.6],[17,7.25],[19.5,7.25],[23,9.15],[24.5,9.15],[29,12.0],[31,13.4],[34,15.2],[37,17.3],[38.5,17.3],[42,20.4],[45.5,21.05],[48.5,22.9],[50,22.9],[54,25.6],[57.5,27.3],[61,27.3],[67,0.85],[70,0.85]];
const LOOP=70*24;
function zAt(t){const s=(t%LOOP)/24;for(let i=0;i+1<KEY.length;i++){const a=KEY[i],b=KEY[i+1];if(s<=b[0]){const u=(s-a[0])/(b[0]-a[0]);
  // the return dive goes in on a steep ease so it feels like falling
  const e=i===KEY.length-3?(1-Math.pow(1-u,3)):(u*u*(3-2*u));return a[1]+(b[1]-a[1])*e}}return KEY[0][1]}
// ---------- the camp: objects in metres around her ----------
const FIRE=[1.6,0.7],TENT=[-2.6,-1.4],LAKE=[34,-22],LAKER=20;
function road(x){return 140+60*Math.sin(x/420)+25*Math.sin(x/130)}
function cityPop(x,y){// a town nearby, a city 45 km away, and cities scattered over the globe on a coarse grid
  let p=0;const cs=[[600,-350,260,1],[2600,-1800,700,0.8],[-41000,26000,9000,1.6],[120000,-60000,20000,1.2],[-9000,-7000,500,0.7],[7000,9000,400,0.6]];
  for(const c of cs){const d=Math.hypot(x-c[0],y-c[1])/c[2];if(d<3)p+=c[3]*Math.exp(-d*d)}
  const G=4e5,gi=fl(x/G),gj=fl(y/G);for(let j=gj-1;j<=gj+1;j++)for(let i=gi-1;i<=gi+1;i++){if(hash(i,j,61)>0.42)continue;const cx=(i+hash(i,j,62))*G,cy=(j+hash(i,j,63))*G,r=2e4+6e4*hash(i,j,64);const d=Math.hypot(x-cx,y-cy)/r;if(d<3)p+=Math.exp(-d*d)}return p}
// ---------- Earth's surface colour at a point on the sphere ----------
const CN={ocean:['#08162c','#0e1e36','#16284a'],grass:['#13231a','#18301f','#1e3a24','#26462a'],forest:['#0a160e','#0e2014','#12281a'],rock:['#262a36','#30343f','#3c404c'],sand:['#3a3a40','#46464a'],road:'#2c2c34',lit:['#4a3a1e','#6a4e22','#8a6a2a','#b08a3a']};
const CD={ocean:['#0e3a7a','#14488a','#1c58a0'],grass:['#4a7a3a','#5a8a42','#6a9a4a','#7aa852'],forest:['#2a5a2e','#336636','#3c723e'],rock:['#7a6a5a','#8a7a68','#9a8a76'],sand:['#c8b488','#d8c498']};
let FR=null;
function prepFrame(z){const mpp=Math.pow(10,z)/W;
  const oC=octs(RE*0.9,2.5*mpp,1e30),fine=oC.filter(o=>o[0]<GS*5*mpp),coarse=oC.filter(o=>o[0]>=GS*5*mpp);
  const sC=[];const P=[0,0,0];for(let j=0;j<GH;j++)for(let i=0;i<GW;i++){const x=(i*GS-W/2)*mpp,y=(j*GS-H/2)*mpp;const q=RE*RE-x*x-y*y;if(q<=0){sC.push(0,0,0,0);continue}P[0]=x;P[1]=y;P[2]=Math.sqrt(q);sC.push(fb(P,coarse,1),fb(P,coarse,2),fb(P,coarse,3),cityPop(x,y))}
  return{mpp,fine,f2:fine.slice(0,1),sC}}
const C0=(()=>{const o=octs(RE*0.9,0.05,1e30);return fb([0,0,RE],o,1)})();
function earthPix(i,j,x,y,F,t){
  const q=RE*RE-x*x-y*y;if(q<=0)return null;const pz=Math.sqrt(q);
  // coarse octaves from the grid (bilinear), fine ones here
  const gx=i/GS,gy=j/GS,ix=fl(gx),iy=fl(gy),fx=gx-ix,fy=gy-iy,k=(iy*GW+ix)*4,k2=k+GW*4;const sC=F.sC;
  const w00=(1-fx)*(1-fy),w10=fx*(1-fy),w01=(1-fx)*fy,w11=fx*fy;
  const bil=c=>sC[k+c]*w00+sC[k+4+c]*w10+sC[k2+c]*w01+sC[k2+4+c]*w11;
  const c=bil(0)+fb2(x,y,F.fine,1)-C0+0.1,m=bil(1)+fb2(x,y,F.f2,2),cl=bil(2)+fb2(x,y,F.f2,3);
  const nz=pz/RE,nx=x/RE,ny=y/RE,day=nx*SUN[0]+ny*SUN[1]+nz*SUN[2];
  // keep a coast about 90 km east: a local ramp down into the sea, fading out over a few thousand km
  const cb=Math.hypot(x,y)<4e6?clamp((x*0.9+y*0.42-9e4)/2.4e5,0,1)*0.6*Math.exp(-((x*x+y*y)/(2.5e6*2.5e6))):0;
  let cls,sh;const cc=c-cb;
  if(Math.hypot(x-LAKE[0],y-LAKE[1])<LAKER+3*Math.sin(Math.atan2(y-LAKE[1],x-LAKE[0])*5)){
    if(F.mpp<0.6){const q=hash(fl(x/0.5),fl(y/0.5),fl(t/5)+90);if(q<0.012)return'#c8d8f0';if(q<0.03)return'#4a6088'}cls='ocean';sh=1}
  else if(cc<0){cls='ocean';sh=cc<-0.08?0:cc<-0.03?1:2}
  else if(cc<0.025){cls='sand';sh=cc<0.012?0:1}
  else if(cc>0.5){cls='rock';sh=cc>0.6?2:cc>0.55?1:0}
  else if(m>0.12&&Math.hypot(x,y)>9){cls='forest';sh=cl>0.12?2:cl>-0.12?1:0;
    if(F.mpp<1.6){// individual tree crowns, lit from the moon up-left
      const cs=5,ci=fl(x/cs),cj=fl(y/cs);let best=9,dx_=0,dy_=0;const oi=(x/cs-ci)<0.5?-1:0,oj=(y/cs-cj)<0.5?-1:0;for(let jj=cj+oj;jj<=cj+oj+1;jj++)for(let ii=ci+oi;ii<=ci+oi+1;ii++){const tx=(ii+hash(ii,jj,21))*cs,ty=(jj+hash(ii,jj,22))*cs,r=1.8+1.4*hash(ii,jj,23);const d=Math.hypot(x-tx,y-ty)/r;if(d<best){best=d;dx_=(x-tx)/r;dy_=(y-ty)/r}}
      if(best>1)return'#060c08';const l=-(dx_+dy_);return l>0.7?'#1e3a22':l>0.1?'#16301c':best>0.8?'#0c1a10':'#112616'}}
  else if(F.mpp>0.25&&F.mpp<400&&Math.hypot(x,y)>60&&m<0.05){// farmland: a rotated patchwork of plots with hedgerows
    const u_=x*0.94+y*0.34,v_=-x*0.34+y*0.94,pu=fl(u_/160),pv=fl(v_/110),hq=hash(pu,pv,17);
    if(F.mpp<12&&(((u_%160)+160)%160<F.mpp*1.2||((v_%110)+110)%110<F.mpp*1.2))return CN.forest[1];
    if(hq<0.18)return'#2a2a1e';if(hq<0.3)return'#24261a';cls='grass';sh=hq<0.55?1:hq<0.8?2:3}
  else{cls='grass';sh=clamp(fl((m+0.6)*3+(F.mpp>0.1?cl*4:0)),0,3);if(F.mpp<0.04){const q=hash(fl(x/0.07),fl(y/0.07),5);if(q>0.78)sh=Math.min(3,sh+1);else if(q<0.12)sh=Math.max(0,sh-1)}}
  if(cls!=='ocean'&&Math.abs(y-road(x))<3&&F.mpp<60){return CN.road}
  if(day>0.04){// the sunlit crescent: day colours and white clouds
    if(cl>0.22)return day>0.12?'#e8ecf0':'#b8c0cc';const r=CD[cls];return r[Math.min(sh,r.length-1)]}
  // night side: city lights, faint moonlit clouds
  if(cl>0.25&&F.mpp>2000)return cl>0.4?'#2a3048':'#1e2438';
  if(cls!=='ocean'){const pop=bil(3);if(pop>0.05){const cs=Math.pow(2,Math.ceil(Math.log2(Math.max(F.mpp,8))));const hh=hash(fl(x/cs),fl(y/cs),77);
      if(F.mpp<25){// close up, lights line the streets of a grid
        const su=((x*0.94+y*0.34)%70+70)%70,sv=((-x*0.34+y*0.94)%55+55)%55,on=su<Math.max(4,F.mpp)||sv<Math.max(4,F.mpp);
        if(on&&pop>0.25){const q=hash(fl(x/(F.mpp*2+4)),fl(y/(F.mpp*2+4)),78);if(q<0.5)return q<0.12?'#fff0b0':q<0.3?'#f0b050':'#a8662a';return'#3a3226'}
        if(pop>0.4&&hash(fl(x/12),fl(y/12),79)<0.25)return'#2a2a2c'}
      else if(hh<pop*0.35)return hh<pop*0.1?'#fff0b0':hh<pop*0.22?'#f0b050':'#a8662a'}}
  const r=CN[cls];return r[Math.min(sh,r.length-1)]}
// warm light from the campfire: three flat bands of light on the grass
let FLK=0;function fireBand(x,y){const dx=x-FIRE[0],dy=y-FIRE[1];if(dx*dx+dy*dy>6)return 0;const d=Math.sqrt(dx*dx+dy*dy)+FLK;return d<0.9?3:d<1.5?2:d<2.3?1:0}
const LIT={'#13231a':['#1e2a1a','#2a321c','#3a3c20'],'#18301f':['#223420','#2e3c22','#404626'],'#1e3a24':['#283e24','#344626','#48502a'],'#26462a':['#30482a','#3c502c','#525a30'],'#0e1e36':['#1a2638','#262e3c','#363842'],'#0c1c12':['#182416','#222c18','#32361c']};
// ---------- her and the camp, drawn in metres, then snapped to pixels ----------
function camp(g,z,t){const mpp=Math.pow(10,z)/W,sx=x=>W/2+x/mpp,sy=y=>H/2+y/mpp,sz=m=>m/mpp;if(sz(1)<0.6)return;
  const fb_=t=>fireBand(0,0,t);
  // tent: two sloped panels (the one facing the fire lit warm), a zipped door, guy lines
  {const[cx,cy]=TENT;const P_=(dx,dy)=>[sx(cx+dx),sy(cy+dy)];
   poly(g,[P_(-1.15,-0.95),P_(1.15,-0.95),P_(1.2,0),P_(-1.2,0)],'#7a3a18');
   poly(g,[P_(-1.2,0),P_(1.2,0),P_(1.15,0.95),P_(-1.15,0.95)],'#c8682a');
   if(sz(1)>6){poly(g,[P_(-1.2,0.02),P_(1.2,0.02),P_(1.17,0.35),P_(-1.17,0.35)],'#e08a3a')}
   L(g,sx(cx-1.25),sy(cy),sx(cx+1.25),sy(cy),'#ffd080');
   if(sz(1)>8){poly(g,[P_(1.15,-0.5),P_(1.6,0),P_(1.15,0.5)],'#2a1a14');L(g,sx(cx+1.15),sy(cy),sx(cx+1.55),sy(cy),'#8a5a3a');
     for(const[dx,dy]of[[-1.15,-0.95],[1.15,-0.95],[-1.15,0.95],[1.15,0.95]])L(g,sx(cx+dx),sy(cy+dy),sx(cx+dx*1.4),sy(cy+dy*1.5),'#5a5a60')}}
  // blanket, red with a plaid
  {const x0=-0.6,y0=-1.1,w=1.3,h=2.1;R(g,sx(x0),sy(y0),sz(w),sz(h),'#7a2030');if(sz(0.2)>=2){for(let k=0.15;k<w;k+=0.32)R(g,sx(x0+k),sy(y0),Math.max(1,sz(0.05)),sz(h),'#a8404a');for(let k=0.15;k<h;k+=0.32)R(g,sx(x0),sy(y0+k),sz(w),Math.max(1,sz(0.05)),'#a8404a')}
   R(g,sx(x0),sy(y0),sz(w),Math.max(1,sz(0.04)),'#c8606a')}
  // her, lying on her back, head up-frame, one arm raised toward the sky (we look straight down on it)
  {const u=sz(1);if(u>=3){
    // her shadow on the blanket, thrown away from the fire
    ell(g,sx(-0.1),sy(0.36),sz(0.24),sz(0.52),'#5a1624');disc(g,sx(-0.08),sy(-0.14),sz(0.2),'#5a1624');
    // hair fanned out on the blanket behind her head
    if(u>=16){for(let k=0;k<6;k++){const a=-2.7+k*0.48;disc(g,sx(Math.cos(a)*0.17),sy(-0.17+Math.sin(a)*0.15),sz(0.08),'#2a1a1a')}}
    ell(g,sx(-0.02),sy(0.28),sz(0.2),sz(0.3),'#b07a18');ell(g,sx(0.01),sy(0.25),sz(0.17),sz(0.26),'#e0a828');ell(g,sx(0.04),sy(0.22),sz(0.1),sz(0.18),'#f8cc50');  // sweater, lit from the fire on her right
    ell(g,sx(-0.1),sy(0.78),sz(0.07),sz(0.28),'#2a3a6a');ell(g,sx(0.08),sy(0.76),sz(0.07),sz(0.3),'#34487a');               // jeans
    disc(g,sx(-0.1),sy(1.06),sz(0.05),'#e8e8e8');disc(g,sx(0.08),sy(1.06),sz(0.05),'#e8e8e8');                            // sneakers
    ell(g,sx(-0.26),sy(0.36),sz(0.05),sz(0.2),'#d8a020');                                                                   // arm at her side
    disc(g,sx(0),sy(-0.17),sz(0.17),'#2a1a1a');disc(g,sx(0.01),sy(-0.12),sz(0.11),'#d8a888');disc(g,sx(0.025),sy(-0.125),sz(0.085),'#f4cca4');                            // hair, face
    if(u>=24){P(g,sx(-0.03),sy(-0.13),'#2a1a1a');P(g,sx(0.05),sy(-0.13),'#2a1a1a');P(g,sx(0.01),sy(-0.06),'#c87a6a')}  // eyes, open, looking up
    // the raised arm: foreshortened, a sleeve and a hand pointing straight at us; it sways as she traces constellations
    const ax=0.22+Math.sin(t*0.03)*0.05,ay=0.05+Math.cos(t*0.025)*0.04;ell(g,sx(ax),sy(ay),sz(0.07),sz(0.09),'#f0c040');disc(g,sx(ax+0.01),sy(ay-0.06),sz(0.05),'#f0c8a0');
    // hair spread on the blanket
}
   else P(g,sx(0),sy(0.3),'#f0c040')}
  // campfire: stone ring, logs, flickering tongues
  {const[fx,fy]=FIRE;for(let k=0;k<9;k++){const a=k/9*6.28;disc(g,sx(fx+Math.cos(a)*0.42),sy(fy+Math.sin(a)*0.42),sz(0.09),k%2?'#6a6a70':'#8a8a8a')}
   L(g,sx(fx-0.3),sy(fy-0.2),sx(fx+0.3),sy(fy+0.2),'#4a2a14',Math.max(1,rd(sz(0.08))));L(g,sx(fx-0.3),sy(fy+0.2),sx(fx+0.3),sy(fy-0.2),'#5a3418',Math.max(1,rd(sz(0.08))));
   for(let k=0;k<6;k++){const a=t*0.3+k*1.7,r=0.08+0.1*hash(k,fl(t/3));disc(g,sx(fx+Math.cos(a)*r),sy(fy+Math.sin(a)*r),sz(0.12+0.06*hash(k,fl(t/2),4)),k<2?'#ffe880':k<4?'#ffa030':'#e05020')}
   disc(g,sx(fx),sy(fy),sz(0.06),'#ffffff');
   // sparks rising: seen from above they drift outward
   if(sz(1)>10)for(let k=0;k<5;k++){const a=(t*0.02+k*0.2)%1,ang=hash(k,fl((t*0.02+k*0.2)))*6.28;P(g,sx(fx+Math.cos(ang)*a*1.4),sy(fy+Math.sin(ang)*a*1.4),a<0.5?'#ffd060':'#c05020')}}
  // fireflies over the grass
  if(sz(1)>2.5)for(let k=0;k<14;k++){const x=(hash(k,1)-0.5)*14+Math.sin(t*0.02+k)*0.8,y=(hash(k,2)-0.5)*9+Math.cos(t*0.017+k*2)*0.6;if(Math.sin(t*0.09+k*1.9)>0.3){P(g,sx(x),sy(y),'#e8ff80');if(sz(1)>20)P(g,sx(x)+1,sy(y),'#7aa040')}}
  // cars on the road: headlight pairs
  if(sz(1)>0.004&&sz(1)<3)for(let k=0;k<5;k++){const x=((t*0.6*(k%2?1:-1)*8+k*900)%3000+3000)%3000-1500;const y=road(x);P(g,sx(x),sy(y),k%2?'#fff4c0':'#ff4a3a')}}
// ---------- celestial bodies ----------
function sphere(g,cx,cy,r,col,lit,seed){// a lit sphere: day colours by noise, terminator from the Sun direction (in plane + from below)
  if(r<1.6){P(g,cx,cy,lit[1]);if(r>1){P(g,cx+1,cy,lit[0]);P(g,cx,cy+1,col[1])}return}const R0=Math.ceil(r);
  for(let y=-R0;y<=R0;y++)for(let x=-R0;x<=R0;x++){const q=r*r-x*x-y*y;if(q<0)continue;const nz=Math.sqrt(q)/r,nx=x/r,ny=y/r;const d=nx*SUN[0]+ny*SUN[1]+nz*SUN[2];
    const n=vn3(nx*3,ny*3,nz*3,seed)+0.5*vn3(nx*7,ny*7,nz*7,seed+1);const c=d>0.05?lit[n>0.3?2:n>-0.2?1:0]:col[n>0?1:0];P(g,cx+x,cy+y,c)}}
const PLAN=[['Mercury.',5.79e10,2.44e6,'#a8a098',0.3],['Venus.',1.082e11,6.05e6,'#e8d098',2.1],['Mars.',2.279e11,3.39e6,'#d86a3a',4.0],['Jupiter.',7.785e11,6.99e7,'#d8b088',1.2],['Saturn.',1.432e12,5.82e7,'#e8d4a0',3.3],['Uranus.',2.867e12,2.54e7,'#9ad8e0',5.4],['Neptune.',4.515e12,2.46e7,'#5a7ae0',0.8]];
// arc of a circle (only the part near the screen) in pixels
function arc(g,cx,cy,r,c,dash){if(r<1)return;const toC=Math.atan2(H/2-cy,W/2-cx),dist=Math.hypot(W/2-cx,H/2-cy);if(Math.abs(dist-r)>230)return;
  const span=r<400?PI:Math.min(PI,250/r);const n=fl(span*2*r*1.2)+8;let last=-1;
  for(let i=0;i<=n;i++){const a=toC-span+i/n*span*2;const x=fl(cx+Math.cos(a)*r),y=fl(cy+Math.sin(a)*r);if(x<0||y<0||x>=W||y>=H)continue;const k=y*W+x;if(k===last)continue;last=k;if(dash&&((x+y)&3))continue;P(g,x,y,c)}}
// stars near the Sun, in light years
const NAMED=[['Centauri alpha.',4.37,-0.6,'#fff0c0',2],['Barnard Star.',5.96,1.9,'#e86a3a',1],['Sirius.',8.6,2.6,'#e8f0ff',2],['Weaving actresses.',25,-2.2,'#d8e4ff',2],['Big Horn Star.',36.7,0.9,'#ffb060',2],['Sam-a-four.',548,2.0,'#ff7a4a',3],['North Star.',433,-1.2,'#fff4d8',2]];
// ---------- galaxies: surface brightness from arms, bulge and dust; posterized into flat bands ----------
const GC=[SUNP[0]+-8.2*KPC*0.9,SUNP[1]+8.2*KPC*0.43]; // galactic centre, 8.2 kpc from the Sun
const AND=[GC[0]+765*KPC*0.78,GC[1]-765*KPC*0.62];
const GAL=[{c:GC,r:15*KPC,inc:0,pa:0.3,arms:4,seed:1,col:0},{c:AND,r:23*KPC,inc:1.3,pa:0.65,arms:2,seed:2,col:1},
  {c:[AND[0]+200*KPC*0.45,AND[1]+200*KPC*0.9],r:8*KPC,inc:0.9,pa:-0.4,arms:2,seed:3,col:0},{c:[GC[0]+50*KPC*0.2,GC[1]+50*KPC*0.98],r:4.5*KPC,inc:0.6,pa:1.1,arms:0,seed:4,col:2},{c:[GC[0]+62*KPC*0.5,GC[1]+62*KPC*0.86],r:2.5*KPC,inc:0.5,pa:0.2,arms:0,seed:5,col:2},
  {c:[AND[0]-30*KPC,AND[1]+25*KPC],r:2*KPC,inc:0.3,pa:0,arms:0,seed:6,col:2},{c:[GC[0]-260*KPC,GC[1]-140*KPC],r:1.5*KPC,inc:0.2,pa:0,arms:0,seed:7,col:2},{c:[GC[0]+330*KPC,GC[1]+210*KPC],r:1.8*KPC,inc:0.4,pa:0,arms:0,seed:8,col:2}];
const GR=[['#0a0c1c','#1c2248','#34407a','#5a6eaa','#9ab0dc','#e8f0ff'],['#0e0c1c','#2a2244','#4a3e6a','#7a6a94','#b8a8c8','#f8f0ff'],['#0c0c1a','#22223a','#3a3a5a','#6060808','#9a9ab0','#e0e0f0']].map(r=>r.map(c=>c.length>7?c.slice(0,7):c));
const BULGE=['#0a0c1c','#3a2a2a','#6a4a34','#a87a4a','#e0b878','#fff0c8'];
function galLum(G,x,y){const dx=x-G.c[0],dy=y-G.c[1];const ca=Math.cos(G.pa),sa=Math.sin(G.pa);let u=dx*ca+dy*sa,v=(-dx*sa+dy*ca)/Math.cos(G.inc);const r=Math.hypot(u,v)/G.r;if(r>1.6)return[0,0];
  const th=Math.atan2(v,u);let arm=0;if(G.arms){const ph=th*G.arms/2*2-Math.log(r+0.02)*G.arms/Math.tan(13*D2R)*0.5;arm=Math.pow(0.5+0.5*Math.cos(ph),3)}
  const disk=Math.exp(-r*3.2)*(0.35+1.8*arm)*(G.arms?1:1.6),bul=Math.exp(-r*r*90)*6;const dust=G.arms?Math.pow(0.5+0.5*Math.cos(th*G.arms/2*2-Math.log(r+0.02)*G.arms/Math.tan(13*D2R)*0.5+0.7),8)*(r<0.7?0.6:0):0;
  return[Math.max(0,disk*(1-dust)+bul)*(r>1?Math.max(0,1.6-r)/0.6:1),bul/(disk+bul+1e-6)]}
// ---------- cosmic web: ridged noise filaments, the Local Group sitting on one ----------
// ridged octaves: each one a net of thin bright lines; octaves far bigger than the view are shifted so a ridge runs through us
function web(x,y,mpp){let v=0,amp=0,l=4e25,a=1;const wid=W*mpp;for(let k=0;k<7&&l>3*mpp;k++){let n=vn2(x/l+0.37,y/l+0.71,9+k);n=1-Math.abs(n);const n2=n*n,n4=n2*n2,n8=n4*n4;v+=a*n8*n8*n8*n2;amp+=a;l*=0.5;a*=0.62}
  return amp?v/amp:0}
// ---------- caption ----------
const CAP=[[1.7,'On the grass by the lake, she’s counting stars.'],[3.2,'Camp fires, tents and a lake.'],[4.9,'Small town lights in the valley.'],[6.4,'The night coast.'],[8.2,'Earth, half in the day.'],[10.2,'Earth and the moon.'],[12.4,'The sun and the inner planets.'],[14.2,'The whole solar system.'],[16.3,'Ort Cloud.'],[18.6,'The nearest star to the sun.'],[20.3,'Inside the Milky Way.'],[22.3,'Galaxy.'],[24,'This is a cluster of galaxies.'],[26.3,'Large scale structure of the universe.'],[99,'The outer edge of the observable universe.']];
function widthTxt(z){const m=Math.pow(10,z);const f=(v,u)=>{const d=v>=10?0:1;return(+v.toFixed(d)).toString()+' '+u};
  if(m<1000)return f(m,'M-m-m-m-m-m-m-m-m-m-m-m-m-m-m-m-m-m-m.');if(m<1e7)return f(m/1000,'Kilometres.');if(m<1.5e10)return f(m/1e7,'Ten thousand kilometres.');if(m<6e15)return f(m/AU,'Astronomy unit.');
  const ly=m/LY;if(ly<1e4)return f(ly,'Light years.');if(ly<1e8)return f(ly/1e4,'A thousand light years.');return f(ly/1e8,'Billions of light years.')}
function draw(s,g){const t=s.t,z=s.opt.manual?s.opt.z:zAt(t);s.z=z;const mpp=Math.pow(10,z)/W,sx=x=>W/2+x/mpp,sy=y=>H/2+y/mpp;
  const im=g.createImageData(W,H),u=new Uint32Array(im.data.buffer),BG=U('#04050c');
  const er=RE/mpp;
  // --- 1. space behind everything: stars and, further out, galaxies and the web
  u.fill(BG);
  if(er<Math.hypot(W,H)){
    // posterized surface brightness of galaxies (or the web) per pixel: light per pixel grows with pixel area, so the Milky Way's glow emerges as we pull back
    const pa=mpp*mpp,PA21=Math.pow(1e21/W,2),EXP=6*(pa/PA21<=1?Math.pow(pa/PA21,0.4):Math.pow(pa/PA21,0.3));
    if(z>17.8){const showWeb=z>23.2;
      for(let j=0;j<H;j++)for(let i=0;i<W;i++){const x=(i-W/2+0.5)*mpp,y=(j-H/2+0.5)*mpp;let L=0,bf=0,col=0;
        for(const G of GAL){const dx=x-G.c[0],dy=y-G.c[1];if(dx*dx+dy*dy>(G.r*1.7)**2)continue;const r=galLum(G,x,y);const l=r[0]*EXP;if(l>L){L=l;bf=r[1];col=G.col}}
        if(showWeb){const w=web(x,y,mpp);const lw=Math.max(0,w-0.03)*16*Math.min(1,(z-23.2)/1.2);if(lw>L){L=lw;bf=0;col=1}
          if(w>0.12){const cs=Math.pow(2,Math.ceil(Math.log2(mpp)));if(hash(fl(x/cs),fl(y/cs),41)<(w-0.12)*0.6*Math.min(1,(z-23.2)/1.2)){u[j*W+i]=UU(w>0.6?'#ffffff':'#c8c0e8');continue}}}
        const lv=L>6?5:L>2.2?4:L>0.8?3:L>0.28?2:L>0.09?1:0;if(!lv)continue;
        // HII regions in the arms, pink knots
        if(z<21.8&&z>20.4&&lv>=3&&bf<0.25&&hash(fl(x/(0.3*KPC)),fl(y/(0.3*KPC)),31)<0.012){u[j*W+i]=UU('#ff7aaa');continue}
        u[j*W+i]=UU(bf>0.55?BULGE[lv]:GR[col][lv])}}
    // galaxies smaller than a few pixels: keep each a visible tilted smudge with a bright core
    if(z>21.6&&z<26){for(const G of GAL){const rp=G.r/mpp;if(rp>7)continue;const cx=fl(W/2+G.c[0]/mpp),cy=fl(H/2+G.c[1]/mpp);if(cx<-8||cy<-8||cx>W+8||cy>H+8)continue;
      const rx=Math.max(rp>0.5?1:0,rp*0.8),ry=Math.max(0,rx*Math.cos(G.inc));const c=GR[G.col];
      for(let y=-Math.ceil(ry);y<=Math.ceil(ry);y++)for(let x=-Math.ceil(rx);x<=Math.ceil(rx);x++){const q=(rx?x*x/(rx*rx):x*x?9:0)+(ry?y*y/(ry*ry):y*y?9:0);if(q>1)continue;const X=cx+x,Y=cy+y;if(X>=0&&Y>=0&&X<W&&Y<H)u[Y*W+X]=U(c[q<0.3?5:4])}
      if(cx>=0&&cy>=0&&cx<W&&cy<H)u[cy*W+cx]=U(rp>0.4?'#fff4d8':c[3])}}
    // individual stars: local stars as points, faded out by count as we leave them behind
    if(z>14.6&&z<20){const cs=1.2*LY,cpx=cs/mpp;const keep=clamp((19.9-z)/1.4,0,1);const rng_=(i,j,k)=>hash(i,j,k);
      const i0=fl((-W/2)*mpp/cs)-1,i1=fl((W/2)*mpp/cs)+1,j0=fl((-H/2)*mpp/cs)-1,j1=fl((H/2)*mpp/cs)+1;
      if((i1-i0)*(j1-j0)<60000)for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){if(rng_(i,j,1)>0.5)continue;const b=rng_(i,j,2);if(b>keep*0.9+0.1&&b>0.06)continue;
        const x=(i+rng_(i,j,3))*cs,y=(j+rng_(i,j,4))*cs;if(Math.hypot(x,y)<cs)continue;const px=fl(sx(x)),py=fl(sy(y));if(px<0||py<0||px>=W||py>=H)continue;
        const c=b<0.05?'#ffffff':b<0.2?'#d8e0ff':b<0.5?'#fff0c8':'#ffb080';u[py*W+px]=U(c)}}
    // fixed backdrop stars when the Earth fills less of the screen (z 7..15): the sky beyond
    if(z>6.6&&z<17){const r=rng(5);for(let k=0;k<160;k++){const x=fl(r()*W),y=fl(r()*H),b=r();u[y*W+x]=U(b<0.7?'#1e2236':b<0.93?'#40486a':'#9aa0c0')}}
  }
  // --- 2. Earth: per pixel, every scale from the grass blades to the planet
  if(er>=6&&z<9.5){const F=prepFrame(z);const fireOn=z<2.4;FLK=Math.sin(t*0.5)*0.08+Math.sin(t*1.3)*0.05;
    const x0=Math.max(0,fl(W/2-er-1)),x1=Math.min(W,Math.ceil(W/2+er+1)),y0=Math.max(0,fl(H/2-er-1)),y1=Math.min(H,Math.ceil(H/2+er+1));
    for(let j=y0;j<y1;j++)for(let i=x0;i<x1;i++){const x=(i-W/2+0.5)*mpp,y=(j-H/2+0.5)*mpp;let c=earthPix(i,j,x,y,F,t);if(c===null)continue;
      if(fireOn){const b=fireBand(x,y);if(b&&LIT[c])c=LIT[c][b-1]}u[j*W+i]=UU(c)}
    // atmosphere: a thin blue limb on the day side, violet on the night side
    if(er>3&&er<400){const n=fl(er*7);for(let k=0;k<n;k++){const a=k/n*6.28,cx=Math.cos(a),cy=Math.sin(a);const day=cx*SUN[0]+cy*SUN[1];
      for(const dr of[1,2]){if(dr===2&&day<0)continue;const px=fl(W/2+cx*(er+dr)),py=fl(H/2+cy*(er+dr));if(px>=0&&py>=0&&px<W&&py<H)u[py*W+px]=U(day>0?(dr===1?'#8ac8ff':'#3a6ac0'):'#2a2a5a')}}}}
  // the edge of what we can see: the cosmic microwave background, the oldest light
  if(z>26.4){const rr=4.4e26/mpp,cx=W/2,cy=H/2;for(let j=0;j<H;j++)for(let i=0;i<W;i++){const d=Math.hypot(i-cx,j-cy);if(d<rr-0.5)continue;
      if(d<rr+5){const n=vn3(i*0.25,j*0.25,t*0.01,11)+0.5*vn3(i*0.6,j*0.6,1,12);u[j*W+i]=UU(n>0.35?'#e8a060':n>0?'#c06038':n>-0.35?'#7a3a40':'#3a2a4a')}else u[j*W+i]=UU('#020206')}}
  g.putImageData(im,0,0);
  // --- 3. her camp
  if(z<4.6)camp(g,z,t);
  // --- 4. the Moon, Sun, planets, orbits, belts
  if(z>7&&z<11.5){const ma=-0.55,mx=sx(Math.cos(ma)*3.844e8),my=sy(Math.sin(ma)*3.844e8);if(z>8)arc(g,W/2,H/2,3.844e8/mpp,'#2a2e44',true);sphere(g,mx,my,Math.max(0.8,1.737e6/mpp),['#141418','#1c1c22'],['#6a6a70','#9a9aa0','#c8c8cc'],7);if(z>8.3&&z<10.3){ztxt(g,'Moon.',mx+4,my-11,'#8a90b0',9,'#04050c');ztxt(g,'Earth.',W/2+5,H/2+3,'#6a8ac8',9,'#04050c')}}
  if(z>=9.5||er<6){if(er>=0.7)sphere(g,W/2,H/2,er,['#0a1430','#0e1c3a'],['#2a5aa8','#3a78c8','#e8ecf0'],3);else if(z<16){P(g,W/2,H/2,'#6aa8ff');if(z<13.5)P(g,W/2+1,H/2,'#3a6ac0')}}
  if(z>9&&z<17.5){const scx=sx(SUNP[0]),scy=sy(SUNP[1]),sr=6.96e8/mpp;
    // orbits around the Sun, including ours, through her
    if(z>10)arc(g,scx,scy,AU/mpp,'#34507a',true);for(const p of PLAN){if(p[1]/mpp>1.5&&z>9.6)arc(g,scx,scy,p[1]/mpp,'#2c3048',true)}
    // asteroid belt and Kuiper belt as scattered flecks
    const belt=(r0,r1,n,c,sd)=>{if(r1/mpp<4||r0/mpp>900)return;for(let k=0;k<n;k++){const a=hash(k,sd)*6.28+t*0.0004*(1-hash(k,sd+1)),r=r0+(r1-r0)*hash(k,sd+2);P(g,scx+Math.cos(a)*r/mpp,scy+Math.sin(a)*r/mpp,c)}};
    belt(2.2*AU,3.3*AU,700,'#6a6050',3);belt(30*AU,50*AU,1400,'#5a6a8a',4);
    // Oort cloud: a faint spherical swarm (seen through, so denser toward the middle)
    if(z>14&&z<17.5){for(let k=0;k<2600;k++){const r=(2000+98000*Math.pow(hash(k,6),2.2))*AU,a=hash(k,7)*6.28,c=Math.sqrt(1-Math.pow(hash(k,8),2));P(g,scx+Math.cos(a)*r*c/mpp,scy+Math.sin(a)*r*c/mpp,hash(k,9)<0.3?'#8a9ac0':'#4a5678')}}
    // heliopause
    if(z>12.8&&z<15)arc(g,scx,scy,120*AU/mpp,'#3a2a5a',false);
    // planets
    for(const p of PLAN){const a=p[4]+t*0.002*Math.pow(AU/p[1],1.5),px=scx+Math.cos(a)*p[1]/mpp,py=scy+Math.sin(a)*p[1]/mpp,pr=p[2]/mpp;if(p[1]/mpp<1)continue;
      if(pr>1)disc(g,px,py,pr,p[3]);else P(g,px,py,p[3]);if(p[0]==='Saturn.'&&pr>1)ring(g,px,py,pr*2.2,'#c8b488',pr*0.8);
      if(z>10.6&&z<14.4&&p[1]/mpp>8&&px>-20&&px<W+20)ztxt(g,p[0],px+3,py-10,'#8a90b0',9,'#04050c')}
    // the Sun: a disc when it is big enough, else a hot point with a cross
    if(sr>2){disc(g,scx,scy,sr*1.25,'#7a3a1a');disc(g,scx,scy,sr*1.12,'#c86a20');disc(g,scx,scy,sr,'#ffc040');disc(g,scx-sr*0.1,scy-sr*0.1,sr*0.8,'#ffe070');disc(g,scx-sr*0.2,scy-sr*0.2,sr*0.45,'#fff8c0')}
    else{R(g,scx-1,scy-1,3,3,'#ffe070');P(g,scx,scy,'#ffffff');for(let k=2;k<5;k++){P(g,scx+k,scy,'#c88a30');P(g,scx-k,scy,'#c88a30');P(g,scx,scy+k,'#c88a30');P(g,scx,scy-k,'#c88a30')}}
    if(z>10.6&&z<15.5)ztxt(g,z<13?'Sun.':'Solar system.',scx,scy+(sr>2?sr+4:5),'#e8c070',9,'#04050c','c')}
  // named neighbour stars with labels
  if(z>16.2&&z<19.8){for(const n of NAMED){const r=n[1]*LY/mpp,x=sx(SUNP[0])+Math.cos(n[2])*r,y=sy(SUNP[1])+Math.sin(n[2])*r;if(x<-30||y<-10||x>W+30||y>H+10)continue;
      R(g,x-(n[4]>1?1:0),y-(n[4]>1?1:0),n[4]>1?3:1,n[4]>1?3:1,n[3]);P(g,x,y,'#ffffff');if(n[4]>2){P(g,x-2,y,n[3]);P(g,x+2,y,n[3])}
      if(z<19.2&&y<H-42&&x<W-50)ztxt(g,n[0],x+4,y-5,'#8a90b0',9,'#04050c')}
    const x=sx(SUNP[0]),y=sy(SUNP[1]);P(g,x,y,'#fff4a0');P(g,x+1,y,'#c8a040');if(z<19.2)ztxt(g,'Sun.',x+4,y+2,'#e8c070',9,'#04050c')}
  // "you are here" on the Milky Way, then on the Local Group
  if(z>19.7&&z<23.9){const x=fl(sx(SUNP[0])),y=fl(sy(SUNP[1]));const bl=(t%24)<16;if(bl){ring(g,x,y,4,'#ffe070');P(g,x,y,'#ffffff')}
    ztxt(g,z<22.5?'The sun’s here.':'Galaxy.',x+7,y-12,'#ffe8a0',9,'#04050c');L(g,x+3,y-3,x+6,y-6,'#ffe8a0');
    if(z>21.9&&z<24.4){const A=GAL[1],ax_=sx(A.c[0]),ay_=sy(A.c[1]);if(Math.hypot(ax_-x,ay_-y)>34)ztxt(g,'The Concierge galaxy.',ax_,ay_+8,'#c8b8e0',9,'#04050c','c')}}
  // --- 5. captions: what we are looking at, and how wide the view is
  const cap=CAP.find(c=>z<c[0])[1];ztxt(g,cap,8,H-30,'#e8e4d8',12,'#04050c');
  const ex=Math.round(z*10)/10;ztxt(g,'Width of view.'+widthTxt(z),8,H-15,'#8a90b0',9,'#04050c');
  // exponent readout, top right: 10^n 米
  {const n=String(fl(z+0.05));const ew=4*n.length;const x0=W-8-ew-24-12;txt(g,'10',x0,8,'#c8ccd8',2,'#04050c');txt(g,n,x0+24+1,4,'#ffe8a0',1,'#04050c');ztxt(g,'M-m-m-m-m-m-m-m-m-m-m-m-m-m-m-m-m-m-m.',x0+24+ew+3,6,'#c8ccd8',12,'#04050c')}
}
SAMPLES.push({id:'zoom',name:'Ten to twenty-six.',w:W,h:H,thumb:24*44,
  tags:['26 continuous cascading in the order of magnitude.','Select the noise level by pixel size.','City lights and morning lights on the ball.','Real-scale solar system with stars.','The brightness of the Milky Way emerges with the size of pixels.','The universe’s network of spinal noises.'],
  about:'A summer night, she lay on a blanket by the lake to look at the stars, and the lens began to fall up from two metres above her head, running away from the campfire and tents, the town in the valley, the night’s coastline, with only one side of the Earth that was lit by the sun, the moon orbit, the solar system, the Ort Nebula, the nearest star, the Milky Way, the constellation of this galaxy, until the large structure of the universe and the observable edge of the universe became wide from 8 metres to 93 billion light years, and then fell back to her in one breath. All distances and sizes were in real proportion; each frame of pixels calculated only the details of itself, so there was',
  controls:[{type:'toggle',key:'manual',label:'Manual scale.',def:false},{type:'range',key:'z',label:'Scale.',min:0.85,max:27.3,def:7.25}],
  onOpt(s,k){if(k==='manual'&&s.opt.manual&&s.z)s.opt.z=s.z},
  init(s){},tick(s){},draw,
  info(s){return '10^'+(s.z||0).toFixed(1)+' m'}});
})();

// ================= 6. 黑洞 =================


// ================= 7. 太阳边缘 =================


// ================= 8. 雪花 =================


// ================= 9. 坠入指尖 =================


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
for(const[v,l]of [[0.25,'¼'],[0.5,'½'],[1,'1×'],[2,'2×']]){const b=document.createElement('button');b.type='button';b.textContent=l;b.dataset.v=v;b.onclick=()=>{speed=v;for(const x of $('spd').children)x.classList.toggle('on',+x.dataset.v===speed)};$('spd').appendChild(b)}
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
