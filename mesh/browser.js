import { initial, view, createActions } from './simulation.js'

// Each visitor owns a disposable simulation. No API calls or credentials leave this tab.
import * as envelope from './webcrypto.js'
const actions = createActions(envelope)
let state = initial()
export async function simulate(action, body) {
  if (action === 'state') return view(state)
  const next = structuredClone(state)
  const message = await actions.get(action)(next, body)
  state = next
  return { ...view(state), message }
}

