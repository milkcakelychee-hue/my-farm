// ชิ้นส่วนกลางของดีไซน์ใหม่ (รีดีไซน์ 2026-11) — หน้าที่ทำใหม่ใช้ไฟล์นี้ ไม่ใช้ ui.tsx เดิม
import type { ComponentChildren, JSX } from 'preact'
import { useEffect, useState } from 'preact/hooks'
import { createPortal } from 'preact/compat'
import { icon } from './data/icons'

type S = JSX.CSSProperties
const BASE = import.meta.env.BASE_URL
export const NA = 'ยังไม่มีข้อมูล'
export const n = (v: number) => v.toLocaleString('en-US')
export const SEASON_TH: Record<string, string> = { Spring: 'ใบไม้ผลิ', Summer: 'ร้อน', Fall: 'ใบไม้ร่วง', Winter: 'หนาว' }
/** ไอคอนฤดูจากเกม (ใช้แทนคำว่าฤดูในรายละเอียดย่อย) */
export const SIcon = ({ s, size = 18 }: { s: string; size?: number }) => (
  <span role="img" aria-label={SEASON_TH[s] ?? s} style={{ display: 'inline-flex', verticalAlign: 'middle' }}><Pic id={`img_season_${s.toLowerCase()}`} size={size} r={4} frame={false} alt="" /></span>
)
/** ป้ายแท็บฤดู: ไอคอน + ชื่อ */
export const seasonTab = (s: string) => <span style={{ display: 'inline-flex', flexDirection: 'column', alignItems: 'center', gap: 2, fontSize: 12, lineHeight: 1.1 }}><Pic id={`img_season_${s.toLowerCase()}`} size={20} r={4} frame={false} alt="" />{SEASON_TH[s]}</span>

/** รูปจากเกม (image.id) ถ้ายังไม่มีรูปเป็นกรอบเส้นประ */
export function Pic({ id, size = 40, r = 9, alt = '', frame = true }: { id?: string | null; size?: number; r?: number; alt?: string; frame?: boolean }) {
  const f = icon(id)
  const box: S = { width: size, height: size, borderRadius: r, flexShrink: 0, boxSizing: 'border-box' }
  if (!f) return <span aria-hidden="true" style={{ ...box, border: '1.5px dashed var(--slot)', display: 'inline-block' }} />
  if (!frame) return <img src={`${BASE}img/${f}`} alt={alt} width={size} height={size} style={{ objectFit: 'contain', imageRendering: 'pixelated', flexShrink: 0 }} />
  const inner = Math.round(size * 0.78)
  return (
    <span style={{ ...box, border: '1px solid var(--line2)', background: '#FFF', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
      <img src={`${BASE}img/${f}`} alt={alt} width={inner} height={inner} style={{ objectFit: 'contain', imageRendering: 'pixelated' }} />
    </span>
  )
}

export const Sve = ({ small }: { small?: boolean }) => (
  <span style={{ padding: small ? '1px 5px' : '2px 7px', borderRadius: small ? 5 : 6, background: 'var(--sve)', color: '#FFF', fontSize: small ? 9 : 10, fontWeight: 700, letterSpacing: '.04em', lineHeight: 1.5, flexShrink: 0 }}>SVE</span>
)

/** ชื่อ 2 บรรทัด: อังกฤษหนา + ไทยจาง (ไม่มีชื่อไทย = "ชื่อไทย") */
export function Name({ en, th, sve, size = 15, extra }: { en: string; th?: string | null; sve?: boolean; size?: number; extra?: string }) {
  return (
    <span style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
      <span style={{ fontSize: size, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6 }}>{en}{sve && <Sve />}</span>
      <span style={{ fontSize: 12, color: 'var(--mute)' }}>{th || 'ชื่อไทย'}{extra ? ` · ${extra}` : ''}</span>
    </span>
  )
}

export const Label = ({ children, right }: { children: ComponentChildren; right?: ComponentChildren }) => (
  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', minHeight: 28 }}>
    <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--mute)', letterSpacing: '.06em' }}>{children}</span>{right}
  </div>
)

export const H2 = ({ children, right }: { children: ComponentChildren; right?: ComponentChildren }) => (
  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingBottom: 6 }}>
    <h2 style={{ fontSize: 18, fontWeight: 700 }}>{children}</h2>{right}
  </div>
)

