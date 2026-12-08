// 25 · ระดับ · อาชีพ (รีดีไซน์) — การ์ดทักษะ แตะเพื่อตั้งเลเวลและอาชีพ · บันทึกในการ์ด
import { useState } from 'preact/hooks'
import { useDraft, useSave } from './data/useSave'
import type { SkillName } from './data/save'
import { bonus, processOptions, profShort, qualityFactor, useCalcData, type Profession } from './data/calc'
import { Back, Label, n, NA, Pic, SaveBar, Stepper } from './kit'

const SKILLS: [SkillName, string][] = [['Farming', 'ปลูกพืช · เลี้ยงสัตว์ · แปรรูป'], ['Fishing', 'ตกปลา'], ['Mining', 'ขุดแร่'], ['Foraging', 'หาของป่า']]

export function Skills2() {
  const s0 = useSave()
  const { cur: s, dirty, upd, save } = useDraft(s0)
  const d = useCalcData()
  const [open, setOpen] = useState<SkillName | null>('Farming')
  const [where, setWhere] = useState<SkillName | null>(null)
  if (d instanceof Error) throw d
  if (!s || !d) return null
  const lv = s.skills.levels
  const chosen = new Set(s.skills.professions)
  const setLevel = (k: SkillName, v: number) => { setWhere(k); upd((x) => {
    const profs = x.skills.professions.filter((id) => { const p = d.professions.find((q) => q.id === id); return !p || p.skill !== k || p.level <= v })
    return { ...x, skills: { levels: { ...x.skills.levels, [k]: v }, professions: profs } }
  }) }
  const choose = (p: Profession) => { setWhere(p.skill as SkillName); upd((x) => {
    const same = d.professions.filter((q) => q.skill === p.skill && (q.level === p.level || (p.level === 5 && q.level === 10)))
    return { ...x, skills: { ...x.skills, professions: [...x.skills.professions.filter((id) => !same.some((q) => q.id === id)), p.id] } }
  }) }
  const prof = (p: Profession) => {
    const on = chosen.has(p.id)
    return (
      <button aria-pressed={on} onClick={() => choose(p)} style={{ minHeight: 84, borderRadius: 12, background: '#FFF', border: on ? '1.5px solid var(--ink)' : '1px solid var(--line2)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 3, padding: '8px 4px', position: 'relative' }}>
        {on && <span style={{ position: 'absolute', top: 6, right: 6, width: 16, height: 16, borderRadius: 8, background: 'var(--ink)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="#FFF" stroke-width="4" aria-hidden="true"><path d="M5 12l5 5 9-10" /></svg></span>}
        <Pic id={`img_profession_${p.id}`} size={28} r={6} frame={false} />
        <span style={{ fontSize: 13, fontWeight: 700 }}>{p.name_en}</span>
        <span style={{ fontSize: 11, color: 'var(--mute)', textAlign: 'center', lineHeight: 1.3 }}>{profShort(p) ?? NA}</span>
      </button>
    )
  }
  const picked = (k: SkillName) => d.professions.filter((p) => p.skill === k && chosen.has(p.id)).map((p) => p.name_en).join(' · ')

  const b = bonus(d, s)
  const noProf = { ...s, skills: { ...s.skills, professions: [] } }
  const pump = d.crops.find((c) => c.id === 'pumpkin'), anc = d.crops.find((c) => c.id === 'ancient_fruit')
  const ex: [string, number | null, number | null][] = []
  if (pump) {
    ex.push([`${pump.name_en} ขายสด`, pump.sell_price, Math.floor(pump.sell_price * b.crop)])
    const j0 = processOptions(d, noProf, pump).find((o) => o.machine === 'preserves_jar'), j1 = processOptions(d, s, pump).find((o) => o.machine === 'preserves_jar')
    if (j0 && j1) ex.push([`${pump.name_en} → ${j0.rule.output_name}`, j0.price, j1.price])
  }
  if (anc) {
    const k0 = processOptions(d, noProf, anc).find((o) => o.machine === 'keg'), k1 = processOptions(d, s, anc).find((o) => o.machine === 'keg')
    if (k0 && k1) ex.push([`${anc.name_en} → ${k0.rule.output_name}`, k0.price, k1.price])
  }
  const q0 = qualityFactor(d, 0, 0), q1 = qualityFactor(d, lv.Farming, 0)

  return (
    <div style={{ display: 'flex', flexDirection: 'column' }}>
      <div style={{ padding: '52px 16px 0' }}><Back title="ระดับ · อาชีพ" /></div>
      <div style={{ padding: '16px 16px 24px', display: 'flex', flexDirection: 'column', gap: 12 }}>
        {SKILLS.map(([k, sub]) => {
          const isOpen = open === k
          const l5 = d.professions.filter((p) => p.skill === k && p.level === 5)
          const p5 = l5.find((p) => chosen.has(p.id))
          const l10 = d.professions.filter((p) => p.skill === k && p.level === 10 && (!p5 || p.parent_id === p5.id))
          return (
            <div style={{ border: '1px solid var(--line2)', borderRadius: 16, padding: '4px 14px', display: 'flex', flexDirection: 'column' }}>
              <button onClick={() => setOpen(isOpen ? null : k)} aria-expanded={isOpen} style={{ minHeight: 60, border: 0, background: 'transparent', display: 'flex', alignItems: 'center', gap: 12, padding: 0, textAlign: 'left' }}>
                <Pic id={`img_skill_${k.toLowerCase()}`} size={36} r={8} />
                <span style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
                  <span style={{ fontSize: 15, fontWeight: 700 }}>{k}</span>
                  <span style={{ fontSize: 12, color: 'var(--mute)' }}>{picked(k) || sub}</span>
                </span>
                <span style={{ height: 26, padding: '0 9px', borderRadius: 13, background: 'var(--fill)', display: 'inline-flex', alignItems: 'center', fontSize: 12, fontWeight: 700 }}>Lv {lv[k]}</span>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--mute)" stroke-width="2.4" aria-hidden="true" style={{ transform: isOpen ? 'rotate(90deg)' : 'none' }}><path d="M9 6l6 6-6 6" /></svg>
              </button>
              {isOpen && <div style={{ display: 'flex', flexDirection: 'column', gap: 12, paddingBottom: 12 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, borderTop: '1px solid var(--line)', paddingTop: 12 }}>
                  <span style={{ flex: 1, fontSize: 14, fontWeight: 600 }}>เลเวล <span style={{ fontSize: 12, color: 'var(--mute)', fontWeight: 400 }}>0–10</span></span>
                  <Stepper label={`เลเวล ${k}`} value={lv[k]} min={0} max={10} onChange={(v) => setLevel(k, v)} />
                  <button onClick={() => setLevel(k, 10)} style={{ height: 34, padding: '0 9px', border: 0, borderRadius: 8, background: 'var(--fill)', fontSize: 12, fontWeight: 700 }}>เต็ม</button>
                </div>
                {!d.professions.length ? <span style={{ fontSize: 13, color: 'var(--mute)' }}>{NA}</span> : lv[k] < 5 ? <span style={{ fontSize: 12, color: 'var(--mute)' }}>ถึงเลเวล 5 แล้วเลือกอาชีพได้</span> : <>
                  <Label right={<span style={{ fontSize: 11, color: 'var(--mute)' }}>เลือกได้ 1</span>}>อาชีพ เลเวล 5</Label>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0,1fr))', gap: 8, marginTop: -6 }}>{l5.map(prof)}</div>
                  {lv[k] >= 10 && p5 && <>
                    <Label right={<span style={{ fontSize: 11, color: 'var(--mute)' }}>ต่อจาก {p5.name_en}</span>}>อาชีพ เลเวล 10</Label>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0,1fr))', gap: 8, marginTop: -6 }}>{l10.map(prof)}</div>
                  </>}
                </>}
                {where === k && <SaveBar inline dirty={dirty} onSave={save} />}
              </div>}
            </div>
          )
        })}
        <span style={{ fontSize: 12, color: 'var(--mute)' }}>Combat ไม่มีผลกับการคำนวณ จึงไม่ต้องตั้ง</span>

        <div style={{ display: 'flex', flexDirection: 'column', marginTop: 10 }}>
          <Label right={<span style={{ fontSize: 11, color: 'var(--mute)' }}>ก่อน → หลังโบนัส</span>}>ผลกับราคา</Label>
          {ex.map(([l, x, y]) => (
            <div style={{ minHeight: 52, display: 'flex', alignItems: 'center', gap: 10, borderBottom: '1px solid var(--line)' }}>
              <span style={{ flex: 1, fontSize: 14, fontWeight: 600 }}>{l}</span>
              <span style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end' }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 14 }}>
                  <span style={{ color: 'var(--mute)' }}>{x == null ? '—' : `${n(x)}g`}</span>
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="var(--mute)" stroke-width="2.6" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
                  <span style={{ fontWeight: 700, color: x != null && y != null && y > x ? 'var(--good)' : 'var(--ink)' }}>{y == null ? NA : `${n(y)}g`}</span>
                </span>
                <span style={{ fontSize: 11, color: x != null && y != null && y > x ? 'var(--good)' : 'var(--mute)' }}>{x == null || y == null ? '' : y > x ? `+${n(y - x)}g · +${Math.round(((y - x) / x) * 100)}%` : 'ไม่เปลี่ยน'}</span>
              </span>
            </div>
          ))}
          {q0 != null && q1 != null && lv.Farming > 0 && <span style={{ fontSize: 12, color: 'var(--soft)', lineHeight: 1.5, paddingTop: 8 }}>Farming เลเวล {lv.Farming}: ผลผลิตคุณภาพดีขึ้น ราคาเฉลี่ย ×{q1.toFixed(2)} (เลเวล 0 = ×{q0.toFixed(2)})</span>}
          <span style={{ fontSize: 12, color: 'var(--mute)', paddingTop: 6 }}>ใช้กับแนะนำปลูก แปรรูป และเลี้ยงสัตว์ทุกหน้า</span>
        </div>
      </div>
    </div>
  )
}
