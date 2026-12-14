import { PNG } from "pngjs"
import { readFileSync } from "node:fs"
let p
try { p = PNG.sync.read(readFileSync("served.img")) } catch (e) { console.log("not png:", e.message); process.exit(0) }
const colors = new Map()
for (let i = 0; i < p.data.length; i += 4) {
  const r=p.data[i],g=p.data[i+1],b=p.data[i+2],a=p.data[i+3]
  if (a > 10 && !(r>240&&g>240&&b>240)) {
    const k=`${r},${g},${b},${a}`; colors.set(k,(colors.get(k)||0)+1)
  }
}
console.log("size", p.width,"x",p.height)
const top=[...colors.entries()].sort((a,b)=>b[1]-a[1]).slice(0,10)
for (const [k,c] of top) console.log(c,k)
