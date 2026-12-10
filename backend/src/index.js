// ponytail: plain fetch handler, no router lib. Add Hono if routes pass ~10.
const SORTS = {
  newest: 'created_at DESC, id DESC',
  oldest: 'created_at ASC, id ASC',
  az: 'title COLLATE NOCASE ASC',
  za: 'title COLLATE NOCASE DESC',
  category: 'category ASC, title COLLATE NOCASE ASC',
}

const enc = new TextEncoder()
function authed(req, env) {
  if (!env.ADMIN_TOKEN) return false
  const a = enc.encode(req.headers.get('authorization') || '')
  const b = enc.encode(`Bearer ${env.ADMIN_TOKEN}`)
  return a.byteLength === b.byteLength && crypto.subtle.timingSafeEqual(a, b)
}

// validates untrusted input; null = reject
export function clean(body) {
  const title = String(body?.title ?? '').trim().slice(0, 200)
  const url = String(body?.url ?? '').trim()
  let okUrl = false
  try { okUrl = ['http:', 'https:'].includes(new URL(url).protocol) } catch {}
  if (!title || !okUrl) return null
  const tags = [...new Set(String(body.tags ?? '').split(',').map(t => t.trim().toLowerCase()).filter(Boolean))]
  return {
    title,
    url,
    description: String(body.description ?? '').trim().slice(0, 1000),
    category: String(body.category ?? '').trim().toLowerCase().slice(0, 40) || 'misc',
    tags: tags.slice(0, 20).join(','),
  }
}

export default {
  async fetch(req, env) {
    const headers = {
      'Access-Control-Allow-Origin': env.ALLOWED_ORIGIN || '*',
      'Access-Control-Allow-Methods': 'GET,POST,PUT,DELETE,OPTIONS',
      'Access-Control-Allow-Headers': 'content-type,authorization',
    }
    const json = (data, status = 200) => Response.json(data, { status, headers })
    if (req.method === 'OPTIONS') return new Response(null, { headers })

    const { pathname, searchParams } = new URL(req.url)
    const db = env.DB

    try {
      if (req.method === 'GET' && pathname === '/api/resources') {
        const where = [], args = []
        const q = searchParams.get('q')?.trim()
        const category = searchParams.get('category')
        const tag = searchParams.get('tag')
        if (q) {
          where.push('(title LIKE ? OR description LIKE ? OR url LIKE ? OR tags LIKE ?)')
          args.push(...Array(4).fill(`%${q}%`))
        }
        if (category) { where.push('category = ?'); args.push(category) }
        if (tag) { where.push("(',' || tags || ',') LIKE ?"); args.push(`%,${tag},%`) }
        const order = SORTS[searchParams.get('sort')] || SORTS.newest
        const sql = `SELECT * FROM resources ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY ${order} LIMIT 500`
        const { results } = await db.prepare(sql).bind(...args).all()
        return json(results)
      }

      if (req.method === 'GET' && pathname === '/api/categories') {
        const { results } = await db.prepare(
          'SELECT category, COUNT(*) AS count FROM resources GROUP BY category ORDER BY count DESC, category'
        ).all()
        return json(results)
      }

      if (!pathname.startsWith('/api/resources')) return json({ error: 'not found' }, 404)
      if (!authed(req, env)) return json({ error: 'wrong admin token' }, 401)

      if (req.method === 'POST' && pathname === '/api/resources') {
        const r = clean(await req.json().catch(() => null))
        if (!r) return json({ error: 'title and a valid http(s) url are required' }, 400)
        const row = await db.prepare(
          'INSERT INTO resources (title, url, description, category, tags) VALUES (?, ?, ?, ?, ?) RETURNING *'
        ).bind(r.title, r.url, r.description, r.category, r.tags).first()
        return json(row, 201)
      }

      const id = pathname.match(/^\/api\/resources\/(\d+)$/)?.[1]
      if (id && req.method === 'PUT') {
        const r = clean(await req.json().catch(() => null))
        if (!r) return json({ error: 'title and a valid http(s) url are required' }, 400)
        const row = await db.prepare(
          'UPDATE resources SET title = ?, url = ?, description = ?, category = ?, tags = ? WHERE id = ? RETURNING *'
        ).bind(r.title, r.url, r.description, r.category, r.tags, id).first()
        return row ? json(row) : json({ error: 'not found' }, 404)
      }
      if (id && req.method === 'DELETE') {
        await db.prepare('DELETE FROM resources WHERE id = ?').bind(id).run()
        return json({ ok: true })
      }
      return json({ error: 'not found' }, 404)
    } catch (err) {
      console.error(err)
      return json({ error: 'server error' }, 500)
    }
  },
}