export const Page = ({ children, pad = '56px 16px 24px', gap = 18 }: { children: ComponentChildren; pad?: string; gap?: number }) => (
  <div style={{ padding: pad, display: 'flex', flexDirection: 'column', gap }}>{children}</div>
)

/* ประวัติการเปิดหน้าในแอป: ย้อนกลับไปหน้าที่มาจริง ไม่ใช่หน้าแม่เสมอ */
const navStack: string[] = [location.hash || '#/0']
window.addEventListener('hashchange', () => {
  const h = location.hash || '#/0'
  if (navStack.length > 1 && navStack[navStack.length - 2] === h) navStack.pop()
  else if (navStack[navStack.length - 1] !== h) navStack.push(h)
})
/** ย้อนไปหน้าก่อนหน้า ถ้าเปิดแอปมาที่หน้านี้ตรง ๆ ให้ไปหน้าแม่ */
export function navBack(fallback?: string) {
  if (navStack.length > 1) { history.back(); return }
  const parts = (location.hash || '#/0').split('/')
  const to = fallback ?? (parts.length > 2 ? parts.slice(0, -1).join('/') : '#/0')
  navStack[0] = to
  location.replace(to)
}
export function Back({ title, right, onBack }: { title: string; right?: ComponentChildren; onBack?: () => void }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
      <button aria-label="ย้อนกลับ" onClick={onBack ?? (() => navBack())} style={{ width: 44, height: 44, border: 0, borderRadius: 12, background: 'var(--fill)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><path d="M15 6l-6 6 6 6" /></svg>
      </button>
      <h1 style={{ fontSize: 22, fontWeight: 700, letterSpacing: '-.02em', flex: 1 }}>{title}</h1>{right}
    </div>
  )
}

/** ปุ่มสลับแบบแบ่งช่อง */
export function Seg<T extends string | number>({ items, value, onChange, h = 40 }: { items: { v: T; label: ComponentChildren }[]; value: T; onChange: (v: T) => void; h?: number }) {
  return (
    <div role="tablist" style={{ display: 'grid', gridTemplateColumns: `repeat(${items.length}, minmax(0,1fr))`, gap: 4, padding: 4, background: 'var(--fill)', borderRadius: 12 }}>
      {items.map((it) => {
        const on = it.v === value
        return <button role="tab" aria-selected={on} onClick={() => onChange(it.v)} style={{ height: h, border: 0, borderRadius: 9, fontSize: 14, fontWeight: on ? 700 : 600, color: on ? 'var(--ink)' : 'var(--soft)', background: on ? '#FFF' : 'transparent', boxShadow: on ? '0 1px 3px rgba(0,0,0,.08)' : 'none' }}>{it.label}</button>
      })}
    </div>
  )
}

/** ตัวนับ: − ช่องพิมพ์ + (เล็ก) */
export function Stepper({ value, onChange, min = 0, max, label }: { value: number; onChange: (v: number) => void; min?: number; max?: number; label: string }) {
  const clamp = (v: number) => Math.max(min, max == null ? v : Math.min(max, v))
  const b: S = { width: 32, height: 32, border: 0, background: 'transparent', fontSize: 17, fontWeight: 600 }
  return (
    <div style={{ height: 34, borderRadius: 9, border: '1px solid var(--line2)', display: 'flex', alignItems: 'center', flexShrink: 0 }}>
      <button aria-label={`ลด${label}`} style={b} onClick={() => onChange(clamp(value - 1))}>−</button>
      <input aria-label={label} inputMode="numeric" value={String(value)} onInput={(e) => { const v = parseInt((e.target as HTMLInputElement).value.replace(/\D/g, '') || '0'); onChange(clamp(v)) }}
        style={{ width: 36, border: 0, outline: 'none', background: 'transparent', textAlign: 'center', fontSize: 15, fontWeight: 700, padding: 0 }} />
      <button aria-label={`เพิ่ม${label}`} style={b} onClick={() => onChange(clamp(value + 1))}>+</button>
    </div>
  )
}

export const Primary = ({ children, onClick, style }: { children: ComponentChildren; onClick?: () => void; style?: S }) => (
  <button onClick={onClick} style={{ height: 54, border: 0, borderRadius: 14, background: 'var(--accent)', color: '#FFF', fontSize: 16, fontWeight: 700, ...style }}>{children}</button>
)

export const Chev = () => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#BDBDBD" stroke-width="2" aria-hidden="true"><path d="M9 6l6 6-6 6" /></svg>

export function Empty({ children }: { children: ComponentChildren }) {
  return <div style={{ padding: '14px 0', fontSize: 14, color: 'var(--mute)' }}>{children}</div>
}

/* ---------- แถบแท็บล่าง ---------- */
const TAB_ICONS = [
  'M12 3v2M12 19v2M4.2 4.2l1.4 1.4M18.4 18.4l1.4 1.4M3 12h2M19 12h2M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4M12 8a4 4 0 100 8 4 4 0 000-8z',
  'M4 5a2 2 0 012-2h13v16H6a2 2 0 00-2 2zM4 19V5M8 7h7',
  'M3 11l9-7 9 7M5 10v10h14V10M10 20v-6h4v6',
  'M6 3h12v18H6zM9 7h6M9 12h1M14 12h1M9 16h1M14 16h1',
  'M5 12h.01M12 12h.01M19 12h.01',
]
export const TAB_LABELS = ['วันนี้', 'Wiki', 'My Farm', 'คำนวณ', 'เพิ่มเติม']
export function BottomNav({ tab, onTab }: { tab: number; onTab: (i: number) => void }) {
  return (
    <nav style={{ flex: 'none', display: 'grid', gridTemplateColumns: 'repeat(5, minmax(0,1fr))', paddingTop: 8, paddingBottom: 'calc(env(safe-area-inset-bottom, 0px) + 8px)', borderTop: '1px solid var(--line)', background: '#FFF' }}>
      {TAB_LABELS.map((label, i) => {
        const on = i === tab
        return (
          <button aria-current={on ? 'page' : undefined} onClick={() => onTab(i)} style={{ minHeight: 48, border: 0, background: 'none', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4, fontSize: 12, fontWeight: on ? 700 : 500, color: on ? 'var(--ink)' : 'var(--mute)' }}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke={on ? 'var(--accent)' : 'var(--mute)'} stroke-width={i === 4 ? 3.5 : 2} stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d={TAB_ICONS[i]} /></svg>
            {label}
          </button>
        )
      })}
    </nav>
  )
}

/** แผ่นเลื่อนขึ้นจากด้านล่าง */
export function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: ComponentChildren }) {
  // คีย์บอร์ด iPhone เปิด: ยกแผ่นขึ้นพ้นคีย์บอร์ด ปุ่มล่างสุดจะได้กดได้
  const [kb, setKb] = useState(0)
  useEffect(() => {
    const vv = window.visualViewport
    if (!vv) return
    const f = () => setKb(Math.max(0, window.innerHeight - vv.height - vv.offsetTop))
    f(); vv.addEventListener('resize', f); vv.addEventListener('scroll', f)
    return () => { vv.removeEventListener('resize', f); vv.removeEventListener('scroll', f) }
  }, [])
  // วางที่ body (ไม่อยู่ใน main ที่เลื่อนได้) — บน iPhone แผ่นจึงอยู่เหนือเมนูล่าง และเลื่อนเนื้อหาในแผ่นได้
  return createPortal(
    <div role="dialog" aria-modal="true" aria-label={title} onClick={onClose} style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: kb, zIndex: 40, background: 'rgba(0,0,0,.45)', display: 'flex', flexDirection: 'column', justifyContent: 'flex-end' }}>
      <div onClick={(e) => e.stopPropagation()} style={{ background: '#FFF', borderRadius: '24px 24px 0 0', padding: '10px 16px calc(env(safe-area-inset-bottom, 0px) + 24px)', display: 'flex', flexDirection: 'column', gap: 16, maxHeight: '92%', overflowY: 'auto', overscrollBehavior: 'contain', touchAction: 'pan-y', WebkitOverflowScrolling: 'touch' }}>
        <div style={{ width: 40, height: 5, borderRadius: 3, background: '#DDD', alignSelf: 'center' }} />
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h1 style={{ fontSize: 22, fontWeight: 700, letterSpacing: '-.02em' }}>{title}</h1>
          <button aria-label="ปิด" onClick={onClose} style={{ width: 44, height: 44, border: 0, borderRadius: 12, background: 'var(--fill)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
          </button>
        </div>
        {children}
      </div>
    </div>,
    document.body,
  )
}

