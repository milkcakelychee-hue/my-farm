// แท็บคำนวณ — บอร์ด 27 Calculate · 24 AdvisorFresh · 25 AdvisorProcess · 24b SeedPlan · 26 AnimalAdvisor · 28 Skills
// ทุกตัวเลขมาจากฐานข้อมูลเกม + เซฟ · ตัวเลขรวมโบนัสอาชีพที่ตั้งไว้ (Blue เลือก "รวมโบนัสแล้ว + ป้ายบอก")
import { useState } from 'preact/hooks'
import { updateSave, useDraft, useSave } from './data/useSave'
import {
  animalRows, bestValue, profShort, bonus, daysLeft, freshPlan, groupOf, housingCap, processOptions, useCalcData, qualityFactor,
  type CalcData, type FreshRow, type Group, type Profession,
} from './data/calc'
import { useFarmData } from './data/farmdata'
import type { SaveData, SkillName } from './data/save'
import { BRAND160, Body, COL, Card, Count, Divider, Head, I, Loading, NA, Slot, SubHeader, n } from './myfarm'
import { ConfirmDelete, Skeleton } from './ui'
import * as K from './kit'

export const goCalc = (sub?: string) => { location.hash = `#/3${sub ? '/' + sub : ''}` }
const sg = (v: number) => `${v < 0 ? '−' : '+'}${n(Math.abs(v))}g`
const GREEN = '#3F5510'

function useAll() {
  const s = useSave(); const d = useCalcData()
  if (d instanceof Error) throw d
  return s && d ? { s, d } : null
}
const farmTiles = (s: SaveData, sel?: string[] | null) => {
  const ps = s.plots.filter((p) => p.location === 'farm' && (!sel || sel.includes(p.id)))
  return { flower: ps.reduce((a, p) => a + p.split.flower, 0), once: ps.reduce((a, p) => a + p.split.once, 0), regrow: ps.reduce((a, p) => a + p.split.regrow, 0), total: ps.reduce((a, p) => a + p.tiles, 0), plots: ps.length }
}
const fertOf = (d: CalcData, s: SaveData) => d.fertilizers.find((f) => f.id === s.calc?.fertilizer) ?? d.fertilizers.find((f) => f.id === 'quality_fertilizer') ?? d.fertilizers[0] ?? null

