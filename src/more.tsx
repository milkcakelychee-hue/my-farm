// แท็บเพิ่มเติม (รีดีไซน์) — จัดการเซฟ + เกี่ยวกับแอป
import { useEffect, useState } from 'preact/hooks'
import { deleteSave, listSaves, MAX_SAVES, newSave, putSave, type SaveData } from './data/save'
import { switchSave, updateSave, useSave } from './data/useSave'
import { query } from './data/gamedb'
import { checkUpdateNow } from './update'
import { Label, NA, Primary, Sheet, SIcon } from './kit'

const input = { width: '100%', boxSizing: 'border-box' as const, height: 48, borderRadius: 12, border: '1px solid var(--line2)', padding: '0 14px', fontSize: 16, outline: 'none' }
const pill = (danger?: boolean) => ({ height: 32, padding: '0 12px', borderRadius: 16, border: '1px solid var(--line2)', background: '#FFF', fontSize: 12, fontWeight: 700, color: danger ? 'var(--accent-ink)' : 'var(--ink)' })

export function More() {
  const cur = useSave()
  const [saves, setSaves] = useState<SaveData[] | null>(null)
  const [edit, setEdit] = useState<{ id: string | null; name: string } | null>(null)
  const [del, setDel] = useState<SaveData | null>(null)
  const [meta, setMeta] = useState<Record<string, string>>({})
  const [upd, setUpd] = useState<'idle' | 'checking' | 'latest' | 'found'>('idle')
  const reload = () => listSaves().then(setSaves)
  useEffect(() => { reload() }, [cur])
  useEffect(() => { query<{ key: string; value: string }>('SELECT key, value FROM meta').then((r) => setMeta(Object.fromEntries(r.map((x) => [x.key, x.value]))), () => {}) }, [])

  const saveName = async () => {
    if (!edit) return
    const name = edit.name.trim() || `เซฟ ${(saves?.length ?? 0) + 1}`
    if (edit.id === cur?.id) updateSave((x) => ({ ...x, name }))
    else if (edit.id) { const s = saves?.find((x) => x.id === edit.id); if (s) await putSave({ ...s, name }) }
    else { const s = newSave(crypto.randomUUID(), name, { season: 'Spring', day: 1, year: 1 }); await putSave(s); await switchSave(s.id) }
    setEdit(null); reload()
  }
  const doDelete = async () => {
    if (!del || !saves) return
    if (del.id === cur?.id) { const other = saves.find((x) => x.id !== del.id); if (other) await switchSave(other.id) }
    await deleteSave(del.id)
    setDel(null); reload()
  }
  const check = async () => { setUpd('checking'); setUpd((await checkUpdateNow()) ? 'found' : 'latest') }
  const row = (l: string, v: string) => <div style={{ minHeight: 44, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, borderBottom: '1px solid var(--line)', fontSize: 14 }}><span style={{ color: 'var(--mute)' }}>{l}</span><span style={{ fontWeight: 600, textAlign: 'right' }}>{v}</span></div>

  return (
    <div style={{ padding: '56px 16px 24px', display: 'flex', flexDirection: 'column', gap: 22 }}>
      <h1 style={{ fontSize: 28, fontWeight: 800, letterSpacing: '-.02em' }}>เพิ่มเติม</h1>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <Label right={<span style={{ display: 'flex', alignItems: 'center', gap: 10 }}><span style={{ fontSize: 12, color: 'var(--mute)' }}>{saves?.length ?? 0}/{MAX_SAVES}</span>
          {(saves?.length ?? 0) < MAX_SAVES && <button aria-label="เพิ่มเซฟ" onClick={() => setEdit({ id: null, name: '' })} style={{ width: 36, height: 36, borderRadius: 18, border: 0, background: 'var(--accent)', color: '#FFF', fontSize: 22, lineHeight: 1 }}>+</button>}</span>}>เซฟ</Label>
        {saves?.map((s) => {
          const on = s.id === cur?.id
          return (
            <div style={{ borderRadius: 16, padding: 14, display: 'flex', flexDirection: 'column', gap: 10, ...(on ? { border: '1.5px solid var(--ink)' } : { border: '1px solid var(--line2)' }) }}>
              <button onClick={() => !on && switchSave(s.id)} style={{ border: 0, background: 'transparent', padding: 0, display: 'flex', alignItems: 'center', gap: 12, textAlign: 'left', color: 'var(--ink)' }}>
                <SIcon s={s.date.season} size={32} />
                <span style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
                  <span style={{ fontSize: 16, fontWeight: 700 }}>{s.name}</span>
                  <span style={{ fontSize: 12, color: 'var(--mute)' }}>ปี {s.date.year} · วันที่ {s.date.day} · {s.plots.length} แปลง</span>
                </span>
                {on ? <span style={{ fontSize: 11, fontWeight: 700, background: 'var(--ink)', color: '#FFF', borderRadius: 10, padding: '3px 9px' }}>ใช้อยู่</span> : <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--accent)' }}>ใช้เซฟนี้</span>}
              </button>
              <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
                <button onClick={() => setEdit({ id: s.id, name: s.name })} style={pill()}>แก้ชื่อ</button>
                {saves.length > 1 && <button onClick={() => setDel(s)} style={pill(true)}>ลบ</button>}
              </div>
            </div>
          )
        })}
        <span style={{ fontSize: 11, color: 'var(--mute)' }}>เก็บได้สูงสุด {MAX_SAVES} เซฟ · ข้อมูลอยู่ในเครื่องนี้เท่านั้น</span>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column' }}>
        <Label>เกี่ยวกับแอป</Label>
        {row('เวอร์ชันแอป', __APP_VERSION__)}
        {row('ข้อมูลเกม', meta.game_version_target ? `Stardew Valley ${meta.game_version_target.replace(/\s*\(\+ SVE.*\)/, ' + SVE')}` : NA)}
        {row('รอบข้อมูล', meta.data_round ? `${meta.data_round} · schema ${meta.schema_version ?? '-'}` : NA)}
        <a href="https://stardewvalleywiki.com" target="_blank" rel="noopener" style={{ minHeight: 44, display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid var(--line)', fontSize: 14, color: 'var(--ink)', textDecoration: 'none' }}><span style={{ color: 'var(--mute)' }}>ที่มาข้อมูล</span><span style={{ fontWeight: 600 }}>Stardew Valley Wiki ›</span></a>
        <div style={{ paddingTop: 12, display: 'flex', alignItems: 'center', gap: 10 }}>
          <button onClick={check} disabled={upd === 'checking'} style={{ ...pill(), height: 40, padding: '0 16px', fontSize: 13 }}>{upd === 'checking' ? 'กำลังเช็ค…' : 'เช็คอัปเดต'}</button>
          <span style={{ fontSize: 12, color: upd === 'found' ? 'var(--good)' : 'var(--mute)' }}>{upd === 'latest' ? 'เป็นเวอร์ชันล่าสุดแล้ว' : upd === 'found' ? 'เจอเวอร์ชันใหม่ กำลังรีเฟรช…' : 'แอปอัปเดตเองอัตโนมัติ'}</span>
        </div>
      </div>

      {edit && <Sheet title={edit.id ? 'แก้ชื่อเซฟ' : 'เพิ่มเซฟใหม่'} onClose={() => setEdit(null)}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12, paddingBottom: 8 }}>
          <input aria-label="ชื่อเซฟ" value={edit.name} placeholder={`เซฟ ${(saves?.length ?? 0) + 1}`} onInput={(e) => setEdit({ ...edit, name: (e.target as HTMLInputElement).value })} style={input} />
          {!edit.id && <span style={{ fontSize: 12, color: 'var(--mute)' }}>เริ่มที่ Spring วันที่ 1 ปี 1 · แก้วันที่ได้ที่หน้าวันนี้</span>}
          <Primary onClick={saveName}>{edit.id ? 'บันทึกชื่อ' : 'สร้างเซฟ'}</Primary>
        </div>
      </Sheet>}
      {del && <Sheet title="ลบเซฟนี้?" onClose={() => setDel(null)}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12, paddingBottom: 8 }}>
          <span style={{ fontSize: 14, lineHeight: 1.5 }}>"{del.name}" และข้อมูลทั้งหมดในเซฟนี้จะถูกลบถาวร กู้คืนไม่ได้</span>
          <Primary onClick={doDelete} style={{ background: 'var(--accent-ink)' }}>ลบถาวร</Primary>
          <button onClick={() => setDel(null)} style={{ height: 48, border: 0, background: 'transparent', fontSize: 15, fontWeight: 700 }}>ยกเลิก</button>
        </div>
      </Sheet>}
    </div>
  )
}
