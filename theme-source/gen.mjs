// Generates the "Nocturne" DSi-style theme for TWiLight Menu++
import {PNG} from 'pngjs'; import fs from 'fs'; import path from 'path'
import {readBmp4, writePal} from './bmp4.mjs'

const [BASE, OUT] = process.argv.slice(2)   // BASE = example dark theme dir, OUT = target theme dir

// ---------- palette ----------
const hex = h => [parseInt(h.slice(1,3),16), parseInt(h.slice(3,5),16), parseInt(h.slice(5,7),16)]
const C = {
  // Emerald palette (key names kept from the first version: indigo = primary, violet = mid, teal = end accent)
  bgTop: hex('#111A16'), bgBot: hex('#0A0F0D'),
  surface: hex('#15211C'), raised: hex('#1C2B25'), border: hex('#2A3D35'), borderHi: hex('#3E5A4E'),
  text: hex('#E8F3EE'), muted: hex('#9BB3A8'), dim: hex('#5A7268'),
  indigo: hex('#34D399'), violet: hex('#4ADE80'), teal: hex('#A3E635'), red: hex('#FF6B6B'),
  purple: hex('#A78BFA'),
}

// ---------- canvas ----------
class Canvas {
  constructor(w,h){ this.w=w; this.h=h; this.d=new Float32Array(w*h*4) }
  px(x,y){ return (y*this.w+x)*4 }
  blend(x,y,c,a){ if(x<0||y<0||x>=this.w||y>=this.h||a<=0) return; const i=this.px(x,y), d=this.d
    const sa=Math.min(1,a), da=d[i+3], oa=sa+da*(1-sa); if(oa<=0) return
    for(let k=0;k<3;k++) d[i+k]=(c[k]*sa+d[i+k]*da*(1-sa))/oa; d[i+3]=oa }
  vgrad(c1,c2){ for(let y=0;y<this.h;y++){ const t=y/(this.h-1); const c=c1.map((v,k)=>v+(c2[k]-v)*t); for(let x=0;x<this.w;x++) this.blend(x,y,c,1) } }
  glow(cx,cy,r,c,a){ for(let y=0;y<this.h;y++) for(let x=0;x<this.w;x++){ const d=Math.hypot(x-cx,y-cy)/r; if(d<1) this.blend(x,y,c,a*Math.pow(1-d,2.2)) } }
  // anti-aliased rounded rectangle via signed distance
  rrect(x0,y0,x1,y1,r,c,a=1){ for(let y=Math.floor(y0)-1;y<=Math.ceil(y1)+1;y++) for(let x=Math.floor(x0)-1;x<=Math.ceil(x1)+1;x++){
      const px=x+0.5, py=y+0.5, qx=Math.max(Math.abs(px-(x0+x1)/2)-((x1-x0)/2-r),0), qy=Math.max(Math.abs(py-(y0+y1)/2)-((y1-y0)/2-r),0)
      const sd=Math.hypot(qx,qy)-r + Math.min(Math.max(Math.abs(px-(x0+x1)/2)-((x1-x0)/2-r),Math.abs(py-(y0+y1)/2)-((y1-y0)/2-r)),0)
      const cov=Math.max(0,Math.min(1,0.5-sd)); if(cov>0) this.blend(x,y,typeof c==='function'?c(x,y):c,a*cov) } }
  // rounded rect outline = outer minus inner, drawn as ring
  rring(x0,y0,x1,y1,r,w,c,a=1){ const tmp=new Canvas(this.w,this.h); tmp.rrect(x0,y0,x1,y1,r,[1,1,1]); const inner=new Canvas(this.w,this.h); inner.rrect(x0+w,y0+w,x1-w,y1-w,Math.max(0,r-w),[1,1,1])
    for(let y=0;y<this.h;y++) for(let x=0;x<this.w;x++){ const i=this.px(x,y); const cov=tmp.d[i+3]*(1-inner.d[i+3]); if(cov>0) this.blend(x,y,typeof c==='function'?c(x,y):c,a*cov) } }
  tri(ax,ay,bx,by,cx,cy,c,a=1){ const S=4; for(let y=Math.floor(Math.min(ay,by,cy));y<=Math.ceil(Math.max(ay,by,cy));y++) for(let x=Math.floor(Math.min(ax,bx,cx));x<=Math.ceil(Math.max(ax,bx,cx));x++){
      let n=0; for(let sy=0;sy<S;sy++) for(let sx=0;sx<S;sx++){ const px=x+(sx+.5)/S, py=y+(sy+.5)/S
        const e=(x1,y1,x2,y2)=>(x2-x1)*(py-y1)-(y2-y1)*(px-x1); const s1=e(ax,ay,bx,by), s2=e(bx,by,cx,cy), s3=e(cx,cy,ax,ay)
        if((s1>=0&&s2>=0&&s3>=0)||(s1<=0&&s2<=0&&s3<=0)) n++ } if(n) this.blend(x,y,c,a*n/(S*S)) } }
  ring(cx,cy,r,w,c,a){ for(let y=0;y<this.h;y++) for(let x=0;x<this.w;x++){ const d=Math.abs(Math.hypot(x+.5-cx,y+.5-cy)-r); const cov=Math.max(0,Math.min(1,w/2+0.5-d)); if(cov>0) this.blend(x,y,c,a*cov) } }
  rect(x0,y0,x1,y1,c,a=1){ for(let y=y0;y<y1;y++) for(let x=x0;x<x1;x++) this.blend(x,y,c,a) }
  dots(step,c,a,y0=0,y1=this.h){ for(let y=y0+step/2|0;y<y1;y+=step) for(let x=step/2|0;x<this.w;x+=step) this.blend(x,y,c,a) }
  crop(x,y,w,h){ const o=new Canvas(w,h); for(let j=0;j<h;j++) for(let i=0;i<w;i++){ const s=this.px(x+i,y+j), t=o.px(i,j); for(let k=0;k<4;k++) o.d[t+k]=this.d[s+k] } return o }
  clone(){ const o=new Canvas(this.w,this.h); o.d.set(this.d); return o }
  // save with 4x4 Bayer dithering down to the DS's 5 bits per channel; alpha is binary
  save(f, mask=null){ const B=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5]; const p=new PNG({width:this.w,height:this.h})
    for(let y=0;y<this.h;y++) for(let x=0;x<this.w;x++){ const i=this.px(x,y); const t=(B[(y&3)*4+(x&3)]+0.5)/16-0.5
      for(let k=0;k<3;k++){ let v=this.d[i+k]/8 + t; v=Math.max(0,Math.min(31,Math.round(v))); p.data[i+k]=(v<<3)|(v>>2) }
      const opaque = mask ? mask(x,y) : true; p.data[i+3]= opaque ? 255 : 0 }
    fs.mkdirSync(path.dirname(f),{recursive:true}); fs.writeFileSync(f,PNG.sync.write(p)) }
}
const mix=(a,b,t)=>a.map((v,k)=>v+(b[k]-v)*t)
const accentAt = t => t<0.5 ? mix(C.indigo,C.violet,t*2) : mix(C.violet,C.teal,(t-0.5)*2)

