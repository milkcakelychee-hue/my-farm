// 22b · แก้แปลง / เพิ่มแปลง (รีดีไซน์)
import { useState } from 'preact/hooks'
import { updateSave, useSave } from './data/useSave'
import type { Plot, SprinklerKind } from './data/save'
import { reach, SPRINKLER_ITEM, useFarmData } from './data/farmdata'
import { Back, Label, n, NA, Pic, Primary, Sheet, Stepper } from './kit'

const go = (sub?: string) => { location.hash = `#/2${sub ? '/' + sub : ''}` }

export function EditPlot2({ id }: { id: string }) {
  const s = useSave()
  const d = useFarmData()
  const [draft, setDraft] = useState<Plot | null>(null)
  const [ask, setAsk] = useState(false)
  if (!s || !d) return null
  if (d instanceof Error) throw d
  const orig = s.plots.find((p) => p.id === id)
  if (!orig) { go(); return null }
  const p = draft ?? orig
  const isNew = !orig.name
  const back = p.location === 'ginger_island' ? 'island' : ''
  const r = reach(d, p.sprinkler.kind, p.sprinkler.nozzle)
  const used = p.split.flower + p.split.once + p.split.regrow
  const left = p.tiles - used
  const fit = (q: Plot): Plot => {
    let over = q.split.flower + q.split.once + q.split.regrow - q.tiles
    const sp = { ...q.split }
    for (const k of ['regrow', 'once', 'flower'] as const) { const cut = Math.min(over, sp[k]); if (cut > 0) { sp[k] -= cut; over -= cut } }
    return { ...q, split: sp }
  }
  const setSprinkler = (sp: Plot['sprinkler']) => {
    const rr = reach(d, sp.kind, sp.nozzle)
    setDraft(fit({ ...p, sprinkler: sp, tiles: rr == null ? p.tiles : rr * sp.count }))
  }
  const kinds = [...(Object.keys(SPRINKLER_ITEM) as Exclude<SprinklerKind, 'custom'>[]), 'custom' as const]
  const save = () => {
    const name = p.name.trim() || `แปลง ${s.plots.filter((q) => q.location === p.location).indexOf(orig) + 1}`
    updateSave((x) => ({ ...x, plots: x.plots.map((q) => (q.id === id ? { ...p, name } : q)) })); go(back)
  }
  const cancel = () => { if (isNew) updateSave((x) => ({ ...x, plots: x.plots.filter((q) => q.id !== id) })); go(back) }
  const rows = ([['flower', 'ไม้ดอก'], ['once', 'โตครั้งเดียว'], ['regrow', 'เก็บซ้ำ']] as const).filter(([k]) => k !== 'flower' || p.location === 'farm')
  return (
    <div style={{ minHeight: '100%', display: 'flex', flexDirection: 'column' }}>
      <div style={{ padding: '52px 16px 0' }}>
        <Back title={isNew ? 'เพิ่มแปลง' : 'แก้แปลง'} onBack={cancel} right={!isNew && <button onClick={() => setAsk(true)} style={{ height: 40, padding: '0 10px', border: 0, background: 'transparent', fontSize: 14, fontWeight: 600, color: 'var(--accent-ink)' }}>ลบแปลง</button>} />
      </div>
      <div style={{ flex: 1, padding: '18px 16px 16px', display: 'flex', flexDirection: 'column', gap: 20 }}>
        <label style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <Label>ชื่อแปลง</Label>
          <input value={p.name} placeholder="เช่น หน้าบ้าน" onInput={(e) => setDraft({ ...p, name: (e.target as HTMLInputElement).value })} style={{ height: 48, border: '1px solid var(--line2)', borderRadius: 12, padding: '0 14px', fontSize: 16, outline: 'none' }} />
        </label>
        {s.ginger_island && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <Label>สถานที่</Label>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0,1fr))', gap: 8 }}>
              {([['farm', 'ฟาร์มหลัก'], ['ginger_island', 'Ginger Island']] as const).map(([v, l]) => (
                <button aria-pressed={p.location === v} onClick={() => setDraft(fit({ ...p, location: v, split: v === 'ginger_island' ? { ...p.split, flower: 0 } : p.split }))} style={{ height: 44, borderRadius: 12, background: '#FFF', fontSize: 14, fontWeight: p.location === v ? 700 : 600, border: p.location === v ? '1.5px solid var(--ink)' : '1px solid var(--line2)' }}>{l}</button>
              ))}
            </div>
          </div>
        )}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <Label>สปริงเกลอร์</Label>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0,1fr))', gap: 8 }}>
            {kinds.map((k) => {
              const on = p.sprinkler.kind === k
              const v = k === 'custom' ? null : reach(d, k, p.sprinkler.nozzle)
              return (
                <button aria-pressed={on} onClick={() => setSprinkler({ ...p.sprinkler, kind: k })} style={{ minHeight: 92, borderRadius: 14, background: '#FFF', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 4, padding: '8px 2px', border: on ? '1.5px solid var(--ink)' : '1px solid var(--line2)' }}>
                  {k === 'custom' ? <span style={{ width: 32, height: 32, borderRadius: 8, background: 'var(--fill)', display: 'flex', alignItems: 'center', justifyContent: 'center' }} aria-hidden="true"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20h4L19 9l-4-4L4 16z" /></svg></span> : <Pic id={`img_${SPRINKLER_ITEM[k].item}`} size={32} r={7} frame={false} />}
                  <span style={{ fontSize: 11, fontWeight: 600, textAlign: 'center', lineHeight: 1.2 }}>{k === 'custom' ? 'กำหนดเอง' : SPRINKLER_ITEM[k].short}</span>
                  <span style={{ fontSize: 10, color: 'var(--mute)' }}>{k === 'custom' ? 'ใส่ช่องเอง' : v == null ? NA : `${v} ช่อง/ตัว`}</span>
                </button>
              )
            })}
          </div>
          {p.sprinkler.kind !== 'custom' && <>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', minHeight: 48 }}>
              <span style={{ fontSize: 15, fontWeight: 600 }}>จำนวน</span>
              <Stepper label="จำนวนสปริงเกลอร์" value={p.sprinkler.count} onChange={(v) => setSprinkler({ ...p.sprinkler, count: v })} />
            </div>
            <label style={{ minHeight: 48, display: 'flex', alignItems: 'center', gap: 10 }}>
              <Pic id="img_pressure_nozzle" size={28} r={6} frame={false} />
              <span style={{ flex: 1, fontSize: 15, fontWeight: 600 }}>ติด Pressure Nozzle</span>
              <input type="checkbox" checked={p.sprinkler.nozzle} onChange={() => setSprinkler({ ...p.sprinkler, nozzle: !p.sprinkler.nozzle })} style={{ width: 18, height: 18, accentColor: 'var(--ink)', margin: 0 }} />
            </label>
          </>}
        </div>

        <div style={{ background: 'var(--ink)', color: '#FFF', borderRadius: 16, padding: '14px 16px', display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ display: 'flex', flexDirection: 'column' }}>
              <span style={{ fontSize: 13, color: '#BDBDBD' }}>ช่องปลูกในแปลงนี้</span>
              {p.sprinkler.kind !== 'custom' && <span style={{ fontSize: 11, color: '#9A9A9A' }}>{p.sprinkler.count} ตัว × {r ?? '—'} ช่อง · ถ้ารดซ้อนกันแก้ได้</span>}
            </span>
            <div style={{ background: '#FFF', color: 'var(--ink)', borderRadius: 10 }}><Stepper label="ช่องปลูกได้จริง" value={p.tiles} onChange={(v) => setDraft(fit({ ...p, tiles: v }))} /></div>
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <Label right={<span style={{ fontSize: 12, fontWeight: 700, color: left > 0 ? 'var(--accent-ink)' : 'var(--good)' }}>{left > 0 ? `เหลือ ${n(left)} ช่อง` : 'แบ่งครบแล้ว'}</span>}>แบ่งช่อง</Label>
          {rows.map(([k, l]) => (
            <div style={{ minHeight: 52, display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid var(--line)', gap: 8 }}>
              <span style={{ fontSize: 15, fontWeight: 600 }}>{l}</span>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <Stepper label={l} value={p.split[k]} max={p.split[k] + left} onChange={(v) => setDraft({ ...p, split: { ...p.split, [k]: v } })} />
                <button onClick={() => setDraft({ ...p, split: { ...p.split, [k]: p.split[k] + left } })} style={{ height: 34, padding: '0 9px', border: 0, borderRadius: 8, background: 'var(--fill)', fontSize: 12, fontWeight: 700 }}>เต็ม</button>
              </div>
            </div>
          ))}
        </div>
      </div>
      <div style={{ position: 'sticky', bottom: 0, background: '#FFF', padding: '12px 16px 16px', borderTop: '1px solid var(--line)' }}>
        <Primary onClick={save} style={{ width: '100%' }}>บันทึก</Primary>
      </div>
      {ask && (
        <Sheet title={`ลบ "${orig.name}"?`} onClose={() => setAsk(false)}>
          <span style={{ fontSize: 14, color: 'var(--soft)', lineHeight: 1.5 }}>ช่องปลูกของแปลงนี้จะหายจากยอดรวม ลบแล้วกู้คืนไม่ได้</span>
          <Primary onClick={() => { updateSave((x) => ({ ...x, plots: x.plots.filter((q) => q.id !== id) })); go(back) }}>ลบแปลง</Primary>
          <button onClick={() => setAsk(false)} style={{ height: 48, border: 0, background: 'transparent', fontSize: 15, fontWeight: 600 }}>ยกเลิก</button>
        </Sheet>
      )}
    </div>
  )
}
