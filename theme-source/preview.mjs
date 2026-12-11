import {PNG} from 'pngjs'; import fs from 'fs'; import {readBmp4} from './bmp4.mjs'
const [dir,out,...names]=process.argv.slice(2); const S=2
const imgs=names.map(n=>({n,...readBmp4(dir+'/'+n+'.bmp')}))
const W=imgs.reduce((a,i)=>a+i.w*S+8,8),H=Math.max(...imgs.map(i=>i.h*S))+16
const p=new PNG({width:W,height:H});p.data.fill(0);for(let i=0;i<W*H;i++){p.data[i*4]=60;p.data[i*4+1]=120;p.data[i*4+2]=60;p.data[i*4+3]=255}
let ox=8;for(const im of imgs){for(let y=0;y<im.h*S;y++)for(let x=0;x<im.w*S;x++){const c=im.px[(y/S|0)*im.w+(x/S|0)];if(c===0)continue;const [r,g,b]=im.pal[c];const o=((y+8)*W+ox+x)*4;p.data[o]=r;p.data[o+1]=g;p.data[o+2]=b}ox+=im.w*S+8}
fs.writeFileSync(out,PNG.sync.write(p))
