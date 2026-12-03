// 22 · My Farm หน้าหลัก (รีดีไซน์)
import { updateSave, useDraft, useSave } from './data/useSave'
import type { Plot, SaveData } from './data/save'
import { capacity, dayIndex, fromIndex, harvests, HOUSE_KEYS, HOUSE_NAMES, reachAll, SPRINKLER_ITEM, useFarmData, type FarmData } from './data/farmdata'
import { useState } from 'preact/hooks'
import { Chev, n, NA, Pic, Primary, SaveBar, Seg, Sheet, SIcon, Stepper } from './kit'

const go = (sub?: string) => { location.hash = `#/2${sub ? '/' + sub : ''}` }
const sum = (ps: Plot[]) => ps.reduce((a, p) => ({ tiles: a.tiles + p.tiles, flower: a.flower + p.split.flower, once: a.once + p.split.once, regrow: a.regrow + p.split.regrow }), { tiles: 0, flower: 0, once: 0, regrow: 0 })
function newPlot(loc: Plot['location']) {
  const id = crypto.randomUUID()
  updateSave((s) => ({ ...s, plots: [...s.plots, { id, name: '', location: loc, sprinklers: [], tiles: 0, split: { flower: 0, once: 0, regrow: 0 } }] }))
  go('plot/' + id)
}
const sprImgs = (p: Plot) => p.sprinklers.filter((x) => x.count).map((x) => `img_${SPRINKLER_ITEM[x.kind].item}`)

