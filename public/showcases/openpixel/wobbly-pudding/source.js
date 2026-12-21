// SPDX-License-Identifier: MIT
// Copyright (c) 2026 喵老弟 / MarkMFFF

const PF={
'0':['.###.','#..##','#.#.#','##..#','#...#','#...#','.###.'],'1':['..#..','.##..','#.#..','..#..','..#..','..#..','#####'],
'2':['.###.','#...#','....#','..##.','.#...','#....','#####'],'3':['####.','....#','....#','.###.','....#','....#','####.'],
'4':['...#.','..##.','.#.#.','#..#.','#####','...#.','...#.'],'5':['#####','#....','####.','....#','....#','#...#','.###.'],
'6':['.###.','#....','#....','####.','#...#','#...#','.###.'],'7':['#####','....#','...#.','..#..','.#...','.#...','.#...'],
'8':['.###.','#...#','#...#','.###.','#...#','#...#','.###.'],'9':['.###.','#...#','#...#','.####','....#','....#','.###.'],
'A':['.###.','#...#','#...#','#####','#...#','#...#','#...#'],'B':['####.','#...#','#...#','####.','#...#','#...#','####.'],
'C':['.###.','#...#','#....','#....','#....','#...#','.###.'],'D':['####.','#...#','#...#','#...#','#...#','#...#','####.'],
'E':['#####','#....','#....','####.','#....','#....','#####'],'F':['#####','#....','#....','####.','#....','#....','#....'],
'G':['.###.','#...#','#....','#.###','#...#','#...#','.####'],'H':['#...#','#...#','#...#','#####','#...#','#...#','#...#'],
'I':['###','.#.','.#.','.#.','.#.','.#.','###'],'J':['..###','...#.','...#.','...#.','#..#.','#..#.','.##..'],
'K':['#...#','#..#.','#.#..','##...','#.#..','#..#.','#...#'],'L':['#....','#....','#....','#....','#....','#....','#####'],
'M':['#...#','##.##','#.#.#','#.#.#','#...#','#...#','#...#'],'N':['#...#','##..#','#.#.#','#..##','#...#','#...#','#...#'],
'O':['.###.','#...#','#...#','#...#','#...#','#...#','.###.'],'P':['####.','#...#','#...#','####.','#....','#....','#....'],
'Q':['.###.','#...#','#...#','#...#','#.#.#','#..#.','.##.#'],'R':['####.','#...#','#...#','####.','#.#..','#..#.','#...#'],
'S':['.####','#....','#....','.###.','....#','....#','####.'],'T':['#####','..#..','..#..','..#..','..#..','..#..','..#..'],
'U':['#...#','#...#','#...#','#...#','#...#','#...#','.###.'],'V':['#...#','#...#','#...#','#...#','.#.#.','.#.#.','..#..'],
'W':['#...#','#...#','#...#','#.#.#','#.#.#','##.##','#...#'],'X':['#...#','#...#','.#.#.','..#..','.#.#.','#...#','#...#'],
'Y':['#...#','#...#','.#.#.','..#..','..#..','..#..','..#..'],'Z':['#####','....#','...#.','..#..','.#...','#....','#####'],
'+':['.....','..#..','..#..','#####','..#..','..#..','.....'],'-':['.....','.....','.....','#####','.....','.....','.....'],
'!':['#','#','#','#','#','.','#'],'?':['.###.','#...#','....#','..##.','..#..','.....','..#..'],'.':['.','.','.','.','.','.','#'],
':':['.','.','#','.','.','#','.'],'/':['....#','....#','...#.','..#..','.#...','#....','#....'],'x':['.....','.....','#...#','.#.#.','..#..','.#.#.','#...#'],
'%':['##..#','##..#','...#.','..#..','.#...','#..##','#..##'],"'":['#','#','.','.','.','.','.'],'*':['.....','#.#.#','.###.','#####','.###.','#.#.#','.....'],
'(':['.#','#.','#.','#.','#.','#.','.#'],')':['#.','.#','.#','.#','.#','.#','#.'],',':['..','..','..','..','..','.#','#.'],'=':['.....','.....','#####','.....','#####','.....','.....'],
'<':['...#','..#.','.#..','#...','.#..','..#.','...#'],'>':['#...','.#..','..#.','...#','..#.','.#..','#...'],'#':['.#.#.','#####','.#.#.','.#.#.','.#.#.','#####','.#.#.'],
'_':['.....','.....','.....','.....','.....','.....','#####'],' ':['...','...','...','...','...','...','...']};


// ================= K: a small true-colour pixel core =================
// A 480x270 colour buffer + emissive (for bloom) + depth. Each game owns its own renderer (voxel space, oblique heightfield,
// folding paper) and writes final pixels here; K only handles text, sound, helpers, and the hand-off to the display.
const K=(function(){
const W=480,H=270,N=W*H;
const col=new Uint32Array(N),em=new Uint8Array(N),dep=new Float32Array(N);
const img=new ImageData(W,H),o32=new Uint32Array(img.data.buffer);
const BW=W>>1,BH=H>>1,bimg=new ImageData(BW,BH),b32=new Uint32Array(bimg.data.buffer);
const S={W,H,col,em,dep,img,bimg,frame:0,flash:0,flashC:0xffffff,fade:0,fadeC:0,raw:false,bloomK:1,shx:0,shy:0};
// ---------------- colour helpers ----------------
const rgb=(r,g,b)=>((r<0?0:r>255?255:r|0)<<16)|((g<0?0:g>255?255:g|0)<<8)|(b<0?0:b>255?255:b|0);
const hex=s=>parseInt(s.replace('#',''),16);
function mix(a,b,t){if(t<=0)return a;if(t>=1)return b;const ar=a>>16&255,ag=a>>8&255,ab=a&255;return rgb(ar+((b>>16&255)-ar)*t,ag+((b>>8&255)-ag)*t,ab+((b&255)-ab)*t)}
function mul(a,k){return rgb((a>>16&255)*k,(a>>8&255)*k,(a&255)*k)}
function mulc(a,kr,kg,kb){return rgb((a>>16&255)*kr,(a>>8&255)*kg,(a&255)*kb)}
function add(a,b){return rgb((a>>16&255)+(b>>16&255),(a>>8&255)+(b>>8&255),(a&255)+(b&255))}
// a ramp is a hand-picked list of colours, dark to light; sampling snaps to a step (no gradients, no dither)
const ramp=s=>s.split(' ').map(hex);
function rs(R,t){const n=R.length;let i=Math.floor(t*n);return R[i<0?0:i>=n?n-1:i]}
// ---------------- random ----------------
let seed=1;const rnd=()=>{seed=(seed*1664525+1013904223)|0;return((seed>>>8)&0xffffff)/0x1000000};
const rr=(a,b)=>a+(b-a)*rnd(),ri=(a,b)=>Math.floor(rr(a,b+1));
function hash(x,y){let h=(x|0)*374761393+(y|0)*668265263;h=(h^(h>>>13))*1274126177;h=h^(h>>>16);return(h>>>0)/4294967296}
const pmod=(a,n)=>((a%n)+n)%n;
const clamp=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t,sstep=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)};
function vnoise(x,y,s){const X=Math.floor(x),Y=Math.floor(y),fx=x-X,fy=y-Y,u=fx*fx*(3-2*fx),v=fy*fy*(3-2*fy);s=s||0;
  const a=hash(X+s,Y),b=hash(X+1+s,Y),c=hash(X+s,Y+1),d=hash(X+1+s,Y+1);return a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v}
