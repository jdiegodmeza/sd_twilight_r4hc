import {PNG} from 'pngjs'; import fs from 'fs'; import {readBmp4} from './bmp4.mjs'
const T=process.argv[2], out=process.argv[3], S=2
const rd=f=>PNG.sync.read(fs.readFileSync(f))
const top=rd(T+'/background/top.png'), bot=rd(T+'/background/bottom_bubble.png')
const W=256,H=192*2+8, m=new PNG({width:W*S,height:H*S})
const put=(x,y,r,g,b)=>{for(let j=0;j<S;j++)for(let i=0;i<S;i++){const o=((y*S+j)*W*S+x*S+i)*4;m.data[o]=r;m.data[o+1]=g;m.data[o+2]=b;m.data[o+3]=255}}
for(let y=0;y<H;y++)for(let x=0;x<W;x++)put(x,y,20,20,20)
const blit=(p,ox,oy)=>{for(let y=0;y<p.height;y++)for(let x=0;x<p.width;x++){const i=(y*p.width+x)*4;if(p.data[i+3]<128)continue;put(ox+x,oy+y,p.data[i],p.data[i+1],p.data[i+2])}}
const grf=(n,sx,sy,w,h,ox,oy,flip=false)=>{const b=readBmp4(T+'/grf/'+n+'.bmp');for(let y=0;y<h;y++)for(let x=0;x<w;x++){const c=b.px[(sy+y)*b.w+sx+(flip?w-1-x:x)];if(c)put(ox+x,oy+y,...b.pal[c])}}
blit(top,0,0); const B=200
blit(bot,0,B)
for(const [n,y] of [['Lshoulder',172],['Rshoulder',172]]) blit(rd(T+'/ui/'+n+'.png'),n[0]==='L'?0:178,y)
blit(rd(T+'/battery/battery3.png'),235,5); blit(rd(T+'/volume/volume3.png'),4,5)
for(const k of [-2,-1,0,1,2]) grf('box',0,0,64,64,96+k*72,B+92)
grf('start_border',0,0,32,80,96,B+81); grf('start_border',0,0,32,80,128,B+81,true)
grf('start_text',0,16,64,16,96,B+143)
grf('bubble',0,0,11,8,122,B+80)
grf('button_arrow',0,0,32,32,0,B+168); grf('button_arrow',0,0,32,32,224,B+168,true)
grf('scroll_window',0,0,32,32,112,B+170)
fs.writeFileSync(out,PNG.sync.write(m))
