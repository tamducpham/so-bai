const test = require("node:test")
const assert = require("node:assert/strict")
const fs = require("node:fs")
const vm = require("node:vm")
const path = require("node:path")

const html = fs.readFileSync(path.join(__dirname, "..", "so-bai.html"), "utf8")
const src = html.slice(html.indexOf("const fmt="), html.indexOf("const key="))
const {defaults, score, nextGame, aggregate, transfers} = vm.runInNewContext(src + "\n;({defaults, score, nextGame, aggregate, transfers})")
const regular = {game:"t", round:0, mode:"rank", ranks:["nhat","nhi","ba","bet"], chots:[]}
const binh = {game:"b", round:0, mode:"net", values:[2,-1,0,-1]}

function check(s, hand, expected) {
  const result = score(s, hand)
  assert.equal(result.error, "")
  assert.deepEqual(Array.from(result.a), expected)
  assert.equal(result.a.reduce((a,b)=>a+b), 0)
}

test("HTML chạy độc lập và chứa JavaScript hợp lệ", () => {
  assert.ok(!html.includes('data-shared="1"'))
  new vm.Script(html.split("<script>")[1].split("</script>")[0])
})

test("Tá lả xếp hạng và nhiều người móm", () => {
  const s = defaults()
  check(s, regular, [60,-10,-20,-30])
  check(s, {...regular, ranks:["nhat","nhi","mom","mom"]}, [90,-10,-40,-40])
  assert.ok(score(s, {...regular, ranks:["nhat","nhi","ba","ba"]}).error)
})

test("Chốt tăng dần theo ván và trả đúng người ăn", () => {
  const s = defaults()
  check(s, {...regular, chots:[[1,2],[2,3],[3,1]]}, [60,10,-30,-40])
  check(s, {...regular, chots:[[0,2]]}, [20,-10,20,-30])
  assert.ok(score(s, {...regular, chots:[[0,0]]}).error)
})

test("Ù và đền làng thay cho xếp hạng", () => {
  const s = defaults()
  check(s, {...regular,mode:"u",person:1}, [-50,150,-50,-50])
  check(s, {...regular,mode:"den",person:2}, [50,50,-150,50])
  s.names.pop()
  s.rates.den = 25
  check(s, {...regular,mode:"den",person:0}, [-50,25,25])
})

test("Binh nhập tổng chi hoặc so cặp, từ chối chi lệch", () => {
  const s = defaults()
  check(s, binh, [20,-10,0,-10])
  s.rates.chi = 15
  check(s, {...binh,mode:"pair",values:[1,0,0,0,0,-1]}, [15,-15,-15,15])
  assert.ok(score(s, {...binh,values:[1,1,1,0]}).error)
})

test("Hết 12 ván mỗi trò, sửa ván cũ và chốt tiền", () => {
  const s = defaults()
  for (const game of ["t","b"]) {
    for(let k=0;k<12;k++){
      assert.equal(nextGame(s).game,game)
      s.hands.push(game==="t"?regular:binh)
    }
  }
  assert.equal(nextGame(s), null)
  s.hands.shift()
  assert.equal(nextGame(s).game,"t")
  const stats = aggregate(s,s.hands)
  assert.deepEqual(Array.from(stats,x=>x.total),[900,-230,-220,-450])
  for(const {i,j,v} of transfers(stats)){
    stats[i].total+=v
    stats[j].total-=v
  }
  assert.ok(stats.every(x=>x.total===0))
})

test("Tổng kết Excel phân tách nhóm và giữ tên người chơi dạng văn bản", async () => {
  const exporter = html.slice(html.indexOf("function zipWorkbook("), html.indexOf("function downloadSummary("))
  const summary = vm.runInNewContext(src + "\n" + exporter + "\nsummaryWorkbook", {
    groupName: s=>s.group, esc: value=>String(value).replaceAll("&","&amp;").replaceAll("<","&lt;"),
    TextEncoder, Blob
  })
  const s = {...defaults(),group:"Bàn 1",names:["=1+1","An & Chi","Hà","Duy"],created:Date.now(),hands:[regular,binh]}
  const file = summary([s,{...s,group:"Bàn 2",hands:[]}])
  assert.equal(file.type,"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet")
  const body = Buffer.from(await file.arrayBuffer())
  assert.equal(body.readUInt32LE(0),0x04034b50)
  assert.equal(body.readUInt32LE(body.length-22),0x06054b50)
  assert.ok(body.includes("1 Tổng kết") && body.includes("2 Tổng kết"))
  assert.ok(body.includes(">An &amp; Chi</t>") && body.includes(">=1+1</t>"))
  assert.ok(body.includes("SUM('1 Từng ván'!F6:F7)</f><v>80</v>"))
})
