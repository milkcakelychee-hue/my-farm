// 17 · รายละเอียดไอเท็ม (รีดีไซน์) — ตอนนี้ใช้กับพืชผล หมวดอื่นยังใช้หน้าเดิม
import { useEffect, useState } from 'preact/hooks'
import { query } from './data/gamedb'
import { useSave } from './data/useSave'
import { applyFormula } from './data/farmdata'
import { bestValue, freshPlan, groupOf, growDays, bonus, useCalcData, type Group } from './data/calc'
import { Back, Empty, n, NA, Pic, SEASON_TH, SIcon, Sve, loadPlaceIcons, placeIcon } from './kit'
import { recipeDraft } from './review'
import { WikiItem, arr, hhmm, weatherTh, SPOTS, MAP_FILE } from './wiki'

type Base = { id: string; name_en: string; name_th: string | null; image_id: string | null; pack: string; category: string | null; sell_price: number | null }
type Crop = { growth_days: number; regrow_days: number | null; seasons: string | null }
type Fish = { locations: string | null; seasons: string | null; weather: string | null; time_start: number | null; time_end: number | null; difficulty: number | null }
type Use = { title: string; rows: { href: string; name: string; th?: string | null; img: string | null; note: string }[] }

async function loadUses(it: Base): Promise<Use[]> {
  const [proc, recipes, bundles, gifts] = await Promise.all([
    query<{ machine_id: string; mname: string; mimg: string | null; out_name: string; out_id: string; price_formula: string | null }>(
      `SELECT r.machine_id, m.name_en AS mname, mi.image_id AS mimg, o.name_en AS out_name, o.id AS out_id, r.price_formula FROM processing_rule r
       JOIN machine m ON m.id = r.machine_id LEFT JOIN item mi ON mi.id = r.machine_id JOIN item o ON o.id = r.output_item_id
       WHERE r.input_item_id = ? OR (r.input_item_id IS NULL AND r.input_category = ?)`, [it.id, it.category ?? '']),
    query<{ id: string; name_en: string; name_th: string | null; image_id: string | null; qty: number }>(
      `SELECT o.id, o.name_en, o.name_th, o.image_id, ri.qty FROM recipe_ingredient ri JOIN recipe r ON r.id = ri.recipe_id JOIN item o ON o.id = r.output_item_id WHERE ri.item_id = ? ORDER BY o.name_en`, [it.id]),
    query<{ name_en: string; qty: number; min_quality: string }>(`SELECT b.name_en, bi.qty, bi.min_quality FROM bundle_item bi JOIN bundle b ON b.id = bi.bundle_id WHERE bi.item_id = ?`, [it.id]),
    query<{ id: string; name_en: string; image_id: string | null }>(`SELECT p.id, p.name_en, p.image_id FROM gift_taste g JOIN npc p ON p.id = g.npc_id WHERE g.item_id = ? AND g.taste = 'love' AND p.name_en NOT LIKE 'Wiki Style%' ORDER BY p.name_en`, [it.id]),
  ])
  const seen = new Set<string>()
  return [
    { title: 'แปรรูปด้วยเครื่องจักร', rows: proc.filter((p) => !seen.has(p.machine_id) && seen.add(p.machine_id)).map((p) => { const v = applyFormula(p.price_formula, it.sell_price); return { href: `#/1/item/${p.out_id}`, name: p.mname, img: p.mimg, note: `→ ${p.out_name}${v != null ? ` · ${n(v)}g` : ''}` } }) },
    { title: 'สูตรอาหาร / คราฟต์', rows: recipes.map((r) => ({ href: `#/1/item/${r.id}`, name: r.name_en, th: r.name_th, img: r.image_id, note: `× ${r.qty}` })) },
    { title: 'Bundle', rows: bundles.map((b) => ({ href: '#/0/add/bundle', name: b.name_en, img: null, note: `× ${b.qty}${b.min_quality !== 'normal' ? ` · ${b.min_quality}` : ''}` })) },
    { title: 'ของขวัญที่ชอบมาก', rows: gifts.map((g) => ({ href: `#/1/npc/${g.id}`, name: g.name_en, img: g.image_id, note: '' })) },
  ].filter((u) => u.rows.length)
}

