// the shared gallery. it lives in the same Supabase project as the other team apps, in its own
// schema `advent` (see supabase/advent.sql). we talk to it with plain fetch so the page does not
// need the supabase client library.
//
// the publishable key is PUBLIC by design (it ships in the bundle). what protects the data is
// row level security + the storage policies, not the key.
const DEFAULT_URL = 'https://turbsofuturtlbdsabfu.supabase.co'
const DEFAULT_KEY = 'sb_publishable_8Aw2RH64oUjhpq6R_gLRSw_HdCzbwfZ'
const SB_URL = (import.meta.env.VITE_SUPABASE_URL as string | undefined) || DEFAULT_URL
const KEY = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined) || DEFAULT_KEY
const BUCKET = 'advent-photos'

export type Kind = 'tree' | 'meme' | 'gingerbread'
export interface Post {
  id: string
  kind: Kind
  author: string
  caption: string | null
  storage_path: string
  thumb_path: string
  created_at: string
}

const auth = { apikey: KEY, Authorization: `Bearer ${KEY}` }

export const photoUrl = (path: string): string => `${SB_URL}/storage/v1/object/public/${BUCKET}/${path}`

/** pulls the readable part out of a PostgREST / storage error body */
async function failure(r: Response): Promise<Error> {
  let msg = `${r.status}`
  try {
    const j = await r.json()
    msg = String(j.message ?? j.error ?? j.hint ?? msg)
  } catch { /* not json */ }
  return new Error(msg)
}

export async function listPosts(kind: Kind, limit = 60): Promise<Post[]> {
  const q = `kind=eq.${kind}&hidden=eq.false&select=id,kind,author,caption,storage_path,thumb_path,created_at&order=created_at.desc&limit=${limit}`
  const r = await fetch(`${SB_URL}/rest/v1/posts?${q}`, { headers: { ...auth, 'Accept-Profile': 'advent' } })
  if (!r.ok) throw await failure(r)
  return r.json()
}

async function put(path: string, blob: Blob) {
  const r = await fetch(`${SB_URL}/storage/v1/object/${BUCKET}/${path}`, {
    method: 'POST',
    headers: { ...auth, 'Content-Type': 'image/jpeg', 'Cache-Control': 'max-age=31536000' },
    body: blob,
  })
  if (!r.ok) throw await failure(r)
}

/** uploads the full picture + thumbnail, then writes the row */
export async function sharePost(p: { kind: Kind; author: string; caption: string; full: Blob; thumb: Blob }): Promise<void> {
  const id = crypto.randomUUID()
  const storage_path = `${p.kind}/${id}.jpg`
  const thumb_path = `${p.kind}/${id}-t.jpg`
  await put(storage_path, p.full)
  await put(thumb_path, p.thumb)
  const r = await fetch(`${SB_URL}/rest/v1/posts`, {
    method: 'POST',
    headers: { ...auth, 'Content-Type': 'application/json', 'Content-Profile': 'advent', Prefer: 'return=minimal' },
    body: JSON.stringify({ id, kind: p.kind, author: p.author.trim(), caption: p.caption.trim() || null, storage_path, thumb_path }),
  })
  if (!r.ok) throw await failure(r)
}

/** moderation: hide or show a post. needs the secret mod key from the advent.settings table */
export async function setHidden(id: string, key: string, hidden: boolean): Promise<void> {
  const r = await fetch(`${SB_URL}/rest/v1/rpc/set_hidden`, {
    method: 'POST',
    headers: { ...auth, 'Content-Type': 'application/json', 'Content-Profile': 'advent' },
    body: JSON.stringify({ p_id: id, p_key: key, p_hidden: hidden }),
  })
  if (!r.ok) throw await failure(r)
}

/** turns a raw error into something a person can act on */
export function friendly(e: unknown): string {
  const m = e instanceof Error ? e.message : String(e)
  if (m.includes('too_many_posts')) return 'You already shared 5 pictures here. That is the limit.'
  if (m.includes('slow_down')) return 'Lots of pictures right now. Try again in a few minutes.'
  if (m.includes('not_allowed')) return 'That moderation key is not right.'
  if (/Failed to fetch|NetworkError|Load failed/i.test(m)) return 'No connection. Check your internet and try again.'
  return 'The gallery is not available right now. You can still save your picture and post it in #vibe-sepo.'
}
