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
const toH=a=>'#'+a.map(v=>clamp(rd(v),0,255).toString(16).padStart(2,'0')).join('');
function mix(a,b,t){const A=hx(a),B=hx(b);return toH(A.map((v,i)=>v+(B[i]-v)*t))}

function vn(x,seed){const i=fl(x),f=x-i,a=hash(i,seed),b=hash(i+1,seed),u=f*f*(3-2*f);return a+(b-a)*u}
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

// recolor every pixel inside a mask through a cached palette map (used for light beams: a lit pixel becomes a lighter solid colour, never a blend)
function litMap(cache,u,tint,amt){let v=cache.get(u);if(v===undefined){const r=u&255,gg=(u>>8)&255,b=(u>>16)&255,T=hx(tint);
  const q=x=>Math.round(x/8)*8;v=((255<<24)|(clamp(q(b+(T[2]-b)*amt),0,255)<<16)|(clamp(q(gg+(T[1]-gg)*amt),0,255)<<8)|clamp(q(r+(T[0]-r)*amt),0,255))>>>0;cache.set(u,v)}return v}


// ================= masterwork helpers =================
function mkc(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');x.imageSmoothingEnabled=false;return[c,x]}
// tiny people, 5 px wide: side view (f=1 faces right, -1 left), front view and back view. x = left edge of the 5-px box, y = the ground row they stand on
const FIGT={
  side:['.hhh.','hhhhh','hhsss','hhses','.hss.','.ccc.','dccc.','dccc.','.ccc.','.ppp.'],
  front:['.hhh.','hhhhh','hsssh','heseh','.sss.','dcccd','dcccd','dcccd','kccck','.ppp.'],
  back:['.hhh.','hhhhh','hhhhh','hhhhh','.sss.','dcccd','dcccd','dcccd','kccck','.ppp.']};
function fig(g,x,y,o){
  const f=o.f||1,view=o.view||'side',pose=o.pose||'stand',fr=o.fr|0;
  const M={h:o.hr||'#2c2030',s:o.sk||'#f2c6a2',e:o.e||'#241820',c:o.c||'#c44a4a',d:o.d||'#8e3040',p:o.p||'#38385c',b:o.b||'#1c1826',k:o.k||'#e0a888'};
  if(o.shut)M.e=o.k||'#d9a084';
  const X=dx=>f>0?x+dx:x+4-dx;
  const px=(dx,yy,col)=>{g.fillStyle=col;g.fillRect(X(dx),yy,1,1)};
  const tp=FIGT[view];
  // vertical layout: head 5 rows, torso 4, hips 1, legs below
  let top,legs;
  const bob=(pose==='walk'&&(fr&1)===0)?-1:0;
  if(pose==='sit'){const sy=o.seat;top=sy-10;legs='sit'}
  else if(pose==='floor'){top=y-11;legs='floor'}
  else if(pose==='bust'){top=y-10;legs='none'}
  else{top=y-13+bob;legs='stand'}
  if(o.dy)top+=o.dy;
  const hd=o.nod|0; // head drop in px (dozing)
  // hair extras behind the head
  if(o.style==='long'){for(let r=4;r<9;r++)px(view==='side'?0:0,top+r,M.h);if(view!=='side'){for(let r=4;r<8;r++)px(4,top+r,M.h)}else px(1,top+4,M.h)}
  if(o.style==='bun'){px(view==='side'?0:1,top-1,M.h);px(view==='side'?1:2,top-1,M.h);if(view!=='side')px(3,top-1,M.h)}
  if(o.style==='tail'&&view==='side'){px(-1,top+1,M.h);px(-1,top+2,M.h);px(-2,top+3,M.h)}
  for(let r=0;r<10;r++){const s=tp[r],yy=top+r+(r<5?hd:0);for(let i=0;i<5;i++){const ch=s[i];if(ch!=='.')px(i,yy,M[ch])}}
  if(o.cap){px(0,top+hd,o.cap);px(1,top+hd,o.cap);px(2,top+hd,o.cap);px(3,top+hd,o.cap);if(view==='side'){for(let i=0;i<5;i++)px(i,top+1+hd,i<4?o.cap:o.cap);px(5,top+1+hd,o.cap2||o.cap)}}
  if(o.glasses&&view==='side'){px(3,top+3+hd,'#d8e4f0');px(4,top+3+hd,'#d8e4f0')}
  if(o.scarf){px(1,top+5,o.scarf);px(2,top+5,o.scarf);px(3,top+5,o.scarf);if(view==='side')px(0,top+6,o.scarf)}
  // legs
  const P0=top+10;
  if(legs==='stand'){const n=y-P0;// rows from hips+1 to ground-1
    if(pose==='walk'&&(fr&1)){for(let r=0;r<n-1;r++){const sp=r>=n-2;px(sp?0:1,P0+r,M.p);px(sp?4:3,P0+r,M.p)}px(0,y-1,M.b);px(4,y-1,M.b);if(view==='side')px(5,y-1,M.b)}
    else{for(let r=0;r<n-1;r++){px(1,P0+r,M.p);px(3,P0+r,M.p)}px(1,y-1,M.b);px(3,y-1,M.b);if(view==='side')px(4,y-1,M.b)}}
  else if(legs==='sit'){const sy=o.seat;// thighs forward along the seat, shins down to the floor
    for(let i=1;i<6;i++)px(i,sy-1,M.p);if(view==='side'){for(let yy=sy;yy<y-1;yy++)px(5,yy,M.p);px(5,y-1,M.b);px(6,y-1,M.b)}}
  else if(legs==='floor'){for(let i=1;i<8;i++)px(i,y-1,M.p);px(8,y-1,M.b);px(8,y-2,M.b)}
  // the near arm: shoulder at (2, top+5); o.arm = [dx,dy] of the hand from the shoulder
  if(view==='side'){const a=o.arm||[0,3],sx=2,sy=top+5;const n=Math.max(Math.abs(a[0]),Math.abs(a[1]));
    for(let i=0;i<n;i++){const t=i/n;px(rd(sx+a[0]*t),rd(sy+a[1]*t),M.d)}px(sx+a[0],sy+a[1],M.k);if(o.hold)o.hold(X(sx+a[0]),sy+a[1],f)}
  else if(o.arms){for(const a of o.arms){const sx=a[2]||0,sy=top+5;const n=Math.max(Math.abs(a[0]),Math.abs(a[1]));for(let i=0;i<n;i++){const t=i/n;px(rd(sx+a[0]*t),rd(sy+a[1]*t),M.d)}px(sx+a[0],sy+a[1],M.k)}}
  return top}
// rising puffs (steam, smoke, breath): stateless, a puff's age comes from time so any frame can be drawn
const BLOB=[['#'],['##','##'],['.##.','####','.##.'],['.###.','#####','#####','.###.']];
function blob(g,x,y,s,col){const b=BLOB[s];g.fillStyle=col;const ox=fl(x)-fl(b[0].length/2),oy=fl(y)-fl(b.length/2);for(let j=0;j<b.length;j++)for(let i=0;i<b[j].length;i++)if(b[j][i]==='#')g.fillRect(ox+i,oy+j,1,1)}
function puffs(g,x,y,t,o){const n=o.n||4,life=o.life||48,rise=o.rise||0.35,cols=o.cols,mx=o.max==null?3:o.max;for(let i=0;i<n;i++){const a=((t+i*life/n+(o.ph||0))%life),k=a/life;
  const px_=x+Math.sin(a*0.12+i*1.7+(o.ph||0))*(o.wob==null?1.5:o.wob)*k+(o.drift||0)*a,py=y-a*rise;if(o.top!=null&&py<o.top)continue;
  const sz=Math.min(mx,k<0.2?0:k<0.45?1:k<0.75?2:3);blob(g,px_,py,sz,cols[Math.min(cols.length-1,fl(k*cols.length))])}}
// light a polygon on a canvas: every opaque pixel inside steps toward the tint through a cached map (stays a solid colour)
function lightPoly(ctx,pts,tint,amt,w,h){let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(const p of pts){x0=Math.min(x0,p[0]);y0=Math.min(y0,p[1]);x1=Math.max(x1,p[0]);y1=Math.max(y1,p[1])}
  x0=clamp(fl(x0),0,w-1);y0=clamp(fl(y0),0,h-1);x1=clamp(Math.ceil(x1),0,w);y1=clamp(Math.ceil(y1),0,h);if(x1<=x0||y1<=y0)return;
  const im=ctx.getImageData(x0,y0,x1-x0,y1-y0),u=new Uint32Array(im.data.buffer),cache=new Map();
  for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){let inside=false;const yc=y+0.5,xc=x+0.5;for(let i=0,j=pts.length-1;i<pts.length;j=i++){const a=pts[i],b=pts[j];if((a[1]>yc)!==(b[1]>yc)&&xc<a[0]+(yc-a[1])/(b[1]-a[1])*(b[0]-a[0]))inside=!inside}
    if(!inside)continue;const k=(y-y0)*(x1-x0)+(x-x0);if((u[k]>>>24)!==255)continue;u[k]=litMap(cache,u[k],tint,amt)}
  ctx.putImageData(im,x0,y0)}
function lightRect(ctx,x,y,w,h,tint,amt,W_,H_){lightPoly(ctx,[[x,y],[x+w,y],[x+w,y+h],[x,y+h]],tint,amt,W_,H_)}

