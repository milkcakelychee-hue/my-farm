// 15 · Wiki หน้ารวม (รีดีไซน์) — ค้นหา + 9 หมวด + เปิดล่าสุด
import { useEffect, useState } from 'preact/hooks'
import { query } from './data/gamedb'
import { Chev, Pic, Sve } from './kit'
import { Results } from './wikisearch'

export const WIKI_CATS = [
  { key: 'crops', label: 'พืชผล', img: 'img_pumpkin' },
  { key: 'fish', label: 'ปลา', img: 'img_catfish' },
  { key: 'forage', label: 'ของป่า', img: 'img_leek' },
  { key: 'minerals', label: 'แร่และอัญมณี', img: 'img_amethyst' },
  { key: 'cooking', label: 'อาหารและสูตร', img: 'img_pumpkin_pie' },
  { key: 'machines', label: 'เครื่องจักร', img: 'img_keg' },
  { key: 'buildings', label: 'อาคาร', img: 'img_building_barn' },
  { key: 'npcs', label: 'NPC', img: 'img_npc_abigail' },
  { key: 'monsters', label: 'มอนสเตอร์', img: 'img_bats' },
]

/* ---------- เปิดล่าสุด (เก็บในเครื่อง ไม่ใช่ข้อมูลเซฟ) ---------- */
const KEY = 'wiki-recent'
type Rec = { type: 'item' | 'npc' | 'building' | 'monster'; id: string }
const read = (): Rec[] => { try { return JSON.parse(localStorage.getItem(KEY) || '[]') } catch { return [] } }
/** เรียกทุกครั้งที่ hash เปลี่ยน — จดหน้ารายละเอียดที่เปิด */
export function trackRecent(sub: string) {
  const m = sub.match(/^(item|npc|building|monster)\/(.+)$/)
  if (!m) return
  const r: Rec = { type: m[1] as Rec['type'], id: m[2] }
  try { localStorage.setItem(KEY, JSON.stringify([r, ...read().filter((x) => !(x.type === r.type && x.id === r.id))].slice(0, 8))) } catch {}
}

type Row = Rec & { name_en: string; name_th: string | null; image_id: string | null; pack: string | null; cat: string }
const TYPE_TH: Record<string, string> = { npc: 'NPC', building: 'อาคาร', monster: 'มอนสเตอร์' }
const CAT_TH: Record<string, string> = { Fruit: 'พืชผล', Vegetable: 'พืชผล', Flower: 'พืชผล', Fish: 'ปลา', Forage: 'ของป่า', Mushroom: 'ของป่า', Mineral: 'แร่และอัญมณี', Gem: 'แร่และอัญมณี', Resource: 'แร่และอัญมณี', Cooking: 'อาหารและสูตร', Food: 'อาหารและสูตร', 'Artisan Goods': 'ของแปรรูป', Machine: 'เครื่องจักร', Seed: 'เมล็ด' }
async function resolve(rs: Rec[]): Promise<Row[]> {
  const out: Row[] = []
  for (const r of rs) {
    const sql = r.type === 'item' ? `SELECT name_en, name_th, image_id, content_pack AS pack, category AS cat FROM item WHERE id = ?`
      : r.type === 'npc' ? `SELECT name_en, name_th, image_id, content_pack AS pack, '' AS cat FROM npc WHERE id = ?`
      : r.type === 'building' ? `SELECT name_en, name_th, image_id, content_pack AS pack, '' AS cat FROM building WHERE id = ?`
      : `SELECT name_en, name_th, image_id, NULL AS pack, '' AS cat FROM monster WHERE id = ?`
    const [x] = await query<Omit<Row, keyof Rec>>(sql, [r.id])
    if (x) out.push({ ...r, ...x, cat: (x.cat && (CAT_TH[x.cat] ?? x.cat)) || TYPE_TH[r.type] || '' })
  }
  return out
}

export function WikiHome2() {
  const [q, setQ] = useState('')
  const [recent, setRecent] = useState<Row[] | null>(null)
  useEffect(() => { resolve(read()).then(setRecent, () => setRecent([])) }, [])
  return (
    <div style={{ padding: '56px 16px 24px', display: 'flex', flexDirection: 'column', gap: 18 }}>
      <h1 style={{ fontSize: 34, fontWeight: 700, letterSpacing: '-.02em' }}>Wiki</h1>
      <form onSubmit={(e) => { e.preventDefault(); (document.activeElement as HTMLElement | null)?.blur() }} style={{ margin: 0 }}>
        <label style={{ height: 48, borderRadius: 14, background: 'var(--fill)', display: 'flex', alignItems: 'center', gap: 10, padding: '0 14px' }}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--soft)" stroke-width="2" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="M20 20l-4-4" /></svg>
          <span class="sr">ค้นหาทั้งแอป</span>
          <input type="search" enterKeyHint="search" value={q} onInput={(e) => setQ((e.target as HTMLInputElement).value)} placeholder="ค้นหาพืช ปลา NPC อาคาร…" style={{ flex: 1, border: 0, outline: 'none', background: 'transparent', fontSize: 16 }} />
          {q && <button type="button" aria-label="ล้างคำค้น" onClick={() => setQ('')} style={{ width: 28, height: 28, border: 0, borderRadius: 14, background: '#CFCFCF', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 0 }}><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#FFF" stroke-width="3.5" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg></button>}
        </label>
      </form>
      {q.trim() ? <div style={{ margin: '-8px -16px 0', display: 'flex', flexDirection: 'column' }}><Results q={q} onSet={setQ} /></div> : <>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0,1fr))', gap: 10 }}>
        {WIKI_CATS.map((c) => (
          <a href={`#/1/${c.key}`} style={{ minHeight: 76, border: '1px solid var(--line2)', borderRadius: 14, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 6, textDecoration: 'none', color: 'var(--ink)', padding: '8px 4px' }}>
            <Pic id={c.img} size={36} r={8} />
            <span style={{ fontSize: 12, fontWeight: 600, textAlign: 'center', lineHeight: 1.2 }}>{c.label}</span>
          </a>
        ))}
      </div>
      <div style={{ display: 'flex', flexDirection: 'column' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingBottom: 4 }}>
          <h2 style={{ fontSize: 18, fontWeight: 700 }}>เปิดล่าสุด</h2>
          {!!recent?.length && <button onClick={() => { try { localStorage.removeItem(KEY) } catch {} setRecent([]) }} style={{ height: 32, border: 0, background: 'transparent', fontSize: 13, fontWeight: 600, color: 'var(--soft)' }}>ล้าง</button>}
        </div>
        {recent && recent.length === 0 && <span style={{ fontSize: 14, color: 'var(--mute)', padding: '10px 0' }}>ยังไม่ได้เปิดหน้าไหน</span>}
        {(recent ?? []).map((r) => (
          <a href={`#/1/${r.type}/${r.id}`} style={{ minHeight: 56, display: 'flex', alignItems: 'center', gap: 12, borderBottom: '1px solid var(--line)', textDecoration: 'none', color: 'var(--ink)' }}>
            <Pic id={r.image_id} size={36} r={8} />
            <span style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
              <span style={{ fontSize: 15, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6 }}>{r.name_en}{r.pack === 'sve' && <Sve />}</span>
              <span style={{ fontSize: 12, color: 'var(--mute)' }}>{r.name_th || 'ชื่อไทย'}{r.cat ? ` · ${r.cat}` : ''}</span>
            </span>
            <Chev />
          </a>
        ))}
      </div>
      </>}
    </div>
  )
}