export function WikiItem2({ id }: { id: string }) {
  const s = useSave()
  const cd = useCalcData()
  const [it, setIt] = useState<Base | null | undefined>(undefined)
  const [crop, setCrop] = useState<Crop | null | undefined>(undefined)
  const [fish, setFish] = useState<Fish | null | undefined>(undefined)
  const [machine, setMachine] = useState<boolean | undefined>(undefined)
  const [uses, setUses] = useState<Use[] | null>(null)
  useEffect(() => {
    query<Base>(`SELECT id, name_en, name_th, image_id, content_pack AS pack, category, sell_price FROM item WHERE id = ?`, [id]).then(([b]) => {
      setIt(b ?? null)
      if (b) loadUses(b).then(setUses, () => setUses([]))
    })
    query<{ n: number }>(`SELECT count(*) AS n FROM machine WHERE id = ?`, [id]).then(([m]) => setMachine(!!m?.n))
    query<Fish>(`SELECT locations, seasons, weather, time_start, time_end, difficulty FROM fish WHERE item_id = ?`, [id]).then(([f]) => setFish(f ?? null))
    query<Crop>(`SELECT growth_days, regrow_days, (SELECT group_concat(season, ',') FROM crop_season WHERE crop_id = c.item_id) AS seasons FROM crop c WHERE item_id = ?`, [id]).then(([c]) => setCrop(c ?? null))
  }, [id])
  if (it === undefined || crop === undefined || fish === undefined || machine === undefined) return null
  if (it && fish) return <FishView it={it} f={fish} uses={uses} />
  if (it && machine) return <MachineView it={it} />
  if (it && (it.category === 'Forage' || it.category === 'Mushroom')) return <ForageView it={it} uses={uses} />
  if (it && (it.category === 'Mineral' || it.category === 'Gem')) return <ForageView it={it} uses={uses} mineral />
  if (it && (it.category === 'Cooking' || it.category === 'Food' || it.category === 'Food (drink)')) return <RecipeView it={it} uses={uses} />
  if (it === null || !crop) return <WikiItem id={id} />           // หมวดอื่นยังใช้หน้าเดิม

  // แนะนำปลูก: อันดับในกลุ่มเดียวกัน (ไม้ดอก/โตครั้งเดียว/เก็บซ้ำ) ตามช่องปลูกในฟาร์มหลัก
  let rec: { rank: number; value: number; tiles: number } | null = null
  let speed = 0
  if (s && cd && !(cd instanceof Error)) {
    speed = bonus(cd, s).speed
    const tiles: Record<Group, number> = { flower: 0, once: 0, regrow: 0 }
    for (const p of s.plots.filter((p) => p.location === 'farm')) { tiles.flower += p.split.flower; tiles.once += p.split.once; tiles.regrow += p.split.regrow }
    const c = cd.crops.find((x) => x.id === id)
    if (c) {
      const grp = groupOf(c)
      const plan = freshPlan(cd, s, tiles, s.calc?.fertilizer ?? null).filter((r) => r.group === grp)
      const i = plan.findIndex((r) => r.crop.id === id)
      if (i >= 0) rec = { rank: i + 1, value: bestValue(plan[i]), tiles: tiles[grp] }
    }
  }
  const seasons = (crop.seasons ?? '').split(',').filter(Boolean)
  const inSeason = !!s && seasons.includes(s.date.season)
  const lastPlant = 28 - growDays(crop.growth_days, speed)
  const left = s ? lastPlant - s.date.day : null
  const box = (label: string, v: preact.ComponentChildren) => (
    <div style={{ background: 'var(--fill2)', borderRadius: 14, padding: 12, display: 'flex', flexDirection: 'column', gap: 2, minWidth: 0 }}>
      <span style={{ fontSize: 11, fontWeight: 600, color: 'var(--soft)' }}>{label}</span>{v}
    </div>
  )
  return (
    <div style={{ padding: '52px 16px 32px', display: 'flex', flexDirection: 'column', gap: 18 }}>
      <Back title="" />
      <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginTop: -8 }}>
        <Pic id={it.image_id} size={64} r={14} />
        <div style={{ display: 'flex', flexDirection: 'column', gap: 2, minWidth: 0 }}>
          <h1 style={{ fontSize: 28, fontWeight: 700, letterSpacing: '-.02em', display: 'flex', alignItems: 'center', gap: 8 }}>{it.name_en}{it.pack === 'sve' && <Sve />}</h1>
          <span style={{ fontSize: 14, color: 'var(--mute)' }}>{it.name_th || 'ชื่อไทย'} · พืชผล</span>
        </div>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0,1fr))', gap: 8 }}>
        {box('โต', <span style={{ fontSize: 20, fontWeight: 700 }}>{crop.growth_days} <span style={{ fontSize: 13, fontWeight: 600 }}>วัน</span></span>)}
        {box('ฤดู', seasons.length ? <span style={{ display: 'flex', gap: 4, marginTop: 2, flexWrap: 'wrap' }}>{['Spring', 'Summer', 'Fall', 'Winter'].filter((x) => seasons.includes(x)).map((x) => <SIcon s={x} size={24} />)}</span> : <span style={{ fontSize: 14, fontWeight: 700 }}>{NA}</span>)}
        {box('ขาย', <span style={{ fontSize: 20, fontWeight: 700 }}>{it.sell_price == null ? NA : <>{n(it.sell_price)}<span style={{ fontSize: 13, fontWeight: 600 }}>g</span></>}</span>)}
      </div>
      {crop.regrow_days && <span style={{ fontSize: 13, color: 'var(--soft)', marginTop: -8 }}>เก็บซ้ำได้ทุก {crop.regrow_days} วัน</span>}
      {inSeason && (rec ? (
        <a href="#/3/fresh" style={{ borderRadius: 16, padding: 14, display: 'flex', alignItems: 'center', gap: 12, textDecoration: 'none', color: '#FFF', background: 'var(--good)' }}>
          <span style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 2 }}>
            <span style={{ fontSize: 12, fontWeight: 600, opacity: 0.85 }}>แนะนำปลูก ฤดูนี้</span>
            <span style={{ fontSize: 17, fontWeight: 700 }}>อันดับ {rec.rank}{rec.tiles ? ` · ${rec.value >= 0 ? '+' : ''}${n(rec.value)}g ทั้งแปลง` : ''}</span>
            {!rec.tiles && <span style={{ fontSize: 12, opacity: 0.85 }}>ตั้งช่องปลูกใน My Farm ก่อน จะเห็นกำไรทั้งแปลง</span>}
          </span>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#FFF" stroke-width="2.2" aria-hidden="true"><path d="M9 6l6 6-6 6" /></svg>
        </a>
      ) : null)}
      {inSeason && left != null && (
        <div style={{ border: '1px solid var(--line2)', borderRadius: 16, padding: 14, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
          <span style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            <span style={{ fontSize: 12, color: 'var(--soft)' }}>ปลูกทันถึง</span>
            <span style={{ fontSize: 16, fontWeight: 700 }}>{lastPlant >= 1 ? <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>วันที่ {lastPlant} <SIcon s={s!.date.season} size={20} /></span> : 'ปลูกไม่ทันในฤดูเดียว'}</span>
          </span>
          {lastPlant >= 1 && <span style={{ height: 32, padding: '0 10px', borderRadius: 9, background: left >= 0 ? 'var(--accent-soft)' : 'var(--fill)', color: left >= 0 ? 'var(--accent-ink)' : 'var(--soft)', fontSize: 13, fontWeight: 700, display: 'flex', alignItems: 'center', flexShrink: 0 }}>{left > 0 ? `เหลือ ${left} วัน` : left === 0 ? 'วันนี้วันสุดท้าย' : 'เลยแล้ว'}</span>}
        </div>
      )}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <h2 style={{ fontSize: 17, fontWeight: 700 }}>ใช้ทำอะไร</h2>
        {uses == null ? <Empty>กำลังโหลด…</Empty> : uses.length === 0 ? <Empty>{NA}</Empty> : uses.map((u) => (
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--mute)', letterSpacing: '.06em', padding: '6px 0 2px' }}>{u.title}</span>
            {u.rows.map((r) => (
              <a href={r.href} style={{ minHeight: 52, display: 'flex', alignItems: 'center', gap: 12, borderBottom: '1px solid var(--line)', textDecoration: 'none', color: 'var(--ink)' }}>
                {r.img !== null || u.title !== 'Bundle' ? <Pic id={r.img} size={32} r={7} /> : null}
                <span style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
                  <span style={{ fontSize: 14, fontWeight: 700 }}>{r.name}</span>
                  {r.th !== undefined && <span style={{ fontSize: 12, color: 'var(--mute)' }}>{r.th || 'ชื่อไทย'}</span>}
                </span>
                <span style={{ fontSize: 12, color: 'var(--soft)', textAlign: 'right' }}>{r.note}</span>
              </a>
            ))}
          </div>
        ))}
      </div>
    </div>
  )
}