// ================= 1. 雪夜公寓 =================
(function(){
const W=320,H=180,GY=166;
const BX0=90,BX1=270,LX0=94,LX1=166,SX0=168,SX1=192,RX0=194,RX1=266;
const FLR=[{y0:136,y1:166},{y0:102,y1:133},{y0:68,y1:99},{y0:34,y1:65}];
const LOOP=1440;
const SKY=[[0,'#080a1e'],[16,'#0b0e28'],[32,'#0e1333'],[50,'#12183e'],[68,'#161d4a'],[86,'#1b2355'],[100,'#212a62'],[112,'#29316c'],[124,'#323776']];
const SNW='#eef2ff',SNW2='#cdd5f0',SNW3='#9aa4d0',SNW4='#6c76a8';
const TVC=['#5a7ae0','#dfe6ff','#e05a6a','#5ad0a8','#f0b850'];
let LAY=null;

// ---------- static painting ----------
function brickCol(c,x,y0,y1,w){for(let y=y0;y<y1;y++){const row=fl((y-y0)/3);for(let i=0;i<w;i++){const mort=(y-y0)%3===2||(i===((row%2)?1:3)%w);P(c,x+i,y,mort?'#43202f':(i===0||i===w-1)?'#7c404d':'#6a3442')}}}
function win(c,x,y,w,h,frame,glass){R(c,x-1,y-1,w+2,h+2,frame);R(c,x,y,w,h,glass);R(c,x+fl(w/2),y,1,h,frame);R(c,x,y+fl(h/2),w,1,frame);R(c,x,y+h-2,w,2,SNW2);R(c,x,y+h-2,w,1,SNW);R(c,x-2,y+h+1,w+4,1,frame)}
function stairSeg(c,k,lit){
  const y0=FLR[k].y0-3,y1=FLR[k].y1,fy0=k===0?165:FLR[k].y1,fy1=k<3?FLR[k+1].y1:31,dir=k%2===0?-1:1;
  const wall=lit?'#5e536c':'#25223a',wall2=lit?'#6a5e78':'#2b2842',st=lit?'#8a7c8e':'#3a3552',st2=lit?'#b4a4a8':'#4a4462',st3=lit?'#4a4058':'#1e1b30',rail=lit?'#a07850':'#3e3242';
  R(c,SX0,y0,SX1-SX0,y1-y0+(k===0?0:0),wall);for(let x=SX0+2;x<SX1;x+=6)R(c,x,y0,1,y1-y0,wall2);
  if(k===0){R(c,SX0,165,SX1-SX0,1,lit?'#6a6070':'#2e2a40')}
  // landing slab on the arrival side only, shaft open elsewhere
  const lx=dir<0?SX0:SX1-8;R(c,lx,y0,8,3,lit?'#6a6280':'#3a3554');R(c,lx,y0,8,1,lit?'#9a8a8a':'#4d4868');
  // the flight: treads stepping from the bottom side to the top side
  const bx=dir<0?SX1-2:SX0+2,tx=dir<0?SX0+8:SX1-8,n=8,span=Math.abs(tx-bx);
  for(let x=Math.min(bx,tx);x<=Math.max(bx,tx);x++){const u=dir<0?(bx-x)/span:(x-bx)/span;const step=Math.min(n-1,fl(u*n));const ty=rd(fy0-(step+1)*(fy0-fy1)/n);const ub=rd(fy0-u*(fy0-fy1)+5);
    R(c,x,ty,1,Math.max(1,ub-ty),st);P(c,x,ty,st2);P(c,x,ub,st3)}
  // handrail with posts
  for(let i=0;i<=n;i++){const x=rd(bx+(tx-bx)*i/n),yy=rd(fy0-(fy0-fy1)*i/n);if(i%2===0)R(c,x,yy-8,1,7,rail)}
  L(c,bx,fy0-8,tx,fy1-8,rail);
  // wall lamp
  const lmx=dir<0?SX1-5:SX0+4;R(c,lmx,y0+5,2,2,lit?'#fff2c4':'#3a3450');if(lit){P(c,lmx-1,y0+6,'#e8d0a0');P(c,lmx+2,y0+6,'#e8d0a0')}
  // door under the top end of the flight (apartment door) or mailboxes on the ground floor
  if(k>0){const dx=dir<0?SX0+1:SX1-9;R(c,dx,y1-14,8,14,lit?'#6a4030':'#2e2030');R(c,dx+1,y1-13,6,12,lit?'#8a5438':'#3a2836');P(c,dx+(dir<0?6:1),y1-7,lit?'#f0d070':'#5a4a3a');R(c,dx+2,y1-11,4,2,lit?'#d8c8a0':'#4a3e48')}
  else{for(let i=0;i<3;i++)for(let j=0;j<2;j++){R(c,SX0+2+i*4,148+j*4,3,3,lit?'#9aa4b4':'#3a3a52');P(c,SX0+3+i*4,149+j*4,lit?'#5a6070':'#2a2a40')}}
}
function build(){
  const [far,fx]=mkc(W,H),[near,nx]=mkc(W,H);
  // ---- sky, moon, stars
  for(let i=0;i<SKY.length;i++){const y0=SKY[i][0],y1=i+1<SKY.length?SKY[i+1][0]:GY;R(fx,0,y0,W,y1-y0,SKY[i][1])}
  const r=rng(11),stars=[];
  for(let i=0;i<90;i++){const x=fl(r()*W),y=fl(r()*108),b=r();if(Math.hypot(x-44,y-30)<20)continue;stars.push({x,y,b});P(fx,x,y,b>0.9?'#e8ecff':b>0.55?'#8c96d0':'#4a548c')}
  for(const s of stars)if(s.b>0.975){for(const d of [[-1,0],[1,0],[0,-1],[0,1]])P(fx,s.x+d[0],s.y+d[1],'#59639e')}
  disc(fx,44,30,18,'#0f1438');disc(fx,44,30,14,'#151b46');disc(fx,44,30,10,'#f4eed2');
  for(let y=-10;y<=10;y++){const w=fl(Math.sqrt(100-y*y)+0.35);for(let x=-w;x<=w;x++)if(x*0.75+y*0.65>4.6)P(fx,44+x,30+y,'#dcd1ab')}
  disc(fx,40,27,2,'#e2d8b4');disc(fx,47,34,1,'#d4c9a2');P(fx,46,24,'#e2d8b4');P(fx,38,33,'#e2d8b4');P(fx,39,32,'#e2d8b4');
  // ---- far skylines and the elevated railway
  let x=0;const rA=rng(5);
  while(x<W){const w=8+fl(rA()*18),h=102+fl(rA()*22);R(fx,x,h,w,GY-h,'#171c48');if(rA()<0.35)R(fx,x+2,h-4,3,4,'#171c48');
    for(let yy=h+3;yy<GY-2;yy+=4)for(let xx=x+2;xx<x+w-2;xx+=3)if(rA()<0.16)P(fx,xx,yy,rA()<0.7?'#9a784a':'#4c5a9a');x+=w+(rA()<0.3?2:0)}
  x=-4;const rB=rng(9),ants=[],fw=[];
  while(x<W){const w=14+fl(rB()*22),h=116+fl(rB()*18);R(fx,x,h,w,GY-h,'#0e1232');R(fx,x,h,w,1,'#1c2254');
    for(let yy=h+3;yy<GY-3;yy+=5)for(let xx=x+2;xx<x+w-3;xx+=4){const q=rB();if(q<0.28){const col=rB()<0.78?'#d6a456':'#7486d0';R(fx,xx,yy,2,2,col);if(q<0.05)fw.push([xx,yy,col])}}
    if(rB()<0.45){const ax=x+fl(w/2);R(fx,ax,h-9,1,9,'#0e1232');ants.push([ax,h-10])}x+=w}
  R(fx,0,135,W,3,'#090c22');R(fx,0,134,W,1,'#2c3366');for(let px_=6;px_<W;px_+=38)R(fx,px_,138,3,GY-138,'#090c22');
  // ---- street: sidewalk, curb, road
  R(nx,0,166,W,6,SNW2);for(let x2=0;x2<W;x2++){if(vn(x2*0.3,4)>0.45)P(nx,x2,166,SNW);else P(nx,x2,166,SNW2)}R(nx,0,167,W,1,SNW);
  for(let x2=4;x2<W;x2+=7)P(nx,x2+(x2%14?0:1),169+((x2/7)%2),SNW3);
  R(nx,0,172,W,1,SNW4);R(nx,0,173,W,7,'#232742');R(nx,0,175,W,1,'#2f3456');R(nx,0,178,W,1,'#2f3456');for(let x2=0;x2<W;x2++)if(vn(x2*0.4,8)>0.6)P(nx,x2,173,SNW3);
  // ---- left street: bare tree, snowman, lamp, bench
  (function tree(){const rt=rng(21);function br(x0,y0,a,len,d){const x1=x0+Math.cos(a)*len,y1=y0+Math.sin(a)*len;L(nx,x0,y0,x1,y1,'#1e1628',d>2?2:1);
      const n=fl(len);for(let i=0;i<n;i++){const xx=rd(x0+(x1-x0)*i/n),yy=rd(y0+(y1-y0)*i/n);if(Math.abs(Math.sin(a))<0.75&&rt()<0.7)P(nx,xx,yy-1,SNW)}
      if(d>0){br(x1,y1,a-0.35-rt()*0.35,len*0.72,d-1);br(x1,y1,a+0.3+rt()*0.35,len*0.68,d-1)}}
    R(nx,15,112,4,GY-112,'#1e1628');R(nx,15,112,1,GY-112,'#2a2036');br(17,114,-1.75,16,4);br(17,128,-2.5,12,3);br(17,124,-0.7,11,3);
    R(nx,10,164,14,2,SNW);})();
  // snowman
  disc(nx,38,160,6,SNW);for(let y=-6;y<=6;y++){const w=fl(Math.sqrt(36-y*y));for(let i=0;i<=w;i++)if(i>w-2&&y>-3)P(nx,38+i,160+y,SNW2)}
  disc(nx,38,150,4,SNW);for(let y=-4;y<=4;y++){const w=fl(Math.sqrt(16-y*y));if(y>0)P(nx,38+w,150+y,SNW2)}
  P(nx,36,149,'#1a1424');P(nx,39,149,'#1a1424');P(nx,41,151,'#f08a3a');P(nx,42,151,'#d86a2a');R(nx,34,154,9,2,'#c03a3a');R(nx,40,156,2,3,'#c03a3a');
  R(nx,35,143,7,3,'#2a2436');R(nx,34,146,9,1,'#2a2436');R(nx,35,142,7,1,SNW);P(nx,38,159,'#1a1424');P(nx,38,162,'#1a1424');
  L(nx,32,157,26,152,'#3a2a20');L(nx,44,157,49,153,'#3a2a20');P(nx,26,151,'#3a2a20');
  // lamp post
  R(nx,62,122,2,46,'#1c1a30');R(nx,61,164,4,3,'#1c1a30');R(nx,57,119,10,3,'#2a2640');R(nx,58,122,8,1,'#2a2640');R(nx,59,123,6,1,'#fff2c0');R(nx,57,118,10,1,SNW);
  // bench
  R(nx,68,160,22,2,'#5a3a26');R(nx,68,157,22,1,'#5a3a26');R(nx,68,159,22,1,SNW);R(nx,69,162,2,4,'#2a2030');R(nx,86,162,2,4,'#2a2030');R(nx,68,156,22,1,SNW2);
  // ---- right street: vending machine, bus stop
  R(nx,288,140,14,26,'#b8323e');R(nx,288,140,1,26,'#d0485a');R(nx,301,140,1,26,'#7e1e2c');R(nx,290,143,9,12,'#e8f4ff');
  for(let j=0;j<3;j++)for(let i=0;i<4;i++)R(nx,291+i*2,144+j*4,1,3,['#e05050','#40a0e0','#f0c040','#50c070'][(i+j)%4]);
  for(let i=0;i<4;i++)P(nx,291+i*2,156,'#ffe080');R(nx,291,159,7,2,'#2a1a20');R(nx,292,162,5,2,'#5a1a24');R(nx,287,139,16,1,SNW);R(nx,288,138,13,1,SNW);
  R(nx,310,138,1,30,'#3a3a56');disc(nx,310,136,4,'#2a6ad0');ring(nx,310,136,4,'#eef2ff');R(nx,309,135,3,2,'#eef2ff');R(nx,307,131,7,1,SNW);
  // ---- building shell
  R(nx,BX0,34,BX1-BX0,GY-34,'#2c2842');
  brickCol(nx,BX0,24,GY,4);brickCol(nx,RX1,24,GY,4);R(nx,BX0-1,22,6,2,SNW);R(nx,RX1-1,22,6,2,SNW);
  for(const sy of [31,65,99,133]){R(nx,BX0,sy,BX1-BX0,3,'#3a3554');R(nx,BX0,sy+2,BX1-BX0,1,'#2a2640');for(let x2=BX0+6;x2<BX1;x2+=14)P(nx,x2,sy+1,'#55507a')}
  R(nx,LX1,34,2,GY-34,'#2e2a44');R(nx,RX0-2,34,2,GY-34,'#2e2a44');P(nx,LX1,34,'#45405e');
  // roof snow, chimney, shed, water tank
  R(nx,BX0+4,28,BX1-BX0-8,3,SNW2);for(let x2=BX0+4;x2<BX1-4;x2++){const hh=fl(vn(x2*0.15,3)*2);R(nx,x2,28-hh,1,1+hh,SNW)}
  R(nx,100,13,7,16,'#6a3442');for(let y=13;y<28;y+=3)R(nx,100,y,7,1,'#43202f');R(nx,99,11,9,2,'#4a2a36');R(nx,99,10,9,1,SNW);
  R(nx,166,15,28,14,'#3e3852');R(nx,166,15,28,1,'#524a68');R(nx,164,12,32,3,'#2c2840');R(nx,164,11,32,1,SNW);R(nx,165,10,30,1,SNW2);
  R(nx,186,19,6,10,'#5a3a2e');R(nx,187,20,4,3,'#ffd890');P(nx,190,25,'#e0c060');R(nx,188,17,2,1,'#ffe8b0');
  R(nx,172,1,1,10,'#2a2640');R(nx,170,4,5,1,'#2a2640');
  R(nx,244,8,18,12,'#5a4a5a');for(let x2=246;x2<262;x2+=4)R(nx,x2,8,1,12,'#4a3c4c');poly(nx,[[243,8],[263,8],[253,2]],'#4a3c4c');poly(nx,[[245,6],[261,6],[253,2]],SNW);
  R(nx,246,20,2,9,'#2a2236');R(nx,258,20,2,9,'#2a2236');L(nx,247,21,259,28,'#2a2236');L(nx,259,21,247,28,'#2a2236');
  R(nx,204,12,1,17,'#3a3046');R(nx,236,12,1,17,'#3a3046');P(nx,204,11,SNW);P(nx,236,11,SNW);
  // ---- rooms
  kitchen(nx);tvroom(nx);study(nx);dance(nx);bath(nx);granny(nx);noodle(nx);store(nx);
  for(let k=0;k<4;k++)stairSeg(nx,k,false);
  // signs on the outer walls
  R(nx,75,137,14,28,'#c83a30');R(nx,75,137,14,1,'#f0d080');R(nx,75,164,14,1,'#f0d080');R(nx,75,137,1,28,'#e05a48');R(nx,89,140,1,2,'#3a2a2a');R(nx,89,160,1,2,'#3a2a2a');ztxt(nx,'Pull.',82,138,'#fff4dc',12,null,'c',true);ztxt(nx,'Face.',82,151,'#fff4dc',12,null,'c',true);
  R(nx,271,126,14,40,'#2a8ad0');R(nx,271,126,14,1,'#ffffff');R(nx,271,165,14,1,'#ffffff');R(nx,284,126,1,40,'#1a6aa8');R(nx,270,129,1,2,'#3a2a2a');R(nx,270,160,1,2,'#3a2a2a');ztxt(nx,'Shit.',278,127,'#ffffff',12,null,'c',true);ztxt(nx,'Lee.',278,140,'#ffffff',12,null,'c',true);ztxt(nx,'Shop.',278,153,'#ffffff',12,null,'c',true);
  // ---- light: street lamp cone, vending machine glow, shed lamp, desk lamp
  lightPoly(nx,[[40,166],[84,166],[88,172],[36,172]],'#ffd890',0.3,W,H);lightPoly(nx,[[50,166],[74,166],[76,171],[48,171]],'#ffe8b0',0.3,W,H);
  lightPoly(nx,[[LX0,166],[LX1,166],[LX1+3,172],[LX0-3,172]],'#ffa070',0.22,W,H);lightPoly(nx,[[RX0,166],[RX1,166],[RX1+3,172],[RX0-3,172]],'#e0f0ff',0.3,W,H);
  for(const d of [[-1,0],[1,0],[0,1]])P(nx,62+d[0]*5,123+d[1]*2,'#3a3450');
  lightPoly(nx,[[286,166],[304,166],[308,172],[282,172]],'#d8ecff',0.3,W,H);
  lightPoly(nx,[[186,26],[192,26],[198,31],[180,31]],'#ffd890',0.3,W,H);
  lightPoly(nx,[[LX1-8,82],[LX1-2,82],[LX1,92],[LX1-30,92]],'#ffc070',0.45,W,H);lightPoly(nx,[[LX1-7,82],[LX1-4,82],[LX1-6,92],[LX1-22,92]],'#ffd890',0.35,W,H);
  lightPoly(nx,[[RX1-34,112],[RX1,112],[RX1,133],[RX1-40,133]],'#ff9a50',0.14,W,H);
  // ---- variants: stair light on, TV tints, store flicker
  const stairOn=[];for(let k=0;k<4;k++){const y0=FLR[k].y0-3,y1=FLR[k].y1+1;const [c,cx]=mkc(SX1-SX0,y1-y0);cx.translate(-SX0,-y0);stairSeg(cx,k,true);cx.setTransform(1,0,0,1,0,0);stairOn.push({c,y0})}
  const tv=[];for(let i=0;i<TVC.length;i++){const [c,cx]=mkc(RX1-RX0,31);cx.drawImage(near,RX0,34,RX1-RX0,31,0,0,RX1-RX0,31);lightRect(cx,0,0,RX1-RX0,31,TVC[i],0.12,RX1-RX0,31);lightRect(cx,RX1-RX0-34,0,34,31,TVC[i],0.14,RX1-RX0,31);tv.push(c)}
  const [dk,dkx]=mkc(RX1-RX0,30);dkx.drawImage(near,RX0,136,RX1-RX0,30,0,0,RX1-RX0,30);lightRect(dkx,0,0,RX1-RX0,30,'#3a4050',0.3,RX1-RX0,30);
  const flakes=[];const rs=rng(77);for(let i=0;i<300;i++){const nearf=rs()<0.45;flakes.push({x:rs()*W,y:rs()*(H+10),v:nearf?0.45+rs()*0.3:0.2+rs()*0.15,a:1+rs()*3,ph:rs()*6.28,f:0.02+rs()*0.03,n:nearf,big:nearf&&rs()<0.25})}
  LAY={far,near,stars,ants,fw,stairOn,tv,dk,flakes};
}
// ---------- rooms (static) ----------
function kitchen(c){const x0=LX0,x1=LX1,y0=34,y1=65;
  R(c,x0,y0,x1-x0,y1-y0,'#f0d8a6');R(c,x0,y0,x1-x0,1,'#c9a878');R(c,x0,y1,x1-x0,1,'#9a6440');
  R(c,x0,48,x1-x0,10,'#e6ecee');for(let y=48;y<58;y+=3)R(c,x0,y,x1-x0,1,'#c4ced6');for(let y=48;y<58;y+=3)for(let x=x0+((y/3)%2?1:0);x<x1;x+=4)R(c,x,y,1,3,'#c4ced6');
  R(c,x0,63,x1-x0,2,'#a07850');
  // stove + pot + hood
  R(c,x0+2,58,15,7,'#3a3848');R(c,x0+2,58,15,1,'#62606e');R(c,x0+4,60,11,4,'#1c1c28');R(c,x0+5,61,9,2,'#2c2c40');for(let i=0;i<3;i++)P(c,x0+5+i*4,59,'#e0a050');
  R(c,x0+5,53,9,5,'#7a8a9a');R(c,x0+5,53,9,1,'#b4c2cc');R(c,x0+5,57,9,1,'#58626e');R(c,x0+3,54,2,1,'#58626e');R(c,x0+14,54,2,1,'#58626e');R(c,x0+6,52,7,1,'#4a5460');
  poly(c,[[x0+1,43],[x0+18,43],[x0+15,38],[x0+4,38]],'#a2aebb');R(c,x0+7,34,5,4,'#a2aebb');R(c,x0+1,43,17,1,'#6a7682');R(c,x0+7,34,1,4,'#c4ced8');
  // counter, cabinets, sink, window
  R(c,x0+20,58,32,7,'#c98c5a');R(c,x0+20,57,32,2,'#7a5444');R(c,x0+20,57,32,1,'#9a7060');for(let k=0;k<3;k++){R(c,x0+21+k*10,60,9,4,'#b5784a');P(c,x0+25+k*10,61,'#6a4030')}
  R(c,x0+34,57,10,1,'#8a96a2');R(c,x0+38,53,1,4,'#9aa6b2');R(c,x0+38,53,3,1,'#9aa6b2');
  win(c,x0+30,39,16,13,'#8a6040','#141a48');
  R(c,x0+20,37,8,8,'#d9a46c');R(c,x0+20,37,8,1,'#e8b880');R(c,x0+23,37,1,8,'#b07a4a');P(c,x0+22,41,'#6a4030');P(c,x0+25,41,'#6a4030');
  for(let i=0;i<3;i++){R(c,x0+21+i*3,46,1,3,'#7a8692');P(c,x0+21+i*3,49,'#7a8692')}R(c,x0+20,45,9,1,'#5a4a3a');
  // fridge
  R(c,x1-14,50,12,15,'#dfe8ee');R(c,x1-14,50,1,15,'#f6fbff');R(c,x1-3,50,1,15,'#a8b4c0');R(c,x1-14,55,12,1,'#a8b4c0');R(c,x1-5,51,1,3,'#8a96a2');R(c,x1-5,57,1,5,'#8a96a2');
  P(c,x1-11,52,'#e05050');P(c,x1-9,59,'#50a0e0');P(c,x1-12,60,'#f0c040');R(c,x1-10,61,3,2,'#ffffff');
  R(c,x0+22,34,1,5,'#3a3040');R(c,x0+20,39,5,2,'#d86a3a');P(c,x0+22,41,'#fff2c0');}
function tvroom(c){const x0=RX0,x1=RX1,y0=34,y1=65;
  R(c,x0,y0,x1-x0,y1-y0,'#262b52');R(c,x0,y0,x1-x0,1,'#1c2044');R(c,x0,55,x1-x0,9,'#20244a');R(c,x0,55,x1-x0,1,'#2e3460');R(c,x0,63,x1-x0,2,'#1a1c38');R(c,x0,y1,x1-x0,1,'#3a2a3a');
  win(c,x0+33,40,13,11,'#3a3a5c','#0e1440');R(c,x0+30,38,3,16,'#3a2a50');R(c,x0+46,38,3,16,'#3a2a50');R(c,x0+29,37,21,1,'#4a3a60');
  R(c,x0+8,41,13,8,'#5a4a3a');R(c,x0+9,42,11,6,'#3a4a6a');poly(c,[[x0+9,48],[x0+13,44],[x0+16,47],[x0+18,45],[x0+20,48]],'#4a6a5a');
  // sofa, side view facing right
  R(c,x0+5,51,4,13,'#4a3a6e');R(c,x0+5,51,4,1,'#5e4c86');R(c,x0+5,57,26,3,'#4a3a6e');R(c,x0+5,57,26,1,'#5e4c86');R(c,x0+5,60,26,4,'#3a2c58');R(c,x0+28,55,4,9,'#4a3a6e');R(c,x0+28,55,4,1,'#5e4c86');R(c,x0+6,64,2,1,'#1a1428');R(c,x0+28,64,2,1,'#1a1428');
  // TV on a low cabinet
  R(c,x1-19,58,16,7,'#2a2238');R(c,x1-19,58,16,1,'#3a3048');R(c,x1-12,61,1,3,'#1a1428');R(c,x1-17,47,12,10,'#121218');R(c,x1-12,57,2,1,'#121218');
  R(c,x0+12,64,40,1,'#4a2a3c');for(let x=x0+12;x<x0+52;x+=3)P(c,x,64,'#5a3448');
  R(c,x0+1,46,1,18,'#2a2440');R(c,x0,44,4,3,'#3a3050');}
function study(c){const x0=LX0,x1=LX1,y0=68,y1=99;
  R(c,x0,y0,x1-x0,y1-y0,'#3c4868');R(c,x0,y0,x1-x0,1,'#2c3654');R(c,x0,y1-2,x1-x0,2,'#2a3048');R(c,x0,y1,x1-x0,1,'#8a5a3a');
  R(c,x0+2,71,17,28,'#5a3a2a');R(c,x0+3,72,15,26,'#2a1c18');const rb=rng(3),BK=['#b04a4a','#4a7ab0','#d0a040','#5a9a5a','#8a5ab0','#e0d8c0','#d07a4a'];
  for(const sy of [78,85,92,98]){R(c,x0+2,sy,17,1,'#6a4a36');let x=x0+3;while(x<x0+17){const h=3+fl(rb()*4),w=rb()<0.2?2:1;if(rb()<0.1){x+=2;continue}R(c,x,sy-h,w,h,BK[fl(rb()*BK.length)]);x+=w}}
  R(c,x0+12,72,3,5,'#3a7a4a');P(c,x0+13,71,'#e05a7a');
  R(c,x0+24,73,11,11,'#d06a4a');poly(c,[[x0+24,83],[x0+28,77],[x0+31,80],[x0+33,78],[x0+35,83]],'#f0c070');P(c,x0+31,75,'#fff0c0');R(c,x0+24,73,11,1,'#e8e0d0');
  disc(c,x0+41,77,4,'#e8e0d0');ring(c,x0+41,77,4,'#2a2a3a');for(let i=0;i<12;i+=3){const a=i/12*6.283;P(c,x0+41+rd(Math.cos(a)*3),77+rd(Math.sin(a)*3),'#7a7a8a')}
  // desk, monitor, lamp, keyboard, chair
  R(c,x0+42,90,x1-x0-43,2,'#8a5a3a');R(c,x0+42,90,x1-x0-43,1,'#a8744a');R(c,x0+44,92,2,7,'#6a4430');R(c,x1-4,92,2,7,'#6a4430');R(c,x1-18,92,13,6,'#7a4e34');R(c,x1-17,93,11,1,'#5a3a26');R(c,x1-17,96,11,1,'#5a3a26');
  R(c,x1-22,78,14,10,'#14141e');R(c,x1-16,88,2,2,'#14141e');R(c,x1-19,89,8,1,'#2a2a36');
  R(c,x1-26,89,12,1,'#3a3a4a');P(c,x1-25,89,'#5a5a6a');
  R(c,x1-3,89,3,1,'#2a2a36');R(c,x1-2,82,1,7,'#3a3a46');L(c,x1-2,82,x1-6,80,'#3a3a46');R(c,x1-8,80,4,2,'#d0d4dc');P(c,x1-7,82,'#fff4c8');P(c,x1-6,82,'#fff4c8');
  R(c,x1-30,87,3,3,'#e8e0d0');P(c,x1-27,88,'#e8e0d0');
  R(c,x0+46,94,8,1,'#2a2a3a');R(c,x0+46,86,2,9,'#2a2a3a');R(c,x0+49,95,1,4,'#2a2a3a');R(c,x0+47,98,6,1,'#2a2a3a');}
function dance(c){const x0=RX0,x1=RX1,y0=68,y1=99;
  R(c,x0,y0,x1-x0,y1-y0,'#d4909a');for(let x=x0+3;x<x1;x+=6)R(c,x,y0,2,y1-y0,'#c88290');R(c,x0,y0,x1-x0,1,'#a86a78');R(c,x0,y1-2,x1-x0,2,'#8a5060');R(c,x0,y1,x1-x0,1,'#8a5a3a');
  win(c,x0+6,74,12,12,'#f4e8d8','#141a48');R(c,x0+3,72,3,17,'#f0c890');R(c,x0+18,72,3,17,'#f0c890');R(c,x0+3,71,18,1,'#c89060');
  R(c,x1-18,89,16,10,'#7a4a3a');R(c,x1-18,89,16,1,'#9a6448');R(c,x1-17,91,6,6,'#6a3e30');R(c,x1-10,91,6,6,'#6a3e30');P(c,x1-12,94,'#e0c070');P(c,x1-9,94,'#e0c070');
  R(c,x1-17,87,14,2,'#3a2a2a');R(c,x1-17,87,14,1,'#4a3838');
  R(c,x0+24,93,7,6,'#b05a3a');R(c,x0+24,93,7,1,'#c8704a');for(const lf of [[-3,-9,4],[2,-12,3],[4,-6,4],[-1,-15,3],[5,-14,2]]){ell(c,x0+27+lf[0],93+lf[1],lf[2],2,'#3a7a4a');P(c,x0+27+lf[0]-1,93+lf[1]-1,'#5aa060')}
  R(c,x0+27,80,1,13,'#2a5a3a');}
function bath(c){const x0=LX0,x1=LX1,y0=102,y1=133;
  R(c,x0,y0,x1-x0,y1-y0,'#8ec6c0');for(let y=y0+2;y<y1;y+=4)R(c,x0,y,x1-x0,1,'#78ada8');for(let y=y0+2;y<y1;y+=4)for(let x=x0+((y/4)%2?2:0);x<x1;x+=4)R(c,x,y,1,4,'#78ada8');
  R(c,x0,y0,x1-x0,1,'#6a9a98');R(c,x0,y1,x1-x0,1,'#5a7a8a');
  R(c,x0+12,105,12,6,'#c8e0ec');R(c,x0+11,104,14,1,'#e8f0f4');R(c,x0+11,111,14,1,'#e8f0f4');R(c,x0+17,105,1,6,'#e8f0f4');
  R(c,x0+3,121,31,11,'#e0e8f0');R(c,x0+2,120,33,2,'#f6fafc');R(c,x0+3,130,31,2,'#b8c4d4');R(c,x0+4,132,3,1,'#c8a040');R(c,x0+30,132,3,1,'#c8a040');
  R(c,x0+33,112,2,4,'#b8c4d0');R(c,x0+31,112,3,1,'#b8c4d0');
  R(c,x0+40,106,11,8,'#bcd8e8');R(c,x0+40,106,11,1,'#e8f4fa');L(c,x0+42,112,x0+46,108,'#e8f4fa');R(c,x0+39,105,13,1,'#9ab0bc');
  R(c,x0+40,117,11,2,'#f4f8fa');R(c,x0+42,119,7,1,'#d0dce4');R(c,x0+44,120,3,13,'#e0e8ee');R(c,x0+48,114,1,3,'#9aa6b2');R(c,x0+41,115,2,2,'#f08080');P(c,x0+42,114,'#60c0e0');
  R(c,x1-16,116,14,17,'#e8eef4');R(c,x1-16,116,1,17,'#ffffff');R(c,x1-3,116,1,17,'#b8c4d0');R(c,x1-16,119,14,1,'#b8c4d0');P(c,x1-13,117,'#40c060');R(c,x1-9,117,3,1,'#8a96a2');
  ring(c,x1-9,126,5,'#9aa8b8');ring(c,x1-9,126,4,'#7a8a9a');}
function granny(c){const x0=RX0,x1=RX1,y0=102,y1=133;
  R(c,x0,y0,x1-x0,y1-y0,'#cfae86');for(let y=y0+4;y<121;y+=6)for(let x=x0+3+((y/6)%2?3:0);x<x1;x+=6){P(c,x,y,'#bf9c74');P(c,x-1,y+1,'#bf9c74');P(c,x+1,y+1,'#bf9c74');P(c,x,y+2,'#bf9c74')}
  R(c,x0,y0,x1-x0,1,'#9a7a5a');R(c,x0,121,x1-x0,12,'#8a5a3e');for(let x=x0+4;x<x1;x+=5)R(c,x,122,1,11,'#7a4c34');R(c,x0,121,x1-x0,1,'#a8744e');R(c,x0,y1,x1-x0,1,'#6a4030');
  R(c,x0+14,132,34,1,'#a04a4a');for(let x=x0+14;x<x0+48;x+=2)P(c,x,132,'#c06050');
  R(c,x0+2,124,15,9,'#5a3a2a');R(c,x0+2,124,15,1,'#7a5038');R(c,x0+2,111,15,13,'#2a3a4a');R(c,x0+3,112,13,11,'#3a8ab0');R(c,x0+3,112,13,1,'#6ab0d0');R(c,x0+3,121,13,2,'#c8a060');R(c,x0+5,116,1,5,'#3a9a5a');R(c,x0+6,118,1,3,'#3a9a5a');R(c,x0+13,117,1,4,'#3a9a5a');
  R(c,x0+41,104,8,15,'#6a4028');R(c,x0+42,105,6,5,'#f0e4c8');P(c,x0+45,107,'#2a2020');P(c,x0+44,106,'#2a2020');R(c,x0+42,111,6,7,'#4a2a18');
  R(c,x0+52,109,7,6,'#8a6a4a');R(c,x0+53,110,5,4,'#e0c8a0');P(c,x0+55,111,'#8a5a4a');R(c,x0+51,104,4,4,'#8a6a4a');R(c,x0+52,105,2,2,'#c0d0e0');
  R(c,x1-12,119,10,14,'#4a4a5a');R(c,x1-12,119,10,1,'#5e5e70');for(let i=0;i<3;i++)R(c,x1-10,122+i*3,6,1,i===1?'#ffd060':'#ff8a3a');R(c,x1-12,132,10,1,'#2a2a36');}
function noodle(c){const x0=LX0,x1=LX1,y0=136,y1=166;
  R(c,x0,y0,x1-x0,y1-y0,'#a83c34');R(c,x0,y0,x1-x0,1,'#7a2824');R(c,x0,152,x1-x0,13,'#6a4030');for(let x=x0+2;x<x1;x+=4)R(c,x,153,1,12,'#5a3428');R(c,x0,152,x1-x0,1,'#8a5a40');R(c,x0,165,x1-x0,1,'#4a2a22');
  for(let i=0;i<9;i++){R(c,x0+24+i*5,140,3,9,'#f0e8d8');R(c,x0+25+i*5,141,1,i%3===1?4:6,'#4a3a3a');if(i%2)P(c,x0+25+i*5,147,'#c03a30')}R(c,x0+23,139,46,1,'#5a3428')
  R(c,x0+2,148,18,1,'#5a3428');for(let i=0;i<3;i++){R(c,x0+3+i*6,145,5,3,'#ece4d4');R(c,x0+3+i*6,145,5,1,'#5a7ab0')}
  R(c,x0+2,157,12,8,'#3a3a44');R(c,x0+2,157,12,1,'#5a5a66');P(c,x0+5,160,'#ff8a3a');P(c,x0+9,160,'#ff8a3a');
  R(c,x0+3,150,10,7,'#8a96a2');R(c,x0+3,150,10,1,'#c4ced8');R(c,x0+3,156,10,1,'#5a6470');R(c,x0+1,151,2,1,'#5a6470');R(c,x0+13,151,2,1,'#5a6470');
  R(c,x0+24,155,x1-x0-26,2,'#c89a6a');R(c,x0+24,155,x1-x0-26,1,'#e0b880');R(c,x0+24,157,x1-x0-26,8,'#7a4a30');for(let x=x0+26;x<x1-2;x+=3)R(c,x,158,1,7,'#6a3e28');
  for(const bx of [x0+33,x0+50]){R(c,bx,152,5,3,'#ece4d4');R(c,bx,152,5,1,'#c84a3a');R(c,bx+1,151,3,1,'#e8c070')}
  for(const sx of [x0+28,x0+45,x0+62]){R(c,sx,161,5,2,'#c84a3a');R(c,sx+2,163,1,2,'#3a3a3a')}}
function store(c){const x0=RX0,x1=RX1,y0=136,y1=166;
  R(c,x0,y0,x1-x0,y1-y0,'#e4ecea');R(c,x0,y0+1,x1-x0,3,'#3aa0d0');R(c,x0,y0+2,x1-x0,1,'#ffffff');R(c,x0,165,x1-x0,1,'#c8d2d2');for(let x=x0;x<x1;x+=4)P(c,x,165,'#b0bcbc');
  R(c,x0+12,y0,18,1,'#ffffff');R(c,x0+40,y0,18,1,'#ffffff');
  const rp=rng(8),PC=['#e05050','#f0c040','#50a0e0','#50c070','#f08a3a','#c060c0','#ffffff'];
  for(const [sx,sw] of [[x0+18,20],[x0+42,14]]){R(c,sx,143,sw,22,'#c4ced2');R(c,sx,143,sw,1,'#dfe6e8');for(const sy of [148,153,158,163]){R(c,sx,sy,sw,1,'#9aa6aa');for(let x=sx+1;x<sx+sw-1;x+=2){if(rp()<0.15)continue;const h=1+fl(rp()*3);R(c,x,sy-h,rp()<0.4?2:1,h,PC[fl(rp()*PC.length)])}}}
  R(c,x1-10,140,9,25,'#5a6a7a');R(c,x1-9,141,7,23,'#d8f0ff');for(let sy=146;sy<165;sy+=5){R(c,x1-9,sy,7,1,'#8aa0b0');for(let i=0;i<3;i++)R(c,x1-8+i*2,sy-3,1,3,PC[(i+sy)%PC.length])}
  R(c,x0+1,157,14,8,'#c8d0d4');R(c,x0+1,157,14,1,'#f0f4f4');R(c,x0+2,153,6,4,'#3a3a4a');R(c,x0+3,154,3,1,'#50e090');R(c,x0+9,155,4,2,'#e8e0c8');}
// ---------- the courier's evening, as a pure function of time ----------
const WP=[[0,-12,169],[287,160,169],[297,166,165],[330,186,165],[380,172,133],[430,186,99],[480,172,65],[490,178,65],[650,178,65],[660,172,65],[705,186,99],[750,172,133],[795,186,165],[828,166,165],[838,160,169],[1121,330,169]];
function courier(t){if(t>=WP[WP.length-1][0])return null;for(let i=0;i+1<WP.length;i++){const a=WP[i],b=WP[i+1];if(t>=a[0]&&t<b[0]){const k=(t-a[0])/(b[0]-a[0]);return{x:a[1]+(b[1]-a[1])*k,y:a[2]+(b[2]-a[2])*k,f:b[1]>a[1]?1:b[1]<a[1]?-1:1,moving:b[1]!==a[1]||b[2]!==a[2],seg:i}}}return null}
function segOf(p){if(!p||p.x<SX0-4||p.x>SX1)return -1;for(let k=0;k<4;k++){if(p.y<=FLR[k].y1&&p.y>FLR[k].y0-4)return k}return -1}
function kidState(t){// returns where the TV-room kid is and what he holds
  const KX=RX0+38;
  if(t<514)return{x:KX,pose:'floor'};
  if(t<571)return{x:KX-(t-514)*0.6,pose:'walk',f:-1};
  if(t<580)return null;
  if(t<644)return{door:true,box:t>=606};
  if(t<660)return null;
  if(t<717)return{x:RX0+4+(t-660)*0.6,pose:'walk',f:1,box:true};
  if(t<1290)return{x:KX,pose:'floor',boxBeside:true,open:t>760};
  if(t<1347)return{x:KX-(t-1290)*0.6,pose:'walk',f:-1,box:true};
  if(t<1350)return null;
  if(t<1407)return{x:RX0+4+(t-1350)*0.6,pose:'walk',f:1};
  return{x:KX,pose:'floor'}}
const BOX=(g,x,y)=>{R(g,x,y,5,4,'#c8945a');R(g,x,y,5,1,'#e0b47a');R(g,x+2,y,1,4,'#e8d090')};
// ---------- per-frame ----------
function draw(S,g){if(!LAY)build();const t=S.t,lt=t%LOOP,O=S.out||(S.out=mkc(W,H));const o=O[1];
  o.drawImage(LAY.far,0,0);
  // twinkles, far windows switching, antenna blinks, shooting star
  for(let i=0;i<LAY.stars.length;i+=7){const s=LAY.stars[i];const k=(t+i*13)%96;if(k<6)P(o,s.x,s.y,'#ffffff');if(k<3){P(o,s.x-1,s.y,'#6a74b0');P(o,s.x+1,s.y,'#6a74b0')}}
  for(let i=0;i<LAY.fw.length;i++){const w=LAY.fw[i];if(hash(i,fl(t/180),4)<0.35)R(o,w[0],w[1],2,2,'#0e1232')}
  for(let i=0;i<LAY.ants.length;i++){if(((t+i*17)%60)<14)P(o,LAY.ants[i][0],LAY.ants[i][1],'#ff4a4a')}
  const ss=(t%480)-200;if(ss>=0&&ss<18){const sx=300-ss*5,sy=6+ss*2;for(let k=0;k<8;k++){P(o,sx+k*2.5,sy-k,k<2?'#ffffff':k<5?'#a8b4f0':'#5a64a8')}}
  // the train behind the building
  const tt=t%720;if(tt<96){const tx=-130+tt*5;for(let cI=0;cI<4;cI++){const cx=tx+cI*31;R(o,cx,127,30,8,'#1c2350');R(o,cx,127,30,1,'#3a4480');R(o,cx,134,30,1,'#0c1030');
      for(let w=0;w<6;w++)R(o,cx+2+w*5,129,3,3,(w+cI)%5===0?'#a8c8f0':'#ffe8a8');if(cI===3){R(o,cx+28,128,3,5,'#1c2350');P(o,cx+30,132,'#fff8d0');R(o,cx+31,132,4,1,'#5a6090')}}
    if(tt%14<2)P(o,tx+70,125,'#d8f0ff')}
  o.drawImage(LAY.near,0,0);
  // stair lights follow the courier (on while he is there, off three seconds after)
  const cp=courier(lt);const on=[0,0,0,0];for(const back of [0,24,48,72]){const k=segOf(courier(lt-back));if(k>=0&&lt-back>=0)on[k]=1}
  for(let k=0;k<4;k++)if(on[k])o.drawImage(LAY.stairOn[k].c,SX0,LAY.stairOn[k].y0);
  // TV room: the whole room takes the colour of the picture
  const seg=fl(t/54),tvi=fl(hash(seg,7,1)*TVC.length);o.drawImage(LAY.tv[tvi],RX0,34);
  // store fluorescent stutter
  const fk=t%300;if(fk===120||fk===122||fk===131)o.drawImage(LAY.dk,RX0,136);
  rooms(o,t,lt,tvi);
  street(o,t,lt,cp);
  roof(o,t);
  snow(o,t);
  // camera: full view, a room close-up (2x) or following the courier
  let zx=S.zx,zy=S.zy;
  if(S.opt.cam==='follow'){const p=cp||{x:186,y:165};zx=clamp(rd(p.x-W/4),0,W/2);zy=clamp(rd(p.y-8-H/4),0,H/2)}
  g.imageSmoothingEnabled=false;
  if(S.opt.cam==='follow'||S.zoom){g.drawImage(O[0],zx,zy,W/2,H/2,0,0,W,H)}else g.drawImage(O[0],0,0)}
function rooms(o,t,lt,tvi){
  // kitchen: the cook stirs, tastes now and then; steam; cat on the fridge
  {const x0=LX0,taste=(t%288)>240,st=Math.sin(t*0.25);
   fig(o,x0+18,65,{f:-1,c:'#e07a5a',d:'#b45a44',p:'#4a4a6a',hr:'#3a2420',style:'bun',arm:taste?[1,-3]:[rd(4+st),-2+rd(Math.cos(t*0.25))],hold:(hx,hy)=>{if(!taste)L(o,hx,hy,hx-1,hy+2,'#c4ced8');else P(o,hx-1,hy,'#c4ced8')}});
   R(o,x0+19,58,4,4,'#f4f0e8');
   puffs(o,x0+9,51,t,{n:5,life:56,rise:0.32,cols:['#ffffff','#fff8ea','#f8ecd4'],wob:2,max:3,top:44});
   const cx=LX1-11;R(o,cx,47,5,3,'#e08a3a');R(o,cx+3,45,3,3,'#e08a3a');P(o,cx+3,44,'#e08a3a');P(o,cx+5,44,'#e08a3a');P(o,cx+4,46,'#2a1a14');R(o,cx,49,5,1,'#b0602a');
   const tl=rd(Math.sin(t*0.06)*1.5);for(let i=0;i<6;i++)P(o,cx+(i<2?0:rd(tl*(i-1)/4)),50+i,i%2?'#b0602a':'#e08a3a');
   if((t%200)<8){P(o,cx+4,46,'#e08a3a')}// blink
   const sf=t*0.3;for(let i=0;i<3;i++){const fx_=LX0+31+fl(hash(i,9)*14),fy=40+fl((sf+i*17)%11);P(o,fx_,fy,'#cdd5f0')}}
  // TV room: picture, family, kid and the parcel
  {const x0=RX0,x1=RX1,TC=TVC[tvi];const sx=x1-16,sy=48;R(o,sx,sy,10,8,TC);
   const ph=t%54;if(tvi===0){R(o,sx,sy+6,10,2,'#2a3a90');R(o,sx+2+fl(ph/8),sy+3,3,2,'#ffffff')}else if(tvi===1){R(o,sx+3,sy+2,4,4,'#2a2a3a');P(o,sx+4+(ph>>4)%2,sy+3,'#dfe6ff')}else if(tvi===2){R(o,sx,sy+6,10,2,'#5a1a2a');R(o,sx+1+fl(ph/6)%8,sy+3+(ph%8<4?0:-1),2,3,'#fff0c0')}else if(tvi===3){R(o,sx+((ph>>2)%8),sy+3,3,2,'#f08a3a');P(o,sx+((ph>>2)%8)+3,sy+3,'#f08a3a')}else{disc(o,sx+5,sy+4,2,'#fff4c8');R(o,sx,sy+6,10,2,'#8a4a2a')}
   const tint=c=>mix(c,TC,0.25);
   fig(o,x0+9,65,{pose:'sit',seat:58,c:tint('#5a5a8a'),d:tint('#3a3a6a'),p:tint('#2a2a4a'),hr:'#1a1420',sk:tint('#d0a088'),arm:[2,3],shut:(t%150)<5});
   fig(o,x0+17,65,{pose:'sit',seat:58,c:tint('#8a4a6a'),d:tint('#6a3450'),p:tint('#2a2a4a'),hr:'#3a2018',sk:tint('#d8a890'),style:'long',arm:[3,2],shut:(t%170)<5});
   const ks=kidState(lt);
   if(ks&&ks.door){/* drawn with the stairwell */}
   else if(ks){const kc={c:tint('#e0b040'),d:tint('#b08020'),p:tint('#3a5a8a'),hr:'#2a1a14',sk:tint('#e0b098')};
     if(ks.pose==='floor'){fig(o,rd(ks.x),65,Object.assign({pose:'floor',arm:[3,1],shut:(t%130)<5},kc));if(ks.boxBeside){const bx=rd(ks.x)+10;BOX(o,bx,61);if(ks.open){P(o,bx,60,'#e0b47a');P(o,bx+4,60,'#e0b47a');P(o,bx+2,60,'#ffe070')}}}
     else{fig(o,rd(ks.x),65,Object.assign({pose:'walk',fr:fl(t/5)%4,f:ks.f,arm:ks.box?[2,1]:undefined},kc));if(ks.box)BOX(o,rd(ks.x)+(ks.f>0?4:-4),56)}}}
  // study: typing, dozing off, clock, screen
  {const x0=LX0,x1=LX1,cyc=t%420,doze=cyc>300&&cyc<396,nod=doze?(cyc<330?1:2):0,jerk=cyc>=396&&cyc<402;
   const sx=x1-21,sy=79;R(o,sx,sy,12,8,'#1c2a4a');for(let i=0;i<4;i++){const ln=(i+fl((doze?0:t)/10))%7;const w=2+fl(hash(ln,3)*7);R(o,sx+1+(ln%3),sy+1+i*2,w,1,['#7ad0a0','#e0c070','#80a8e0','#d07ad0'][ln%4])}
   if(!doze&&(t%16)<8)P(o,sx+2+fl(hash(fl(t/40),5)*8),sy+7,'#ffffff');
   const typing=!doze&&!jerk;fig(o,x0+47,99,{pose:'sit',seat:94,c:'#5a7ab0',d:'#3a5a8a',p:'#3a3a4a',hr:'#3a2a20',glasses:true,nod:nod,shut:doze,dy:jerk?-1:0,arm:typing?[4+((t>>1)%2),3]:[3,4]});
   puffs(o,x1-29,86,t,{n:3,life:40,rise:0.25,cols:['#e8e0d0','#b8b8c8','#8a8aa0'],wob:1,max:2});
   const a=(t/24)/60*6.283-1.571;P(o,x0+41+rd(Math.cos(a)*3),77+rd(Math.sin(a)*3),'#c03030');const hA=t*0.0004-1.571;P(o,x0+41+rd(Math.cos(hA)*2),77+rd(Math.sin(hA)*2),'#2a2a3a');P(o,x0+41,77,'#2a2a3a');
   if(doze&&cyc>340){const z=(cyc-340)%30;txt(o,'Z',x0+54+fl(z/10),82-fl(z/5),z<20?'#e8e0d0':'#9aa4c0')}}
  // dance: string lights, record, the couple sways and turns
  {const x0=RX0,x1=RX1;for(let x=x0+3;x<x1-2;x+=5){const yy=70+rd(Math.sin((x-x0)/(x1-x0)*3.14*2)*2+2);P(o,x,yy-1,'#4a3040');const on=((x>>2)+fl(t/12))%3;P(o,x,yy,on===0?'#fff0a0':on===1?'#ff9ab0':'#a0e0ff')}
   const rx=x1-10,ry=87;R(o,rx-4,ry-1,9,2,'#141018');P(o,rx,ry-1,'#c83a3a');const sp=fl(t/3)%4;P(o,rx-3+sp*2,ry-1,'#4a3a4a');L(o,rx+5,ry-4,rx+2,ry-1,'#c4ced8');
   const ph=t%480,turn=ph>=440,sway=rd(Math.sin(t*0.07)),swap=fl(t/480)%2;const cx=x0+40+sway;
   const wo={c:'#f0e090',d:'#c8b060',p:'#f0e090',hr:'#6a3a2a',style:'long',sk:'#f2c6a2',shut:true},ma={c:'#3a4a7a',d:'#2a3660',p:'#2a2a3a',hr:'#2a1a14',sk:'#e0b090'};
   if(!turn){const lf=swap?1:0;fig(o,cx-4+(lf?4:0),99,Object.assign({f:lf?-1:1,arm:[2,-1]},lf?ma:wo));fig(o,cx+4-(lf?4:0)-(lf?4:0)+(lf?0:0),99,Object.assign({f:lf?1:-1,arm:[2,-1]},lf?wo:ma))}
   else{const k=(ph-440)/40;fig(o,rd(cx-3+k*(swap?-0:0)),99,Object.assign({view:'front',arms:[[1,-2,4]]},swap?ma:wo));fig(o,rd(cx+3),99,Object.assign({view:'front',arms:[[-1,-2,0]]},swap?wo:ma))}
   for(let i=0;i<3;i++){const nt=(t+i*36)%108;if(nt<70){const nx_=rx-2+rd(Math.sin(nt*0.1+i)*3)-i*2,ny=ry-6-fl(nt/4);const col=nt<30?'#fff4f8':nt<55?'#f8d0dc':'#e4a8b6';R(o,nx_,ny,1,3,col);R(o,nx_-2,ny+2,2,2,col);P(o,nx_+1,ny,col)}}
   for(let i=0;i<3;i++){P(o,x0+7+fl(hash(i,4)*10),74+fl((t*0.3+i*13)%11),'#cdd5f0')}}
  // bath: soaking, duck bobbing, drip, washing machine spinning and shaking
  {const x0=LX0,x1=LX1;const bob=Math.sin(t*0.08)>0?0:1;
   R(o,x0+8,113,5,5,'#f2c6a2');R(o,x0+7,110,6,4,'#f0a0b4');R(o,x0+7,110,6,1,'#f8c0cc');P(o,x0+12,115,'#d99a84');R(o,x0+7,118,7,2,'#f2c6a2');R(o,x0+24,117,2,3,'#f2c6a2');R(o,x0+27,118,2,2,'#f2c6a2');
   for(let i=0;i<7;i++){const bx=x0+5+i*4,h=(i*7+fl(t/30))%3;R(o,bx,119-h,3,1+h,'#ffffff')}
   R(o,x0+18,115+bob,3,3,'#f8d040');R(o,x0+20,114+bob,2,2,'#f8d040');P(o,x0+22,115+bob,'#f08a30');P(o,x0+21,114+bob,'#2a2020');
   puffs(o,x0+12,109,t,{n:4,life:60,rise:0.12,cols:['#ffffff','#e8f6f4','#c8e8e4','#a8dcd6'],wob:2,max:3,top:104});puffs(o,x0+26,114,t,{n:3,life:60,rise:0.15,cols:['#ffffff','#e8f6f4','#c8e8e4','#a8dcd6'],wob:2,max:3,ph:20,top:104});
   const dp=t%60;if(dp<20)P(o,x0+32,117+fl(dp/3),'#d0f0ff');else if(dp<24){P(o,x0+31,119,'#ffffff');P(o,x0+33,119,'#ffffff')}
   const sh=(t%4<2)?0:1;const mx=x1-9,my=126;disc(o,mx,my,3,'#2a3a5a');const ang=t*0.35;for(let i=0;i<3;i++){const a=ang+i*2.09;P(o,mx+rd(Math.cos(a)*2),my+rd(Math.sin(a)*2),['#e05a5a','#5a9ae0','#f0d060'][i])}P(o,mx-1+sh,my-2,'#8aa8c8')}
  // grandma: rocking and knitting, kitten and yarn, fish, pendulum
  {const x0=RX0,x1=RX1;const rk=Math.sin(t*0.06),rx=rd(rk*1.2);
   const cx=x0+26+rx;L(o,cx-2,132,cx+12,132,'#6a3a22');L(o,cx-3,131,cx-1,132,'#6a3a22');L(o,cx+11,132,cx+13,131,'#6a3a22');R(o,cx,124,9,2,'#8a5434');R(o,cx-1,113,2,12,'#8a5434');R(o,cx+1,126,1,6,'#6a3a22');R(o,cx+8,126,1,6,'#6a3a22');P(o,cx-1,112,'#a86a44');
   fig(o,cx+1,133,{pose:'sit',seat:124,c:'#8a6aa0',d:'#6a4a80',p:'#5a4a6a',hr:'#d8d4d0',sk:'#eebfa0',style:'bun',glasses:true,arm:[3+((t>>3)%2),2],hold:(hx,hy)=>{L(o,hx-1,hy-2,hx+2,hy+1,'#c8c0b0');L(o,hx+1,hy-2,hx-1,hy+1,'#c8c0b0');R(o,hx,hy+1,3,3,'#d04a5a');P(o,hx+1,hy+4,'#d04a5a')}});
   const yb=(t%180),roll=yb>100&&yb<130?rd(Math.sin((yb-100)/30*3.14)*3):0;const yx=x0+44+roll;disc(o,yx,130,2,'#d04a5a');P(o,yx-1,129,'#f07a8a');L(o,yx,128,cx+11,127,'#d04a5a');
   const kx=x0+52,pounce=yb>95&&yb<108;R(o,kx,128-(pounce?1:0),5,3,'#e8e4dc');R(o,kx-2,126-(pounce?1:0),3,3,'#e8e4dc');P(o,kx-2,125-(pounce?1:0),'#e8e4dc');P(o,kx,125-(pounce?1:0),'#e8e4dc');P(o,kx-2,127-(pounce?1:0),'#2a2020');R(o,kx+5,127+rd(Math.sin(t*0.2)),1,2,'#c8c0b8');if(pounce)P(o,kx-3,128,'#e8e4dc');R(o,kx,131,1,1,'#c8c0b8');R(o,kx+4,131,1,1,'#c8c0b8');
   const fx_=x0+4+rd((Math.sin(t*0.02)+1)*4.5),ff=Math.cos(t*0.02)>0?1:-1;R(o,fx_,116,3,2,'#f08a3a');P(o,fx_+(ff>0?-1:3),116+((t>>3)%2),'#f08a3a');P(o,fx_+(ff>0?2:0),116,'#2a1a14');
   for(let i=0;i<3;i++){const by=120-fl(((t*0.4)+i*4)%9);P(o,x0+13,by,'#a8e0f0')}
   const pa=Math.sin(t*0.13)*2.2;L(o,x0+45,111,x0+45+rd(pa),116,'#c8a040');P(o,x0+45+rd(pa),117,'#e0c060')}
  // noodle shop: chef ladles, customers slurp, lanterns sway, noren
  {const x0=LX0,x1=LX1;const ld=(t%96)<48;
   fig(o,x0+15,165,{view:'front',c:'#f4f4f0',d:'#c8ccd4',p:'#3a3a4a',hr:'#2a1a14',cap:'#ffffff',arms:[[ld?-3:-2,ld?-1:2,0],[1,3,4]]});if(ld)L(o,x0+12,151,x0+10,153,'#c4ced8');
   puffs(o,x0+8,149,t,{n:6,life:50,rise:0.26,cols:['#ffffff','#f6e8e0','#e8c8c0','#d89a90'],wob:2.5,max:3,top:137});
   for(const [bx,ph] of [[x0+29,0],[x0+46,23]]){const sl=((t+ph)%40)<20?1:0;fig(o,bx,160,{pose:'bust',view:'back',c:ph?'#4a6a9a':'#6a8a4a',d:ph?'#3a5280':'#506e38',hr:ph?'#3a2a20':'#1a1414',dy:sl,arms:[[0,2,0],[0,2,4]]});
     if(sl)L(o,bx+5,149,bx+7,152,'#d8b070')}
   for(const bx of [x0+35,x0+52])puffs(o,bx,150,t,{n:2,life:34,rise:0.3,cols:['#fff6ee','#f0c8c0'],wob:1,max:1,ph:bx});
   for(const [lx,ph] of [[x0+26,0],[x0+60,1.7]]){const sw=rd(Math.sin(t*0.05+ph));R(o,lx,136,1,3,'#2a1a14');R(o,lx-2+sw,139,5,6,'#e03a30');R(o,lx-1+sw,139,3,6,'#f05a40');R(o,lx-2+sw,139,5,1,'#2a1a14');R(o,lx-2+sw,144,5,1,'#2a1a14');P(o,lx+sw,145,'#f0c040')}
   for(let i=0;i<5;i++){const nx0=x0+3+i*14,sw=rd(Math.sin(t*0.07+i*0.8)*0.8);R(o,nx0,136,12,3,'#2a3a6a');R(o,nx0+sw,139,12,1,'#2a3a6a');if(i===2){R(o,nx0+4,137,4,1,'#f0f0f0')}}}
  // convenience store: cashier, a customer browsing
  {const x0=RX0;fig(o,x0+6,160,{pose:'bust',view:'front',c:'#3aa0d0',d:'#2a80b0',hr:'#4a2a1a',cap:'#3aa0d0',arms:[[0,3,0],[0,3,4]],shut:(t%140)<5});
   R(o,x0+1,157,14,8,'#c8d0d4');R(o,x0+1,157,14,1,'#f0f4f4');R(o,x0+2,153,5,4,'#3a3a4a');R(o,x0+3,154,3,1,'#50e090');R(o,x0+9,155,4,2,'#e8e0c8');
   const cyc=t%600;let cx_,f=1,pose='walk',arm;
   if(cyc<120){cx_=x0+20+cyc*0.25}else if(cyc<200){cx_=x0+50;pose='stand';arm=cyc>150&&cyc<180?[1,-5]:undefined}else if(cyc<320){cx_=x0+50-(cyc-200)*0.25;f=-1}else if(cyc<400){cx_=x0+20;pose='stand';f=-1;arm=cyc>340&&cyc<370?[1,-3]:undefined}else{cx_=x0+20;pose='stand';f=cyc<500?1:-1}
   fig(o,rd(cx_),165,{pose,fr:fl(t/6)%4,f,c:'#c05a7a',d:'#9a3e5c',p:'#2a2a3a',hr:'#e0c070',style:'tail',arm})}
  // stairwell: the open door with the kid in it
  {const ks=kidState(lt);if(ks&&ks.door){const dx=SX1-9,y1=FLR[3].y1;R(o,dx+1,y1-13,6,12,'#ffd890');fig(o,dx+2,y1,{view:'front',c:'#e0b040',d:'#b08020',p:'#3a5a8a',hr:'#2a1a14',arms:ks.box?[[0,1,0],[0,1,4]]:[[0,3,0],[0,3,4]]});if(ks.box)BOX(o,dx+2,y1-8)}}
}
function street(o,t,lt,cp){
  // courier
  if(cp){const inside=cp.y<168;const fr=cp.moving?fl(lt/5)%4:0;const knock=lt>=490&&lt<560;const hand=lt>=600&&lt<612;
    fig(o,rd(cp.x),rd(cp.y),{pose:cp.moving?'walk':'stand',fr,f:(lt>=490&&lt<650)?1:cp.f,c:'#3a7a4a',d:'#2a5a38',p:'#2a3040',hr:'#2a1a14',cap:'#e0a030',cap2:'#c08020',arm:knock?[3+((lt>>3)%2),-1]:hand?[4,0]:(lt<606)?[2,1]:undefined});
    if(lt<606&&!knock){const bx=rd(cp.x)+(cp.f>0||(lt>=490)?4:-4);BOX(o,bx,rd(cp.y)-8)}
    if(knock&&((lt>>3)%2)===0&&(lt%8)<2){P(o,rd(cp.x)+9,rd(cp.y)-10,'#ffffff')}}
  // bench cat asleep, breathing
  {const b=(t%72)<36?0:1;R(o,75,155-b,7,3+b,'#3a3a4a');R(o,74,156,2,2,'#3a3a4a');P(o,74,155,'#3a3a4a');P(o,76,155,'#3a3a4a');R(o,81,157,2,1,'#3a3a4a');P(o,75,157,'#9aa0b8')}
  // waiting at the bus stop: stamping, breath
  {const st=fl(t/30)%2;fig(o,313,169,{f:-1,pose:st?'walk':'stand',fr:1,c:'#7a3a5a',d:'#5a2840',p:'#2a2a3a',hr:'#1a1420',scarf:'#e0c040',arm:[1,2]});puffs(o,312,157,t,{n:2,life:40,rise:0.15,drift:-0.12,cols:['#eef2ff','#cdd5f0','#9aa4d0'],wob:0.6,max:1})}
  // a car passes, headlights cut through the snow
  const ct=t%480;if(ct<140){const cx=W+20-ct*3;R(o,cx-48,173,46,7,'#3a4170');R(o,cx-36,173,34,7,'#4a5288');for(let x=cx-40;x<cx-2;x+=5)P(o,x,174,'#646ca0');
    R(o,cx,169,26,6,'#2e3f6e');R(o,cx+5,165,15,5,'#2e3f6e');R(o,cx+6,166,6,3,'#141a38');R(o,cx+13,166,6,3,'#141a38');P(o,cx+7,166,'#5a6aa0');R(o,cx+5,164,15,1,SNW);
    R(o,cx,169,26,1,'#3e5288');P(o,cx,171,'#fff4c8');P(o,cx,172,'#fff4c8');R(o,cx+25,170,1,2,'#ff3a3a');disc(o,cx+5,175,2,'#141420');disc(o,cx+20,175,2,'#141420');P(o,cx+5,175,'#5a5a6a');P(o,cx+20,175,'#5a5a6a');
    if(ct%10<6)disc(o,cx+29+(ct%10)/2,173-(ct%10)/3,1,'#646ca0');S_beam=[cx-48,cx]}else S_beam=null}
let S_beam=null;
function roof(o,t){
  // stargazer on the roof; points when a star falls
  const ss=(t%480)-200,point=ss>=0&&ss<56,peek=(t%300)<200&&!point;
  L(o,113,28,116,21,'#4a4458');L(o,119,28,116,21,'#4a4458');L(o,116,28,116,21,'#4a4458');L(o,111,17,118,21,'#c4ced8',2);P(o,110,16,'#e8eef4');
  fig(o,118,29,{f:-1,c:'#e0606a',d:'#b04450',p:'#3a3a5a',hr:'#2a1a20',style:'tail',scarf:'#f0d060',dy:peek?1:0,arm:point?[4,-5]:peek?[2,-2]:[1,3]});
  // laundry in the wind
  for(let i=0;i<5;i++){const lx=206+i*6,ly=13+rd(Math.sin((i+0.5)/5*3.14)*3),sw=rd(Math.sin(t*0.09+i*0.9)*1.4);const col=['#e8e0c0','#e06a6a','#6aa0e0','#f0f0f0','#e0c060'][i];
    if(i===1||i===3){R(o,lx,ly,2,4,col);P(o,lx+sw,ly+4,col)}else{R(o,lx,ly,5,4,col);R(o,lx+sw,ly+4,5,2,col);if(i===0){P(o,lx-1,ly,col);P(o,lx+5,ly,col)}}}
  for(let x=204;x<=236;x++)P(o,x,12+rd(Math.sin((x-204)/32*3.14)*3),'#4a4458');
  puffs(o,103,9,t,{n:5,life:70,rise:0.18,drift:0.12,cols:['#8a92ba','#6c74a2','#525a88','#3e4674'],wob:1.5,max:2});
  if((t%48)<10)P(o,172,0,'#ff4a4a');}
function snow(o,t){const beam=S_beam;
  for(const s of LAY.flakes){let y=(s.y+t*s.v)%(H+10)-5,x=(s.x+Math.sin(t*s.f+s.ph)*s.a+t*0.12)%W;if(x<0)x+=W;x=fl(x);y=fl(y);
    if(x>=BX0&&x<BX1&&y>=33&&y<GY)continue;if(x>=164&&x<196&&y>=10&&y<30)continue;
    let col=s.n?SNW:SNW3;if(y>124&&y<172&&Math.abs(x-62)<(y-124)*0.5+3)col='#ffeab8';if(beam&&y>=166&&x>beam[0]-40&&x<beam[0]+4)col='#fffbe8';
    P(o,x,y,col);if(s.big)P(o,x+1,y,col)}}
SAMPLES.push({id:'apartment',name:'Snowy Night Apartment',w:W,h:H,thumb:540,
  tags:['Profile.','Nine rooms have stories.','The courier’s a mirror in the end.','The voice-control light follows the man.','TV dyes the whole room.','The street lights and the car lights are snowing.','Magnify the troupe.'],
  about:'An apartment building was cut open, and on snowy nights, every room had its own night: a mom who cooks, a home that watchs television, a student who writes the code to sleep, a couple who dance slowly, a bather, a grandmother who weaves sweaters and a cat with hairlines, a noodle shop and convenience store, and someone on the roof who looks at the stars. A courier would walk in the street, and the stairway sound-control light would turn on and out on one of his floors, he would knock on the door on the third floor and the child would take the package back and open it. Any room could be enlarged or cut to “stalking Express”.',
  controls:[{type:'seg',key:'cam',label:'Camera',options:[['full','Panorama.'],['follow','With the delivery guy.']],def:'full'}],
  init(s){s.zoom=0;s.zx=0;s.zy=0},
  tick(s){},
  draw,
  onClick(s,x,y){if(s.opt.cam==='follow'){s.opt.cam='full';return}if(s.zoom){s.zoom=0;return}s.zoom=1;s.zx=clamp(rd(x-W/4),0,W/2);s.zy=clamp(rd(y-H/4),0,H/2)},
  info(s){const t=s.t%LOOP;return(s.zoom||s.opt.cam==='follow'?'Zoom in 2x.':'')+'No. '+fl(t/24)+'sec / 60.'}});
})();

// ================= 2. 色彩循环瀑布 =================


// ================= 3. 雨夜窗边 =================


// ================= 4. 巨像 =================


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
