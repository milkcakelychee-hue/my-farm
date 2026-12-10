// 06 · เลือกอาคาร (เทมเพลต "สร้างอาคาร") — Robin / Wizard / อย่างอื่น
import { useEffect, useState } from 'preact/hooks'
import { query } from './data/gamedb'
import { Back, Empty, Label, n, NA, Pic, Primary, Seg, Sve } from './kit'

export type Bld = { id: string; builder: string; name_en: string; name_th: string | null; cost_gold: number | null; build_days: number | null; image_id: string | null; pack: string; mats: { item_id: string; name_en: string; image_id: string | null; qty: number }[] }
let cache: Promise<Bld[]> | null = null
export const loadBuildings = () => (cache ??= Promise.all([
  query<Omit<Bld, 'mats'>>(`SELECT id, builder, name_en, name_th, cost_gold, build_days, image_id, content_pack AS pack FROM building ORDER BY rowid`),
  query<{ building_id: string; item_id: string; name_en: string; image_id: string | null; qty: number }>(`SELECT m.building_id, m.item_id, i.name_en, i.image_id, m.qty FROM building_material m JOIN item i ON i.id = m.item_id ORDER BY m.rowid`),
]).then(([bs, ms]) => bs.map((b) => ({ ...b, mats: ms.filter((m) => m.building_id === b.id) }))))

/** สิ่งที่เลือกไว้ส่งต่อให้หน้าตรวจรายการงาน */
export const buildDraft = { qty: {} as Record<string, number>, other: '' }

export function BuildPicker() {
  const [all, setAll] = useState<Bld[] | null>(null)
  const [tab, setTab] = useState<'Robin' | 'Wizard' | 'other'>('Robin')
  const [qty, setQty] = useState<Record<string, number>>({ ...buildDraft.qty })
  const [other, setOther] = useState(buildDraft.other)
  useEffect(() => { loadBuildings().then(setAll, () => setAll([])) }, [])
  const chosen = (all ?? []).filter((b) => (qty[b.id] ?? 0) > 0)
  const nTasks = chosen.reduce((a, b) => a + 1 + b.mats.length + (b.cost_gold ? 1 : 0), 0) + (other.trim() ? 1 : 0)
  const list = (all ?? []).filter((b) => b.builder === tab)
  const chip = { height: 24, padding: '0 6px 0 3px', borderRadius: 6, background: 'var(--fill2)', fontSize: 12, fontWeight: 600, display: 'flex', alignItems: 'center', gap: 3 }
  const next = () => { buildDraft.qty = qty; buildDraft.other = other.trim(); location.hash = '#/0/add/build/review' }
  return (
    <div style={{ minHeight: '100%', display: 'flex', flexDirection: 'column' }}>
      <div style={{ padding: '52px 16px 0', display: 'flex', flexDirection: 'column', gap: 14 }}>
        <Back title="สร้างอาคาร" />
        <Seg items={[{ v: 'Robin', label: 'Robin' }, { v: 'Wizard', label: 'Wizard' }, { v: 'other', label: 'อย่างอื่น' }]} value={tab} onChange={setTab} />
      </div>
      <div style={{ flex: 1, padding: '6px 16px 16px' }}>
        {tab === 'other' ? (
          <label style={{ display: 'flex', flexDirection: 'column', gap: 6, paddingTop: 12 }}>
            <Label>สิ่งที่จะสร้าง (กรอกเอง)</Label>
            <input value={other} onInput={(e) => setOther((e.target as HTMLInputElement).value)} placeholder="เช่น รั้วรอบแปลง A" style={{ height: 48, border: '1px solid var(--line2)', borderRadius: 12, padding: '0 14px', fontSize: 16, outline: 'none' }} />
            <span style={{ fontSize: 12, color: 'var(--mute)' }}>จะสร้างเป็นงาน 1 รายการ วัตถุดิบเพิ่มเองทีหลังได้</span>
          </label>
        ) : all == null ? <Empty>กำลังโหลด…</Empty> : list.length === 0 ? <Empty>{NA}</Empty> : list.map((b) => {
          const q = qty[b.id] ?? 0
          return (
            <button role="checkbox" aria-checked={q > 0} aria-label={b.name_en} onClick={() => setQty({ ...qty, [b.id]: q > 0 ? 0 : 1 })} style={{ width: '100%', border: 0, borderBottom: '1px solid var(--line)', background: q > 0 ? 'var(--fill2)' : 'transparent', padding: '12px 8px', margin: '0 -8px', boxSizing: 'content-box', display: 'flex', gap: 12, alignItems: 'flex-start', textAlign: 'left', color: 'var(--ink)' }}>
              <Pic id={b.image_id} size={48} r={10} />
              <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 6 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, minHeight: 34 }}>
                  <span style={{ flex: 1, minWidth: 0, fontSize: 15, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6 }}>{b.name_en}{b.pack === 'sve' && <Sve />}<span style={{ fontSize: 12, fontWeight: 600, color: 'var(--soft)' }}>· {b.build_days == null ? NA : b.build_days === 0 ? 'ทันที' : `${b.build_days} วัน`}</span></span>
                  <span aria-hidden="true" style={{ width: 26, height: 26, borderRadius: 8, flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', ...(q > 0 ? { background: 'var(--ink)' } : { border: '1.5px solid var(--line2)', background: '#FFF' }) }}>{q > 0 && <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#FFF" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12l5 5 9-10" /></svg>}</span>
                </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                <span style={{ ...chip, padding: '0 6px' }}>{b.cost_gold == null ? NA : `${n(b.cost_gold)}g`}</span>
                {b.mats.map((m) => <span style={chip} title={m.name_en}><Pic id={m.image_id} size={18} r={4} alt={m.name_en} />×{n(m.qty)}</span>)}
              </div>
              </div>
            </button>
          )
        })}
      </div>
      <div style={{ position: 'sticky', bottom: 0, background: '#FFF', padding: '12px 16px 16px', borderTop: '1px solid var(--line)', display: 'flex', flexDirection: 'column', gap: 10 }}>
        <span style={{ fontSize: 13, color: 'var(--soft)' }}>เลือก {chosen.reduce((a, b) => a + (qty[b.id] ?? 0), 0) + (other.trim() ? 1 : 0)} อย่าง · จะสร้าง {nTasks} งาน</span>
        <Primary onClick={nTasks ? next : undefined} style={{ opacity: nTasks ? 1 : 0.4 }}>ถัดไป: ดูรายละเอียด</Primary>
      </div>
    </div>
  )
}