/** ป้ายบอกว่าตัวเลขรวมโบนัสอาชีพหรือยัง */
function BonusTag({ d, s }: { d: CalcData; s: SaveData }) {
  const on = bonus(d, s).any
  return <a href="#/2/skills" style={{ alignSelf: 'flex-start', height: 24, padding: '0 9px', display: 'inline-flex', alignItems: 'center', borderRadius: 12, background: on ? '#EAF4EA' : 'var(--accent-soft)', color: on ? 'var(--good)' : 'var(--accent-ink)', fontSize: 11, fontWeight: 700, textDecoration: 'none' }}>{on ? 'รวมโบนัสอาชีพแล้ว' : 'ยังไม่รวมโบนัสอาชีพ · ตั้งค่า'}</a>
}
function Cmp({ label, value, win, sub, size = 17 }: { label: string; value: string; win?: boolean; sub?: string; size?: number }) {
  const neg = value.startsWith('−')
  return (
    <div style={{ flex: 1, minWidth: 0, padding: '8px 10px', borderRadius: 10, display: 'flex', flexDirection: 'column', gap: 1, ...(win ? { border: '1.5px solid var(--good)', background: '#EAF4EA' } : { border: '1px solid var(--line2)', background: '#FFF' }) }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
        <span style={{ fontSize: 11, color: 'var(--mute)' }}>{label}</span>
        {win && <span style={{ fontSize: 10, fontWeight: 700, color: 'var(--good)' }}>✓ ดีกว่า</span>}
      </div>
      <span style={{ fontSize: size, fontWeight: 700, color: neg ? 'var(--accent-ink)' : win ? 'var(--good)' : 'var(--soft)' }}>{value}</span>
      {sub && <span style={{ fontSize: 11, color: 'var(--mute)', lineHeight: 1.3 }}>{sub}</span>}
    </div>
  )
}
const DESC: Record<Group, string> = { once: 'เก็บครั้งเดียวแล้วปลูกใหม่', regrow: 'ปลูกครั้งเดียว เก็บได้หลายครั้ง', flower: 'ดอกไม้ ขายได้ / ใช้ทำน้ำผึ้ง' }
const GROUPS: [Group, string][] = [['once', 'โตครั้งเดียว'], ['regrow', 'เก็บซ้ำได้'], ['flower', 'ไม้ดอก']]

/** แผนซื้อเมล็ด = พืชอันดับ 1 ของแต่ละกลุ่ม (เปลี่ยนเองได้ในหน้าแผน) */
/** ช่องที่แบ่งให้แต่ละพืชในกลุ่ม: ตามที่ผู้ใช้แบ่งไว้ ไม่งั้นให้พืชที่เลือก/แนะนำเต็มกลุ่ม */
function allocOf(rows: FreshRow[], tiles: Record<Group, number>, calc: SaveData['calc'], g: Group): Record<string, number> {
  const opts = rows.filter((r) => r.group === g && r.crop.seed_price != null && bestValue(r) > -Infinity)
  const saved = calc?.alloc?.[g]
  if (saved) {
    const out: Record<string, number> = {}; let left = tiles[g]
    for (const [id, v] of Object.entries(saved)) if (v > 0 && left > 0 && opts.some((o) => o.crop.id === id)) { out[id] = Math.min(v, left); left -= out[id] }
    return out
  }
  const r = opts.find((x) => x.crop.id === calc?.pick?.[g]) ?? opts.find((x) => bestValue(x) > 0) ?? opts[0]
  return r && tiles[g] ? { [r.crop.id]: tiles[g] } : {}
}
function seedPlan(rows: FreshRow[], tiles: Record<Group, number>, calc: SaveData['calc']) {
  return GROUPS.flatMap(([g, label]) => {
    const opts = rows.filter((r) => r.group === g && r.crop.seed_price != null && bestValue(r) > -Infinity)
    return Object.entries(allocOf(rows, tiles, calc, g)).flatMap(([id, cnt]) => {
      const r = opts.find((o) => o.crop.id === id)
      if (!r || !cnt) return []
      // โตครั้งเดียว: ต้องซื้อเมล็ดใหม่ทุกรอบ · เก็บซ้ำ: ซื้อครั้งเดียว
      const rounds = r.crop.regrow_days ? 1 : Math.max(1, r.harvests)
      const fert = r.best === 'fert' && r.bestFert?.price != null ? r.bestFert : null
      const bags = cnt * rounds
      const fertCost = fert ? cnt * fert.price! : 0
      const profit = tiles[g] ? Math.round(bestValue(r) * cnt / tiles[g]) : 0
      return [{ g, label, row: r, opts, tiles: cnt, rounds, bags, seedCost: bags * (r.crop.seed_price ?? 0), fert, fertCost, profit, cost: bags * (r.crop.seed_price ?? 0) + fertCost }]
    })
  })
}

/* ---------- 27 · แท็บคำนวณ ---------- */
export function Calculate() {
  const a = useAll(); const fd = useFarmData()
  if (!a || !fd || fd instanceof Error) return <Loading />
  const { s, d } = a
  const t = farmTiles(s)
  const tiles = { flower: t.flower, once: t.once, regrow: t.regrow }
  const rows = freshPlan(d, s, tiles, fertOf(d, s)?.id ?? null)
  const top = rows.find((r) => r.group === 'once') ?? rows[0]
  const plan = seedPlan(rows, tiles, s.calc)
  const cost = plan.reduce((x, p) => x + p.cost, 0)
  const cc = housingCap(fd, s, 'coop'), cb = housingCap(fd, s, 'barn')
  const animalsTop = (['Barn', 'Coop'] as const).map((k) => ({ k, r: animalRows(d, s, k).filter((r) => !r.locked)[0] })).filter((x) => x.r).sort((x, y) => (y.r.proc?.perDay ?? y.r.sell ?? 0) - (x.r.proc?.perDay ?? x.r.sell ?? 0))[0]
  const anc = fd.ancient
  const need = anc ? s.greenhouse.plants * anc.min_harvest * (fd.wine?.input_qty ?? 1) : null
  const short = need == null ? null : Math.max(0, need - s.machines.keg)
  const b = bonus(d, s)
  const profNames = d.professions.filter((p) => s.skills.professions.includes(p.id)).map((p) => p.name_en)
  const row = (img: string | null | undefined, title: string, sub: string, label: string, value: string, href: string, warn?: boolean, hi?: boolean) => (
    <a href={href} style={hi ? { minHeight: 76, display: 'flex', alignItems: 'center', gap: 12, textDecoration: 'none', color: 'var(--ink)', padding: '10px 12px', margin: '6px 0', borderRadius: 14, background: '#EAF4EA', border: '1.5px solid var(--good)' } : { minHeight: 72, display: 'flex', alignItems: 'center', gap: 12, borderBottom: '1px solid var(--line)', textDecoration: 'none', color: 'var(--ink)', padding: '8px 0' }}>
      <K.Pic id={img ?? null} size={40} r={9} />
      <span style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
        <span style={{ fontSize: 15, fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 6 }}>{title}{hi && <span style={{ height: 18, padding: '0 7px', borderRadius: 9, background: 'var(--good)', color: '#FFF', fontSize: 10, fontWeight: 700, display: 'inline-flex', alignItems: 'center' }}>แนะนำ</span>}</span>
        <span style={{ fontSize: 12, color: hi ? 'var(--ink2)' : 'var(--mute)' }}>{sub}</span>
      </span>
      <span style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', maxWidth: '45%' }}>
        <span style={{ fontSize: 11, color: 'var(--mute)', textAlign: 'right' }}>{label}</span>
        <span style={{ fontSize: 14, fontWeight: 700, textAlign: 'right', color: warn ? 'var(--accent-ink)' : hi ? 'var(--good)' : 'var(--ink)' }}>{value}</span>
      </span>
      <K.Chev />
    </a>
  )
  return (
    <div style={{ padding: '56px 16px 28px', display: 'flex', flexDirection: 'column', gap: 22 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
        <h1 style={{ fontSize: 34, fontWeight: 700, letterSpacing: '-.02em' }}>คำนวณ</h1>
        <span style={{ fontSize: 13, color: 'var(--soft)', paddingBottom: 6, display: 'inline-flex', alignItems: 'center', gap: 4 }}>{s.name} · <K.SIcon s={s.date.season} size={16} /> {s.date.day}</span>
      </div>
      <div style={{ background: 'var(--ink)', color: '#FFF', borderRadius: 18, padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
          <span style={{ fontSize: 13, color: '#BDBDBD', display: 'inline-flex', alignItems: 'center', gap: 4 }}>ฤดู <K.SIcon s={s.date.season} size={16} /> เหลืออีก</span>
          <span style={{ fontSize: 32, fontWeight: 700 }}>{daysLeft(s)} วัน</span>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0,1fr))', gap: 8 }}>
          {([['ช่องปลูก', n(t.total)], ['ที่เลี้ยงสัตว์', cc == null || cb == null ? '—' : `${cc + cb}`], ['Keg', `${s.machines.keg}`]] as const).map(([l, v]) => (
            <div style={{ background: 'rgba(255,255,255,.08)', borderRadius: 10, padding: '8px 10px', display: 'flex', flexDirection: 'column' }}><span style={{ fontSize: 11, color: '#BDBDBD' }}>{l}</span><span style={{ fontSize: 17, fontWeight: 700 }}>{v}</span></div>
          ))}
        </div>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column' }}>
        <K.H2>วางแผนฤดูนี้</K.H2>
        {row(top ? `img_${top.crop.id}` : null, 'แนะนำปลูก', 'ปลูกสด · แปรรูป · เทียบปุ๋ย', top ? `อันดับ 1 ${GROUPS.find((g) => g[0] === top.group)![1]}` : 'ยังไม่มีพืชที่ปลูกทัน', top ? `${top.crop.name_en} ${sg(bestValue(top))}` : '—', '#/3/fresh', false, true)}
        {row('img_mixed_seeds', 'แผนซื้อเมล็ด', 'ซื้ออะไร กี่ถุง เท่าไหร่', 'เงินที่ต้องเตรียม', `${n(cost)}g`, '#/3/seeds')}
      </div>
      <div style={{ display: 'flex', flexDirection: 'column' }}>
        <K.H2>ฟาร์มส่วนอื่น</K.H2>
        {row(`img_animal_${animalsTop?.r.a.id ?? "chicken"}`, 'แนะนำเลี้ยงสัตว์', 'ตามคอกที่มี · ขายเลย vs แปรรูป', animalsTop ? `อันดับ 1 ${animalsTop.k}` : 'ยังไม่มีคอกสัตว์', animalsTop ? `${animalsTop.r.a.name_en} +${n(Math.max(animalsTop.r.proc?.perDay ?? 0, animalsTop.r.sell ?? 0))}g/วัน` : '—', '#/3/animals', false, true)}
        {row('img_ancient_fruit', 'เตรียม Keg เรือนกระจก', `${anc?.name_en ?? 'Ancient Fruit'} · ต้องมี ${need ?? '—'}`, 'ขาดอีก', short == null ? NA : `${short} ตัว`, '#/2/greenhouse', !!short)}
      </div>
      <a href="#/2/skills" style={{ border: '1px solid var(--line2)', borderRadius: 14, padding: '10px 14px', display: 'flex', alignItems: 'center', gap: 12, textDecoration: 'none', color: 'var(--ink)' }}>
        <K.Pic id="img_skill_farming" size={36} r={8} />
        <span style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
          <span style={{ fontSize: 15, fontWeight: 700 }}>ค่าที่ใช้คำนวณ · ระดับ อาชีพ</span>
          <span style={{ fontSize: 12, color: b.any ? 'var(--good)' : 'var(--accent-ink)' }}>{b.set ? `Farming ${s.skills.levels.Farming}${profNames.length ? ' · ' + profNames.join(', ') : ''}` : 'ยังไม่ได้ตั้ง · ยังไม่รวมโบนัสอาชีพ'}</span>
        </span>
        <K.Chev />
      </a>
    </div>
  )
}

/* ---------- แถบสลับ ปลูกสด / แปรรูป ---------- */
function ModeTabs({ mode }: { mode: 'fresh' | 'process' }) {
  return <K.Seg items={[{ v: 'fresh', label: <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}><K.Pic id="img_pumpkin" size={20} r={4} frame={false} />ปลูกสด</span> }, { v: 'process', label: <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}><K.Pic id="img_keg" size={20} r={4} frame={false} />แปรรูป</span> }]} value={mode} onChange={(v) => goCalc(v)} h={48} />
}
/** หัวหน้าย่อยของคำนวณ (ดีไซน์ใหม่) */
function CHead({ title, s, d }: { title: string; s: SaveData; d: CalcData }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
      <K.Back title={title} right={<span style={{ fontSize: 12, color: 'var(--soft)', display: 'inline-flex', alignItems: 'center', gap: 4 }}><K.SIcon s={s.date.season} size={14} /> {s.date.day} · เหลือ {daysLeft(s)} วัน</span>} />
      <div style={{ paddingLeft: 52 }}><BonusTag d={d} s={s} /></div>
    </div>
  )
}

/* ---------- 24 · แนะนำปลูก · ปลูกสด ---------- */
/** อธิบายว่าปลูก/เก็บกี่รอบ วันไหน — ตามแบบที่ชนะ (ปลูกเปล่าหรือปุ๋ยที่ดีสุด) */
function Rounds({ r, day, season }: { r: FreshRow; day: number; season: string }) {
  const regrow = r.crop.regrow_days
  const plant = regrow ? [day] : Array.from({ length: r.harvests }, (_, i) => day + i * r.g)
  const harvest = regrow ? Array.from({ length: r.harvests }, (_, i) => day + r.g + i * regrow) : plant.map((p) => p + r.g)
  const how = r.best === 'fert' && r.bestFert ? `ใส่ ${r.bestFert.name_en}` : 'ปลูกเปล่า'
  const dd = (d: number) => (d > 28 ? `${d - 28} (ฤดูถัดไป)` : `${d}`)
  const rows = regrow ? harvest.map((h, i) => ({ k: `ครั้งที่ ${i + 1}`, p: i === 0 ? plant[0] : null, h })) : plant.map((p, i) => ({ k: `รอบ ${i + 1}`, p, h: harvest[i] }))
  const cell = { fontSize: 12, padding: '5px 0', borderTop: '1px solid var(--line)' } as const
  return (
    <div style={{ background: 'var(--fill2)', borderRadius: 10, padding: '8px 10px', display: 'flex', flexDirection: 'column', gap: 4 }}>
      <span style={{ fontSize: 12, fontWeight: 700 }}>
        {regrow ? `ปลูกครั้งเดียว · เก็บ ${r.harvests} ครั้ง` : `ปลูก ${r.harvests} รอบ · รอบละ ${r.g} วัน`}
      </span>
      <span style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: 'var(--ink2)' }}>
        <K.SIcon s={season} size={14} />🌱 ปลูกวันที่ {plant[0]} · 🧺 เก็บครั้งสุดท้ายวันที่ {dd(harvest[harvest.length - 1])}
      </span>
      <span style={{ fontSize: 11, color: 'var(--mute)' }}>{regrow ? `โต ${r.g} วัน แล้วเก็บซ้ำทุก ${regrow} วัน` : 'เก็บแล้วปลูกใหม่วันเดียวกัน'} · {how}{r.best === 'fert' && r.bestFert?.kind === 'speed' ? ' (โตเร็วขึ้น)' : ''}</span>
      <details>
        <summary style={{ fontSize: 12, fontWeight: 700, color: 'var(--accent)', cursor: 'pointer', padding: '4px 0' }}>ดูวันปลูก–เก็บทั้งหมด</summary>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', marginTop: 4 }}>
          {['', '🌱 ปลูก', '🧺 เก็บ'].map((h) => <span style={{ fontSize: 11, color: 'var(--mute)', paddingBottom: 3 }}>{h}</span>)}
          {rows.map((x) => <><span style={{ ...cell, fontWeight: 700 }}>{x.k}</span><span style={cell}>{x.p == null ? '–' : `วันที่ ${x.p}`}</span><span style={{ ...cell, color: 'var(--good)', fontWeight: 700 }}>วันที่ {dd(x.h)}</span></>)}
        </div>
      </details>
    </div>
  )
}