// ---------- tiny pixel font for shoulder key caps ----------
const GLYPH = { L:['10000','10000','10000','10000','10000','10000','11111'], R:['11110','10001','10001','11110','10100','10010','10001'] }
function glyph(cv,ch,x,y,c,a=1){ GLYPH[ch].forEach((row,j)=>[...row].forEach((b,i)=>{ if(b==='1') cv.blend(x+i,y+j,c,a) })) }

// ---------- backgrounds ----------
function baseTop(){ const c=new Canvas(256,192); c.vgrad(C.bgTop,C.bgBot)
  c.glow(232,-20,150,C.indigo,0.30); c.glow(10,210,140,C.teal,0.16); c.glow(150,110,90,C.violet,0.07)
  c.dots(8,[255,255,255],0.035,22,170)
  // centre ornament: two thin concentric rings
  c.ring(128,96,52,1.2,C.borderHi,0.35); c.ring(128,96,40,1,C.indigo,0.25)
  c.rrect(108,92,148,100,4,C.border,0.0)
  // status bar
  c.rect(0,0,256,21,[255,255,255],0.035); c.rect(0,21,256,22,[255,255,255],0.07)
  return c }
function baseBottom(){ const c=new Canvas(256,192); c.vgrad(C.bgTop,C.bgBot)
  c.glow(250,190,160,C.indigo,0.18); c.glow(0,0,130,C.teal,0.10)
  c.dots(8,[255,255,255],0.03,0,168)
  // scrollbar dock
  c.rect(0,170,256,192,C.surface,0.92); c.rect(0,170,256,171,C.border,1); c.rect(0,171,256,172,[255,255,255],0.04)
  return c }
