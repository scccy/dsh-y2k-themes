#!/usr/bin/env node
// Original artwork. Drawn from geometric primitives with deterministic grain.
import { readFileSync, writeFileSync, mkdirSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { deflateSync } from 'node:zlib'

const here = fileURLToPath(new URL('.', import.meta.url))
const S = 64
const rgb = h => typeof h === 'number' ? h : parseInt(h.replace('#', ''), 16)
const mix = (a, b, t) => {
  a = rgb(a); b = rgb(b)
  return [16, 8, 0].reduce((out, shift) => out | (Math.round((a >> shift & 255) * (1 - t) + (b >> shift & 255) * t) << shift), 0)
}
function random(seed) {
  return () => {
    seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5
    return (seed >>> 0) / 4294967296
  }
}
class Paint {
  constructor(w = S, h = S) { this.w = w; this.h = h; this.pixels = new Uint32Array(w * h) }
  set(x, y, c) { if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.pixels[y * this.w + x] = c }
  rect(x, y, w, h, color) {
    const c = rgb(color)
    for (let j = Math.max(0, y); j < Math.min(this.h, y + h); j++) for (let i = Math.max(0, x); i < Math.min(this.w, x + w); i++) this.set(i, j, c)
  }
  oval(cx, cy, rx, ry, color) {
    const c = rgb(color)
    for (let y = Math.max(0, Math.floor(cy - ry)); y < Math.min(this.h, cy + ry); y++) {
      for (let x = Math.max(0, Math.floor(cx - rx)); x < Math.min(this.w, cx + rx); x++) if (((x + .5 - cx) / rx) ** 2 + ((y + .5 - cy) / ry) ** 2 <= 1) this.set(x, y, c)
    }
  }
  poly(points, color) {
    const c = rgb(color)
    for (let y = Math.max(0, Math.floor(Math.min(...points.map(p => p[1])))); y < Math.min(this.h, Math.ceil(Math.max(...points.map(p => p[1])))); y++) {
      const edges = []
      for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
        const [a, b] = [points[j], points[i]]
        if ((a[1] <= y + .5) === (b[1] <= y + .5)) continue
        edges.push(a[0] + (b[0] - a[0]) * ((y + .5 - a[1]) / (b[1] - a[1])))
      }
      edges.sort((a, b) => a - b)
      for (let i = 0; i + 1 < edges.length; i += 2) for (let x = Math.max(0, Math.ceil(edges[i] - .5)); x < Math.min(this.w, Math.ceil(edges[i + 1] - .5)); x++) this.set(x, y, c)
    }
  }
  line(x0, y0, x1, y1, color, width = 1) {
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1)
    for (let i = 0; i <= n; i++) {
      const x = x0 + (x1 - x0) * i / n, y = y0 + (y1 - y0) * i / n
      if (width === 1) this.set(Math.round(x), Math.round(y), rgb(color))
      else this.oval(x + .5, y + .5, width / 2, width / 2, color)
    }
  }
  path(points, color, width = 1) { for (let i = 1; i < points.length; i++) this.line(...points[i - 1], ...points[i], color, width) }
  flip() { for (let y = 0; y < this.h; y++) this.pixels.subarray(y * this.w, (y + 1) * this.w).reverse() }
  blit(source, x0, y0, width) {
    for (let y = 0; y < width; y++) for (let x = 0; x < width; x++) this.set(x0 + x, y0 + y, source.pixels[Math.floor(y * source.h / width) * source.w + Math.floor(x * source.w / width)])
  }
}
const p = (ink, bg, glow, accent, light, face = light, shadow = glow) => [ink, bg, glow, accent, light, face, shadow].map(rgb)
const palettes = {
  noir:p('121013','292429','8b8389','b74261','eee3db','cbbab3','8d686f'), ice:p('0b1320','192938','59859c','a7e4ef','eefaff','cee1e4','7595a9'),
  wine:p('190b17','370e24','841b46','f26794','ffdedf','f1bbb2','a74e65'), bruise:p('140d25','30154b','723e97','c377e3','fae5ff','d8b6dc','9266aa'),
  film:p('1c180f','392d20','826049','db995e','f5e5b1','dfc891','957445'), ink:p('0d1016','272a2f','62666c','e2e2de','f7f4ed','d1cdc3','7d8287'),
  teal:p('0c1420','1a3236','3e787f','8ae2dc','f2ffeb','bfd7c5','689a99'), candy:p('330c2c','531346','a02d72','ff73ab','fff0dc','ffcfbc','c86e96'),
  ember:p('1e1017','421321','922640','ff6669','ffe5cd','f2b192','ad4a4d'), acid:p('101717','253624','618441','cdf28b','fbffe1','d2dcb0','77945f'),
  midnight:p('101021','20213a','4f5496','909aeb','f0edff','c3c5e6','656992'), chrome:p('140e21','291838','5f4984','f6b0e3','fff4dd','d8b6e4','805e9f'),
}
function glint(d, x, y, c, r = 3) { d.poly([[x,y-r],[x+1,y-1],[x+r,y],[x+1,y+1],[x,y+r],[x-1,y+1],[x-r,y],[x-1,y-1]],c) }
function halo(d, y0, z) {
  const [ink,bg,glow,acc,light] = z.p, r = random(z.seed)
  for (let y=0;y<S;y++) for (let x=0;x<S;x++) {
    const dist = Math.hypot((x-z.hx)*.86,y-y0), t = Math.min(4,Math.floor((dist+r()*5)/10))
    const k = (4-t)/4
    d.set(x,y,x<1||y<1||x>62||y>62 ? ink : mix(bg,glow,k*.6))
  }
  for(let i=0;i<49;i++) {
    const x=3+Math.floor(r()*58), y=3+Math.floor(r()*58)
    d.set(x,y,i%11===0 ? mix(acc,light,.18) : mix(bg,glow,.47))
  }
  if (z.frame===1) { d.path([[3,16],[3,3],[16,3]],mix(acc,light,.35)); d.path([[47,60],[60,60],[60,47]],mix(acc,light,.35)) }
  if (z.frame===2) { for (let i=0;i<10;i++) { d.line(1,7+i*5,4,7+i*5,glow);d.line(59,7+i*5,62,7+i*5,glow) } }
  if (z.frame===3) for (const [x,y] of [[9,10],[54,15],[9,51],[52,49]]) glint(d,x,y,mix(acc,light,.4),2)
}
function grunge(d,z) {
  const r=random(z.seed+45237), [,bg,,,,,] = z.p
  // Quantise strength instead of sampling arbitrary noise; all images remain indexed.
  for(let i=0;i<159;i++) {
    const x=4+Math.floor(r()*56), y=4+Math.floor(r()*56)
    if (x>21 && x<47 && y>21 && y<49) continue
    const v=d.pixels[y*S+x]; d.set(x,y,mix(v,bg,.16))
  }
}
const hairOutline = [[8,62],[8,34],[10,20],[15,10],[26,5],[37,4],[49,8],[57,19],[58,42],[54,63]]
const standing = [[0,64],[2,55],[12,48],[26,44],[39,44],[53,49],[61,56],[64,64]]
const sleek = [[9,44],[10,26],[15,14],[24,8],[37,7],[49,12],[54,20],[53,31],[45,38],[48,24],[37,33],[24,38],[18,49],[11,56]]
const veil = [[9,49],[12,21],[19,12],[29,6],[45,8],[55,16],[56,32],[51,46],[47,51],[47,35],[45,25],[37,29],[30,36],[22,41],[17,49]]
const spiked = [[8,39],[8,25],[5,17],[13,19],[17,8],[22,13],[32,5],[31,11],[47,6],[44,13],[57,16],[54,21],[58,32],[49,28],[47,32],[45,23],[32,28],[24,36],[12,44]]
const fringe = [[8,46],[8,20],[18,9],[34,6],[46,10],[55,18],[55,28],[50,29],[49,23],[43,26],[34,34],[27,38],[20,52],[19,36],[16,39],[8,56]]
function portrait(d,z) {
  const [ink,bg,glow,acc,light,face,shade]=z.p
  const style=z.style
  if (style==='hood') d.poly([[3,56],[4,35],[8,22],[18,11],[32,6],[47,11],[56,22],[61,50],[59,64],[5,64]],ink)
  else if (style==='cat') {
    d.poly([[7,38],[6,6],[25,17],[40,14],[57,5],[57,40],[50,60],[10,63]],ink)
    d.poly([[10,13],[22,22],[12,28]],acc); d.poly([[54,12],[43,22],[54,24]],acc)
  } else d.poly(hairOutline,ink)
  d.poly(standing,ink)
  d.poly([[0,64],[7,54],[26,45],[42,48],[53,52],[61,64]],mix(ink,glow,.3))
  if(style==='side') {
    d.poly([[17,19],[27,13],[43,12],[50,16],[54,25],[53,34],[58,42],[51,44],[51,50],[45,53],[34,52],[36,60],[25,58],[23,50],[15,40]],shade)
    d.poly([[23,21],[40,14],[48,17],[51,24],[51,34],[55,41],[49,43],[49,48],[44,51],[39,49],[42,57],[32,53],[26,47],[22,40]],face)
    d.path([[44,29],[49,29],[52,31]],ink,2); d.path([[46,45],[50,45]],acc,1)
    glint(d,60,32,light,3)
  } else {
    d.poly([[17,24],[24,14],[36,13],[48,21],[51,32],[49,44],[43,51],[36,54],[29,52],[22,48],[16,41],[15,33]],shade)
    d.poly([[27,48],[37,49],[43,57],[35,62],[26,57]],shade)
    d.poly([[21,26],[28,17],[38,17],[46,22],[48,32],[47,40],[42,48],[35,51],[27,48],[23,44],[20,38]],face)
    d.poly([[36,19],[46,22],[48,32],[46,40],[41,47],[37,49],[43,39],[44,28]],mix(face,light,.6))
    d.path([[22,34],[26,32],[31,33],[34,35]],ink,2)
    d.path([[37,34],[40,32],[44,32],[47,33]],ink,2)
    if(style==='wink') d.path([[39,34],[41,36],[44,35],[46,33]],ink,2)
    else { d.oval(42,35,2.7,3.2,ink); d.set(42,34,light) }
    d.oval(28,35,2.8,3.4,ink); d.set(28,34,light)
    d.path([[32,45],[35,46],[40,45]],acc,2)
    d.set(37,42,mix(face,shade,.6))
    if(style==='tear') { d.path([[42,38],[42,41],[41,42],[41,44]],light,1);d.oval(41.5,44.5,1.2,1.8,acc) }
    if(style==='mask') {
      d.poly([[20,39],[30,43],[37,42],[49,38],[48,45],[41,51],[32,53],[23,47]],ink)
      d.path([[26,46],[32,48],[42,46]],glow); d.path([[31,46],[35,46],[35,49]],acc)
    }
  }
  const hair = ['side','band','phones','cat'].includes(style) ? sleek : ['spike','mask','wink'].includes(style) ? spiked : style==='hood' ? veil : fringe
  d.poly(hair,mix(ink,glow,.31))
  d.poly([[11,23],[19,13],[31,8],[43,11],[47,15],[36,13],[28,15],[21,22],[15,33]],mix(ink,glow,.62))
  d.path([[12,43],[17,33],[24,24],[34,17],[44,14]],mix(ink,acc,.35),1)
  d.path([[14,27],[22,17],[32,12],[43,13]],mix(glow,light,.26),1)
  if(style==='hood') {
    d.path([[9,58],[8,36],[10,24],[18,14],[31,8],[46,13],[54,23],[58,42],[54,61]],glow,3)
    d.path([[12,23],[18,15],[28,11]],acc,2); d.path([[17,52],[20,61]],light); d.path([[47,51],[45,61]],light)
  }
  if(style==='band') {
    d.path([[11,20],[20,12],[33,10],[44,13],[53,19]],acc,3); glint(d,43,13,light,4)
  }
  if (style==='cat') d.path([[10,26],[10,10],[22,19]],acc,2)
  if(style==='phones') {
    d.path([[13,30],[14,18],[23,10],[35,7],[46,12],[53,22],[54,33]],ink,5)
    d.path([[13,30],[14,18],[23,10],[35,7],[46,12],[53,22],[54,33]],acc,2)
    d.oval(14,36,6,9,ink);d.oval(13,36,3.6,6.5,glow);d.oval(53,35,5,8,ink);d.oval(53,35,2.5,5.5,acc)
  }
  if(style==='spike') { d.path([[46,41],[48,45]],acc,2);d.set(49,46,light) }
  if(style==='glasses') {
    d.path([[18,30],[31,30],[33,37],[29,40],[22,39],[18,30],[14,32]],ink,2)
    d.path([[32,33],[36,32],[38,30],[48,29],[47,37],[43,39],[39,38],[36,32]],ink,2)
    d.set(24,32,light);d.set(44,31,light)
  }
  if(style==='bow') {
    d.poly([[9,24],[9,16],[19,20],[23,15],[24,25],[18,24]],acc); glint(d,17,21,light,2)
  }
  if(style==='flower') { rose(d,z,12,50,.48); d.path([[13,51],[17,57],[21,60]],acc) }
  if(style==='sleep') { d.path([[39,35],[42,37],[46,34]],shade,3);d.path([[39,35],[42,36],[46,34]],ink);glint(d,55,11,light,4) }
  if(style==='bar') { d.poly([[1,29],[63,22],[63,27],[1,35]],mix(ink,bg,.45));d.path([[13,29],[29,27],[43,25],[51,24]],acc) }
  if(style==='scribble') { d.path([[45,48],[44,56],[51,60],[58,50],[55,46],[50,50],[45,48]],acc,2);d.path([[48,53],[53,53],[51,56]],light) }
  if (z.flip) d.flip()
}
function rose(d,z,x=31,y=24,k=1) {
  const [ink,bg,glow,acc,light]=z.p
  const T = (points)=>points.map(([a,b])=>[x+a*k,y+b*k])
  const r=(a,b,c,e,t)=>d.oval(x+a*k,y+b*k,c*k,e*k,t)
  d.path(T([[1,9],[2,16],[-3,29],[-4,37]]),ink,5*k)
  d.path(T([[1,10],[1,17],[-3,29],[-4,37]]),mix(glow,light,.33),1)
  d.poly(T([[0,21],[11,16],[16,17],[12,24],[-1,26],[-10,20],[-14,18],[-14,23],[-6,28]]),glow)
  r(0,0,17,13,ink);r(-5,-4,10,6,glow);r(5,-4,10,7,acc);r(7,3,10,8,acc);r(-7,5,10,7,glow);r(0,6,12,7,acc);r(-2,1,8,6,ink);r(-3,-1,6,4,acc);r(-1,0,3,2,light)
  d.path(T([[-14,4],[-10,8],[-4,10],[4,10],[11,6]]),mix(acc,light,.53),1)
}