export function AdvisorFresh() {
  const a = useAll()
  const [pickFert, setPickFert] = useState(false)
  const [cmp, setCmp] = useState<string | null>(null)
  const dr = useDraft(a?.s ?? null)
  const [where, setWhere] = useState<Group | null>(null)
  const [sel, setSel] = useState<string[] | null>(null)
  const [more, setMore] = useState<Record<string, boolean>>({})
  if (!a) return <Loading />
  const { s, d } = a
  const t = farmTiles(s, sel)
  const farmPlots = s.plots.filter((p) => p.location === 'farm')
  const tiles = { flower: t.flower, once: t.once, regrow: t.regrow }
  const base = t.total || 1
  const ct = { flower: tiles.flower || base, once: tiles.once || base, regrow: tiles.regrow || base }
  const rows = freshPlan(d, s, ct)
  const grp = GROUPS
  const cur = dr.cur ?? s
  const al = (g: Group) => allocOf(rows, tiles, cur.calc, g)
  const used = (g: Group) => Object.values(al(g)).reduce((x, v) => x + v, 0)
  const setN = (g: Group, id: string, v: number) => { setWhere(g); dr.upd((x) => ({ ...x, calc: { ...x.calc, alloc: { ...x.calc?.alloc, [g]: { ...allocOf(rows, tiles, x.calc, g), [id]: v } } } })) }
  const cf = cmp ? d.fertilizers.find((f) => f.id === cmp) ?? null : null
  return (
    <div style={{ display: 'flex', flexDirection: 'column' }}>
      <div style={{ padding: '52px 16px 0' }}><CHead title="แนะนำปลูก" s={s} d={d} /></div>
      <div style={{ padding: '16px 16px 24px', display: 'flex', flexDirection: 'column', gap: 18 }}>
        <ModeTabs mode="fresh" />
        <div style={{ border: '1px solid var(--line2)', borderRadius: 14, padding: '12px 14px', display: 'flex', flexDirection: 'column', gap: 10 }}>
          <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ flex: 1, display: 'flex', flexDirection: 'column' }}><span style={{ fontSize: 12, color: 'var(--mute)' }}>ช่องปลูกจาก My Farm</span><span style={{ fontSize: 16, fontWeight: 700 }}>{n(t.total)} ช่อง · {t.plots} แปลง</span></span>
            <a href="#/2" style={{ fontSize: 12, fontWeight: 700, color: 'var(--accent)', textDecoration: 'none' }}>แก้แปลง</a>
          </span>
          {farmPlots.length > 1 && <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            <button onClick={() => setSel(null)} style={{ height: 30, padding: '0 12px', borderRadius: 15, fontSize: 12, fontWeight: 700, border: sel ? '1px solid var(--line2)' : 0, background: sel ? '#FFF' : 'var(--ink)', color: sel ? 'var(--ink)' : '#FFF' }}>ทุกแปลง</button>
            {farmPlots.map((p) => {
              const on = !!sel?.includes(p.id)
              return <button onClick={() => { const nx = on ? sel!.filter((x) => x !== p.id) : [...(sel ?? []), p.id]; setSel(nx.length ? nx : null) }} style={{ height: 30, padding: '0 12px', borderRadius: 15, fontSize: 12, fontWeight: 700, border: on ? 0 : '1px solid var(--line2)', background: on ? 'var(--ink)' : '#FFF', color: on ? '#FFF' : 'var(--ink)' }}>{on ? '✓ ' : ''}{p.name}</button>
            })}
          </div>}
          {t.total > 0 && <>
            <div style={{ display: 'flex', gap: 2, height: 12, borderRadius: 6, overflow: 'hidden', background: 'var(--line)' }}>
              {(['once', 'regrow', 'flower'] as const).map((k) => tiles[k] > 0 && <span style={{ flex: tiles[k], background: COL[k] }} />)}
              {t.total - tiles.once - tiles.regrow - tiles.flower > 0 && <span style={{ flex: t.total - tiles.once - tiles.regrow - tiles.flower, background: 'var(--line)' }} />}
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0,1fr))', gap: '4px 12px' }}>
              {([...GROUPS, ['empty', 'ช่องว่าง']] as [string, string][]).map(([k, label]) => {
                const v = k === 'empty' ? t.total - tiles.once - tiles.regrow - tiles.flower : tiles[k as Group]
                if (k === 'empty' && v <= 0) return null
                return <span style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: v ? 'var(--ink)' : 'var(--mute)' }}>
                  <span style={{ width: 10, height: 10, borderRadius: 3, background: k === 'empty' ? 'var(--line)' : COL[k as Group], flexShrink: 0 }} />
                  <span style={{ flex: 1 }}>{label}</span><b>{n(v)}</b><span style={{ color: 'var(--mute)', width: 34, textAlign: 'right' }}>{Math.round((v / t.total) * 100)}%</span>
                </span>
              })}
            </div>
          </>}
        </div>
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <button onClick={() => setPickFert(!pickFert)} style={{ minHeight: 56, border: '1px solid var(--line2)', borderRadius: 14, background: '#FFF', display: 'flex', alignItems: 'center', gap: 10, padding: '6px 12px', textAlign: 'left' }}>
            {cf ? <K.Pic id={`img_${cf.id}`} size={30} r={7} /> : <span style={{ width: 30, height: 30, borderRadius: 7, background: 'var(--fill)', display: 'grid', placeItems: 'center', fontSize: 15 }}>✨</span>}
            <span style={{ flex: 1, display: 'flex', flexDirection: 'column' }}><span style={{ fontSize: 11, color: 'var(--mute)' }}>เทียบปลูกเปล่ากับ</span><span style={{ fontSize: 14, fontWeight: 700 }}>{cf ? cf.name_en : 'ปุ๋ยที่คุ้มสุด (เลือกให้อัตโนมัติ)'}</span></span>
            <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--accent)' }}>เปลี่ยน</span>
          </button>
          {pickFert && <div style={{ display: 'flex', flexDirection: 'column', marginTop: 6 }}>
            {[null, ...d.fertilizers].map((f) => {
              const on = (f?.id ?? null) === cmp
              const off = f?.kind === 'none'
              return (
                <button disabled={off} onClick={() => { setCmp(f?.id ?? null); setPickFert(false) }} style={{ minHeight: 52, border: 0, borderBottom: '1px solid var(--line)', background: on ? '#FFF4EF' : 'transparent', display: 'flex', alignItems: 'center', gap: 10, padding: '4px 8px', textAlign: 'left', opacity: off ? 0.45 : 1, color: 'var(--ink)' }}>
                  {f ? <K.Pic id={`img_${f.id}`} size={26} r={6} frame={false} /> : <span style={{ width: 26, textAlign: 'center', fontSize: 15 }}>✨</span>}
                  <span style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
                    <span style={{ fontSize: 13, fontWeight: 700 }}>{f ? f.name_en : 'ปุ๋ยที่คุ้มสุด (อัตโนมัติ)'}</span>
                    <span style={{ fontSize: 11, color: 'var(--mute)' }}>{!f ? 'แต่ละพืชเลือกปุ๋ยที่ซื้อด้วยเงินได้และกำไรสุดให้' : f.kind === 'quality' ? `เพิ่มโอกาสได้ของคุณภาพดี ระดับ ${f.level}` : f.kind === 'speed' ? `โตเร็วขึ้น ${f.pct}%` : 'ไม่มีผลกับกำไร (ช่วยเก็บน้ำ)'}</span>
                  </span>
                  {f && <span style={{ fontSize: 12, fontWeight: 600, color: f.price == null ? 'var(--mute)' : 'var(--ink)', textAlign: 'right', maxWidth: '38%' }}>{f.price != null ? `${n(f.price)}g/ช่อง` : f.buy ? f.buy.split(' · ')[0] : NA}</span>}
                  {on && <span style={{ color: 'var(--accent)', fontWeight: 800 }}>✓</span>}
                </button>
              )
            })}
            <span style={{ fontSize: 11, color: 'var(--mute)', paddingTop: 6 }}>ปุ๋ยที่ซื้อด้วยเงินไม่ได้ (Qi Gem ฯลฯ) ยังไม่คิดค่าปุ๋ย</span>
          </div>}
        </div>
        {grp.map(([g, label]) => {
          const rs = rows.filter((r) => r.group === g)
          return (
            <section style={{ background: 'var(--fill2)', borderRadius: 18, padding: 12, display: 'flex', flexDirection: 'column', gap: 10, borderTop: `4px solid ${COL[g]}`, marginTop: 6 }}>
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10, padding: '2px 2px 4px' }}>
                <span style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 2 }}>
                  <span style={{ fontSize: 19, fontWeight: 800, letterSpacing: '-.01em' }}>{label}</span>
                  <span style={{ fontSize: 12, color: 'var(--mute)' }}>{DESC[g]}</span>
                </span>
                <span style={{ flexShrink: 0, fontSize: 12, fontWeight: 700, background: '#FFF', borderRadius: 999, padding: '4px 10px', border: '1px solid var(--line2)' }}>{ct[g]} ช่อง{tiles[g] ? '' : ' (สมมติ)'}</span>
              </div>
              {tiles[g] > 0 && (() => { const u = used(g); return <div style={{ background: '#FFF', borderRadius: 12, padding: '8px 10px', display: 'flex', flexDirection: 'column', gap: 6 }}>
                <span style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}><span>แบ่งปลูกแล้ว <b>{u}/{tiles[g]}</b> ช่อง</span><span style={{ color: u < tiles[g] ? 'var(--accent-ink)' : 'var(--good)', fontWeight: 700 }}>{u < tiles[g] ? `ว่าง ${tiles[g] - u} ช่อง` : 'ครบแล้ว'}</span></span>
                <div style={{ display: 'flex', gap: 2, height: 8, borderRadius: 4, overflow: 'hidden', background: 'var(--line)' }}>{Object.entries(al(g)).map(([id, v], j) => <span title={id} style={{ flex: v, background: COL[g], opacity: 1 - j * 0.28 }} />)}{u < tiles[g] && <span style={{ flex: tiles[g] - u }} />}</div>
                <span style={{ display: 'flex', flexWrap: 'wrap', gap: '2px 10px', fontSize: 11, color: 'var(--ink2)' }}>{Object.entries(al(g)).map(([id, v], j) => <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}><span style={{ width: 8, height: 8, borderRadius: 2, background: COL[g], opacity: 1 - j * 0.28 }} />{rows.find((x) => x.crop.id === id)?.crop.name_en} {v}</span>)}</span>
                {where === g && <K.SaveBar inline dirty={dr.dirty} onSave={dr.save} />}
              </div> })()}
              {!tiles[g] && <span style={{ fontSize: 11, color: 'var(--mute)', marginTop: -6, padding: '0 2px' }}>ยังไม่ได้ตั้งแปลงกลุ่มนี้ใน My Farm · คิดเทียบเป็น {ct[g]} ช่อง</span>}
              {rs.length === 0 && <span style={{ fontSize: 13, color: 'var(--mute)' }}>ไม่มีพืชในกลุ่มนี้ที่เก็บทันก่อนสิ้นฤดู</span>}
              {(more[g] ? rs : rs.slice(0, 3)).map((r, i) => {
                const diff = r.fert == null || r.plain === -Infinity ? null : r.fert - r.plain
                const neg = bestValue(r) <= 0
                const top = i === 0 && !neg
                return (
                  <div style={{ borderRadius: 14, padding: 12, display: 'flex', flexDirection: 'column', gap: 8, ...(top ? { background: '#F4FAF4', border: '1.5px solid var(--good)' } : { background: '#FFF', border: '1px solid var(--line2)' }) }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <span style={{ width: 22, fontSize: 13, fontWeight: 700, color: top ? 'var(--good)' : 'var(--mute)', textAlign: 'center' }}>{i + 1}</span>
                      <K.Pic id={`img_${r.crop.id}`} size={36} r={8} />
                      <span style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
                        <span style={{ fontSize: 15, fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 6 }}>{r.crop.name_en}{top && <span style={{ height: 18, padding: '0 7px', borderRadius: 9, background: 'var(--good)', color: '#FFF', fontSize: 10, fontWeight: 700, display: 'inline-flex', alignItems: 'center' }}>แนะนำ</span>}</span>
                        <span style={{ fontSize: 11, color: 'var(--mute)' }}>{r.crop.name_th ?? 'ชื่อไทย'} · {neg ? 'ขายไม่คุ้มค่าเมล็ด' : r.harvests > 1 ? (r.crop.regrow_days ? `เก็บ ${r.harvests} ครั้ง` : `ปลูก ${r.harvests} รอบ`) : `เก็บวันที่ ${r.lastDay}`}</span>
                      </span>
                      <span style={{ fontSize: 11, fontWeight: 700, color: neg ? 'var(--accent-ink)' : r.best === 'fert' && diff ? 'var(--good)' : 'var(--mute)', textAlign: 'right' }}>{neg ? 'ไม่คุ้มปลูก' : r.best === 'fert' && diff ? `ใส่ ${r.bestFert?.name_en} ${sg(diff)}` : 'ไม่ต้องใส่ปุ๋ย'}</span>
                    </div>
                    {!neg && <Rounds r={r} day={s.date.day} season={s.date.season} />}
                    <div style={{ display: 'flex', gap: 8 }}>
                      <Cmp label="ปลูกเปล่า" value={r.plain === -Infinity ? 'เก็บไม่ทัน' : sg(r.plain)} win={r.best === 'plain'} />
                      {cf ? (() => { const o = r.opts.find((x) => x.fert.id === cf.id); return <Cmp label={cf.name_en} value={o ? sg(o.value) : 'เก็บไม่ทัน'} win={!!o && (r.plain === -Infinity || o.value > r.plain)} sub={o && o.harvests !== r.harvests ? (r.crop.regrow_days ? `เก็บ ${o.harvests} ครั้ง` : `ปลูก ${o.harvests} รอบ`) : undefined} /> })()
                        : <Cmp label={r.bestFert ? r.bestFert.name_en : 'ใส่ปุ๋ย'} value={r.fert == null ? NA : sg(r.fert)} win={r.best === 'fert'} />}
                    </div>
                    {!neg && <span style={{ fontSize: 11, color: 'var(--mute)', lineHeight: 1.45 }}>ตัวเลขคือ <b style={{ color: 'var(--ink2)' }}>กำไรสุทธิ</b> ของทั้ง {n(ct[g])} ช่อง ตั้งแต่วันนี้ถึงจบฤดู = ขายผลผลิตทั้งหมด − ค่าเมล็ด − ค่าปุ๋ย</span>}
                    {!neg && tiles[g] > 0 && (() => {
                      const v = al(g)[r.crop.id] ?? 0
                      const free = tiles[g] - used(g)
                      if (!v) return <button disabled={!free} onClick={() => setN(g, r.crop.id, free)} style={{ minHeight: 40, borderRadius: 12, border: '1px solid var(--line2)', background: '#FFF', fontSize: 13, fontWeight: 700, color: free ? 'var(--ink)' : 'var(--mute)' }}>{free ? `+ ปลูกอันนี้ (${free} ช่องที่ว่าง)` : 'ช่องเต็มแล้ว · ลดพืชอื่นก่อน'}</button>
                      return <div style={{ display: 'flex', alignItems: 'center', gap: 8, background: 'var(--ink)', color: '#FFF', borderRadius: 12, padding: '6px 8px 6px 12px' }}>
                        <span style={{ flex: 1, fontSize: 13, fontWeight: 700 }}>✓ ปลูก</span>
                        <span style={{ background: '#FFF', borderRadius: 10, color: 'var(--ink)' }}><K.Stepper label="ช่อง" value={v} min={0} max={v + free} onChange={(x) => setN(g, r.crop.id, x)} /></span>
                        <span style={{ fontSize: 12 }}>ช่อง</span>
                        {free > 0 && <button onClick={() => setN(g, r.crop.id, v + free)} style={{ height: 30, padding: '0 10px', borderRadius: 15, border: 0, background: 'rgba(255,255,255,.18)', color: '#FFF', fontSize: 12, fontWeight: 700 }}>เต็ม</button>}
                        <button aria-label="เอาออก" onClick={() => setN(g, r.crop.id, 0)} style={{ width: 30, height: 30, borderRadius: 15, border: 0, background: 'rgba(255,255,255,.18)', color: '#FFF', fontSize: 14 }}>✕</button>
                      </div>
                    })()}
                  </div>
                )
              })}
              {rs.length > 3 && <button onClick={() => setMore({ ...more, [g]: !more[g] })} style={{ minHeight: 40, borderRadius: 12, border: '1px solid var(--line2)', background: '#FFF', fontSize: 13, fontWeight: 700, color: 'var(--ink)' }}>{more[g] ? 'ย่อกลับ' : `ดูเพิ่มเติม (${rs.length - 3})`}</button>}
            </section>
          )
        })}
        <span style={{ fontSize: 11, color: 'var(--mute)', lineHeight: 1.5 }}>เรียงจากกำไรมากไปน้อย · พืชโตครั้งเดียวนับปลูกซ้ำหลายรอบในฤดู (ค่าเมล็ดทุกรอบ ค่าปุ๋ยครั้งเดียว) · คิดเฉพาะที่เก็บทันก่อนสิ้นฤดู · ราคาเฉลี่ยตามโอกาสได้คุณภาพจากเลเวล Farming</span>
        <div style={{ border: '1.5px solid var(--ink)', borderRadius: 16, padding: 14, display: 'flex', flexDirection: 'column', gap: 8 }}>
          <span style={{ fontSize: 15, fontWeight: 800 }}>สรุปที่เลือกปลูก</span>
          {grp.filter(([g]) => tiles[g] > 0).map(([g, label]) => (
            <div style={{ display: 'flex', gap: 8, fontSize: 13 }}>
              <span style={{ width: 10, height: 10, borderRadius: 3, background: COL[g], marginTop: 5 }} /><span style={{ width: 84, color: 'var(--mute)' }}>{label}</span>
              <span style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 4 }}>
                {Object.entries(al(g)).map(([id, v]) => { const r = rows.find((x) => x.crop.id === id); return <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}><K.Pic id={`img_${id}`} size={20} r={5} frame={false} /><b style={{ flex: 1 }}>{r?.crop.name_en ?? id}</b><span style={{ color: 'var(--ink2)' }}>{v} ช่อง</span></span> })}
                {used(g) < tiles[g] && <span style={{ color: 'var(--accent-ink)', fontSize: 12 }}>ว่าง {tiles[g] - used(g)} ช่อง</span>}
              </span>
            </div>
          ))}
          {grp.every(([g]) => !tiles[g]) && <span style={{ fontSize: 12, color: 'var(--mute)' }}>ยังไม่มีช่องปลูก · ไปตั้งแปลงที่ My Farm ก่อน</span>}
          <K.Primary onClick={() => { dr.save(); goCalc('seeds') }}>{dr.dirty ? 'บันทึกแล้วไปแผนซื้อเมล็ด →' : 'ไปแผนซื้อเมล็ด →'}</K.Primary>
        </div>
      </div>
    </div>
  )
}