function bubble(c){
  // card with shadow, border and accent top edge; tip points down to the selected icon
  c.rrect(5,6,251,77,9,[0,0,0],0.35)
  c.rrect(4,4,251,75,9,C.surface,0.97)
  c.rring(4,4,251,75,9,1,C.border,1)
  c.rect(14,5,242,7,[0,0,0],0); for(let x=12;x<244;x++){ const t=(x-12)/232; c.blend(x,5,accentAt(t),0.95); c.blend(x,6,accentAt(t),0.35) }
  c.tri(121.5,74.5,133.5,74.5,127.5,82,C.surface,0.97)
  c.tri(120.5,74.5,121.5,74.5,127.5,82.5,C.border,0.9); c.tri(133.5,74.5,134.5,74.5,127.5,82.5,C.border,0.9)
  return c }

const top=baseTop(), bottom=baseBottom(), bub=bubble(baseBottom())
top.save(`${OUT}/background/top.png`); top.save(`${OUT}/background/top_photo.png`)
bottom.save(`${OUT}/background/bottom.png`); bottom.save(`${OUT}/background/bottom_macro.png`)
const moving=baseBottom(); moving.rect(0,0,256,170,C.indigo,0.05); moving.save(`${OUT}/background/bottom_moving.png`); moving.save(`${OUT}/background/bottom_moving_macro.png`)
bub.save(`${OUT}/background/bottom_bubble.png`); bub.save(`${OUT}/background/bottom_bubble_macro.png`)
// DS Classic (quick) menu backgrounds
const qtop=baseTop(); qtop.save(`${OUT}/quickmenu/topbg.png`); qtop.save(`${OUT}/quickmenu/phat_topbg.png`)
const qb=new Canvas(256,192); qb.vgrad(C.bgTop,C.bgBot); qb.glow(250,190,160,C.indigo,0.18); qb.glow(0,0,130,C.teal,0.10); qb.dots(8,[255,255,255],0.03); qb.save(`${OUT}/quickmenu/bottombg.png`)

// ---------- sprites composited on the real background, then cut out ----------
function sprite(bg,x,y,w,h,draw,file){ const layer=new Canvas(w,h); draw(layer); const out=bg.crop(x,y,w,h)
  for(let j=0;j<h;j++) for(let i=0;i<w;i++){ const s=layer.px(i,j); if(layer.d[s+3]>0) out.blend(i,j,[layer.d[s],layer.d[s+1],layer.d[s+2]],layer.d[s+3]) }
  out.save(file,(i,j)=>layer.d[layer.px(i,j)+3]>0.02) }

// shoulders (78x20) at top-screen y=172
for(const side of ['L','R']) for(const grey of [false,true]) for(const photo of [false,true]){
  const x = side==='L'?0:178
  sprite(top,x,172,78,20,cv=>{
    const fill = grey?C.surface:C.raised, edge = grey?C.border:C.borderHi
    if(side==='L'){ cv.rrect(-12,2,77,19,8.5,fill,0.95); cv.rring(-12,2,77,19,8.5,1,edge,1); cv.rrect(3,5,15,16,3,grey?C.border:C.indigo,grey?0.8:1); glyph(cv,'L',7,7,grey?C.dim:C.bgBot) }
    else         { cv.rrect(0,2,89,19,8.5,fill,0.95); cv.rring(0,2,89,19,8.5,1,edge,1); cv.rrect(63,5,75,16,3,grey?C.border:C.indigo,grey?0.8:1); glyph(cv,'R',67,7,grey?C.dim:C.bgBot) }
  }, `${OUT}/ui/${side}shoulder${photo?'_photo':''}${grey?'_greyed':''}.png`) }