function fbm(x,y,o,s){let v=0,a=0.5,f=1;for(let i=0;i<o;i++){v+=a*vnoise(x*f,y*f,(s||0)+i*31);f*=2;a*=0.5}return v/(1-Math.pow(0.5,o))}
// ---------------- drawing ----------------
function clear(c){col.fill(c);em.fill(0);dep.fill(1e9)}
function px(x,y,c,e){x|=0;y|=0;if(x<0||y<0||x>=W||y>=H)return;const p=y*W+x;col[p]=c;em[p]=e||0}
function pxa(x,y,c,a,e){x|=0;y|=0;if(x<0||y<0||x>=W||y>=H)return;const p=y*W+x;col[p]=mix(col[p],c,a);if(e)em[p]=Math.max(em[p],e)}
function rect(x,y,w,h,c,e){x=Math.round(x);y=Math.round(y);for(let j=Math.max(0,y);j<Math.min(H,y+h);j++)for(let i=Math.max(0,x);i<Math.min(W,x+w);i++){const p=j*W+i;col[p]=c;em[p]=e||0}}
function recta(x,y,w,h,c,a){x=Math.round(x);y=Math.round(y);for(let j=Math.max(0,y);j<Math.min(H,y+h);j++)for(let i=Math.max(0,x);i<Math.min(W,x+w);i++){const p=j*W+i;col[p]=mix(col[p],c,a)}}
function line(x0,y0,x1,y1,c,e){x0=Math.round(x0);y0=Math.round(y0);x1=Math.round(x1);y1=Math.round(y1);const dx=Math.abs(x1-x0),dy=-Math.abs(y1-y0),sx=x0<x1?1:-1,sy=y0<y1?1:-1;let er=dx+dy;
  for(let k=0;k<3000;k++){px(x0,y0,c,e);if(x0===x1&&y0===y1)break;const e2=2*er;if(e2>=dy){er+=dy;x0+=sx}if(e2<=dx){er+=dx;y0+=sy}}}
function disc(cx,cy,r,c,e){for(let y=Math.floor(cy-r);y<=Math.ceil(cy+r);y++)for(let x=Math.floor(cx-r);x<=Math.ceil(cx+r);x++){const dx=x+0.5-cx,dy=y+0.5-cy;if(dx*dx+dy*dy<=r*r)px(x,y,c,e)}}
function disca(cx,cy,r,c,a){for(let y=Math.floor(cy-r);y<=Math.ceil(cy+r);y++)for(let x=Math.floor(cx-r);x<=Math.ceil(cx+r);x++){const dx=x+0.5-cx,dy=y+0.5-cy;if(dx*dx+dy*dy<=r*r)pxa(x,y,c,a)}}
function ring(cx,cy,r,w,c,e){const r0=Math.max(0,r-w);for(let y=Math.floor(cy-r);y<=Math.ceil(cy+r);y++)for(let x=Math.floor(cx-r);x<=Math.ceil(cx+r);x++){const dx=x+0.5-cx,dy=y+0.5-cy,d=dx*dx+dy*dy;if(d<=r*r&&d>=r0*r0)px(x,y,c,e)}}
// soft additive glow (goes to colour and to bloom)
function glow(cx,cy,r,c,k){const cr=(c>>16&255)*k,cg=(c>>8&255)*k,cb=(c&255)*k;for(let y=Math.max(0,Math.floor(cy-r));y<=Math.min(H-1,Math.ceil(cy+r));y++)for(let x=Math.max(0,Math.floor(cx-r));x<=Math.min(W-1,Math.ceil(cx+r));x++){
  const dx=x+0.5-cx,dy=y+0.5-cy,d=(dx*dx+dy*dy)/(r*r);if(d>=1)continue;const a=(1-d)*(1-d),p=y*W+x,o=col[p];col[p]=rgb((o>>16&255)+cr*a,(o>>8&255)+cg*a,(o&255)+cb*a);em[p]=Math.min(255,em[p]+a*120*k)}}
// sprites: rows of chars mapped through a palette object; '.' is empty
function spr(rows,map){const h=rows.length,w=Math.max(...rows.map(r=>r.length)),c=new Int32Array(w*h).fill(-1);
  for(let y=0;y<h;y++)for(let x=0;x<rows[y].length;x++){const ch=rows[y][x];if(ch==='.'||ch===' ')continue;const m=map[ch];if(m==null)throw new Error('sprite char '+ch);c[y*w+x]=m}return{w,h,c}}
function blit(s,x,y,o){o=o||{};x=Math.round(x);y=Math.round(y);const fl=o.flip,tint=o.tint,ta=o.ta||0,e=o.em||0,al=o.a;
  for(let j=0;j<s.h;j++){const Y=y+j;if(Y<0||Y>=H)continue;for(let i=0;i<s.w;i++){let c=s.c[j*s.w+(fl?s.w-1-i:i)];if(c<0)continue;const X=x+i;if(X<0||X>=W)continue;const p=Y*W+X;
    if(tint!=null)c=mix(c,tint,ta);if(al!=null)col[p]=mix(col[p],c,al);else col[p]=c;em[p]=e}}}
// ---------------- text: 5x7 latin, 3x5 digits, CJK rasterised from the system font at 4x ----------------
const S8=[[-1,0],[1,0],[0,-1],[0,1],[-1,-1],[1,-1],[-1,1],[1,1]];
function ptext(str,x,y,c,o){o=o||{};const sc=o.scale||1,e=o.em||0;str=String(str).toUpperCase();let w=0;for(const ch of str){const g=PF[ch]||PF[' '];w+=(g[0].length+1)*sc}w-=sc;
  if(o.align==='c')x-=Math.floor(w/2);else if(o.align==='r')x-=w;x=Math.round(x);y=Math.round(y);
  const pass=(cc,dx,dy,ee)=>{let cx=x;for(const ch of str){const g=PF[ch]||PF[' '];for(let j=0;j<7;j++)for(let i=0;i<g[j].length;i++)if(g[j][i]==='#')rect(cx+i*sc+dx,y+j*sc+dy,sc,sc,cc,ee);cx+=(g[0].length+1)*sc}};
  if(o.ink!=null)for(const[dx,dy]of S8)pass(o.ink,dx,dy,0);if(o.shadow!=null)pass(o.shadow,sc,sc,0);pass(c,0,0,e);return w}
const GC=new Map();let gcv=null,gcg=null;
const FAM='"PingFang SC","Hiragino Sans GB","Noto Sans SC","Noto Sans CJK SC","Microsoft YaHei","WenQuanYi Zen Hei",sans-serif';
const FAMS={kai:'"Kaiti SC","STKaiti","KaiTi","AR PL UKai CN","Noto Serif SC","Noto Serif CJK SC","Songti SC",serif',serif:'"Songti SC","Noto Serif SC","Noto Serif CJK SC","SimSun",serif'};
function glyph(ch,size,bold,fam){const key=ch+'|'+size+'|'+(bold?1:0)+'|'+(fam||'');let G=GC.get(key);if(G)return G;
  if(ch===' '){G={w:Math.round(size*0.35),px:[]};GC.set(key,G);return G}
  const KK=4;if(!gcv){gcv=document.createElement('canvas');gcg=gcv.getContext('2d',{willReadFrequently:true})}
  const f=(bold?'bold ':'')+(size*KK)+'px '+(fam?FAMS[fam]||fam:FAM);gcg.font=f;const mw=gcg.measureText(ch).width;const w=Math.max(1,Math.round(mw/KK)),h=size+3;
  gcv.width=(w+2)*KK;gcv.height=h*KK;gcg.font=f;gcg.textBaseline='top';gcg.fillStyle='#fff';gcg.fillText(ch,KK,KK*0.5);
  const d=gcg.getImageData(0,0,gcv.width,gcv.height).data,pp=[],CW=gcv.width;
  for(let y=0;y<h;y++)for(let x=0;x<w+2;x++){let s=0;for(let j=0;j<KK;j++)for(let i=0;i<KK;i++)s+=d[((y*KK+j)*CW+x*KK+i)*4+3];if(s/(KK*KK*255)>(bold?0.42:0.34))pp.push(x-1,y)}
  G={w,px:pp};GC.set(key,G);return G}