/* ---------- 25 · แนะนำปลูก · แปรรูป ---------- */
export function AdvisorProcess() {
  const a = useAll()
  const [more, setMore] = useState<Record<string, boolean>>({})
  if (!a) return <Loading />
  const { s, d } = a
  const left = daysLeft(s)
  const b = bonus(d, s)
  const crops = d.crops.filter((c) => c.seasons?.split(',').includes(s.date.season) && c.category !== 'Flower' && c.growth_days <= left && !c.seed_id.endsWith('_sapling'))
  const best = (o: ReturnType<typeof processOptions>) => o.reduce((x, y) => (y.perPiece > x.perPiece ? y : x))
  const list = crops.map((c) => ({ c, o: processOptions(d, s, c) })).filter((x) => x.o.length).sort((x, y) => best(y.o).perPiece - best(x.o).perPiece)
  const rule = (m: string, cat: string) => d.rules.find((r) => r.machine_id === m && r.input_category === cat)?.output_name ?? NA
  const MN: Record<string, string> = { keg: 'Keg', preserves_jar: 'Preserves Jar' }
  const secs: [string, string, string][] = [['Fruit', 'ผลไม้', `Keg → ${rule('keg', 'Fruit')} · Jar → ${rule('preserves_jar', 'Fruit')}`], ['Vegetable', 'ผัก', `Keg → ${rule('keg', 'Vegetable')} · Jar → ${rule('preserves_jar', 'Vegetable')}`]]
  return (
    <div style={{ display: 'flex', flexDirection: 'column' }}>
      <div style={{ padding: '52px 16px 0' }}><CHead title="แนะนำปลูก" s={s} d={d} /></div>
      <div style={{ padding: '16px 16px 24px', display: 'flex', flexDirection: 'column', gap: 18 }}>
        <ModeTabs mode="process" />
        <div style={{ border: '1px solid var(--line2)', borderRadius: 14, padding: '12px 14px', display: 'flex', alignItems: 'center', gap: 12 }}>
          <span style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 6 }}>
            <span style={{ fontSize: 12, color: 'var(--mute)' }}>เครื่องที่มี (จาก My Farm)</span>
            <span style={{ display: 'flex', gap: 14 }}>
              {(['keg', 'preserves_jar'] as const).map((m) => <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}><K.Pic id={`img_${m}`} size={28} r={7} /><span style={{ display: 'flex', flexDirection: 'column', lineHeight: 1.2 }}><b style={{ fontSize: 16 }}>{s.machines[m]}</b><span style={{ fontSize: 11, color: 'var(--mute)' }}>{MN[m]}</span></span></span>)}
            </span>
          </span>
          <a href="#/2" style={{ fontSize: 12, fontWeight: 700, color: 'var(--accent)', textDecoration: 'none' }}>แก้เครื่อง</a>
        </div>
        {secs.map(([cat, label, desc]) => {
          const rs = list.filter((x) => x.c.category === cat)
          return (
            <section style={{ background: 'var(--fill2)', borderRadius: 18, padding: 12, display: 'flex', flexDirection: 'column', gap: 10, borderTop: `4px solid ${cat === 'Fruit' ? '#E8481C' : '#2E7D32'}` }}>
              <span style={{ display: 'flex', flexDirection: 'column', gap: 2, padding: '2px 2px 4px' }}>
                <span style={{ fontSize: 19, fontWeight: 800 }}>{label}</span>
                <span style={{ fontSize: 12, color: 'var(--mute)' }}>{desc}</span>
              </span>
              {rs.length === 0 && <span style={{ fontSize: 13, color: 'var(--mute)' }}>ไม่มี{label}ที่ปลูกทันในฤดูนี้</span>}
              {(more[cat] ? rs : rs.slice(0, 3)).map(({ c, o }, i) => {
                const bp = best(o)
                const fresh = Math.floor(c.sell_price * b.crop)
                const top = i === 0
                return (
                  <div style={{ borderRadius: 14, padding: 12, display: 'flex', flexDirection: 'column', gap: 8, ...(top ? { background: '#F4FAF4', border: '1.5px solid var(--good)' } : { background: '#FFF', border: '1px solid var(--line2)' }) }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <span style={{ width: 22, fontSize: 13, fontWeight: 700, color: top ? 'var(--good)' : 'var(--mute)', textAlign: 'center' }}>{i + 1}</span>
                      <K.Pic id={`img_${c.id}`} size={36} r={8} />
                      <span style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
                        <span style={{ fontSize: 15, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6 }}>{c.name_en}{top && <span style={{ fontSize: 10, fontWeight: 700, background: 'var(--good)', color: '#FFF', borderRadius: 8, padding: '1px 7px' }}>แนะนำ</span>}</span>
                        <span style={{ fontSize: 11, color: 'var(--mute)' }}>{c.name_th ?? NA}</span>
                      </span>
                      <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--good)', textAlign: 'right' }}>ใส่ {MN[bp.machine]}</span>
                    </div>
                    <div style={{ display: 'flex', gap: 8 }}>
                      <Cmp label="ขายสด" value={`${n(fresh)}g`} sub="ต่อชิ้น" />
                      {o.map((x) => <Cmp label={MN[x.machine]} value={`${n(x.price)}g`} win={x === bp} sub={`${x.rule.output_name} · ${x.days} วัน`} />)}
                    </div>
                    <span style={{ fontSize: 11, color: 'var(--mute)', lineHeight: 1.45 }}>
                      {o.map((x, j) => <>{j > 0 && ' · '}{MN[x.machine]} ได้เพิ่ม <b style={{ color: x.perPiece > 0 ? 'var(--ink2)' : 'var(--accent-ink)' }}>{sg(x.perPiece)}/ชิ้น</b> ({sg(x.perDay)}/วัน)</>)}
                    </span>
                  </div>
                )
              })}
              {rs.length > 3 && <button onClick={() => setMore({ ...more, [cat]: !more[cat] })} style={{ minHeight: 40, borderRadius: 12, border: '1px solid var(--line2)', background: '#FFF', fontSize: 13, fontWeight: 700, color: 'var(--ink)' }}>{more[cat] ? 'ย่อกลับ' : `ดูเพิ่มเติม (${rs.length - 3})`}</button>}
            </section>
          )
        })}
        <span style={{ fontSize: 11, color: 'var(--mute)', lineHeight: 1.5 }}>ได้เพิ่ม/ชิ้น = ราคาแปรรูป − ราคาขายสด · ต่อวัน = ได้เพิ่ม/ชิ้น ÷ วันที่เครื่องใช้ · ราคาตามสูตรในฐานข้อมูล รวมโบนัสอาชีพแล้วถ้าตั้งไว้</span>
        <K.Primary onClick={() => goCalc('seeds')}>ใช้แผนนี้ → ซื้อเมล็ด</K.Primary>
      </div>
    </div>
  )
}

