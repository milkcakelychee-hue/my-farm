// 24 · อาคารในฟาร์ม (รีดีไซน์) — เช็กลิสต์ว่ามีอะไรแล้ว · แยกตามช่าง · บันทึกในการ์ด
import { useState } from 'preact/hooks'
import { useDraft, useSave } from './data/useSave'
import { useFarmData } from './data/farmdata'
import { Back, Label, n, NA, Pic, SaveBar, Sheet, Stepper } from './kit'

const WHO: Record<string, string> = { Robin: 'ช่างไม้', Wizard: 'พ่อมด' }

export function Buildings2() {
  const s0 = useSave()
  const { cur: s, dirty, upd, save } = useDraft(s0)
  const d = useFarmData()
  const [where, setWhere] = useState('')
  const [pick, setPick] = useState('')
  if (!s || !d) return null
  if (d instanceof Error) throw d
  const total = d.buildings.length
  const built = d.buildings.filter((b) => (s.buildings[b.id] ?? 0) > 0).length
  const set = (g: string, id: string, v: number) => { setWhere(g); upd((x) => ({ ...x, buildings: { ...x.buildings, [id]: v } })) }
  const groups = [...new Set(d.buildings.map((b) => b.builder))]

  return (
    <div style={{ display: 'flex', flexDirection: 'column' }}>
      <div style={{ padding: '52px 16px 0' }}><Back title="อาคารในฟาร์ม" /></div>
      <div style={{ padding: '16px 16px 24px', display: 'flex', flexDirection: 'column', gap: 22 }}>
        <div style={{ background: 'var(--ink)', color: '#FFF', borderRadius: 16, padding: 16, display: 'flex', flexDirection: 'column', gap: 10 }}>
          <span style={{ fontSize: 13, color: '#BDBDBD' }}>สร้างแล้ว</span>
          <span style={{ fontSize: 32, fontWeight: 700, lineHeight: 1 }}>{built} <span style={{ fontSize: 16, color: '#BDBDBD' }}>จาก {total} ชนิด</span></span>
          <div style={{ height: 6, borderRadius: 3, background: 'rgba(255,255,255,.15)', overflow: 'hidden' }}><div style={{ width: `${total ? (built / total) * 100 : 0}%`, height: '100%', background: 'var(--accent)' }} /></div>
          <span style={{ fontSize: 12, color: '#9A9A9A' }}>Coop · Barn ตั้งที่หน้าบ้านสัตว์</span>
        </div>

        {groups.map((g) => (
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <Label right={<span style={{ display: 'flex', alignItems: 'center', gap: 10 }}><span style={{ fontSize: 12, color: 'var(--mute)' }}>{WHO[g] ?? ''}</span><button aria-label={`เลือกอาคารของ ${g}`} onClick={() => setPick(g)} style={{ width: 32, height: 32, border: 0, borderRadius: 16, background: 'var(--accent)', color: '#FFF', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 0 }}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg></button></span>}><span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}><Pic id={`img_npc_${g.toLowerCase()}`} size={24} r={6} />{g.toUpperCase()} · {d.buildings.filter((b) => b.builder === g && (s.buildings[b.id] ?? 0) > 0).length} ชนิด</span></Label>
            {(() => { const mine = d.buildings.filter((b) => b.builder === g && ((s.buildings[b.id] ?? 0) > 0 || where === g && s0?.buildings[b.id])); return mine.length === 0 && where !== g ? <span style={{ fontSize: 13, color: 'var(--mute)' }}>ยังไม่มี · กด + เพื่อเลือก</span> : (
            <div style={{ border: '1px solid var(--line2)', borderRadius: 16, padding: '2px 14px 10px' }}>
              {mine.map((b, i) => {
                const c = s.buildings[b.id] ?? 0
                const cost = [b.cost_gold == null ? null : `${n(b.cost_gold)}g`, ...b.materials.map((m) => `${m.name_en} ${n(m.qty)}`)].filter(Boolean).join(' · ')
                return (
                  <div style={{ minHeight: 60, display: 'flex', alignItems: 'center', gap: 10, borderTop: i ? '1px solid var(--line)' : 'none', padding: '6px 0' }}>
                    <span style={{ position: 'relative', flexShrink: 0 }}>
                      <span style={{ opacity: c ? 1 : 0.45, display: 'block' }}><Pic id={`img_building_${b.id}`} size={36} r={8} /></span>
                      {c > 0 && <span style={{ position: 'absolute', right: -4, bottom: -4, width: 16, height: 16, borderRadius: 8, background: 'var(--good)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="#FFF" stroke-width="4" aria-hidden="true"><path d="M5 12l5 5 9-10" /></svg></span>}
                    </span>
                    <a href={`#/1/building/${b.id}`} style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', textDecoration: 'none', color: 'var(--ink)' }}>
                      <span style={{ fontSize: 15, fontWeight: 700, color: c ? 'var(--ink)' : 'var(--soft)' }}>{b.name_en}</span>
                      <span style={{ fontSize: 11, color: 'var(--mute)', lineHeight: 1.35 }}>{c ? (b.name_th ?? 'ชื่อไทย') : cost || NA}</span>
                    </a>
                    <Stepper label={b.name_en} value={c} onChange={(v) => set(g, b.id, v)} />
                  </div>
                )
              })}
              {where === g && <SaveBar inline dirty={dirty} onSave={save} />}
            </div>) })()}
          </div>
        ))}
      </div>
      {pick && (
        <Sheet title={`เลือกอาคาร · ${pick}`} onClose={() => setPick('')}>
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            {d.buildings.filter((b) => b.builder === pick).map((b) => {
              const has = (s.buildings[b.id] ?? 0) > 0
              const cost = [b.cost_gold == null ? null : `${n(b.cost_gold)}g`, ...b.materials.map((m) => `${m.name_en} ${n(m.qty)}`)].filter(Boolean).join(' · ')
              return (
                <button disabled={has} onClick={() => { set(pick, b.id, 1); setPick('') }} style={{ minHeight: 56, border: 0, borderBottom: '1px solid var(--line)', background: 'transparent', display: 'flex', alignItems: 'center', gap: 12, padding: '6px 0', textAlign: 'left' }}>
                  <Pic id={`img_building_${b.id}`} size={36} r={8} />
                  <span style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
                    <span style={{ fontSize: 15, fontWeight: 700 }}>{b.name_en}</span>
                    <span style={{ fontSize: 11, color: 'var(--mute)', lineHeight: 1.35 }}>{has ? 'มีแล้ว' : cost || NA}</span>
                  </span>
                </button>
              )
            })}
          </div>
        </Sheet>
      )}
    </div>
  )
}
