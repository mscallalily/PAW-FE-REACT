import { useEffect, useId, useRef, useState, type ComponentType, type ReactNode } from 'react'

const roles = ['Owner', 'Veterinarian', 'Groomer', 'Receptionist'] as const
type StaffRole = typeof roles[number]
type Staff = { id: string; name: string; email: string; role: StaffRole }
const permissions: Record<StaffRole, string[]> = {
  Owner: ['Clinic settings', 'Staff and roles', 'Bookings and walk-ins', 'Pet health records', 'Billing and exports'],
  Veterinarian: ['Clinical appointments', 'Pet health records', 'Vaccinations and follow-ups'],
  Groomer: ['Grooming appointments', 'Grooming visit notes', 'Pickup status'],
  Receptionist: ['Bookings and walk-ins', 'Customer contact details', 'Invoices and receipts'],
}
const sections = [
  ['account', 'Account', 'profile name email phone credentials security password two factor login'],
  ['staff', 'Staff and roles', 'team access permissions owner veterinarian groomer receptionist'],
  ['booking', 'Booking rules', 'availability daily capacity appointment length buffer cancellation auto-accept'],
  ['hours', 'Operating hours', 'opening closing days breaks holidays closures'],
  ['notifications', 'Notifications', 'email sms in-app alerts bookings cancellations reviews stock vaccine reminders'],
  ['payments', 'Payments', 'cash gcash card deposit receipt billing'],
  ['privacy', 'Privacy and activity log', 'retention export audit change history'],
] as const
type Tab = typeof sections[number][0]
const eventNames = ['New bookings', 'Cancellations', 'Reviews', 'Low stock', 'Vaccine reminders'] as const
const channels = ['Email', 'SMS', 'In-app'] as const
const methods = ['Cash', 'GCash', 'Card'] as const
const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
const seed = {
  account: { name: 'Dr. Elena Ramos', email: 'elena@happytails.example', phone: '+63 900 000 0100', twoFactor: false },
  staff: [
    { id: 'owner', name: 'Dr. Elena Ramos', email: 'elena@happytails.example', role: 'Owner' },
    { id: 'vet', name: 'Dr. Nico Lim', email: 'nico@happytails.example', role: 'Veterinarian' },
    { id: 'groom', name: 'Jessa Cruz', email: 'jessa@happytails.example', role: 'Groomer' },
    { id: 'desk', name: 'Mika Reyes', email: 'mika@happytails.example', role: 'Receptionist' },
  ] as Staff[],
  booking: { capacity: '18', length: '30', buffer: '10', policy: 'Please cancel or reschedule at least 24 hours before your appointment.', autoAccept: false },
  hours: { week: days.map((day, i) => ({ day, open: i < 6, start: '08:00', end: i === 5 ? '15:00' : '18:00', breakStart: i < 6 ? '12:00' : '', breakEnd: i < 6 ? '13:00' : '' })), holidays: [{ date: '2026-08-31', reason: 'National Heroes Day' }] },
  notifications: eventNames.map((event, i) => ({ event, Email: i < 2, SMS: false, 'In-app': true })),
  payments: { methods: ['Cash', 'GCash', 'Card'] as string[], deposit: false, amount: '', receiptName: 'Happy Tails Veterinary Clinic', receiptDetails: 'Malolos, Bulacan · Thank you for visiting Happy Tails.' },
  privacy: { retention: '24' },
}
type Settings = typeof seed
type Activity = { id: number; time: string; actor: string; area: Tab; detail: string }
const sampleActivity: Activity[] = [
  { id: 2, time: '2026-06-15T09:15:00+08:00', actor: 'Dr. Elena Ramos', area: 'staff', detail: 'Added Mika Reyes as Receptionist.' },
  { id: 1, time: '2026-06-15T08:30:00+08:00', actor: 'Dr. Elena Ramos', area: 'booking', detail: 'Set the daily slot capacity to 18.' },
]
const formStyle = 'form-stack [&_input]:!text-sm [&_select]:!text-sm [&_textarea]:!text-sm [&_label>span]:!text-sm'
const emailValid = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim())
const phoneValid = (value: string) => /^\+?[\d ()-]+$/.test(value.trim()) && /^\d{7,15}$/.test(value.replace(/\D/g, ''))
const equal = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b)
const labelFor = (tab: Tab) => sections.find(([key]) => key === tab)![1]
const activityTime = new Intl.DateTimeFormat('en-PH', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Manila' })

type UI = {
  Button: ComponentType<{ children: ReactNode; variant?: 'primary' | 'outline' | 'ghost' | 'danger'; icon?: string; onClick?: () => void; disabled?: boolean; className?: string }>
  Icon: ComponentType<{ name: string; size?: number }>
  Badge: ComponentType<{ children: ReactNode; tone?: string }>
  PageTitle: ComponentType<{ eyebrow?: string; title: string; copy?: string; action?: ReactNode }>
  EmptyState: ComponentType<{ title: string; copy: string; action?: string; onAction?: () => void }>
  Dialog: ComponentType<{ title: string; close: () => void; children: ReactNode }>
  Table: ComponentType<{ headers: string[]; rows: { key: string; cells: ReactNode[] }[]; empty?: string }>
  download: (name: string, text: string) => void
}

function Input({ label, value, set, type = 'text', min, max, step }: { label: string; value: string; set: (value: string) => void; type?: string; min?: number; max?: number; step?: number }) {
  return <label className="min-w-0"><span>{label}</span><input type={type} value={value} onChange={event => set(event.target.value)} min={min} max={max} step={step}/></label>
}

function Toggle({ label, checked, set }: { label: string; checked: boolean; set: (value: boolean) => void }) {
  return <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 text-sm"><input type="checkbox" role="switch" className="!min-h-0 !w-4 !accent-[var(--burnt)]" checked={checked} onChange={event => set(event.target.checked)}/>{label}</label>
}

function validate(settings: Settings): { tab: Tab; message: string } | undefined {
  const { account, booking, hours, payments } = settings
  if (!account.name.trim() || !emailValid(account.email) || !phoneValid(account.phone)) return { tab: 'account', message: 'Enter your name, a valid email address, and a phone number with 7–15 digits.' }
  if (settings.staff.some(member => member.id !== 'owner' && member.email.toLowerCase() === account.email.trim().toLowerCase())) return { tab: 'account', message: 'This email already belongs to another staff member.' }
  const whole = (value: string, min: number, max: number) => !!value.trim() && Number.isInteger(Number(value)) && Number(value) >= min && Number(value) <= max
  if (!whole(booking.capacity, 1, 100) || !whole(booking.length, 5, 480) || !whole(booking.buffer, 0, 120) || !booking.policy.trim()) return { tab: 'booking', message: 'Enter 1–100 daily slots, a 5–480 minute appointment, a 0–120 minute buffer, and a cancellation policy.' }
  for (const day of hours.week.filter(item => item.open)) {
    if (!day.start || !day.end || day.start >= day.end) return { tab: 'hours', message: `${day.day}: closing time must be after opening time.` }
    if ((day.breakStart || day.breakEnd) && (!day.breakStart || !day.breakEnd || day.breakStart < day.start || day.breakEnd > day.end || day.breakStart >= day.breakEnd)) return { tab: 'hours', message: `${day.day}: enter both break times, in order and within opening hours.` }
  }
  if (hours.holidays.some(item => !item.date || !item.reason.trim()) || new Set(hours.holidays.map(item => item.date)).size !== hours.holidays.length) return { tab: 'hours', message: 'Enter a date and name for each holiday closure. Each date can only be used once.' }
  if (!payments.methods.length || !payments.receiptName.trim() || (payments.deposit && (!payments.amount.trim() || !Number.isFinite(Number(payments.amount)) || Number(payments.amount) < 1))) return { tab: 'payments', message: 'Select at least one payment method, enter a receipt business name, and set a deposit of at least ₱1 when required.' }
}

function changeDetails(tab: Tab, previous: Settings, next: Settings) {
  if (tab === 'staff') return next.staff.flatMap(member => {
    const before = previous.staff.find(item => item.id === member.id)
    if (!before) return [`Added ${member.name} as ${member.role}.`]
    return before.role === member.role ? [] : [`Changed ${member.name}’s role from ${before.role} to ${member.role}.`]
  })
  if (tab === 'notifications') return next.notifications.flatMap((item, i) => channels.filter(channel => item[channel] !== previous.notifications[i][channel]).map(channel => `${item.event}: ${channel} ${item[channel] ? 'enabled' : 'disabled'}.`))
  if (tab === 'hours') return [
    ...next.hours.week.flatMap((item, i) => equal(item, previous.hours.week[i]) ? [] : [`Updated ${item.day}: ${item.open ? `${item.start}–${item.end}${item.breakStart ? `, break ${item.breakStart}–${item.breakEnd}` : ''}` : 'closed'}.`]),
    ...(!equal(next.hours.holidays, previous.hours.holidays) ? ['Updated holiday closures.'] : []),
  ]
  const before = previous[tab]
  const keys = Object.keys(next[tab]) as (keyof typeof before)[]
  const labels: Record<string, string> = { name: 'Account name', email: 'Account email', phone: 'Account phone', twoFactor: 'Two-factor preference', capacity: 'Daily slot capacity', length: 'Appointment length', buffer: 'Buffer time', policy: 'Cancellation policy', autoAccept: 'Auto-accept', methods: 'Accepted methods', deposit: 'Deposit requirement', amount: 'Deposit amount', receiptName: 'Receipt business name', receiptDetails: 'Receipt details', retention: 'Data retention period' }
  return keys.filter(key => !equal(before[key], next[tab][key])).map(key => `${labels[key] ?? key} updated.`)
}

export default function ProviderSettings({ ui, onDirtyChange, discardVersion }: { ui: UI; onDirtyChange: (dirty: boolean) => void; discardVersion: number }) {
  const { Button, Icon, Badge, PageTitle, EmptyState, Dialog, Table, download } = ui
  const [saved, setSaved] = useState(seed)
  const [draft, setDraft] = useState(seed)
  const [activity, setActivity] = useState(sampleActivity)
  const [tab, setTab] = useState<Tab>('staff')
  const [query, setQuery] = useState('')
  const [roleFilter, setRoleFilter] = useState('')
  const [auditFilter, setAuditFilter] = useState('')
  const [modal, setModal] = useState<'staff' | 'password' | 'filter' | 'discard' | null>(null)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [dialogError, setDialogError] = useState('')
  const [newStaffRole, setNewStaffRole] = useState<StaffRole>('Receptionist')
  const [passwordDraft, setPasswordDraft] = useState(false)
  const nextStaff = useRef(1)
  const seenDiscard = useRef(discardVersion)
  const feedback = useRef<HTMLParagraphElement>(null)
  const id = useId()
  const dirty = !equal(saved, draft)
  const dirtyAny = dirty || passwordDraft

  useEffect(() => { onDirtyChange(dirtyAny) }, [dirtyAny, onDirtyChange])
  useEffect(() => {
    if (seenDiscard.current !== discardVersion) {
      seenDiscard.current = discardVersion
      setDraft(saved)
      setError('')
      setMessage('')
    }
  }, [discardVersion, saved])
  useEffect(() => {
    if (!dirtyAny) return
    const warn = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = '' }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirtyAny])
  useEffect(() => { if (error) feedback.current?.focus() }, [error])

  const setSection = <K extends keyof Settings>(key: K, data: Partial<Settings[K]>) =>
    setDraft(previous => ({ ...previous, [key]: { ...previous[key], ...data } }))
  const open = (dialog: typeof modal) => { setDialogError(''); setPasswordDraft(false); setModal(dialog) }
  const navigate = (next: Tab) => { setTab(next); setMessage(''); setError('') }
  const startStaff = () => { setNewStaffRole('Receptionist'); open('staff') }
  const log = (entries: { area: Tab; detail: string }[]) => {
    if (!entries.length) return
    const time = new Date().toISOString()
    setActivity(previous => [...entries.map((entry, i) => ({ ...entry, id: (previous[0]?.id ?? 0) + entries.length - i, time, actor: saved.account.name })), ...previous])
  }
  const save = () => {
    const validation = validate(draft)
    if (validation) { setTab(validation.tab); setError(validation.message); setMessage(''); return }
    const account = { ...draft.account, name: draft.account.name.trim(), email: draft.account.email.trim(), phone: draft.account.phone.trim() }
    const next = { ...draft, account, staff: draft.staff.map(item => item.id === 'owner' ? { ...item, name: account.name, email: account.email } : item) }
    log(sections.flatMap(([area]) => changeDetails(area, saved, next).map(detail => ({ area, detail }))))
    setSaved(next); setDraft(next); setError(''); setMessage('Changes saved for this prototype session.')
  }
  const term = query.trim().toLowerCase()
  const matchingSections = sections.filter(([, name, keywords]) => `${name} ${keywords}`.toLowerCase().includes(term))
  const shownStaff = draft.staff.filter(item => (!roleFilter || item.role === roleFilter) && `${item.name} ${item.email} ${item.role} ${permissions[item.role].join(' ')}`.toLowerCase().includes(term))
  const shownActivity = activity.filter(item => (!auditFilter || item.area === auditFilter) && `${item.actor} ${labelFor(item.area)} ${item.detail}`.toLowerCase().includes(term))
  const { account, booking, hours, notifications, payments, privacy } = draft

  return <div className="portal-content">
    <PageTitle eyebrow="Service provider workspace" title="Settings" copy="Manage settings using privacy-conscious, role-appropriate tools." action={<Button icon="plus" onClick={startStaff}>Add new</Button>}/>
    <section className="panel min-w-0">
      <div className="generic-toolbar flex-wrap"><div className="search-field min-h-11 min-w-0"><Icon name="search"/><input aria-label="Search settings" className="!text-sm" placeholder="Search settings" value={query} onChange={event => setQuery(event.target.value)}/></div><Button variant="outline" icon="settings" onClick={() => open('filter')}>Filters{tab === 'staff' && roleFilter || tab === 'privacy' && auditFilter ? ' (1)' : ''}</Button></div>
      {term && <div className="mb-4 flex flex-wrap items-center gap-2 text-sm">{matchingSections.map(([key, name]) => <Button key={key} variant="outline" onClick={() => navigate(key)}>{name}</Button>)}<Button variant="ghost" onClick={() => setQuery('')}>Clear search</Button></div>}
      <div className="metric-tabs !w-fit max-w-full flex-wrap" role="tablist" aria-label="Provider settings" onKeyDown={event => {
        const index = sections.findIndex(([key]) => key === tab)
        const next = event.key === 'ArrowRight' ? (index + 1) % sections.length : event.key === 'ArrowLeft' ? (index + sections.length - 1) % sections.length : event.key === 'Home' ? 0 : event.key === 'End' ? sections.length - 1 : -1
        if (next < 0) return
        event.preventDefault()
        const key = sections[next][0]
        navigate(key)
        document.getElementById(`${id}-${key}`)?.focus()
      }}>{sections.map(([key, name]) => <button type="button" key={key} id={`${id}-${key}`} role="tab" aria-selected={tab === key} aria-controls={`${id}-panel`} tabIndex={tab === key ? 0 : -1} className={`${tab === key ? 'active' : ''} !min-h-11 !text-sm`} onClick={() => navigate(key)}>{name}</button>)}</div>
      {dirty && <div className="notice warning !my-4" role="status"><Icon name="alert"/><div className="text-sm font-semibold">Unsaved changes. Save or cancel before leaving Settings.</div></div>}
      {error && <p className="my-3 rounded-xl bg-[var(--red-bg)] p-3 text-sm" ref={feedback} tabIndex={-1} role="alert">{error}</p>}
      <div role="status">{message && <p className="my-3 flex items-center gap-2 rounded-xl bg-[var(--green-bg)] p-3 text-sm"><Icon name="check"/>{message}</p>}</div>
      <div className="min-w-0 space-y-4" role="tabpanel" id={`${id}-panel`} aria-labelledby={`${id}-${tab}`} tabIndex={0}>
        {tab === 'staff' && <>
          <div><h2 className="text-lg font-extrabold">Staff and roles</h2><p className="text-sm text-[var(--muted)]">Review clinic access by role. These permissions illustrate the prototype and do not enforce sign-in access.</p></div>
          {shownStaff.length ? <Table headers={['Staff member', 'Email', 'Role']} rows={shownStaff.map(member => ({ key: member.id, cells: [
            <b>{member.id === 'owner' ? account.name : member.name}</b>, member.id === 'owner' ? account.email : member.email,
            member.id === 'owner' ? <Badge tone="info">Owner</Badge> : <div className={formStyle}><label><span className="sr-only">Role for {member.name}</span><select value={member.role} onChange={event => setDraft(previous => ({ ...previous, staff: previous.staff.map(item => item.id === member.id ? { ...item, role: event.target.value as StaffRole } : item) }))}>{roles.map(role => <option key={role}>{role}</option>)}</select></label></div>,
          ] }))}/> : <EmptyState title={draft.staff.length ? 'No matching staff' : 'No staff records yet'} copy={draft.staff.length ? 'Try another search or filter, or add a staff member.' : 'Add a team member and choose their role.'} action="Create first record" onAction={startStaff}/>}
          <div className="grid gap-3 sm:grid-cols-2"><h3 className="font-extrabold sm:col-span-2">Permissions by role</h3>{roles.map(role => <section className="rounded-xl border border-[var(--border)] bg-[var(--surface-2)] p-3" key={role}><h4 className="mb-2 font-extrabold">{role}</h4><ul className="space-y-1 text-sm text-[var(--muted)]">{permissions[role].map(permission => <li className="flex items-center gap-2" key={permission}><Icon name="check" size={16}/>{permission}</li>)}</ul></section>)}</div>
        </>}
        {tab === 'account' && <div className={formStyle}>
          <h2 className="text-lg font-extrabold">Account</h2><div className="grid gap-3 sm:grid-cols-2"><Input label="Full name" value={account.name} set={name => setSection('account', { name })}/><Input label="Email" type="email" value={account.email} set={email => setSection('account', { email })}/><Input label="Phone" type="tel" value={account.phone} set={phone => setSection('account', { phone })}/></div>
          <div className="flex flex-wrap items-center gap-3"><Button variant="outline" icon="shield" onClick={() => open('password')}>Change password</Button><Toggle label="Two-factor login" checked={account.twoFactor} set={twoFactor => setSection('account', { twoFactor })}/></div><p className="text-sm text-[var(--muted)]">Security controls are a demo. No password is stored and no verification code is sent.</p>
        </div>}
        {tab === 'booking' && <div className={formStyle}>
          <h2 className="text-lg font-extrabold">Booking rules</h2><div className="grid gap-3 sm:grid-cols-3">
            {([['capacity','Daily slot capacity', 1, 100], ['length','Appointment length (minutes)', 5, 480], ['buffer','Buffer time (minutes)', 0, 120]] as const).map(([key, name, min, max]) => <Input key={key} label={name} type="number" value={booking[key]} min={min} max={max} set={value => setSection('booking', { [key]: value })}/>)}
          </div><label><span>Cancellation policy</span><textarea value={booking.policy} onChange={event => setSection('booking', { policy: event.target.value })}/></label><Toggle label="Auto-accept booking requests" checked={booking.autoAccept} set={autoAccept => setSection('booking', { autoAccept })}/><p className="text-sm text-[var(--muted)]">Saved as demo preferences; the existing booking workflow is unchanged.</p>
        </div>}
        {tab === 'hours' && <div className={formStyle}>
          <h2 className="text-lg font-extrabold">Operating hours</h2><p className="text-sm text-[var(--muted)]">All times are in Asia/Manila. Leave both break fields blank for no break.</p>
          {hours.week.map((item, i) => {
            const setDay = (update: Partial<typeof item>) => setSection('hours', { week: hours.week.map((day, index) => index === i ? { ...day, ...update } : day) })
            return <fieldset key={item.day} className="min-w-0 rounded-xl border border-[var(--border)] p-3"><legend className="px-1 text-sm font-bold">{item.day}</legend><Toggle label={`Open on ${item.day}`} checked={item.open} set={open => setDay({ open })}/>{item.open && <div className="grid grid-cols-2 gap-2 xl:grid-cols-4">{([['start','Opens'], ['end','Closes'], ['breakStart','Break starts'], ['breakEnd','Break ends']] as const).map(([key, label]) => <Input key={key} label={label} type="time" value={item[key]} set={value => setDay({ [key]: value })}/>)}</div>}</fieldset>
          })}
          <div className="flex flex-wrap items-center justify-between gap-2"><h3 className="font-extrabold">Holiday closures</h3><Button variant="outline" icon="plus" onClick={() => setSection('hours', { holidays: [...hours.holidays, { date: '', reason: '' }] })}>Add closure</Button></div>
          {hours.holidays.map((item, i) => <div key={i} className="grid items-end gap-2 rounded-xl bg-[var(--surface-2)] p-3 sm:grid-cols-[1fr_1fr_auto]">
            <Input label={`Closure date ${i + 1}`} type="date" value={item.date} set={date => setSection('hours', { holidays: hours.holidays.map((row, index) => index === i ? { ...row, date } : row) })}/>
            <Input label={`Closure name ${i + 1}`} value={item.reason} set={reason => setSection('hours', { holidays: hours.holidays.map((row, index) => index === i ? { ...row, reason } : row) })}/>
            <Button variant="outline" onClick={() => setSection('hours', { holidays: hours.holidays.filter((_, index) => index !== i) })}>Remove closure</Button>
          </div>)}
        </div>}
        {tab === 'notifications' && <>
          <h2 className="text-lg font-extrabold">Notifications</h2><p className="text-sm text-[var(--muted)]">Choose a channel for each event. Changing these demo preferences does not send messages.</p>
          <Table headers={['Event', ...channels]} rows={notifications.map((item, i) => ({ key: item.event, cells: [<b>{item.event}</b>, ...channels.map(channel => <Toggle key={channel} label={`${channel} for ${item.event.toLowerCase()}`} checked={item[channel]} set={enabled => setDraft(previous => ({ ...previous, notifications: previous.notifications.map((row, index) => index === i ? { ...row, [channel]: enabled } : row) }))}/>)] }))}/>
        </>}
        {tab === 'payments' && <div className={formStyle}>
          <h2 className="text-lg font-extrabold">Payments</h2><fieldset><legend className="text-sm font-bold">Accepted payment methods</legend><div className="flex flex-wrap gap-x-6">{methods.map(method => <Toggle key={method} label={method} checked={payments.methods.includes(method)} set={checked => setSection('payments', { methods: checked ? [...payments.methods, method] : payments.methods.filter(value => value !== method) })}/>)}</div></fieldset>
          <Toggle label="Require a deposit" checked={payments.deposit} set={deposit => setSection('payments', { deposit })}/>{payments.deposit && <Input label="Deposit amount (₱)" type="number" min={1} step={0.01} value={payments.amount} set={amount => setSection('payments', { amount })}/>}
          <Input label="Business name on receipts" value={payments.receiptName} set={receiptName => setSection('payments', { receiptName })}/><label><span>Receipt details</span><textarea value={payments.receiptDetails} onChange={event => setSection('payments', { receiptDetails: event.target.value })}/></label><p className="text-sm text-[var(--muted)]">These preferences do not collect deposits or process payments.</p>
        </div>}
        {tab === 'privacy' && <>
          <h2 className="text-lg font-extrabold">Privacy and activity log</h2><div className={`${formStyle} max-w-sm`}><label><span>Data retention period</span><select value={privacy.retention} onChange={event => setSection('privacy', { retention: event.target.value })}>{['6','12','24','36'].map(months => <option value={months} key={months}>{months} months</option>)}</select></label></div>
          <p className="text-sm text-[var(--muted)]">Retention is a prototype preference. The export contains saved settings, the staff roster, and the activity log, not customer or pet records.</p>
          <Button variant="outline" icon="file" onClick={() => { download('pawssible-settings-export.json', JSON.stringify({ settings: saved, activity }, null, 2)); log([{ area: 'privacy', detail: 'Exported saved settings and activity history.' }]); setMessage('Settings export downloaded.') }}>Export saved data</Button>
          <h3 className="font-extrabold">Activity history</h3><Table headers={['Time (Manila)', 'Changed by', 'Section', 'Change']} empty="No matching activity." rows={shownActivity.map(item => ({ key: String(item.id), cells: [activityTime.format(new Date(item.time)), item.actor, labelFor(item.area), <span className="inline-block max-w-72 whitespace-normal">{item.detail}</span>] }))}/>
        </>}
      </div>
      <div className="mt-5 flex flex-wrap justify-end gap-2 border-t border-[var(--border)] pt-4"><Button variant="outline" disabled={!dirty} onClick={() => open('discard')}>Cancel</Button><Button disabled={!dirty} onClick={save}>Save changes</Button></div>
    </section>

    {modal === 'discard' && <Dialog title="Discard unsaved changes?" close={() => open(null)}><p className="mb-4 text-sm">Your settings will return to the last saved values.</p><div className="flex flex-wrap justify-end gap-2"><Button variant="outline" onClick={() => open(null)}>Keep editing</Button><Button variant="danger" onClick={() => { setDraft(saved); setError(''); setMessage('Unsaved changes discarded.'); open(null) }}>Discard changes</Button></div></Dialog>}
    {modal === 'staff' && <Dialog title="Add staff member" close={() => open(null)}>
      <form className={formStyle} onSubmit={event => {
        event.preventDefault()
        const data = new FormData(event.currentTarget)
        const name = String(data.get('name')).trim(), email = String(data.get('email')).trim().toLowerCase()
        if (!name || !emailValid(email)) { setDialogError('Enter a name and a valid work email.'); return }
        if (email === account.email.trim().toLowerCase() || draft.staff.some(item => item.email.toLowerCase() === email)) { setDialogError('A staff member already uses that email.'); return }
        const staffId = `staff-${nextStaff.current++}`
        setDraft(previous => ({ ...previous, staff: [...previous.staff, { id: staffId, name, email, role: newStaffRole }] }))
        setQuery(''); setRoleFilter(''); navigate('staff'); open(null)
      }}>
        <label><span>Staff name</span><input name="name" autoComplete="off" required/></label><label><span>Work email</span><input name="email" type="email" autoComplete="off" required/></label>
        <label><span>Role</span><select value={newStaffRole} onChange={event => setNewStaffRole(event.target.value as StaffRole)}>{roles.map(role => <option key={role}>{role}</option>)}</select></label>
        <p className="text-sm text-[var(--muted)]">{permissions[newStaffRole].join(' · ')}</p>{dialogError && <p className="text-sm" role="alert">{dialogError}</p>}
        <div className="flex flex-wrap justify-end gap-2"><button type="button" className="btn btn-outline" onClick={() => open(null)}>Cancel</button><button type="submit" className="btn btn-primary">Add staff member</button></div>
      </form>
    </Dialog>}
    {modal === 'password' && <Dialog title="Change password (demo)" close={() => open(null)}>
      <form className={formStyle} onChange={() => setPasswordDraft(true)} onSubmit={event => {
        event.preventDefault()
        const data = new FormData(event.currentTarget)
        if (data.get('password') !== data.get('confirm')) { setDialogError('The two passwords must match.'); return }
        log([{ area: 'account', detail: 'Completed the demo password-change flow.' }]); setMessage('Demo password change confirmed. No credentials were saved.'); open(null)
      }}><p className="text-sm text-[var(--muted)]">Use a sample password, not one you actually use.</p><label><span>New password</span><input type="password" name="password" minLength={8} autoComplete="new-password" required/></label><label><span>Confirm new password</span><input type="password" name="confirm" minLength={8} autoComplete="new-password" required/></label>
      {dialogError && <p role="alert" className="text-sm">{dialogError}</p>}<div className="flex flex-wrap justify-end gap-2"><button className="btn btn-outline" type="button" onClick={() => open(null)}>Cancel</button><button className="btn btn-primary" type="submit">Confirm change</button></div></form>
    </Dialog>}
    {modal === 'filter' && <Dialog title="Filter settings records" close={() => open(null)}>
      <form className={formStyle} onSubmit={event => {
        event.preventDefault()
        const data = new FormData(event.currentTarget)
        setRoleFilter(String(data.get('role'))); setAuditFilter(String(data.get('area')))
        navigate(data.get('show') === 'privacy' ? 'privacy' : 'staff'); open(null)
      }}>
        <label><span>Staff role</span><select name="role" defaultValue={roleFilter}><option value="">All roles</option>{roles.map(role => <option key={role}>{role}</option>)}</select></label>
        <label><span>Activity section</span><select name="area" defaultValue={auditFilter}><option value="">All settings sections</option>{sections.map(([key, name]) => <option key={key} value={key}>{name}</option>)}</select></label>
        <label><span>Show results in</span><select name="show" defaultValue={tab === 'privacy' ? 'privacy' : 'staff'}><option value="staff">Staff and roles</option><option value="privacy">Privacy and activity log</option></select></label>
        <div className="flex flex-wrap justify-end gap-2"><button type="button" className="btn btn-outline" onClick={() => { setRoleFilter(''); setAuditFilter(''); open(null) }}>Clear filters</button><button type="submit" className="btn btn-primary">Apply filters</button></div>
      </form>
    </Dialog>}
  </div>
}