/* ---------- 24b · แผนซื้อเมล็ด ---------- */
export function SeedPlan() {
  const a = useAll()
  const [sheet, setSheet] = useState<string | null>(null)
  const [added, setAdded] = useState(false)
  if (!a) return <Loading />
  const { s, d } = a
  const t = farmTiles(s)
  const tiles = { flower: t.flower, once: t.once, regrow: t.regrow }
  const rows = freshPlan(d, s, tiles, null)
  const swap = (g: Group, from: string, to: string) => updateSave((x) => {
    const cur = allocOf(rows, tiles, x.calc, g); const v = cur[from] ?? 0; const nx: Record<string, number> = {}
    for (const [k, c] of Object.entries(cur)) if (k !== from) nx[k] = c
    nx[to] = (nx[to] ?? 0) + v
    return { ...x, calc: { ...x.calc, alloc: { ...x.calc?.alloc, [g]: nx } } }
  })
  const plan = seedPlan(rows, tiles, s.calc)
  const total = plan.reduce((x, p) => x + p.cost, 0)
  const first = plan.reduce((x, p) => x + p.tiles * (p.row.crop.seed_price ?? 0) + p.fertCost, 0)
  const profit = plan.reduce((x, p) => x + bestValue(p.row), 0)
  const shops = [...new Set(plan.map((p) => p.row.crop.shop).filter(Boolean))]
  const days = (p: (typeof plan)[number]) => Array.from({ length: p.rounds }, (_, i) => s.date.day + i * p.row.g)
  const addTodo = () => {
    const now = new Date().toISOString()
    updateSave((x) => ({ ...x, todos: [...x.todos, ...plan.flatMap((p) => [
      ...days(p).map((day, i) => ({ id: crypto.randomUUID(), title: `ซื้อ ${p.row.crop.seed_name} ${p.tiles} ถุง${p.rounds > 1 ? ` (รอบ ${i + 1} · วันที่ ${day})` : ''}`, status: 'open' as const, createdAt: now })),
      ...(p.fert ? [{ id: crypto.randomUUID(), title: `ซื้อ ${p.fert.name_en} ${p.tiles} ถุง`, status: 'open' as const, createdAt: now }] : []),
    ])] }))
    setAdded(true)
  }
  const sp = sheet ? plan.find((p) => `${p.g}|${p.row.crop.id}` === sheet) : null
  const row = (l: string, v: string, b?: boolean) => <span style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, fontWeight: b ? 700 : 400, color: b ? 'var(--ink)' : 'var(--ink2)' }}><span>{l}</span><span>{v}</span></span>
  return (
    <div style={{ display: 'flex', flexDirection: 'column' }}>
      <div style={{ padding: '52px 16px 0' }}><CHead title="แผนซื้อเมล็ด" s={s} d={d} /></div>
      <div style={{ padding: '16px 16px 24px', display: 'flex', flexDirection: 'column', gap: 18 }}>
        <div style={{ background: 'var(--ink)', color: '#FFF', borderRadius: 18, padding: 16, display: 'flex', flexDirection: 'column', gap: 10 }}>
          <span style={{ fontSize: 12, opacity: 0.7 }}>เงินที่ต้องใช้ทั้งฤดู (เมล็ดทุกรอบ + ปุ๋ย)</span>
          <span style={{ fontSize: 34, fontWeight: 800, lineHeight: 1 }}>{n(total)}g</span>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
            {[['เตรียมวันนี้ (รอบแรก)', `${n(first)}g`], ['คาดกำไรสุทธิ', sg(profit)]].map(([l, v]) => <span style={{ background: 'rgba(255,255,255,.1)', borderRadius: 12, padding: '8px 10px', display: 'flex', flexDirection: 'column' }}><span style={{ fontSize: 11, opacity: 0.7 }}>{l}</span><b style={{ fontSize: 17 }}>{v}</b></span>)}
          </div>
          <span style={{ fontSize: 12, opacity: 0.7 }}>ซื้อที่ {shops.join(', ') || NA}</span>
        </div>
        {plan.length === 0 && <K.Empty>ตั้งช่องปลูกและแบ่งช่องที่ My Farm ก่อน หรือฤดูนี้เหลือวันไม่พอให้พืชโตทัน</K.Empty>}
        {plan.map((p) => (
          <section style={{ background: 'var(--fill2)', borderRadius: 18, padding: 12, display: 'flex', flexDirection: 'column', gap: 10, borderTop: `4px solid ${COL[p.g]}` }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '2px 2px 0' }}>
              <span style={{ flex: 1, fontSize: 19, fontWeight: 800 }}>{p.label}</span>
              <span style={{ fontSize: 12, fontWeight: 700, background: '#FFF', borderRadius: 999, padding: '4px 10px', border: '1px solid var(--line2)' }}>{p.tiles} ช่อง</span>
            </span>
            <button onClick={() => setSheet(`${p.g}|${p.row.crop.id}`)} style={{ background: '#FFF', border: '1px solid var(--line2)', borderRadius: 14, padding: 10, display: 'flex', alignItems: 'center', gap: 10, textAlign: 'left', color: 'var(--ink)' }}>
              <K.Pic id={`img_${p.row.crop.seed_id}`} size={40} r={9} />
              <span style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
                <span style={{ fontSize: 15, fontWeight: 700 }}>{p.row.crop.seed_name}</span>
                <span style={{ fontSize: 11, color: 'var(--mute)' }}>{p.row.crop.name_th ?? p.row.crop.name_en} · {n(p.row.crop.seed_price ?? 0)}g/ถุง</span>
              </span>
              <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--accent)' }}>เปลี่ยน</span>
            </button>
            <div style={{ background: '#FFF', borderRadius: 14, padding: '10px 12px', display: 'flex', flexDirection: 'column', gap: 6 }}>
              {row(`เมล็ด ${p.tiles} ช่อง × ${p.rounds} รอบ = ${n(p.bags)} ถุง`, `${n(p.seedCost)}g`)}
              {p.fert && row(`${p.fert.name_en} ${p.tiles} ถุง (ใส่ครั้งเดียว)`, `${n(p.fertCost)}g`)}
              <span style={{ borderTop: '1px solid var(--line)' }} />
              {row('รวม', `${n(p.cost)}g`, true)}
            </div>
            {p.rounds > 1 && <span style={{ fontSize: 12, color: 'var(--ink2)', lineHeight: 1.5, padding: '0 2px' }}>ซื้อรอบละ {p.tiles} ถุง ในวันที่ {days(p).join(', ')} (เก็บแล้วปลูกใหม่วันเดียวกัน)</span>}
            {p.row.crop.regrow_days && <span style={{ fontSize: 12, color: 'var(--ink2)', padding: '0 2px' }}>ปลูกครั้งเดียว เก็บซ้ำได้ ไม่ต้องซื้อเมล็ดเพิ่ม</span>}
          </section>
        ))}
        <K.Primary onClick={addTodo} style={added || !plan.length ? { opacity: 0.5, pointerEvents: 'none' } : undefined}>{added ? 'เพิ่มใน to-do แล้ว ✓' : 'เพิ่มเป็น to-do ซื้อเมล็ด'}</K.Primary>
      </div>
      {sp && <K.Sheet title={`เลือก${sp.label}`} onClose={() => setSheet(null)}>
        {sp.opts.map((o) => {
          const on = o.crop.id === sp.row.crop.id
          return <button onClick={() => { swap(sp.g, sp.row.crop.id, o.crop.id); setSheet(null) }} style={{ minHeight: 56, border: 0, borderBottom: '1px solid var(--line)', background: on ? '#FFF4EF' : 'transparent', display: 'flex', alignItems: 'center', gap: 10, padding: '6px 8px', textAlign: 'left', color: 'var(--ink)' }}>
            <K.Pic id={`img_${o.crop.id}`} size={32} r={8} />
            <span style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}><b style={{ fontSize: 14 }}>{o.crop.name_en}</b><span style={{ fontSize: 11, color: 'var(--mute)' }}>{o.crop.name_th ?? NA} · เมล็ด {n(o.crop.seed_price ?? 0)}g</span></span>
            <span style={{ fontSize: 13, fontWeight: 700, color: bestValue(o) > 0 ? 'var(--good)' : 'var(--accent-ink)' }}>{sg(bestValue(o))}</span>
            {on && <span style={{ color: 'var(--accent)', fontWeight: 800 }}>✓</span>}
          </button>
        })}
      </K.Sheet>}
    </div>
  )
}

