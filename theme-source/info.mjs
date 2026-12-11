import {PNG} from 'pngjs'; import fs from 'fs'; import path from 'path'
const dir=process.argv[2]
const walk=d=>fs.readdirSync(d,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(path.join(d,e.name)):[path.join(d,e.name)])
for(const f of walk(dir).sort()){
  const b=fs.readFileSync(f)
  if(f.endsWith('.png')){const p=PNG.sync.read(b);let tr=0;for(let i=3;i<p.data.length;i+=4)if(p.data[i]<255)tr++;console.log(path.relative(dir,f),p.width+'x'+p.height,'transparentPx='+tr)}
  else if(f.endsWith('.bmp')){const w=b.readInt32LE(18),h=b.readInt32LE(22),bpp=b.readUInt16LE(28),nc=b.readUInt32LE(46);const pal=[];for(let i=0;i<Math.min(nc||16,16);i++){const o=14+b.readUInt32LE(14)+i*4;pal.push(b.slice(o,o+3).reverse().toString('hex'))}console.log(path.relative(dir,f),w+'x'+h,bpp+'bpp','pal:',pal.join(' '))}
}
