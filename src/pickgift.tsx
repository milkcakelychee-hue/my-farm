// 11 · ให้ของขวัญ — เลือก NPC แล้วเลือกของที่ชอบมาก (ไม่มีระบบหัวใจ)
import { useEffect, useState } from 'preact/hooks'
import { query } from './data/gamedb'
import { useSave } from './data/useSave'
import { Back, Empty, NA, Pic, Primary, Sve } from './kit'

type Npc = { id: string; name_en: string; image_id: string | null; pack: string; birthday_season: string | null; birthday_day: number | null; romance: string | null }
type Gift = { item_id: string; name_en: string; image_id: string | null }
let npcCache: Promise<Npc[]> | null = null
export const loadNpcs = () => (npcCache ??= query<Npc>(`SELECT id, name_en, image_id, content_pack AS pack, birthday_season, birthday_day, (SELECT kind FROM npc_romance r WHERE r.npc_id = npc.id) AS romance FROM npc
  WHERE id IN (SELECT DISTINCT npc_id FROM gift_taste) AND name_en NOT LIKE 'Wiki Style%' ORDER BY name_en`))
export const lovedGifts = (npc: string) => query<Gift>(`SELECT g.item_id, i.name_en, i.image_id FROM gift_taste g JOIN item i ON i.id = g.item_id WHERE g.npc_id = ? AND g.taste = 'love' ORDER BY i.name_en`, [npc])
const GROUPS: [string, string][] = [['bachelor', 'แต่งงานได้ · ผู้ชาย'], ['bachelorette', 'แต่งงานได้ · ผู้หญิง'], ['other', 'คนอื่น ๆ']]
export const giftDraft = { npc: '', items: [] as string[] }

export function PickGift() {
  const s = useSave()
  const [npcs, setNpcs] = useState<Npc[] | null>(null)
  const [q, setQ] = useState('')
  const [npc, setNpc] = useState(giftDraft.npc)
  const [gifts, setGifts] = useState<Gift[] | null>(null)
  const [items, setItems] = useState<string[]>(giftDraft.items)
  useEffect(() => { loadNpcs().then(setNpcs, () => setNpcs([])) }, [])
  useEffect(() => { if (npc) { setGifts(null); lovedGifts(npc).then(setGifts, () => setGifts([])) } }, [npc])
  if (!s) return null
  const cur = npcs?.find((x) => x.id === npc)
  const list = (npcs ?? []).filter((x) => x.name_en.toLowerCase().includes(q.trim().toLowerCase()))
  const pickNpc = (id: string) => { if (id === npc) { setNpc(''); setItems([]) } else { setNpc(id); setItems([]) } }
  const tile = (x: Npc) => {
    const on = x.id === npc
    const bday = x.birthday_season === s.date.season && x.birthday_day === s.date.day
    return (
      <button aria-pressed={on} onClick={() => pickNpc(x.id)} style={{ position: 'relative', minHeight: 84, borderRadius: 14, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 6, padding: '6px 2px', background: '#FFF', border: on ? '1.5px solid var(--ink)' : '1px solid var(--line2)' }}>
        <Pic id={x.image_id} size={40} r={9} frame={false} />
        <span style={{ fontSize: 12, fontWeight: 600, maxWidth: '100%', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{x.name_en}</span>
        {x.pack === 'sve' && <span style={{ position: 'absolute', top: 4, right: 4 }}><Sve small /></span>}
        {bday && <span aria-label="วันเกิดวันนี้" style={{ position: 'absolute', top: 5, left: 5, display: 'flex' }}><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--accent)" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 11h16v9H4zM3 7h18v4H3zM12 7v13M12 7c-2-4-6-4-6-1.5S12 7 12 7zm0 0c2-4 6-4 6-1.5S12 7 12 7" /></svg></span>}
      </button>
    )
  }
  const panel = () => cur && (
    <div style={{ gridColumn: '1 / -1', background: 'var(--fill2)', borderRadius: 14, padding: 12, display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
        <span style={{ fontSize: 14, fontWeight: 700 }}>{cur.name_en} ชอบมาก</span>
        <span style={{ fontSize: 12, color: 'var(--mute)' }}>แตะเลือกของที่จะให้</span>
      </div>
      {gifts == null ? <Empty>กำลังโหลด…</Empty> : gifts.length === 0 ? <Empty>{NA}</Empty> : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, minmax(0,1fr))', gap: 6 }}>
          {gifts.map((g) => {
            const on = items.includes(g.item_id)
            return <button aria-label={g.name_en} aria-pressed={on} onClick={() => setItems(on ? items.filter((i) => i !== g.item_id) : [...items, g.item_id])} style={{ aspectRatio: '1', padding: 0, borderRadius: 10, display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#FFF', border: on ? '1.5px solid var(--accent)' : '1px solid var(--line2)' }}><Pic id={g.image_id} size={28} r={6} frame={false} /></button>
          })}
        </div>
      )}
    </div>
  )
  return (
    <div style={{ minHeight: '100%', display: 'flex', flexDirection: 'column' }}>
      <div style={{ padding: '52px 16px 0', display: 'flex', flexDirection: 'column', gap: 14 }}>
        <Back title="ให้ของขวัญ" />
        <label style={{ height: 44, borderRadius: 12, background: 'var(--fill)', display: 'flex', alignItems: 'center', gap: 8, padding: '0 12px' }}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--mute)" stroke-width="2" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="M20 20l-4-4" /></svg>
          <span class="sr">ค้นหา NPC</span>
          <input value={q} onInput={(e) => setQ((e.target as HTMLInputElement).value)} placeholder="ค้นหา NPC" style={{ flex: 1, border: 0, outline: 'none', background: 'transparent', fontSize: 15 }} />
        </label>
      </div>
      <div style={{ flex: 1, padding: '14px 16px 16px', display: 'flex', flexDirection: 'column', gap: 16 }}>
        {npcs == null ? <Empty>กำลังโหลด…</Empty> : GROUPS.map(([kind, title]) => {
          const g = list.filter((x) => (x.romance ?? 'other') === kind)
          if (!g.length) return null
          const at = g.findIndex((x) => x.id === npc)
          const panelAfter = at < 0 ? -1 : Math.min(g.length - 1, Math.floor(at / 4) * 4 + 3)
          return (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--mute)', letterSpacing: '.06em' }}>{title} · {g.length}</span>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0,1fr))', gap: 8 }}>
                {g.map((x, i) => [tile(x), i === panelAfter && panel()])}
              </div>
            </div>
          )
        })}
      </div>
      <div style={{ position: 'sticky', bottom: 0, background: '#FFF', padding: '12px 16px 16px', borderTop: '1px solid var(--line)', display: 'flex', flexDirection: 'column', gap: 10 }}>
        <span style={{ fontSize: 13, color: 'var(--soft)' }}>{cur ? `ให้ ${cur.name_en} · ${items.length} ชิ้น` : 'เลือก NPC ก่อน'}</span>
        <Primary onClick={cur && items.length ? () => { giftDraft.npc = npc; giftDraft.items = items; location.hash = '#/0/add/gift/review' } : undefined} style={{ opacity: cur && items.length ? 1 : 0.4 }}>ถัดไป: ตรวจรายการงาน</Primary>
      </div>
    </div>
  )
}
