// 22b · แก้แปลง / เพิ่มแปลง — ทีละขั้น: เลือกสปริงเกลอร์ → จำนวน → แบ่งปลูก
import { useState } from 'preact/hooks'
import { updateSave, useSave } from './data/useSave'
import type { Plot, PlotSprinkler } from './data/save'
import { reach, reachAll, SPRINKLER_ITEM, useFarmData } from './data/farmdata'
import { Back, Label, n, NA, Pic, Primary, Sheet, Stepper } from './kit'

const go = (sub?: string) => { location.hash = `#/2${sub ? '/' + sub : ''}` }
type K = PlotSprinkler['kind']
const STEPS = ['เลือกสปริงเกลอร์', 'จำนวน', 'แบ่งปลูก']

export function EditPlot2({ id }: { id: string }) {
  const s = useSave()
  const d = useFarmData()
  const [draft, setDraft] = useState<Plot | null>(null)
  const [picked, setPicked] = useState<K[] | null>(null)       // ขั้น 1: แบบที่เลือก ([] = ไม่ใช้สปริงเกลอร์)
  const [step, setStep] = useState(0)
  const [ask, setAsk] = useState(false)
  if (!s || !d) return null
  if (d instanceof Error) throw d
  const orig = s.plots.find((p) => p.id === id)
  if (!orig) { go(); return null }
  const p = draft ?? orig
  const isNew = !orig.name
  const back = p.location === 'ginger_island' ? 'island' : ''
  const kinds = Object.keys(SPRINKLER_ITEM) as K[]
  const sel = picked ?? p.sprinklers.filter((x) => x.count > 0).map((x) => x.kind)
  const none = picked !== null ? picked.length === 0 : sel.length === 0 && !isNew
  const used = p.split.flower + p.split.once + p.split.regrow
  const left = p.tiles - used
  const fit = (q: Plot): Plot => {
    let over = q.split.flower + q.split.once + q.split.regrow - q.tiles
    const sp = { ...q.split }
    for (const k of ['regrow', 'once', 'flower'] as const) { const cut = Math.min(over, sp[k]); if (cut > 0) { sp[k] -= cut; over -= cut } }
    return { ...q, split: sp }
  }
  const get = (k: K) => p.sprinklers.find((x) => x.kind === k) ?? { kind: k, count: 0, nozzle: false }
  const apply = (sp: PlotSprinkler[]) => { const rr = reachAll(d, sp); setDraft(fit({ ...p, sprinklers: sp, tiles: rr == null || !sp.some((x) => x.count) ? p.tiles : rr })) }
  const setSp = (k: K, f: (x: PlotSprinkler) => PlotSprinkler) => apply(sel.map((kk) => (kk === k ? f(get(kk)) : get(kk))))
  const toggle = (k: K) => {
    const nx = sel.includes(k) ? sel.filter((x) => x !== k) : [...sel, k]
    setPicked(nx)
    apply(nx.map((kk) => get(kk)))
  }
  const save = () => {
    const name = p.name.trim() || `แปลง ${s.plots.filter((q) => q.location === p.location).indexOf(orig) + 1}`
    updateSave((x) => ({ ...x, plots: x.plots.map((q) => (q.id === id ? { ...p, name, sprinklers: p.sprinklers.filter((y) => y.count > 0) } : q)) })); go(back)
  }
  const cancel = () => { if (isNew) updateSave((x) => ({ ...x, plots: x.plots.filter((q) => q.id !== id) })); go(back) }
  const canNext = step === 0 ? sel.length > 0 || none : step === 1 ? p.tiles > 0 : true
  const rows = ([['flower', 'ไม้ดอก'], ['once', 'โตครั้งเดียว'], ['regrow', 'เก็บซ้ำ']] as const).filter(([k]) => k !== 'flower' || p.location === 'farm')
  const tile = (on: boolean) => ({ minHeight: 104, borderRadius: 14, background: '#FFF', display: 'flex', flexDirection: 'column' as const, alignItems: 'center', justifyContent: 'center', gap: 4, padding: '8px 2px', border: on ? '1.5px solid var(--ink)' : '1px solid var(--line2)', position: 'relative' as const })
  const check = <span style={{ position: 'absolute', top: 6, right: 6, width: 18, height: 18, borderRadius: 9, background: 'var(--ink)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="#FFF" stroke-width="3.5" aria-hidden="true"><path d="M5 12l5 5 9-10" /></svg></span>

  return (
    <div style={{ minHeight: '100%', display: 'flex', flexDirection: 'column' }}>
      <div style={{ padding: '52px 16px 0', display: 'flex', flexDirection: 'column', gap: 14 }}>
        <Back title={isNew ? 'เพิ่มแปลง' : 'แก้แปลง'} onBack={() => (step ? setStep(step - 1) : cancel())} right={!isNew && <button onClick={() => setAsk(true)} style={{ height: 40, padding: '0 10px', border: 0, background: 'transparent', fontSize: 14, fontWeight: 600, color: 'var(--accent-ink)' }}>ลบแปลง</button>} />
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0,1fr))', gap: 6 }}>
          {STEPS.map((t, i) => (
            <button onClick={() => (i <= step || canNext) && setStep(i)} style={{ border: 0, background: 'none', padding: 0, display: 'flex', flexDirection: 'column', gap: 6, alignItems: 'flex-start' }}>
              <span style={{ width: '100%', height: 4, borderRadius: 2, background: i <= step ? 'var(--accent)' : 'var(--line2)' }} />
              <span style={{ fontSize: 12, fontWeight: i === step ? 700 : 500, color: i === step ? 'var(--ink)' : 'var(--mute)' }}>{i + 1}. {t}</span>
            </button>
          ))}
        </div>
      </div>

      <div style={{ flex: 1, padding: '18px 16px 16px', display: 'flex', flexDirection: 'column', gap: 18 }}>
        {step === 0 && <>
          <Label>เลือกได้หลายแบบ</Label>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0,1fr))', gap: 10 }}>
            {kinds.map((k) => {
              const on = sel.includes(k), v = reach(d, k, false)
              return (
                <button aria-pressed={on} onClick={() => toggle(k)} style={tile(on)}>
                  {on && check}
                  <Pic id={`img_${SPRINKLER_ITEM[k].item}`} size={40} r={8} frame={false} />
                  <span style={{ fontSize: 14, fontWeight: 700 }}>{SPRINKLER_ITEM[k].short}</span>
                  <span style={{ fontSize: 11, color: 'var(--mute)' }}>{v == null ? NA : `รด ${v} ช่อง/ตัว`}</span>
                </button>
              )
            })}
            <button aria-pressed={none} onClick={() => { setPicked([]); apply([]) }} style={tile(none)}>
              {none && check}
              <span style={{ width: 40, height: 40, borderRadius: 10, background: 'var(--fill)', display: 'flex', alignItems: 'center', justifyContent: 'center' }} aria-hidden="true"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20h4L19 9l-4-4L4 16z" /></svg></span>
              <span style={{ fontSize: 14, fontWeight: 700 }}>ไม่ใช้สปริงเกลอร์</span>
              <span style={{ fontSize: 11, color: 'var(--mute)' }}>ใส่จำนวนช่องเอง</span>
            </button>
          </div>
        </>}

        {step === 1 && <>
          {sel.length === 0 ? (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', minHeight: 52 }}>
              <span style={{ fontSize: 15, fontWeight: 600 }}>จำนวนช่องปลูก</span>
              <Stepper label="จำนวนช่องปลูก" value={p.tiles} onChange={(v) => setDraft(fit({ ...p, tiles: v }))} />
            </div>
          ) : <>
            {sel.map((k) => {
              const x = get(k), v = reach(d, k, x.nozzle)
              return (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6, paddingBottom: 12, borderBottom: '1px solid var(--line)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <Pic id={`img_${SPRINKLER_ITEM[k].item}`} size={36} r={8} />
                    <span style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
                      <span style={{ fontSize: 15, fontWeight: 700 }}>{SPRINKLER_ITEM[k].short}</span>
                      <span style={{ fontSize: 12, color: 'var(--mute)' }}>{v == null ? NA : `รด ${v} ช่อง/ตัว`}</span>
                    </span>
                    <Stepper label={`จำนวน ${SPRINKLER_ITEM[k].short}`} value={x.count} onChange={(c) => setSp(k, (y) => ({ ...y, count: c }))} />
                  </div>
                  <label style={{ display: 'flex', alignItems: 'center', gap: 8, paddingLeft: 46, fontSize: 13, color: 'var(--ink2)' }}>
                    <input type="checkbox" checked={x.nozzle} onChange={() => setSp(k, (y) => ({ ...y, nozzle: !y.nozzle }))} style={{ width: 16, height: 16, margin: 0, accentColor: 'var(--ink)' }} />
                    <Pic id="img_pressure_nozzle" size={20} r={4} frame={false} /> ติด Pressure Nozzle
                  </label>
                </div>
              )
            })}
            <div style={{ background: 'var(--ink)', color: '#FFF', borderRadius: 16, padding: '14px 16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
              <span style={{ display: 'flex', flexDirection: 'column' }}>
                <span style={{ fontSize: 13, color: '#BDBDBD' }}>ช่องปลูกในแปลงนี้</span>
                <span style={{ fontSize: 11, color: '#9A9A9A' }}>{sel.map((k) => `${get(k).count}×${reach(d, k, get(k).nozzle) ?? '—'}`).join(' + ')} · ถ้ารดซ้อนกันแก้ได้</span>
              </span>
              <div style={{ background: '#FFF', color: 'var(--ink)', borderRadius: 10 }}><Stepper label="ช่องปลูกได้จริง" value={p.tiles} onChange={(v) => setDraft(fit({ ...p, tiles: v }))} /></div>
            </div>
          </>}
        </>}

        {step === 2 && <>
          <label style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <Label>ชื่อแปลง</Label>
            <input value={p.name} placeholder="เช่น หน้าบ้าน" onInput={(e) => setDraft({ ...p, name: (e.target as HTMLInputElement).value })} style={{ height: 48, border: '1px solid var(--line2)', borderRadius: 12, padding: '0 14px', fontSize: 16, outline: 'none' }} />
          </label>
          {s.ginger_island && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0,1fr))', gap: 8 }}>
              {([['farm', 'ฟาร์มหลัก'], ['ginger_island', 'Ginger Island']] as const).map(([v, l]) => (
                <button aria-pressed={p.location === v} onClick={() => setDraft(fit({ ...p, location: v, split: v === 'ginger_island' ? { ...p.split, flower: 0 } : p.split }))} style={{ height: 44, borderRadius: 12, background: '#FFF', fontSize: 14, fontWeight: p.location === v ? 700 : 600, border: p.location === v ? '1.5px solid var(--ink)' : '1px solid var(--line2)' }}>{l}</button>
              ))}
            </div>
          )}
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <Label right={<span style={{ fontSize: 12, fontWeight: 700, color: left > 0 ? 'var(--accent-ink)' : 'var(--good)' }}>{left > 0 ? `เหลือ ${n(left)} จาก ${n(p.tiles)} ช่อง` : `แบ่งครบ ${n(p.tiles)} ช่อง`}</span>}>แบ่งปลูก</Label>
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
        </>}
      </div>

      <div style={{ position: 'sticky', bottom: 0, background: '#FFF', padding: '12px 16px 16px', borderTop: '1px solid var(--line)' }}>
        {step < 2
          ? <Primary onClick={canNext ? () => setStep(step + 1) : undefined} style={{ width: '100%', opacity: canNext ? 1 : 0.4 }}>ถัดไป: {STEPS[step + 1]}</Primary>
          : <Primary onClick={save} style={{ width: '100%' }}>บันทึกแปลง</Primary>}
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
