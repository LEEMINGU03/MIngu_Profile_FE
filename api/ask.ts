// Vercel Edge Function: POST /api/ask  →  streams mingu-ai's answer as plain text.
// The Anthropic API key lives only here (env ANTHROPIC_API_KEY), never in the browser.
import { SYSTEM_PROMPT } from '../src/ai/minguAi'

export const config = { runtime: 'edge' }

const MODEL = process.env.ANTHROPIC_MODEL || 'claude-haiku-5-5'
const MAX_Q = 500, MAX_TURNS = 6, MAX_TOKENS = 400

// Best-effort rate limit: 8 questions per minute per IP, per running instance.
// For a hard limit across instances, move this to a store such as Upstash Redis.
const hits = new Map<string, number[]>()
function limited(ip: string) {
  const now = Date.now(), w = (hits.get(ip) || []).filter(t => now - t < 60_000)
  w.push(now); hits.set(ip, w)
  if (hits.size > 5000) hits.clear()
  return w.length > 8
}

export default async function handler(req: Request): Promise<Response> {
  if (req.method !== 'POST') return new Response('Method not allowed', { status: 405 })
  const key = process.env.ANTHROPIC_API_KEY
  if (!key) return new Response('AI is not configured', { status: 503 })

  // only answer requests coming from this site
  const origin = req.headers.get('origin'), host = req.headers.get('host')
  if (origin && host && new URL(origin).host !== host) return new Response('Forbidden', { status: 403 })

  const ip = (req.headers.get('x-forwarded-for') || '').split(',')[0].trim() || 'unknown'
  if (limited(ip)) return new Response('Too many requests', { status: 429 })

  let body: { question?: unknown; history?: unknown }
  try { body = await req.json() } catch { return new Response('Bad request', { status: 400 }) }
  const question = typeof body.question === 'string' ? body.question.trim().slice(0, MAX_Q) : ''
  if (!question) return new Response('Bad request', { status: 400 })
  const history = Array.isArray(body.history) ? body.history.slice(-MAX_TURNS) : []
  const messages: { role: 'user' | 'assistant'; content: string }[] = []
  for (const t of history) {
    if (Array.isArray(t) && typeof t[0] === 'string' && typeof t[1] === 'string') messages.push({ role: 'user', content: t[0].slice(0, MAX_Q) }, { role: 'assistant', content: t[1].slice(0, 1200) })
  }
  messages.push({ role: 'user', content: question })

  const upstream = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-api-key': key, 'anthropic-version': '2023-06-01' },
    body: JSON.stringify({ model: MODEL, max_tokens: MAX_TOKENS, system: SYSTEM_PROMPT(), messages, stream: true }),
  })
  if (upstream.status === 429) return new Response('Too many requests', { status: 429 })
  if (!upstream.ok || !upstream.body) return new Response('Upstream error', { status: 502 })

  // Anthropic sends server-sent events; forward only the text deltas.
  const dec = new TextDecoder(), enc = new TextEncoder(); let buf = ''
  const stream = upstream.body.pipeThrough(new TransformStream<Uint8Array, Uint8Array>({
    transform(chunk, ctl) {
      buf += dec.decode(chunk, { stream: true })
      const events = buf.split('\n\n'); buf = events.pop() || ''
      for (const ev of events) {
        const data = ev.split('\n').find(l => l.startsWith('data: '))
        if (!data) continue
        try { const j = JSON.parse(data.slice(6)); if (j.type === 'content_block_delta' && j.delta?.type === 'text_delta') ctl.enqueue(enc.encode(j.delta.text)) } catch { /* ignore keep-alives */ }
      }
    },
  }))
  return new Response(stream, { headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' } })
}
