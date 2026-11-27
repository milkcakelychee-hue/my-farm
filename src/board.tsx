// 12 / 12b / 13 / 14 · บอร์ดภารกิจ — Help Wanted (ใครสั่ง + ของที่ต้องส่ง) และ Special Order (เลือกจากรายการ)
import { useEffect, useState } from 'preact/hooks'
import { query } from './data/gamedb'
import { Back, Empty, n, NA, Pic, Primary, Seg, SEASON_TH, Sheet, Stepper, Sve } from './kit'
import { loadNpcs } from './pickgift'

type Item = { id: string; name_en: string; name_th: string | null; image_id: string | null; category: string | null; pack: string }
type SO = { id: string; name_en: string; npc_id: string | null; npc_name: string | null; image_id: string | null; days: number | null; repeatable: number; prerequisite_en: string | null; objective_en: string | null }
type SOT = { order_id: string; seq: number; label_en: string; qty: number | null; one_of: number; season: string | null; image_id: string | null }

let itemCache: Promise<Item[]> | null = null
const loadItems = () => (itemCache ??= query<Item>(`SELECT id, name_en, name_th, image_id, category, content_pack AS pack FROM item WHERE category IS NULL OR category <> 'Furniture' ORDER BY name_en`))
let soCache: Promise<{ orders: SO[]; targets: SOT[] }> | null = null
export const loadSpecialOrders = () => (soCache ??= Promise.all([
  query<SO>(`SELECT o.id, o.name_en, o.requester_npc_id AS npc_id, p.name_en AS npc_name, p.image_id, o.days, o.repeatable, o.prerequisite_en, o.objective_en
    FROM special_order o LEFT JOIN npc p ON p.id = o.requester_npc_id ORDER BY o.sort`),
  query<SOT>(`SELECT t.order_id, t.seq, COALESCE(m.name_en, t.label_en) AS label_en, t.qty, t.one_of, t.season, COALESCE(i.image_id, m.image_id) AS image_id
    FROM special_order_target t LEFT JOIN item i ON i.id = t.item_id LEFT JOIN monster m ON m.id = t.monster_id ORDER BY t.order_id, t.seq`),
]).then(([orders, targets]) => ({ orders, targets })))

const CATS: { label: string; cats: string[] | null }[] = [
  { label: 'ทั้งหมด', cats: null },
  { label: 'พืช', cats: ['Fruit', 'Vegetable', 'Flower'] },
  { label: 'ปลา', cats: ['Fish'] },
  { label: 'ของป่า', cats: ['Forage', 'Mushroom'] },
  { label: 'แร่', cats: ['Mineral', 'Gem', 'Resource'] },
  { label: 'อาหาร', cats: ['Cooking', 'Food', 'Food (drink)', 'Artisan Goods'] },
]
// รูปจากเกมแทนแต่ละหมวด (ชั่วคราว รอ Blue เลือก)
const CAT_IMG = ['img_mixed_seeds', 'img_pumpkin', 'img_catfish', 'img_leek', 'img_amethyst', 'img_pumpkin_pie']

export const boardDraft = { kind: 'hw' as 'hw' | 'so', npc: '', item: '', qty: 1, so: '', choice: 0 }

function Search({ value, onInput, ph }: { value: string; onInput: (v: string) => void; ph: string }) {
  return (
    <label style={{ height: 44, borderRadius: 12, background: 'var(--fill)', display: 'flex', alignItems: 'center', gap: 8, padding: '0 12px', flexShrink: 0 }}>
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--mute)" stroke-width="2" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="M20 20l-4-4" /></svg>
      <span class="sr">{ph}</span>
      <input value={value} onInput={(e) => onInput((e.target as HTMLInputElement).value)} placeholder={ph} style={{ flex: 1, border: 0, outline: 'none', background: 'transparent', fontSize: 15 }} />
    </label>
  )
}

