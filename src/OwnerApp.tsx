import { useEffect, useRef, useState, type ComponentType, type ReactNode } from 'react'
import hero from './assets/pets-hero.png'
import { addDays, available, dateName, initialPets, localDay, municipalities, nextSlot, pesos, providerFor, publicBusinesses, serviceFor, slotStamp, times, when, type Booking, type Business, type Event, type Pet, type Review, type Schedule } from './ownerData'

type UI = {
  Button: ComponentType<{ children: ReactNode; variant?: 'primary' | 'outline' | 'ghost' | 'danger'; icon?: string; onClick?: () => void; disabled?: boolean; className?: string }>
  Icon: ComponentType<{ name: string; size?: number }>
  Badge: ComponentType<{ children: ReactNode; tone?: string }>
  Logo: ComponentType<{ small?: boolean }>
  StatusBadge: ComponentType<{ status: string }>
  SectionHeader: ComponentType<{ title: string; link?: string; onClick?: () => void }>
}
const nav = [['home','Home'],['explore','Explore'],['bookings','Bookings'],['pets','My Pets'],['profile','Profile']] as const
const terminal = ['Completed', 'Cancelled', 'Rejected', 'No-show']
const canChange = (booking: Booking) => ['Pending','Confirmed'].includes(booking.status) && slotStamp(booking) > Date.now()
const inputs = 'form-stack [&_input]:!text-sm [&_select]:!text-sm [&_textarea]:!text-sm [&_label>span]:!text-sm'
const policy = 'To cancel or request a new time, open Bookings before the appointment begins. The original time stays in place until a reschedule is approved. No deposits or automatic penalties.'
type Overlay = 'filters' | 'location' | 'notifications' | 'preferences' | 'pet' | 'pet-form' | 'cancel' | 'reschedule' | 'review' | 'emergency' | 'privacy' | 'terms' | 'delete' | 'personal' | 'help' | 'about' | 'logout' | 'email' | ''
const defaultFilters = { category: '', town: '', distance: '', rating: '', price: '', available: false }
const support = 'support@pawssible.example'

export function BrandedEmail({ ui, event, onAction }: { ui: Pick<UI,'Logo'|'Button'>; event: Event; onAction: () => void }) {
  const { Logo, Button } = ui
  return <article className="email-frame !shadow-none [&_p]:!text-sm [&_b]:!text-sm [&_small]:!text-sm">
    <header><Logo small/></header><h2 className="!mt-4">{event.title}</h2><p>Hello, Pet Parent!</p><p>{event.message}</p>
    {event.booking && <div className="email-summary"><span><small>Booking reference</small><b>{event.booking.ref}</b></span><span><small>Appointment schedule</small><b>{when(event.booking)}</b></span><span><small>Provider</small><b>{providerFor(event.booking.provider).name}</b></span></div>}
    <Button onClick={onAction}>{event.booking ? 'View appointment' : event.security ? 'View account' : 'Open Pawssible'}</Button>
    <footer><p>Support: {support}</p><small>Simulated email preview. No email was sent.</small></footer>
  </article>
}

function Sheet({ title, children, footer, close, icon: Icon, locked = false }: { title: string; children: ReactNode; footer?: ReactNode; close: () => void; icon: UI['Icon']; locked?: boolean }) {
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null
    box.current?.focus()
    return () => { previous?.focus() }
  }, [])
  return <div className="booking-overlay"><div ref={box} tabIndex={-1} role="dialog" aria-modal="true" aria-label={title} className="booking-sheet outline-none" onKeyDown={event => {
    if (event.key === 'Escape' && !locked) { event.stopPropagation(); close() }
    if (event.key !== 'Tab') return
    const items = Array.from(box.current?.querySelectorAll<HTMLElement>('button:not(:disabled), input:not(:disabled), select, textarea, a[href]') ?? [])
    if (!items.length) { event.preventDefault(); return }
    if (event.shiftKey && (document.activeElement === items[0] || document.activeElement === box.current)) { event.preventDefault(); items.at(-1)?.focus() }
    else if (!event.shiftKey && document.activeElement === items.at(-1)) { event.preventDefault(); items[0]?.focus() }
  }}>
    <div className="sheet-head"><button className="!min-h-11 !min-w-11" disabled={locked} aria-label="Close" onClick={close}><Icon name="close"/></button><h2>{title}</h2></div>
    <div className="sheet-body space-y-3 text-sm">{children}</div>{footer && <div className="sheet-footer flex-wrap gap-2">{footer}</div>}
  </div></div>
}

function SchedulePicker({ provider, records, value, set, exclude, ui }: { provider: string; records: Booking[]; value: Schedule; set: (value: Schedule) => void; exclude?: string; ui: UI }) {
  const [week, setWeek] = useState(() => value.day ? Math.max(0,Math.floor((Date.parse(value.day) - Date.parse(addDays(localDay(),1))) / (7 * 86400000))) : 0)
  const dates = Array.from({length: 7}, (_, i) => addDays(localDay(), 1 + week * 7 + i))
  const selectedDay = value.day && dates.includes(value.day) ? value.day : ''
  return <>
    <div className="calendar-card"><div className="calendar-head"><button aria-label="Previous week" className="!min-h-11 !min-w-11" disabled={!week} onClick={() => {setWeek(week - 1);set({day:'',time:''})}}><ui.Icon name="back"/></button><b className="!text-sm">{dateName(dates[0])}</b><button aria-label="Next week" className="!min-h-11 !min-w-11" disabled={week >= 3} onClick={() => {setWeek(week + 1);set({day:'',time:''})}}><ui.Icon name="arrow"/></button></div>
      <div className="calendar-grid">{dates.map(day => {
        const disabled = !times.some(time => available(provider, { day, time }, records, exclude))
        return <button key={day} disabled={disabled} aria-pressed={selectedDay === day} aria-label={`${dateName(day)}${disabled ? ', unavailable' : ''}`} className={`${selectedDay === day ? 'selected' : disabled ? 'disabled' : ''} !min-h-11 !text-sm`} onClick={() => set({day, time: ''})}>{Number(day.slice(-2))}</button>
      })}</div>
    </div>
    {selectedDay ? <><h3 className="font-extrabold">Available times · Manila</h3><div className="time-grid">{times.map(time => {
      const disabled = !available(provider, { day: selectedDay, time }, records, exclude)
      return <button key={time} disabled={disabled} aria-pressed={value.time === time} className={`${disabled ? 'disabled' : value.time === time ? 'selected' : ''} !min-h-11 !text-sm`} onClick={() => set({day: selectedDay, time})}>{time}</button>
    })}</div></> : <p>Choose an available day. Crossed-out dates have no available slots.</p>}
    <p className="text-[var(--muted)]">Pending requests do not hold a slot.</p>
  </>
}