/* ---------- 26 · แนะนำเลี้ยงสัตว์ ---------- */
export function AnimalAdvisor() {
  const a = useAll(); const fd = useFarmData()
  const [more, setMore] = useState<Record<string, boolean>>({})
  if (!a || !fd || fd instanceof Error) return <Loading />
  const { s, d } = a
  const cc = housingCap(fd, s, 'coop'), cb = housingCap(fd, s, 'barn')
  const every = (k: number | null) => (k == null ? NA : k === 1 ? 'ทุกวัน' : `ทุก ${k} วัน`)
  const machines = [...new Set(d.rules.filter((r) => d.animals.some((x) => x.produce_id === r.input_item_id)).map((r) => d.machineNames[r.machine_id]))].filter(Boolean).join(', ')
  const section = (kind: 'Coop' | 'Barn', label: string, cap: number | null) => {
    const rs = animalRows(d, s, kind)
    const val = (r: (typeof rs)[number]) => Math.max(r.proc?.perDay ?? 0, r.sell ?? 0)
    return (
      <section style={{ background: 'var(--fill2)', borderRadius: 18, padding: 12, display: 'flex', flexDirection: 'column', gap: 10, borderTop: `4px solid ${kind === 'Coop' ? '#E8A21C' : '#8A5A2B'}` }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '2px 2px 0' }}>
          <K.Pic id={`img_building_${kind.toLowerCase()}`} size={36} r={8} />
          <span style={{ flex: 1, display: 'flex', flexDirection: 'column' }}><span style={{ fontSize: 19, fontWeight: 800 }}>{label}</span><span style={{ fontSize: 12, color: 'var(--mute)' }}>{kind}</span></span>
          <span style={{ fontSize: 12, fontWeight: 700, background: '#FFF', borderRadius: 999, padding: '4px 10px', border: '1px solid var(--line2)' }}>{cap ? `เลี้ยงได้ ${cap} ตัว` : 'ยังไม่มีคอก'}</span>
        </div>
        {!cap && <span style={{ fontSize: 12, color: 'var(--mute)', padding: '0 2px' }}>ยังไม่มี{label} · ดูไว้ก่อนตัดสินใจสร้าง</span>}
        {!!rs.length && !!cap && !rs[0].locked && <span style={{ background: '#FFF', borderRadius: 12, padding: '8px 10px', fontSize: 12, color: 'var(--ink2)' }}>ถ้าเลี้ยง {rs[0].a.name_en} เต็มคอก ≈ <b style={{ color: 'var(--good)' }}>+{n(val(rs[0]) * cap)}g/วัน</b></span>}
        {(more[kind] ? rs : rs.slice(0, 3)).map((r, i) => {
          const procWin = (r.proc?.perDay ?? -1) > (r.sell ?? -1)
          const top = i === 0 && !r.locked
          return (
            <div style={{ opacity: r.locked ? 0.6 : 1, borderRadius: 14, padding: 12, display: 'flex', flexDirection: 'column', gap: 8, ...(top ? { background: '#F4FAF4', border: '1.5px solid var(--good)' } : { background: '#FFF', border: '1px solid var(--line2)' }) }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <span style={{ width: 22, fontSize: 13, fontWeight: 700, color: top ? 'var(--good)' : 'var(--mute)', textAlign: 'center' }}>{i + 1}</span>
                <K.Pic id={`img_animal_${r.a.id}`} size={36} r={8} />
                <span style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
                  <span style={{ fontSize: 15, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6 }}>{r.a.name_en}{top && <span style={{ fontSize: 10, fontWeight: 700, background: 'var(--good)', color: '#FFF', borderRadius: 8, padding: '1px 7px' }}>แนะนำ</span>}</span>
                  <span style={{ fontSize: 11, color: 'var(--mute)' }}>{r.locked ? `ต้องมี${label}ระดับ ${r.a.building_level}` : `${r.a.name_th ?? NA} · ซื้อ ${n(r.a.price)}g`}</span>
                </span>
                <span style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end' }}><span style={{ fontSize: 11, color: 'var(--mute)' }}>คืนทุน</span><b style={{ fontSize: 14 }}>{r.payback == null ? NA : `~${r.payback} วัน`}</b></span>
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <Cmp label="ขายเลย" value={r.sell == null ? NA : `+${n(r.sell)}g/วัน`} win={!procWin} sub={`${r.a.produce_name} · ${every(r.a.produce_days)}`} />
                <Cmp label="แปรรูป" value={r.proc ? `+${n(r.proc.perDay)}g/วัน` : 'ไม่มี'} win={procWin} sub={r.proc?.name ?? '—'} />
              </div>
              {r.deluxePct > 0 && <span style={{ fontSize: 11, color: 'var(--mute)' }}>รวมโอกาสได้ <b style={{ color: 'var(--ink2)' }}>{r.a.deluxe_name} {r.deluxePct}%</b> ({n(r.a.deluxe_price ?? 0)}g) เมื่อสัตว์รักเราเต็มที่</span>}
            </div>
          )
        })}
        {rs.length > 3 && <button onClick={() => setMore({ ...more, [kind]: !more[kind] })} style={{ minHeight: 40, borderRadius: 12, border: '1px solid var(--line2)', background: '#FFF', fontSize: 13, fontWeight: 700, color: 'var(--ink)' }}>{more[kind] ? 'ย่อกลับ' : `ดูเพิ่มเติม (${rs.length - 3})`}</button>}
      </section>
    )
  }
  return (
    <div style={{ display: 'flex', flexDirection: 'column' }}>
      <div style={{ padding: '52px 16px 0' }}><CHead title="แนะนำเลี้ยงสัตว์" s={s} d={d} /></div>
      <div style={{ padding: '16px 16px 24px', display: 'flex', flexDirection: 'column', gap: 18 }}>
        <div style={{ border: '1px solid var(--line2)', borderRadius: 14, padding: '12px 14px', display: 'flex', alignItems: 'center', gap: 12 }}>
          <span style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 2 }}><span style={{ fontSize: 12, color: 'var(--mute)' }}>คอกจาก My Farm</span><span style={{ fontSize: 16, fontWeight: 700 }}>เล้าไก่ {cc ?? 0} · โรงนา {cb ?? 0} ตัว</span></span>
          <a href="#/2/animals" style={{ fontSize: 12, fontWeight: 700, color: 'var(--accent)', textDecoration: 'none' }}>แก้คอก</a>
        </div>
        {section('Coop', 'เล้าไก่', cc)}
        {section('Barn', 'โรงนา', cb)}
        <span style={{ fontSize: 11, color: 'var(--mute)', lineHeight: 1.5 }}>กำไรต่อวันต่อตัว = ราคาผลผลิต ÷ จำนวนวันที่ได้ผลผลิต · แปรรูปต้องมีเครื่อง ({machines || NA}) · คืนทุน = ราคาสัตว์ ÷ กำไรต่อวันแบบที่ดีกว่า · ผลผลิตพิเศษคิดตอนมิตรภาพและอารมณ์เต็ม โชคประจำวันเฉลี่ย</span>
      </div>
    </div>
  )
}

