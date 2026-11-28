// 02 · เลือกวัน / แก้วัน (แผ่นเลื่อนขึ้น)
import { useEffect, useState } from 'preact/hooks'
import type { GameDate, Season } from './data/save'
import { dayIndex, fromIndex, SEASONS } from './data/farmdata'
import { loadEvents, onDay, type Ev } from './today'
import { Primary, Seg, Sheet, SIcon, Stepper, seasonTab } from './kit'

const WEEK = ['จ', 'อ', 'พ', 'พฤ', 'ศ', 'ส', 'อา']

export function PickDate({ value, today, title = 'เลือกวัน', onPick, onClose }: { value: GameDate; today?: GameDate; title?: string; onPick: (d: GameDate) => void; onClose: () => void }) {
  const [year, setYear] = useState(value.year)
  const [season, setSeason] = useState<Season>(value.season)
  const [day, setDay] = useState(value.day)
  const [events, setEvents] = useState<Ev[]>([])
  useEffect(() => { loadEvents().then(setEvents, () => {}) }, [])
  const start = dayIndex({ year, season, day: 1 })
  const days: GameDate[] = []
  for (let k = 0; ; k++) { const d = fromIndex(start + k); if (d.season !== season) break; days.push(d) }
  const sel = days[Math.min(day, days.length) - 1] ?? days[0]
  return (
    <Sheet title={title} onClose={onClose}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <span style={{ flex: 1, fontSize: 14, fontWeight: 600, color: 'var(--soft)' }}>ปีที่</span>
        <Stepper label="ปี" value={year} min={1} onChange={setYear} />
      </div>
      <Seg items={SEASONS.map((s) => ({ v: s, label: seasonTab(s) }))} value={season} onChange={setSeason} h={52} />
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, minmax(0,1fr))', gap: 6 }}>
        {WEEK.map((w) => <span style={{ textAlign: 'center', fontSize: 11, fontWeight: 600, color: 'var(--mute)' }}>{w}</span>)}
        {days.map((d) => {
          const on = d.day === sel.day
          const cur = today && dayIndex(today) === dayIndex(d)
          const b = events.some((e) => e.kind === 'birthday' && onDay(e, d))
          const f = events.some((e) => e.kind === 'festival' && onDay(e, d))
          return (
            <button aria-pressed={on} aria-label={`วันที่ ${d.day}`} onClick={() => setDay(d.day)} style={{ height: 46, borderRadius: 12, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 3, fontSize: 15, fontWeight: 600, background: on ? 'var(--ink)' : '#FFF', color: on ? '#FFF' : 'var(--ink)', border: on ? 0 : cur ? '1.5px solid var(--accent)' : '1px solid var(--line)' }}>
              {d.day}
              <span style={{ display: 'flex', gap: 2, height: 5 }}>
                {b && <span style={{ width: 5, height: 5, borderRadius: 3, background: on ? '#FFF' : 'var(--ink)' }} />}
                {f && <span style={{ width: 5, height: 5, borderRadius: 1, background: on ? '#FFF' : 'var(--accent)' }} />}
              </span>
            </button>
          )
        })}
      </div>
      <div style={{ display: 'flex', gap: 16, fontSize: 12, color: 'var(--soft)' }}>
        <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}><span style={{ width: 6, height: 6, borderRadius: 3, background: 'var(--ink)' }} />วันเกิด</span>
        <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}><span style={{ width: 6, height: 6, borderRadius: 1, background: 'var(--accent)' }} />เทศกาล</span>
      </div>
      <Primary onClick={() => onPick(sel)}><span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>ใช้วันนี้: <SIcon s={season} size={20} /> วันที่ {sel.day} ปี {year}</span></Primary>
    </Sheet>
  )
}
