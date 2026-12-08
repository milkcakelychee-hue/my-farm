// 20 · รายละเอียดอาคาร (รีดีไซน์)
import { useEffect, useState } from 'preact/hooks'
import { query } from './data/gamedb'
import { useSave } from './data/useSave'
import { animalRows, housingCap, useCalcData } from './data/calc'
import { HOUSE_KEYS, HOUSE_NAMES } from './data/farmdata'
import { Back, Empty, n, NA, Pic, Sve } from './kit'
import { buildDraft } from './buildpicker'

type B = { id: string; builder: string; name_en: string; name_th: string | null; cost_gold: number | null; build_days: number | null; image_id: string | null; pack: string; size_w: number | null; size_h: number | null; upgrade_from: string | null }

export function WikiBuilding2({ id }: { id: string }) {
  const s = useSave()
  const cd = useCalcData()
  const [b, setB] = useState<B | null | undefined>(undefined)
  const [mats, setMats] = useState<{ id: string; name_en: string; image_id: string | null; qty: number }[]>([])
  const [ups, setUps] = useState<B[]>([])
  const [animals, setAnimals] = useState<{ id: string; name_en: string; name_th: string | null; image_id: string | null }[]>([])
  useEffect(() => {
    const cols = `id, builder, name_en, name_th, cost_gold, build_days, image_id, content_pack AS pack, size_w, size_h, upgrade_from`
    query<B>(`SELECT ${cols} FROM building WHERE id = ?`, [id]).then(([x]) => setB(x ?? null))
    query<{ id: string; name_en: string; image_id: string | null; qty: number }>(`SELECT i.id, i.name_en, i.image_id, m.qty FROM building_material m JOIN item i ON i.id = m.item_id WHERE m.building_id = ? ORDER BY m.rowid`, [id]).then(setMats)
    query<B>(`WITH RECURSIVE up(x) AS (SELECT id FROM building WHERE upgrade_from = ? UNION ALL SELECT b.id FROM building b JOIN up ON b.upgrade_from = up.x) SELECT ${cols} FROM building WHERE id IN (SELECT x FROM up) ORDER BY rowid`, [id]).then(setUps)
  }, [id])
  const kind = (['coop', 'barn'] as const).find((k) => (HOUSE_KEYS[k] as readonly string[]).includes(id))
  const level = kind ? (HOUSE_KEYS[kind] as readonly string[]).indexOf(id) + 1 : 0
  useEffect(() => {
    if (kind) query<{ id: string; name_en: string; name_th: string | null; image_id: string | null }>(`SELECT id, name_en, name_th, image_id FROM animal WHERE building = ? AND building_level <= ? ORDER BY building_level, name_en`, [kind === 'coop' ? 'Coop' : 'Barn', level]).then(setAnimals)
  }, [id])
  if (b === undefined) return null
  if (b === null) return <div style={{ padding: '52px 16px' }}><Back title="" /><Empty>{NA}</Empty></div>

  // ในฟาร์มตอนนี้
  let have: { title: string; sub: string } | null = null
  if (s) {
    if (kind) {
      const ls = s.animal_housing[kind]
      const top = ls.length ? Math.max(...ls) : 0
      const cap = cd && !(cd instanceof Error) ? housingCap(cd, s, kind) : null
      have = ls.length ? { title: `${HOUSE_NAMES[kind][top - 1]}${ls.length > 1 ? ` × ${ls.length}` : ''}`, sub: cap == null ? NA : `เลี้ยงได้ ${cap} ตัว` } : { title: 'ยังไม่มี', sub: 'ตั้งได้ที่ My Farm' }
    } else {
      const c = s.buildings[id] ?? 0
      have = { title: c ? `มีแล้ว ${c} หลัง` : 'ยังไม่มี', sub: 'ตั้งได้ที่ My Farm › อาคาร' }
    }
  }
  const best = kind && s && cd && !(cd instanceof Error) ? animalRows(cd, s, kind === 'coop' ? 'Coop' : 'Barn').filter((r) => !r.locked)[0] : undefined
  const bestDay = best ? Math.max(best.sell ?? 0, best.proc?.perDay ?? 0) : 0
  const box = (label: string, v: preact.ComponentChildren) => (
    <div style={{ background: 'var(--fill2)', borderRadius: 14, padding: 12, display: 'flex', flexDirection: 'column', gap: 2, minWidth: 0 }}>
      <span style={{ fontSize: 11, fontWeight: 600, color: 'var(--soft)' }}>{label}</span>{v}
    </div>
  )
  const big = (v: string, unit?: string) => <span style={{ fontSize: 20, fontWeight: 700 }}>{v}{unit && <span style={{ fontSize: 13, fontWeight: 600 }}>{unit}</span>}</span>
  const row = (href: string | null, img: string | null, name: string, note: string, th?: string | null) => (
    <a href={href ?? undefined} style={{ minHeight: 52, display: 'flex', alignItems: 'center', gap: 12, borderBottom: '1px solid var(--line)', textDecoration: 'none', color: 'var(--ink)' }}>
      <Pic id={img} size={32} r={7} />
      <span style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
        <span style={{ fontSize: 14, fontWeight: 700 }}>{name}</span>
        {th !== undefined && <span style={{ fontSize: 12, color: 'var(--mute)' }}>{th || 'ชื่อไทย'}</span>}
      </span>
      <span style={{ fontSize: 12, color: 'var(--soft)' }}>{note}</span>
    </a>
  )
  const label = (t: string) => <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--mute)', letterSpacing: '.06em', padding: '6px 0 2px' }}>{t}</span>
  return (
    <div style={{ padding: '52px 16px 32px', display: 'flex', flexDirection: 'column', gap: 18 }}>
      <Back title="" />
      <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginTop: -8 }}>
        <Pic id={b.image_id} size={64} r={14} />
        <div style={{ display: 'flex', flexDirection: 'column', gap: 2, minWidth: 0 }}>
          <h1 style={{ fontSize: 28, fontWeight: 700, letterSpacing: '-.02em', display: 'flex', alignItems: 'center', gap: 8 }}>{b.name_en}{b.pack === 'sve' && <Sve />}</h1>
          <span style={{ fontSize: 14, color: 'var(--mute)' }}>{b.name_th || 'ชื่อไทย'} · อาคาร · {b.builder}</span>
        </div>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0,1fr))', gap: 8 }}>
        {box('ใช้เวลาสร้าง', b.build_days == null ? big(NA) : b.build_days === 0 ? big('ทันที') : big(`${b.build_days} `, 'วัน'))}
        {box('ขนาด', big(b.size_w && b.size_h ? `${b.size_w}×${b.size_h}` : NA))}
        {box('ราคา', b.cost_gold == null ? big(NA) : big(n(b.cost_gold), 'g'))}
      </div>
      {have && (
        <a href={kind ? '#/2/animals' : '#/2/buildings'} style={{ border: '1px solid var(--line2)', borderRadius: 16, padding: 14, display: 'flex', alignItems: 'center', gap: 12, textDecoration: 'none', color: 'var(--ink)' }}>
          <Pic id={b.image_id} size={40} r={9} />
          <span style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 2 }}>
            <span style={{ fontSize: 12, color: 'var(--soft)' }}>ในฟาร์มตอนนี้</span>
            <span style={{ fontSize: 16, fontWeight: 700 }}>{have.title}{kind && have.sub ? ` · ${have.sub}` : ''}</span>
            {!kind && <span style={{ fontSize: 12, color: 'var(--mute)' }}>{have.sub}</span>}
          </span>
        </a>
      )}
      {kind && (
        <a href="#/3/animals" style={{ borderRadius: 16, padding: 14, display: 'flex', alignItems: 'center', gap: 12, textDecoration: 'none', color: '#FFF', background: 'var(--good)' }}>
          <span style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 2 }}>
            <span style={{ fontSize: 12, fontWeight: 600, opacity: 0.85 }}>แนะนำเลี้ยงใน {kind === 'coop' ? 'Coop' : 'Barn'}</span>
            <span style={{ fontSize: 17, fontWeight: 700 }}>{best ? `${best.a.name_en} · +${n(bestDay)}g ต่อวัน` : 'ตั้งขั้นคอกใน My Farm ก่อน'}</span>
          </span>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#FFF" stroke-width="2.2" aria-hidden="true"><path d="M9 6l6 6-6 6" /></svg>
        </a>
      )}

      <button onClick={() => { buildDraft.qty = { [b.id]: 1 }; buildDraft.other = ''; location.hash = '#/0/add/build/review' }} style={{ height: 52, border: 0, borderRadius: 14, background: 'var(--accent)', color: '#FFF', fontSize: 16, fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>สร้างอาคารนี้ · ลงงานหาวัตถุดิบ
      </button>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
        <h2 style={{ fontSize: 17, fontWeight: 700 }}>วัตถุดิบและอัปเกรด</h2>
        {label('วัตถุดิบ')}
        {mats.length === 0 ? <Empty>{b.cost_gold ? 'ใช้แค่เงิน' : NA}</Empty> : (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 2 }}>
            {mats.map((m) => <a href={`#/1/item/${m.id}`} style={{ minHeight: 34, padding: '4px 10px 4px 5px', borderRadius: 9, background: 'var(--fill2)', display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 13, fontWeight: 600, textDecoration: 'none', color: 'var(--ink)' }}><Pic id={m.image_id} size={22} r={5} frame={false} />{m.name_en} ×{n(m.qty)}</a>)}
          </div>
        )}
        {ups.length > 0 && <>{label('อัปเกรดต่อเป็น')}{ups.map((u) => row(`#/1/building/${u.id}`, u.image_id, u.name_en, `${u.cost_gold == null ? NA : `${n(u.cost_gold)}g`} · ${u.build_days == null ? NA : u.build_days === 0 ? 'ทันที' : `${u.build_days} วัน`}`))}</>}
        {animals.length > 0 && <>{label('สัตว์ที่เลี้ยงได้')}{animals.map((a) => row(null, a.image_id, a.name_en, '', a.name_th))}</>}
      </div>
    </div>
  )
}