/* ---------- ไอคอนของสถานที่/แหล่งที่หาได้ (จับคู่ชื่อกับรูปในฐานข้อมูล) ---------- */
import { query as _q } from './data/gamedb'
let placeMap: Promise<Map<string, string>> | null = null
export const loadPlaceIcons = () => (placeMap ??= Promise.all(['place_icon', 'item', 'monster', 'location', 'building', 'npc'].map((t) =>
  _q<{ n: string; img: string }>(`SELECT name_en AS n, image_id AS img FROM ${t} WHERE image_id IN (SELECT id FROM image WHERE status = 'downloaded')`).catch(() => []))).then((rs) => {
  const m = new Map<string, string>()
  for (const r of rs.flat()) if (!m.has(r.n.toLowerCase())) m.set(r.n.toLowerCase(), r.img)
  return m
}))
// ชื่อที่ไม่ตรงกับชื่อในฐานข้อมูล แต่มีรูปที่ใช้แทนได้ (รูปชุดเดียวกับทายล์สถานที่ในหน้าปลา)
const PLACE_ALIAS: [RegExp, string][] = [
  [/desert|oasis/i, 'img_warp_totem_desert'],
  [/ginger island/i, 'img_ginger_island'],
  [/slime/i, 'img_slimes'],
  [/treasure chest/i, 'img_treasure_chest'],
  [/monster/i, 'img_skill_combat'],
]
export function placeIcon(m: Map<string, string>, name: string): string | null {
  const k = name.toLowerCase().replace(/\s*\([^)]*\)\s*/g, ' ').replace(/^the\s+/, '').trim()
  for (const v of [k, k.replace(/s$/, ''), k.replace(/ node$/, ''), 'the ' + k, k.replace(/^dangerous /, '').replace(/"/g, '')]) if (m.has(v)) return m.get(v)!
  const pond = k.match(/^(.+?) fish ponds?$/)
  if (pond) { const f = pond[1].split(/ or /)[0]; if (m.has(f)) return m.get(f)! }
  return PLACE_ALIAS.find(([re]) => re.test(name))?.[1] ?? null
}

/** แถบบันทึกด้านล่าง — โผล่เมื่อมีการแก้ไขที่ยังไม่บันทึก แล้วขึ้น "บันทึกแล้ว ✓" สักครู่ */
export function SaveBar({ dirty, onSave, inline }: { dirty: boolean; onSave: () => void; inline?: boolean }) {
  const [ok, setOk] = useState(false)
  if (!dirty && !ok) return null
  return (
    <div style={inline ? { padding: '6px 0 0', display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 8 } : { position: 'sticky', bottom: 0, zIndex: 6, background: '#FFF', padding: '10px 16px 12px', borderTop: '1px solid var(--line)', display: 'flex', alignItems: 'center', gap: 12 }}>
      {ok && !dirty ? <span style={{ flex: 1, height: inline ? 32 : 48, fontSize: inline ? 13 : 15, display: 'flex', alignItems: 'center', justifyContent: inline ? 'flex-end' : 'center', gap: 6, fontWeight: 700, color: 'var(--good)' }}>บันทึกแล้ว ✓</span> : <>
        <span style={{ flex: inline ? undefined : 1, fontSize: 12, color: 'var(--soft)' }}>{inline ? 'ยังไม่บันทึก' : 'มีการแก้ไขที่ยังไม่บันทึก'}</span>
        <Primary onClick={() => { onSave(); setOk(true); setTimeout(() => setOk(false), 1500) }} style={inline ? { width: 'auto', padding: '0 14px', height: 32, borderRadius: 16, fontSize: 13 } : { width: 'auto', padding: '0 28px' }}>บันทึก</Primary>
      </>}
    </div>
  )
}
