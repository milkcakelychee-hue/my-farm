// ตัวคำนวณของแท็บคำนวณ (สเปกข้อ 4) — ทุกตัวเลขมาจากฐานข้อมูลเกม + เซฟ
import { useEffect, useState } from 'preact/hooks'
import { query } from './gamedb'
import { applyFormula, capacity, SEASONS } from './farmdata'
import type { SaveData, SkillName } from './save'

export type Profession = { id: string; skill: SkillName | 'Combat'; level: 5 | 10; parent_id: string | null; name_en: string; name_th: string | null; description_en: string | null; bonus_kind: string | null; bonus_value: number | null }
export type CropInfo = {
  id: string; name_en: string; name_th: string | null; category: string; sell_price: number; growth_days: number; regrow_days: number | null
  min_harvest: number; seed_id: string; seed_name: string; seed_price: number | null; shop: string | null; img: string | null; seed_img: string | null; seasons: string
}
export type Rule = { machine_id: string; input_item_id: string | null; input_category: string | null; output_name: string; output_id: string; time_minutes: number | null; price_formula: string | null; input_qty: number }
export type AnimalInfo = { id: string; name_en: string; name_th: string | null; building: 'Coop' | 'Barn'; building_level: number; price: number; produce_id: string; produce_name: string; produce_price: number | null; produce_days: number | null; img: string | null; deluxe_id: string | null; deluxe_name: string | null; deluxe_price: number | null }
export type CalcData = {
  c: Record<string, number>; professions: Profession[]; crops: CropInfo[]; rules: Rule[]; animals: AnimalInfo[]
  fertilizers: Fert[]
  machineNames: Record<string, string>; img: Record<string, string>
}

const IMG = (col: string) => `(SELECT file_path FROM image WHERE id = ${col} AND status = 'downloaded')`
// ร้านที่ใช้หาราคาเมล็ด: ไม่นับร้านที่มาเป็นครั้งคราว (Traveling Cart, เทศกาล)
const SHOP_FILTER = `shop NOT IN ('Traveling Cart','Egg Festival','Adventurer Ledger') AND currency = 'g'`

