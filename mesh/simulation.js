const names = ['Asha', 'Kabir', 'Meera']
const devices = [...names, 'Bridge A', 'Bridge B']
const links = [[0,1],[0,2],[1,2],[1,3],[2,4],[3,4]]
export function initial() {
  return { _id: 'demo', version: crypto.randomUUID(), round: 0, balances: [250000,150000,100000],
    queue: [], ledger: [], duplicates: 0, rejected: 0 }
}
export function view(s) {
  const {queue, ...state} = s
  return {...state, devices, links, packets:queue.map(({id,ttl})=>({id,ttl}))}
}
export function check(ok, message) {
  if (!ok) throw Object.assign(new Error(message), {status:400})
}
export function createActions({seal, open, digest}) {
  async function inject(s, {from,to,amount,pin}) {
    check([from,to].every(i=>Number.isInteger(i) && names[i]) && from!==to,'Choose two different accounts.')
    check(pin==='1234','Incorrect demo PIN.')
    check(Number.isSafeInteger(amount) && amount>0 && amount<=s.balances[from],'Check the amount and available balance.')
    check(s.queue.length<50,'Upload queued payments first.')
    const packet = await seal({from,to,amount,nonce:crypto.randomUUID(),time:Date.now()})
    s.queue.push({id:await digest(packet),packet,ttl:devices.map((_,i)=>i===from?5:-1)})
    return 'Encrypted payment queued on ' + names[from] + '’s phone.'
  }
  function gossip(s) {
    check(s.queue.length,'Queue a payment first.')
    s.round++
    for (const item of s.queue) {
      const before = [...item.ttl]
      for (const [a,b] of links) {
        item.ttl[b] = Math.max(item.ttl[b],before[a]-1)
        item.ttl[a] = Math.max(item.ttl[a],before[b]-1)
      }
    }
    return 'Round ' + s.round + ' complete. Each copy travelled at most one hop.'
  }
  async function ingest(s, packet) {
    const id = await digest(packet)
    if (s.ledger.some(row=>row.id===id)) {
      s.duplicates++
      return 'duplicate'
    }
    let payment
    try { payment = await open(packet) } catch {
      s.rejected++
      return 'invalid'
    }
    const {time,nonce,amount,from,to} = payment
    if (s.ledger.some(row=>row.nonce===nonce)) {
      s.duplicates++
      return 'duplicate'
    }
    const age = Date.now()-time
    const reason = age<0 || age>86400000 ? 'Expired' :
      s.balances[from]<amount ? 'Insufficient funds' : ''
    if (reason) s.rejected++
    else {
      s.balances[from]-=amount
      s.balances[to]+=amount
    }
    s.ledger.unshift({...payment,id,status:reason || 'Settled',processed:Date.now()})
    return reason || 'Settled'
  }
  async function upload(s) {
    const ready = item => item.ttl.slice(3).some(t=>t>=0)
    check(s.queue.some(ready),'Run another round to reach a bridge.')
    check(s.ledger.length+s.queue.length<=1000,'Demo ledger full. Reset to start again.')
    const results = []
    for (const item of s.queue) {
      for (const ttl of item.ttl.slice(3)) {
        if (ttl>=0) results.push(await ingest(s,item.packet))
      }
    }
    s.queue = s.queue.filter(item=>!ready(item))
    return results.join(' · ')
  }
  async function tamper(s) {
    check(s.queue.length,'Queue a payment first.')
    const bytes = Uint8Array.from(atob(s.queue[0].packet), c => c.charCodeAt(0))
    bytes[bytes.length-1] ^= 1
    await ingest(s,btoa(String.fromCharCode(...bytes)))
    return 'Altered copy rejected. Original payment remains queued.'
  }
  return new Map(Object.entries({inject,gossip,upload,tamper,reset(s) {
    Object.assign(s,initial())
    return 'Demo reset.'
  }}))
}
