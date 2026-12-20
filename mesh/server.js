import express from 'express'
import { MongoClient } from 'mongodb'
import { randomUUID } from 'node:crypto'
import { mkdirSync } from 'node:fs'
import { resolve } from 'node:path'
import { initial, view, check, createActions } from './simulation.js'

import * as envelope from './crypto.js'
const actions = createActions(envelope)
let uri = process.env.MONGODB_URI
let local
if (!uri) {
  const { MongoMemoryServer } = await import('mongodb-memory-server-core')
  mkdirSync('.db', { recursive: true })
  local = await MongoMemoryServer.create({ instance: {
    dbPath: resolve('.db'), storageEngine: 'wiredTiger', ip: '127.0.0.1', launchTimeout: 120000
  } })
  uri = local.getUri()
}
const client = await new MongoClient(uri).connect()
const db = client.db('upi_mesh').collection('simulations')
await db.updateOne({_id:'demo'}, {$setOnInsert:initial()}, {upsert:true})
const read = () => db.findOne({_id:'demo'})
const app = express()
app.use(express.json({limit:'4kb'}))
app.use(express.static('dist'))
app.get('/api/state', async (req,res,next)=>{
  try { res.set('Cache-Control','no-store').json(view(await read())) } catch(e) { next(e) }
})
app.post('/api/:action', async (req,res,next)=>{
  try {
    const action = actions.get(req.params.action)
    check(action && req.is('application/json'),'Invalid action.')
    const state = await read()
    const version = state.version
    if (version!==req.body.version) return res.status(409).json({error:'State changed. Refresh and retry.'})
    const message = await action(state,req.body)
    state.version = randomUUID()
    // Commit all balances, receipts and queue changes together, even on standalone MongoDB.
    const result = await db.replaceOne({_id:'demo',version},state)
    if (!result.matchedCount) return res.status(409).json({error:'Another action finished first. Refresh and retry.'})
    res.json({...view(state),message})
  } catch(e) { next(e) }
})
app.use((err,req,res,next)=>{
  if (!err.status) console.error(err)
  res.status(err.status || 500).json({error:err.status===400?err.message:'Unable to process request.'})
})
const port = Number(process.env.PORT || 3080)
const server = app.listen(port,'127.0.0.1',()=>console.log('Relay running at http://127.0.0.1:'+port))
async function stop() {
  server.close()
  await client.close()
  await local?.stop({doCleanup:false})
}
process.once('SIGINT',stop)
process.once('SIGTERM',stop)