const Head = ({ it, cat }: { it: Base; cat: string }) => (
  <>
    <Back title="" />
    <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginTop: -8 }}>
      <Pic id={it.image_id} size={64} r={14} />
      <div style={{ display: 'flex', flexDirection: 'column', gap: 2, minWidth: 0 }}>
        <h1 style={{ fontSize: 28, fontWeight: 700, letterSpacing: '-.02em', display: 'flex', alignItems: 'center', gap: 8 }}>{it.name_en}{it.pack === 'sve' && <Sve />}</h1>
        <span style={{ fontSize: 14, color: 'var(--mute)' }}>{it.name_th || 'ชื่อไทย'} · {cat}</span>
      </div>
    </div>
  </>
)
const Box = ({ label, children }: { label: string; children: preact.ComponentChildren }) => (
  <div style={{ background: 'var(--fill2)', borderRadius: 14, padding: 12, display: 'flex', flexDirection: 'column', gap: 2, minWidth: 0 }}>
    <span style={{ fontSize: 11, fontWeight: 600, color: 'var(--soft)' }}>{label}</span>{children}
  </div>
)
export function Uses({ uses }: { uses: Use[] | null }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <h2 style={{ fontSize: 17, fontWeight: 700 }}>ใช้ทำอะไร</h2>
      {uses == null ? <Empty>กำลังโหลด…</Empty> : uses.length === 0 ? <Empty>{NA}</Empty> : uses.map((u) => (
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--mute)', letterSpacing: '.06em', padding: '6px 0 2px' }}>{u.title}</span>
          {u.rows.map((r) => (
            <a href={r.href} style={{ minHeight: 52, display: 'flex', alignItems: 'center', gap: 12, borderBottom: '1px solid var(--line)', textDecoration: 'none', color: 'var(--ink)' }}>
              {r.img !== null || u.title !== 'Bundle' ? <Pic id={r.img} size={32} r={7} /> : null}
              <span style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
                <span style={{ fontSize: 14, fontWeight: 700 }}>{r.name}</span>
                {r.th !== undefined && <span style={{ fontSize: 12, color: 'var(--mute)' }}>{r.th || 'ชื่อไทย'}</span>}
              </span>
              <span style={{ fontSize: 12, color: 'var(--soft)', textAlign: 'right' }}>{r.note}</span>
            </a>
          ))}
        </div>
      ))}
    </div>
  )
}

