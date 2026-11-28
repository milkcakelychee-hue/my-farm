// 21 · รายละเอียด NPC (รีดีไซน์) — ตารางเวลาก่อน แล้วของขวัญแบบเลือกหมวด พร้อมค่าหัวใจ
import { useEffect, useState } from 'preact/hooks'
import { query } from './data/gamedb'
import { useSave } from './data/useSave'
import { hhmm } from './wiki'
import { Back, Empty, NA, Pic, Seg, SIcon, Sve } from './kit'

type Npc = { id: string; name_en: string; name_th: string | null; image_id: string | null; pack: string; birthday_season: string | null; birthday_day: number | null; home: string | null }
type Sch = { season: string | null; day_kind: string; time: number; location: string | null; location_th: string | null }
type Gift = { item_id: string; name_en: string; name_th: string | null; image_id: string | null; taste: string }
const TASTES = [['love', 'รักมาก'], ['like', 'ชอบ'], ['dislike', 'ไม่ชอบ'], ['hate', 'เกลียด']] as const

export function WikiNpc2({ id }: { id: string }) {
  const s = useSave()
  const [p, setP] = useState<Npc | null | undefined>(undefined)
  const [sch, setSch] = useState<Sch[]>([])
  const [gifts, setGifts] = useState<Gift[] | null>(null)
  const [c, setC] = useState<Record<string, number>>({})
  const [kind, setKind] = useState<'normal' | 'rain'>('normal')
  const [taste, setTaste] = useState<string>('love')
  useEffect(() => {
    query<Npc>(`SELECT id, name_en, name_th, image_id, content_pack AS pack, birthday_season, birthday_day, home FROM npc WHERE id = ?`, [id]).then(([x]) => setP(x ?? null))
    query<Sch>(`SELECT season, day_kind, time, location, location_th FROM npc_schedule WHERE npc_id = ? ORDER BY time`, [id]).then(setSch)
    query<Gift>(`SELECT g.item_id, i.name_en, i.name_th, i.image_id, g.taste FROM gift_taste g JOIN item i ON i.id = g.item_id WHERE g.npc_id = ? AND g.taste <> 'neutral' ORDER BY i.name_en`, [id]).then(setGifts, () => setGifts([]))
    query<{ key: string; value: number }>(`SELECT key, value FROM game_constant WHERE key LIKE 'gift_%'`).then((r) => setC(Object.fromEntries(r.map((x) => [x.key, x.value]))))
  }, [id])
  if (p === undefined) return null
  if (p === null) return <div style={{ padding: '52px 16px' }}><Back title="" /><Empty>{NA}</Empty></div>
  const season = s?.date.season
  const rows = sch.filter((x) => x.day_kind === kind && (x.season === season || x.season == null))
  const rowsAny = rows.length ? rows : sch.filter((x) => x.day_kind === kind)
  const list = (gifts ?? []).filter((g) => g.taste === taste)
  const pts = (t: string) => { const v = c[`gift_points_${t}`]; return v == null ? NA : `${v > 0 ? '+' : ''}${v}` }
  const box = (label: string, v: preact.ComponentChildren) => (
    <div style={{ background: 'var(--fill2)', borderRadius: 14, padding: 12, display: 'flex', flexDirection: 'column', gap: 2, minWidth: 0 }}>
      <span style={{ fontSize: 11, fontWeight: 600, color: 'var(--soft)' }}>{label}</span>{v}
    </div>
  )
  return (
    <div style={{ padding: '52px 16px 32px', display: 'flex', flexDirection: 'column', gap: 18 }}>
      <Back title="" />
      <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginTop: -8 }}>
        <Pic id={p.image_id} size={64} r={14} />
        <div style={{ display: 'flex', flexDirection: 'column', gap: 2, minWidth: 0 }}>
          <h1 style={{ fontSize: 28, fontWeight: 700, letterSpacing: '-.02em', display: 'flex', alignItems: 'center', gap: 8 }}>{p.name_en}{p.pack === 'sve' && <Sve />}</h1>
          <span style={{ fontSize: 14, color: 'var(--mute)' }}>{p.name_th || 'ชื่อไทย'} · NPC</span>
        </div>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0,1fr))', gap: 8 }}>
        {box('วันเกิด', p.birthday_season ? <span style={{ fontSize: 16, fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 6 }}><SIcon s={p.birthday_season} size={22} /> วันที่ {p.birthday_day}</span> : <span style={{ fontSize: 16, fontWeight: 700 }}>{NA}</span>)}
        {box('บ้าน', <span style={{ fontSize: 15, fontWeight: 700, lineHeight: 1.35 }}>{p.home ?? NA}</span>)}
      </div>

      <div style={{ display: 'flex', flexDirection: 'column' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, paddingBottom: 8 }}>
          <h2 style={{ fontSize: 17, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6 }}>ตารางเวลา {season && rows.length > 0 && <SIcon s={season} size={20} />}</h2>
          <div style={{ width: 160 }}><Seg items={[{ v: 'normal', label: 'วันปกติ' }, { v: 'rain', label: 'ฝนตก' }]} value={kind} onChange={(v) => setKind(v as 'normal' | 'rain')} h={32} /></div>
        </div>
        {rowsAny.length === 0 ? <Empty>{NA}</Empty> : rowsAny.map((x) => (
          <div style={{ minHeight: 46, display: 'flex', alignItems: 'center', gap: 14, borderBottom: '1px solid var(--line)', padding: '6px 0' }}>
            <span style={{ width: 52, fontSize: 13, fontWeight: 700, flexShrink: 0 }}>{hhmm(x.time)}</span>
            <span style={{ flex: 1, fontSize: 14, lineHeight: 1.4 }}>{x.location_th || x.location || NA}</span>
          </div>
        ))}
        {rows.length === 0 && rowsAny.length > 0 && <span style={{ fontSize: 12, color: 'var(--mute)', paddingTop: 8 }}>ไม่มีตารางของฤดูนี้ แสดงตารางทั้งหมดที่มี</span>}
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <h2 style={{ fontSize: 17, fontWeight: 700 }}>ของขวัญ</h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0,1fr))', gap: 6 }}>
          {TASTES.map(([k, label]) => {
            const on = taste === k
            return (
              <button aria-pressed={on} onClick={() => setTaste(k)} style={{ minHeight: 56, borderRadius: 12, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 2, padding: 4, background: on ? 'var(--ink)' : '#FFF', color: on ? '#FFF' : 'var(--ink)', border: on ? 0 : '1px solid var(--line2)' }}>
                <span style={{ fontSize: 13, fontWeight: 700 }}>{label}</span>
                <span style={{ display: 'flex', alignItems: 'center', gap: 3, fontSize: 11, fontWeight: 600, opacity: 0.8 }}>
                  <svg width="11" height="11" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 21s-7-4.5-7-10a4 4 0 017-2.6A4 4 0 0119 11c0 5.5-7 10-7 10z" /></svg>{pts(k)}
                </span>
              </button>
            )
          })}
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, color: 'var(--soft)' }}>
          <span>{TASTES.find((t) => t[0] === taste)![1]} · {gifts == null ? '…' : `${list.length} ชิ้น`}</span>
          <span>วันเกิด × {c.gift_birthday_mult ?? NA}</span>
        </div>
        {gifts == null ? <Empty>กำลังโหลด…</Empty> : list.length === 0 ? <Empty>{NA}</Empty> : (
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            {list.map((g) => (
              <a href={`#/1/item/${g.item_id}`} style={{ minHeight: 52, display: 'flex', alignItems: 'center', gap: 12, borderBottom: '1px solid var(--line)', textDecoration: 'none', color: 'var(--ink)' }}>
                <Pic id={g.image_id} size={32} r={7} />
                <span style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
                  <span style={{ fontSize: 14, fontWeight: 700 }}>{g.name_en}</span>
                  <span style={{ fontSize: 12, color: 'var(--mute)' }}>{g.name_th || 'ชื่อไทย'}</span>
                </span>
              </a>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
