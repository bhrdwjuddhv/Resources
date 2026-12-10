import { useEffect, useRef, useState } from 'react'
import {
  AirplaneIcon, BalloonIcon, BobaTeaIcon, BookmarkIcon, BulbIcon, CactusIcon, CodeIcon, CrossIcon,
  DangoIcon, DatabaseIcon, EditIcon, GiftIcon, GraduationHatIcon, HammerIcon, KiteIcon, LockIcon,
  PaintPaletteIcon, PizzaIcon, PlusIcon, RainbowIcon, RocketIcon, SearchIcon, StarIcon, UnlockIcon,
  VinylRecordIcon, YoutubeIcon,
} from 'mochi-icons'

// tolerate a VITE_API_URL missing https:// or with a trailing slash
const base = (import.meta.env.VITE_API_URL || 'http://localhost:8787').trim().replace(/\/+$/, '')
const API = (/^https?:\/\//.test(base) ? base : `https://${base}`) + '/api'

async function api(path, opts = {}) {
  const token = localStorage.getItem('token')
  const res = await fetch(API + path, {
    ...opts,
    headers: { 'content-type': 'application/json', ...(token && { authorization: `Bearer ${token}` }) },
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(data.error || res.statusText)
  return data
}

const COLORS = ['yellow', 'green', 'pink-soft', 'orange-soft', 'white']
// known categories get a fixed icon + colour; anything else is hashed so it stays stable
const KNOWN = {
  design: [PaintPaletteIcon, 'yellow'], code: [CodeIcon, 'green'], dev: [CodeIcon, 'green'],
  video: [YoutubeIcon, 'pink-soft'], tools: [HammerIcon, 'orange-soft'], tool: [HammerIcon, 'orange-soft'],
  learning: [GraduationHatIcon, 'white'], course: [GraduationHatIcon, 'white'],
  article: [BookmarkIcon, 'white'], reading: [BookmarkIcon, 'white'], music: [VinylRecordIcon, 'pink-soft'],
  inspiration: [BulbIcon, 'yellow'], ai: [RocketIcon, 'green'], data: [DatabaseIcon, 'orange-soft'],
  food: [PizzaIcon, 'orange-soft'], travel: [AirplaneIcon, 'yellow'], misc: [StarIcon, 'white'],
}
const FALLBACK_ICONS = [BalloonIcon, DangoIcon, BobaTeaIcon, CactusIcon, RainbowIcon, GiftIcon, KiteIcon]

const hash = s => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7)
const iconFor = c => KNOWN[c]?.[0] || FALLBACK_ICONS[hash(c) % FALLBACK_ICONS.length]
const colorFor = c => `var(--${KNOWN[c]?.[1] || COLORS[hash(c) % COLORS.length]})` // same category = same colour
const hostOf = url => { try { return new URL(url).hostname.replace(/^www\./, '') } catch { return url } }

const SORTS = [['newest', 'Newest'], ['oldest', 'Oldest'], ['az', 'A → Z'], ['za', 'Z → A'], ['category', 'Category']]

export default function App() {
  const [items, setItems] = useState([])
  const [cats, setCats] = useState([])
  const [q, setQ] = useState('')
  const [category, setCategory] = useState('')
  const [tag, setTag] = useState('')
  const [sort, setSort] = useState('newest')
  const [editing, setEditing] = useState(null) // null | {} (new) | resource
  const [admin, setAdmin] = useState(() => !!localStorage.getItem('token'))
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [reload, setReload] = useState(0)

  useEffect(() => {
    const params = new URLSearchParams({ sort })
    if (q.trim()) params.set('q', q.trim())
    if (category) params.set('category', category)
    if (tag) params.set('tag', tag)
    let live = true
    const t = setTimeout(() => {
      Promise.all([api('/resources?' + params), api('/categories')])
        .then(([r, c]) => { if (live) { setItems(r); setCats(c); setError('') } })
        .catch(e => live && setError(`Couldn't reach the API: ${e.message}`))
        .finally(() => live && setLoading(false))
    }, 200)
    return () => { live = false; clearTimeout(t) }
  }, [q, category, tag, sort, reload])

  const unlock = () => {
    const token = prompt('Admin token')
    if (!token) return false
    localStorage.setItem('token', token)
    setAdmin(true)
    return true
  }
  const lock = () => { localStorage.removeItem('token'); setAdmin(false) }
  const add = () => (admin || unlock()) && setEditing({})
  const remove = async r => {
    if (!confirm(`Delete "${r.title}"?`)) return
    try { await api(`/resources/${r.id}`, { method: 'DELETE' }); setReload(n => n + 1) }
    catch (e) { alert(e.message) }
  }
  const total = cats.reduce((n, c) => n + c.count, 0)

  return (
    <div className="wrap">
      <header className="hero">
        <div className="box title">
          <h1>The curated <em>little</em> stash</h1>
          <p>Every good link, sorted &amp; easy to find.</p>
          <span className="float f1"><RocketIcon size={56} /></span>
          <span className="float f2"><DangoIcon size={44} /></span>
        </div>
        <div className="box stat">
          <strong>{total}</strong>
          <span>resources</span>
          <small>in {cats.length} categories</small>
        </div>
        <div className="box cta">
          <button className="btn big" onClick={add}><PlusIcon size={28} /> Add a resource</button>
          <button className="btn ghost" onClick={admin ? lock : unlock}>
            {admin ? <><UnlockIcon size={20} /> Lock</> : <><LockIcon size={20} /> Unlock</>}
          </button>
        </div>
      </header>

      <section className="toolbar">
        <label className="box search">
          <SearchIcon size={26} />
          <input value={q} onChange={e => setQ(e.target.value)} placeholder="Search titles, notes, tags, links…" aria-label="Search" />
        </label>
        <label className="box sort">
          <span>Sort</span>
          <select value={sort} onChange={e => setSort(e.target.value)}>
            {SORTS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        </label>
      </section>

      <nav className="chips" aria-label="Categories">
        <button className={`chip ${!category ? 'on' : ''}`} onClick={() => setCategory('')}>All <b>{total}</b></button>
        {cats.map(c => {
          const Icon = iconFor(c.category)
          return (
            <button key={c.category} className={`chip ${category === c.category ? 'on' : ''}`}
              style={{ '--bg': colorFor(c.category) }} onClick={() => setCategory(category === c.category ? '' : c.category)}>
              <Icon size={22} /> {c.category} <b>{c.count}</b>
            </button>
          )
        })}
        {tag && <button className="chip tag-on" onClick={() => setTag('')}>#{tag} <CrossIcon size={16} /></button>}
      </nav>

      {error && <p className="box error" role="alert">{error}</p>}

      {!loading && !error && items.length === 0 ? (
        <div className="box empty">
          <BobaTeaIcon size={96} />
          <h2>Nothing here <em>yet</em></h2>
          <p>{q || category || tag ? 'Try a different search or filter.' : 'Add your first resource to start the stash.'}</p>
        </div>
      ) : (
        <main className="grid">
          {items.map((r, i) => (
            <Card key={r.id} r={r} size={SIZES[i % SIZES.length]} admin={admin}
              onCategory={setCategory} onTag={setTag} onEdit={() => setEditing(r)} onDelete={() => remove(r)} />
          ))}
        </main>
      )}

      {editing && (
        <Editor item={editing} cats={cats} onClose={() => setEditing(null)}
          onSaved={() => { setEditing(null); setReload(n => n + 1) }} />
      )}
    </div>
  )
}

// bento rhythm, repeated down the grid; `dense` flow packs the gaps
// heights are only 2 or 4 rows, so any gap can be filled by a small tile
const SIZES = ['big', 's', 'tall', 's', 'wide', 's', 's', 'tall', 's', 'wide', 's', 'tall']
const STICKER = { s: 34, wide: 64, tall: 84, big: 104 }

function Card({ r, size, admin, onCategory, onTag, onEdit, onDelete }) {
  const Icon = iconFor(r.category)
  const tags = r.tags ? r.tags.split(',') : []
  return (
    <article className={`card ${size}`} style={{ '--bg': colorFor(r.category) }} title={size === 's' ? r.description : undefined}>
      <button className="pill" onClick={() => onCategory(r.category)}>{r.category}</button>
      <div className="cover"><span className="sticker"><Icon size={STICKER[size]} /></span></div>
      <div className="body">
      <h3><a href={r.url} target="_blank" rel="noopener noreferrer">{r.title}</a></h3>
      {r.description && <p>{r.description}</p>}
      {tags.length > 0 && (
        <div className="tags">{tags.map(t => <button key={t} onClick={() => onTag(t)}>#{t}</button>)}</div>
      )}
      <footer>
        <span className="host">{hostOf(r.url)}</span>
        {admin && (
          <span className="actions">
            <button onClick={onEdit} aria-label={`Edit ${r.title}`}><EditIcon size={20} /></button>
            <button onClick={onDelete} aria-label={`Delete ${r.title}`}><CrossIcon size={20} /></button>
          </span>
        )}
      </footer>
      </div>
    </article>
  )
}

function Editor({ item, cats, onClose, onSaved }) {
  const ref = useRef(null)
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  useEffect(() => { ref.current.showModal() }, [])

  const save = async e => {
    e.preventDefault()
    setBusy(true)
    const body = JSON.stringify(Object.fromEntries(new FormData(e.target)))
    try {
      await api(item.id ? `/resources/${item.id}` : '/resources', { method: item.id ? 'PUT' : 'POST', body })
      onSaved()
    } catch (e) { setErr(e.message); setBusy(false) }
  }

  return (
    <dialog ref={ref} onClose={onClose}>
      <form onSubmit={save}>
        <h2>{item.id ? 'Edit' : 'New'} <em>resource</em></h2>
        <label>Title<input name="title" required maxLength={200} defaultValue={item.title} autoFocus /></label>
        <label>Link<input name="url" type="url" required placeholder="https://" defaultValue={item.url} /></label>
        <label>Notes<textarea name="description" rows={3} maxLength={1000} defaultValue={item.description} /></label>
        <div className="row">
          <label>Category
            <input name="category" list="cats" placeholder="design, code, video…" maxLength={40} defaultValue={item.category} />
            <datalist id="cats">{cats.map(c => <option key={c.category} value={c.category} />)}</datalist>
          </label>
          <label>Tags<input name="tags" placeholder="free, ui, book" defaultValue={item.tags?.replaceAll(',', ', ')} /></label>
        </div>
        {err && <p className="error" role="alert">{err}</p>}
        <div className="row end">
          <button type="button" className="btn ghost" onClick={onClose}>Cancel</button>
          <button className="btn primary" disabled={busy}>{busy ? 'Saving…' : 'Save it'}</button>
        </div>
      </form>
    </dialog>
  )
}
