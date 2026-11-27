// 10 · อัปเกรดเครื่องมือ — ตั้งขั้นที่มีในหน้านี้ (เก็บในเซฟ tool_levels) แล้วติ๊กอันที่จะอัป
import { useEffect, useState } from 'preact/hooks'
import { query } from './data/gamedb'
import { Back, Empty, n, Pic, Primary } from './kit'

export type Up = { tool: string; level: string; gold: number; bar_item_id: string | null; bar_qty: number | null; bar_name: string | null; bar_img: string | null }
let cache: Promise<Up[]> | null = null
export const loadUpgrades = () => (cache ??= query<Up>(`SELECT t.tool, t.level, t.gold, t.bar_item_id, t.bar_qty, i.name_en AS bar_name, i.image_id AS bar_img
  FROM tool_upgrade t LEFT JOIN item i ON i.id = t.bar_item_id ORDER BY t.rowid`))
/** ขั้นของแต่ละเครื่องมือตามลำดับราคา (ขั้นแรกในตาราง = ขั้นที่ 1) */
export const toolLevels = (ups: Up[]) => {
  const m = new Map<string, Up[]>()
  for (const u of ups) m.set(u.tool, [...(m.get(u.tool) ?? []), u])
  for (const [k, v] of m) m.set(k, v.sort((a, b) => a.gold - b.gold))
  return m
}
export const toolDraft = { picks: {} as Record<string, number> }   // เครื่องมือ -> index ขั้นที่จะอัป (ใน toolLevels)

export function PickTools() {
  const [ups, setUps] = useState<Up[] | null>(null)
  const [picks, setPicks] = useState<Record<string, number>>({ ...toolDraft.picks })
  useEffect(() => { loadUpgrades().then(setUps, () => setUps([])) }, [])
  const tools = toolLevels(ups ?? [])
  const count = Object.keys(picks).length
  const chip = { height: 24, padding: '0 6px 0 3px', borderRadius: 6, background: 'var(--fill2)', fontSize: 12, fontWeight: 600, display: 'flex', alignItems: 'center', gap: 3 }
  const tap = (t: string, i: number) => { const x = { ...picks }; x[t] === i ? delete x[t] : (x[t] = i); setPicks(x) }
  return (
    <div style={{ minHeight: '100%', display: 'flex', flexDirection: 'column' }}>
      <div style={{ padding: '52px 16px 0', display: 'flex', flexDirection: 'column', gap: 4 }}>
        <Back title="อัปเกรดเครื่องมือ" />
        <span style={{ fontSize: 13, color: 'var(--soft)', paddingLeft: 52 }}>แตะขั้นที่จะอัป แตะซ้ำเพื่อยกเลิก</span>
      </div>
      <div style={{ flex: 1, padding: '8px 16px 16px' }}>
        {ups == null ? <Empty>กำลังโหลด…</Empty> : [...tools].map(([t, levels]) => {
          const sel = picks[t], target = sel == null ? null : levels[sel]
          return (
            <div style={{ padding: '12px 0', borderBottom: '1px solid var(--line)', display: 'flex', flexDirection: 'column', gap: 10 }}>
              <span style={{ fontSize: 15, fontWeight: 700 }}>{t}</span>
              <div style={{ display: 'grid', gridTemplateColumns: `repeat(${levels.length}, minmax(0,1fr))`, gap: 4 }}>
                {levels.map((l, i) => (
                  <button aria-pressed={i === sel} onClick={() => tap(t, i)} style={{ height: 34, borderRadius: 8, fontSize: 12, fontWeight: 600, padding: 0, background: i === sel ? 'var(--ink)' : '#FFF', color: i === sel ? '#FFF' : 'var(--ink2)', border: i === sel ? 0 : '1px solid var(--line2)' }}>{l.level}</button>
                ))}
              </div>
              {target && (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, alignItems: 'center' }}>
                  <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--accent)', marginRight: 2 }}>อัปเป็น {target.level} ใช้</span>
                  <span style={{ ...chip, padding: '0 6px' }}>{n(target.gold)}g</span>
                  {target.bar_item_id && <span style={chip}><Pic id={target.bar_img} size={18} r={4} alt="" />{target.bar_name} ×{target.bar_qty}</span>}
                </div>
              )}
            </div>
          )
        })}
      </div>
      <div style={{ position: 'sticky', bottom: 0, background: '#FFF', padding: '12px 16px 16px', borderTop: '1px solid var(--line)', display: 'flex', flexDirection: 'column', gap: 10 }}>
        <span style={{ fontSize: 13, color: 'var(--soft)' }}>เลือก {count} เครื่องมือ</span>
        <Primary onClick={count ? () => { toolDraft.picks = picks; location.hash = '#/0/add/tools/review' } : undefined} style={{ opacity: count ? 1 : 0.4 }}>ถัดไป: ตรวจรายการงาน</Primary>
      </div>
    </div>
  )
}
