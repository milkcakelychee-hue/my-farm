// แท็บ 0 · วันนี้ (รีดีไซน์ — บอร์ด 01 แบบ A)
import { PickDate } from './pickdate'
import { useEffect, useState } from 'preact/hooks'
import { query } from './data/gamedb'
import { listSaves, setActiveId, type GameDate, type SaveData, type Todo } from './data/save'
import { updateSave, useSave } from './data/useSave'
import { dayIndex, fromIndex, harvests, useFarmData } from './data/farmdata'
import { Label, NA, Pic, Sheet, SIcon, Sve, n, H2, Empty } from './kit'

export type Ev = { id: string; season: string; day_start: number; day_end: number | null; kind: string; name_en: string; npc_id: string | null; npc_th: string | null; image_id: string | null; pack: string | null }
let evCache: Promise<Ev[]> | null = null
export const loadEvents = () => (evCache ??= query<Ev>(`SELECT e.id, e.season, e.day_start, e.day_end, e.kind, e.name_en, e.npc_id, p.name_th AS npc_th, p.image_id, p.content_pack AS pack
  FROM calendar_event e LEFT JOIN npc p ON p.id = e.npc_id WHERE e.kind IN ('birthday','festival') ORDER BY e.season, e.day_start`))

const WEEK = ['จ', 'อ', 'พ', 'พฤ', 'ศ', 'ส', 'อา']
const sameDay = (a?: GameDate, b?: GameDate) => !!a && !!b && a.season === b.season && a.day === b.day && a.year === b.year
export const onDay = (e: Ev, d: GameDate) => e.season === d.season && d.day >= e.day_start && d.day <= (e.day_end ?? e.day_start)
const DONE_KEY = (s: SaveData, i: number) => `gh-done:${s.id}:${i}`

