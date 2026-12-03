// 23 · เรือนกระจก (รีดีไซน์) — Ancient Fruit · วันเก็บรอบต่อไป · ตั้งค่า · เตรียม Keg
import { useState } from 'preact/hooks'
import { updateSave, useDraft, useSave } from './data/useSave'
import type { GameDate, SaveData } from './data/save'
import { applyFormula, dayIndex, fromIndex, harvests, useFarmData } from './data/farmdata'
import { Back, Chev, Label, n, NA, Pic, Primary, SaveBar, SIcon, Stepper } from './kit'
import { PickDate } from './pickdate'

const D = ({ d }: { d: GameDate }) => <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}><SIcon s={d.season} size={16} />{d.day}</span>

export function Greenhouse2() {
  const s0 = useSave()
  const { cur: s, dirty, upd, save } = useDraft(s0)
  const d = useFarmData()
  const [pick, setPick] = useState(false)
  const [added, setAdded] = useState(false)
  if (!s || !d) return null
  if (d instanceof Error) throw d
  const g = s.greenhouse, anc = d.ancient, max = d.c.greenhouse_plots ?? null
  const setG = (f: (x: SaveData['greenhouse']) => SaveData['greenhouse']) => upd((x) => ({ ...x, greenhouse: f(x.greenhouse) }))
  const hs = g.planted && anc ? harvests(g.planted, s.date, anc.growth_days, anc.regrow_days, 4) : []
  const left = hs.length ? hs[0] - dayIndex(s.date) : null
  const perRound = anc ? g.plants * anc.min_harvest : null
  const need = perRound == null ? null : perRound * (d.wine?.input_qty ?? 1)
  const short = need == null ? null : Math.max(0, need - s.machines.keg)
  const winePrice = applyFormula(d.wine?.price_formula ?? null, anc?.sell_price ?? null)
  const wineDays = d.wine?.time_minutes ? Math.round(d.wine.time_minutes / 60 / 24) : null
  const addTodo = () => {
    if (!short) return
    const now = new Date().toISOString()
    updateSave((x) => ({ ...x, todos: [...x.todos, { id: crypto.randomUUID(), title: `สร้าง Keg × ${short}`, status: 'open', due: x.date, template: 'build', createdAt: now },
      ...d.keg.map((m) => ({ id: crypto.randomUUID(), title: `เก็บ ${m.name_en} × ${n(m.qty * short)}`, status: 'open' as const, due: x.date, template: 'build', createdAt: now }))] }))
    setAdded(true)
  }
  const stat = (label: string, v: string, warn?: boolean) => (
    <div style={{ background: 'var(--fill2)', borderRadius: 12, padding: '10px 12px', display: 'flex', flexDirection: 'column', gap: 2 }}>
      <span style={{ fontSize: 12, color: 'var(--mute)' }}>{label}</span>
      <span style={{ fontSize: 18, fontWeight: 700, color: warn ? 'var(--accent-ink)' : 'var(--ink)' }}>{v}</span>
    </div>
  )

  return (
    <div style={{ display: 'flex', flexDirection: 'column' }}>
      <div style={{ padding: '52px 16px 0' }}><Back title="เรือนกระจก" /></div>
      <div style={{ padding: '16px 16px 24px', display: 'flex', flexDirection: 'column', gap: 22 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <Pic id={'img_ancient_fruit'} size={56} r={12} />
          <span style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
            <span style={{ fontSize: 20, fontWeight: 700 }}>{anc?.name_en ?? 'Ancient Fruit'}</span>
            <span style={{ fontSize: 12, color: 'var(--mute)' }}>{anc ? `${anc.name_th ?? 'ชื่อไทย'} · โต ${anc.growth_days} วัน${anc.regrow_days ? ` · เก็บซ้ำทุก ${anc.regrow_days} วัน` : ''}` : NA}</span>
          </span>
        </div>

        <div style={{ background: 'var(--ink)', color: '#FFF', borderRadius: 16, padding: 16, display: 'flex', flexDirection: 'column', gap: 10 }}>
          <span style={{ fontSize: 13, color: '#BDBDBD' }}>เก็บเกี่ยวครั้งต่อไป</span>
          {!g.planted ? <span style={{ fontSize: 16, fontWeight: 700 }}>ตั้งวันที่ปลูกก่อน</span> : left == null ? <span>{NA}</span> : <>
            <span style={{ display: 'flex', alignItems: 'baseline', gap: 10 }}>
              <span style={{ fontSize: 32, fontWeight: 700, lineHeight: 1 }}>{left === 0 ? 'วันนี้' : `อีก ${left} วัน`}</span>
              <span style={{ fontSize: 15, fontWeight: 600 }}><D d={fromIndex(hs[0])} /></span>
            </span>
            {hs.length > 1 && <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>{hs.slice(1).map((h) => <span style={{ background: 'rgba(255,255,255,.1)', borderRadius: 8, padding: '4px 8px', fontSize: 13 }}><D d={fromIndex(h)} /></span>)}</div>}
            <span style={{ fontSize: 12, color: '#9A9A9A' }}>{perRound} ผลต่อรอบ</span>
          </>}
        </div>

        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <Label>ตั้งค่า</Label>
          <button onClick={() => setPick(true)} style={{ minHeight: 56, border: 0, borderBottom: '1px solid var(--line)', background: 'transparent', display: 'flex', alignItems: 'center', gap: 8, padding: 0, textAlign: 'left' }}>
            <span style={{ flex: 1, fontSize: 15, fontWeight: 600 }}>วันที่ปลูก</span>
            <span style={{ fontSize: 15, fontWeight: 700 }}>{g.planted ? <>{g.planted.year !== s.date.year && `ปี ${g.planted.year} · `}<D d={g.planted} /></> : 'ยังไม่ได้ตั้ง'}</span>
            <Chev />
          </button>
          <div style={{ minHeight: 60, display: 'flex', alignItems: 'center', gap: 8, borderBottom: '1px solid var(--line)' }}>
            <span style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
              <span style={{ fontSize: 15, fontWeight: 600 }}>จำนวนต้น</span>
              <span style={{ fontSize: 12, color: 'var(--mute)' }}>{max == null ? NA : `ทั้งหมด ${max} ช่อง`}</span>
            </span>
            <Stepper label="จำนวนต้น" value={g.plants} max={max ?? undefined} onChange={(v) => setG((x) => ({ ...x, plants: v }))} />
            {max != null && <button onClick={() => setG((x) => ({ ...x, plants: max }))} style={{ height: 34, padding: '0 9px', border: 0, borderRadius: 8, background: 'var(--fill)', fontSize: 12, fontWeight: 700 }}>เต็ม</button>}
          </div>
          <SaveBar inline dirty={dirty} onSave={save} />
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <Label>เตรียม Keg</Label>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0,1fr))', gap: 8 }}>
            {stat('ต้องมี', need == null ? NA : `${need}`)}
            {stat('มีแล้ว', `${s.machines.keg}`)}
            {stat('ขาดอีก', short == null ? NA : `${short}`, !!short)}
          </div>
          <span style={{ fontSize: 12, color: 'var(--soft)', lineHeight: 1.5 }}>
            {wineDays && anc?.regrow_days ? `${d.wine!.output_name} ใช้เวลา ~${wineDays} วัน · ${wineDays <= anc.regrow_days ? `Keg ว่างทันรอบเก็บ ${anc.regrow_days} วัน` : `นานกว่ารอบเก็บ ${anc.regrow_days} วัน Keg จะยังไม่ว่าง`}` : NA}
          </span>
          {!!short && <>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {d.keg.map((m) => <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, border: '1px solid var(--line2)', borderRadius: 10, padding: '4px 10px 4px 4px', fontSize: 13, fontWeight: 600 }}><Pic id={m.image_id} size={24} r={5} frame={false} />{m.name_en} × {n(m.qty * short)}</span>)}
            </div>
            <Primary onClick={added ? undefined : addTodo} style={{ opacity: added ? 0.5 : 1 }}>{added ? 'เพิ่มในงานวันนี้แล้ว' : `ลงงาน สร้าง Keg ${short} ตัว`}</Primary>
          </>}
        </div>

        <div style={{ border: '1px solid var(--line2)', borderRadius: 16, padding: 14, display: 'flex', flexDirection: 'column', gap: 4 }}>
          <span style={{ fontSize: 13, color: 'var(--mute)' }}>ทำ {d.wine?.output_name ?? 'Wine'} ครบ {perRound ?? 0} ผล</span>
          <span style={{ fontSize: 22, fontWeight: 700, color: 'var(--good)' }}>{winePrice == null || perRound == null ? NA : `+${n(winePrice * perRound)}g ต่อรอบ`}</span>
          <span style={{ fontSize: 12, color: 'var(--mute)' }}>{winePrice == null ? '' : `${perRound} × ${n(winePrice)}g · ยังไม่คิดโบนัสอาชีพ`}</span>
        </div>
      </div>
      {pick && <PickDate title="วันที่ปลูก" value={g.planted ?? s.date} today={s.date} onPick={(v) => { setG((x) => ({ ...x, planted: v })); setPick(false) }} onClose={() => setPick(false)} />}
    </div>
  )
}