function measure(str,size,bold,fam){let w=0;for(const ch of String(str))w+=glyph(ch,size,bold,fam).w;return w}
// o: size, bold, align, ink (outline), shadow, em, sp (letter spacing), a (alpha)
function text(str,x,y,c,o){o=o||{};const size=o.size||12,sp=o.sp||0;str=String(str);const w=measure(str,size,o.bold,o.fam)+sp*(str.length-1);if(o.align==='c')x-=Math.floor(w/2);else if(o.align==='r')x-=w;x=Math.round(x);y=Math.round(y);
  const a=o.a==null?1:o.a;const put=a>=1?(X,Y,cc,ee)=>px(X,Y,cc,ee):(X,Y,cc,ee)=>pxa(X,Y,cc,a,ee);
  const pass=(cc,dx,dy,ee,list)=>{let cx=x;for(const ch of str){const G=glyph(ch,size,o.bold,o.fam);const q=G.px;for(let i=0;i<q.length;i+=2)for(const[ax,ay]of list)put(cx+q[i]+dx+ax,y+q[i+1]+dy+ay,cc,ee);cx+=G.w+sp}};
  if(o.ink!=null)pass(o.ink,0,0,0,S8);if(o.shadow!=null)pass(o.shadow,1,1,0,[[0,0]]);pass(c,0,0,o.em||0,[[0,0]]);return w}
// ---------------- present: grade, flash/fade, bloom bright-pass from emissive ----------------
function present(){const raw=S.raw,fl=S.flash,fc=S.flashC,fd=S.fade,fdc=S.fadeC;
  for(let p=0;p<N;p++){let c=col[p];if(!raw){if(fd>0)c=mix(c,fdc,fd);if(fl>0)c=mix(c,fc,fl)}o32[p]=0xff000000|(c&255)<<16|(c&0xff00)|(c>>16&255)}
  const k=S.bloomK;for(let y=0;y<BH;y++)for(let x=0;x<BW;x++){const p=(y*2)*W+x*2;let r=0,g=0,b=0;
    for(let j=0;j<4;j++){const q=p+(j&1)+(j>>1)*W,e=em[q];if(!e)continue;const c=col[q],f=e/255*k;r+=(c>>16&255)*f;g+=(c>>8&255)*f;b+=(c&255)*f}
    r=Math.min(255,r/4);g=Math.min(255,g/4);b=Math.min(255,b/4);b32[y*BW+x]=0xff000000|(b<<16)|(g<<8)|r}}
// ---------------- sound: a tiny WebAudio synth ----------------
const SND={on:false,ctx:null,last:{},master:null,nb:null,amb:null};
function sndInit(){if(SND.ctx)return;try{const C=new (window.AudioContext||window.webkitAudioContext)();SND.ctx=C;SND.master=C.createGain();SND.master.gain.value=0.5;
  const comp=C.createDynamicsCompressor();SND.master.connect(comp);comp.connect(C.destination);
  const nb=C.createBuffer(1,C.sampleRate*2,C.sampleRate),d=nb.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;SND.nb=nb}catch(e){SND.ctx=null}}
function tone(type,f0,f1,dur,vol,t0,att){const C=SND.ctx,o=C.createOscillator(),g=C.createGain();o.type=type;o.frequency.setValueAtTime(f0,t0);o.frequency.exponentialRampToValueAtTime(Math.max(20,f1),t0+dur);
  if(att){g.gain.setValueAtTime(0.0008,t0);g.gain.exponentialRampToValueAtTime(vol,t0+att)}else g.gain.setValueAtTime(vol,t0);g.gain.exponentialRampToValueAtTime(0.0008,t0+dur);o.connect(g);g.connect(SND.master);o.start(t0);o.stop(t0+dur+0.02)}
function noise(dur,vol,t0,ftype,f0,f1,q,att){const C=SND.ctx,s=C.createBufferSource(),f=C.createBiquadFilter(),g=C.createGain();s.buffer=SND.nb;f.type=ftype||'lowpass';f.frequency.setValueAtTime(f0||3000,t0);f.frequency.exponentialRampToValueAtTime(Math.max(30,f1||f0||3000),t0+dur);f.Q.value=q||0.7;
  if(att){g.gain.setValueAtTime(0.0008,t0);g.gain.exponentialRampToValueAtTime(vol,t0+att)}else g.gain.setValueAtTime(vol,t0);g.gain.exponentialRampToValueAtTime(0.0008,t0+dur);s.connect(f);f.connect(g);g.connect(SND.master);s.start(t0,Math.random()*1);s.stop(t0+dur+0.02)}
// a looping filtered-noise bed whose level and colour a game sets every frame (wind, rain, crowd)
function bed(name,ftype,f,q){if(!SND.ctx)return null;SND.beds=SND.beds||{};if(SND.beds[name])return SND.beds[name];const C=SND.ctx,s=C.createBufferSource(),fl=C.createBiquadFilter(),g=C.createGain();
  s.buffer=SND.nb;s.loop=true;fl.type=ftype;fl.frequency.value=f;fl.Q.value=q||0.7;g.gain.value=0;s.connect(fl);fl.connect(g);g.connect(SND.master);s.start();return SND.beds[name]={g,fl}}
function bedSet(name,vol,f){const b=SND.beds&&SND.beds[name];if(!b)return;const t=SND.ctx.currentTime;b.g.gain.setTargetAtTime(SND.on?vol:0,t,0.15);if(f)b.fl.frequency.setTargetAtTime(f,t,0.2)}
function bedsOff(){if(!SND.beds)return;for(const k in SND.beds)SND.beds[k].g.gain.setTargetAtTime(0,SND.ctx.currentTime,0.1)}
function now(){return SND.ctx?SND.ctx.currentTime:0}
const live=()=>SND.on&&SND.ctx&&!S.mute;
return {W,H,N,S,rgb,hex,mix,mul,mulc,add,ramp,rs,rnd,rr,ri,hash,pmod,clamp,lerp,sstep,vnoise,fbm,setSeed:v=>{seed=v|0},
  clear,px,pxa,rect,recta,line,disc,disca,ring,glow,spr,blit,ptext,text,measure,glyph,present,
  SND,sndInit,tone,noise,bed,bedSet,bedsOff,now,live};
})();

const GAMES=[];


// ================= shared bits for the twenty pieces: an autoplay queue, easing, palettes =================
// AIQ: the demo hand walks a queue of [x, y, down, frames, fn?] steps; plan(g, A) refills it when empty.
function AIQ(g,plan){const A=g.ai||(g.ai={q:[],k:0,x:240,y:135,down:false,sx:240,sy:135});if(!A.q.length)plan(g,A);if(!A.q.length)A.q.push([A.x,A.y,false,30]);const tg=A.q[0];A.k++;
  if(A.k===1){A.sx=A.x;A.sy=A.y;if(tg[4])tg[4](g)}const k=Math.min(1,A.k/Math.max(1,tg[3]));const e=tg[5]==='lin'?k:(k<0.5?2*k*k:1-Math.pow(-2*k+2,2)/2);
  A.x=A.sx+(tg[0]-A.sx)*e;A.y=A.sy+(tg[1]-A.sy)*e;const down=tg[2],click=down&&!A.down;A.down=down;if(A.k>=tg[3]){A.q.shift();A.k=0}
  return{x:0,y:0,mouse:{x:A.x,y:A.y,down,click}}}