let cache: Promise<CalcData> | null = null
async function load(): Promise<CalcData> {
  const has = async (t: string) => (await query<{ n: number }>(`SELECT count(*) n FROM sqlite_master WHERE name = ?`, [t]))[0].n > 0
  const [consts, profs, crops, rules, animals, ferts, machines, imgs] = await Promise.all([
    query<{ key: string; value: number }>('SELECT key, value FROM game_constant'),
    (await has('profession')) ? query<Profession>('SELECT id, skill, level, parent_id, name_en, name_th, description_en, bonus_kind, bonus_value FROM profession ORDER BY rowid') : Promise.resolve([]),
    query<CropInfo>(`SELECT i.id, i.name_en, i.name_th, i.category, i.sell_price, c.growth_days, c.regrow_days, c.min_harvest,
        c.seed_item_id AS seed_id, s.name_en AS seed_name,
        (SELECT min(price) FROM shop_price WHERE item_id = c.seed_item_id AND ${SHOP_FILTER}) AS seed_price,
        (SELECT shop FROM shop_price WHERE item_id = c.seed_item_id AND ${SHOP_FILTER} ORDER BY price LIMIT 1) AS shop,
        ${IMG('i.image_id')} AS img, ${IMG('s.image_id')} AS seed_img,
        (SELECT group_concat(season) FROM crop_season WHERE crop_id = c.item_id) AS seasons
      FROM crop c JOIN item i ON i.id = c.item_id JOIN item s ON s.id = c.seed_item_id
      WHERE i.sell_price IS NOT NULL AND i.category IN ('Fruit','Vegetable','Flower')`),
    query<Rule>(`SELECT r.machine_id, r.input_item_id, r.input_category, o.name_en AS output_name, o.id AS output_id, r.time_minutes, r.price_formula, r.input_qty
      FROM processing_rule r JOIN item o ON o.id = r.output_item_id`),
    query<AnimalInfo>(`SELECT a.id, a.name_en, a.name_th, a.building, a.building_level, a.price, a.produce_item_id AS produce_id, p.name_en AS produce_name,
        p.sell_price AS produce_price, a.produce_days, ${IMG('a.image_id')} AS img, a.deluxe_item_id AS deluxe_id, x.name_en AS deluxe_name, x.sell_price AS deluxe_price
      FROM animal a JOIN item p ON p.id = a.produce_item_id LEFT JOIN item x ON x.id = a.deluxe_item_id WHERE a.price IS NOT NULL AND a.building IN ('Coop','Barn')`),
    query<{ id: string; name_en: string; price: number | null; buy: string | null; img: string | null }>(`SELECT i.id, i.name_en,
        (SELECT min(price) FROM shop_price WHERE item_id = i.id AND ${SHOP_FILTER}) AS price,
        (SELECT group_concat(shop || ' ' || price || ' ' || currency, ' · ') FROM shop_price WHERE item_id = i.id) AS buy, ${IMG('i.image_id')} AS img
      FROM item i WHERE i.id IN ('basic_fertilizer','quality_fertilizer','deluxe_fertilizer','speed_gro','deluxe_speed_gro','hyper_speed_gro','basic_retaining_soil','quality_retaining_soil','deluxe_retaining_soil')`),
    query<{ id: string; name_en: string }>('SELECT id, name_en FROM machine'),
    query<{ id: string; f: string }>(`SELECT i.id, im.file_path f FROM item i JOIN image im ON im.id = i.image_id AND im.status = 'downloaded' WHERE i.id IN ('keg','preserves_jar','mayonnaise_machine','cheese_press','loom','oil_maker')`),
  ])
  const file = (p: string | null) => (p ? p.split('/').pop()! : null)
  const cc: Record<string, number> = Object.fromEntries(consts.map((r) => [r.key, r.value]))
  return {
    c: cc,
    professions: profs,
    crops: crops.map((c) => ({ ...c, img: file(c.img), seed_img: file(c.seed_img) })),
    rules, animals: animals.map((a) => ({ ...a, img: file(a.img) })),
    fertilizers: ferts.map((f) => {
      const lvl = cc[`fertilizer_level_${f.id.replace('_fertilizer', '')}`]
      const pct = f.id.endsWith('speed_gro') ? cc[f.id === 'speed_gro' ? 'speed_gro_growth_pct' : `speed_gro_${f.id.replace('_speed_gro', '')}_growth_pct`] : undefined
      return { ...f, img: file(f.img), kind: lvl != null ? 'quality' as const : pct != null ? 'speed' as const : 'none' as const, level: lvl ?? null, pct: pct ?? null }
    }),
    machineNames: Object.fromEntries(machines.map((m) => [m.id, m.name_en])),
    img: Object.fromEntries(imgs.map((r) => [r.id, file(r.f)!])),
  }
}
export function useCalcData(): CalcData | Error | null {
  const [d, setD] = useState<CalcData | Error | null>(null)
  useEffect(() => { (cache ??= load()).then(setD, (e) => { cache = null; setD(e instanceof Error ? e : new Error(String(e))) }) }, [])
  return d
}

/* ---------- โบนัสอาชีพ ---------- */
export type Bonus = { crop: number; artisan: number; animal: number; speed: number; any: boolean; set: boolean }
export function bonus(d: CalcData, s: SaveData): Bonus {
  const chosen = d.professions.filter((p) => s.skills.professions.includes(p.id))
  const mult = (k: string) => chosen.filter((p) => p.bonus_kind === k).reduce((a, p) => a * (p.bonus_value ?? 1), 1)
  const speed = chosen.filter((p) => p.bonus_kind === 'growth_speed').reduce((a, p) => a + (p.bonus_value ?? 0), 0)
  const b = { crop: mult('crop_price'), artisan: mult('artisan_price'), animal: mult('animal_product_price'), speed }
  return { ...b, any: b.crop !== 1 || b.artisan !== 1 || b.animal !== 1 || speed > 0, set: s.skills.levels.Farming > 0 || s.skills.professions.length > 0 }
}