/** 14 · เลือกของที่ต้องส่ง (ไอเท็มหรือปลา) */
function PickItem({ onPick, onClose }: { onPick: (id: string) => void; onClose: () => void }) {
  const [all, setAll] = useState<Item[] | null>(null)
  const [q, setQ] = useState('')
  const [cat, setCat] = useState(0)
  useEffect(() => { loadItems().then(setAll, () => setAll([])) }, [])
  const cs = CATS[cat].cats
  const list = (all ?? []).filter((i) => (!cs || cs.includes(i.category ?? '')) && i.name_en.toLowerCase().includes(q.trim().toLowerCase())).slice(0, 80)
  return (
    <Sheet title="เลือกของที่ต้องส่ง" onClose={onClose}>
      <Search value={q} onInput={setQ} ph="ค้นหาไอเท็มหรือปลา" />
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, minmax(0,1fr))', gap: 6 }}>
        {CATS.map((c, i) => (
          <button aria-pressed={i === cat} onClick={() => setCat(i)} style={{ minHeight: 64, borderRadius: 12, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 4, padding: '6px 2px', background: i === cat ? 'var(--ink)' : '#FFF', color: i === cat ? '#FFF' : 'var(--ink)', border: i === cat ? 0 : '1px solid var(--line2)' }}>
            <Pic id={CAT_IMG[i]} size={26} r={6} frame={false} />
            <span style={{ fontSize: 11, fontWeight: 600 }}>{c.label}</span>
          </button>
        ))}
      </div>
      <div style={{ display: 'flex', flexDirection: 'column' }}>
        {all == null ? <Empty>กำลังโหลด…</Empty> : list.length === 0 ? <Empty>ไม่พบ</Empty> : list.map((i) => (
          <button onClick={() => onPick(i.id)} style={{ minHeight: 56, display: 'flex', alignItems: 'center', gap: 12, border: 0, borderBottom: '1px solid var(--line)', background: '#FFF', textAlign: 'left', padding: 0 }}>
            <Pic id={i.image_id} size={36} r={8} />
            <span style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
              <span style={{ fontSize: 15, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6 }}>{i.name_en}{i.pack === 'sve' && <Sve />}</span>
              <span style={{ fontSize: 12, color: 'var(--mute)' }}>{i.name_th || 'ชื่อไทย'}</span>
            </span>
          </button>
        ))}
      </div>
    </Sheet>
  )
}

/** 13 · เลือกคนสั่ง (ตาราง NPC แบบเดียวกับหน้าให้ของขวัญ) */
function PickNpc({ onPick, onClose }: { onPick: (id: string) => void; onClose: () => void }) {
  const [all, setAll] = useState<Awaited<ReturnType<typeof loadNpcs>> | null>(null)
  const [q, setQ] = useState('')
  useEffect(() => { loadNpcs().then(setAll, () => setAll([])) }, [])
  const list = (all ?? []).filter((x) => x.name_en.toLowerCase().includes(q.trim().toLowerCase()))
  return (
    <Sheet title="ใครสั่ง" onClose={onClose}>
      <Search value={q} onInput={setQ} ph="ค้นหา NPC" />
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0,1fr))', gap: 8 }}>
        {list.map((x) => (
          <button onClick={() => onPick(x.id)} style={{ position: 'relative', minHeight: 84, borderRadius: 14, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 6, padding: '6px 2px', background: '#FFF', border: '1px solid var(--line2)' }}>
            <Pic id={x.image_id} size={40} r={9} frame={false} />
            <span style={{ fontSize: 12, fontWeight: 600, maxWidth: '100%', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{x.name_en}</span>
            {x.pack === 'sve' && <span style={{ position: 'absolute', top: 4, right: 4 }}><Sve small /></span>}
          </button>
        ))}
      </div>
    </Sheet>
  )
}