export function MyFarm2({ island = false }: { island?: boolean }) {
  const s0 = useSave()
  const { cur: s, dirty, upd, save } = useDraft(s0)
  const [ask, setAsk] = useState(false)
  const d = useFarmData()
  if (!s || !d) return null
  if (d instanceof Error) throw d
  const here: Plot['location'] = island ? 'ginger_island' : 'farm'
  const plots = s.plots.filter((p) => p.location === here)
  const t = sum(plots)
  const g = s.greenhouse, anc = d.ancient
  const next = g.planted && anc ? harvests(g.planted, s.date, anc.growth_days, anc.regrow_days, 1)[0] : undefined
  const left = next == null ? null : next - dayIndex(s.date)
  const need = anc ? g.plants * anc.min_harvest * (d.wine?.input_qty ?? 1) : null
  const short = need == null ? null : Math.max(0, need - s.machines.keg)
  const setM = (k: 'keg' | 'preserves_jar', v: number) => upd((x) => ({ ...x, machines: { ...x.machines, [k]: v } }))
  const H2 = ({ children, right }: { children: preact.ComponentChildren; right?: preact.ComponentChildren }) => (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingBottom: 4 }}><h2 style={{ fontSize: 18, fontWeight: 700 }}>{children}</h2>{right}</div>
  )
  return (
    <div style={{ padding: '56px 16px 28px', display: 'flex', flexDirection: 'column', gap: 22 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
        <h1 style={{ fontSize: 34, fontWeight: 700, letterSpacing: '-.02em' }}>My Farm</h1>
        <span style={{ fontSize: 13, color: 'var(--soft)', paddingBottom: 6, display: 'inline-flex', alignItems: 'center', gap: 4 }}>{s.name} · <SIcon s={s.date.season} size={16} /> {s.date.day}</span>
      </div>
      <Seg items={[{ v: 'farm', label: 'ฟาร์มหลัก' }, { v: 'island', label: s.ginger_island ? 'Ginger Island' : '+ Ginger Island' }]} value={island ? 'island' : 'farm'} onChange={(v) => go(v === 'island' ? 'island' : undefined)} />
      {island && !s.ginger_island ? (
        <div style={{ border: '1px solid var(--line2)', borderRadius: 16, padding: 16, display: 'flex', flexDirection: 'column', gap: 10 }}>
          <span style={{ fontSize: 17, fontWeight: 700 }}>ยังไม่ได้ไป Ginger Island</span>
          <span style={{ fontSize: 13, color: 'var(--soft)', lineHeight: 1.5 }}>เพิ่มเมื่อไปถึงเกาะแล้ว จะได้จดแปลงที่เกาะแยกจากฟาร์มหลัก</span>
          <Primary onClick={() => updateSave((x) => ({ ...x, ginger_island: true }))}>เพิ่ม Ginger Island</Primary>
        </div>
      ) : <>

      <div style={{ background: 'var(--ink)', color: '#FFF', borderRadius: 18, padding: 16, display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
          <span style={{ fontSize: 13, color: '#BDBDBD' }}>ช่องปลูกทั้งหมด · {plots.length} แปลง</span>
          <span style={{ fontSize: 32, fontWeight: 700, letterSpacing: '-.02em' }}>{n(t.tiles)}</span>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: `repeat(${island ? 2 : 3}, minmax(0,1fr))`, gap: 8 }}>
          {([['flower', 'ไม้ดอก'], ['once', 'โตครั้งเดียว'], ['regrow', 'เก็บซ้ำ']] as const).filter(([k]) => !island || k !== 'flower').map(([k, l]) => (
            <div style={{ background: 'rgba(255,255,255,.08)', borderRadius: 10, padding: '8px 10px', display: 'flex', flexDirection: 'column' }}>
              <span style={{ fontSize: 11, color: '#BDBDBD' }}>{l}</span><span style={{ fontSize: 17, fontWeight: 700 }}>{n(t[k])}</span>
            </div>
          ))}
        </div>
        {!island && <a href="#/3/seeds" style={{ height: 44, borderRadius: 12, background: 'var(--accent)', color: '#FFF', textDecoration: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, fontSize: 15, fontWeight: 700 }}>
          วางแผนซื้อเมล็ด · <SIcon s={s.date.season} size={18} />
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#FFF" stroke-width="2.4" aria-hidden="true"><path d="M9 6l6 6-6 6" /></svg>
        </a>}
      </div>

      <div style={{ display: 'flex', flexDirection: 'column' }}>
        <H2 right={<button onClick={() => newPlot(here)} style={{ height: 32, border: 0, background: 'transparent', fontSize: 13, fontWeight: 700, color: 'var(--accent)' }}>+ เพิ่มแปลงใหม่</button>}>แปลงปลูก</H2>
        {plots.length === 0 && <span style={{ fontSize: 14, color: 'var(--mute)', padding: '10px 0' }}>ยังไม่มีแปลง · กด "+ เพิ่มแปลงใหม่"</span>}
        {plots.map((p) => {
          const imgs = sprImgs(p)
          const r = imgs.length ? reachAll(d, p.sprinklers) : 0
          return (
            <a href={`#/2/plot/${p.id}`} style={{ minHeight: 64, display: 'flex', alignItems: 'center', gap: 12, borderBottom: '1px solid var(--line)', textDecoration: 'none', color: 'var(--ink)', padding: '6px 0' }}>
              <span style={{ position: 'relative', width: 36, height: 36, flexShrink: 0 }}><Pic id={imgs[0] ?? null} size={36} r={8} />{imgs.length > 1 && <span style={{ position: 'absolute', right: -4, bottom: -4, minWidth: 16, height: 16, borderRadius: 8, background: 'var(--ink)', color: '#FFF', fontSize: 10, fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '0 3px' }}>+{imgs.length - 1}</span>}</span>
              <span style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
                <span style={{ fontSize: 15, fontWeight: 700 }}>{p.name || 'แปลงไม่มีชื่อ'}</span>
                <span style={{ fontSize: 12, color: 'var(--mute)' }}>ไม้ดอก {p.split.flower} · โตครั้งเดียว {p.split.once} · เก็บซ้ำ {p.split.regrow}{r == null ? ` · ${NA}` : ''}</span>
              </span>
              <span style={{ fontSize: 16, fontWeight: 700 }}>{n(p.tiles)}</span>
              <Chev />
            </a>
          )
        })}
      </div>

      {island ? <>
        <span style={{ fontSize: 13, color: 'var(--soft)', lineHeight: 1.5 }}>ที่เกาะปลูกได้ทุกฤดู · ซื้อเมล็ดที่ Island Trader</span>
        <button onClick={() => setAsk(true)} style={{ height: 44, border: 0, background: 'transparent', fontSize: 14, fontWeight: 600, color: 'var(--accent-ink)' }}>เอา Ginger Island ออก</button>
      </> : <>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <H2>สถานะฟาร์ม</H2>
        <a href="#/2/greenhouse" style={{ minHeight: 60, border: '1px solid var(--line2)', borderRadius: 14, padding: '8px 14px', display: 'flex', alignItems: 'center', gap: 12, textDecoration: 'none', color: 'var(--ink)' }}>
          <Pic id="img_ancient_fruit" size={36} r={8} />
          <span style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
            <span style={{ fontSize: 15, fontWeight: 700 }}>เรือนกระจก · {anc?.name_en ?? NA} {g.plants} ต้น</span>
            <span style={{ fontSize: 12, color: 'var(--mute)', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
              {!g.planted ? 'ยังไม่ได้ตั้งวันที่ปลูก' : left == null || next == null ? NA : <>{left === 0 ? 'เก็บวันนี้' : `เก็บรอบถัดไปอีก ${left} วัน`} · <SIcon s={fromIndex(next).season} size={14} /> {fromIndex(next).day}</>}
            </span>
          </span>
          <Chev />
        </a>
        <div style={{ border: '1px solid var(--line2)', borderRadius: 14, padding: '4px 14px' }}>
          <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--mute)', letterSpacing: '.06em', padding: '10px 0 2px' }}>เครื่องแปรรูปที่มี</div>
          {([['keg', 'Keg', 'img_keg'], ['preserves_jar', 'Preserves Jar', 'img_preserves_jar']] as const).map(([k, nm, img], i) => (
            <div style={{ minHeight: 60, display: 'flex', alignItems: 'center', gap: 12, borderBottom: i === 0 ? '1px solid var(--line)' : 'none' }}>
              <Pic id={img} size={32} r={7} />
              <span style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
                <span style={{ fontSize: 15, fontWeight: 700 }}>{nm}</span>
                {k === 'keg' ? <span style={{ fontSize: 12, fontWeight: short ? 700 : 400, color: short ? 'var(--accent-ink)' : 'var(--mute)' }}>{need == null ? NA : short ? `ต้องมี ${need} · ขาด ${short}` : need ? `ต้องมี ${need} · พอแล้ว` : 'ยังไม่ได้ตั้งเรือนกระจก'}</span> : <span style={{ fontSize: 12, color: 'var(--mute)' }}>แยม · ผักดอง</span>}
              </span>
              <Stepper label={`จำนวน ${nm}`} value={s.machines[k]} onChange={(v) => setM(k, v)} />
            </div>
          ))}
          <SaveBar inline dirty={dirty} onSave={save} />
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <H2>คอกสัตว์</H2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0,1fr))', gap: 10 }}>
          {(['coop', 'barn'] as const).map((k) => <PenCard s={s} d={d} k={k} />)}
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <H2>อื่น ๆ</H2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0,1fr))', gap: 10 }}>
          {([['buildings', 'อาคาร', 'img_building_barn'], ['skills', 'ระดับ · อาชีพ', 'img_skill_farming']] as const).map(([k, l, img]) => (
            <a href={`#/2/${k}`} style={{ minHeight: 76, border: '1px solid var(--line2)', borderRadius: 14, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 6, textDecoration: 'none', color: 'var(--ink)' }}>
              <Pic id={img} size={36} r={8} /><span style={{ fontSize: 12, fontWeight: 600 }}>{l}</span>
            </a>
          ))}
        </div>
      </div>
      </>}
      </>}
      {ask && (
        <Sheet title="เอา Ginger Island ออก?" onClose={() => setAsk(false)}>
          <span style={{ fontSize: 14, color: 'var(--soft)', lineHeight: 1.5 }}>{plots.length ? `แปลงที่เกาะ ${plots.length} แปลงจะถูกลบด้วย` : 'เพิ่มกลับได้ทุกเมื่อ'}</span>
          <Primary onClick={() => { updateSave((x) => ({ ...x, ginger_island: false, plots: x.plots.filter((p) => p.location !== 'ginger_island') })); setAsk(false); go() }}>เอาออก</Primary>
          <button onClick={() => setAsk(false)} style={{ height: 48, border: 0, background: 'transparent', fontSize: 15, fontWeight: 600 }}>ยกเลิก</button>
        </Sheet>
      )}
    </div>
  )
}

function PenCard({ s, d, k }: { s: SaveData; d: FarmData; k: 'coop' | 'barn' }) {
  const ls = s.animal_housing[k]
  const top = ls.length ? Math.max(...ls) : 0
  const cap = ls.reduce<number | null>((acc, l) => { const c = capacity(d, k, l); return acc == null || c == null ? null : acc + c }, 0)
  return (
    <a href="#/2/animals" style={{ border: '1px solid var(--line2)', borderRadius: 14, padding: 14, display: 'flex', flexDirection: 'column', gap: 8, textDecoration: 'none', color: 'var(--ink)' }}>
      <Pic id={`img_building_${HOUSE_KEYS[k][(top || 1) - 1]}`} size={36} r={8} />
      <span style={{ fontSize: 15, fontWeight: 700 }}>{top ? `${HOUSE_NAMES[k][top - 1]}${ls.length > 1 ? ` × ${ls.length}` : ''}` : HOUSE_NAMES[k][0]}</span>
      <span style={{ fontSize: 12, color: 'var(--mute)' }}>{top ? (cap == null ? NA : `เลี้ยงได้ ${cap} ตัว`) : 'ยังไม่มี · แตะเพื่อตั้ง'}</span>
    </a>
  )
}