/* ---------- คุณภาพพืช (สูตรจากหน้า Farming ในวิกิ เก็บใน game_constant) ---------- */
const K = (d: CalcData, key: string) => d.c[key]
/** ราคาเฉลี่ยต่อผล 1 ผล (เฉพาะผลแรก คุณภาพสุ่มได้) เป็นเท่าของราคาปกติ · null = ฐานข้อมูลยังไม่มีสูตร */
export function qualityFactor(d: CalcData, farming: number, fertLevel: number): number | null {
  const need = ['quality_gold_level_coef_x1000', 'quality_gold_level_div', 'quality_gold_fert_coef_x1000', 'quality_gold_fert_level_add', 'quality_gold_fert_div', 'quality_gold_base_x1000',
    'quality_silver_gold_mult', 'quality_silver_cap_x1000', 'quality_iridium_gold_div', 'fertilizer_level_deluxe', 'quality_price_silver_x1000', 'quality_price_gold_x1000', 'quality_price_iridium_x1000']
  if (need.some((k) => K(d, k) == null)) return null
  const gold = (K(d, 'quality_gold_level_coef_x1000') / 1000) * (farming / K(d, 'quality_gold_level_div'))
    + (K(d, 'quality_gold_fert_coef_x1000') / 1000) * fertLevel * ((farming + K(d, 'quality_gold_fert_level_add')) / K(d, 'quality_gold_fert_div'))
    + K(d, 'quality_gold_base_x1000') / 1000
  const silverRaw = Math.min(K(d, 'quality_silver_gold_mult') * gold, K(d, 'quality_silver_cap_x1000') / 1000)
  const deluxe = fertLevel >= K(d, 'fertilizer_level_deluxe')
  const pI = deluxe ? gold / K(d, 'quality_iridium_gold_div') : 0
  const pG = (1 - pI) * gold
  const pS = deluxe ? 1 - pI - pG : (1 - pI - pG) * silverRaw
  const pN = 1 - pI - pG - pS
  return pN + pS * K(d, 'quality_price_silver_x1000') / 1000 + pG * K(d, 'quality_price_gold_x1000') / 1000 + pI * K(d, 'quality_price_iridium_x1000') / 1000
}

/* ---------- แนะนำปลูกสด ---------- */
export type Group = 'flower' | 'once' | 'regrow'
export const groupOf = (c: CropInfo): Group => (c.category === 'Flower' ? 'flower' : c.regrow_days ? 'regrow' : 'once')
/** ปุ๋ยทุกชนิดจาก DB · kind: quality = เพิ่มคุณภาพ, speed = โตเร็วขึ้น, none = ไม่มีผลกับกำไร (เช่น Retaining Soil เมื่อมีสปริงเกลอร์) · price = ราคาเงินถูกสุด (null = ซื้อด้วยเงินไม่ได้) */
export type Fert = { id: string; name_en: string; price: number | null; buy: string | null; img: string | null; kind: 'quality' | 'speed' | 'none'; level: number | null; pct: number | null }
export type FertOpt = { fert: Fert; value: number; harvests: number; lastDay: number; g: number }
export type FreshRow = { crop: CropInfo; group: Group; harvests: number; lastDay: number; plain: number; fert: number | null; best: 'plain' | 'fert'; bestFert: Fert | null; opts: FertOpt[]; g: number }

export function daysLeft(s: SaveData) { return 28 - s.date.day }
/** วันที่ต้องใช้โตเมื่อมีโบนัสโตเร็ว (Agriculturist) — ปัดขึ้นจำนวนวันที่ลดได้ */
export const growDays = (g: number, speed: number) => g - Math.ceil(g * speed)

