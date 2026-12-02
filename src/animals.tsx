// 22c · บ้านสัตว์ (รีดีไซน์) — การ์ดแยกทีละหลัง · เลือกขั้นของแต่ละหลัง ระบบคิดจำนวนตัวให้
import { useState } from 'preact/hooks'
import { updateSave, useSave } from './data/useSave'
import type { HouseLevel } from './data/save'
import { capacity, HOUSE_KEYS, HOUSE_NAMES, useFarmData } from './data/farmdata'
import { Back, Label, NA, Pic, Primary, Sheet } from './kit'

type K = 'coop' | 'barn'
const WHO: Record<K, string> = { coop: 'ไก่ · เป็ด · กระต่าย', barn: 'วัว · แพะ · แกะ · หมู' }

export function AnimalHousing2() {
  const s = useSave()
  const d = useFarmData()
  const [del, setDel] = useState<{ k: K; i: number } | null>(null)
  if (!s || !d) return null
  if (d instanceof Error) throw d
  const total = (k: K) => s.animal_housing[k].reduce<number | null>((a, l) => { const c = capacity(d, k, l); return a == null || c == null ? null : a + c }, 0)
  const setL = (k: K, f: (ls: HouseLevel[]) => HouseLevel[]) => updateSave((x) => ({ ...x, animal_housing: { ...x.animal_housing, [k]: f(x.animal_housing[k]) } }))
  const tc = total('coop'), tb = total('barn')

  const section = (k: K) => {
    const ls = s.animal_housing[k]
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <Label right={<span style={{ fontSize: 12, color: 'var(--mute)' }}>{WHO[k]}</span>}>{HOUSE_NAMES[k][0].toUpperCase()} · {ls.length} หลัง</Label>
        {ls.map((lvl, i) => {
          const c = capacity(d, k, lvl)
          return (
            <div style={{ border: '1px solid var(--line2)', borderRadius: 16, padding: 14, display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <Pic id={`img_building_${HOUSE_KEYS[k][lvl - 1]}`} size={40} r={9} />
                <span style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
                  <span style={{ fontSize: 15, fontWeight: 700 }}>{HOUSE_NAMES[k][0]} หลังที่ {i + 1}</span>
                  <span style={{ fontSize: 12, color: 'var(--mute)' }}>{c == null ? NA : `เลี้ยงได้ ${c} ตัว`}</span>
                </span>
                <button aria-label={`ลบ ${HOUSE_NAMES[k][0]} หลังที่ ${i + 1}`} onClick={() => setDel({ k, i })} style={{ height: 36, padding: '0 10px', border: 0, background: 'transparent', fontSize: 13, fontWeight: 600, color: 'var(--accent-ink)' }}>ลบ</button>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0,1fr))', gap: 8 }}>
                {HOUSE_NAMES[k].map((hn, j) => {
                  const on = lvl === j + 1, cc = capacity(d, k, j + 1)
                  return (
                    <button aria-pressed={on} onClick={() => setL(k, (xs) => xs.map((x, m) => (m === i ? ((j + 1) as HouseLevel) : x)))}
                      style={{ minHeight: 84, borderRadius: 12, background: '#FFF', border: on ? '1.5px solid var(--ink)' : '1px solid var(--line2)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 3, padding: '6px 2px' }}>
                      <Pic id={`img_building_${HOUSE_KEYS[k][j]}`} size={28} r={6} frame={false} />
                      <span style={{ fontSize: 12, fontWeight: on ? 700 : 600, lineHeight: 1.2, textAlign: 'center' }}>{hn}</span>
                      <span style={{ fontSize: 11, color: 'var(--mute)' }}>{cc == null ? NA : `${cc} ตัว`}</span>
                    </button>
                  )
                })}
              </div>
            </div>
          )
        })}
        <button onClick={() => setL(k, (xs) => [...xs, 1])} style={{ height: 48, borderRadius: 14, border: '1.5px dashed var(--slot)', background: '#FFF', fontSize: 14, fontWeight: 700 }}>+ เพิ่ม {HOUSE_NAMES[k][0]}</button>
      </div>
    )
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column' }}>
      <div style={{ padding: '52px 16px 0' }}><Back title="บ้านสัตว์" /></div>
      <div style={{ padding: '16px 16px 24px', display: 'flex', flexDirection: 'column', gap: 22 }}>
        <div style={{ background: 'var(--ink)', color: '#FFF', borderRadius: 16, padding: 16, display: 'flex', flexDirection: 'column', gap: 10 }}>
          <span style={{ fontSize: 13, color: '#BDBDBD' }}>เลี้ยงได้ทั้งฟาร์ม</span>
          <span style={{ fontSize: 32, fontWeight: 700, lineHeight: 1 }}>{tc == null || tb == null ? NA : `${tc + tb} ตัว`}</span>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
            {([['coop', tc], ['barn', tb]] as const).map(([k, v]) => (
              <div style={{ background: 'rgba(255,255,255,.1)', borderRadius: 12, padding: '10px 12px', display: 'flex', flexDirection: 'column' }}>
                <span style={{ fontSize: 20, fontWeight: 700 }}>{v ?? '—'}</span>
                <span style={{ fontSize: 12, color: '#BDBDBD' }}>{HOUSE_NAMES[k][0]} · {s.animal_housing[k].length} หลัง</span>
              </div>
            ))}
          </div>
        </div>
        {section('coop')}
        {section('barn')}
      </div>
      {del && (
        <Sheet title={`ลบ ${HOUSE_NAMES[del.k][0]} หลังที่ ${del.i + 1}?`} onClose={() => setDel(null)}>
          <span style={{ fontSize: 14, color: 'var(--soft)', lineHeight: 1.5 }}>ลบแค่ในแอป ไม่กระทบเกม</span>
          <Primary onClick={() => { setL(del.k, (xs) => xs.filter((_, m) => m !== del.i)); setDel(null) }}>ลบ</Primary>
          <button onClick={() => setDel(null)} style={{ height: 48, border: 0, background: 'transparent', fontSize: 15, fontWeight: 600 }}>ยกเลิก</button>
        </Sheet>
      )}
    </div>
  )
}
