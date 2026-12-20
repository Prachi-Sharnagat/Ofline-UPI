import React, {useEffect, useState} from 'react'
import {createRoot} from 'react-dom/client'
import './style.css'
const hosted = import.meta.env.MODE === 'pages'

const money = n => (n/100).toLocaleString('en-IN',{style:'currency',currency:'INR'})
const points = [[70,122],[245,54],[245,190],[443,54],[443,190]]
function Mesh({state}) {
  const counts = points.map((_,i)=>state.packets.filter(p=>p.ttl[i]>=0).length)
  return <svg viewBox="0 0 520 250" role="img" aria-label="Packet copies per phone and bridge">
    {state.links.map(([a,b])=><line key={a+'-'+b} x1={points[a][0]} y1={points[a][1]} x2={points[b][0]} y2={points[b][1]} stroke={counts[a]&&counts[b]?'#47e7bb':'#3b4b60'} strokeWidth="2" strokeDasharray="5 5"/>)}
    {points.map(([x,y],i)=><g key={i} transform={'translate('+x+' '+y+')'}>
      <rect x="-57" y="-32" width="114" height="64" rx="14" fill="#192430" stroke={counts[i]?'#47e7bb':'#455466'}/>
      <text y="-4">{state.devices[i]}</text>
      <text y="16" className="count">{counts[i]} {counts[i]===1?'copy':'copies'}</text>
    </g>)}
  </svg>
}
function App(){
  const [s,set]=useState(null), [busy,lock]=useState(false), [msg,say]=useState('')
  const [from,F]=useState(0), [to,T]=useState(1)
  async function run(action,body={}){
    lock(true)
    try{
      if(hosted){
        const {simulate}=await import('./browser.js')
        const data=await simulate(action,body)
        set(data)
        say(data.message || 'Queue a payment, run two rounds, then upload both copies.')
        return
      }
      const response=await fetch('/api/'+action,action==='state'?{}:{
        method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...body,version:s.version})
      })
      const data=await response.json()
      if(!response.ok) throw Error(data.error)
      set(data)
      say(data.message || 'Queue a payment, run two rounds, then upload both copies.')
    }catch(e){say(e.message)}finally{lock(false)}
  }
  useEffect(()=>{run('state')},[])
  if(!s)return <main>{msg || 'Connecting to the mesh…'} <button disabled={busy} onClick={()=>run('state')}>Retry</button></main>
  const accounts=s.devices.slice(0,3)
  const ready=s.packets.some(p=>p.ttl.slice(3).some(n=>n>=0))
  function send(e){
    e.preventDefault()
    const form=new FormData(e.currentTarget)
    run('inject',{from,to,amount:Math.round(Number(form.get('amount'))*100),pin:form.get('pin')})
    e.currentTarget.elements.pin.value=''
  }
  return <main>
    <header><strong>◈ Relay</strong><small>UPI MESH SIMULATOR</small><span/>
      <button disabled={busy} onClick={()=>run('state')}>Refresh</button>
      <button disabled={busy} onClick={()=>confirm('Clear all demo payments and restore starting balances?')&&run('reset')}>Reset demo</button>
    </header>
    <h1>Offline payments</h1>
    <p>Simulated phones · Demo funds only{hosted && ' · Browser demo · Reloading clears your session'}</p>
    <div className="wallets">{accounts.map((name,i)=><section key={name}><small>{name} · {name.toLowerCase()}@demo</small><b>{money(s.balances[i])}</b></section>)}</div>
    <div className="grid">
      <section><h2>New payment</h2><form onSubmit={send}>
        <label>From<select value={from} onChange={e=>{const n=+e.target.value;if(n===to)T(from);F(n)}}>{accounts.map((n,i)=><option key={n} value={i}>{n}</option>)}</select></label>
        <label>To<select value={to} onChange={e=>T(+e.target.value)}>{accounts.map((n,i)=><option key={n} disabled={i===from} value={i}>{n}</option>)}</select></label>
        <label>Amount (₹)<input name="amount" type="number" required min=".01" step=".01" defaultValue="500"/></label>
        <label>Demo PIN · use 1234<input name="pin" type="password" autoComplete="off" required inputMode="numeric" maxLength="4" pattern="[0-9]{4}"/></label>
        <button className="primary" disabled={busy}>Encrypt & queue →</button>
      </form></section>
      <section><header><h2>Device network</h2><span/><small>ROUND {s.round}</small></header>
        <Mesh state={s}/>
        <div className="actions"><button disabled={busy||!s.packets.length} onClick={()=>run('gossip')}>Run gossip round</button>
        <button className="primary" disabled={busy||!ready} onClick={()=>run('upload')}>Upload via bridges</button>
        <button disabled={busy||!s.packets.length} onClick={()=>run('tamper')}>Alter a copy</button></div>
      </section>
    </div>
    <p role="status">{msg}</p>
    <section><header><h2>Transaction ledger</h2><span/><small>{s.packets.length} queued · {s.duplicates} duplicates · {s.rejected} rejected</small></header>
    {s.ledger.length===0?<p>Uploaded payments will appear here.</p>:<div className="scroll"><table><thead><tr>{['Processed','Packet','From','To','Amount','Status'].map(t=><th key={t}>{t}</th>)}</tr></thead>
    <tbody>{s.ledger.map(r=><tr key={r.id}><td>{new Date(r.processed).toLocaleString('en-IN')}</td><td>{r.id.slice(0,10)}</td><td>{accounts[r.from]}</td><td>{accounts[r.to]}</td><td>{money(r.amount)}</td><td>{r.status}</td></tr>)}</tbody></table></div>}
    </section>
  </main>
}
createRoot(document.getElementById('root')).render(<App/>)