export function freshPlan(d: CalcData, s: SaveData, tiles: Record<Group, number>, _fertId?: string | null): FreshRow[] {
  const b = bonus(d, s)
  const left = daysLeft(s)
  const lv = s.skills.levels.Farming
  const qPlain = qualityFactor(d, lv, 0)
  const useful = d.fertilizers.filter((f) => f.kind !== 'none')
  const out: FreshRow[] = []
  for (const c of d.crops) {
    if (!c.seasons?.split(',').includes(s.date.season) || c.seed_price == null || qPlain == null || c.seed_id.endsWith('_sapling')) continue
    const grp = groupOf(c)
    const n = tiles[grp]
    const perHarvest = (q: number) => c.sell_price * b.crop * (q + (c.min_harvest - 1))
    const calc = (speed: number, q: number, cost: number) => {
      const g = growDays(c.growth_days, speed)
      if (g > left) return null
      // เก็บซ้ำ: ปลูกครั้งเดียว เก็บหลายรอบ · โตครั้งเดียว: เก็บแล้วปลูกใหม่ได้หลายรอบในฤดู (ค่าเมล็ดทุกรอบ)
      // ปุ๋ยอยู่ในดินทั้งฤดู จึงจ่ายค่าปุ๋ยครั้งเดียวต่อช่อง
      if (c.regrow_days) {
        const harvests = 1 + Math.floor((left - g) / c.regrow_days)
        return { g, harvests, lastDay: s.date.day + g + (harvests - 1) * c.regrow_days, value: Math.round(n * (harvests * perHarvest(q) - c.seed_price! - cost)) }
      }
      const harvests = Math.floor(left / g)
      return { g, harvests, lastDay: s.date.day + harvests * g, value: Math.round(n * (harvests * (perHarvest(q) - c.seed_price!) - cost)) }
    }
    const base = calc(b.speed, qPlain, 0)
    const opts: FertOpt[] = []
    for (const f of useful) {
      const q = f.kind === 'quality' ? qualityFactor(d, lv, f.level!) : qPlain
      if (q == null) continue
      const r = calc(b.speed + (f.kind === 'speed' ? f.pct! / 100 : 0), q, f.price ?? 0)
      if (r) opts.push({ fert: f, ...r })
    }
    opts.sort((x, y) => y.value - x.value)
    if (!base && !opts.length) continue
    const top = opts.find((o) => o.fert.price != null) ?? null   // เลือกปุ๋ยที่ซื้อด้วยเงินได้ (Qi Gem ไม่นับเป็นตัวเลือกหลัก)
    const plain = base?.value ?? -Infinity
    const best = top && top.value > plain ? 'fert' : 'plain'
    const ref = best === 'fert' ? top! : base!
    out.push({ crop: c, group: grp, harvests: ref.harvests, lastDay: ref.lastDay, plain, fert: top?.value ?? null, best, bestFert: top?.fert ?? null, opts, g: ref.g })
  }
  const val = (r: FreshRow) => Math.max(r.plain, r.fert ?? -Infinity)
  return out.sort((a, z) => val(z) - val(a))
}
export const bestValue = (r: FreshRow) => Math.max(r.plain, r.fert ?? -Infinity)

/* ---------- แปรรูป ---------- */
export function ruleFor(d: CalcData, machine: string, item: { id: string; category: string }): Rule | null {
  return d.rules.find((r) => r.machine_id === machine && r.input_item_id === item.id)
    ?? d.rules.find((r) => r.machine_id === machine && !r.input_item_id && r.input_category === item.category) ?? null
}
export type ProcessOpt = { machine: string; rule: Rule; days: number; price: number; perPiece: number; perDay: number }
export function processOptions(d: CalcData, s: SaveData, c: CropInfo): ProcessOpt[] {
  const b = bonus(d, s)
  const fresh = c.sell_price * b.crop
  return ['keg', 'preserves_jar'].flatMap((m) => {
    const r = ruleFor(d, m, c)
    const base = r ? applyFormula(r.price_formula, c.sell_price) : null
    if (!r || base == null || !r.time_minutes) return []
    const days = Math.max(1, Math.round(r.time_minutes / 1440))
    const price = Math.floor(base * b.artisan + 1e-6)
    const perPiece = Math.round((price - fresh * r.input_qty) / r.input_qty)
    return [{ machine: m, rule: r, days, price, perPiece, perDay: Math.round(perPiece / days) }]
  })
}