function PetForm({ pet, onSave }: { pet?: Pet; onSave: (value: Pet) => void }) {
  const fields = [['name','Pet name'], ['breed','Breed'], ['species','Species'], ['sex','Sex'], ['age','Age (years)'], ['weight','Weight (kg)'], ['vaccine','Vaccination status'], ['updated','Vaccination last updated'], ['allergies','Allergy notes']] as const
  return <form className={inputs} onSubmit={event => {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    onSave({ id: pet?.id ?? crypto.randomUUID(), ...Object.fromEntries(fields.map(([key]) => [key, String(data.get(key)).trim()])) } as Pet)
  }}>
    {fields.map(([key, label]) => <label key={key}><span>{label}</span><input name={key} defaultValue={pet?.[key]} required={['name', 'breed', 'species', 'weight'].includes(key)} type={key === 'updated' ? 'date' : ['age','weight'].includes(key) ? 'number' : 'text'} max={key === 'updated' ? localDay() : undefined} min={key === 'age' ? 0 : key === 'weight' ? 0.1 : undefined} step={['age','weight'].includes(key) ? 0.1 : undefined} pattern={['name','breed','species'].includes(key) ? '.*\\S.*' : undefined}/></label>)}
    <button type="submit" className="btn btn-primary">Save pet profile</button>
  </form>
}

