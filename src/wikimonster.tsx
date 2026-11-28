// รายละเอียดมอนสเตอร์ (รีดีไซน์)
import { useEffect, useState } from 'preact/hooks'
import { query } from './data/gamedb'
import { Back, Empty, NA, Pic, loadPlaceIcons, placeIcon } from './kit'

type M = { id: string; name_en: string; name_th: string | null; image_id: string | null; hp: number | null; damage: number | null; defense: number | null; xp: number | null; locations: string | null; drops: string | null }
const arr = <T,>(v: string | null): T[] => { try { const x = JSON.parse(v ?? '[]'); return Array.isArray(x) ? x : [] } catch { return [] } }

export function WikiMonster({ id }: { id: string }) {
  const [m, setM] = useState<M | null | undefined>(undefined)
  const [items, setItems] = useState<Map<string, { id: string; image_id: string | null; name_th: string | null }>>(new Map())
  const [pm, setPm] = useState<Map<string, string> | null>(null)
  useEffect(() => {
    query<M>(`SELECT id, name_en, name_th, image_id, hp, damage, defense, xp, locations, drops FROM monster WHERE id = ?`, [id]).then(async ([x]) => {
      setM(x ?? null)
      const names = arr<{ item: string }>(x?.drops ?? null).map((d) => d.item)
      if (names.length) {
        const rows = await query<{ id: string; name_en: string; image_id: string | null; name_th: string | null }>(`SELECT id, name_en, image_id, name_th FROM item WHERE name_en IN (${names.map(() => '?').join(',')})`, names)
        setItems(new Map(rows.map((r) => [r.name_en, r])))
      }
    })
    loadPlaceIcons().then(setPm, () => {})
  }, [id])
  if (m === undefined) return null
  if (m === null) return <div style={{ padding: '52px 16px' }}><Back title="" /><Empty>{NA}</Empty></div>
  const locs = arr<string>(m.locations)
  const drops = arr<{ item: string; chance: string }>(m.drops)
  const box = (label: string, v: number | null) => (
    <div style={{ background: 'var(--fill2)', borderRadius: 14, padding: '10px 8px', display: 'flex', flexDirection: 'column', gap: 2, minWidth: 0, alignItems: 'center' }}>
      <span style={{ fontSize: 11, fontWeight: 600, color: 'var(--soft)' }}>{label}</span>
      <span style={{ fontSize: 18, fontWeight: 700 }}>{v ?? '—'}</span>
    </div>
  )
  return (
    <div style={{ padding: '52px 16px 32px', display: 'flex', flexDirection: 'column', gap: 18 }}>
      <Back title="" />
      <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginTop: -8 }}>
        <Pic id={m.image_id} size={64} r={14} />
        <div style={{ display: 'flex', flexDirection: 'column', gap: 2, minWidth: 0 }}>
          <h1 style={{ fontSize: 28, fontWeight: 700, letterSpacing: '-.02em' }}>{m.name_en}</h1>
          <span style={{ fontSize: 14, color: 'var(--mute)' }}>{m.name_th || 'ชื่อไทย'} · มอนสเตอร์</span>
        </div>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0,1fr))', gap: 6 }}>
        {box('HP', m.hp)}{box('ดาเมจ', m.damage)}{box('ป้องกัน', m.defense)}{box('XP', m.xp)}
      </div>
      <div style={{ display: 'flex', flexDirection: 'column' }}>
        <h2 style={{ fontSize: 17, fontWeight: 700, marginBottom: 4 }}>พบที่ไหน</h2>
        {locs.length === 0 ? <Empty>{NA}</Empty> : (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 4 }}>
            {locs.map((p) => {
              const ic = pm && placeIcon(pm, p)
              return (
                <span style={{ minHeight: 32, padding: '4px 10px 4px 5px', borderRadius: 9, background: 'var(--fill2)', display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 13, fontWeight: 600, lineHeight: 1.3 }}>
                  {ic ? <Pic id={ic} size={22} r={5} frame={false} /> : <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="var(--accent)" stroke-width="2.4" aria-hidden="true" style={{ flexShrink: 0, margin: '0 2px' }}><path d="M12 21s-7-6.5-7-12a7 7 0 0114 0c0 5.5-7 12-7 12z" /><circle cx="12" cy="9" r="2.5" /></svg>}{p}
                </span>
              )
            })}
          </div>
        )}
      </div>
      <div style={{ display: 'flex', flexDirection: 'column' }}>
        <h2 style={{ fontSize: 17, fontWeight: 700, marginBottom: 4 }}>ของที่ดรอป</h2>
        {drops.length === 0 ? <Empty>{NA}</Empty> : drops.map((d) => {
          const it = items.get(d.item)
          const inner = <>
            <Pic id={it?.image_id ?? null} size={32} r={7} />
            <span style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
              <span style={{ fontSize: 14, fontWeight: 700 }}>{d.item}</span>
              <span style={{ fontSize: 12, color: 'var(--mute)' }}>{it?.name_th || 'ชื่อไทย'}</span>
            </span>
            <span style={{ fontSize: 14, fontWeight: 700 }}>{d.chance || NA}</span>
          </>
          const st = { minHeight: 52, display: 'flex', alignItems: 'center', gap: 12, borderBottom: '1px solid var(--line)', textDecoration: 'none', color: 'var(--ink)' }
          return it ? <a href={`#/1/item/${it.id}`} style={st}>{inner}</a> : <div style={st}>{inner}</div>
        })}
      </div>
    </div>
  )
}
