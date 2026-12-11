import fs from 'fs'
export function readBmp4(f){const b=fs.readFileSync(f);const off=b.readUInt32LE(10),hs=b.readUInt32LE(14),w=b.readInt32LE(18),h=b.readInt32LE(22);const nc=b.readUInt32LE(46)||16;const pal=[];for(let i=0;i<16;i++){const o=14+hs+i*4;pal.push(i<nc?[b[o+2],b[o+1],b[o]]:[0,0,0])}
 const ah=Math.abs(h),stride=Math.ceil(w/2/4)*4,px=new Uint8Array(w*ah);for(let y=0;y<ah;y++){const sy=h>0?ah-1-y:y;for(let x=0;x<w;x++){const v=b[off+sy*stride+(x>>1)];px[y*w+x]=x&1?v&15:v>>4}}return {buf:b,w,h:ah,pal,px,hs,nc}}
export function writePal(src,dst,pal){const b=Buffer.from(src.buf);for(let i=0;i<Math.min(16,src.nc);i++){const o=14+src.hs+i*4;b[o+2]=pal[i][0];b[o+1]=pal[i][1];b[o]=pal[i][2]}fs.writeFileSync(dst,b)}