export function Board() {
  const [kind, setKind] = useState(boardDraft.kind)
  const [npc, setNpc] = useState(boardDraft.npc)
  const [item, setItem] = useState(boardDraft.item)
  const [qty, setQty] = useState(boardDraft.qty)
  const [so, setSo] = useState(boardDraft.so)
  const [choice, setChoice] = useState(boardDraft.choice)
  const [sheet, setSheet] = useState<'npc' | 'item' | null>(null)
  const [npcs, setNpcs] = useState<Awaited<ReturnType<typeof loadNpcs>>>([])
  const [items, setItems] = useState<Item[]>([])
  const [sos, setSos] = useState<{ orders: SO[]; targets: SOT[] } | null>(null)
  const [q, setQ] = useState('')
  useEffect(() => { loadNpcs().then(setNpcs, () => {}); loadItems().then(setItems, () => {}); loadSpecialOrders().then(setSos, () => setSos({ orders: [], targets: [] })) }, [])
  const who = npcs.find((x) => x.id === npc), what = items.find((x) => x.id === item)
  const ok = kind === 'hw' ? !!(npc && item) : !!so
  const next = () => { Object.assign(boardDraft, { kind, npc, item, qty, so, choice }); location.hash = '#/0/add/board/review' }
  const box = (on: boolean) => ({ minHeight: 132, borderRadius: 16, background: '#FFF', display: 'flex', flexDirection: 'column' as const, alignItems: 'center', justifyContent: 'center', gap: 8, padding: 12, border: on ? '1.5px solid var(--ink)' : '1.5px dashed var(--slot)' })
  const plus = <span style={{ width: 48, height: 48, borderRadius: 24, background: 'var(--fill)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg></span>
  const orders = (sos?.orders ?? []).filter((o) => `${o.name_en} ${o.npc_name ?? ''}`.toLowerCase().includes(q.trim().toLowerCase()))
  const selSo = sos?.orders.find((o) => o.id === so)
  const selT = sos?.targets.filter((t) => t.order_id === so) ?? []
  return (
    <div style={{ minHeight: '100%', display: 'flex', flexDirection: 'column' }}>
      <div style={{ padding: '52px 16px 0', display: 'flex', flexDirection: 'column', gap: 14 }}>
        <Back title="บอร์ดภารกิจ" />
        <Seg items={[{ v: 'hw', label: 'Help Wanted' }, { v: 'so', label: 'Special Order' }]} value={kind} onChange={(v) => setKind(v as 'hw' | 'so')} />
        {kind === 'so' && <Search value={q} onInput={setQ} ph="ค้นหาชื่อภารกิจหรือคนสั่ง" />}
      </div>
      <div style={{ flex: 1, padding: '16px 16px 16px', display: 'flex', flexDirection: 'column', gap: 16 }}>
        {kind === 'hw' ? <>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0,1fr))', gap: 10 }}>
            <button onClick={() => setSheet('npc')} style={box(!!who)}>
              <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--mute)' }}>ใครสั่ง</span>
              {who ? <><Pic id={who.image_id} size={48} r={10} /><span style={{ fontSize: 15, fontWeight: 700 }}>{who.name_en}</span></> : <>{plus}<span style={{ fontSize: 14, fontWeight: 600, color: 'var(--soft)' }}>แตะเพื่อเลือก</span></>}
            </button>
            <button onClick={() => setSheet('item')} style={box(!!what)}>
              <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--mute)' }}>ของที่ต้องส่ง</span>
              {what ? <><Pic id={what.image_id} size={48} r={10} /><span style={{ fontSize: 15, fontWeight: 700, textAlign: 'center' }}>{what.name_en}</span></> : <>{plus}<span style={{ fontSize: 14, fontWeight: 600, color: 'var(--soft)' }}>ไอเท็มหรือปลา</span></>}
            </button>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', minHeight: 48, borderTop: '1px solid var(--line)', paddingTop: 6 }}>
            <span style={{ fontSize: 15, fontWeight: 600 }}>จำนวน</span>
            <Stepper label="จำนวน" value={qty} min={1} onChange={setQty} />
          </div>
        </> : sos == null ? <Empty>กำลังโหลด…</Empty> : orders.length === 0 ? <Empty>ไม่พบ</Empty> : (
          <div style={{ display: 'flex', flexDirection: 'column', marginTop: -10 }}>
            {orders.map((o) => {
              const on = o.id === so
              return (
                <>
                <button aria-pressed={on} onClick={() => { setSo(on ? '' : o.id); setChoice(0) }} style={{ minHeight: 76, display: 'flex', alignItems: 'center', gap: 12, textAlign: 'left', background: '#FFF', border: 0, borderBottom: '1px solid var(--line)', padding: on ? '8px 0 8px 10px' : '8px 0', boxShadow: on ? 'inset 3px 0 0 var(--accent)' : 'none' }}>
                  <Pic id={o.image_id} size={44} r={10} />
                  <span style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 2 }}>
                    <span style={{ fontSize: 15, fontWeight: 700 }}>{o.name_en}</span>
                    <span style={{ fontSize: 12, color: 'var(--mute)' }}>{o.npc_name ?? NA}</span>
                    <span style={{ display: 'flex', gap: 4, marginTop: 4 }}>
                      <span style={{ height: 22, padding: '0 7px', borderRadius: 6, background: 'var(--fill)', fontSize: 11, fontWeight: 600, display: 'flex', alignItems: 'center' }}>{o.days == null ? NA : `${o.days} วัน`}</span>
                      {o.repeatable ? <span style={{ height: 22, padding: '0 7px', borderRadius: 6, background: 'var(--fill)', fontSize: 11, fontWeight: 600, display: 'flex', alignItems: 'center' }}>ทำซ้ำได้</span> : null}
                    </span>
                  </span>
                  {on && <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--accent)" stroke-width="2.6" aria-hidden="true"><path d="M5 12l5 5 9-10" /></svg>}
                </button>
                {on && selT.some((t) => t.one_of) && (() => {
                  const opts = selT.filter((t) => t.one_of)
                  const seasons = [...new Set(opts.map((t) => t.season ?? ''))]
                  return (
                    <div style={{ background: 'var(--fill2)', borderRadius: 14, padding: 12, margin: '8px 0', display: 'flex', flexDirection: 'column', gap: 10 }}>
                      <span style={{ fontSize: 13, fontWeight: 700 }}>เลือก 1 อย่างที่จะส่ง</span>
                      {seasons.map((se) => (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                          {se && <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--mute)' }}>{SEASON_TH[se]}</span>}
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                            {opts.filter((t) => (t.season ?? '') === se).map((t) => {
                              const c = t.seq === choice
                              return <button aria-pressed={c} onClick={() => setChoice(c ? 0 : t.seq)} style={{ minHeight: 36, padding: '0 10px 0 4px', borderRadius: 10, display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, fontWeight: 600, background: '#FFF', border: c ? '1.5px solid var(--accent)' : '1px solid var(--line2)' }}>
                                {t.image_id ? <Pic id={t.image_id} size={26} r={6} frame={false} /> : <span style={{ width: 4 }} />}{t.label_en} ×{t.qty == null ? '?' : n(t.qty)}
                              </button>
                            })}
                          </div>
                        </div>
                      ))}
                    </div>
                  )
                })()}
                </>
              )
            })}
          </div>
        )}
      </div>
      <div style={{ position: 'sticky', bottom: 0, background: '#FFF', padding: '12px 16px 16px', borderTop: '1px solid var(--line)', display: 'flex', flexDirection: 'column', gap: 8 }}>
        {kind === 'so' && selSo && (
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 4, fontSize: 13, color: 'var(--soft)' }}>
            <span>{selSo.name_en} · {selT.some((t) => t.one_of) ? (choice ? 'จะส่ง:' : 'ยังไม่ได้เลือกของ') : 'ต้องส่ง:'}</span>
            {selT.filter((t) => !t.one_of || t.seq === choice).slice(0, 6).map((t) => <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }} title={t.label_en}>{t.image_id ? <Pic id={t.image_id} size={18} r={4} alt={t.label_en} /> : <b style={{ color: 'var(--ink)' }}>{t.label_en}</b>}×{t.qty == null ? '?' : n(t.qty)}</span>)}
            {selT.filter((t) => !t.one_of || t.seq === choice).length > 6 && <span>…</span>}
          </div>
        )}
        <Primary onClick={ok ? next : undefined} style={{ opacity: ok ? 1 : 0.4 }}>ถัดไป: ตรวจรายการงาน</Primary>
      </div>
      {sheet === 'npc' && <PickNpc onClose={() => setSheet(null)} onPick={(id) => { setNpc(id); setSheet(null) }} />}
      {sheet === 'item' && <PickItem onClose={() => setSheet(null)} onPick={(id) => { setItem(id); setSheet(null) }} />}
    </div>
  )
}