/* ---------- สัตว์ ---------- */
export type AnimalRow = { a: AnimalInfo; sell: number | null; proc: { name: string; perDay: number; machine: string } | null; payback: number | null; locked: boolean; deluxePct: number }
/** โอกาสได้ผลผลิตพิเศษ เมื่อมิตรภาพและอารมณ์เต็ม · โชคประจำวันเฉลี่ย 0 (สูตรจากหน้า Animals ในวิกิ) */
export function deluxeChance(d: CalcData, a: AnimalInfo): number {
  if (!a.deluxe_id) return 0
  const f = K(d, 'animal_friendship_max'), m = K(d, 'animal_mood_max'), thr = K(d, 'animal_mood_high_threshold'), mod = K(d, 'animal_mood_high_modifier')
  if ([f, m, thr, mod].some((v) => v == null)) return 0
  const score = f + m * (m > thr ? mod : 0)
  const div = a.id === 'duck' ? K(d, 'animal_deluxe_divisor_duck') : a.id === 'rabbit' ? K(d, 'animal_deluxe_divisor_rabbit') : a.deluxe_id.startsWith('large_') && f >= (K(d, 'animal_large_min_friendship') ?? Infinity) ? K(d, 'animal_large_divisor') : null
  return div ? Math.min(1, score / div) : 0
}
export function animalRows(d: CalcData, s: SaveData, kind: 'Coop' | 'Barn'): AnimalRow[] {
  const b = bonus(d, s)
  const levels = s.animal_housing[kind === 'Coop' ? 'coop' : 'barn']
  const top = levels.length ? Math.max(...levels) : 0
  return d.animals.filter((a) => a.building === kind).map((a) => {
    const days = a.produce_days
    const p = deluxeChance(d, a)
    const mix = (base: number | null, lux: number | null) => (base == null ? null : lux == null ? base : (1 - p) * base + p * lux)
    const sellPer = mix(a.produce_price, a.deluxe_price)
    const sell = sellPer == null || !days ? null : Math.round((sellPer * b.animal) / days)
    const procOf = (id: string | null, price: number | null) => {
      const r = id ? d.rules.find((x) => x.input_item_id === id) : undefined
      const pp = r ? applyFormula(r.price_formula, price) : null
      return r && pp != null ? { r, v: Math.floor(pp * b.artisan + 1e-6) / r.input_qty } : null
    }
    const pb = procOf(a.produce_id, a.produce_price), pl = procOf(a.deluxe_id, a.deluxe_price)
    // ผลผลิตพิเศษที่แปรรูปไม่ได้ (เช่น Duck Feather) ขายสดแทน
    const procPer = pb ? mix(pb.v, p ? (pl?.v ?? (a.deluxe_price ?? 0) * b.animal) : null) : null
    const proc = pb && procPer != null && days ? { name: pb.r.output_name, perDay: Math.round(procPer / days), machine: pb.r.machine_id } : null
    const best = Math.max(sell ?? 0, proc?.perDay ?? 0)
    return { a, sell, proc, deluxePct: Math.round(p * 100), locked: a.building_level > top, payback: best > 0 ? Math.ceil(a.price / best) : null }
  }).sort((x, y) => Number(x.locked) - Number(y.locked) || Math.max(y.proc?.perDay ?? 0, y.sell ?? 0) - Math.max(x.proc?.perDay ?? 0, x.sell ?? 0))
}
export function housingCap(d: { c: Record<string, number> }, s: SaveData, k: 'coop' | 'barn'): number | null {
  return s.animal_housing[k].reduce<number | null>((acc, l) => { const c = capacity(d as never, k, l); return acc == null || c == null ? null : acc + c }, 0)
}
export { SEASONS }

/** คำอธิบายสั้นภาษาไทยจากโบนัสในฐานข้อมูล (ไม่มีโบนัส = ใช้คำอธิบายจากวิกิ) */
const KIND_TH: Record<string, string> = { crop_price: 'ราคาพืช', artisan_price: 'ของแปรรูป', animal_product_price: 'ผลผลิตสัตว์', fish_price: 'ราคาปลา',
  metal_bar_price: 'ราคาแท่งโลหะ', gem_price: 'ราคาอัญมณี', syrup_price: 'ราคาน้ำเชื่อม' }
export function profShort(p: Profession): string | null {
  if (p.bonus_kind === 'growth_speed' && p.bonus_value) return `พืชโตเร็วขึ้น ${Math.round(p.bonus_value * 100)}%`
  if (p.bonus_kind && KIND_TH[p.bonus_kind] && p.bonus_value) return `${KIND_TH[p.bonus_kind]} +${Math.round((p.bonus_value - 1) * 100)}%`
  return p.description_en
}