// shared mouse tracker: previous position, velocity, press edges
function MT(g,m){const T=g._mt||(g._mt={x:240,y:135,px:240,py:135,vx:0,vy:0,down:false,pdown:false,on:false});T.pdown=T.down;
  if(m){T.px=T.on?T.x:m.x;T.py=T.on?T.y:m.y;T.x=m.x;T.y=m.y;T.vx=T.vx*0.6+(T.x-T.px)*0.4;T.vy=T.vy*0.6+(T.y-T.py)*0.4;T.down=m.down;T.on=true;T.click=m.click}else{T.on=false;T.down=false;T.click=false}
  T.up=T.pdown&&!T.down;return T}



// ================= 布丁: a custard pudding that wobbles like the real thing =================
// A caramel custard pudding on a white plate in a café window. It is a soft body: a lattice of points joined by
// springs, the bottom row held by the plate. Grab it anywhere and pull, and it stretches and leans and wobbles back
// for a long time; drag the plate sideways and it sloshes; tap and a spoon scoops a bite out of it, leaving a pale cut
// face. Eat it all and a new one drops onto the plate with a big squish.
const PUD=(function(){const {W,H,S,mix,mul,clamp,lerp,hash,fbm,rgb}=K;const col=S.col,em=S.em,N=W*H;
const NX=11,NY=8,PCX=240,BASE=206,PH=96,WT=112,WB=158;const BG=new Uint32Array(N);let built=false;
function build(){built=true;K.setSeed(9201);
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){const p=y*W+x;let c;
    if(y<178){c=mix(0xf4d8c4,0xe8c0a8,y/178);
      // a window on the left: sky, frame, and the soft shaft of light it throws
      if(x>18&&x<128&&y>22&&y<150){const fr=x<23||x>123||y<27||y>145||Math.abs(x-73)<2||Math.abs(y-86)<2;c=fr?0xfaf4ec:mix(0xbfe0f4,0xe8f4fa,(y-27)/118);if(!fr&&fbm(x*0.04,y*0.08,2,9202)>0.62)c=mix(c,0xffffff,0.6)}
      if(y>150&&y<156&&x>12&&x<134)c=y===151?0xfffaf2:0xd8c0a8;
      const sh=(x-y*0.9)-60;if(sh>0&&sh<150&&y>40)c=mix(c,0xfff0dc,0.25*(1-Math.abs(sh-75)/75))}
    else{const v=fbm(x*0.01,y*0.25,3,9203);c=mix(0xb8784a,0x8a5432,v);if(((y-178)%22)===0)c=0x6a3e24;c=mix(c,0x5a321c,(y-178)/92*0.4);const sh=(x-y*0.9)-60;if(sh>0&&sh<150)c=mix(c,0xd8a070,0.15)}
    BG[p]=c}
  // a little vase with a flower on the sill
  for(let y=128;y<151;y++)for(let x=96;x<112;x++){const w=5+Math.sin((y-128)/23*Math.PI)*3;if(Math.abs(x-104)<=w)BG[y*W+x]=mix(0x7ab0c8,0x3a6a8a,(x-96)/16)}
  for(let y=96;y<128;y++){BG[y*W+104+Math.round(Math.sin(y*0.1))]=0x4a7a3a}for(let a=0;a<5;a++){const an=a/5*6.283;K.setSeed(a);for(let r=0;r<5;r++)BG[Math.round(94+Math.sin(an)*r)*W+Math.round(104+Math.cos(an)*r)]=r<2?0xffd84a:0xf08aa0}}
function rest(i,j){const u=i/(NX-1),v=j/(NY-1);const w=lerp(WT,WB,Math.pow(v,1.6));return[PCX+(u-0.5)*w,BASE-(1-v)*PH]}
function init(g){if(!built)build();g.px=new Float32Array(NX*NY);g.py=new Float32Array(NX*NY);g.vx=new Float32Array(NX*NY);g.vy=new Float32Array(NX*NY);
  newPud(g,0);g.plate=0;g.pv=0;g.press=null;g.grab=-1;g.bites=[];g.spoon=null;g.lastV=0;g.eaten=0}
function newPud(g,drop){for(let j=0;j<NY;j++)for(let i=0;i<NX;i++){const k=j*NX+i;const [x,y]=rest(i,j);g.px[k]=x+(g.plate||0);g.py[k]=y-(drop?150:0);g.vx[k]=0;g.vy[k]=drop?2:0}g.bites=[];g.drop=drop?1:0;g.eaten=0}
// springs: structural and shear neighbours, with rest lengths from the rest shape
const SPR=[];(function(){for(let j=0;j<NY;j++)for(let i=0;i<NX;i++){const a=j*NX+i;const add=(i2,j2)=>{if(i2<0||i2>=NX||j2>=NY)return;const b=j2*NX+i2;const p=rest(i,j),q=rest(i2,j2);SPR.push([a,b,Math.hypot(p[0]-q[0],p[1]-q[1])])};add(i+1,j);add(i,j+1);add(i+1,j+1);add(i-1,j+1);add(i+2,j);add(i,j+2)}})();
function tick(g,pad){const T=MT(g,pad.mouse);const n=NX*NY;
  if(T.click){let best=-1,bd=28*28;for(let k=0;k<n;k++){const d=(g.px[k]-T.x)**2+(g.py[k]-T.y)**2;if(d<bd){bd=d;best=k}}g.press={t:0,mv:0,x:T.x,y:T.y,k:best,plate:best<0&&T.y>BASE-6&&T.y<BASE+30,p0:g.plate}}
  if(g.press&&T.down){const P=g.press;P.t++;P.mv=Math.max(P.mv,Math.hypot(T.x-P.x,T.y-P.y));if(P.k>=0&&P.mv>4)g.grab=P.k;if(P.plate){const np=clamp(P.p0+(T.x-P.x),-120,120);g.pv=np-g.plate;g.plate=np}}
  if(T.up&&g.press){const P=g.press;if(g.grab>=0){const e=Math.hypot(g.px[g.grab]-P.x,g.py[g.grab]-P.y);if(K.live()){K.tone('sine',260,140,0.35,Math.min(0.08,0.02+e*0.002),K.now(),0.01);K.noise(0.12,0.03,K.now(),'lowpass',900,300,2)}}
    else if(P.k>=0&&P.t<14&&P.mv<6&&!g.spoon&&!g.drop)g.spoon={x:T.x,y:T.y,t:0,k:P.k};
    else if(P.k<0&&!P.plate&&P.t<14&&P.mv<6&&!g.spoon&&!g.drop){/* poke the air: nothing */}
    g.grab=-1;g.press=null}
  if(!(g.press&&g.press.plate))g.pv*=0.6;
  // the spoon: swoops in, scoops, lifts away with a bite on it
  if(g.spoon){const s=g.spoon;s.t++;if(s.t===14){const k=s.k,i=k%NX,j=Math.floor(k/NX);const fx=(s.x-g.px[k]),fy=(s.y-g.py[k]);
      // remember the bite in rest space so it moves with the jelly
      const [rx,ry]=rest(i,j);g.bites.push({x:rx+fx,y:ry+fy,r:K.rr(14,18)});g.eaten++;for(let q=0;q<n;q++){const d=Math.hypot(g.px[q]-s.x,g.py[q]-s.y);if(d<40){g.vx[q]+=(g.px[q]-s.x)/40*-1.5;g.vy[q]+=1.5*(1-d/40)}}
      if(K.live()){K.noise(0.18,0.05,K.now(),'bandpass',700,300,1.5,0.01);K.tone('sine',320,180,0.2,0.04,K.now(),0.01)}}
    if(s.t>50){g.spoon=null;if(g.eaten>=7){g.refill=60}}}
  if(g.refill){g.refill--;if(g.refill===0){newPud(g,1);if(K.live())K.tone('sine',600,900,0.2,0.03,K.now(),0.01)}}
  // physics, four substeps
  for(let sub=0;sub<4;sub++){
    for(const [a,b,L0] of SPR){const dx=g.px[b]-g.px[a],dy=g.py[b]-g.py[a];const d=Math.hypot(dx,dy)||1;const f=(d-L0)*0.07/d;const rvx=(g.vx[b]-g.vx[a]),rvy=(g.vy[b]-g.vy[a]);const dmp=(rvx*dx+rvy*dy)/d/d*0.02;g.vx[a]+=dx*(f+dmp);g.vy[a]+=dy*(f+dmp);g.vx[b]-=dx*(f+dmp);g.vy[b]-=dy*(f+dmp)}
    for(let j=0;j<NY;j++)for(let i=0;i<NX;i++){const k=j*NX+i;const [rx,ry]=rest(i,j);
      if(j===NY-1&&!g.drop){g.px[k]=rx+g.plate;g.py[k]=ry;g.vx[k]=g.pv/4;g.vy[k]=0;continue}
      // a weak pull toward the rest shape keeps it a pudding, gravity sags it a little
      const ka=g.drop?0:0.0035;g.vx[k]+=(rx+g.plate-g.px[k])*ka;g.vy[k]+=(ry-g.py[k])*ka+(g.drop?0.08:0.004);
      if(g.grab>=0){const gi=g.grab%NX,gj=Math.floor(g.grab/NX);const w=Math.exp(-((i-gi)**2+(j-gj)**2)/4);
        // the finger holds its point (within reach of the rest shape) and drags the neighbours along
        if(w>0.05){const [gx,gy]=rest(gi,gj);const dx=T.x-gx-g.plate,dy=T.y-gy;const dl=Math.hypot(dx,dy),mx=80;const sc=dl>mx?mx/dl:1;const tx=gx+g.plate+dx*sc,ty=gy+dy*sc;const kk=k===g.grab?0.3:0.05*w;g.vx[k]+=(tx-g.px[k])*kk*0.5;g.vy[k]+=(ty-g.py[k])*kk*0.5;g.vx[k]*=1-kk*0.5;g.vy[k]*=1-kk*0.5}}
      g.vx[k]*=0.9975;g.vy[k]*=0.9975;g.px[k]+=g.vx[k];g.py[k]+=g.vy[k];if(g.py[k]>BASE){g.py[k]=BASE;g.vy[k]*=-0.2;g.vx[k]*=0.8}}
    if(g.drop){let low=0;for(let i=0;i<NX;i++)low=Math.max(low,g.py[(NY-1)*NX+i]);if(low>=BASE-0.5){g.drop=0;if(K.live()){K.noise(0.3,0.08,K.now(),'lowpass',500,150,2);K.tone('sine',180,90,0.5,0.1,K.now(),0.005)}}}}
  // a boing each time the top swings back, as loud as the swing
  const tc=Math.floor(NX/2);const v=g.vx[tc];if(Math.sign(v)!==Math.sign(g.lastV)&&K.live()){const amp=Math.abs(g.px[tc]-PCX-g.plate);if(amp>3)K.tone('sine',200+amp*3,150+amp*2,0.18,Math.min(0.05,amp*0.003),K.now(),0.005)}g.lastV=v}
function sampleAt(g,u,v){const fi=u*(NX-1),fj=v*(NY-1);const i=Math.min(NX-2,Math.floor(fi)),j=Math.min(NY-2,Math.floor(fj));const a=fi-i,b=fj-j;const k=j*NX+i;
  const x=(g.px[k]*(1-a)+g.px[k+1]*a)*(1-b)+(g.px[k+NX]*(1-a)+g.px[k+NX+1]*a)*b,y=(g.py[k]*(1-a)+g.py[k+1]*a)*(1-b)+(g.py[k+NX]*(1-a)+g.py[k+NX+1]*a)*b;return[x,y]}
function draw(g){const t=g.t;em.fill(0);col.set(BG);
  // the plate: white ellipse with a rim, a pool of caramel, and the shadow of the pudding
  const PX=PCX+g.plate,PY=BASE+4;for(let y=-26;y<=26;y++)for(let x=-118;x<=118;x++){const e=(x/118)**2+(y/26)**2;if(e>1)continue;let c=e>0.8?mix(0xffffff,0xd8d8e0,(e-0.8)*5):mix(0xf4f4f8,0xe0e0e8,(y+26)/52);if(e>0.62&&e<0.66)c=0xc8c8d4;
      const ce=(x/86)**2+((y-1)/16)**2;if(ce<1){c=mix(0xb05a1a,0x6a2a08,ce*0.6+(y+16)/40);if(Math.abs(x+30)<14&&Math.abs(y+4)<3)c=mix(c,0xffd8a0,0.5)}
      col[(PY+y)*W+PX+x]=c}
  for(let x=-118;x<=118;x++){K.pxa(PX+x,PY+27,0x5a3a20,0.35)}
  // the caramel top: an ellipse riding on the top row, tilted with it
  const tl=[g.px[0],g.py[0]],tr=[g.px[NX-1],g.py[NX-1]];const tm=[g.px[Math.floor(NX/2)],g.py[Math.floor(NX/2)]];const cxT=(tl[0]+tr[0])/2,cyT=(tl[1]+tr[1])/2*0.5+tm[1]*0.5,rxT=Math.hypot(tr[0]-tl[0],tr[1]-tl[1])/2,ang=Math.atan2(tr[1]-tl[1],tr[0]-tl[0]),ryT=rxT*0.24;
  const ca=Math.cos(ang),sa=Math.sin(ang);for(let y=-ryT-rxT*Math.abs(sa)-2;y<=ryT+rxT*Math.abs(sa)+2;y++)for(let x=-rxT-2;x<=rxT+2;x++){const u=(x*ca+y*sa)/rxT,v=(-x*sa+y*ca)/ryT;const e=u*u+v*v;if(e>1)continue;let c=mix(0xa04a10,0x5a2004,clamp(e*0.7+v*0.2,0,1));if((u+0.35)**2/0.04+(v+0.35)**2/0.08<1)c=mix(c,0xffe0a8,0.7);if(e>0.85)c=mix(c,0x4a1802,0.5);K.px(cxT+x,cyT+y,c,0)}
  // the body: splat rest-space samples through the lattice
  const bites=g.bites;const SN=Math.round(PH*1.7);
  for(let sj=0;sj<=SN;sj++){const v=sj/SN;const w=lerp(WT,WB,Math.pow(v,1.6));const nu=Math.round(w*1.7);const ry=BASE-(1-v)*PH;
    for(let si=0;si<=nu;si++){const u=si/nu;const rx=PCX+(u-0.5)*w;const [X,Y]=sampleAt(g,u,v);
      let bite=0,bdx=0,bdy=0;for(const b of bites){if(Math.abs(rx-b.x)>b.r*1.1||Math.abs(ry-b.y)>b.r*1.1)continue;const ox=(rx-b.x)/b.r,oy=(ry-b.y)/b.r;const d=Math.hypot(ox,oy)*(1+0.07*Math.sin(Math.atan2(oy,ox)*3+b.r));if(d<1&&1-d>bite){bite=1-d;bdx=ox;bdy=oy}}
      if(bite>0&&(u<0.07||u>0.93||v<0.05))continue;
      // caramel runs down from the top in drips; custard below, warmer near the top
      const drip=0.1+0.06*Math.max(0,Math.sin(u*31+1.3))**3+0.12*Math.max(0,Math.sin(u*13.7+0.4))**8;let c;
      const cyl=Math.cos((u-0.36)*Math.PI*1.1);
      if(v<drip)c=mix(0x8a3a0a,0xc8641c,clamp(cyl,0,1));else{c=mix(0xf8d870,0xe8b040,v*0.6);c=mix(mul(c,0.72),c,clamp(cyl*0.9+0.2,0,1));if(v<drip+0.03)c=mix(c,0xa05a20,0.4)}
      // a glossy highlight stripe that bends with the jelly
      if(Math.abs(u-0.27)<0.03&&v>0.05&&v<0.92)c=mix(c,0xfffbe8,0.55);if(Math.abs(u-0.31)<0.015&&v>0.2&&v<0.8)c=mix(c,0xfffbe8,0.25);
      if(u<0.03||u>0.97)c=mul(c,0.85);if(v>0.96)c=mul(c,0.82);
      if(bite>0){// a scooped hollow: the far wall faces the light (lower right lit), the near wall falls into shade
        const lit=clamp(0.55+(bdx+bdy)*0.5,0,1);c=mix(0xc08a38,0xfff4c8,lit);c=mix(c,0xf0c060,bite*0.3);if(hash(Math.round(rx*2),Math.round(ry*2))>0.95)c=mul(c,0.82);if(bite<0.1)c=bdy<0?mix(c,0x9a6a28,0.55):mix(c,0xfffbe8,0.5)}
      K.px(X,Y,c,0);K.px(X+0.5,Y,c,0)}}
  // a cherry and a mint leaf riding the top
  const ch=[tm[0]+Math.sin(ang)*-2,cyT-ryT*0.2-7];K.line(ch[0],ch[1]-6,ch[0]+5,ch[1]-14,0x4a6a20);K.line(ch[0]+1,ch[1]-6,ch[0]+6,ch[1]-14,0x4a6a20);
  for(let y=-7;y<=7;y++)for(let x=-7;x<=7;x++){const e=(x*x+y*y)/49;if(e>1)continue;let c=mix(0xe0202a,0x6a0410,clamp(Math.hypot(x+3,y+3)/10,0,1));if((x+3)**2+(y+3)**2<4)c=0xffd8d8;K.px(ch[0]+x,ch[1]+y,c,0)}
  for(let k=0;k<9;k++)for(let w=-2;w<=2;w++){if(Math.abs(w)>2-k/5)continue;K.px(ch[0]+9+k,ch[1]-2-k*0.4+w,w<0?0x6ab840:0x3a8a28,0)}
  // the spoon
  if(g.spoon){const s=g.spoon;const k=s.t<14?s.t/14:1-(s.t-14)/36;const sx=lerp(W+40,s.x+10,Math.min(1,k*1.1)),sy=lerp(s.y-80,s.y,k)-(s.t>14?(s.t-14)*1.5:0);
    for(let l=0;l<70;l++){const x=sx+12+l*1.6,y=sy-8-l*0.8;K.disc(x,y,1.6,mix(0xe0e4ec,0x8a90a0,l/70),0)}
    for(let y=-7;y<=7;y++)for(let x=-12;x<=12;x++){if((x/12)**2+(y/7)**2>1)continue;K.px(sx+x,sy+y,mix(0xf4f6fa,0x7a8090,clamp((x+y+12)/24,0,1)),0)}
    if(s.t>14){for(let y=-5;y<=2;y++)for(let x=-9;x<=9;x++){if((x/9)**2+(y/5)**2>1)continue;K.px(sx+x,sy-3+y,y<-3?0xb05a14:mix(0xfff0b0,0xe8b040,(y+5)/8),0)}}}
  if(g.refill)K.text('Finished — one more!',240,60,0x8a4a2a,{size:12,align:'c'})}
function ai(g){return AIQ(g,(g,A)=>{const r=K.rnd();const tc=Math.floor(NX/2);
  if(r<0.4){const k=K.ri(0,NX*3);const x=g.px[k],y=g.py[k];const dx=K.rr(-50,50),dy=K.rr(-30,10);A.q.push([x,y,false,40],[x,y,true,4],[x+dx,y+dy,true,K.ri(30,50)],[x+dx,y+dy,false,K.ri(140,260)])}
  else if(r<0.6){const x=PCX+g.plate+90,y=BASE+12;A.q.push([x,y,false,40],[x,y,true,4]);let p=x;for(let k=0;k<4;k++){const tx=PCX+K.rr(-40,40)+90;A.q.push([tx,y,true,K.ri(6,12)])}A.q.push([PCX+90,y,true,20],[PCX+90,y,false,K.ri(180,280)])}
  else if(r<0.85&&!g.spoon&&!g.drop){const k=K.ri(NX,NX*(NY-2));const x=g.px[k],y=g.py[k];A.q.push([x,y,false,40],[x,y,true,3],[x,y,false,K.ri(90,160)])}
  else{const x=g.px[tc],y=g.py[tc]+10;A.q.push([x,y,false,40],[x,y,true,3],[x,y+3,true,6],[x,y+3,false,60])}})}
function info(g){return'The pudding... ate.'+g.eaten+' bites'}
return{init,tick,draw,ai,info};})();
GAMES.push({id:'pudding',name:'Pudding',ref:'Grab it, it’s shaking for half a day.',keys:'Squeeze the pudding: pull it long, bend it over, let it go.',thumbAt:120,
  init:PUD.init,tick:PUD.tick,draw:PUD.draw,ai:PUD.ai,info:PUD.info,
  opts:[{label:'One More',set:g=>{g.refill=1}}],
  about:['On the side of the coffee shop window, there’s a caramel pudding on the white plate. It’s a soluble piece: a dot with a spring, and the bottom row is held up by the plate.','If you hold it down anywhere, it’ll be long and crooked, and it’ll be twitched for a while after it’s done, and it’ll be stunned every time it comes back; it’ll be flipped on the right and left tow plate; and it’ll be lit up with a spoon to dig it up and leave a light cut. When it’s finished, it’ll fall down one more time, crush it softly on the plate and then pop it up again.'],
  tags:['Spring point flexible.','Pulling, bending, popping back.','Swing a little.','Take a sip of the spoon.','Eat and fall down another one.','Caramel goes down.']});



