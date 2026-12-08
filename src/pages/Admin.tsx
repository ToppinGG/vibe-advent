import { useCallback, useEffect, useMemo, useState } from 'react'
import { adminAddMembers, adminDeleteMember, adminDeletePost, adminDeleteScore, adminListMembers, adminListPosts, adminListScores, adminSetHidden, hasSession, parseMembers, signIn, signOut, type AdminPost, type MemberRow, type ScoreRow } from '../lib/adminApi.ts'
import { friendly, photoUrl, type Game, type Kind } from '../lib/gallery.ts'
import { fmtTime } from '../lib/timer.ts'
import Viewer from '../components/Viewer.tsx'

const KINDS: { key: Kind | 'all'; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'tree', label: 'Trees' },
  { key: 'meme', label: 'Memes' },
  { key: 'gingerbread', label: 'Gingerbread' },
]
type Tab = 'posts' | 'times' | 'members'

export default function Admin() {
  const [authed, setAuthed] = useState(hasSession())
  const [tab, setTab] = useState<Tab>('posts')

  useEffect(() => { document.title = 'Admin | VIBE Advent' }, [])

  if (!authed) return <Login onDone={() => setAuthed(true)} />
  return (
    <div className="adm">
      <header className="adm-head">
        <div>
          <p className="kicker">&quot;VIBE&quot; // Advent admin</p>
          <h1>Admin panel</h1>
        </div>
        <div className="row">
          <a className="btn btn-ghost" href="/">Calendar</a>
          <a className="btn btn-ghost" href="/collage">Collage</a>
          <button type="button" className="btn btn-ghost" onClick={() => { signOut(); setAuthed(false) }}>Sign out</button>
        </div>
      </header>
      <nav className="adm-tabs" role="tablist" aria-label="Admin sections">
        {([['posts', 'Pictures'], ['times', 'Times'], ['members', 'Usernames']] as const).map(([k, l]) => (
          <button key={k} type="button" role="tab" aria-selected={tab === k} className={`chip${tab === k ? ' on' : ''}`} onClick={() => setTab(k)}>{l}</button>
        ))}
      </nav>
      {tab === 'posts' ? <Posts onExpired={() => setAuthed(false)} /> : tab === 'times' ? <Times onExpired={() => setAuthed(false)} /> : <Members onExpired={() => setAuthed(false)} />}
    </div>
  )
}

function Login({ onDone }: { onDone: () => void }) {
  const [user, setUser] = useState('')
  const [pass, setPass] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const go = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setErr('')
    try {
      await signIn(user, pass)
      onDone()
    } catch (x) {
      setErr(x instanceof Error ? x.message : 'Could not sign in.')
      setBusy(false)
    }
  }
  return (
    <div className="adm adm-login">
      <form className="login-card" onSubmit={go}>
        <p className="kicker">&quot;VIBE&quot; // Advent admin</p>
        <h1>Sign in</h1>
        <label className="lbl">Username<input className="field" value={user} autoComplete="username" onChange={(e) => setUser(e.target.value)} autoFocus /></label>
        <label className="lbl">Password<input className="field" type="password" value={pass} autoComplete="current-password" onChange={(e) => setPass(e.target.value)} /></label>
        <button type="submit" className="btn" disabled={busy || !user.trim() || !pass}>{busy ? 'Signing in...' : 'Sign in'}</button>
        <p className="note" role="alert">{err}</p>
      </form>
    </div>
  )
}

