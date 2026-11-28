// 16 · หน้ารายการของแต่ละหมวด Wiki (โครงเดียวกันทุกหมวด) — ค้นหา + แท็บฤดู (ถ้ามี) + แถว
import { useEffect, useState } from 'preact/hooks'
import { query } from './data/gamedb'
import { useSave } from './data/useSave'
import { Back, Empty, n, NA, Pic, Seg, SEASON_TH, Sve, seasonTab } from './kit'
import { SEASONS } from './data/farmdata'

/** สถานที่จากฐานข้อมูล: แยกข้อความแบบรายการจุดของวิกิ แล้วรวมเป็นบรรทัดเดียว */
export const placeText = (v: string | null) => {
  const xs = (v ?? '').split(/[|*]/).map((x) => x.replace(/^\s*(Foraging|Fishing Pole)\s*:\s*/i, '').trim()).filter(Boolean)
  return xs.length ? [...new Set(xs)].join(' · ') : ''
}
export type ListRow = { sub?: string; icons?: string[]; bday?: number | null; id: string; name_en: string; name_th: string | null; image_id: string | null; pack: string | null; seasons: string | null; right1: string; right2: string; href: string }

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
  minerals: {
    title: 'แร่และอัญมณี', seasons: false,
    load: async () => (await query<{ id: string; name_en: string; name_th: string | null; image_id: string | null; pack: string; sell_price: number | null; category: string }>(
      `SELECT id, name_en, name_th, image_id, content_pack AS pack, sell_price, category FROM item WHERE category IN ('Mineral', 'Gem') ORDER BY name_en`))
      .map((r) => ({ ...r, seasons: null, right1: price(r.sell_price), right2: r.category === 'Gem' ? 'อัญมณี' : 'แร่', href: `#/1/item/${r.id}` })),
  },
  cooking: {
    title: 'อาหารและสูตร', seasons: false,
    load: async () => (await query<{ id: string; name_en: string; name_th: string | null; image_id: string | null; pack: string; sell_price: number | null; n: number }>(
      `SELECT o.id, o.name_en, o.name_th, o.image_id, o.content_pack AS pack, o.sell_price, (SELECT count(*) FROM recipe_ingredient WHERE recipe_id = r.id) AS n
       FROM recipe r JOIN item o ON o.id = r.output_item_id WHERE r.kind = 'cooking' ORDER BY o.name_en`))
      .map((r) => ({ ...r, seasons: null, right1: price(r.sell_price), right2: `วัตถุดิบ ${r.n} อย่าง`, href: `#/1/item/${r.id}` })),
  },
  machines: {
    title: 'เครื่องจักร', seasons: false,
    load: async () => (await query<{ id: string; name_en: string; name_th: string | null; image_id: string | null; pack: string; n: number }>(
      `SELECT m.id, m.name_en, COALESCE(i.name_th, m.name_th) AS name_th, COALESCE(i.image_id, m.image_id) AS image_id, COALESCE(i.content_pack, 'vanilla') AS pack,
        (SELECT count(*) FROM processing_rule WHERE machine_id = m.id) AS n FROM machine m LEFT JOIN item i ON i.id = m.id ORDER BY m.name_en`))
      .map((r) => ({ ...r, seasons: null, right1: `${r.n} แบบ`, right2: 'แปรรูปได้', href: `#/1/item/${r.id}` })),
  },
  buildings: {
    title: 'อาคาร', seasons: false,
    load: async () => (await query<{ id: string; name_en: string; name_th: string | null; image_id: string | null; pack: string; cost_gold: number | null; build_days: number | null; builder: string }>(
      `SELECT id, name_en, name_th, image_id, content_pack AS pack, cost_gold, build_days, builder FROM building ORDER BY builder = 'Robin' DESC, builder, rowid`))
      .map((r) => ({ ...r, seasons: null, right1: price(r.cost_gold), right2: `${r.builder} · ${r.build_days == null ? NA : r.build_days === 0 ? 'ทันที' : `${r.build_days} วัน`}`, href: `#/1/building/${r.id}` })),
  },
  npcs: {
    title: 'NPC', seasons: false,
    load: async () => (await query<{ id: string; name_en: string; name_th: string | null; image_id: string | null; pack: string; birthday_season: string | null; birthday_day: number | null }>(
      `SELECT id, name_en, name_th, image_id, content_pack AS pack, birthday_season, birthday_day FROM npc WHERE name_en NOT LIKE 'Wiki Style%' ORDER BY name_en`))
      .map((r) => ({ ...r, seasons: null, right1: '', right2: r.birthday_day ? `วันที่ ${r.birthday_day}` : '', icons: r.birthday_season ? [r.birthday_season] : undefined, bday: r.birthday_day, href: `#/1/npc/${r.id}` })),
  },
  monsters: {
    title: 'มอนสเตอร์', seasons: false,
    load: async () => (await query<{ id: string; name_en: string; name_th: string | null; image_id: string | null; hp: number | null; xp: number | null }>(
      `SELECT id, name_en, name_th, image_id, hp, xp FROM monster WHERE name_en NOT LIKE 'Wiki Style%' ORDER BY name_en`))
      .map((r) => ({ ...r, pack: null, seasons: null, right1: r.hp == null ? '' : `HP ${r.hp}`, right2: r.xp == null ? '' : `XP ${r.xp}`, href: `#/1/monster/${r.id}` })),
  },
  forage: {
    title: 'ของป่า', seasons: true,
    load: async () => (await query<{ id: string; name_en: string; name_th: string | null; image_id: string | null; pack: string; seasons: string | null; sell_price: number | null; places: string | null }>(
      `SELECT i.id, i.name_en, i.name_th, i.image_id, i.content_pack AS pack, i.sell_price,
        (SELECT group_concat(season, ',') FROM item_season WHERE item_id = i.id) AS seasons,
        (SELECT group_concat(location, '|') FROM item_location WHERE item_id = i.id) AS places
       FROM item i WHERE i.category IN ('Forage', 'Mushroom') ORDER BY i.name_en`))
      .map((r) => ({ ...r, right1: price(r.sell_price), right2: '', icons: (r.seasons ?? '').split(',').filter(Boolean), href: `#/1/item/${r.id}` })),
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
        {cfg.seasons && <Seg items={SEASONS.map((x) => ({ v: x as string, label: seasonTab(x) }))} value={season} onChange={setSeason} h={52} />}
      </div>
      <div style={{ padding: '6px 16px 24px' }}>
        {rows == null ? <Empty>กำลังโหลด…</Empty> : list.length === 0 ? <Empty>ไม่พบ</Empty> : list.map((r) => (
          <a href={r.href} style={{ minHeight: 64, padding: '8px 0', display: 'flex', alignItems: 'center', gap: 12, borderBottom: '1px solid var(--line)', textDecoration: 'none', color: 'var(--ink)' }}>
            <Pic id={r.image_id} size={40} r={9} />
            <span style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
              <span style={{ fontSize: 15, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6 }}>{r.name_en}{r.pack === 'sve' && <Sve />}</span>
              <span style={{ fontSize: 12, color: 'var(--mute)' }}>{r.name_th || 'ชื่อไทย'}</span>
              {r.sub && <span style={{ fontSize: 12, color: 'var(--soft)', marginTop: 2, display: 'flex', alignItems: 'flex-start', gap: 4 }}><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true" style={{ flexShrink: 0, marginTop: 2 }}><path d="M12 21s-7-6.5-7-12a7 7 0 0114 0c0 5.5-7 12-7 12z" /><circle cx="12" cy="9" r="2.5" /></svg>{r.sub}</span>}
            </span>
            <span style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 2, flexShrink: 0 }}>
              <span style={{ fontSize: 14, fontWeight: 700 }}>{r.right1}</span>
              {r.icons && r.right2 ? <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 13, fontWeight: 700 }}>{r.icons.map((x) => <Pic id={`img_season_${x.toLowerCase()}`} size={18} r={4} frame={false} alt={SEASON_TH[x]} />)}{r.right2}</span> : r.icons ? (
                <span style={{ display: 'flex', gap: 2 }} aria-label={r.icons.map((x) => SEASON_TH[x]).join(' ')}>
                  {SEASONS.filter((x) => r.icons!.includes(x)).map((x) => <Pic id={`img_season_${x.toLowerCase()}`} size={18} r={4} frame={false} alt="" />)}
                </span>
              ) : <span style={{ fontSize: 12, color: 'var(--soft)' }}>{r.right2}</span>}
            </span>
          </a>
        ))}
      </div>
    </div>
  )
}