/* ---------- 19 · รายละเอียดปลา ---------- */
function FishView({ it, f, uses }: { it: Base; f: Fish; uses: Use[] | null }) {
  const seasons = arr(f.seasons)
  const all = seasons.some((x) => /all/i.test(x))
  const locs = arr(f.locations)
  const w = weatherTh(f.weather)
  const row = (k: string, v: string) => (
    <div style={{ minHeight: 48, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, borderBottom: '1px solid var(--line)' }}>
      <span style={{ fontSize: 13, color: 'var(--soft)', flexShrink: 0 }}>{k}</span><span style={{ fontSize: 14, fontWeight: 700, textAlign: 'right' }}>{v}</span>
    </div>
  )
  return (
    <div style={{ padding: '52px 16px 32px', display: 'flex', flexDirection: 'column', gap: 18 }}>
      <Head it={it} cat="ปลา" />
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0,1fr))', gap: 8 }}>
        <Box label="ความยาก"><span style={{ fontSize: 20, fontWeight: 700 }}>{f.difficulty ?? NA}</span></Box>
        <Box label="ฤดู">{(all || seasons.length) ? <span style={{ display: 'flex', gap: 4, marginTop: 2, flexWrap: 'wrap' }}>{['Spring', 'Summer', 'Fall', 'Winter'].filter((x) => all || seasons.includes(x)).map((x) => <SIcon s={x} size={24} />)}</span> : <span style={{ fontSize: 14, fontWeight: 700 }}>{NA}</span>}</Box>
        <Box label="ขาย"><span style={{ fontSize: 20, fontWeight: 700 }}>{it.sell_price == null ? NA : <>{n(it.sell_price)}<span style={{ fontSize: 13, fontWeight: 600 }}>g</span></>}</span></Box>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column' }}>
        <h2 style={{ fontSize: 17, fontWeight: 700, marginBottom: 4 }}>หาได้ที่ไหน</h2>
        {(() => {
          const pins = SPOTS.filter((x) => x.x != null && locs.some((l) => x.match.test(l)))
          if (!pins.length) return null
          return (
            <div style={{ position: 'relative', aspectRatio: '400 / 244', borderRadius: 14, overflow: 'hidden', border: '1px solid var(--line2)', margin: '4px 0 6px' }}>
              <img src={`${import.meta.env.BASE_URL}img/${MAP_FILE}`} alt="แผนที่" style={{ display: 'block', width: '100%', height: '100%', imageRendering: 'pixelated' }} />
              {pins.map((x) => (
                <span style={{ position: 'absolute', left: `${x.x! * 100}%`, top: `${x.y! * 100}%`, transform: 'translate(-50%,-50%)', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                  <span style={{ width: 16, height: 16, borderRadius: '50%', border: '3px solid #FFF', boxShadow: '0 1px 4px rgba(0,0,0,.3)', background: 'var(--accent)' }} />
                  <span style={{ position: 'absolute', top: '120%', whiteSpace: 'nowrap', fontSize: 11, fontWeight: 700, padding: '2px 6px', borderRadius: 6, background: 'var(--ink)', color: '#FFF' }}>{x.th}</span>
                </span>
              ))}
            </div>
          )
        })()}
        {row('เวลา', f.time_start == null ? 'ทั้งวัน' : `${hhmm(f.time_start)}–${hhmm(f.time_end)}`)}
        {row('อากาศ', w ?? NA)}
        {locs.length === 0 ? <Empty>{NA}</Empty> : locs.map((l) => {
          const sp = SPOTS.find((x) => x.match.test(l))
          return (
            <div style={{ minHeight: 52, display: 'flex', alignItems: 'center', gap: 12, borderBottom: '1px solid var(--line)' }}>
              <span style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
                <span style={{ fontSize: 14, fontWeight: 700 }}>{sp?.th ?? l}</span>
                {sp && sp.th !== l && <span style={{ fontSize: 12, color: 'var(--mute)' }}>{l}</span>}
              </span>
              {sp?.x != null && <span style={{ width: 10, height: 10, borderRadius: 5, background: 'var(--accent)', flexShrink: 0 }} aria-label="อยู่บนแผนที่" />}
            </div>
          )
        })}
      </div>
      <Uses uses={uses} />
    </div>
  )
}