/** งานที่แตกจากบอร์ด (ใช้ในหน้าตรวจรายการงาน) */
export async function boardTasks() {
  if (boardDraft.kind === 'hw') {
    const [npcs, items] = await Promise.all([loadNpcs(), loadItems()])
    const w = npcs.find((x) => x.id === boardDraft.npc), it = items.find((x) => x.id === boardDraft.item)
    return [{ key: 'hw', title: `ส่ง ${it?.name_en ?? boardDraft.item}${boardDraft.qty > 1 ? ` × ${boardDraft.qty}` : ''} ให้ ${w?.name_en ?? boardDraft.npc}`, img: it?.image_id ?? null, sub: 'Help Wanted', main: true, template: 'board' }]
  }
  const { orders, targets } = await loadSpecialOrders()
  const o = orders.find((x) => x.id === boardDraft.so)
  if (!o) return []
  const ts = targets.filter((t) => t.order_id === o.id)
  const out = [{ key: 'so', title: `Special Order: ${o.name_en}`, img: o.image_id, sub: `${o.npc_name ?? ''}${o.days != null ? ` · ภายใน ${o.days} วัน` : ''}`, main: true, template: 'board' }]
  for (const t of ts.filter((x) => !x.one_of || x.seq === boardDraft.choice)) out.push({ key: `t:${t.seq}`, title: `เก็บ ${t.label_en}${t.qty ? ` × ${n(t.qty)}` : ''}`, img: t.image_id, sub: '', main: false, template: 'board' })
  return out
}
