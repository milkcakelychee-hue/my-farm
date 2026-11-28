import { query } from './data/gamedb'
// 07 · ตรวจรายการงาน (ใช้ร่วมทุกเทมเพลต) — ติ๊กออกได้ เลือกวัน แล้วสร้างงาน
import { useEffect, useState } from 'preact/hooks'
import type { GameDate } from './data/save'
import { updateSave, useSave } from './data/useSave'
import { buildDraft, loadBuildings } from './buildpicker'
import { bundleDraft, loadBundles } from './pickdonate'
import { loadUpgrades, toolDraft, toolLevels } from './picktools'
import type { SaveData } from './data/save'
import { giftDraft, loadNpcs, lovedGifts } from './pickgift'
import { boardTasks } from './board'
import { WhenPicker } from './addtodo'
import { Back, Empty, Label, n, Pic, Primary } from './kit'

export type DraftTask = { key: string; title: string; img?: string | null; sub?: string; main?: boolean; template: string }

/** แตกงานจากอาคารที่เลือก: งานสร้าง 1 งานต่ออาคาร + เก็บวัตถุดิบ (รวมยอด) + เตรียมเงิน */
async function buildTasks(): Promise<DraftTask[]> {
  const all = await loadBuildings()
  const out: DraftTask[] = []
  const mats = new Map<string, { name: string; img: string | null; qty: number }>()
  let gold = 0
  for (const b of all) {
    const q = buildDraft.qty[b.id] ?? 0
    if (!q) continue
    out.push({ key: `b:${b.id}`, title: `สร้าง ${b.name_en}${q > 1 ? ` × ${q}` : ''}`, img: b.image_id, sub: `ไปหา ${b.builder}${b.build_days != null ? ` · ${b.build_days === 0 ? 'ทันที' : `ใช้เวลา ${b.build_days} วัน`}` : ''}`, main: true, template: 'build' })
    gold += (b.cost_gold ?? 0) * q
    for (const m of b.mats) {
      const cur = mats.get(m.item_id) ?? { name: m.name_en, img: m.image_id, qty: 0 }
      cur.qty += m.qty * q
      mats.set(m.item_id, cur)
    }
  }
  if (buildDraft.other) out.push({ key: 'other', title: `สร้าง ${buildDraft.other}`, main: true, template: 'build' })
  for (const [id, m] of mats) out.push({ key: `m:${id}`, title: `เก็บ ${m.name} × ${n(m.qty)}`, img: m.img, template: 'build' })
  if (gold) out.push({ key: 'gold', title: `เตรียมเงิน ${n(gold)}g`, template: 'build' })
  return out
}

async function bundleTasks(): Promise<DraftTask[]> {
  const all = await loadBundles()
  const out: DraftTask[] = []
  for (const k of bundleDraft.picks) {
    const [bid, iid] = k.split(':')
    const b = all.find((x) => x.id === bid), i = b?.items.find((x) => x.item_id === iid)
    if (b && i) out.push({ key: k, title: `ส่ง ${i.name_en}${i.qty > 1 ? ` × ${i.qty}` : ''}`, img: i.image_id, sub: b.name_en + (i.min_quality !== 'normal' ? ` · คุณภาพ ${i.min_quality}` : ''), main: true, template: 'bundle' })
  }
  return out
}

async function toolTasks(_s: SaveData): Promise<DraftTask[]> {
  const tools = toolLevels(await loadUpgrades())
  const out: DraftTask[] = []
  const bars = new Map<string, { name: string; img: string | null; qty: number }>()
  let gold = 0
  for (const [t, i] of Object.entries(toolDraft.picks)) {
    const next = tools.get(t)?.[i]
    if (!next) continue
    out.push({ key: `t:${t}`, title: `อัป ${t} เป็น ${next.level}`, img: null, sub: `ไปหา Clint · ${n(next.gold)}g`, main: true, template: 'tools' })
    gold += next.gold
    if (next.bar_item_id) { const c = bars.get(next.bar_item_id) ?? { name: next.bar_name ?? next.bar_item_id, img: next.bar_img, qty: 0 }; c.qty += next.bar_qty ?? 0; bars.set(next.bar_item_id, c) }
  }
  for (const [id, b] of bars) out.push({ key: `bar:${id}`, title: `เก็บ ${b.name} × ${n(b.qty)}`, img: b.img, template: 'tools' })
  if (gold) out.push({ key: 'gold', title: `เตรียมเงิน ${n(gold)}g`, template: 'tools' })
  return out
}

async function giftTasks(): Promise<DraftTask[]> {
  const [npcs, gifts] = await Promise.all([loadNpcs(), lovedGifts(giftDraft.npc)])
  const who = npcs.find((x) => x.id === giftDraft.npc)?.name_en ?? giftDraft.npc
  return giftDraft.items.map((id) => { const g = gifts.find((x) => x.item_id === id); return { key: `g:${id}`, title: `ให้ ${g?.name_en ?? id} กับ ${who}`, img: g?.image_id ?? null, sub: 'ของขวัญที่ชอบมาก', main: true, template: 'gift' } })
}