/* ---------- รายละเอียดของป่า ---------- */
function ForageView({ it, uses, mineral }: { it: Base; uses: Use[] | null; mineral?: boolean }) {
  const [info, setInfo] = useState<{ seasons: string[]; places: string[] } | null>(null)
  const [pm, setPm] = useState<Map<string, string> | null>(null)
  useEffect(() => { loadPlaceIcons().then(setPm, () => {}) }, [])
  useEffect(() => {
    Promise.all([query<{ season: string }>(`SELECT season FROM item_season WHERE item_id = ?`, [it.id]), query<{ location: string }>(`SELECT location FROM item_location WHERE item_id = ?`, [it.id])])
      .then(([ss, ls]) => setInfo({ seasons: ss.map((x) => x.season), places: [...new Set(ls.flatMap((l) => l.location.split('*')).map((x) => x.replace(/^\s*(Foraging|Fishing Pole)\s*:\s*/i, '').trim()).filter(Boolean))] }), () => setInfo({ seasons: [], places: [] }))
  }, [it.id])
  const order = ['Spring', 'Summer', 'Fall', 'Winter']
  return (
    <div style={{ padding: '52px 16px 32px', display: 'flex', flexDirection: 'column', gap: 18 }}>
      <Head it={it} cat={mineral ? 'แร่และอัญมณี' : 'ของป่า'} />
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0,1fr))', gap: 8 }}>
        {mineral ? <Box label="ประเภท"><span style={{ fontSize: 16, fontWeight: 700 }}>{it.category === 'Gem' ? 'อัญมณี' : 'แร่'}</span></Box> : <Box label="ฤดู">
          {info == null ? <span>…</span> : info.seasons.length === 0 ? <span style={{ fontSize: 14, fontWeight: 700 }}>{NA}</span> : (
            <span style={{ display: 'flex', gap: 4, marginTop: 2 }} aria-label={info.seasons.map((x) => SEASON_TH[x]).join(' ')}>
              {order.filter((x) => info.seasons.includes(x)).map((x) => <Pic id={`img_season_${x.toLowerCase()}`} size={24} r={5} frame={false} alt="" />)}
            </span>
          )}
        </Box>}
        <Box label="ขาย"><span style={{ fontSize: 20, fontWeight: 700 }}>{it.sell_price == null ? NA : <>{n(it.sell_price)}<span style={{ fontSize: 13, fontWeight: 600 }}>g</span></>}</span></Box>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column' }}>
        <h2 style={{ fontSize: 17, fontWeight: 700, marginBottom: 4 }}>หาได้ที่ไหน</h2>
        {info == null ? <Empty>กำลังโหลด…</Empty> : info.places.length === 0 ? <Empty>{NA}</Empty> : (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 4 }}>
            {info.places.map((p) => (
              <span style={{ minHeight: 32, padding: '4px 10px 4px 5px', borderRadius: 9, background: 'var(--fill2)', display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 13, fontWeight: 600, lineHeight: 1.3 }}>
                {(() => { const ic = pm && placeIcon(pm, p); return ic ? <Pic id={ic} size={22} r={5} frame={false} /> : <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="var(--accent)" stroke-width="2.4" aria-hidden="true" style={{ flexShrink: 0, margin: '0 2px' }}><path d="M12 21s-7-6.5-7-12a7 7 0 0114 0c0 5.5-7 12-7 12z" /><circle cx="12" cy="9" r="2.5" /></svg> })()}{p}
              </span>
            ))}
          </div>
        )}
      </div>
      <Uses uses={uses} />
    </div>
  )
}

