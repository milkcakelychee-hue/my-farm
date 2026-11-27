// 18 · ปลา — แผนที่ + หมุด (ตำแหน่งหมุดจาก SPOTS เดิม) + แท็บฤดู + รายการ
import { useEffect, useState } from 'preact/hooks'
import { allFish, type FishRow } from './data/wikidata'
import { useSave } from './data/useSave'
import { SEASONS } from './data/farmdata'
import { arr, fishSpots, hhmm, MAP_FILE, SPOTS, weatherTh } from './wiki'
import { Back, Empty, n, NA, Pic, Seg, SEASON_TH, Sve } from './kit'
import { query } from './data/gamedb'

// รูปจากเกมแทนสถานที่ที่ไม่อยู่บนแผนที่ (ชั่วคราว รอ Blue เลือก)
const OFF_IMG: Record<string, string> = { swamp: 'img_void_salmon', desert: 'img_warp_totem_desert', island: 'img_warp_totem_island', market: 'img_midnight_squid', other: 'img_map_sve' }

export function WikiFish2() {
  const s = useSave()
  const [all, setAll] = useState<(FishRow & { image_id: string | null })[] | null>(null)
  const [season, setSeason] = useState('')
  const [spot, setSpot] = useState<string | null>(null)
  const [q, setQ] = useState('')
  const [find, setFind] = useState(false)
  useEffect(() => {
    Promise.all([allFish(), query<{ id: string; image_id: string | null }>(`SELECT i.id, i.image_id FROM fish f JOIN item i ON i.id = f.item_id`)])
      .then(([f, im]) => { const m = new Map(im.map((x) => [x.id, x.image_id])); setAll(f.map((x) => ({ ...x, image_id: m.get(x.id) ?? null }))) }, () => setAll([]))
  }, [])
  useEffect(() => { if (s && !season) setSeason(s.date.season) }, [s?.date.season])
  const inSeason = (all ?? []).filter((f) => arr(f.seasons).some((x) => x === season || /all/i.test(x)))
  const counts: Record<string, number> = {}
  inSeason.forEach((f) => fishSpots(f).forEach((k) => { counts[k] = (counts[k] ?? 0) + 1 }))
  const list = inSeason.filter((f) => (!spot || fishSpots(f).includes(spot)) && `${f.name_en} ${f.name_th ?? ''}`.toLowerCase().includes(q.trim().toLowerCase()))
  const off = [...SPOTS.filter((x) => x.x == null && counts[x.key]), ...(counts.other ? [{ key: 'other', th: 'SVE / อื่น ๆ' }] : [])]
  const spotTh = spot ? (SPOTS.find((x) => x.key === spot)?.th ?? 'สถานที่ SVE / อื่น ๆ') : 'ทุกที่'
  const H = 230, W = Math.round(H * 400 / 244)
  const scroller = (el: HTMLDivElement | null) => { if (el && !el.dataset.init) { el.dataset.init = '1'; requestAnimationFrame(() => { el.scrollLeft = (W - el.clientWidth) / 2 }) } }
  return (
    <div style={{ display: 'flex', flexDirection: 'column' }}>
      <div style={{ padding: '52px 16px 0', display: 'flex', flexDirection: 'column', gap: 12 }}>
        <Back title="ปลา" right={<button aria-label="ค้นหาปลา" onClick={() => setFind(!find)} style={{ width: 44, height: 44, border: 0, borderRadius: 12, background: find ? 'var(--ink)' : 'var(--fill)', color: find ? '#FFF' : 'var(--ink)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="M20 20l-4-4" /></svg></button>} />
        {find && <input autoFocus value={q} onInput={(e) => setQ((e.target as HTMLInputElement).value)} placeholder="ค้นหาปลา" aria-label="ค้นหาปลา" style={{ height: 44, borderRadius: 12, background: 'var(--fill)', border: 0, padding: '0 12px', outline: 'none', fontSize: 15 }} />}
        <div style={{ position: 'relative', height: H, borderRadius: 16, overflow: 'hidden', border: '1px solid var(--line2)', background: '#EEF1EC' }}>
          <div ref={scroller} style={{ position: 'absolute', inset: 0, overflowX: 'auto', overflowY: 'hidden' }}>
            <div style={{ position: 'relative', width: W, height: H }}>
              <img src={`${import.meta.env.BASE_URL}img/${MAP_FILE}`} alt="แผนที่ Stardew Valley" width={W} height={H} style={{ display: 'block', imageRendering: 'pixelated' }} />
              {SPOTS.filter((x) => x.x != null).map((x) => {
                const on = spot === x.key
                return (
                  <button aria-pressed={on} aria-label={`${x.th} ${counts[x.key] ?? 0} ชนิด`} onClick={() => setSpot(on ? null : x.key)} style={{ position: 'absolute', left: `${x.x! * 100}%`, top: `${x.y! * 100}%`, transform: 'translate(-50%,-50%)', minWidth: 44, height: 44, padding: 0, border: 0, background: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <span style={{ width: on ? 18 : 14, height: on ? 18 : 14, borderRadius: '50%', border: '3px solid #FFF', boxShadow: '0 1px 4px rgba(0,0,0,.3)', background: on ? 'var(--accent)' : 'var(--ink)' }} />
                    {(on || counts[x.key]) && <span style={{ position: 'absolute', top: '70%', whiteSpace: 'nowrap', fontSize: 11, fontWeight: 700, padding: '2px 6px', borderRadius: 6, background: on ? 'var(--ink)' : 'rgba(255,255,255,.92)', color: on ? '#FFF' : 'var(--ink)' }}>{x.th}{counts[x.key] ? ` ${counts[x.key]}` : ''}</span>}
                  </button>
                )
              })}
            </div>
          </div>
        </div>
        {off.length > 0 && (
          <div style={{ display: 'grid', gridTemplateColumns: `repeat(${Math.min(off.length, 5)}, minmax(0,1fr))`, gap: 6 }}>
            {off.map((x) => {
              const on = spot === x.key
              return (
                <button aria-pressed={on} onClick={() => setSpot(on ? null : x.key)} style={{ minHeight: 76, borderRadius: 12, padding: '6px 2px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 4, background: on ? 'var(--ink)' : '#FFF', color: on ? '#FFF' : 'var(--ink)', border: on ? 0 : '1px solid var(--line2)' }}>
                  <Pic id={OFF_IMG[x.key]} size={28} r={6} frame={false} />
                  <span style={{ fontSize: 11, fontWeight: 600, lineHeight: 1.2, textAlign: 'center' }}>{x.th}</span>
                  <span style={{ fontSize: 10, fontWeight: 600, opacity: 0.7 }}>{counts[x.key]} ตัว</span>
                </button>
              )
            })}
          </div>
        )}
        <Seg items={SEASONS.map((x) => ({ v: x as string, label: SEASON_TH[x] }))} value={season} onChange={setSeason} h={36} />
      </div>
      <div style={{ padding: '10px 16px 24px' }}>
        <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--mute)', letterSpacing: '.06em' }}>{spotTh} · {list.length} ตัว</span>
        {all == null ? <Empty>กำลังโหลด…</Empty> : list.length === 0 ? <Empty>ไม่มีปลาในเงื่อนไขนี้</Empty> : list.map((f) => {
          const w = weatherTh(f.weather)
          const t = f.time_start == null ? 'ทั้งวัน' : `${hhmm(f.time_start)}–${hhmm(f.time_end)}`
          return (
            <a href={`#/1/item/${f.id}`} style={{ minHeight: 60, display: 'flex', alignItems: 'center', gap: 12, borderBottom: '1px solid var(--line)', textDecoration: 'none', color: 'var(--ink)' }}>
              <Pic id={f.image_id} size={40} r={9} />
              <span style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
                <span style={{ fontSize: 15, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6 }}>{f.name_en}{!!f.sve && <Sve />}</span>
                <span style={{ fontSize: 12, color: 'var(--mute)' }}>{f.name_th || 'ชื่อไทย'}</span>
              </span>
              <span style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 2, flexShrink: 0 }}>
                <span style={{ fontSize: 14, fontWeight: 700 }}>{f.sell_price == null ? NA : `${n(f.sell_price)}g`}</span>
                <span style={{ fontSize: 12, color: 'var(--soft)' }}>{t}{w && w !== 'ทุกสภาพอากาศ' ? ` · ${w}` : ''}</span>
              </span>
            </a>
          )
        })}
      </div>
    </div>
  )
}
