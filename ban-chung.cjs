"use strict"
const http=require("node:http")
const fs=require("node:fs")
const os=require("node:os")
const path=require("node:path")
const crypto=require("node:crypto")
const vm=require("node:vm")
const page=fs.readFileSync(path.join(__dirname,"so-bai.html"),"utf8").replace('<html lang="vi">','<html lang="vi" data-shared="1">')
const logic=page.slice(page.indexOf("const fmt="),page.indexOf("const key="))+page.slice(page.indexOf("function configError("),page.indexOf("function warn("))
const validate=vm.runInNewContext(logic+"\nvalidate")
const token=crypto.randomBytes(18).toString("base64url")
const port=Number(process.env.SOBAI_PORT||8765)
const dir=process.env.SOBAI_DIR||path.join(process.env.LOCALAPPDATA||os.homedir(),"SoBai")
const file=path.join(dir,"ban-chung.json")
const previous=path.join(dir,"du-phong.json")
fs.mkdirSync(dir,{recursive:true})
function writeFile(to,text){
 const tmp=to+".tmp"
 fs.writeFileSync(tmp,text,{encoding:"utf8",flush:true,mode:0o600})
 fs.renameSync(tmp,to)
}
function load(){
 if(!fs.existsSync(file)&&!fs.existsSync(previous))return {version:1,sessions:[]}
 try{return validate(JSON.parse(fs.readFileSync(file,"utf8")))}
 catch{
  const safe=validate(JSON.parse(fs.readFileSync(previous,"utf8")))
  if(fs.existsSync(file))fs.copyFileSync(file,file+".loi-"+Date.now())
  writeFile(file,JSON.stringify(safe))
  console.log("Đã khôi phục dữ liệu dự phòng. Kiểm tra lại ván cuối.")
  return safe
 }
}
let db=load(),revision=crypto.randomUUID()
const local="127.0.0.1"
const ips=Object.values(os.networkInterfaces()).flat().filter(net=>net.family==="IPv4"&&!net.internal&&/^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(net.address)).map(net=>net.address)
const addresses=process.env.SOBAI_LOCAL==="1"?[local]:[local,...new Set(ips)]
const listening=[]
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
function update(changes){
 if(!Array.isArray(changes)||!changes.length)return 400
 let sessions=db.sessions.slice()
 for(const {id,before,after} of changes){
  if(!id||typeof id!=="string"||(after!==null&&after.id!==id))return 400
  const i=sessions.findIndex(s=>s.id===id)
  const old=i<0?null:sessions[i]
  if(same(old,after))continue
  if(!same(old,before))return 409
  if(after===null)sessions.splice(i,1)
  else if(i<0)sessions.unshift(after)
  else sessions[i]=after
 }
 const names=new Set()
 for(const s of sessions){
  if(s.closed||!s.group)continue
  const name=s.group.trim().normalize().toLowerCase()
  if(names.has(name))return 409
  names.add(name)
 }
 const next={version:1,sessions}
 try{validate(next)}catch{return 400}
 if(!same(next,db)){
  try{
   writeFile(previous,JSON.stringify(db))
   writeFile(file,JSON.stringify(next))
  }catch{return 507}
  db=next;revision=crypto.randomUUID()
 }
 return 200
}
function qr(text){
 const bytes=Buffer.from(text),bits=[]
 if(bytes.length>78)throw Error("Đường dẫn quá dài")
 const put=(n,len)=>{for(let i=len-1;i>=0;i--)bits.push(n>>i&1)}
 put(4,4);put(bytes.length,8)
 for(const b of bytes)put(b,8)
 put(0,4)
 const data=[]
 for(let i=0;i<bits.length;i+=8)data.push(bits.slice(i,i+8).reduce((v,z)=>v*2+z,0))
 for(let pad=0;data.length<80;pad++)data.push(pad%2?17:236)
 function mul(x,y){
  let z=0
  for(;y;y>>=1){
   if(y&1)z^=x
   x=x&128?(x<<1)^285:x<<1
  }
  return z
 }
 let gen=[1],pow=1
 for(let i=0;i<20;i++){
  gen=[...gen,0].map((v,j)=>v^mul(gen[j-1]||0,pow))
  pow=mul(pow,2)
 }
 const ecc=Array(20).fill(0)
 for(const b of data){
  const lead=b^ecc.shift()
  ecc.push(0)
  for(let j=0;j<20;j++)ecc[j]^=mul(lead,gen[j+1])
 }
 bits.length=0
 for(const b of [...data,...ecc])put(b,8)
 const n=33,m=Array.from({length:n},()=>Array(n).fill(null))
 const set=(x,y,v)=>{if(m[y]&&x>=0&&x<n)m[y][x]=+v}
 for(let i=0;i<n;i++){set(i,6,!(i%2));set(6,i,!(i%2))}
 for(const [cx,cy] of [[3,3],[29,3],[3,29],[26,26]]){
  const r=cx===26?2:4
  for(let y=-r;y<=r;y++)for(let x=-r;x<=r;x++){
   const d=Math.max(Math.abs(x),Math.abs(y))
   set(cx+x,cy+y,r===2?d!==1:d!==2&&d!==4)
  }
 }
 const f=i=>(0x77c4>>i)&1
 for(let i=0;i<=5;i++)set(8,i,f(i))
 set(8,7,f(6));set(8,8,f(7));set(7,8,f(8))
 for(let i=9;i<15;i++)set(14-i,8,f(i))
 for(let i=0;i<8;i++)set(n-1-i,8,f(i))
 for(let i=8;i<15;i++)set(8,n-15+i,f(i))
 set(8,n-8,1)
 let k=0,up=true
 for(let right=n-1;right>0;right-=2){
  if(right===6)right=5
  for(let j=0;j<n;j++){
   const y=up?n-1-j:j
   for(let x=right;x>right-2;x--)if(m[y][x]===null)set(x,y,(bits[k++]||0)^+((x+y)%2===0))
  }
  up=!up
 }
 let d=""
 m.forEach((row,y)=>row.forEach((v,x)=>{if(v)d+=`M${x+4} ${y+4}h1v1h-1z`}))
 return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 41 41" shape-rendering="crispEdges"><rect width="41" height="41" fill="#fff"/><path d="${d}" fill="#142f28"/></svg>`
}
async function route(req,res,ip){
 const json=(value,status=200)=>{res.writeHead(status,{"Content-Type":"application/json; charset=utf-8"});res.end(JSON.stringify(value))}
 res.setHeader("Cache-Control","no-store")
 res.setHeader("X-Content-Type-Options","nosniff")
 res.setHeader("Referrer-Policy","no-referrer")
 res.setHeader("Content-Security-Policy","default-src 'self'; img-src 'self' data:; script-src 'unsafe-inline'; style-src 'unsafe-inline'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'; object-src 'none'")
 const host=ip+":"+port
 if(req.headers.host!==host||(req.headers.origin&&req.headers.origin!=="http://"+host))return json({},403)
 if(req.method==="GET"&&req.url==="/"){
  res.writeHead(200,{"Content-Type":"text/html; charset=utf-8"})
  return res.end(page)
 }
 if(ip===local&&req.method==="GET"&&req.url==="/api/host")return json({token})
 if(req.headers.authorization!=="Bearer "+token)return json({},401)
 if(req.url==="/api/invite"&&req.method==="GET"&&ip===local){
  const links=listening.filter(addr=>addr!==local||process.env.SOBAI_LOCAL==="1").map(addr=>{
   const href=`http://${addr}:${port}/#k=${token}`
   return {ip:addr,href,svg:qr(href)}
  })
  return json({links})
 }
 if(req.method==="GET"&&req.url==="/api/state"){
  if(req.headers["x-revision"]===revision){res.writeHead(204);return res.end()}
  return json({...db,revision})
 }
 if(req.method==="POST"&&req.url==="/api/sync"&&req.headers["content-type"]==="application/json"){
  const parts=[]
  let size=0
  for await(const chunk of req){
   size+=chunk.length
   if(size>8*1024*1024)return json({},413)
   parts.push(chunk)
  }
  const status=update(JSON.parse(Buffer.concat(parts).toString()))
  return json(status===200?{...db,revision}:{},status)
 }
 return json({},404)
}
for(const ip of addresses){
 const server=http.createServer((req,res)=>route(req,res,ip).catch(()=>{if(!res.headersSent)res.writeHead(400);res.end()}))
 server.on("error",()=>{
  if(ip===local){console.error("Không mở được cổng máy chủ. Hãy đóng cửa sổ Sổ Bài cũ rồi mở lại.");process.exit(1)}
  else console.error("Không mở được một giao diện mạng.")
 })
 server.listen(port,ip,()=>{
  listening.push(ip)
  if(ip===local){
   console.log("Sổ Bài đang chạy. Giữ cửa sổ này mở trong lúc chơi.")
   console.log(`Mở http://127.0.0.1:${port}/ trên máy này để xem mã QR.`)
   console.log("Dữ liệu ở thư mục SoBai trong LocalAppData.")
   if(!ips.length)console.log("Chưa thấy mạng nội bộ. Kết nối Wi-Fi rồi khởi động lại.")
  }
 })
}