// battery (18x11) at (235,5)
const batt=(level,col,file,{blank=false,bolt=false}={})=>sprite(top,235,5,18,11,cv=>{
  cv.rring(0.5,1,15.5,10,2.5,1,C.muted,1); cv.rect(16,4,17,7,C.muted,1)
  if(!blank){ const bars=Math.round(level); for(let b=0;b<bars;b++) cv.rect(2+b*3,3,4+b*3,8,col,1) }
  if(bolt){ cv.tri(9,2,5,6.5,8.5,6.5,C.bgTop,1); cv.tri(7.5,5.5,11,5.5,7,9.5,C.bgTop,1); cv.tri(9,2.3,5.6,6.2,8.6,6.2,[255,255,255],1); cv.tri(7.6,5.6,10.4,5.6,7.2,9,[255,255,255],1) }
}, `${OUT}/battery/${file}.png`)
batt(0,C.red,'battery0',{blank:true}); batt(1,C.red,'battery1'); batt(1,C.purple,'battery1purple')
batt(2,C.text,'battery2'); batt(2,C.purple,'battery2purple'); batt(3,C.text,'battery3'); batt(3,C.purple,'battery3purple')
batt(4,C.text,'battery4'); batt(4,C.purple,'battery4purple'); batt(4,C.text,'batteryfull'); batt(4,C.text,'batteryfullDS')
batt(1,C.red,'batterylow'); batt(4,C.teal,'batterycharge',{bolt:true}); batt(4,C.teal,'batterychargeblink')

// volume (18x12) at (4,5)
for(let v=0;v<=4;v++) sprite(top,4,5,18,12,cv=>{
  cv.rect(1,4,4,8,C.muted,1); cv.tri(3,4,8,0.5,8,11.5,C.muted,1); cv.tri(3,8,8,11.5,3,4,C.muted,1)
  if(v===0){ for(let k=0;k<4;k++){ cv.blend(11+k,4+k,C.red,1); cv.blend(14-k,4+k,C.red,1) } }
  for(let k=1;k<v;k++){ const r=2.5+k*2.6; for(let a=-0.9;a<=0.9;a+=0.05){ cv.blend(Math.round(7+r*Math.cos(a)),Math.round(6+r*Math.sin(a)),k===3?C.indigo:C.text,0.9) } }
}, `${OUT}/volume/volume${v}.png`)

// ---------- recolour paletted sprites (grf) by gradient-mapping their luminance ----------
const lum=c=>0.2126*c[0]+0.7152*c[1]+0.0722*c[2]
const ramp=(stops)=>t=>{ t=Math.max(0,Math.min(1,t)); const n=stops.length-1, i=Math.min(n-1,Math.floor(t*n)); return mix(stops[i],stops[i+1],t*n-i).map(Math.round) }
const SLATE   = ramp([hex('#060A08'),hex('#111A16'),hex('#1A2721'),hex('#26372F'),hex('#3E5A4E')])
const SLATE_L = ramp([hex('#0A0F0D'),hex('#25362E'),hex('#62806F'),hex('#C5DACF')])
const ACCENT  = ramp([hex('#0B2A1E'),hex('#137A55'),C.indigo,C.violet,hex('#D4F5A0'),hex('#FFFFFF')])
const CARD_INV= ramp([C.borderHi,C.border,C.surface,C.surface])
function recolor(name, rampFn){ const f=`${BASE}/grf/${name}.bmp`; if(!fs.existsSync(f)) return; const b=readBmp4(f)
  const used=new Set(b.px); const ls=[...used].filter(i=>i>0).map(i=>lum(b.pal[i])); const lo=Math.min(...ls), hi=Math.max(...ls)
  const pal=b.pal.map((c,i)=> i===0 ? c : rampFn(hi>lo ? (lum(c)-lo)/(hi-lo) : 0.5))
  fs.mkdirSync(`${OUT}/grf`,{recursive:true}); writePal(b,`${OUT}/grf/${name}.bmp`,pal) }