/* ---------- 28 · ระดับ · อาชีพ ---------- */
const OTHER: [SkillName, string][] = [['Fishing', 'fishing'], ['Mining', 'mining'], ['Foraging', 'foraging']]
export function Skills() {
  const a = useAll()
  const [open, setOpen] = useState<SkillName | null>(null)
  if (!a) return <Loading />
  const { s, d } = a
  const lv = s.skills.levels
  const chosen = new Set(s.skills.professions)
  const setLevel = (k: SkillName, v: number) => updateSave((x) => {
    const profs = x.skills.professions.filter((id) => { const p = d.professions.find((q) => q.id === id); return !p || p.skill !== k || p.level <= v })
    return { ...x, skills: { levels: { ...x.skills.levels, [k]: v }, professions: profs } }
  })
  const choose = (p: Profession) => updateSave((x) => {
    const same = d.professions.filter((q) => q.skill === p.skill && (q.level === p.level || (p.level === 5 && q.level === 10)))
    const keep = x.skills.professions.filter((id) => !same.some((q) => q.id === id))
    return { ...x, skills: { ...x.skills, professions: [...keep, p.id] } }
  })
  const profBtn = (p: Profession) => {
    const on = chosen.has(p.id)
    return (
      <button aria-pressed={on} onClick={() => choose(p)} style={{ flex: 1, minWidth: 0, boxSizing: 'border-box', padding: '10px 8px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4, border: 0, borderRadius: 14, color: '#26201A', textAlign: 'center', ...(on ? { background: BRAND160, boxShadow: '0 3px 8px rgba(247,164,65,.3)' } : { background: '#FFFFFF', boxShadow: 'inset 0 0 0 1.5px #E8D9B5' }) }}>
        <Slot size={30} r={8} on={on} ic={`img_profession_${p.id}`} />
        <span style={{ fontSize: 15, fontWeight: 800, lineHeight: 1.3 }}>{p.name_en}</span>
        <span style={{ fontSize: 12, lineHeight: 1.35, color: on ? '#26201A' : '#6B6157' }}>{profShort(p) ?? NA}</span>
      </button>
    )
  }
  const tree = (k: SkillName) => {
    const l5 = d.professions.filter((p) => p.skill === k && p.level === 5)
    const pick5 = l5.find((p) => chosen.has(p.id))
    const l10 = d.professions.filter((p) => p.skill === k && p.level === 10 && (!pick5 || p.parent_id === pick5.id))
    return (
      <>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}><span style={{ fontSize: 14, fontWeight: 700 }}>เลเวล</span><span style={{ fontSize: 12.5, color: '#6B6157' }}>0–10</span></span>
          <button onClick={() => setLevel(k, 10)} style={{ flex: 'none', height: 48, padding: '0 14px', border: 0, borderRadius: 14, background: 'transparent', boxShadow: 'inset 0 0 0 1.5px #FDB927', color: '#A86E0C', fontSize: 14, fontWeight: 800, whiteSpace: 'nowrap' }}>เต็ม 10</button>
          <Count big font={22} value={lv[k]} min={0} max={10} onChange={(v) => setLevel(k, v)} />
        </div>
        {lv[k] >= 5 && (
          <>
            <Divider />
            <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between' }}><span style={{ fontSize: 13.5, fontWeight: 700 }}>อาชีพ ระดับ 5</span><span style={{ fontSize: 12, color: '#6B6157' }}>เลือกได้ 1</span></div>
            <div style={{ display: 'flex', gap: 8 }}>{l5.map(profBtn)}</div>
          </>
        )}
        {lv[k] >= 10 && pick5 && (
          <>
            <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between' }}><span style={{ fontSize: 13.5, fontWeight: 700 }}>อาชีพ ระดับ 10</span><span style={{ fontSize: 12, color: '#6B6157' }}>ตามที่เลือกด้านบน</span></div>
            <div style={{ display: 'flex', gap: 8 }}>{l10.map(profBtn)}</div>
          </>
        )}
      </>
    )
  }
  // ตัวอย่างผลจริงจากฐานข้อมูล: ราคาก่อน/หลังโบนัส
  const b = bonus(d, s)
  const pump = d.crops.find((c) => c.id === 'pumpkin'), anc = d.crops.find((c) => c.id === 'ancient_fruit')
  const ex: [string, number | null, number | null][] = []
  if (pump) {
    ex.push([`${pump.name_en} ขายสด`, pump.sell_price, Math.floor(pump.sell_price * b.crop)])
    const jar = processOptions(d, { ...s, skills: { ...s.skills, professions: [] } }, pump).find((o) => o.machine === 'preserves_jar')
    const jarB = processOptions(d, s, pump).find((o) => o.machine === 'preserves_jar')
    if (jar && jarB) ex.push([`${pump.name_en} → ${jar.rule.output_name}`, jar.price, jarB.price])
  }
  if (anc) {
    const k0 = processOptions(d, { ...s, skills: { ...s.skills, professions: [] } }, anc).find((o) => o.machine === 'keg')
    const k1 = processOptions(d, s, anc).find((o) => o.machine === 'keg')
    if (k0 && k1) ex.push([`${anc.name_en} ${k0.rule.output_name}`, k0.price, k1.price])
  }
  const q0 = qualityFactor(d, 0, 0), q1 = qualityFactor(d, lv.Farming, 0)
  const profLabel = (k: SkillName) => d.professions.filter((p) => p.skill === k && chosen.has(p.id)).map((p) => { const sh = profShort(p); return p.bonus_kind && sh ? `${p.name_en} · ${sh}` : p.name_en }).join(' · ')
  return (
    <Body>
      <SubHeader title="ระดับ · อาชีพ" sub="ตั้งครั้งเดียว" />
      <Head title="ที่มีผลกับกำไรมากสุด" />
      <Card gap={12}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <Slot size={44} r={12} ic="img_skill_farming" />
          <span style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 1 }}><span style={{ fontSize: 18, fontWeight: 800, lineHeight: 1.3 }}>Farming</span><span style={{ fontSize: 13, color: '#6B6157', lineHeight: 1.35 }}>ปลูกพืช · เลี้ยงสัตว์ · แปรรูป</span></span>
        </div>
        {d.professions.length ? tree('Farming') : <span style={{ fontSize: 13, color: '#6B6157' }}>{NA}</span>}
      </Card>
      <Head title="ทักษะอื่น" note="แตะเพื่อตั้ง" />
      <Card gap={12}>
        {OTHER.map(([k], i) => (
          <>
            {i > 0 && <Divider />}
            <button onClick={() => setOpen(open === k ? null : k)} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: 0, border: 0, background: 'none', color: '#26201A', textAlign: 'left' }}>
              <Slot size={40} r={10} ic={`img_skill_${k.toLowerCase()}`} />
              <span style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 1 }}>
                <span style={{ fontSize: 15, fontWeight: 700, lineHeight: 1.3 }}>{k}</span>
                <span style={{ fontSize: 13, color: '#6B6157', lineHeight: 1.35 }}>{profLabel(k) || 'ยังไม่ได้เลือกอาชีพ'}</span>
              </span>
              <span style={{ flex: 'none', height: 28, padding: '0 10px', display: 'inline-flex', alignItems: 'center', borderRadius: 8, background: '#F4F1EB', fontSize: 13, fontWeight: 800 }}>Lv {lv[k]}</span>
              {open === k ? I.down : I.chev()}
            </button>
            {open === k && tree(k)}
          </>
        ))}
      </Card>
      <span style={{ fontSize: 12.5, lineHeight: 1.5, color: '#6B6157', padding: '0 4px' }}>Combat ไม่มีผลกับการคำนวณ จึงไม่ต้องตั้ง</span>
      <Head title="ผลที่ได้" />
      <Card gap={8}>
        <span style={{ fontSize: 15, fontWeight: 800 }}>ตัวเลขจะเปลี่ยนยังไง</span>
        {ex.map(([l, x, y]) => (
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span style={{ flex: 1, fontSize: 14, fontWeight: 600 }}>{l}</span>
            {x !== y && <span style={{ fontSize: 13, color: '#6B6157', textDecoration: 'line-through' }}>{x == null ? '—' : `${n(x)}g`}</span>}
            <span style={{ fontSize: 16, fontWeight: 800, color: GREEN }}>{y == null ? NA : `${n(y)}g`}</span>
          </div>
        ))}
        {q0 != null && q1 != null && lv.Farming > 0 && <span style={{ fontSize: 12.5, color: '#6B6157', lineHeight: 1.5 }}>เลเวล Farming {lv.Farming} ทำให้ผลผลิตได้คุณภาพดีขึ้น ราคาเฉลี่ย ×{q1.toFixed(2)} (เลเวล 0 = ×{q0.toFixed(2)})</span>}
        <span style={{ fontSize: 12.5, lineHeight: 1.5, color: '#6B6157' }}>ตามที่ตั้งไว้ด้านบน · ใช้กับแนะนำปลูก แปรรูป และเลี้ยงสัตว์ทุกหน้า</span>
      </Card>
    </Body>
  )
}
export { Skeleton, ConfirmDelete, groupOf }
