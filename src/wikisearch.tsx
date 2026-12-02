// ผลค้นหาทั้งแอป (รีดีไซน์) — แยกหมวด · ส่วนที่ตรงคำค้นเป็นตัวหนา · ไม่พบ + เดาคำใกล้เคียง
import { useEffect, useState } from 'preact/hooks'
import { query } from './data/gamedb'
import { Chev, Empty, Pic, Sve } from './kit'

type Hit = { type: string; id: string; name_en: string; name_th: string | null; image_id: string | null; pack: string | null; cat: string | null }
const GROUP: Record<string, string> = { Fruit: 'พืชผล', Vegetable: 'พืชผล', Flower: 'พืชผล', Seed: 'เมล็ด', Fish: 'ปลา', Forage: 'ของป่า', Mushroom: 'ของป่า', Mineral: 'แร่และอัญมณี', Gem: 'แร่และอัญมณี', Cooking: 'อาหารและสูตร', Food: 'อาหารและสูตร', 'Artisan Goods': 'ของแปรรูป', Machine: 'เครื่องจักร', npc: 'NPC', building: 'อาคาร', monster: 'มอนสเตอร์' }
const ORDER = ['พืชผล', 'ปลา', 'ของป่า', 'แร่และอัญมณี', 'อาหารและสูตร', 'ของแปรรูป', 'เครื่องจักร', 'อาคาร', 'NPC', 'มอนสเตอร์', 'เมล็ด', 'อื่น ๆ']
let all: Promise<Hit[]> | null = null
const loadAll = () => (all ??= query<Hit>(`
  SELECT 'item' AS type, id, name_en, name_th, image_id, content_pack AS pack, category AS cat FROM item WHERE category IS NULL OR category <> 'Furniture'
  UNION ALL SELECT 'npc', id, name_en, name_th, image_id, content_pack, 'npc' FROM npc WHERE name_en NOT LIKE 'Wiki Style%'
  UNION ALL SELECT 'building', id, name_en, name_th, image_id, content_pack, 'building' FROM building
  UNION ALL SELECT 'monster', id, name_en, name_th, image_id, NULL, 'monster' FROM monster WHERE name_en NOT LIKE 'Wiki Style%'`))

function dist(a: string, b: string) {
  const d = Array.from({ length: b.length + 1 }, (_, i) => i)
  for (let i = 1; i <= a.length; i++) { let p = d[0]; d[0] = i; for (let j = 1; j <= b.length; j++) { const t = d[j]; d[j] = Math.min(d[j] + 1, d[j - 1] + 1, p + (a[i - 1] === b[j - 1] ? 0 : 1)); p = t } }
  return d[b.length]
}
function Hl({ text, q }: { text: string; q: string }) {
  const i = text.toLowerCase().indexOf(q.toLowerCase())
  if (i < 0 || !q) return <span style={{ fontWeight: 700 }}>{text}</span>
  return <span>{text.slice(0, i) && <span style={{ fontWeight: 500 }}>{text.slice(0, i)}</span>}<span style={{ fontWeight: 800 }}>{text.slice(i, i + q.length)}</span><span style={{ fontWeight: 500 }}>{text.slice(i + q.length)}</span></span>
}