/* ---------- รายละเอียดสูตรอาหาร ---------- */
const SKILL_TH: Record<string, string> = { Farming: 'ทักษะฟาร์ม', Fishing: 'ทักษะตกปลา', Foraging: 'ทักษะหาของป่า', Mining: 'ทักษะขุดแร่', Combat: 'ทักษะต่อสู้' }
/** "21 Winter, Year 1" = วันที่ออกอากาศรายการทำอาหารทางทีวี · ชื่อคน = ได้จากคนนั้น (ตามที่วิกิเขียน) */
function unlockView(u: string | null) {
  if (!u) return NA
  const sk = u.match(/^(Farming|Fishing|Foraging|Mining|Combat) (?:Skill Icon|Level (\d+))$/)
  if (sk) return <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}><Pic id={`img_skill_${sk[1].toLowerCase()}`} size={20} r={4} frame={false} />{sk[2] ? `${SKILL_TH[sk[1]].replace('ทักษะ', '')} เลเวล ${sk[2]}` : SKILL_TH[sk[1]]}</span>
  const m = u.match(/^(\d+)\s+(Spring|Summer|Fall|Winter),\s*Year\s+(\d+)$/)
  if (m) return <span style={{ display: 'flex', flexDirection: 'column', gap: 2 }}><span style={{ fontSize: 11, fontWeight: 600, color: 'var(--soft)' }}>ทีวี (ช่องทำอาหาร)</span><span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>วันที่ {m[1]} <SIcon s={m[2]} size={20} /> ปี {m[3]}</span></span>
  return u
}
function RecipeView({ it, uses }: { it: Base; uses: Use[] | null }) {
  const [r, setR] = useState<{ unlock: string | null; qty: number; ings: { id: string; name_en: string; name_th: string | null; image_id: string | null; qty: number }[] } | null | undefined>(undefined)
  useEffect(() => {
    query<{ id: string; unlock: string | null; output_qty: number }>(`SELECT id, unlock, output_qty FROM recipe WHERE output_item_id = ? AND kind = 'cooking' LIMIT 1`, [it.id]).then(async ([x]) => {
      if (!x) return setR(null)
      const ings = await query<{ id: string; name_en: string; name_th: string | null; image_id: string | null; qty: number }>(`SELECT i.id, i.name_en, i.name_th, i.image_id, ri.qty FROM recipe_ingredient ri JOIN item i ON i.id = ri.item_id WHERE ri.recipe_id = ? ORDER BY ri.rowid`, [x.id])
      setR({ unlock: x.unlock, qty: x.output_qty, ings })
    })
  }, [it.id])
  // ใช้ทำอะไร: อาหารที่ทำเสร็จแล้วไม่ต้องแสดงเครื่องจักร/สูตร
  const shown = uses?.filter((u) => u.title === 'Bundle' || u.title === 'ของขวัญที่ชอบมาก') ?? null
  return (
    <div style={{ padding: '52px 16px 32px', display: 'flex', flexDirection: 'column', gap: 18 }}>
      <Head it={it} cat="อาหารและสูตร" />
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0,1fr))', gap: 8 }}>
        <Box label="ได้สูตรจาก"><span style={{ fontSize: 15, fontWeight: 700, lineHeight: 1.35 }}>{r === undefined ? '…' : unlockView(r?.unlock ?? null)}</span></Box>
        <Box label="ขาย"><span style={{ fontSize: 20, fontWeight: 700 }}>{it.sell_price == null ? NA : <>{n(it.sell_price)}<span style={{ fontSize: 13, fontWeight: 600 }}>g</span></>}</span></Box>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 4 }}>
          <h2 style={{ fontSize: 17, fontWeight: 700 }}>วัตถุดิบ</h2>
          {r && <span style={{ fontSize: 12, color: 'var(--soft)' }}>ทำได้ {r.qty} ชิ้น</span>}
        </div>
        {r === undefined ? <Empty>กำลังโหลด…</Empty> : !r || r.ings.length === 0 ? <Empty>{NA}</Empty> : r.ings.map((g) => (
          <a href={`#/1/item/${g.id}`} style={{ minHeight: 56, display: 'flex', alignItems: 'center', gap: 12, borderBottom: '1px solid var(--line)', textDecoration: 'none', color: 'var(--ink)' }}>
            <Pic id={g.image_id} size={36} r={8} />
            <span style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
              <span style={{ fontSize: 14, fontWeight: 700 }}>{g.name_en}</span>
              <span style={{ fontSize: 12, color: 'var(--mute)' }}>{g.name_th || 'ชื่อไทย'}</span>
            </span>
            <span style={{ fontSize: 15, fontWeight: 700 }}>× {g.qty}</span>
          </a>
        ))}
      </div>

      {r && r.ings.length > 0 && <button onClick={() => { recipeDraft.id = it.id; location.hash = '#/0/add/cook/review' }} style={{ height: 52, border: 0, borderRadius: 14, background: 'var(--accent)', color: '#FFF', fontSize: 16, fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>ทำอาหารนี้ · ลงงานหาวัตถุดิบ
      </button>}
      {shown && shown.length > 0 && <Uses uses={shown} />}
    </div>
  )
}

