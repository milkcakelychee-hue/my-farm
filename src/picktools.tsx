// 10 · อัปเกรดเครื่องมือ — ตั้งขั้นที่มีในหน้านี้ (เก็บในเซฟ tool_levels) แล้วติ๊กอันที่จะอัป
import { useEffect, useState } from 'preact/hooks'
import { query } from './data/gamedb'
import { updateSave, useSave } from './data/useSave'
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
export const toolDraft = { picks: [] as string[] }

export function PickTools() {
  const s = useSave()
  const [ups, setUps] = useState<Up[] | null>(null)
  const [picks, setPicks] = useState<string[]>(toolDraft.picks)
  useEffect(() => { loadUpgrades().then(setUps, () => setUps([])) }, [])
  if (!s) return null
  const tools = toolLevels(ups ?? [])
  const lv = (t: string) => s.tool_levels?.[t] ?? 0
  const setLv = (t: string, v: number) => { updateSave((x) => ({ ...x, tool_levels: { ...(x.tool_levels ?? {}), [t]: v } })); if (v >= (tools.get(t)?.length ?? 0)) setPicks(picks.filter((p) => p !== t)) }
  const chip = { height: 24, padding: '0 6px 0 3px', borderRadius: 6, background: 'var(--fill2)', fontSize: 12, fontWeight: 600, display: 'flex', alignItems: 'center', gap: 3 }
  return (
    <div style={{ minHeight: '100%', display: 'flex', flexDirection: 'column' }}>
      <div style={{ padding: '52px 16px 0', display: 'flex', flexDirection: 'column', gap: 4 }}>
        <Back title="อัปเกรดเครื่องมือ" />
        <span style={{ fontSize: 13, color: 'var(--soft)', paddingLeft: 52 }}>แตะขั้นที่มีอยู่ตอนนี้ แอปจะบอกขั้นถัดไปให้</span>
      </div>
      <div style={{ flex: 1, padding: '8px 16px 16px' }}>
        {ups == null ? <Empty>กำลังโหลด…</Empty> : [...tools].map(([t, levels]) => {
          const cur = lv(t), next = levels[cur], on = picks.includes(t)
          const names = ['เริ่มต้น', ...levels.map((l) => l.level)]
          return (
            <div style={{ padding: '12px 0', borderBottom: '1px solid var(--line)', display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <span style={{ flex: 1, fontSize: 15, fontWeight: 700 }}>{t}</span>
                {next ? (
                  <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, fontWeight: 600, color: 'var(--ink2)' }}>
                    อัป <input type="checkbox" checked={on} onChange={() => setPicks(on ? picks.filter((p) => p !== t) : [...picks, t])} style={{ width: 18, height: 18, accentColor: 'var(--accent)', margin: 0 }} />
                  </label>
                ) : <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--good)' }}>ขั้นสูงสุดแล้ว</span>}
              </div>
              <span style={{ fontSize: 11, fontWeight: 600, color: 'var(--mute)', marginBottom: -6 }}>ตอนนี้มีขั้น</span>
              <div style={{ display: 'grid', gridTemplateColumns: `repeat(${names.length}, minmax(0,1fr))`, gap: 4 }}>
                {names.map((nm, i) => (
                  <button aria-pressed={i === cur} onClick={() => setLv(t, i)} style={{ height: 32, borderRadius: 8, fontSize: 11, fontWeight: 600, padding: 0, background: i === cur ? 'var(--ink)' : i < cur ? 'var(--fill)' : '#FFF', color: i === cur ? '#FFF' : i < cur ? 'var(--mute)' : 'var(--ink2)', border: i === cur || i < cur ? 0 : '1px solid var(--line2)' }}>{nm}</button>
                ))}
              </div>
              {on && next && (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, alignItems: 'center' }}>
                  <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--accent)', marginRight: 2 }}>{names[cur]} → อัปเป็น {next.level} ใช้</span>
                  <span style={{ ...chip, padding: '0 6px' }}>{n(next.gold)}g</span>
                  {next.bar_item_id && <span style={chip}><Pic id={next.bar_img} size={18} r={4} alt="" />{next.bar_name} ×{next.bar_qty}</span>}
                </div>
              )}
            </div>
          )
        })}
      </div>
      <div style={{ position: 'sticky', bottom: 0, background: '#FFF', padding: '12px 16px 16px', borderTop: '1px solid var(--line)', display: 'flex', flexDirection: 'column', gap: 10 }}>
        <span style={{ fontSize: 13, color: 'var(--soft)' }}>เลือก {picks.length} เครื่องมือ</span>
        <Primary onClick={picks.length ? () => { toolDraft.picks = picks; location.hash = '#/0/add/tools/review' } : undefined} style={{ opacity: picks.length ? 1 : 0.4 }}>ถัดไป: ตรวจรายการงาน</Primary>
      </div>
    </div>
  )
}