/** ผลค้นหา (ใช้ทั้งในหน้า Wiki หน้ารวมขณะพิมพ์ และหน้าผลค้นหา) */
export function Results({ q, onSet }: { q: string; onSet: (v: string) => void }) {
  const [rows, setRows] = useState<Hit[] | null>(null)
  const [open, setOpen] = useState<Set<string>>(new Set())
  useEffect(() => { loadAll().then(setRows, () => setRows([])) }, [])
  const t = q.trim().toLowerCase()
  const hits = !t ? [] : (rows ?? []).filter((r) => r.name_en.toLowerCase().includes(t) || (r.name_th ?? '').toLowerCase().includes(t))
  const groups = new Map<string, Hit[]>()
  for (const h of hits) { const g = GROUP[h.cat ?? ''] ?? 'อื่น ๆ'; groups.set(g, [...(groups.get(g) ?? []), h]) }
  const guess = t && rows && !hits.length ? rows.reduce<{ h: Hit; d: number } | null>((best, r) => { const d = dist(t, r.name_en.toLowerCase()); return !best || d < best.d ? { h: r, d } : best }, null) : null
  const href = (h: Hit) => `#/1/${h.type === 'item' ? 'item' : h.type}/${h.id}`
  const submit = onSet
  return (
    <>
      {t && hits.length > 0 && <span style={{ fontSize: 13, color: 'var(--soft)', padding: '8px 16px 0' }}>พบ {hits.length} รายการ</span>}
      {rows == null ? <div style={{ padding: 16 }}><Empty>กำลังโหลด…</Empty></div> : t && hits.length === 0 ? (
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 10, padding: '60px 32px', textAlign: 'center' }}>
          <div style={{ width: 56, height: 56, borderRadius: 28, background: 'var(--fill)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="var(--soft)" stroke-width="2" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="M20 20l-4-4M8 11h6" /></svg></div>
          <h2 style={{ fontSize: 18, fontWeight: 700 }}>ไม่พบ "{q.trim()}"</h2>
          <p style={{ margin: 0, fontSize: 14, color: 'var(--soft)', lineHeight: 1.5 }}>ลองพิมพ์ชื่อภาษาอังกฤษหรือไทยให้สั้นลง</p>
          {guess && guess.d <= Math.max(2, Math.floor(t.length / 3)) && <button onClick={() => submit(guess.h.name_en)} style={{ marginTop: 6, minHeight: 44, padding: '0 14px', borderRadius: 12, border: '1px solid var(--line2)', background: '#FFF', fontSize: 14, fontWeight: 600 }}>หมายถึง <b>{guess.h.name_en}</b> ใช่ไหม</button>}
        </div>
      ) : (
        <div style={{ padding: '4px 16px 24px', display: 'flex', flexDirection: 'column', gap: 14 }}>
          {ORDER.filter((g) => groups.has(g)).map((g) => {
            const list = groups.get(g)!
            const more = list.length > 4 && !open.has(g)
            return (
              <div style={{ display: 'flex', flexDirection: 'column' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--mute)', letterSpacing: '.06em' }}>{g} · {list.length}</span>
                  {more && <button onClick={() => setOpen(new Set([...open, g]))} style={{ height: 30, border: 0, background: 'transparent', fontSize: 12, fontWeight: 700, color: 'var(--accent)' }}>ดูทั้งหมด</button>}
                </div>
                {(more ? list.slice(0, 4) : list).map((h) => (
                  <a href={href(h)} style={{ minHeight: 56, display: 'flex', alignItems: 'center', gap: 12, borderBottom: '1px solid var(--line)', textDecoration: 'none', color: 'var(--ink)' }}>
                    <Pic id={h.image_id} size={36} r={8} />
                    <span style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
                      <span style={{ fontSize: 15, display: 'flex', alignItems: 'center', gap: 6 }}><Hl text={h.name_en} q={q.trim()} />{h.pack === 'sve' && <Sve />}</span>
                      <span style={{ fontSize: 12, color: 'var(--mute)' }}>{h.name_th || 'ชื่อไทย'}</span>
                    </span>
                    <Chev />
                  </a>
                ))}
              </div>
            )
          })}
        </div>
      )}
    </>
  )
}

export function WikiSearch({ q: q0 }: { q: string }) {
  const [q, setQ] = useState(q0)
  const submit = (v: string) => { setQ(v); history.replaceState(null, '', `#/1/search/${encodeURIComponent(v)}`) }
  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100%' }}>
      <div style={{ padding: '52px 16px 0', display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <label style={{ flex: 1, height: 48, borderRadius: 14, background: 'var(--fill)', display: 'flex', alignItems: 'center', gap: 10, padding: '0 12px', border: '1.5px solid var(--ink)' }}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="M20 20l-4-4" /></svg>
            <span class="sr">ค้นหาทั้งแอป</span>
            <input type="search" autoFocus={!q0} value={q} onInput={(e) => submit((e.target as HTMLInputElement).value)} style={{ flex: 1, border: 0, outline: 'none', background: 'transparent', fontSize: 16 }} />
            {q && <button aria-label="ล้างคำค้น" onClick={() => submit('')} style={{ width: 28, height: 28, border: 0, borderRadius: 14, background: '#CFCFCF', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 0 }}><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#FFF" stroke-width="3.5" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg></button>}
          </label>
          <button onClick={() => { location.hash = '#/1' }} style={{ height: 44, padding: '0 4px', border: 0, background: 'transparent', fontSize: 15, fontWeight: 600 }}>ยกเลิก</button>
        </div>
      </div>
      <Results q={q} onSet={submit} />
    </div>
  )
}