export default function OwnerApp({ ui, bookings, reviews, events, approved, submit, changeBooking, saveReview, toggleTheme, legacyStatus }: {
  ui: UI; bookings: Booking[]; reviews: Review[]; events: Event[]; approved: boolean; submit: (booking: Booking) => void;
  changeBooking: (booking: Booking, action: 'cancel' | 'reschedule', slot?: Schedule) => void;
  saveReview: (review: Review) => void; toggleTheme: () => void; legacyStatus: string
}) {
  const { Button, Icon, Badge, Logo, StatusBadge, SectionHeader } = ui
  const [screen,setScreen] = useState<typeof nav[number][0]>('home')
  const [overlay,setOverlay] = useState<Overlay>('')
  const [profile,setProfile] = useState('')
  const [detailTab,setDetailTab] = useState('Overview')
  const [pets,setPets] = useState(initialPets)
  const [petId,setPetId] = useState('')
  const [bookingId,setBookingId] = useState('')
  const [history,setHistory] = useState(false)
  const [location,setLocation] = useState('Malolos')
  const [locationMessage,setLocationMessage] = useState('')
  const [query,setQuery] = useState('')
  const [filters,setFilters] = useState(defaultFilters)
  const [sort,setSort] = useState('Nearest')
  const [step,setStep] = useState(0)
  const [draft,setDraft] = useState({provider:'',service:'',pet:'',day:'',time:'',contact:'',notes:'',consent:false})
  const [changeSlot,setChangeSlot] = useState<Schedule>({day:'',time:''})
  const [read,setRead] = useState<string[]>([])
  const [preferences,setPreferences] = useState({email:true,inApp:true})
  const [email,setEmail] = useState<Event>()
  const [message,setMessage] = useState('')
  const [error,setError] = useState('')
  const [person,setPerson] = useState({name:'Maria Santos', email:'maria.santos@example.com', phone:'0900 000 0101'})
  const [deletion,setDeletion] = useState(false)
  const [signedOut,setSignedOut] = useState(false)
  const scroll = useRef<HTMLDivElement>(null)
  const pendingSubmit = useRef(false)
  const timer = useRef<number | undefined>(undefined)
  useEffect(() => () => window.clearTimeout(timer.current), [])
  useEffect(() => { if (scroll.current) scroll.current.scrollTop = 0 }, [screen,profile])
  const go = (page: typeof screen) => { setScreen(page); setProfile(''); setOverlay(''); setMessage(''); setError('') }
  const open = (panel: Overlay) => { setOverlay(panel); setError('') }
  const close = () => { setOverlay(''); setError('') }
  const patch = (patch: Partial<typeof draft>) => setDraft(previous => ({ ...previous, ...patch }))
  const directory = publicBusinesses(approved)
  const profileBusiness = directory.find(item => item.id === profile)
  const selectedBooking = bookings.find(item => item.ref === bookingId)
  const selectedPet = pets.find(item => item.id === petId)
  const bookingProvider = providerFor(draft.provider)
  const bookingService = serviceFor(draft.provider,draft.service)
  const chosenPet = pets.find(item => item.id === draft.pet)
  const upcoming = bookings.filter(item => !terminal.includes(item.status))
  const current = upcoming[0]
  const unread = events.filter(item => !read.includes(item.id) && (item.security || preferences.inApp))
  const distance = (business: Business) => business.town === location ? 2 : Math.abs(municipalities.indexOf(location) - municipalities.indexOf(business.town)) * 12 + 5
  const startPrice = (business: Business) => Math.min(...business.services.map(item => item.price))
  const businessReviews = (id: string) => reviews.filter(review => bookings.some(booking => booking.ref === review.ref && booking.provider === id && booking.status === 'Completed'))
  const rating = (business: Business) => (business.rating * business.reviews + businessReviews(business.id).reduce((sum,r) => sum+r.rating,0)) / (business.reviews + businessReviews(business.id).length)
  const results = directory.filter(item => {
    const text = `${item.name} ${item.category} ${item.address} ${item.services.map(s => s.name).join(' ')}`.toLowerCase()
    return text.includes(query.trim().toLowerCase()) && (!filters.category || item.category === filters.category) && (!filters.town || item.town === filters.town) && (!filters.distance || distance(item) <= Number(filters.distance)) && rating(item) >= Number(filters.rating) && (!filters.price || startPrice(item) <= Number(filters.price)) && (!filters.available || !!nextSlot(item.id, bookings))
  }).sort((a,b) => sort === 'Highest rated' ? rating(b)-rating(a) : sort === 'Estimated price' ? startPrice(a)-startPrice(b) : sort === 'Available schedule' ? (() => { const key = (p: Business) => { const slot = nextSlot(p.id, bookings); return slot ? `${slot.day}-${times.indexOf(slot.time)}` : 'z' }; return key(a).localeCompare(key(b)) })() : distance(a)-distance(b))
  const showProvider = (id: string) => { go('explore'); setProfile(id); setDetailTab('Overview') }
  const explore = (category = '') => { go('explore'); setFilters({...defaultFilters,category}); setQuery('') }
  const book = (business: Business, service = '') => {
    setDraft({provider: business.id, service, pet:'', day:'', time:'', contact:person.phone, notes:'', consent:false}); setStep(1); setError('')
  }
  const sendBooking = () => {
    if (pendingSubmit.current || !chosenPet || !draft.consent) return
    if (!directory.some(item => item.id === draft.provider) || !available(draft.provider, draft, bookings)) { setError('That time is no longer available. Pick another date or time.'); setStep(3); return }
    const ref = `PWS-${localDay().slice(2).replace(/-/g,'')}-${crypto.randomUUID().slice(0,6).toUpperCase()}`
    const request: Booking = { ...draft, ref, petName: chosenPet.name, status:'Pending', timeline:['Request submitted · Pending'] }
    pendingSubmit.current = true; setStep(6)
    timer.current = window.setTimeout(() => { submit(request); setBookingId(ref); setStep(7); pendingSubmit.current = false }, 450)
  }
  const advance = () => {
    setError('')
    if (step === 4 && (!/^\+?[\d ()-]+$/.test(draft.contact) || !/^\d{7,15}$/.test(draft.contact.replace(/\D/g,'')))) { setError('Enter a valid phone number with 7–15 digits.'); return }
    if (step === 5) sendBooking()
    else setStep(step + 1)
  }
  const availability = (business: Business) => { const slot = nextSlot(business.id, bookings); return slot ? `Next appointment: ${when(slot)}` : 'No appointments in the next 14 days' }
  const detailsLink = (label: string, href: string, icon: string) => <a className="btn btn-outline min-h-11 !whitespace-normal focus-visible:outline-2" href={href}><Icon name={icon} size={16}/>{label}</a>
  const directions = (business: Business) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(business.address)}`
  const providerCard = (business: Business, compact = false) => <button key={business.id} className="provider-mini w-full text-left" onClick={() => showProvider(business.id)} aria-label={`View profile: ${business.name}`}>
    <span className="provider-thumb"><Icon name={business.category.startsWith('Veterinary') ? 'shield' : 'pet'}/></span><span className="provider-mini-copy min-w-0 space-y-1"><Badge tone="success"><Icon name="check" size={12}/> Verified · Demo</Badge><span className="block break-words font-bold">{business.name}</span>
    <span className="block text-sm text-[var(--muted)]">★ {rating(business).toFixed(1)} ({business.reviews + businessReviews(business.id).length}) · {business.town}, Bulacan</span>
    {!compact && <><span className="block text-sm text-[var(--muted)]">{business.address} · {business.hours}</span><span className="block text-sm">{business.services.map(item => item.name).join(' · ')}</span><span className="block text-sm">From {pesos(startPrice(business))} estimate · {distance(business)} km (demo)</span></>}
    <span className="block text-sm">{availability(business)}</span><span className="block text-sm font-bold underline">View Profile</span></span><Icon name="arrow" size={16}/>
  </button>
  const bookingCard = (item: Booking) => {
    const savedReview = reviews.find(r => r.ref === item.ref)
    return <article className="booking-full space-y-3" key={item.ref}><div className="booking-top"><span className="provider-thumb"><Icon name="calendar"/></span><div><small className="!text-xs">{item.ref}</small><h3 className="!text-sm !whitespace-normal">{providerFor(item.provider).name}</h3></div><StatusBadge status={item.status}/></div><p>{item.petName} · {item.service} · {pesos(serviceFor(item.provider,item.service).price)} estimate</p><p className="font-semibold">{when(item)}</p>
      {item.status === 'Pending' && <p className="rounded-xl bg-[var(--amber-bg)] p-2">Awaiting provider approval. No capacity is reserved.</p>}
      {item.reschedule && <p>Rescheduling: <strong>{item.reschedule.status}</strong> · {when(item.reschedule)}</p>}
      <details><summary className="cursor-pointer py-2 font-semibold">Appointment timeline</summary><ol className="ml-4 list-decimal space-y-1">{item.timeline.map((value,i) => <li key={i}>{value}</li>)}</ol></details>
      <div className="flex flex-wrap gap-2">{canChange(item) && <><Button variant="outline" disabled={item.reschedule?.status === 'Pending'} onClick={() => { setBookingId(item.ref); setChangeSlot({day:'',time:''}); open('reschedule') }}>Request reschedule</Button><Button variant="ghost" onClick={() => { setBookingId(item.ref); open('cancel') }}>Cancel booking</Button></>}{item.status === 'Completed' && <Button variant="outline" icon="star" onClick={() => { setBookingId(item.ref); open('review') }}>{savedReview ? 'Edit review' : 'Write a review'}</Button>}</div>
    </article>
  }
  const openEmail = (item: Event) => { setEmail(item); setRead(previous => [...previous,item.id]); open('email') }
  const body = () => {
    if (signedOut) return <div className="mobile-content mobile-page space-y-3"><h1>Signed out of the demo</h1><Button onClick={() => { setSignedOut(false); go('home') }}>Return to demo</Button></div>
    if (screen === 'home') return <div className="mobile-content">
      <div className="mobile-head"><div><small className="!text-sm">Good morning</small><h1>Hello, Pet Parent!</h1></div><button className="avatar-button !min-h-11 !min-w-11" aria-label="Open profile" onClick={() => go('profile')}>{person.name.split(' ').slice(0,2).map(word => word[0]).join('')}</button></div>
      <button className="location-chip min-h-11 !text-sm" onClick={() => open('location')}><Icon name="location" size={16}/>{location}, Bulacan<Icon name="arrow" size={14}/></button>
      <button className="mobile-search !text-sm" onClick={() => explore()}><Icon name="search"/>Search for pet services...</button>
      <div className="mobile-hero"><div><Badge tone="warning">Care made simple</Badge><h2>Everything your pet needs, nearby.</h2><Button onClick={() => explore()}>Find pet care</Button></div><img src={hero} alt=""/></div>
      <SectionHeader title="Quick services" link="See all" onClick={() => explore()}/>
      <div className="quick-grid">{['Veterinary Services','Pet Grooming Services'].map((name,i) => <button key={name} onClick={() => explore(name)}><span><Icon name={i ? 'pet':'shield'}/></span><b className="!text-sm">{name}</b></button>)}</div>
      <SectionHeader title="Upcoming appointment" link="View all" onClick={() => { setHistory(false); go('bookings') }}/>
      {current ? <button className="mobile-appointment w-full text-left" onClick={() => { setHistory(false); go('bookings') }}><span className="appointment-date"><b>{Number(current.day.slice(-2))}</b><span>{dateName(current.day).split(' ')[0]}</span></span><span className="space-y-1"><StatusBadge status={current.status}/><strong className="block">{providerFor(current.provider).name}</strong><span className="block text-sm">{current.petName} · {current.service}</span><span className="block text-sm">{current.time}</span></span></button> : <div className="mobile-appointment !block text-sm">No upcoming visits. <Button variant="ghost" onClick={() => explore()}>Find pet care</Button></div>}
      <SectionHeader title="Nearby verified providers" link="Explore" onClick={() => explore()}/>{[...directory].sort((a,b) => distance(a)-distance(b)).slice(0,2).map(item => providerCard(item,true))}
      <SectionHeader title="My pets" link="View all" onClick={() => go('pets')}/>
      {pets[0] && <div className="pet-preview"><div className="pet-avatar">{pets[0].name[0]}</div><div><h3 className="!text-sm">{pets[0].name}</h3><p className="!text-sm">{pets[0].breed}</p></div><Button variant="ghost" onClick={() => { setPetId(pets[0].id); open('pet') }}>Profile</Button></div>}
      <button className="emergency-link" onClick={() => open('emergency')}><Icon name="alert"/><span><b className="!text-sm">Need urgent veterinary contact information?</b><small className="!text-sm">View emergency contact directory</small></span><Icon name="arrow"/></button>
    </div>
    if (screen === 'explore' && profileBusiness) {
      const p = profileBusiness
      const reviewSection = <div className="space-y-2"><SectionHeader title="Customer reviews"/><article className="review-card !text-sm"><strong>Angela D. · ★★★★★</strong><p className="!text-sm">Kind staff and an easy appointment.</p><p className="!text-sm"><strong>Provider response:</strong> Thank you for visiting us!</p><Badge tone="success">Completed sample visit</Badge></article>{businessReviews(p.id).map(review => <article className="review-card" key={review.ref}><strong>{person.name.split(' ')[0]} · {'★'.repeat(review.rating)}</strong><p className="!text-sm">{review.text || 'Rating only'}</p><p className="!text-sm">{dateName(review.date)}</p><Badge tone="success">Completed visit</Badge></article>)}</div>
      const serviceSection = <><SectionHeader title="Popular services"/>{p.services.map(item => <div className="service-row gap-2" key={item.name}><div><h3 className="!text-sm">{item.name}</h3><p className="!text-sm">{item.duration} · {pesos(item.price)} estimate</p></div><Button variant="ghost" onClick={() => book(p,item.name)}>Select</Button></div>)}</>
      return <div className="provider-detail"><div className="provider-cover"><img src={hero} alt=""/><button className="back-button !min-h-11 !min-w-11" aria-label="Back to results" onClick={() => setProfile('')}><Icon name="back"/></button></div>
        <div className="provider-detail-body !pb-4 space-y-3 text-sm"><div className="provider-logo"><Icon name={p.category.startsWith('Veterinary') ? 'shield' : 'pet'}/></div><Badge tone="success">Administrator-approved · Demo</Badge><h1>{p.name}</h1><p>★ {rating(p).toFixed(1)} · {p.reviews+businessReviews(p.id).length} reviews · {p.town}</p>
          <div className="provider-actions">{detailsLink('Call',`tel:${p.phone.replace(/ /g,'')}`,'user')}{detailsLink('Directions',directions(p),'location')}</div><p className="break-all">{p.email}</p>{detailsLink('Contact via Email',`mailto:${p.email}`,'file')}
          <div className="detail-tabs flex-wrap">{['Overview','Services','Availability','Reviews'].map(item => <button key={item} aria-pressed={detailTab === item} className={`${detailTab === item ? 'active' : ''} !min-h-11 !text-sm`} onClick={() => setDetailTab(item)}>{item}</button>)}</div>
          {detailTab === 'Overview' && <><h2 className="font-extrabold">Professional pet care in Bulacan</h2><p className="!text-sm">Fictional {p.category.toLowerCase()} establishment.</p><p className="!text-sm">{p.address} · {p.hours} · Monday–Saturday</p><p className="!text-sm">{availability(p)}</p></>}
          {(detailTab === 'Overview' || detailTab === 'Services') && <>{serviceSection}<div className="price-note"><Icon name="alert"/><p className="!text-sm">Estimates may vary depending on the service. Pay at the establishment using {p.methods.join(', ')}. {p.receipts} Receipts are issued by the establishment.</p></div></>}
          {detailTab === 'Availability' && <><p className="!text-sm">{availability(p)}</p><p className="!text-sm">Appointment availability only; contact the clinic directly for other inquiries.</p></>}
          {(detailTab === 'Overview' || detailTab === 'Reviews') && reviewSection}
          <Button className="full-width" onClick={() => book(p)}>Book appointment</Button>
        </div></div>
    }
    if (screen === 'explore') return <div className="mobile-content mobile-page"><h1>Explore care</h1><p className="!text-sm">Fictional Bulacan establishments. Verification reflects demo administrator approval only.</p>
      <button className="location-chip min-h-11 !text-sm" onClick={() => open('location')}><Icon name="location" size={16}/>{location}, Bulacan<Icon name="arrow" size={14}/></button>
      <label className="mobile-search active !text-sm"><Icon name="search"/><input type="search" aria-label="Search providers or services" placeholder="Search providers or services" value={query} onChange={event => setQuery(event.target.value)}/></label>
      <div className="filter-row flex-wrap">{[['All',''],['Veterinary','Veterinary Services'],['Grooming','Pet Grooming Services']].map(([label,category]) => <button className={`${filters.category === category ? 'active' : ''} !min-h-11 !text-sm`} aria-pressed={filters.category === category} key={label} onClick={() => setFilters({...filters,category})}>{label}</button>)}<button className="!min-h-11 !text-sm" onClick={() => open('filters')}><Icon name="settings" size={15}/>Filters</button></div>
      <div className="map-preview" aria-label="Illustrated demo map">{results.slice(0,3).map((p,i) => <button key={p.id} className={`map-pin ${['one','two','three'][i]}`} aria-label={`View ${p.name}`} onClick={() => showProvider(p.id)}><Icon name="location"/></button>)}<Badge tone="info">Demo map · {results.length} results</Badge></div>
      <div className="results-head flex-wrap items-center gap-2 !text-sm"><b>{results.length} verified providers</b><label><span className="sr-only">Sort providers</span><select className="min-h-11" value={sort} onChange={event => setSort(event.target.value)}>{['Nearest','Highest rated','Estimated price','Available schedule'].map(item => <option key={item}>{item}</option>)}</select></label></div>
      {['Veterinary Services','Pet Grooming Services'].map(category => results.some(item => item.category === category) && <section key={category}><SectionHeader title={category}/>{results.filter(item => item.category === category).map(item => providerCard(item))}</section>)}
      {!results.length && <div className="booking-full text-sm"><h2 className="font-extrabold">No providers match</h2><p>Try a different municipality or clear your search and filters.</p><Button variant="outline" onClick={() => { setFilters(defaultFilters); setQuery('') }}>Clear filters</Button></div>}
    </div>
    if (screen === 'bookings') return <div className="mobile-content mobile-page space-y-3 text-sm"><h1>My bookings</h1><div className="segment">{[false,true].map(value => <button key={String(value)} aria-pressed={history === value} className={`${history === value ? 'active' : ''} !min-h-11 !text-sm`} onClick={() => setHistory(value)}>{value ? 'History' : 'Upcoming'}</button>)}</div>{(history ? bookings.filter(item => terminal.includes(item.status)) : upcoming).map(bookingCard)}{!(history ? bookings.some(item => terminal.includes(item.status)) : upcoming.length) && <p>No {history ? 'past' : 'upcoming'} bookings.</p>}{!history && bookings.some(item => item.status === 'Completed') && <><SectionHeader title="Completed" link="View history" onClick={() => setHistory(true)}/>{bookingCard(bookings.find(item => item.status === 'Completed')!)}</>}<Button variant="outline" onClick={() => explore()}>Find pet care</Button></div>
    if (screen === 'pets') return <div className="mobile-content mobile-page"><div className="title-action"><div><h1>My pets</h1><p className="text-sm">Profiles shared only when you book.</p></div><button className="circle-add !min-h-11 !min-w-11" aria-label="Add pet" onClick={() => {setPetId(''); open('pet-form')}}><Icon name="plus"/></button></div>{pets.map((pet,i) => <button className="pet-card-large w-full text-left" key={pet.id} onClick={() => { setPetId(pet.id); open('pet') }}><span className={`pet-photo ${i % 2 ? 'second':''}`}>{pet.name[0]}</span><span className="min-w-0 flex-1 space-y-1"><strong className="block">{pet.name}</strong><span className="block text-sm">{pet.breed} · {pet.species}</span><span className="block text-sm">{pet.weight} kg · {pet.vaccine || 'Vaccination not recorded'}</span>{pet.updated && <span className="block text-sm">Last updated: {dateName(pet.updated)}</span>}</span><Icon name="arrow"/></button>)}<Button className="full-width" variant="outline" icon="plus" onClick={() => { setPetId(''); open('pet-form') }}>Add another pet</Button><div className="privacy-note"><Icon name="shield"/><p className="!text-sm">Pawssible stores basic pet details, not clinical records.</p></div></div>
    return <div className="mobile-content mobile-page"><h1>Profile</h1><div className="profile-card"><div className="profile-avatar">MS</div><div className="min-w-0"><h2>{person.name}</h2><p className="!text-sm break-all">{person.email}</p></div><button className="min-h-11 min-w-11" aria-label="Edit profile" onClick={() => open('personal')}><Icon name="arrow"/></button></div>
      <div className="settings-list">{([['user','Personal information','personal'],['bell','Notification preferences','preferences'],['location','Location settings','location'],['moon','Appearance','theme'],['shield','Privacy and security','privacy'],['file','Help and support','help'],['alert','About Pawssible','about']] as const).map(([icon,label,panel]) => <button key={label} onClick={() => panel === 'theme' ? toggleTheme() : open(panel)}><span><Icon name={icon}/></span><b className="pl-2 !text-sm">{label}</b><Icon name="arrow" size={16}/></button>)}</div><Button variant="outline" className="full-width" onClick={() => open('logout')}>Log out</Button><small className="version !text-sm">Pawssible prototype · Team TechTonic</small></div>
  }
  const bookingSheet = () => <Sheet key={`booking-${step}`} title={['','Select service','Select pet','Choose schedule','Appointment information','Review appointment','Submitting request','Request submitted'][step]} icon={Icon} locked={step === 6} close={() => {setStep(0);setError('')}} footer={step < 6 && <><Button variant="ghost" onClick={() => {setError(''); setStep(step-1)}}>Back</Button><Button disabled={step === 1 && !draft.service || step === 2 && !draft.pet || step === 3 && !draft.time || step === 5 && !draft.consent} className="!whitespace-normal" onClick={advance}>{step === 5 ? 'Submit Appointment Request' : 'Continue'}</Button></>}>
    {step < 6 && <p className="text-[var(--muted)]">Step {step} of 5 · {bookingProvider.name}</p>}{error && <p role="alert">{error}</p>}
    {step === 1 && bookingProvider.services.map(item => <label className={`select-card ${draft.service === item.name ? 'selected':''}`} key={item.name}><input type="radio" name="service" checked={draft.service === item.name} onChange={() => patch({service:item.name})}/><span><strong>{item.name}</strong><br/>{pesos(item.price)} estimate · {item.duration}</span></label>)}
    {step === 2 && <>{pets.map(pet => <label className={`select-card ${draft.pet === pet.id ? 'selected':''}`} key={pet.id}><input type="radio" name="pet" checked={draft.pet === pet.id} onChange={() => patch({pet:pet.id})}/><span><strong>{pet.name}</strong><br/>{pet.breed} · {pet.weight} kg</span></label>)}<Button variant="outline" icon="plus" onClick={() => {setPetId(''); open('pet-form')}}>Create pet profile</Button></>}
    {step === 3 && <SchedulePicker ui={ui} provider={draft.provider} records={bookings} value={draft} set={patch}/>}
    {step === 4 && <div className={inputs}><label><span>Contact number</span><input type="tel" value={draft.contact} onChange={event => patch({contact:event.target.value})}/></label><label><span>Reason for visit or notes (optional)</span><textarea value={draft.notes} maxLength={500} onChange={event => patch({notes:event.target.value})}/></label><p>Only the selected provider receives your booking details in this demo.</p></div>}
    {step === 5 && <><div className="review-summary">{[['Provider',bookingProvider.name],['Service',`${bookingService.name} · ${bookingService.duration}`],['Pet',chosenPet?.name],['Schedule',when(draft)],['Estimated cost',pesos(bookingService.price)],['Payment','Pay at the establishment'],['Accepted methods',bookingProvider.methods.join(', ')]].map(([key,value]) => <div key={key}><span>{key}</span><strong className="text-right">{value}</strong></div>)}</div><p>{bookingProvider.receipts} Pawssible does not issue receipts.</p><p>{policy}</p><p className="rounded-xl bg-[var(--amber-bg)] p-2">Provider approval required. A pending request does not reserve capacity.</p><label className="flex min-h-11 items-center gap-2"><input type="checkbox" checked={draft.consent} onChange={event => patch({consent:event.target.checked})}/>I understand the policy.</label></>}
    {step === 6 && <div role="status" className="loading-state"><span className="spinner"/>Submitting your request…</div>}
    {step === 7 && selectedBooking && <div className="success-state"><span><Icon name="check" size={30}/></span><Badge tone="warning">Pending</Badge><p className="!text-sm">Your appointment request is awaiting provider approval. No slot is reserved yet.</p><div className="reference-box"><b>{selectedBooking.ref}</b><p className="!text-sm">{when(selectedBooking)}</p></div><p className="!text-sm">Notification delivery is simulated. No email was sent.</p><Button className="full-width" onClick={() => {setStep(0);setHistory(false);go('bookings')}}>View appointment</Button><Button variant="ghost" onClick={() => {setStep(0);go('home')}}>Back to home</Button></div>}
  </Sheet>
  const panelTitles: Partial<Record<Overlay,string>> = { filters:'Provider filters', location:'Select location', notifications:'Notifications', preferences:'Notification preferences', pet:selectedPet?.name, 'pet-form':selectedPet ? 'Edit pet profile' : 'Add pet', cancel:'Cancel appointment?', reschedule:'Request a new time', review:'Your review', emergency:'Emergency contacts', privacy:'Privacy and security', terms:'Terms and conditions', delete:'Request account deletion?', personal:'Personal information', help:'Help and support', about:'About Pawssible', logout:'Log out of the demo?', email:'Email preview' }
  const panelContent = () => {
    if (overlay === 'filters') return <div className={inputs}>{([['category','Service category',['Veterinary Services','Pet Grooming Services']],['town','Municipality',municipalities],['distance','Maximum distance (km)',['5','20','30']],['rating','Minimum rating',['4','4.5','4.8']],['price','Maximum starting price (₱)',['300','500','1000']]] as const).map(([key,label,choices]) => <label key={key}><span>{label}</span><select value={filters[key]} onChange={event => setFilters({...filters,[key]:event.target.value})}><option value="">Any</option>{choices.map(value => <option key={value}>{value}</option>)}</select></label>)}<label className="!flex-row items-center"><input className="!w-4 !min-h-0" type="checkbox" checked={filters.available} onChange={event => setFilters({...filters,available:event.target.checked})}/>Available appointments only</label><Button onClick={close}>View {results.length} results</Button></div>
    if (overlay === 'location') return <div className={inputs}><p>Choose a municipality manually. Location access is not required.</p><label><span>Municipality</span><select value={location} onChange={event => setLocation(event.target.value)}>{municipalities.map(item => <option key={item}>{item}</option>)}</select></label><Button variant="outline" onClick={() => {setLocationMessage('Checking permission…'); if (!navigator.geolocation) {setLocationMessage('Location is unavailable. Select a municipality manually.');return} navigator.geolocation.getCurrentPosition(() => setLocationMessage('Location access granted. This demo uses manually selected municipalities.'), () => setLocationMessage('Location permission denied or unavailable. Select a municipality manually.'), { timeout: 6000 })}}>Use device location</Button><p role="status">{locationMessage}</p><Button onClick={close}>Use selected location</Button></div>
    if (overlay === 'notifications') return <><p>Demo delivery · no real email is sent.</p><div className="flex flex-wrap gap-2"><Button variant="outline" onClick={() => setRead(events.map(item => item.id))}>Mark all as read</Button><Button variant="ghost" onClick={() => open('preferences')}>Preferences</Button></div>{events.filter(item => item.security || preferences.inApp || preferences.email).map(item => <article className={`notification-item !block rounded-xl ${unread.includes(item) ? 'unread' : ''}`} key={item.id}><strong className="!text-sm">{item.title}</strong><p className="!text-sm">{item.message}</p>{item.booking && <p className="!text-sm">{item.booking.ref} · {when(item.booking)}</p>}<div className="flex flex-wrap gap-2">{(preferences.email || item.security) && <Button variant="outline" onClick={() => openEmail(item)}>Email preview</Button>}{unread.includes(item) && <Button variant="ghost" onClick={() => setRead([...read,item.id])}>Mark read</Button>}</div></article>)}</>
    if (overlay === 'email' && email) return <BrandedEmail ui={ui} event={email} onAction={() => { if (email.booking) {setHistory(terminal.includes(bookings.find(item => item.ref === email.booking?.ref)?.status ?? ''));go('bookings')} else go('profile') }}/>
    if (overlay === 'preferences') return <><p>Choose how you see simulated appointment updates. Account security notices stay enabled.</p>{(['email','inApp'] as const).map(key => <label key={key} className="flex min-h-11 items-center gap-2"><input type="checkbox" role="switch" checked={preferences[key]} onChange={event => setPreferences({...preferences,[key]:event.target.checked})}/>{key === 'email' ? 'Email previews' : 'In-app notifications'}</label>)}<Button onClick={() => {close();setMessage('Notification preferences saved for this session.')}}>Done</Button></>
    if (overlay === 'pet-form') return <PetForm pet={selectedPet} onSave={pet => {setPets(previous => previous.some(item => item.id === pet.id) ? previous.map(item => item.id === pet.id ? pet : item) : [...previous,pet]); if (step) patch({pet:pet.id}); close();setMessage('Pet profile saved.')}}/>
    if (overlay === 'pet' && selectedPet) return <><p>{selectedPet.species} · {selectedPet.breed} · {selectedPet.sex || 'Sex not recorded'}{selectedPet.age && ` · ${selectedPet.age} years`}</p><p>Weight: {selectedPet.weight} kg</p><p>Vaccination: {selectedPet.vaccine || 'Not recorded'}</p>{selectedPet.updated && <p>Last updated: {dateName(selectedPet.updated)}</p>}<p>Allergies: {selectedPet.allergies || 'None recorded'}</p><Button variant="outline" onClick={() => open('pet-form')}>Edit pet</Button><h3 className="font-extrabold">Appointment history</h3>{bookings.filter(item => item.pet === selectedPet.id).map(item => <p key={item.ref}>{item.service} · {when(item)} · {item.status}</p>)}{!bookings.some(item => item.pet === selectedPet.id) && <p>No appointments recorded.</p>}</>
    if (overlay === 'cancel' && selectedBooking) return <><p>{selectedBooking.ref} · {when(selectedBooking)}</p><p>Cancelling releases any confirmed slot. No automatic penalties apply.</p><Button variant="outline" onClick={close}>Keep appointment</Button> <Button variant="danger" onClick={() => {changeBooking(selectedBooking,'cancel');setHistory(true);close();setMessage('Appointment cancelled.')}}>Confirm cancellation</Button></>
    if (overlay === 'reschedule' && selectedBooking) return <><p>The current schedule stays in place until the provider approves a new time.</p><SchedulePicker ui={ui} provider={selectedBooking.provider} records={bookings} value={changeSlot} set={setChangeSlot} exclude={selectedBooking.ref}/><Button disabled={!changeSlot.time || (changeSlot.day === selectedBooking.day && changeSlot.time === selectedBooking.time)} onClick={() => {changeBooking(selectedBooking,'reschedule',changeSlot);close();setMessage('Rescheduling request submitted.')}}>Send rescheduling request</Button></>
    if (overlay === 'review' && selectedBooking?.status === 'Completed') {
      const prior = reviews.find(item => item.ref === selectedBooking.ref)
      return <form className={inputs} onSubmit={event => {event.preventDefault();const data = new FormData(event.currentTarget);saveReview({ref:selectedBooking.ref,rating:Number(data.get('rating')),text:String(data.get('feedback')).trim(),date:localDay()});close();setMessage(prior ? 'Review updated.' : 'Review submitted. It now appears on the provider profile.')}}><p>{providerFor(selectedBooking.provider).name} · {selectedBooking.service}</p><fieldset><legend>Rating</legend><div className="flex flex-wrap gap-2">{[1,2,3,4,5].map(value => <label className="min-h-11 min-w-10 items-center" key={value}><input className="!min-h-0 !w-4" type="radio" required name="rating" value={value} defaultChecked={prior?.rating === value}/><span>{value} ★</span></label>)}</div></fieldset><label><span>Feedback (optional)</span><textarea name="feedback" maxLength={500} defaultValue={prior?.text}/></label><button className="btn btn-primary" type="submit">{prior ? 'Save review' : 'Submit review'}</button></form>
    }
    if (overlay === 'emergency') return <><p>Pawssible does not provide emergency dispatch, diagnosis, or guaranteed emergency availability. For urgent concerns, call a veterinary establishment directly.</p>{directory.filter(item => item.category === 'Veterinary Services').map(item => <article className="booking-full space-y-2" key={item.id}><strong>{item.name}</strong><p>{item.address} · {item.hours}</p><p>{item.phone} · Demo contact</p><div className="flex flex-wrap gap-2">{detailsLink('Call clinic',`tel:${item.phone.replace(/ /g,'')}`,'user')}{detailsLink('Directions',directions(item),'location')}</div></article>)}</>
    if (overlay === 'personal') return <form className={inputs} onSubmit={event => {event.preventDefault();const data=new FormData(event.currentTarget);setPerson({name:String(data.get('name')).trim(),email:String(data.get('email')),phone:String(data.get('phone'))});close();setMessage('Profile saved for this session.')}}>{([['name','Name','text'],['email','Email','email'],['phone','Phone','tel']] as const).map(([key,label,type]) => <label key={key}><span>{label}</span><input name={key} type={type} required defaultValue={person[key]}/></label>)}<button className="btn btn-primary" type="submit">Save profile</button></form>
    if (overlay === 'privacy') return <><h3 className="font-extrabold">Privacy policy</h3><p>This demo stores profile, pet and booking information in the current browser session only. Do not enter real personal or medical data.</p><Button variant="outline" onClick={() => open('terms')}>Terms and conditions</Button><Button variant="danger" disabled={deletion} onClick={() => open('delete')}>{deletion ? 'Demo request recorded' : 'Request account deletion'}</Button></>
    if (overlay === 'delete') return <><p>This records a demo deletion request. It does not contact a real account service.</p><Button variant="danger" onClick={() => {setDeletion(true);open('privacy');setMessage('Demo deletion request recorded.')}}>Confirm deletion request</Button></>
    if (overlay === 'terms') return <p>Pawssible helps find care and request appointments. Providers approve bookings, perform services and take payment directly. Prices are estimates. {policy}</p>
    if (overlay === 'logout') return <><p>No credentials are used in this prototype.</p><Button variant="outline" onClick={close}>Stay signed in</Button> <Button onClick={() => {setSignedOut(true);close()}}>Log out</Button></>
    if (overlay === 'help') return <p>Prototype support contact: <a className="underline" href={`mailto:${support}`}>{support}</a>.</p>
    return <><Logo small/><p>Making Better Pet Care Pawssible. A fictional Bulacan prototype by Team TechTonic.</p></>
  }
  const modalOpen = !!overlay || !!step
  return <main className="mobile-stage owner-stage"><div className="prototype-note"><Badge tone="info">Pet Owner Android App</Badge><h1>Mobile care, designed around pet parents</h1><p>Use the bottom navigation and complete a connected booking request.</p></div><div className="phone-frame">
    <div className="phone-status" inert={modalOpen}><span>9:41</span><Logo small/><button aria-label={`Notifications${unread.length ? ` (${unread.length} unread)` : ''}`} className="!min-h-11 !min-w-11" onClick={() => open('notifications')}><Icon name="bell" size={19}/>{unread.length > 0 && <i/>}</button></div>
    <div className="phone-scroll" ref={scroll} inert={modalOpen}>{message && <p role="status" className="mx-4 mt-3 rounded-xl bg-[var(--green-bg)] p-3 text-sm">{message}</p>}{body()}</div>
    <nav className="bottom-nav" aria-label="Pet owner navigation" inert={modalOpen || signedOut}>{nav.map(([key,label]) => <button aria-current={screen === key ? 'page' : undefined} className={screen===key?'active':''} key={key} onClick={() => go(key)}><Icon name={key === 'explore' ? 'search' : key === 'bookings' ? 'calendar' : key === 'pets' ? 'pet' : key === 'profile' ? 'user' : 'home'}/><span className="!text-xs">{label}</span>{key==='bookings' && (upcoming.some(item => item.status === 'Pending') || legacyStatus === 'Pending') && <i/>}</button>)}</nav>
    {overlay ? <Sheet key={overlay} title={panelTitles[overlay] ?? 'Pawssible'} icon={Icon} close={close}>{panelContent()}</Sheet> : step > 0 && bookingSheet()}
  </div></main>
}
