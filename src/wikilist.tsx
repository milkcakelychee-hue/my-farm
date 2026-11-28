// 16 · หน้ารายการของแต่ละหมวด Wiki (โครงเดียวกันทุกหมวด) — ค้นหา + แท็บฤดู (ถ้ามี) + แถว
import { useEffect, useState } from 'preact/hooks'
import { query } from './data/gamedb'
import { useSave } from './data/useSave'
import { Back, Empty, n, NA, Pic, Seg, SEASON_TH, Sve } from './kit'
import { SEASONS } from './data/farmdata'

export type ListRow = { id: string; name_en: string; name_th: string | null; image_id: string | null; pack: string | null; seasons: string | null; right1: string; right2: string; href: string }

type Cfg = { title: string; seasons: boolean; load: () => Promise<ListRow[]> }
const price = (v: number | null) => (v == null ? NA : `${n(v)}g`)

export const LISTS: Record<string, Cfg> = {
  crops: {
    title: 'พืชผล', seasons: true,
    load: async () => (await query<{ id: string; name_en: string; name_th: string | null; image_id: string | null; pack: string; seasons: string | null; sell_price: number | null; growth_days: number; regrow_days: number | null }>(
      `SELECT i.id, i.name_en, i.name_th, i.image_id, i.content_pack AS pack, i.sell_price, c.growth_days, c.regrow_days,
        (SELECT group_concat(season, ',') FROM crop_season WHERE crop_id = c.item_id) AS seasons
       FROM crop c JOIN item i ON i.id = c.item_id ORDER BY i.name_en`))
      .map((r) => ({ ...r, right1: price(r.sell_price), right2: `โต ${r.growth_days} วัน${r.regrow_days ? ' · ออกซ้ำ' : ''}`, href: `#/1/item/${r.id}` })),
  },
  forage: {
    title: 'ของป่า', seasons: true,
    load: async () => (await query<{ id: string; name_en: string; name_th: string | null; image_id: string | null; pack: string; seasons: string | null; sell_price: number | null; places: number }>(
      `SELECT i.id, i.name_en, i.name_th, i.image_id, i.content_pack AS pack, i.sell_price,
        (SELECT group_concat(season, ',') FROM item_season WHERE item_id = i.id) AS seasons,
        (SELECT count(*) FROM item_location WHERE item_id = i.id) AS places
       FROM item i WHERE i.category IN ('Forage', 'Mushroom') ORDER BY i.name_en`))
      .map((r) => ({ ...r, right1: price(r.sell_price), right2: r.seasons ? (r.places ? `หาได้ ${r.places} ที่` : '') : 'ไม่ระบุฤดู', href: `#/1/item/${r.id}` })),
  },
}

export function WikiList({ kind }: { kind: string }) {
  const cfg = LISTS[kind]
  const s = useSave()
  const [rows, setRows] = useState<ListRow[] | null>(null)
  const [q, setQ] = useState('')
  const [season, setSeason] = useState<string>('')
  useEffect(() => { setRows(null); cfg?.load().then(setRows, () => setRows([])) }, [kind])
  useEffect(() => { if (s && !season) setSeason(s.date.season) }, [s?.date.season])
  if (!cfg) return null
  const list = (rows ?? []).filter((r) => (!cfg.seasons || !season || !r.seasons || r.seasons.split(',').includes(season)) && `${r.name_en} ${r.name_th ?? ''}`.toLowerCase().includes(q.trim().toLowerCase()))
  return (
    <div style={{ display: 'flex', flexDirection: 'column' }}>
      <div style={{ padding: '52px 16px 0', display: 'flex', flexDirection: 'column', gap: 14 }}>
        <Back title={cfg.title} right={<span style={{ fontSize: 13, color: 'var(--soft)' }}>{rows ? `${list.length} รายการ` : ''}</span>} />
        <label style={{ height: 44, borderRadius: 12, background: 'var(--fill)', display: 'flex', alignItems: 'center', gap: 8, padding: '0 12px' }}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--mute)" stroke-width="2" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="M20 20l-4-4" /></svg>
          <span class="sr">ค้นหา{cfg.title}</span>
          <input value={q} onInput={(e) => setQ((e.target as HTMLInputElement).value)} placeholder={`ค้นหา${cfg.title}`} style={{ flex: 1, border: 0, outline: 'none', background: 'transparent', fontSize: 15 }} />
        </label>
        {cfg.seasons && <Seg items={SEASONS.map((x) => ({ v: x as string, label: SEASON_TH[x] }))} value={season} onChange={setSeason} />}
      </div>
      <div style={{ padding: '6px 16px 24px' }}>
        {rows == null ? <Empty>กำลังโหลด…</Empty> : list.length === 0 ? <Empty>ไม่พบ</Empty> : list.map((r) => (
          <a href={r.href} style={{ minHeight: 64, display: 'flex', alignItems: 'center', gap: 12, borderBottom: '1px solid var(--line)', textDecoration: 'none', color: 'var(--ink)' }}>
            <Pic id={r.image_id} size={40} r={9} />
            <span style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
              <span style={{ fontSize: 15, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6 }}>{r.name_en}{r.pack === 'sve' && <Sve />}</span>
              <span style={{ fontSize: 12, color: 'var(--mute)' }}>{r.name_th || 'ชื่อไทย'}</span>
            </span>
            <span style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 2, flexShrink: 0 }}>
              <span style={{ fontSize: 14, fontWeight: 700 }}>{r.right1}</span>
              <span style={{ fontSize: 12, color: 'var(--soft)' }}>{r.right2}</span>
            </span>
          </a>
        ))}
      </div>
    </div>
  )
}
