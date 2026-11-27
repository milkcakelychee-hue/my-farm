// 09 · บริจาค Bundle — เลือกของเป็นงาน + จดว่าส่งแล้ว (เก็บในเซฟ bundle_done)
import { useEffect, useState } from 'preact/hooks'
import { query } from './data/gamedb'
import { updateSave, useSave } from './data/useSave'
import { Back, Empty, Pic, Primary, Seg } from './kit'

type B = { id: string; room: string; name_en: string; required_count: number | null; items: { item_id: string; name_en: string; image_id: string | null; qty: number; min_quality: string }[] }
let cache: Promise<B[]> | null = null
export const loadBundles = () => (cache ??= Promise.all([
  query<Omit<B, 'items'>>(`SELECT id, room, name_en, required_count FROM bundle ORDER BY rowid`),
  query<{ bundle_id: string; item_id: string; name_en: string; image_id: string | null; qty: number; min_quality: string }>(`SELECT bi.bundle_id, bi.item_id, i.name_en, i.image_id, bi.qty, bi.min_quality FROM bundle_item bi JOIN item i ON i.id = bi.item_id ORDER BY bi.rowid`),
]).then(([bs, is]) => bs.map((b) => ({ ...b, items: is.filter((i) => i.bundle_id === b.id) }))))

export const bundleDraft = { picks: [] as string[] }      // "bundle_id:item_id"

export function PickDonate() {
  const s = useSave()
  const [all, setAll] = useState<B[] | null>(null)
  const [room, setRoom] = useState<string | null>(null)
  const [mode, setMode] = useState<'pick' | 'done'>('pick')
  const [picks, setPicks] = useState<string[]>(bundleDraft.picks)
  useEffect(() => { loadBundles().then((b) => { setAll(b); setRoom(b[0]?.room ?? null) }, () => setAll([])) }, [])
  if (!s) return null
  const done = new Set(s.bundle_done ?? [])
  const rooms = [...new Set((all ?? []).map((b) => b.room))]
  const tap = (k: string) => {
    if (mode === 'done') updateSave((x) => ({ ...x, bundle_done: done.has(k) ? x.bundle_done.filter((d) => d !== k) : [...(x.bundle_done ?? []), k] }))
    else if (!done.has(k)) setPicks(picks.includes(k) ? picks.filter((p) => p !== k) : [...picks, k])
  }
  return (
    <div style={{ minHeight: '100%', display: 'flex', flexDirection: 'column' }}>
      <div style={{ padding: '52px 16px 0', display: 'flex', flexDirection: 'column', gap: 12 }}>
        <Back title="บริจาค Bundle" />
        <Seg items={[{ v: 'pick', label: 'เลือกเป็นงาน' }, { v: 'done', label: 'จดว่าส่งแล้ว' }]} value={mode} onChange={setMode} h={36} />
        <div style={{ display: 'flex', gap: 6, overflowX: 'auto', margin: '0 -16px', padding: '0 16px 2px' }}>
          {rooms.map((r) => {
            const on = r === room
            return <button onClick={() => setRoom(r)} style={{ height: 34, padding: '0 12px', borderRadius: 9, fontSize: 13, flexShrink: 0, whiteSpace: 'nowrap', fontWeight: on ? 700 : 600, background: on ? 'var(--ink)' : '#FFF', color: on ? '#FFF' : 'var(--ink2)', border: on ? 0 : '1px solid var(--line2)' }}>{r}</button>
          })}
        </div>
      </div>
      <div style={{ flex: 1, padding: '4px 16px 16px' }}>
        {all == null ? <Empty>กำลังโหลด…</Empty> : (all.filter((b) => b.room === room)).map((b) => {
          const got = b.items.filter((i) => done.has(`${b.id}:${i.item_id}`)).length
          return (
            <div style={{ padding: '14px 0', borderBottom: '1px solid var(--line)', display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 8 }}>
                <span style={{ fontSize: 15, fontWeight: 700 }}>{b.name_en}</span>
                <span style={{ fontSize: 12, fontWeight: 600, color: got >= (b.required_count ?? b.items.length) && b.items.length ? 'var(--good)' : 'var(--soft)', flexShrink: 0 }}>{b.items.length ? `ส่งแล้ว ${got}/${b.required_count ?? b.items.length}` : 'ใช้เงิน'}</span>
              </div>
              {b.items.length > 0 && (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, minmax(0,1fr))', gap: 6 }}>
                  {b.items.map((i) => {
                    const k = `${b.id}:${i.item_id}`, d = done.has(k), p = picks.includes(k)
                    return (
                      <button aria-label={`${i.name_en}${i.qty > 1 ? ` × ${i.qty}` : ''}${d ? ' ส่งแล้ว' : ''}`} aria-pressed={mode === 'done' ? d : p} onClick={() => tap(k)}
                        style={{ position: 'relative', aspectRatio: '1', padding: 0, borderRadius: 10, display: 'flex', alignItems: 'center', justifyContent: 'center', background: d ? 'var(--fill)' : '#FFF', border: p ? '1.5px solid var(--accent)' : '1px solid var(--line2)', opacity: d ? 0.55 : 1 }}>
                        <Pic id={i.image_id} size={28} r={6} alt="" frame={false} />
                        {i.qty > 1 && <span style={{ position: 'absolute', right: 2, bottom: 1, fontSize: 10, fontWeight: 700 }}>{i.qty}</span>}
                        {d && <span style={{ position: 'absolute', top: 3, right: 3, width: 14, height: 14, borderRadius: 7, background: 'var(--ink)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                          <svg width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="#FFF" stroke-width="4" aria-hidden="true"><path d="M5 12l5 5 9-10" /></svg></span>}
                      </button>
                    )
                  })}
                </div>
              )}
            </div>
          )
        })}
      </div>
      <div style={{ position: 'sticky', bottom: 0, background: '#FFF', padding: '12px 16px 16px', borderTop: '1px solid var(--line)', display: 'flex', flexDirection: 'column', gap: 10 }}>
        <span style={{ fontSize: 13, color: 'var(--soft)' }}>{mode === 'done' ? 'แตะไอเท็มเพื่อจดว่าส่งแล้ว / ยกเลิก' : `เลือก ${picks.length} ชิ้น`}</span>
        <Primary onClick={picks.length ? () => { bundleDraft.picks = picks; location.hash = '#/0/add/bundle/review' } : undefined} style={{ opacity: picks.length ? 1 : 0.4 }}>ถัดไป: ตรวจรายการงาน</Primary>
      </div>
    </div>
  )
}