// ================= player: 60 Hz fixed step, hit-stop, keyboard / mouse / touch, attract-mode autoplay, bloom display =================
(function(){
const $=id=>document.getElementById(id);
const {W,H,S}=K;
const cv=$('cv'),ctx=cv.getContext('2d'),stage=$('stage');
const low=document.createElement('canvas');low.width=W;low.height=H;const lg=low.getContext('2d');
const half=document.createElement('canvas');half.width=W>>1;half.height=H>>1;const hg=half.getContext('2d');
const b1=document.createElement('canvas');b1.width=W;b1.height=H;const b1g=b1.getContext('2d');
const b2=document.createElement('canvas');b2.width=W>>1;b2.height=H>>1;const b2g=b2.getContext('2d');
const FILT=(()=>{try{const c=document.createElement('canvas');c.width=c.height=9;const g=c.getContext('2d');g.filter='blur(2px)';g.fillStyle='#fff';g.fillRect(4,4,1,1);return g.getImageData(1,4,1,1).data[3]>0}catch(e){return false}})();
const mips=[[120,68],[60,34],[30,17]].map(([w,h])=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c});
let skip=false,slow=false,avg=8,cur=0,G=null,paused=false,acc=0,last=performance.now(),visible=true,mode='auto',idle=0;
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
const keys=new Set(),pressed=new Set();
// mouse / touch: pointer position in game pixels; click = a press this step; stick = the floating joystick for touch play
const mouse={x:W/2,y:H/2,down:false,active:false,click:false,touch:false};
const stick={id:null,ox:0,oy:0,x:0,y:0};
function newGame(d){K.setSeed((Date.now()&0xffff)+cur*77);S.flash=0;S.fade=0;S.frame=0;S.bloomK=1;K.bedsOff();
  const g={t:0,stop:0,ts:1,d,auto:mode==='auto'};d.init(g);return g}
const TB={a:false,b:false,ap:false,bp:false};
function readPad(){const k=c=>keys.has(c);
  let x=(k('ArrowRight')||k('KeyD')?1:0)-(k('ArrowLeft')||k('KeyA')?1:0),y=(k('ArrowDown')||k('KeyS')?1:0)-(k('ArrowUp')||k('KeyW')?1:0);
  if(stick.id!=null){const m=Math.hypot(stick.x,stick.y);if(m>3){const s=Math.min(1,(m-3)/18);x=stick.x/m*s;y=stick.y/m*s}}
  const pad={x,y,
    up:pressed.has('ArrowUp')||pressed.has('KeyW'),down:pressed.has('ArrowDown')||pressed.has('KeyS'),left:pressed.has('ArrowLeft')||pressed.has('KeyA'),right:pressed.has('ArrowRight')||pressed.has('KeyD'),
    fire:k('KeyJ')||k('KeyZ')||k('Space')||TB.a,
    a:pressed.has('KeyJ')||pressed.has('KeyZ')||pressed.has('Space')||pressed.has('Enter')||TB.ap,
    b:pressed.has('KeyK')||pressed.has('KeyX')||pressed.has('Escape')||TB.bp,
    hl:k('ArrowLeft')||k('KeyA')||k('KeyZ')||k('ShiftLeft')||TB.a,hr:k('ArrowRight')||k('KeyD')||k('KeyJ')||k('Slash')||k('ShiftRight')||TB.b,hd:k('ArrowDown')||k('KeyS')||k('Space'),
    bh:k('KeyK')||k('KeyX')||TB.b,
    stick:stick.id!=null,
    mouse:mouse.active?{x:mouse.x,y:mouse.y,down:mouse.down,click:mouse.click,touch:mouse.touch}:null};
  pressed.clear();mouse.click=false;TB.ap=TB.bp=false;return pad}
const HAND=K.spr(['.kk.......','kwwk......','kwwk......','kwwkkk....','kwwkwwkk..','kwwkwwkwkk','kwwwwwwwwk','kwwwwwwwwk','.kwwwwwwk.','..kwwwwk..','..kwwwwk..'],{k:0x1a1418,w:0xf4ecdc});
const HANDD=K.spr(['..........','..........','.kk.......','kwwkkkkk..','kwwkwwkwkk','kwwwwwwwwk','kwwwwwwwwk','kwwwwwwwwk','.kwwwwwwk.','..kwwwwk..','..kwwwwk..'],{k:0x1a1418,w:0xf4ecdc});
function drawHand(){if(!G||G.d.noHand||G.thumb)return;let m=null;if(mode==='play'){if(mouse.active&&!mouse.touch)m={x:mouse.x,y:mouse.y,down:mouse.down}}else m=G._hand;if(!m)return;
  const s=m.down?HANDD:HAND;const st=G.d.handStyle;K.blit(s,Math.round(m.x)-2,Math.round(m.y)-(m.down?2:0))}
function step(){const d=G.d;
  if(G.stop>0){G.stop--;S.frame++;return}
  let pad;
  if(mode==='play'){pad=readPad();const any=pad.x||pad.y||pad.fire||pad.a||pad.b||(pad.mouse&&(pad.mouse.down||pad.mouse.click));if(!any)idle++;else idle=0;
    if(idle>60*40&&(!d.canAttract||d.canAttract(G))){setMode('auto');if(d.onAuto)d.onAuto(G)}}
  else{pressed.clear();mouse.click=false;pad=d.ai(G);G._hand=pad.mouse||null}
  d.tick(G,pad);G.t++;S.frame++;if(S.flash>0){S.flash*=0.86;if(S.flash<0.02)S.flash=0}}
function frame(){G.d.draw(G);drawHand();S.raw=false;K.present();lg.putImageData(S.img,0,0);
  ctx.imageSmoothingEnabled=false;ctx.globalCompositeOperation='source-over';ctx.globalAlpha=1;ctx.drawImage(low,0,0,cv.width,cv.height);
  hg.putImageData(S.bimg,0,0);ctx.globalCompositeOperation='lighter';ctx.imageSmoothingEnabled=true;
  if(FILT){b1g.clearRect(0,0,W,H);b1g.filter='blur(2px)';b1g.drawImage(half,0,0,W,H);b1g.filter='none';
    b2g.clearRect(0,0,W>>1,H>>1);b2g.filter='blur(7px)';b2g.drawImage(half,0,0);b2g.filter='none';
    ctx.globalAlpha=0.8;ctx.drawImage(b1,0,0,cv.width,cv.height);ctx.globalAlpha=0.9;ctx.drawImage(b2,0,0,cv.width,cv.height);ctx.globalAlpha=1}
  else{let src=half;const al=[0.6,0.7,0.8];mips.forEach((m,i)=>{const g=m.getContext('2d');g.imageSmoothingEnabled=true;g.clearRect(0,0,m.width,m.height);g.drawImage(src,0,0,m.width,m.height);src=m;ctx.globalAlpha=al[i];ctx.drawImage(m,0,0,cv.width,cv.height)});ctx.globalAlpha=1}
  ctx.globalCompositeOperation='source-over';syncInfo()}
function fit(){const aw=stage.clientWidth-2,ah=Math.max(200,innerHeight*0.74);let sc=Math.min(aw/W,ah/H);const dpr=devicePixelRatio||1;
  const css=sc>=2?Math.floor(sc*dpr)/dpr:Math.max(0.5,sc);const dev=Math.max(1,Math.min(4,Math.round(css*dpr)));if(cv.width!==W*dev){cv.width=W*dev;cv.height=H*dev}
  cv.style.width=Math.floor(W*css)+'px';cv.style.height=Math.floor(H*css)+'px'}
let infoLast='';function syncInfo(){const d=G.d;const s=(d.info?d.info(G):'')+(mode==='play'?'':'• Move yourself.');if(s!==infoLast){$('info').textContent=s;infoLast=s}}
// ---------------- controls ----------------
const rail=$('rail');
function seg(label,opts,get,set){const l=document.createElement('span');l.className='lab';l.textContent=label;const s=document.createElement('div');s.className='seg';
  for(const[v,t]of opts){const b=document.createElement('button');b.type='button';b.textContent=t;b.onclick=()=>{set(v);sync()};b.dataset.v=v;s.appendChild(b)}
  const sync=()=>{for(const b of s.children)b.classList.toggle('on',String(b.dataset.v)===String(get()))};rail.append(l,s);sync();return sync}
const btn=(t,fn)=>{const b=document.createElement('button');b.type='button';b.className='btn';b.textContent=t;b.onclick=fn;rail.appendChild(b);return b};
const syncMode=seg('',[['play','Play'],['auto','Auto']],()=>mode,v=>{wake();setMode(v);cv.focus()});
const playB=btn('Pause',()=>setPaused(!paused));
btn('Restart',()=>{G=newGame(GAMES[cur]);frame();cv.focus()});
let sndUser=false;
const sndB=btn('Sound On',()=>{K.sndInit();sndUser=true;K.SND.on=!K.SND.on;syncSnd();if(K.SND.ctx&&K.SND.ctx.state==='suspended')K.SND.ctx.resume();if(!K.SND.on)K.bedsOff()});
function syncSnd(){const on=K.SND.on||!sndUser;sndB.textContent=on?'Sound On':'Sound Off';sndB.classList.toggle('on',on)}
// sound comes on with the first key or touch (browsers need a gesture), unless the player turned it off
function wake(){if(sndUser)return;K.sndInit();if(K.SND.ctx){K.SND.on=true;if(K.SND.ctx.state==='suspended')K.SND.ctx.resume()}syncSnd()}
const optBox=document.createElement('span');optBox.className='opts';rail.appendChild(optBox);
function buildOpts(){optBox.innerHTML='';const d=GAMES[cur];for(const o of d.opts||[]){const b=document.createElement('button');b.type='button';b.className='btn';b.onclick=()=>{wake();o.set(G);syncOpts();cv.focus()};b._o=o;optBox.appendChild(b)}syncOpts()}
function syncOpts(){for(const b of optBox.children){const o=b._o;const v=o.get?o.get(G):null;b.textContent=typeof o.label==='function'?o.label(G):o.label;b.classList.toggle('on',!!v)}}
setInterval(()=>{if(G)syncOpts()},500);
const info=document.createElement('span');info.id='info';rail.appendChild(info);
function setMode(m){mode=m;idle=0;syncMode();$('hint').textContent=m==='play'?(GAMES[cur].keys||''):'It moves on its own — place a hand or cursor on the canvas to take over.';if(G)G.auto=m==='auto';touchUI()}
function setPaused(p){paused=p;playB.textContent=p?'Resume':'Pause'}
addEventListener('keydown',e=>{if(e.target.tagName==='INPUT')return;const gameKey=/^(Arrow|Key[WASDJKZX]|Space|Enter|Escape)/.test(e.code);
  if(e.code==='KeyP'){setPaused(!paused);return}
  if(gameKey&&(e.code==='Space'||e.code==='Enter')&&document.activeElement&&document.activeElement.tagName==='BUTTON')return;
  if(gameKey){wake();if(paused)setPaused(false);if(mode!=='play'){setMode('play')}if(!keys.has(e.code))pressed.add(e.code);keys.add(e.code);e.preventDefault()}});
addEventListener('keyup',e=>keys.delete(e.code));
addEventListener('blur',()=>{keys.clear();if(mode==='play'&&G&&G.d.onBlur)G.d.onBlur(G)});
function cpos(e){const r=cv.getBoundingClientRect();return[(e.clientX-r.left)/r.width*W,(e.clientY-r.top)/r.height*H]}
const coarse=matchMedia('(pointer: coarse)').matches;
let hov=0;cv.addEventListener('pointermove',e=>{const p=cpos(e);if(e.pointerId===stick.id){stick.x=p[0]-stick.ox;stick.y=p[1]-stick.oy}if(mode!=='play'){if(e.pointerType==='mouse'&&GAMES[cur].hover&&++hov>40){hov=0;setMode('play')}else return}mouse.x=p[0];mouse.y=p[1];mouse.active=true;mouse.touch=e.pointerType!=='mouse'});
cv.addEventListener('pointerdown',e=>{cv.focus();wake();const p=cpos(e);e.preventDefault();
  if(mode!=='play'){setMode('play')}
  // touch on a stick game: a touch anywhere starts a floating joystick; the game may also read it as a tap
  if(e.pointerType!=='mouse'&&G.d.touch==='stick'){stick.id=e.pointerId;stick.ox=p[0];stick.oy=p[1];stick.x=stick.y=0}
  try{cv.setPointerCapture(e.pointerId)}catch(_){}
  mouse.x=p[0];mouse.y=p[1];mouse.active=true;mouse.down=true;mouse.click=true;mouse.touch=e.pointerType!=='mouse'});
addEventListener('pointerup',e=>{if(e.pointerId===stick.id){stick.id=null;stick.x=stick.y=0}mouse.down=false});
addEventListener('pointercancel',e=>{if(e.pointerId===stick.id){stick.id=null;stick.x=stick.y=0}mouse.down=false});
cv.addEventListener('pointerleave',e=>{if(e.pointerType==='mouse')mouse.active=false});
// touch buttons (A / B) for games that want them
const tb=$('tbtn');
function tbtn(lbl,k){const b=document.createElement('button');b.type='button';b.textContent=lbl;
  b.addEventListener('pointerdown',e=>{e.preventDefault();wake();if(mode!=='play'){setMode('play')}TB[k]=true;TB[k+'p']=true});
  const up=()=>{TB[k]=false};b.addEventListener('pointerup',up);b.addEventListener('pointercancel',up);b.addEventListener('pointerleave',up);tb.appendChild(b);return b}
const tA=tbtn('A','a'),tB=tbtn('B','b');
function touchUI(){const d=GAMES[cur];const show=coarse&&d.tbtn&&mode==='play';tb.style.display=show?'flex':'none';if(show){tA.textContent=d.tbtn[0];tB.textContent=d.tbtn[1]||'B';tB.style.display=d.tbtn[1]?'':'none'}}
// ---------------- cartridges ----------------
const carts=$('carts');
function select(i){cur=i;const d=GAMES[i];mode='auto';G=newGame(d);$('nm').textContent=d.name;$('about').innerHTML=d.about.map(p=>'<p>'+p+'</p>').join('');$('tags').innerHTML=d.tags.map(t=>'<li>'+t+'</li>').join('');
  for(const[k,c]of [...carts.children].entries())c.classList.toggle('on',k===i);buildOpts();setMode(mode);try{history.replaceState(null,'','#'+d.id)}catch(e){}frame()}
GAMES.forEach((d,i)=>{const b=document.createElement('button');b.type='button';b.className='cart';const c=document.createElement('canvas');c.width=W;c.height=H;
  const nm=document.createElement('span');nm.className='nm';nm.textContent=d.name;const rf=document.createElement('span');rf.className='ref';rf.textContent=d.ref;b.append(c,nm,rf);
  b.onclick=()=>{select(i);stage.scrollIntoView({block:'nearest',behavior:'smooth'})};carts.appendChild(b);d._thumb=c});
// thumbnails are simulated one per task after the page is up, so it opens at once; the game being played just lends its live frame
function thumb(d){const keep=[cur,G];cur=GAMES.indexOf(d);G=newGame(d);G.auto=true;G.thumb=true;for(let k=0;k<(d.thumbAt||300);k++){const pad=d.ai(G);if(G.stop>0)G.stop--;else{d.tick(G,pad);G.t++}S.frame++;if(d.thumbUntil&&d.thumbUntil(G))break}d.draw(G);S.raw=false;K.present();
  const g=d._thumb.getContext('2d');g.putImageData(S.img,0,0);cur=keep[0];G=keep[1]}
function thumbs(){const q=GAMES.slice();const one=()=>{const d=q.shift();if(!d)return;thumb(d);setTimeout(one,30)};setTimeout(one,200)}
new ResizeObserver(()=>{fit();if(G)frame()}).observe(stage);
new IntersectionObserver(es=>{visible=es[0].isIntersecting}).observe(stage);
document.addEventListener('visibilitychange',()=>{if(document.hidden&&mode==='play'&&G&&G.d.onBlur)G.d.onBlur(G)});
const start=Math.max(0,GAMES.findIndex(d=>'#'+d.id===location.hash));
fit();select(start);thumbs();if(reduce)setPaused(true);syncSnd();
function loop(now){const dt=Math.min(0.1,(now-last)/1000);last=now;
  if(!paused&&visible){acc+=dt*60*(G.ts||1);let n=0;while(acc>=1&&n<5){step();acc-=1;n++}skip=!skip;if(n&&(!slow||!skip)){const t0=performance.now();frame();const ft=performance.now()-t0;avg=avg*0.95+ft*0.05;slow=avg>14}}
  requestAnimationFrame(loop)}
requestAnimationFrame(loop);
window.__TT={step:()=>step(),frame,select,get G(){return G},setMode:m=>{setMode(m);G=newGame(GAMES[cur])},press:c=>{pressed.add(c)},hold:(c,on)=>{on?keys.add(c):keys.delete(c)},mouse};
})();