// ---------- pictures ----------
function Posts({ onExpired }: { onExpired: () => void }) {
  const [posts, setPosts] = useState<AdminPost[] | null>(null)
  const [kind, setKind] = useState<Kind | 'all'>('all')
  const [showHidden, setShowHidden] = useState(true)
  const [q, setQ] = useState('')
  const [err, setErr] = useState('')
  const [asking, setAsking] = useState<string | null>(null)
  const [busy, setBusy] = useState<string | null>(null)
  const [open, setOpen] = useState<number | null>(null)

  const fail = useCallback((e: unknown) => {
    const m = e instanceof Error ? e.message : ''
    if (/expired|Sign in/i.test(m)) return onExpired()
    setErr(friendly(e))
  }, [onExpired])
  const load = useCallback(() => { adminListPosts().then((p) => { setPosts(p); setErr('') }).catch(fail) }, [fail])
  useEffect(load, [load])

  const shown = useMemo(() => (posts ?? []).filter((p) => (kind === 'all' || p.kind === kind) && (showHidden || !p.hidden) && (!q.trim() || `${p.author} ${p.caption ?? ''}`.toLowerCase().includes(q.trim().toLowerCase()))), [posts, kind, showHidden, q])
  const hiddenCount = (posts ?? []).filter((p) => p.hidden).length

  const toggle = async (p: AdminPost) => {
    setBusy(p.id)
    try { await adminSetHidden(p.id, !p.hidden); setPosts((l) => l?.map((x) => (x.id === p.id ? { ...x, hidden: !p.hidden } : x)) ?? l) } catch (e) { fail(e) }
    setBusy(null)
  }
  const remove = async (p: AdminPost) => {
    setBusy(p.id)
    try { await adminDeletePost(p); setPosts((l) => l?.filter((x) => x.id !== p.id) ?? l); setAsking(null) } catch (e) { fail(e) }
    setBusy(null)
  }

  return (
    <section aria-label="Pictures">
      <div className="adm-bar">
        <div className="chips">
          {KINDS.map((k) => <button key={k.key} type="button" className={`chip${kind === k.key ? ' on' : ''}`} aria-pressed={kind === k.key} onClick={() => setKind(k.key)}>{k.label}</button>)}
        </div>
        <input className="field adm-search" placeholder="Search by name or caption" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search pictures" />
        <label className="check"><input type="checkbox" checked={showHidden} onChange={(e) => setShowHidden(e.target.checked)} /> Show hidden ({hiddenCount})</label>
        <button type="button" className="btn btn-ghost" onClick={load}>Refresh</button>
      </div>
      <p className="note">{posts ? `${shown.length} of ${posts.length} pictures` : 'Loading...'}</p>
      {err && <p className="note" role="alert">{err}</p>}
      {posts && shown.length === 0 && !err && <p className="note">Nothing here yet.</p>}
      <ul className="adm-grid">
        {shown.map((p, i) => (
          <li key={p.id} className={`adm-card${p.hidden ? ' is-hidden' : ''}`}>
            <button type="button" className="adm-thumb" onClick={() => setOpen(i)} aria-label={`Open ${p.author}'s picture`}>
              <img src={photoUrl(p.thumb_path)} alt={p.caption ?? `${p.kind} by ${p.author}`} loading="lazy" />
              {p.hidden && <span className="badge">Hidden</span>}
            </button>
            <div className="adm-meta">
              <strong>{p.author}</strong>
              <span>{p.kind} // {new Date(p.created_at).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</span>
              {p.caption && <em>{p.caption}</em>}
            </div>
            <div className="row">
              {asking === p.id ? (
                <>
                  <button type="button" className="btn btn-danger" disabled={busy === p.id} onClick={() => remove(p)}>{busy === p.id ? 'Deleting...' : 'Yes, delete'}</button>
                  <button type="button" className="btn btn-ghost" onClick={() => setAsking(null)}>Cancel</button>
                </>
              ) : (
                <>
                  <button type="button" className="btn btn-ghost" disabled={busy === p.id} onClick={() => toggle(p)}>{p.hidden ? 'Show' : 'Hide'}</button>
                  <button type="button" className="btn btn-ghost btn-warn" onClick={() => setAsking(p.id)}>Delete</button>
                </>
              )}
            </div>
          </li>
        ))}
      </ul>
      {open !== null && <Viewer posts={shown} index={open} onIndex={setOpen} onClose={() => setOpen(null)} />}
    </section>
  )
}