const portraits = [
  ['tear','noir','灰色眼淚'], ['side','ink','沒有回頭'], ['hood','ice','雨後連帽'], ['cat','wine','夜貓少女'], ['spike','bruise','斜光'],
  ['phones','film','舊歌耳機'], ['mask','teal','寂靜口罩'], ['band','candy','甜蜜過期'], ['glasses','ink','放學天台'], ['wink','acid','檸檬汽水'],
  ['bow','ember','血色蝴蝶結'], ['flower','wine','最後一朵花'], ['sleep','midnight','安靜月光'], ['bar','ink','劃掉的回憶'], ['scribble','bruise','塗鴉心事'],
  ['side','film','逆光車窗'], ['tear','chrome','粉色裂痕'], ['phones','teal','凌晨電台'], ['cat','midnight','貓耳霓虹'], ['hood','ember','赤色雨夜'],
]
function make(kind,palette,title,n,style) {return {kind,title,p:palettes[palette],seed:(n+9)*70231,hx:n%2 ? 21 : 41,frame:n%4,style,flip:n%3===1} }
const entries=portraits.map(([style,palette,name],i)=>make('portrait',palette,name,i,style))

const glyphs={0:['111','101','101','101','111'],1:['010','110','010','010','111'],2:['111','001','111','100','111'],3:['111','001','111','001','111'],4:['101','101','111','001','001'],5:['111','100','111','001','111'],6:['111','100','111','101','111'],7:['111','001','010','010','010'],8:['111','101','111','101','111'],9:['111','101','111','001','111']}
function digits(d,str,x,y,scale,ink) { for (const c of str) { glyphs[c].forEach((row,v)=>Array.from(row).forEach((e,u)=>{if(e==='1') d.rect(x+u*scale,y+v*scale,scale,scale,ink)}));x+=4*scale } }
const table = Array.from({length:256},(_,i)=> {
  for(let k=0;k<8;k++) i = i & 1 ? 0xedb88320 ^ (i >>> 1) : i >>> 1
  return i>>>0
})
function chunk(type,data=Buffer.alloc(0)) {
  const name=Buffer.from(type),out=Buffer.alloc(12+data.length)
  out.writeUInt32BE(data.length);name.copy(out,4);data.copy(out,8)
  let crc=0xffffffff
  for(const b of out.subarray(4,8+data.length)) crc=table[(crc^b)&255]^(crc>>>8)
  out.writeUInt32BE((crc^0xffffffff)>>>0,out.length-4)
  return out
}
function png(d,scale=1) {
  const colors=[...new Set(d.pixels)], indexed=colors.length<=256
  const map=new Map(colors.map((c,i)=>[c,i])),w=d.w*scale,h=d.h*scale
  const ihdr=Buffer.alloc(13); ihdr.writeUInt32BE(w);ihdr.writeUInt32BE(h,4);ihdr[8]=8;ihdr[9]=indexed?3:2
  const palette=Buffer.from(colors.flatMap(c=>[c>>16&255,c>>8&255,c&255]))
  const stride=w*(indexed?1:3)+1, raw=Buffer.alloc(stride*h)
  for(let y=0;y<h;y++) for(let x=0,i=y*stride+1;x<w;x++) {
    const c=d.pixels[Math.floor(y/scale)*d.w+Math.floor(x/scale)]
    if(indexed) raw[i++]=map.get(c)
    else {raw[i++]=c>>16&255; raw[i++]=c>>8&255; raw[i++]=c&255}
  }
  return Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'),chunk('IHDR',ihdr),...(indexed?[chunk('PLTE',palette)]:[]),chunk('IDAT',deflateSync(raw,{level:9})),chunk('IEND')])
}
const symbols = [
  ['rose','wine','黑玫瑰'], ['heart','ember','碎心'], ['letter','film','寄不出的信'], ['lock','chrome','鎖住昨天'], ['wings','ink','灰羽'],
  ['window','ice','玻璃上的雨'], ['glass','bruise','倒數沙漏'], ['fire','ember','已讀即焚'], ['umbrella','teal','一個人的雨傘'], ['star','chrome','失重星星'],
  ['crescent','midnight','午夜藍月'], ['mooncat','chrome','月背黑貓'], ['crows','ink','黑色來信'], ['bat','bruise','夜蝠'], ['bunny','candy','兔子的補丁'],
  ['skull','acid','螢光骷髏'], ['skyline','teal','城南夜景'], ['storm','midnight','天台打雷'], ['candle','film','一點燭光'], ['droplet','ice','雨滴倒影'],
  ['cassette','candy','磁帶情書'], ['crt','acid','閃爍電視'], ['monitor','bruise','夜半離線'], ['cd','ice','刻錄回憶'], ['phone','wine','未發送簡訊'],
  ['camera','ink','曝光過度'], ['controller','chrome','兩個人的存檔'], ['headset','teal','等妳上線'], ['key','film','生鏽的鑰匙'], ['ghost','midnight','透明訪客'],
]
symbols.forEach(([kind,palette,name],i)=>entries.push(make(kind,palette,name,i+portraits.length)))
function heart(d,x,y,k,f,b) {
  const pts=[[-18,-3],[-16,-10],[-10,-14],[-4,-14],[0,-9],[4,-14],[10,-14],[16,-10],[18,-3],[15,4],[0,18],[-15,4]]
  const points=s=>pts.map(([a,e])=>[x+a*k*s,y+e*k*s]);d.poly(points(1.13),b); d.poly(points(1),f)
}
function moon(d,ink,bg,acc,light,x=33,y=31,r=20) {
  const ring=mix(ink,acc,.3)
  d.oval(x,y,r+2,r+2,ring);d.oval(x,y,r,r,acc);d.oval(x-2,y+1,r-3,r-2,light)
  d.oval(x+r*.36,y-r*.36,r*.88,r*.85,ring);d.oval(x+r*.45,y-r*.43,r*.87,r*.85,bg)
  d.oval(x-r*.50,y+1,r*.13,r*.1,acc);d.oval(x-r*.10,y+r*.65,r*.16,r*.13,acc)
}
function motif(d,z) {
  const [ink,bg,glow,acc,hi]=z.p, soft=mix(acc,hi,.43)
  const star=(x,y,r,c=hi)=>glint(d,x,y,c,r)
  const A=(x,y,rx,ry,c)=>d.oval(x,y,rx,ry,c)
  const P=(pts,c)=>d.poly(pts,c)
  const L=(pts,c,w=1)=>d.path(pts,c,w)
  const R=(x,y,w,h,c)=>d.rect(x,y,w,h,c)
  const caseBox=(x,y,w,h)=>{R(x-2,y-2,w+4,h+4,ink); R(x,y,w,h,acc); R(x+2,y+2,w-4,h-4,glow)}
  switch (z.kind) {
    case 'rose':
      rose(d,z,29,23,1.2); P([[4,53],[14,50],[16,55],[11,59]],acc);P([[49,40],[56,36],[59,41],[56,45]],acc); star(49,12,4,soft);break
    case 'heart':
      heart(d,32,30,1.27,acc,ink)
      P([[32,15],[29,26],[35,26],[30,34],[36,33],[28,51],[29,37],[24,38],[28,29],[25,29]],ink)
      L([[13,25],[16,19],[22,16]],hi,2);L([[49,30],[46,36],[39,41]],glow,3);star(51,16,3);star(10,47,3,acc);break
    case 'letter':
      P([[8,19],[51,13],[57,45],[12,51]],ink);P([[11,21],[49,16],[54,43],[14,48]],hi)
      P([[11,21],[32,34],[49,16],[54,43],[14,48]],soft); L([[11,22],[32,35],[49,16]],glow,2)
      L([[17,44],[25,36],[32,36],[44,43]],glow);heart(d,32,34,.48,acc,ink)
      L([[44,51],[51,49],[55,48]],glow);star(8,12,3);break
    case 'lock':
      A(32,25,15,18,ink); A(32,25,12,15,acc); A(32,25,8,11,ink); A(32,27,6,10,bg)
      P([[14,24],[50,24],[54,28],[54,50],[48,56],[16,56],[10,51],[10,29]],ink)
      P([[15,26],[49,26],[51,30],[51,49],[47,53],[17,53],[13,49],[13,30]],acc)
      P([[15,30],[24,28],[49,30],[49,49],[45,51],[17,51]],glow)
      A(32,36,6,6,hi); P([[29,38],[26,47],[38,47],[35,37]],hi); A(32,36,4,4,ink);P([[31,38],[29,45],[35,45],[33,38]],ink); star(51,13,4);break
    case 'wings': {
      const feather=[[31,37],[27,22],[6,12],[10,27],[6,26],[12,38],[9,38],[18,48],[16,47],[22,53],[28,51]]
      for(const s of [-1,1]) {
        const f=feather.map(([x,y])=>[32+(x-32)*s,y]);P(f,ink)
        P([[31,39],[26,26],[10,16],[14,30],[10,28],[16,39],[13,39],[22,49],[25,49]].map(([x,y])=>[32+(x-32)*s,y]),hi)
        L([[28,37],[21,33],[13,29]].map(([x,y])=>[32+(x-32)*s,y]),glow,2)
        L([[28,43],[21,41],[16,38]].map(([x,y])=>[32+(x-32)*s,y]),glow,2)
      }
      heart(d,32,42,.43,acc,ink);star(32,12,5,soft);break
    }
    case 'window':
      caseBox(10,8,44,48);R(14,12,36,40,bg);R(16,15,32,34,mix(bg,glow,.4))
      for(let i=0;i<11;i++) { const x=16+(i*7)%31, y=16+(i*29)%29;L([[x,y],[x-2,y+5]],soft) }
      P([[15,46],[49,34],[48,49],[15,50]],mix(bg,ink,.56));R(30,11,4,43,ink);R(12,30,40,3,ink)
      A(41,24,3,3,acc);A(41,24,1.6,1.6,hi);break
    case 'glass':
      caseBox(15,8,34,7);caseBox(15,49,34,7)
      P([[17,15],[47,15],[44,25],[36,32],[45,40],[48,50],[16,50],[18,40],[28,32],[19,25]],ink)
      P([[20,15],[44,15],[42,23],[33,30],[34,35],[43,42],[45,50],[19,50],[22,42],[31,35],[31,30],[22,23]],soft)
      P([[22,17],[42,17],[39,24],[32,29],[25,23]],bg);P([[22,47],[30,41],[35,41],[42,49],[22,49]],acc)
      L([[32,30],[32,43]],acc); L([[21,16],[23,23],[27,26]],hi);star(51,26,3,hi);break
    case 'fire':
      P([[8,29],[38,11],[58,37],[27,54]],ink);P([[11,29],[37,14],[55,36],[27,51]],soft)
      L([[12,30],[34,32],[37,15]],glow,2)
      P([[24,59],[22,52],[23,40],[31,44],[28,25],[37,35],[40,26],[46,33],[48,44],[52,41],[55,51],[52,60]],ink)
      P([[27,58],[25,51],[26,44],[33,49],[31,33],[39,42],[41,32],[45,41],[46,50],[51,45],[52,54],[49,58]],acc)
      P([[34,58],[34,51],[41,44],[40,52],[46,51],[46,58]],hi);star(50,16,3);break
    case 'umbrella':
      L([[31,11],[34,46],[34,52],[36,55],[41,54],[43,49]],ink,5)
      L([[31,11],[34,46],[34,52],[36,55],[41,54],[43,49]],soft,2)
      P([[5,34],[9,25],[16,18],[24,14],[32,13],[44,15],[53,21],[59,31],[59,36],[51,33],[42,35],[34,33],[23,36],[15,34],[6,37]],ink)
      P([[8,33],[13,23],[25,16],[31,15],[38,18],[44,32],[34,31],[23,34],[15,31]],acc)
      P([[31,15],[44,17],[52,23],[56,32],[50,30],[44,32],[38,18]],glow)
      L([[15,24],[22,20],[28,18]],hi,2);for (const [x,y] of [[10,11],[17,7],[45,8],[56,16],[17,42],[51,40],[8,47]]) L([[x,y],[x-2,y+4]],hi);break
    case 'star':
      for(const [x,y,r] of [[12,15,3],[54,11,3],[47,47,3],[53,31,2],[15,52,2]]) star(x,y,r,soft)
      P([[30,6],[38,22],[56,22],[45,36],[49,55],[32,46],[15,55],[18,36],[4,23],[23,22]],ink)
      P([[30,11],[37,25],[51,24],[42,35],[45,50],[32,42],[18,50],[21,35],[9,25],[25,25]],acc)
      L([[31,15],[35,26],[47,27]],hi,2); P([[34,27],[30,33],[35,33],[29,41],[32,34],[27,34]],ink);break
    case 'crescent':
      moon(d,ink,mix(bg,glow,.48),acc,hi,30,33,22)
      for(const [x,y,r] of [[43,14,6],[53,22,3],[43,31,3],[15,10,2],[54,47,2]]) star(x,y,r);break
    case 'mooncat':
      A(34,29,23,23,ink);A(34,28,21,21,acc);A(35,27,18,19,hi);A(45,19,19,18,mix(bg,glow,.45));
      P([[12,42],[13,25],[22,32],[29,32],[37,24],[39,46],[35,51],[16,51]],ink)
      A(28,52,13,8,ink);L([[36,55],[46,55],[51,51],[52,45],[48,43],[46,46]],ink,5)
      L([[17,39],[20,37],[23,39]],acc);L([[29,39],[32,37],[35,39]],acc);star(47,11,4);star(55,32,2);break
    case 'crows':
      A(40,25,17,17,hi);A(38,24,16,16,soft);A(33,18,5,4,mix(soft,hi,.37));
      P([[4,45],[15,35],[23,36],[27,29],[32,24],[36,25],[42,28],[35,30],[33,36],[31,45],[24,49],[8,51],[13,46]],ink)
      P([[20,42],[10,45],[14,40],[23,37],[29,36],[28,42]],mix(ink,glow,.48));R(34,27,2,1,acc)
      L([[0,55],[12,54],[21,51],[27,52],[38,49],[48,51],[55,50],[63,47]],ink,3);L([[26,47],[25,53],[29,53]],acc);break
    case 'bat':
      P([[5,19],[16,25],[23,27],[25,18],[31,24],[35,24],[42,18],[42,27],[49,25],[60,18],[57,44],[50,41],[45,45],[41,40],[36,44],[32,50],[27,43],[22,40],[18,44],[14,42],[9,46]],ink)
      P([[8,23],[19,28],[23,30],[26,23],[30,26],[35,26],[40,22],[41,30],[50,27],[56,22],[53,40],[49,36],[43,40],[40,35],[35,41],[32,46],[28,40],[23,36],[20,40],[13,37],[11,42]],glow)
      A(26,33,2,1.6,hi);A(37,33,2,1.6,hi);L([[27,36],[29,40],[31,37]],soft);star(12,12,3,soft);star(52,50,4);break
    case 'bunny':
      A(22,21,7,17,ink);A(42,18,7,15,ink);A(23,19,4,14,hi);A(41,18,4,12,soft)
      A(22,21,2,9,acc);A(41,18,2,8,acc);A(32,40,22,19,ink);A(32,39,19,17,hi);A(32,42,16,12,soft)
      L([[19,37],[26,43]],ink,2);L([[25,36],[20,43]],ink,2);A(41,38,3,5,ink);R(41,36,1,2,hi)
      P([[28,44],[35,44],[32,48]],ink);L([[27,50],[31,51],[35,50]],glow);P([[14,52],[24,51],[21,59],[13,60]],acc);break
    case 'skull':
      A(32,28,23,22,ink);A(32,28,20,19,hi);P([[15,39],[49,39],[45,46],[45,55],[20,55],[19,46]],ink)
      P([[18,39],[47,39],[42,46],[42,51],[22,51],[22,46]],acc)
      A(24,32,7,7,ink); A(41,32,7,7,ink); P([[32,34],[36,44],[28,43]],ink)
      for(const x of [26,31,36]) L([[x,47],[x,52]],ink,2)
      L([[23,16],[32,12],[39,14]],acc,2); star(55,13,4,soft);break
    case 'skyline':
      A(37,27,18,18,acc); A(37,27,14,14,hi);R(28,17,22,1,soft); R(25,22,24,1,soft)
      P([[0,43],[6,43],[6,34],[13,34],[13,28],[19,28],[19,43],[26,43],[26,26],[33,26],[33,21],[38,21],[38,40],[45,40],[45,32],[52,32],[52,25],[57,25],[57,42],[64,42],[64,64],[0,64]],ink)
      for (const [x,y] of [[15,34],[15,40],[28,29],[33,35],[30,40],[48,37],[54,30],[54,35]]) R(x,y,2,2,acc)
      L([[3,55],[15,55],[22,56],[29,56],[41,54],[54,54],[60,55]],glow);L([[11,59],[25,59],[33,60],[46,59]],acc);break
    case 'storm':
      A(24,23,16,10,ink); A(33,17,15,13,ink); A(44,22,16,11,ink); A(29,21,22,9,glow); A(36,17,11,8,glow); A(47,22,10,7,glow)
      const bolt=[[30,26],[44,26],[37,39],[45,38],[26,58],[31,43],[23,44]];P(bolt,hi);P([[32,28],[41,28],[35,40],[42,40],[31,52],[34,41],[26,43]],acc)
      for (const [x,y] of [[16,33],[21,40],[13,44],[20,50],[51,32],[53,40],[47,49]]) L([[x,y],[x-2,y+5]],soft);break
    case 'candle':
      A(31,29,23,25,mix(bg,glow,.4));A(31,28,18,22,mix(bg,glow,.68));A(31,24,13,19,glow)
      P([[31,8],[33,14],[40,22],[39,28],[34,33],[28,33],[24,27],[24,22],[29,15]],acc)
      P([[31,16],[33,22],[35,26],[33,29],[29,30],[27,26],[29,21]],hi)
      R(24,35,16,21,ink);R(26,35,12,21,soft);R(28,37,6,19,hi);A(31,36,7,3,hi);R(31,32,2,5,ink);R(23,55,17,2,glow);A(31,59,19,3,ink);star(48,16,3,hi);break
    case 'droplet':
      P([[33,7],[38,17],[45,25],[52,38],[52,46],[45,54],[34,59],[22,56],[14,50],[11,42],[13,34],[19,25]],ink)
      P([[33,11],[37,21],[43,27],[50,39],[49,46],[43,52],[33,56],[23,54],[16,48],[14,42],[17,34],[21,27]],acc)
      P([[33,18],[35,28],[41,36],[44,43],[43,48],[35,53],[26,51],[21,46],[22,37],[27,28]],glow)
      L([[30,24],[22,35],[20,42],[23,47]],hi,2);star(39,42,5,hi);star(49,14,3,soft);break
    case 'cassette':
      caseBox(7,16,50,34);R(12,21,40,17,ink);R(16,24,32,11,bg); A(22,29,4,4,hi);A(42,29,4,4,hi);A(22,29,1.7,1.7,glow);A(42,29,1.7,1.7,glow)
      R(27,29,10,2,acc);P([[11,49],[16,40],[48,40],[53,49]],soft);R(21,44,22,1,ink);heart(d,32,12,.33,acc,ink);break
    case 'crt':
      caseBox(7,16,50,34);P([[8,17],[41,17],[45,21],[45,41],[40,46],[9,46]],ink);R(12,22,29,19,bg); R(13,23,27,17,acc)
      for(let y=25;y<40;y+=3) L([[13,y],[39,y]],mix(acc,glow,.36))
      L([[16,33],[20,33],[22,29],[26,37],[29,31],[32,34],[37,34]],ink,2)
      A(51,26,3,3,hi);A(51,36,3,3,ink);L([[27,15],[20,6]],ink,2);L([[30,15],[36,6]],ink,2);R(15,51,6,3,ink);R(43,51,6,3,ink);break
    case 'monitor':
      caseBox(7,10,50,37);R(12,15,40,26,ink);R(15,17,34,21,bg)
      L([[20,22],[26,20],[39,21],[44,25],[43,31],[39,33],[25,33],[20,36],[21,32],[18,30],[18,25],[20,22]],acc,2)
      L([[25,26],[28,26]],hi,2);L([[34,26],[37,26]],hi,2);R(48,43,4,1,hi);R(26,45,12,9,ink);R(21,53,22,4,ink);R(23,53,18,2,acc);break
    case 'cd':
      A(32,32,25,25,ink);A(32,32,22,22,hi);A(32,32,19,19,glow);A(32,32,16,16,acc)
      P([[32,32],[8,20],[15,11],[20,11],[36,32],[56,43],[49,51],[46,51]],hi)
      P([[32,32],[34,10],[43,12],[49,17],[36,33],[28,54],[20,50]],soft)
      A(32,32,8,8,glow);A(32,32,5,5,ink);A(32,32,2,2,hi); star(51,13,5,hi);break
    case 'phone':
      P([[16,11],[44,8],[50,13],[51,51],[47,56],[19,58],[14,54],[12,17]],ink)
      P([[18,13],[43,10],[47,15],[48,50],[45,53],[21,55],[17,51],[15,17]],acc)
      R(19,16,24,17,ink);R(20,18,22,13,soft);L([[22,21],[31,26],[40,21],[40,29],[22,29],[22,21]],glow)
      for(let y=39;y<51;y+=5) for(let x=22;x<44;x+=8)R(x,y,5,2,ink);A(31,35,3,1.5,hi);L([[45,10],[46,5]],soft,2);break
    case 'camera':
      caseBox(7,18,50,32);R(12,13,13,5,ink);R(14,14,9,4,acc);R(44,21,8,6,soft)
      A(31,34,14,14,ink);A(31,34,11,11,acc);A(31,34,9,9,glow);A(31,34,7,7,ink);A(29,32,3.5,3,hi);star(51,13,5);break
    case 'controller':
      P([[5,45],[6,30],[10,22],[18,19],[46,19],[55,23],[59,32],[59,46],[55,50],[48,48],[41,41],[24,41],[17,48],[9,50]],ink)
      P([[8,44],[9,31],[13,24],[20,22],[44,22],[52,25],[56,32],[56,44],[53,47],[47,44],[42,38],[22,38],[15,44],[10,47]],soft)
      R(15,30,12,4,ink);R(19,26,4,12,ink);A(47,29,3,3,glow);A(45,36,3,3,acc);R(30,33,7,2,ink)
      heart(d,32,12,.44,acc,ink);break
    case 'headset':
      L([[10,40],[13,23],[18,16],[25,12],[40,12],[50,19],[54,29],[54,42]],ink,9)
      L([[11,39],[15,24],[21,17],[29,14],[39,14],[48,20],[52,30],[52,39]],acc,4)
      A(14,39,9,12,ink);A(15,39,6,9,acc);A(17,39,3,8,glow);A(50,39,9,12,ink);A(49,39,6,9,acc);A(47,39,3,8,glow)
      L([[53,44],[52,49],[45,53],[36,53]],ink,4);A(33,53,4,2,hi);star(31,31,7,soft);break
    case 'key':
      A(23,22,15,14,ink);A(23,22,12,11,acc);A(23,22,7,6,ink);A(23,22,5,4,glow)
      P([[31,28],[56,47],[54,53],[49,56],[44,54],[44,50],[39,49],[39,45],[34,45],[27,34]],ink)
      P([[32,30],[53,47],[52,51],[49,53],[46,52],[46,48],[41,47],[41,43],[35,42],[29,34]],soft)
      L([[13,17],[18,13],[24,13]],hi,2); L([[33,32],[50,46]],acc,2);star(49,15,4,hi);break
    case 'ghost':
      P([[12,49],[12,29],[16,17],[25,10],[36,9],[47,15],[53,24],[53,42],[49,51],[53,56],[45,56],[40,52],[33,57],[26,52],[20,57],[11,55]],ink)
      P([[15,47],[15,29],[19,19],[25,14],[36,12],[45,17],[50,25],[50,41],[46,50],[49,53],[44,53],[40,49],[33,54],[26,49],[19,54],[14,53]],hi)
      P([[16,41],[24,46],[33,42],[42,43],[49,37],[49,44],[46,50],[49,53],[44,53],[40,49],[33,54],[26,49],[19,54],[14,53]],acc)
      A(24,30,3,5,ink);A(41,31,3,5,ink);A(33,38,3,4,glow);star(48,10,4,hi);break
    default: throw new Error(`Unknown artwork: ${z.kind}`)
  }
}
function render(z) {
  const d = new Paint(); halo(d,25,z); (z.kind==='portrait'?portrait:motif)(d,z); grunge(d,z);return d
}
function makeSheet(pictures, columns) {
  const d = new Paint(16+columns*100,16+Math.ceil(pictures.length/columns)*123)
  d.rect(0,0,d.w,d.h,'120e1b')
  pictures.forEach((image,i)=>{
    const x=11+i%columns*100, y=11+Math.floor(i/columns)*123
    d.rect(x-1,y-1,82,82,'905074'); d.blit(image,x,y,80)
    d.rect(x+46,y+84,34,34,'82466c'); d.blit(image,x+47,y+85,32)
    digits(d,String(i+1).padStart(3,'0'),x+2,y+98,2,'f2c4d7')
  })
  return png(d)
}
function run() {
  const mode = process.argv[2]
  if (process.argv.length > 3 || (mode !== undefined && !['--check', '--mood'].includes(mode))) throw new Error('Usage: node generate.mjs [--check | --mood]')
  const pictures = entries.map(render)
  const mood = Buffer.from(makeSheet(pictures.slice(0,8),4))
  if (mode === '--mood') {
    writeFileSync(join(here,'mood-preview.png'),mood)
    console.log('Wrote original mood sampler: eight images shown at 80px and 32px.')
    return
  }
  const images = entries.map((_, i) => `pool/${String(i+1).padStart(3,'0')}.png`)
  const files = new Map(images.map((path,i) => [path, png(pictures[i],3)]))
  files.set('index.json', Buffer.from(`${JSON.stringify({version:1,images},null,2)}\n`))
  files.set('gallery.png', makeSheet(pictures,10))
  files.set('mood-preview.png', mood)
  if (mode === '--check') {
    const actualNames = readdirSync(join(here,'pool')).sort()
    if (actualNames.join('|') !== images.map(path => path.slice(5)).join('|')) throw new Error('pool has missing or extra files')
    for (const [path,bytes] of files) if (!bytes.equals(readFileSync(join(here,path)))) throw new Error(`Generated artwork differs: ${path}`)
    console.log(`Reproducible: all ${files.size} generated files match.`)
  } else {
    mkdirSync(join(here,'pool'),{recursive:true})
    for (const [path,bytes] of files) writeFileSync(join(here,path), bytes)
    console.log(`Wrote ${images.length} original 192px avatars, index, and two contact sheets.`)
  }
}
run()