for(const n of ['box','brace','cornerbutton','icon_settings','icon_unk']) recolor(n,SLATE)
for(const n of ['folder','small_cart','bips']) recolor(n,SLATE_L)
for(const n of ['button_arrow','start_border','start_text','moving_arrow','launch_dot','progress']) recolor(n,ACCENT)
recolor('scroll_window',ramp([C.surface,hex('#1D4A37'),hex('#2BA676'),C.indigo]))
recolor('dialogbox',ramp([hex('#0C1310'),C.surface,C.raised,C.borderHi]))
recolor('bubble',CARD_INV)
// copy the remaining (console icons etc.) unchanged
for(const f of fs.readdirSync(`${BASE}/grf`)) if(!fs.existsSync(`${OUT}/grf/${f}`)) fs.copyFileSync(`${BASE}/grf/${f}`,`${OUT}/grf/${f}`)

// ---------- theme.ini ----------
const bgr=c=>'0x'+(0x8000|((c[2]>>3)<<10)|((c[1]>>3)<<5)|(c[0]>>3)).toString(16).toUpperCase()
const fp=(name,main,bgc)=>[1,2,3,4].map(k=>`${name}${k}\t= ${k===1?'0x0000':bgr(mix(main,bgc,[0,0,0,0][k-1]))}`).join('\n')
const ini=`[THEME]
StartBorderRenderY	= 81
StartBorderSpriteW	= 32
StartBorderSpriteH	= 80
StartTextRenderY	= 143

BubbleTipRenderY	= 80
BubbleTipRenderX	= 122
BubbleTipSpriteW	= 11
BubbleTipSpriteH	= 8

TitleboxRenderY		= 85
TitleboxMaxLines	= 4
TitleboxTextY		= 30
TitleboxTextW		= 230
TitleboxTextLarge	= 1

VolumeRenderX		= 4
VolumeRenderY		= 5
ShoulderLRenderY	= 172
ShoulderLRenderX	= 0
ShoulderLTextY		= 176
ShoulderLTextX		= 21
ShoulderLTextAlign	= 1
ShoulderRRenderY	= 172
ShoulderRRenderX	= 178
ShoulderRTextY		= 176
ShoulderRTextX		= 236
ShoulderRTextAlign	= -1
BatteryRenderY		= 5
BatteryRenderX		= 235

${fp('FontPalette',C.text,C.surface)}
${fp('FontPaletteDisabled',C.muted,C.surface)}
${fp('FontPaletteOverlay',C.text,C.bgTop)}
${fp('FontPaletteDateTime',C.text,C.bgTop)}
${fp('FontPaletteTitlebox',C.text,C.surface)}
${fp('FontPaletteDialog',C.text,C.surface)}
${fp('FontPaletteUsername',C.text,C.bgTop)}

BipsUserPalette		= 0
BoxUserPalette		= 0
BraceUserPalette	= 0
BubbleUserPalette	= 0
ButtonArrowUserPalette	= 0
CornerButtonUserPalette	= 0
DialogBoxUserPalette	= 0
FolderUserPalette	= 0
LaunchDotsUserPalette	= 0
MovingArrowUserPalette	= 0
ProgressUserPalette	= 0
ScrollWindowUserPalette	= 0
SmallCartUserPalette	= 0
StartBorderUserPalette	= 0
StartTextUserPalette	= 0
UsernameUserPalette	= 0
UsernameEdgeAlpha	= 0
ProgressBarUserPalette	= 0
ProgressBarColor	= ${bgr(C.indigo)}
PurpleBatteryAvailable	= 1
UseAlphaBlend		= 0
DarkLoading		= 1
RenderPhoto		= 0

[MACRO]
TitleboxTextY	= 38
TitleboxTextW	= 224
`
fs.writeFileSync(`${OUT}/theme.ini`, ini.replace(/\n/g,'\r\n'))
console.log('theme written to', OUT)