// ---------- leaderboard times ----------
const GAMES: { key: Game | 'all'; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'spot', label: 'Spot the Difference' },
  { key: 'puzzle', label: 'Puzzle' },
  { key: 'wordsearch', label: 'Word Search' },
]
function Times({ onExpired }: { onExpired: () => void }) {
  const [rows, setRows] = useState<ScoreRow[] | null>(null)
  const [game, setGame] = useState<Game | 'all'>('all')
  const [q, setQ] = useState('')
  const [err, setErr] = useState('')
  const [asking, setAsking] = useState<string | null>(null)

  const fail = useCallback((e: unknown) => {
    const m = e instanceof Error ? e.message : ''
    if (/expired|Sign in/i.test(m)) return onExpired()
    setErr(friendly(e))
  }, [onExpired])
  const load = useCallback(() => { adminListScores().then((r) => { setRows(r); setErr('') }).catch(fail) }, [fail])
  useEffect(load, [load])

  const shown = useMemo(() => (rows ?? []).filter((r) => (game === 'all' || r.game === game) && (!q.trim() || r.author.toLowerCase().includes(q.trim().toLowerCase()))).sort((a, b) => a.game.localeCompare(b.game) || a.seconds - b.seconds), [rows, game, q])
  const del = async (r: ScoreRow) => {
    try { await adminDeleteScore(r.id); setRows((l) => l?.filter((x) => x.id !== r.id) ?? l); setAsking(null) } catch (e) { fail(e) }
  }

  return (
    <section aria-label="Times">
      <div className="adm-bar">
        <div className="chips">
          {GAMES.map((g) => <button key={g.key} type="button" className={`chip${game === g.key ? ' on' : ''}`} aria-pressed={game === g.key} onClick={() => setGame(g.key)}>{g.label}</button>)}
        </div>
        <input className="field adm-search" placeholder="Search by name" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search times" />
        <button type="button" className="btn btn-ghost" onClick={load}>Refresh</button>
      </div>
      <p className="note">{rows ? `${shown.length} saved times. Every try is listed here; the public board shows each person's best.` : 'Loading...'}</p>
      {err && <p className="note" role="alert">{err}</p>}
      <ul className="member-rows">
        {shown.map((r) => (
          <li key={r.id}>
            <span><strong>{r.author}</strong><em>{r.game} // {fmtTime(r.seconds)} // {new Date(r.created_at).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</em></span>
            {asking === r.id ? (
              <span className="row">
                <button type="button" className="btn btn-danger" onClick={() => del(r)}>Yes, delete</button>
                <button type="button" className="btn btn-ghost" onClick={() => setAsking(null)}>Cancel</button>
              </span>
            ) : (
              <button type="button" className="btn btn-ghost btn-warn" onClick={() => setAsking(r.id)} aria-label={`Delete ${r.author}'s time`}>Delete</button>
            )}
          </li>
        ))}
      </ul>
    </section>
  )
}

// ---------- usernames ----------
function Members({ onExpired }: { onExpired: () => void }) {
  const [rows, setRows] = useState<MemberRow[] | null>(null)
  const [text, setText] = useState('')
  const [q, setQ] = useState('')
  const [msg, setMsg] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)

  const fail = useCallback((e: unknown) => {
    const m = e instanceof Error ? e.message : ''
    if (/expired|Sign in/i.test(m)) return onExpired()
    setErr(friendly(e))
  }, [onExpired])
  const load = useCallback(() => { adminListMembers().then((m) => { setRows(m); setErr('') }).catch(fail) }, [fail])
  useEffect(load, [load])

  const parsed = useMemo(() => parseMembers(text), [text])
  const add = async () => {
    if (parsed.rows.length === 0) return
    setBusy(true)
    setMsg('')
    try {
      await adminAddMembers(parsed.rows)
      setMsg(`Saved ${parsed.rows.length} username${parsed.rows.length === 1 ? '' : 's'}.${parsed.bad.length ? ` Skipped: ${parsed.bad.join(', ')}.` : ''}`)
      setText('')
      load()
    } catch (e) { fail(e) }
    setBusy(false)
  }
  const del = async (u: string) => {
    try { await adminDeleteMember(u); setRows((l) => l?.filter((x) => x.username !== u) ?? l) } catch (e) { fail(e) }
  }
  const shown = (rows ?? []).filter((m) => !q.trim() || `${m.username} ${m.name ?? ''}`.toLowerCase().includes(q.trim().toLowerCase()))

  return (
    <section aria-label="Usernames" className="members">
      <div className="members-add">
        <h2>Add usernames</h2>
        <p className="note">One per line, with the full name if you want it. People type their name when they share a picture and these show up as suggestions.</p>
        <textarea className="field" rows={7} value={text} placeholder={'varseana Sean Vargas\narguesha Sharon Solano\nfiorejr'} onChange={(e) => setText(e.target.value)} aria-label="Usernames to add" />
        <div className="row">
          <button type="button" className="btn" disabled={busy || parsed.rows.length === 0} onClick={add}>{busy ? 'Saving...' : `Add ${parsed.rows.length || ''} username${parsed.rows.length === 1 ? '' : 's'}`}</button>
          {parsed.bad.length > 0 && <span className="note">Not valid: {parsed.bad.join(', ')}</span>}
        </div>
        <p className="note" role="status">{msg}</p>
      </div>
      <div className="members-list">
        <div className="adm-bar">
          <h2>Team list ({rows ? rows.length : '...'})</h2>
          <input className="field adm-search" placeholder="Search" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search usernames" />
        </div>
        {err && <p className="note" role="alert">{err}</p>}
        {rows && rows.length === 0 && <p className="note">No usernames yet.</p>}
        <ul className="member-rows">
          {shown.map((m) => (
            <li key={m.username}>
              <span><strong>{m.username}</strong>{m.name && <em>{m.name}</em>}</span>
              <button type="button" className="btn btn-ghost btn-warn" onClick={() => del(m.username)} aria-label={`Remove ${m.username}`}>Remove</button>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
