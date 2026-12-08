// 22c · บ้านสัตว์ (รีดีไซน์) — การ์ดแยกทีละหลัง · เลือกขั้นของแต่ละหลัง ระบบคิดจำนวนตัวให้
import { useEffect, useState } from 'preact/hooks'
import { query } from './data/gamedb'
import { useDraft, useSave } from './data/useSave'
import type { HouseLevel } from './data/save'
import { animalRows, useCalcData } from './data/calc'
import { capacity, HOUSE_KEYS, HOUSE_NAMES, useFarmData } from './data/farmdata'
import { Back, Label, NA, Pic, Primary, SaveBar, Sheet, Stepper } from './kit'

type K = 'coop' | 'barn'
const WHO: Record<K, string> = { coop: 'ไก่ · เป็ด · กระต่าย', barn: 'วัว · แพะ · แกะ · หมู' }

type Animal = { id: string; name_en: string; name_th: string | null; building: string; building_level: number | null; image_id: string | null }
let cache: Animal[] | null = null
const loadAnimals = async () => (cache ??= await query<Animal>(`SELECT id, name_en, name_th, building, building_level, image_id FROM animal WHERE building IN ('Coop','Barn') ORDER BY building_level, price IS NULL, price`))

export function AnimalHousing2() {
  const s0 = useSave()
  const { cur: s, dirty, upd, save } = useDraft(s0)
  const d = useFarmData()
  const cd = useCalcData()
  const [hideRec, setHideRec] = useState(() => localStorage.getItem('hideAnimalRec') === '1')
  const toggleRec = (v: boolean) => { localStorage.setItem('hideAnimalRec', v ? '1' : '0'); setHideRec(v) }
  const [del, setDel] = useState<{ k: K; i: number } | null>(null)
  const [where, setWhere] = useState('')   // การ์ดที่แก้ล่าสุด → ปุ่มบันทึกอยู่ในการ์ดนั้น
  const [pick, setPick] = useState<{ k: K; i: number } | null>(null)
  const [animals, setAnimals] = useState<Animal[]>(cache ?? [])
  useEffect(() => { loadAnimals().then(setAnimals, () => {}) }, [])
  if (!s || !d) return null
  if (d instanceof Error) throw d
  const total = (k: K) => s.animal_housing[k].reduce<number | null>((a, l) => { const c = capacity(d, k, l); return a == null || c == null ? null : a + c }, 0)
  const setL = (k: K, f: (ls: HouseLevel[]) => HouseLevel[]) => upd((x) => ({ ...x, animal_housing: { ...x.animal_housing, [k]: f(x.animal_housing[k]) } }))
  const ha = (k: K, i: number) => s.house_animals?.[k]?.[i] ?? {}
  const setA = (k: K, i: number, id: string, v: number) => { setWhere(`${k}${i}`); upd((x) => {
    const arr = x.animal_housing[k].map((_, m) => ({ ...(x.house_animals?.[k]?.[m] ?? {}) }))
    arr[i][id] = v
    return { ...x, house_animals: { ...(x.house_animals ?? { coop: [], barn: [] }), [k]: arr } }
  }) }
  const add = (k: K) => { setWhere(`${k}${s.animal_housing[k].length}`); upd((x) => ({ ...x, animal_housing: { ...x.animal_housing, [k]: [...x.animal_housing[k], 1] }, house_animals: { ...(x.house_animals ?? { coop: [], barn: [] }), [k]: [...x.animal_housing[k].map((_, m) => x.house_animals?.[k]?.[m] ?? {}), {}] } })) }
  const remove = (k: K, i: number) => { setWhere(k); upd((x) => ({ ...x, animal_housing: { ...x.animal_housing, [k]: x.animal_housing[k].filter((_, m) => m !== i) }, house_animals: { ...(x.house_animals ?? { coop: [], barn: [] }), [k]: x.animal_housing[k].map((_, m) => x.house_animals?.[k]?.[m] ?? {}).filter((_, m) => m !== i) } })) }
  const raised = (k: K) => s.animal_housing[k].reduce((a, _, i) => a + Object.values(ha(k, i)).reduce((p, q) => p + q, 0), 0)
  const tc = total('coop'), tb = total('barn')

  const section = (k: K) => {
    const ls = s.animal_housing[k]
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <Label right={<span style={{ display: 'flex', alignItems: 'center', gap: 10 }}><span style={{ fontSize: 12, color: 'var(--mute)' }}>{WHO[k]}</span><button aria-label={`เพิ่ม ${HOUSE_NAMES[k][0]}`} onClick={() => add(k)} style={{ width: 32, height: 32, border: 0, borderRadius: 16, background: 'var(--accent)', color: '#FFF', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 0 }}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg></button></span>}>{HOUSE_NAMES[k][0].toUpperCase()} · {ls.length} หลัง</Label>
        {ls.length === 0 && <span style={{ fontSize: 13, color: 'var(--mute)' }}>ยังไม่มี · กด + เพื่อเพิ่ม</span>}
        {ls.map((lvl, i) => {
          const c = capacity(d, k, lvl)
          return (
            <div style={{ border: '1px solid var(--line2)', borderRadius: 16, padding: 14, display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <Pic id={`img_building_${HOUSE_KEYS[k][lvl - 1]}`} size={40} r={9} />
                <span style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
                  <span style={{ fontSize: 15, fontWeight: 700 }}>{HOUSE_NAMES[k][lvl - 1]}</span>
                  <span style={{ fontSize: 12, color: 'var(--mute)' }}>หลังที่ {i + 1} · {c == null ? NA : `เลี้ยงได้ ${c} ตัว`}</span>
                </span>
                {lvl < 3 && <button aria-label={`อัปเกรดเป็น ${HOUSE_NAMES[k][lvl as 1 | 2]}`} onClick={() => { setWhere(`${k}${i}`); setL(k, (xs) => xs.map((x, m) => (m === i ? ((lvl + 1) as HouseLevel) : x))) }} style={{ height: 30, padding: '0 10px', border: 0, borderRadius: 15, background: 'var(--fill)', fontSize: 12, fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 4 }}><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" aria-hidden="true"><path d="M12 19V5M5 12l7-7 7 7" /></svg>อัปเกรด</button>}
                <button aria-label={`ลบ ${HOUSE_NAMES[k][0]} หลังที่ ${i + 1}`} onClick={() => setDel({ k, i })} style={{ height: 36, padding: '0 10px', border: 0, background: 'transparent', fontSize: 13, fontWeight: 600, color: 'var(--accent-ink)' }}>ลบ</button>
              </div>
              {(() => {
                const mine = ha(k, i), used = Object.values(mine).reduce((p, q) => p + q, 0)
                const ok = animals.filter((a) => a.building.toLowerCase() === k && (a.building_level ?? 1) <= lvl)
                                return <>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, fontWeight: 700, color: c != null && used >= c ? 'var(--good)' : 'var(--mute)' }}><span>สัตว์ในหลังนี้</span><span>{used} / {c ?? '—'} ตัว</span></div>
                  {ok.filter((a) => (mine[a.id] ?? 0) > 0).map((a) => (
                    <div style={{ minHeight: 48, display: 'flex', alignItems: 'center', gap: 10, borderTop: '1px solid var(--line)' }}>
                      <Pic id={a.image_id} size={32} r={7} />
                      <span style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
                        <span style={{ fontSize: 14, fontWeight: 700 }}>{a.name_en}</span>
                        <span style={{ fontSize: 11, color: 'var(--mute)' }}>{a.name_th || 'ชื่อไทย'}</span>
                      </span>
                      <Stepper label={a.name_en} value={mine[a.id] ?? 0} max={(mine[a.id] ?? 0) + Math.max(0, (c ?? 0) - used)} onChange={(v) => setA(k, i, a.id, v)} />
                    </div>
                  ))}
                  {(c == null || used < c) && <button onClick={() => setPick({ k, i })} style={{ height: 40, borderRadius: 10, border: '1.5px dashed var(--slot)', background: '#FFF', fontSize: 13, fontWeight: 700 }}>+ เลือกสัตว์</button>}
                  {(() => {
                    const r = cd && !(cd instanceof Error) ? animalRows(cd, s, k === 'coop' ? 'Coop' : 'Barn').find((x) => x.a.building_level <= lvl) : undefined
                    if (!r || hideRec) return null
                    const v = Math.max(r.sell ?? 0, r.proc?.perDay ?? 0), proc = (r.proc?.perDay ?? -1) > (r.sell ?? -1)
                    return <a href="#/3/animals" style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 10px', borderRadius: 12, background: '#F4FAF4', border: '1px solid #CFE6CF', textDecoration: 'none', color: 'var(--ink)' }}>
                      <span style={{ fontSize: 10, fontWeight: 700, background: 'var(--good)', color: '#FFF', borderRadius: 8, padding: '1px 7px', flexShrink: 0 }}>แนะนำ</span>
                      <Pic id={`img_animal_${r.a.id}`} size={24} r={6} frame={false} />
                      <span style={{ flex: 1, minWidth: 0, fontSize: 12, lineHeight: 1.35 }}><b>{r.a.name_en}</b> <span style={{ color: 'var(--good)', fontWeight: 700 }}>+{v}g/วัน/ตัว</span>{proc && r.proc ? <span style={{ color: 'var(--mute)' }}> · ทำ {r.proc.name}</span> : null}</span>
                      <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--good)', flexShrink: 0 }}>ดูทั้งหมด ›</span>
                    </a>
                  })()}
                </>
              })()}
              {where === `${k}${i}` && <SaveBar inline dirty={dirty} onSave={save} />}
            </div>
          )
        })}
        {where === k && <SaveBar inline dirty={dirty} onSave={save} />}
      </div>
    )
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column' }}>
      <div style={{ padding: '52px 16px 0' }}><Back title="บ้านสัตว์" right={<button role="switch" aria-checked={!hideRec} aria-label="แสดงคำแนะนำ" onClick={() => toggleRec(!hideRec)} style={{ display: 'flex', alignItems: 'center', gap: 8, border: 0, background: 'transparent', padding: 0, fontSize: 12, fontWeight: 700, color: hideRec ? 'var(--mute)' : 'var(--good)' }}>
          แนะนำ
          <span style={{ width: 42, height: 24, borderRadius: 12, background: hideRec ? 'var(--line2)' : 'var(--good)', position: 'relative', transition: 'background .15s' }}><span style={{ position: 'absolute', top: 2, left: hideRec ? 2 : 20, width: 20, height: 20, borderRadius: 10, background: '#FFF', boxShadow: '0 1px 3px rgba(0,0,0,.25)', transition: 'left .15s' }} /></span>
        </button>} /></div>
      <div style={{ padding: '16px 16px 24px', display: 'flex', flexDirection: 'column', gap: 22 }}>
        <div style={{ background: 'var(--ink)', color: '#FFF', borderRadius: 16, padding: 16, display: 'flex', flexDirection: 'column', gap: 10 }}>
          <span style={{ fontSize: 13, color: '#BDBDBD' }}>เลี้ยงได้ทั้งฟาร์ม</span>
          <span style={{ fontSize: 32, fontWeight: 700, lineHeight: 1 }}>{tc == null || tb == null ? NA : `${tc + tb} ตัว`}</span>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
            {([['coop', tc], ['barn', tb]] as const).map(([k, v]) => (
              <div style={{ background: 'rgba(255,255,255,.1)', borderRadius: 12, padding: '10px 12px', display: 'flex', flexDirection: 'column' }}>
                <span style={{ fontSize: 20, fontWeight: 700 }}>{v ?? '—'}</span>
                <span style={{ fontSize: 12, color: '#BDBDBD' }}>{HOUSE_NAMES[k][0]} · {s.animal_housing[k].length} หลัง · เลี้ยงอยู่ {raised(k)}</span>
              </div>
            ))}
          </div>
        </div>
        {section('coop')}
        {section('barn')}
      </div>
      {pick && (() => {
        const lvl = s.animal_housing[pick.k][pick.i], mine = ha(pick.k, pick.i)
        const all = animals.filter((a) => a.building.toLowerCase() === pick.k)
        return (
          <Sheet title={`เลือกสัตว์ · ${HOUSE_NAMES[pick.k][lvl - 1]} หลังที่ ${pick.i + 1}`} onClose={() => setPick(null)}>
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              {all.map((a) => {
                const lock = (a.building_level ?? 1) > lvl, has = (mine[a.id] ?? 0) > 0
                return (
                  <button disabled={lock || has} onClick={() => { setA(pick.k, pick.i, a.id, 1); setPick(null) }} style={{ minHeight: 56, border: 0, borderBottom: '1px solid var(--line)', background: 'transparent', display: 'flex', alignItems: 'center', gap: 12, padding: 0, textAlign: 'left', opacity: lock ? 0.4 : 1 }}>
                    <Pic id={a.image_id} size={36} r={8} />
                    <span style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
                      <span style={{ fontSize: 15, fontWeight: 700 }}>{a.name_en}</span>
                      <span style={{ fontSize: 12, color: 'var(--mute)' }}>{lock ? `ต้องอัปเกรดเป็น ${HOUSE_NAMES[pick.k][((a.building_level ?? 1) - 1) as 0 | 1 | 2]}` : has ? 'เลือกแล้ว' : a.name_th || 'ชื่อไทย'}</span>
                    </span>
                  </button>
                )
              })}
            </div>
          </Sheet>
        )
      })()}
      {del && (
        <Sheet title={`ลบ ${HOUSE_NAMES[del.k][0]} หลังที่ ${del.i + 1}?`} onClose={() => setDel(null)}>
          <span style={{ fontSize: 14, color: 'var(--soft)', lineHeight: 1.5 }}>ลบแค่ในแอป ไม่กระทบเกม</span>
          <Primary onClick={() => { remove(del.k, del.i); setDel(null) }}>ลบ</Primary>
          <button onClick={() => setDel(null)} style={{ height: 48, border: 0, background: 'transparent', fontSize: 15, fontWeight: 600 }}>ยกเลิก</button>
        </Sheet>
      )}
    </div>
  )
}