/* ---------- รายละเอียดเครื่องจักร ---------- */
function MachineView({ it }: { it: Base }) {
  type Rule = { in_id: string | null; in_cat: string | null; in_name: string | null; in_img: string | null; in_price: number | null; out_id: string; out_name: string; out_img: string | null; price_formula: string | null; time_minutes: number | null; input_qty: number }
  const [d, setD] = useState<{ unlock: string | null; ings: { id: string; name_en: string; image_id: string | null; qty: number }[]; rules: Rule[] } | null>(null)
  useEffect(() => {
    Promise.all([
      query<{ id: string; unlock: string | null }>(`SELECT id, unlock FROM recipe WHERE output_item_id = ? LIMIT 1`, [it.id]),
      query<Rule>(`SELECT r.input_item_id AS in_id, r.input_category AS in_cat, i.name_en AS in_name, i.image_id AS in_img, i.sell_price AS in_price, o.id AS out_id, o.name_en AS out_name, o.image_id AS out_img, r.price_formula, r.time_minutes, r.input_qty
        FROM processing_rule r JOIN item o ON o.id = r.output_item_id LEFT JOIN item i ON i.id = r.input_item_id WHERE r.machine_id = ? ORDER BY r.id`, [it.id]),
    ]).then(async ([[rc], rules]) => {
      const ings = rc ? await query<{ id: string; name_en: string; image_id: string | null; qty: number }>(`SELECT i.id, i.name_en, i.image_id, ri.qty FROM recipe_ingredient ri JOIN item i ON i.id = ri.item_id WHERE ri.recipe_id = ? ORDER BY ri.rowid`, [rc.id]) : []
      setD({ unlock: rc?.unlock ?? null, ings, rules })
    }, () => setD({ unlock: null, ings: [], rules: [] }))
  }, [it.id])
  const time = (m: number | null) => (m == null ? NA : m >= 1440 && m % 1440 === 0 ? `${m / 1440} วัน` : m >= 60 ? `${Math.round(m / 60)} ชม.` : `${m} นาที`)
  const CAT_TH: Record<string, string> = { Fruit: 'ผลไม้ใดก็ได้', Vegetable: 'ผักใดก็ได้', Fish: 'ปลาใดก็ได้', Flower: 'ดอกไม้ใดก็ได้', Forage: 'ของป่าใดก็ได้', Mushroom: 'เห็ดใดก็ได้' }
  // รูปตัวอย่างของหมวด (ใส่อะไรก็ได้ในหมวดนั้น)
  const CAT_IMG: Record<string, string> = { Fruit: 'img_blueberry', Vegetable: 'img_parsnip', Fish: 'img_catfish', Flower: 'img_tulip', Forage: 'img_leek', Mushroom: 'img_common_mushroom' }
  return (
    <div style={{ padding: '52px 16px 32px', display: 'flex', flexDirection: 'column', gap: 18 }}>
      <Head it={it} cat="เครื่องจักร" />
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0,1fr))', gap: 8 }}>
        <Box label="ได้สูตรจาก"><span style={{ fontSize: 15, fontWeight: 700, lineHeight: 1.35 }}>{d == null ? '…' : unlockView(d.unlock)}</span></Box>
        <Box label="แปรรูปได้"><span style={{ fontSize: 20, fontWeight: 700 }}>{d == null ? '…' : d.rules.length} <span style={{ fontSize: 13, fontWeight: 600 }}>แบบ</span></span></Box>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column' }}>
        <h2 style={{ fontSize: 17, fontWeight: 700, marginBottom: 4 }}>วัตถุดิบที่ใช้คราฟต์</h2>
        {d == null ? <Empty>กำลังโหลด…</Empty> : d.ings.length === 0 ? <Empty>{NA}</Empty> : (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 4 }}>
            {d.ings.map((g) => <a href={`#/1/item/${g.id}`} style={{ minHeight: 34, padding: '4px 10px 4px 5px', borderRadius: 9, background: 'var(--fill2)', display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 13, fontWeight: 600, textDecoration: 'none', color: 'var(--ink)' }}><Pic id={g.image_id} size={22} r={5} frame={false} />{g.name_en} ×{g.qty}</a>)}
          </div>
        )}
      </div>
      <div style={{ display: 'flex', flexDirection: 'column' }}>
        <h2 style={{ fontSize: 17, fontWeight: 700, marginBottom: 4 }}>ใส่อะไร ได้อะไร</h2>
        {d == null ? <Empty>กำลังโหลด…</Empty> : d.rules.length === 0 ? <Empty>{NA}</Empty> : d.rules.map((r) => {
          const v = applyFormula(r.price_formula, r.in_price)
          return (
            <a href={`#/1/item/${r.out_id}`} style={{ minHeight: 60, display: 'flex', alignItems: 'center', gap: 10, borderBottom: '1px solid var(--line)', textDecoration: 'none', color: 'var(--ink)' }}>
              <span style={{ position: 'relative', display: 'inline-flex' }}><Pic id={r.in_img ?? (r.in_cat ? CAT_IMG[r.in_cat] : null)} size={32} r={7} />{!r.in_id && r.in_cat && CAT_IMG[r.in_cat] && <span style={{ position: 'absolute', right: -4, bottom: -4, fontSize: 9, fontWeight: 700, padding: '0 3px', borderRadius: 4, background: 'var(--ink)', color: '#FFF' }}>ฯลฯ</span>}</span>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--mute)" stroke-width="2.4" aria-hidden="true" style={{ flexShrink: 0 }}><path d="M5 12h14M13 6l6 6-6 6" /></svg>
              <Pic id={r.out_img} size={32} r={7} />
              <span style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
                <span style={{ fontSize: 14, fontWeight: 700 }}>{r.out_name}</span>
                <span style={{ fontSize: 12, color: 'var(--mute)' }}>จาก {r.in_name ?? (r.in_cat ? CAT_TH[r.in_cat] ?? r.in_cat : NA)}{r.input_qty > 1 ? ` × ${r.input_qty}` : ''}</span>
              </span>
              <span style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', flexShrink: 0 }}>
                <span style={{ fontSize: 14, fontWeight: 700 }}>{v != null ? `${n(v)}g` : r.price_formula && !r.in_id ? 'ตามราคาวัตถุดิบ' : NA}</span>
                <span style={{ fontSize: 12, color: 'var(--soft)' }}>{time(r.time_minutes)}</span>
              </span>
            </a>
          )
        })}
      </div>
    </div>
  )
}
