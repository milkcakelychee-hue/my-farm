// 03 · เพิ่มงาน (แผ่นเลื่อนขึ้นทับหน้าวันนี้)
import { useState } from 'preact/hooks'
import type { GameDate } from './data/save'
import { updateSave, useSave } from './data/useSave'
import { Label, Pic, Primary, Seg, Sheet, SIcon } from './kit'
import { PickDate } from './pickdate'

// รูปจากเกมที่ใช้แทนแต่ละเทมเพลต (ชั่วคราว รอ Blue เลือก)
export const TEMPLATES = [
  { id: 'build', label: 'สร้างอาคาร', img: 'img_npc_robin' },
  { id: 'bundle', label: 'บริจาค Bundle', img: 'img_npc_junimos' },
  { id: 'tools', label: 'อัปเกรดเครื่องมือ', img: 'img_npc_clint' },
  { id: 'gift', label: 'ให้ของขวัญ', img: 'img_bouquet' },
  { id: 'board', label: 'บอร์ดภารกิจ', img: 'img_npc_lewis' },
]

const close = () => { location.hash = '#/0' }

/** ส่วน "ทำวันไหน" — ใช้ในงานอิสระและหน้าตรวจรายการงาน */
export function WhenPicker({ value, onChange, today }: { value: GameDate | null; onChange: (d: GameDate | null) => void; today: GameDate }) {
  const [cal, setCal] = useState(false)
  const isToday = !!value && value.day === today.day && value.season === today.season && value.year === today.year
  const custom = !!value && !isToday
  const btn = (on: boolean) => ({ height: 48, borderRadius: 12, background: '#FFF', fontSize: 14, fontWeight: on ? 700 : 600, color: on ? 'var(--ink)' : 'var(--ink2)', border: on ? '1.5px solid var(--ink)' : '1px solid var(--line2)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 })
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <Label>ทำวันไหน</Label>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0,1fr))', gap: 8, opacity: value ? 1 : 0.45 }}>
        <button style={btn(isToday)} onClick={() => onChange(today)}>วันนี้</button>
        <button style={btn(custom)} onClick={() => setCal(true)}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 6h16v14H4zM4 10h16M8 3v4M16 3v4" /></svg>
          {custom ? <><SIcon s={value!.season} /> วันที่ {value!.day}</> : 'เลือกวันจากปฏิทิน'}
        </button>
      </div>
      <label style={{ minHeight: 52, display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderTop: '1px solid var(--line)', paddingTop: 4 }}>
        <span style={{ display: 'flex', flexDirection: 'column' }}>
          <span style={{ fontSize: 15, fontWeight: 600 }}>ไม่กำหนดวัน</span>
          <span style={{ fontSize: 12, color: 'var(--mute)' }}>เปิดแล้วงานจะไปอยู่ในรายการรอทำ</span>
        </span>
        <input type="checkbox" role="switch" checked={!value} onChange={() => onChange(value ? null : today)} style={{ position: 'absolute', opacity: 0, width: 1, height: 1 }} />
        <span aria-hidden="true" style={{ width: 51, height: 31, borderRadius: 16, background: !value ? 'var(--accent)' : 'var(--line2)', position: 'relative', flexShrink: 0, transition: 'background .2s' }}>
          <span style={{ position: 'absolute', top: 2, left: !value ? 22 : 2, width: 27, height: 27, borderRadius: 14, background: '#FFF', boxShadow: '0 1px 3px rgba(0,0,0,.2)', transition: 'left .2s' }} />
        </span>
      </label>
      {cal && <PickDate value={value ?? today} today={today} onClose={() => setCal(false)} onPick={(d) => { onChange(d); setCal(false) }} />}
    </div>
  )
}

export function AddTodo() {
  const s = useSave()
  const [tab, setTab] = useState<'tpl' | 'free'>('tpl')
  const [tpl, setTpl] = useState('build')
  const [title, setTitle] = useState('')
  const [due, setDue] = useState<GameDate | null | undefined>(undefined)
  if (!s) return null
  const when = due === undefined ? s.date : due
  const save = () => {
    const t = title.trim()
    if (!t) return
    updateSave((x) => ({ ...x, todos: [...x.todos, { id: crypto.randomUUID(), title: t, status: 'open', due: when ?? undefined, createdAt: new Date().toISOString() }] }))
    close()
  }
  return (
    <Sheet title="เพิ่มงาน" onClose={close}>
      <Seg items={[{ v: 'tpl', label: 'จากเทมเพลต' }, { v: 'free', label: 'งานอิสระ' }]} value={tab} onChange={(v) => setTab(v as 'tpl' | 'free')} />
      {tab === 'tpl' ? (
        <>
          <Label>เลือกประเภทงาน</Label>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0,1fr))', gap: 10 }}>
            {TEMPLATES.map((t) => {
              const on = t.id === tpl
              return (
                <button aria-pressed={on} onClick={() => setTpl(t.id)} style={{ minHeight: 84, padding: '10px 6px', borderRadius: 14, background: '#FFF', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 8, border: on ? '1.5px solid var(--ink)' : '1px solid var(--line2)' }}>
                  <Pic id={t.img} size={36} r={8} />
                  <span style={{ fontSize: 12, fontWeight: 600, lineHeight: 1.25, textAlign: 'center' }}>{t.label}</span>
                </button>
              )
            })}
          </div>
          <Primary onClick={() => { location.hash = `#/0/add/${tpl}` }} style={{ marginTop: 8 }}>ถัดไป: เลือกรายละเอียด</Primary>
        </>
      ) : (
        <>
          <label style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <Label>ชื่องาน</Label>
            <input value={title} onInput={(e) => setTitle((e.target as HTMLInputElement).value)} placeholder="เช่น ไปเหมืองชั้น 40" style={{ height: 48, border: '1px solid var(--line2)', borderRadius: 12, padding: '0 14px', fontSize: 16, outline: 'none' }} />
          </label>
          <WhenPicker value={when} onChange={setDue} today={s.date} />
          <Primary onClick={save} style={{ opacity: title.trim() ? 1 : 0.4 }}>เพิ่มงาน</Primary>
        </>
      )}
    </Sheet>
  )
}