export const recipeDraft = { id: '' }     // item id ของอาหารที่จะทำ
async function recipeTasks(): Promise<DraftTask[]> {
  const [r] = await query<{ id: string; name_en: string; image_id: string | null }>(`SELECT r.id, o.name_en, o.image_id FROM recipe r JOIN item o ON o.id = r.output_item_id WHERE r.output_item_id = ? AND r.kind = 'cooking' LIMIT 1`, [recipeDraft.id])
  if (!r) return []
  const ings = await query<{ id: string; name_en: string; image_id: string | null; qty: number }>(`SELECT i.id, i.name_en, i.image_id, ri.qty FROM recipe_ingredient ri JOIN item i ON i.id = ri.item_id WHERE ri.recipe_id = ? ORDER BY ri.rowid`, [r.id])
  return [{ key: 'cook', title: `ทำ ${r.name_en}`, img: r.image_id, sub: 'ทำในครัว', main: true, template: 'cook' },
    ...ings.map((g) => ({ key: `i:${g.id}`, title: `เก็บ ${g.name_en} × ${n(g.qty)}`, img: g.image_id, template: 'cook' }))]
}

export function ReviewTasks({ kind = 'build' }: { kind?: 'build' | 'bundle' | 'tools' | 'gift' | 'board' | 'cook' }) {
  const s = useSave()
  const [tasks, setTasks] = useState<DraftTask[] | null>(null)
  const [off, setOff] = useState<Set<string>>(new Set())
  const [due, setDue] = useState<GameDate | null | undefined>(undefined)
  useEffect(() => { if (s) (kind === 'bundle' ? bundleTasks() : kind === 'tools' ? toolTasks(s) : kind === 'gift' ? giftTasks() : kind === 'board' ? (boardTasks() as Promise<DraftTask[]>) : kind === 'cook' ? recipeTasks() : buildTasks()).then(setTasks, () => setTasks([])) }, [kind, !!s])
  if (!s) return null
  const when = due === undefined ? s.date : due
  const on = (tasks ?? []).filter((t) => !off.has(t.key))
  const toggle = (k: string) => { const x = new Set(off); x.has(k) ? x.delete(k) : x.add(k); setOff(x) }
  const create = () => {
    if (!on.length) return
    const now = new Date().toISOString()
    updateSave((x) => ({ ...x, todos: [...x.todos, ...on.map((t) => ({ id: crypto.randomUUID(), title: t.title, status: 'open' as const, due: when ?? undefined, template: t.template, createdAt: now }))] }))
    buildDraft.qty = {}; buildDraft.other = ''; bundleDraft.picks = []; toolDraft.picks = {}; giftDraft.npc = ''; giftDraft.items = []
    location.hash = '#/0'
  }
  const row = (t: DraftTask) => (
    <label style={{ minHeight: t.main ? 64 : 56, display: 'flex', alignItems: 'center', gap: 12, borderBottom: '1px solid var(--line)', opacity: off.has(t.key) ? 0.45 : 1 }}>
      <input type="checkbox" checked={!off.has(t.key)} onChange={() => toggle(t.key)} style={{ width: 18, height: 18, accentColor: 'var(--ink)', margin: 0, flexShrink: 0 }} />
      {t.img !== undefined && <Pic id={t.img} size={t.main ? 40 : 32} r={t.main ? 9 : 7} />}
      <span style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
        <span style={{ fontSize: 15, fontWeight: t.main ? 700 : 600 }}>{t.title}</span>
        {t.sub && <span style={{ fontSize: 12, color: 'var(--mute)' }}>{t.sub}</span>}
      </span>
    </label>
  )
  const main = (tasks ?? []).filter((t) => t.main), rest = (tasks ?? []).filter((t) => !t.main)
  return (
    <div style={{ minHeight: '100%', display: 'flex', flexDirection: 'column' }}>
      <div style={{ padding: '52px 16px 0', display: 'flex', flexDirection: 'column', gap: 4 }}>
        <Back title="ตรวจรายการงาน" />
        <span style={{ fontSize: 13, color: 'var(--soft)', paddingLeft: 52 }}>แตะเพื่อเอางานที่ไม่ต้องการออก</span>
      </div>
      <div style={{ flex: 1, padding: '14px 16px 16px', display: 'flex', flexDirection: 'column', gap: 18 }}>
        {tasks == null ? <Empty>กำลังโหลด…</Empty> : tasks.length === 0 ? <Empty>ยังไม่ได้เลือกอะไร · ย้อนกลับไปเลือกก่อน</Empty> : <>
          <div style={{ display: 'flex', flexDirection: 'column' }}><Label>{kind === 'board' ? 'ภารกิจ' : kind === 'bundle' ? `ของที่จะส่ง · ${main.length} ชิ้น` : kind === 'gift' ? `ของขวัญ · ${main.length} ชิ้น` : 'งานหลัก'}</Label>{main.map(row)}</div>
          {rest.length > 0 && <div style={{ display: 'flex', flexDirection: 'column' }}><Label>เก็บวัตถุดิบ · {rest.length} งาน</Label>{rest.map(row)}</div>}
          <WhenPicker value={when} onChange={setDue} today={s.date} />
        </>}
      </div>
      <div style={{ position: 'sticky', bottom: 0, background: '#FFF', padding: '12px 16px 16px', borderTop: '1px solid var(--line)', display: 'flex', flexDirection: 'column', gap: 10 }}>
        <span style={{ fontSize: 13, color: 'var(--soft)' }}>จะสร้าง {on.length} งาน</span>
        <Primary onClick={create} style={{ opacity: on.length ? 1 : 0.4 }}>สร้างงาน</Primary>
      </div>
    </div>
  )
}