export function Today() {
  const s = useSave()
  const fd = useFarmData()
  const [events, setEvents] = useState<Ev[] | null>(null)
  const [showDone, setShowDone] = useState(false)
  const [view, setView] = useState<number | null>(null)          // วันที่กำลังดู (dayIndex) · null = วันในเซฟ
  const [saves, setSaves] = useState<SaveData[] | null>(null)
  const [setDate, setSetDate] = useState(false)
  const [, bump] = useState(0)
  useEffect(() => { loadEvents().then(setEvents, () => setEvents([])) }, [])
  if (!s) return null

  const todayI = dayIndex(s.date)
  const vi = view ?? todayI
  const vd = fromIndex(vi)
  const isToday = vi === todayI
  const weekStart = vi - ((vd.day - 1) % 7)

  // เรือนกระจก: ขึ้นเฉพาะวันที่ถึงรอบเก็บ
  const anc = fd && !(fd instanceof Error) ? fd.ancient : null
  const gh = s.greenhouse
  const ghDay = gh.planted && anc ? harvests(gh.planted, fromIndex(vi), anc.growth_days, anc.regrow_days, 1)[0] : undefined
  const ghReady = ghDay === vi && gh.plants > 0
  let ghDone = false
  try { ghDone = localStorage.getItem(DONE_KEY(s, vi)) === '1' } catch {}

  const bdays = (events ?? []).filter((e) => e.kind === 'birthday' && onDay(e, vd))
  const fests = (events ?? []).filter((e) => e.kind === 'festival' && onDay(e, vd))
  const nextFest = (() => {
    const fs = (events ?? []).filter((e) => e.kind === 'festival')
    for (let k = 1; k <= 112; k++) {
      const d = fromIndex(vi + k)
      const f = fs.find((e) => e.season === d.season && e.day_start === d.day)
      if (f) return { f, k }
    }
    return null
  })()

  // งาน: ของวันที่ดู + งานที่ค้าง (ครบกำหนดก่อนวันนี้และยังไม่เสร็จ) เมื่อดูวันนี้
  const tasks = s.todos.filter((t) => sameDay(t.due, vd) || (isToday && t.status === 'open' && t.due && dayIndex(t.due) < todayI))
  const late = (t: Todo) => t.status === 'open' && !!t.due && dayIndex(t.due) < todayI
  const done = tasks.filter((t) => t.status === 'done').length
  const toggle = (id: string) => updateSave((x) => ({ ...x, todos: x.todos.map((t) => t.id === id ? { ...t, status: t.status === 'done' ? 'open' : 'done', doneAt: t.status === 'done' ? undefined : new Date().toISOString() } : t) }))
  const nextDay = () => { updateSave((x) => ({ ...x, date: fromIndex(dayIndex(x.date) + 1) })); setView(null) }

  return (
    <div style={{ position: 'relative', minHeight: '100%' }}>
      <div style={{ padding: '56px 16px 110px', display: 'flex', flexDirection: 'column', gap: 18 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <button aria-label="ตั้งวันในเกม" onClick={() => setSetDate(true)} style={{ border: 0, background: 'transparent', padding: 0, textAlign: 'left', display: 'flex', flexDirection: 'column', gap: 2, color: 'var(--ink)' }}>
            <span style={{ fontSize: 13, color: 'var(--soft)', fontWeight: 500 }}>ปีที่ {vd.year} · <SIcon s={vd.season} /></span>
            <h1 style={{ fontSize: 34, fontWeight: 700, letterSpacing: '-.02em', display: 'flex', alignItems: 'center', gap: 8 }}>วันที่ {vd.day}
              <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--accent)', border: '1px solid var(--line2)', borderRadius: 14, padding: '4px 10px', letterSpacing: 0 }}>เปลี่ยนวัน</span>
            </h1>
          </button>
          <button aria-label="เปลี่ยนเซฟ" onClick={() => listSaves().then(setSaves)} style={{ height: 44, padding: '0 12px', border: '1px solid var(--line2)', borderRadius: 12, background: '#FFF', display: 'flex', alignItems: 'center', gap: 8, fontSize: 14, fontWeight: 600, maxWidth: 170 }}>
            <span style={{ width: 8, height: 8, borderRadius: 4, background: 'var(--accent)', flexShrink: 0 }} />
            <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{s.name}</span>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--soft)" stroke-width="2" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg>
          </button>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, minmax(0,1fr))', gap: 6 }}>
          {Array.from({ length: 7 }, (_, k) => {
            const i = weekStart + k, d = fromIndex(i)
            if (d.season !== vd.season) return <span />
            const sel = i === vi, cur = i === todayI
            const dot = (events ?? []).some((e) => onDay(e, d))
            return (
              <button aria-pressed={sel} aria-label={`วันที่ ${d.day}`} onClick={() => setView(i === todayI ? null : i)} style={{ height: 56, borderRadius: 12, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 1, background: sel ? 'var(--ink)' : '#FFF', color: sel ? '#FFF' : 'var(--ink)', border: sel ? 0 : cur ? '1.5px solid var(--accent)' : '1px solid var(--line)' }}>
                <span style={{ fontSize: 11, fontWeight: 500, opacity: .7 }}>{WEEK[(d.day - 1) % 7]}</span>
                <span style={{ fontSize: 16, fontWeight: 700 }}>{d.day}</span>
                <span style={{ width: 4, height: 4, borderRadius: 2, background: dot ? (sel ? '#FFF' : 'var(--accent)') : 'transparent' }} />
              </button>
            )
          })}
        </div>

        {isToday
          ? <button onClick={nextDay} style={{ height: 52, border: 0, borderRadius: 14, background: 'var(--ink)', color: '#FFF', fontSize: 16, fontWeight: 600, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10 }}>
              เริ่มวันใหม่ <span style={{ color: '#9A9A9A', fontWeight: 500 }}>{s.date.day} → {fromIndex(todayI + 1).day}{fromIndex(todayI + 1).season !== s.date.season ? <> <SIcon s={fromIndex(todayI + 1).season} /></> : ''}</span>
            </button>
          : <button onClick={() => setView(null)} style={{ height: 52, border: '1px solid var(--line2)', borderRadius: 14, background: '#FFF', fontSize: 15, fontWeight: 600 }}>กลับไปวันนี้ (วันที่ {s.date.day})</button>}

        {ghReady && anc && !ghDone && (
          <div style={{ border: '1px solid var(--line2)', borderRadius: 16, padding: 14, display: 'flex', alignItems: 'center', gap: 12 }}>
            <Pic id="img_ancient_fruit" size={48} r={10} />
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 1 }}>
              <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--accent)' }}>เรือนกระจกพร้อมเก็บ</span>
              <span style={{ fontSize: 16, fontWeight: 700 }}>{anc.name_en} × {n(gh.plants * anc.min_harvest)}</span>
              <span style={{ fontSize: 13, color: 'var(--mute)' }}>{anc.name_th || 'ชื่อไทย'}</span>
            </div>
            <button onClick={() => { try { localStorage.setItem(DONE_KEY(s, vi), '1') } catch {} bump((v) => v + 1) }} style={{ height: 44, padding: '0 14px', border: '1px solid var(--ink)', borderRadius: 12, background: '#FFF', fontSize: 14, fontWeight: 600 }}>เก็บแล้ว</button>
          </div>
        )}

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0,1fr))', gap: 10 }}>
          <div style={{ background: 'var(--fill2)', borderRadius: 16, padding: 14, display: 'flex', flexDirection: 'column', gap: 8 }}>
            <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--soft)' }}>วันเกิด</span>
            {events == null ? <span style={{ fontSize: 14, color: 'var(--mute)' }}>…</span>
              : bdays.length === 0 ? <span style={{ fontSize: 15, fontWeight: 700 }}>ไม่มีวันนี้</span>
              : bdays.map((b) => (
                <a href={`#/1/npc/${b.npc_id}`} style={{ display: 'flex', alignItems: 'center', gap: 8, textDecoration: 'none', color: 'inherit' }}>
                  <Pic id={b.image_id} size={36} r={8} />
                  <span style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 3, minWidth: 0 }}>
                    <span style={{ fontSize: 15, fontWeight: 700 }}>{b.name_en.replace(/'s Birthday$/, '')}</span>
                    {b.pack === 'sve' ? <Sve /> : <span style={{ fontSize: 12, color: 'var(--mute)' }}>{b.npc_th || 'ชื่อไทย'}</span>}
                  </span>
                </a>
              ))}
          </div>
          <div style={{ background: 'var(--fill2)', borderRadius: 16, padding: 14, display: 'flex', flexDirection: 'column', gap: 6 }}>
            <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--soft)' }}>เทศกาล</span>
            {events == null ? <span style={{ fontSize: 14, color: 'var(--mute)' }}>…</span>
              : fests.length ? fests.map((f) => <span style={{ fontSize: 15, fontWeight: 700 }}>{f.name_en}</span>)
              : <>
                  <span style={{ fontSize: 15, fontWeight: 700 }}>ไม่มีวันนี้</span>
                  <span style={{ fontSize: 12, color: 'var(--mute)' }}>{nextFest ? `ถัดไป: ${nextFest.f.name_en} อีก ${nextFest.k} วัน` : NA}</span>
                </>}
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <H2 right={<span style={{ display: 'flex', alignItems: 'center', gap: 10 }}>{tasks.length > 0 && <span style={{ fontSize: 13, color: 'var(--soft)' }}>{done}/{tasks.length} เสร็จ</span>}<a href="#/0/add" aria-label="เพิ่มงาน" style={{ width: 36, height: 36, borderRadius: 18, background: 'var(--accent)', color: '#FFF', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg></a></span>}>{isToday ? 'งานวันนี้' : `งานวันที่ ${vd.day}`}</H2>
          {tasks.length === 0 ? <Empty>ยังไม่มีงาน · กด + เพื่อเพิ่ม</Empty> : tasks.map((t) => (
            <label style={{ minHeight: 48, display: 'flex', alignItems: 'center', gap: 12, borderBottom: '1px solid var(--line)' }}>
              <input type="checkbox" checked={t.status === 'done'} onChange={() => toggle(t.id)} style={{ width: 22, height: 22, accentColor: 'var(--accent)', margin: 0 }} />
              <span style={{ flex: 1, fontSize: 15, fontWeight: 500, textDecoration: t.status === 'done' ? 'line-through' : 'none', color: t.status === 'done' ? 'var(--mute)' : 'var(--ink)' }}>{t.title}</span>
              {late(t) && <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--accent)' }}>ค้าง</span>}
            </label>
          ))}
        </div>
        {isToday && (() => {
          const fl = s.todos.filter((t) => !t.due)
          if (!fl.length) return null
          const open = fl.filter((t) => t.status === 'open'), fin = fl.filter((t) => t.status === 'done')
          const item = (t: Todo) => (
            <label style={{ minHeight: 48, display: 'flex', alignItems: 'center', gap: 12, borderBottom: '1px solid var(--line)' }}>
              <input type="checkbox" checked={t.status === 'done'} onChange={() => toggle(t.id)} style={{ width: 22, height: 22, accentColor: 'var(--accent)', margin: 0 }} />
              <span style={{ flex: 1, fontSize: 15, fontWeight: 500, textDecoration: t.status === 'done' ? 'line-through' : 'none', color: t.status === 'done' ? 'var(--mute)' : 'var(--ink)' }}>{t.title}</span>
            </label>
          )
          return (
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              <H2 right={<span style={{ fontSize: 13, color: 'var(--soft)' }}>เหลือ {open.length}</span>}>งานไม่กำหนดวัน</H2>
              {open.length === 0 ? <span style={{ fontSize: 13, color: 'var(--mute)', padding: '8px 0' }}>ทำครบแล้ว</span> : open.map(item)}
              {fin.length > 0 && <button onClick={() => setShowDone(!showDone)} style={{ alignSelf: 'flex-start', marginTop: 8, height: 32, padding: '0 12px', borderRadius: 16, border: '1px solid var(--line2)', background: '#FFF', fontSize: 12, fontWeight: 700, color: 'var(--soft)' }}>{showDone ? 'ซ่อนที่เสร็จแล้ว' : `ดูที่เสร็จแล้ว (${fin.length})`}</button>}
              {showDone && fin.map(item)}
            </div>
          )
        })()}
      </div>


      {setDate && <PickDate title="ตอนนี้ในเกมคือวันไหน" value={s.date} onPick={(d) => { updateSave((x) => ({ ...x, date: d })); setView(null); setSetDate(false) }} onClose={() => setSetDate(false)} />}
      {saves && (
        <Sheet title="เปลี่ยนเซฟ" onClose={() => setSaves(null)}>
          <Label>เซฟในเครื่อง</Label>
          {saves.map((x) => (
            <button onClick={() => { if (x.id === s.id) return setSaves(null); setActiveId(x.id).then(() => location.reload()) }} style={{ minHeight: 60, display: 'flex', alignItems: 'center', gap: 12, padding: '0 14px', borderRadius: 14, background: '#FFF', border: x.id === s.id ? '1.5px solid var(--ink)' : '1px solid var(--line2)', textAlign: 'left' }}>
              <span style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
                <span style={{ fontSize: 15, fontWeight: 700 }}>{x.name}</span>
                <span style={{ fontSize: 12, color: 'var(--mute)' }}>ปีที่ {x.date.year} · <SIcon s={x.date.season} size={16} /> วันที่ {x.date.day}</span>
              </span>
              {x.id === s.id && <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--accent)' }}>ใช้อยู่</span>}
            </button>
          ))}
          <span style={{ fontSize: 12, color: 'var(--mute)' }}>สร้าง/ลบเซฟได้ที่แท็บ เพิ่มเติม</span>
        </Sheet>
      )}
    </div>
  )
}

