import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from 'react'
import ProviderSettings from './ProviderSettings'
import OwnerApp, { BrandedEmail } from './OwnerApp'
import { api, clearSession, login, readSession, registerProvider, type ProviderApplication, type Session } from './api'
import { addDays, available, completedSample, dateName, demoEvents, emailSamples, localDay, nextSlot, providerFor, slotStamp, when, type Booking, type BookingStatus, type Event, type Review, type Schedule } from './ownerData'
import pawssibleLogo from './assets/pawssible-logo.png'
import petsHero from './assets/pets-hero.png'
import './auth-landing.css'

type Role = 'landing' | 'overview' | 'system' | 'owner' | 'provider' | 'admin' | 'emails'
type Status = 'Pending' | 'Confirmed' | 'Checked in' | 'In service' | 'Ready for pickup' | 'Completed' | 'Cancelled' | 'Rejected' | 'No-show' | 'Approved'
type OwnerUpdate = { id: number; owner: string; title: string; message: string }
type Visit = typeof appointments[number]
const visitSteps: Partial<Record<Status, [string, Status]>> = {
  Confirmed: ['Check in', 'Checked in'],
  'Checked in': ['Start service', 'In service'],
  'In service': ['Mark ready for pickup', 'Ready for pickup'],
  'Ready for pickup': ['Complete visit', 'Completed'],
}

const services = [
  { name: 'General Consultation', category: 'Veterinary Services', price: '₱350', duration: '30 min', active: true },
  { name: 'Vaccination', category: 'Veterinary Services', price: '₱600', duration: '25 min', active: true },
  { name: 'Routine Wellness Checkup', category: 'Veterinary Services', price: '₱450', duration: '40 min', active: true },
  { name: 'Full Grooming', category: 'Pet Grooming Services', price: '₱650', duration: '90 min', active: true },
  { name: 'Bath and Blow-dry', category: 'Pet Grooming Services', price: '₱450', duration: '60 min', active: true },
  { name: 'Nail Trimming', category: 'Pet Grooming Services', price: '₱180', duration: '20 min', active: false },
]

const appointments = [
  { ref: 'PWS-240615-018', owner: 'Maria Santos', pet: 'Mochi', service: 'General Consultation', date: 'Jun 15, 2026', time: '10:30 AM', price: '₱350', status: 'Pending' as Status },
  { ref: 'PWS-240615-014', owner: 'Carlo Reyes', pet: 'Bruno', service: 'Vaccination', date: 'Jun 15, 2026', time: '1:00 PM', price: '₱600', status: 'Confirmed' as Status },
  { ref: 'PWS-240615-009', owner: 'Ana Cruz', pet: 'Luna', service: 'Wellness Checkup', date: 'Jun 15, 2026', time: '3:30 PM', price: '₱450', status: 'Confirmed' as Status },
  { ref: 'PWS-240614-031', owner: 'Luis Garcia', pet: 'Max', service: 'General Consultation', date: 'Jun 14, 2026', time: '11:00 AM', price: '₱350', status: 'Completed' as Status },
]

const Icon = ({ name, size = 20 }: { name: string; size?: number }) => {
  const paths: Record<string, ReactNode> = {
    home: <><path d="m3 11 9-8 9 8" /><path d="M5 10v10h14V10M9 20v-6h6v6" /></>,
    search: <><circle cx="11" cy="11" r="7" /><path d="m16 16 4 4" /></>,
    calendar: <><rect x="3" y="5" width="18" height="16" rx="3" /><path d="M8 3v4m8-4v4M3 10h18" /></>,
    pet: <><ellipse cx="7" cy="7" rx="2" ry="3" /><ellipse cx="17" cy="7" rx="2" ry="3" /><ellipse cx="5" cy="13" rx="2" ry="2.5" /><ellipse cx="19" cy="13" rx="2" ry="2.5" /><path d="M8 19c.5-3 2-4.5 4-4.5s3.5 1.5 4 4c.5 3-2 3.3-4 2.2-2 1.1-4.5.8-4-1.7Z" /></>,
    user: <><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></>,
    bell: <><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4" /></>,
    location: <><path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z" /><circle cx="12" cy="10" r="2.5" /></>,
    arrow: <path d="m9 18 6-6-6-6" />,
    back: <path d="m15 18-6-6 6-6" />,
    star: <path d="m12 2.5 3 6.1 6.8 1-4.9 4.8 1.2 6.7-6.1-3.2-6.1 3.2 1.2-6.7-4.9-4.8 6.8-1Z" />,
    check: <path d="m5 12 4 4L19 6" />,
    clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
    chart: <><path d="M4 20V10m6 10V4m6 16v-7m4 7H2" /></>,
    users: <><circle cx="9" cy="8" r="4" /><path d="M2 21a7 7 0 0 1 14 0m2-10a4 4 0 0 1 0 8" /></>,
    briefcase: <><rect x="3" y="7" width="18" height="13" rx="2" /><path d="M8 7V4h8v3m-13 5h18" /></>,
    settings: <><circle cx="12" cy="12" r="3" /><path d="M19 12a7 7 0 0 0-.1-1l2-1.5-2-3.4-2.3 1A8 8 0 0 0 15 6l-.3-2.5h-4L10.4 6a8 8 0 0 0-1.7 1L6.4 6 4.5 9.5l2 1.5a7 7 0 0 0 0 2l-2 1.5L6.4 18l2.3-1a8 8 0 0 0 1.7 1l.3 2.5h4L15 18a8 8 0 0 0 1.7-1l2.3 1 2-3.5-2-1.5a7 7 0 0 0 .1-1Z" /></>,
    file: <><path d="M6 2h8l4 4v16H6Z" /><path d="M14 2v5h5M9 13h6m-6 4h6" /></>,
    shield: <><path d="M12 2 20 5v6c0 5-3.5 9-8 11-4.5-2-8-6-8-11V5Z" /><path d="m8 12 3 3 5-6" /></>,
    menu: <path d="M4 7h16M4 12h16M4 17h16" />,
    close: <path d="m6 6 12 12M18 6 6 18" />,
    moon: <path d="M20 15.5A8.5 8.5 0 0 1 8.5 4 8.5 8.5 0 1 0 20 15.5Z" />,
    plus: <path d="M12 5v14M5 12h14" />,
    alert: <><path d="M12 3 2.5 20h19Z" /><path d="M12 9v5m0 3v.1" /></>,
    more: <><circle cx="5" cy="12" r="1" fill="currentColor" /><circle cx="12" cy="12" r="1" fill="currentColor" /><circle cx="19" cy="12" r="1" fill="currentColor" /></>,
  }
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">{paths[name] || paths.home}</svg>
}

const Button = ({ children, variant = 'primary', icon, onClick, disabled, className = '' }: { children: ReactNode; variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger'; icon?: string; onClick?: () => void; disabled?: boolean; className?: string }) => (
  <button className={`btn btn-${variant} ${className}`} onClick={onClick} disabled={disabled}>{icon && <Icon name={icon} size={18} />}<span>{children}</span></button>
)

const Badge = ({ children, tone = 'neutral' }: { children: ReactNode; tone?: string }) => <span className={`badge badge-${tone}`}>{children}</span>

const StatusBadge = ({ status }: { status: Status | string }) => {
  const tone = status === 'Completed' ? 'success' : status === 'Confirmed' || status === 'Approved' || status in visitSteps ? 'info' : status === 'Pending' ? 'warning' : status === 'No-show' ? 'neutral' : 'danger'
  return <Badge tone={tone}><span className="status-dot" />{status}</Badge>
}

const Logo = ({ small = false }: { small?: boolean }) => <img className={small ? 'brand-logo small' : 'brand-logo'} src={pawssibleLogo} alt="Pawssible" />

const PageTitle = ({ eyebrow, title, copy, action }: { eyebrow?: string; title: string; copy?: string; action?: ReactNode }) => (
  <div className="page-title"><div>{eyebrow && <p className="eyebrow">{eyebrow}</p>}<h1>{title}</h1>{copy && <p>{copy}</p>}</div>{action}</div>
)

const EmptyState = ({ title, copy, action, onAction }: { title: string; copy: string; action?: string; onAction?: () => void }) => (
  <div className="empty-state"><span className="empty-icon"><Icon name="pet" size={30} /></span><h3>{title}</h3><p>{copy}</p>{action && <Button variant="outline" onClick={onAction}>{action}</Button>}</div>
)

const SectionHeader = ({ title, link, onClick }: { title: string; link?: string; onClick?: () => void }) => <div className="section-heading"><h2>{title}</h2>{link && <button onClick={onClick}>{link}<Icon name="arrow" size={15} /></button>}</div>

function Overview({ setRole }: { setRole: (role: Role) => void }) {
  return <main className="overview-page">
    <section className="overview-hero">
      <div className="overview-copy"><Badge tone="warning">Phase 3 · System Design & UI/UX</Badge><h1>Making Better Pet Care <span>Pawssible.</span></h1><p>A centralized pet services management and appointment booking experience for pet owners, verified providers, and platform administrators across Bulacan.</p><div className="hero-actions"><Button onClick={() => setRole('owner')}>Explore the prototype</Button><Button variant="outline" onClick={() => setRole('system')}>View design system</Button></div><div className="trust-row"><span><Icon name="shield" /> Verified providers</span><span><Icon name="calendar" /> Easy appointments</span><span><Icon name="pet" /> Multiple pet profiles</span></div></div>
      <div className="overview-art"><img src={petsHero} alt="A friendly golden retriever and gray cat" /><div className="floating-card appointment-float"><span className="float-icon"><Icon name="check" /></span><div><b>Appointment confirmed</b><small>Happy Tails · 10:30 AM</small></div></div><div className="floating-card rating-float"><Icon name="star" /><b>4.9</b><small>Trusted care nearby</small></div></div>
    </section>
    <section className="overview-section"><PageTitle eyebrow="One connected platform" title="Purpose-built experiences for every role" copy="Explore production-quality responsive interfaces and linked appointment workflows." />
      <div className="portal-cards">
        <article><span className="portal-icon owner"><Icon name="pet" size={28} /></span><Badge tone="warning">Android · 390 × 844</Badge><h2>Pet Owner Mobile App</h2><p>Discover verified care, manage pets, request appointments, track updates, and review completed services.</p><ul><li>Explore and map discovery</li><li>Six-step booking flow</li><li>Pets, bookings, and notifications</li></ul><Button onClick={() => setRole('owner')}>Open mobile app</Button></article>
        <article><span className="portal-icon provider"><Icon name="briefcase" size={28} /></span><Badge tone="info">Responsive web</Badge><h2>Service Provider Portal</h2><p>Operate appointments, availability, walk-ins, services, customer records, reviews, and reports.</p><ul><li>Capacity-aware calendar</li><li>Appointment approvals</li><li>Operational analytics</li></ul><Button onClick={() => setRole('provider')}>Open provider portal</Button></article>
        <article><span className="portal-icon admin"><Icon name="shield" size={28} /></span><Badge tone="success">Secure responsive web</Badge><h2>Administrator Portal</h2><p>Verify providers, oversee accounts and listings, monitor appointments, and moderate reviews.</p><ul><li>Provider verification</li><li>Platform monitoring</li><li>Audit-friendly moderation</li></ul><Button onClick={() => setRole('admin')}>Open admin portal</Button></article>
      </div>
    </section>
    <footer className="overview-footer"><Logo small /><p>Designed by Team TechTonic · Prototype data is fictional · Bulacan, Philippines</p></footer>
  </main>
}

function DesignSystem() {
  return <main className="canvas-page"><PageTitle eyebrow="01 — Brand identity and design system" title="Pawssible foundations" copy="Reusable tokens and accessible components shared across owner, provider, administrator, and email experiences." />
    <div className="ds-grid">
      <section className="ds-card wide"><SectionHeader title="Brand identity" /><div className="brand-demo"><Logo /><div><h3>Making Better Pet Care Pawssible.</h3><p>Warm, trustworthy, modern, and pet-centered. Official marks remain unmodified.</p></div></div></section>
      <section className="ds-card"><SectionHeader title="Color tokens" /><div className="swatches">{[['Golden Orange','#FF9F1C'],['Burnt Orange','#E85D04'],['Golden Yellow','#FFD166'],['Chocolate Brown','#592A14'],['Caramel Brown','#B96B40'],['Warm Cream','#FFF4E0']].map(([name,hex]) => <div key={name}><span style={{ background: hex }} /><b>{name}</b><small>{hex}</small></div>)}</div></section>
      <section className="ds-card"><SectionHeader title="Typography" /><div className="type-specimen"><h1>Display · Nunito Extra Bold</h1><h2>Heading · Nunito Bold</h2><p>Body copy uses Inter for highly readable forms, tables, supporting information, and appointment details.</p><small>Supporting text · 12 px</small></div></section>
      <section className="ds-card"><SectionHeader title="Buttons and actions" /><div className="component-row"><Button>Primary action</Button><Button variant="secondary">Secondary</Button><Button variant="outline">Outline</Button><Button variant="ghost">Text button</Button><Button variant="danger">Destructive</Button><Button disabled>Disabled</Button></div></section>
      <section className="ds-card"><SectionHeader title="Status and feedback" /><div className="component-row"><StatusBadge status="Pending" /><StatusBadge status="Confirmed" /><StatusBadge status="Completed" /><StatusBadge status="Rejected" /><StatusBadge status="No-show" /></div><div className="notice info"><Icon name="alert" /><div><b>Informational state</b><p>Every system state pairs color with a readable label and icon.</p></div></div></section>
      <section className="ds-card wide"><SectionHeader title="Form controls and interaction states" /><div className="form-showcase"><label><span>Default input</span><input placeholder="Enter information" /></label><label><span>Focused / selected</span><input className="focus-demo" value="Happy Tails Veterinary Clinic" readOnly /></label><label><span>Error state</span><input className="error-input" value="Invalid email address" readOnly /><small className="error-text">Enter a valid email address.</small></label><label><span>Select menu</span><select defaultValue="Veterinary Services"><option>Veterinary Services</option><option>Pet Grooming Services</option></select></label></div></section>
    </div>
  </main>
}

const providerNav = [
  ['home','Dashboard'],['calendar','Appointments'],['calendar','Calendar'],['users','Walk-ins'],['briefcase','Services'],
  ['users','Customers & Pets'],['star','Reviews'],['chart','Reports'],['bell','Notifications'],['briefcase','Business Profile'],['settings','Settings'],
  ['file','Billing'],['home','Boarding'],['briefcase','Inventory'],
]
const adminNav = [['home','Dashboard'],['users','User Management'],['briefcase','Provider Management'],['shield','Verification Requests'],['briefcase','Service Listings'],['calendar','Appointment Monitoring'],['star','Review Moderation'],['chart','Reports'],['bell','Notifications'],['file','Account Requests'],['settings','Settings']]

function PortalShell({ type, nav, active, setActive, children, providerApproved, session, onLogout }: { type: 'provider'|'admin'; nav: string[][]; active: string; setActive: (s:string)=>void; children: ReactNode; providerApproved?: boolean; session?: Session; onLogout: () => void }) {
  const [collapsed,setCollapsed]=useState(false)
  const name=session?.user.full_name ?? (type==='provider'?'Happy Tails Clinic':'Pawssible Admin')
  const initials=name.split(/\s+/).slice(0,2).map(word=>word[0]).join('').toUpperCase()
  return <main className={`portal-shell ${collapsed?'collapsed':''}`}><aside><div className="side-brand"><Logo small /><button onClick={()=>setCollapsed(!collapsed)}><Icon name="menu"/></button></div><div className="portal-label">{type==='provider'?'SERVICE PROVIDER':'ADMINISTRATOR'}</div><nav>{nav.map(([icon,label])=><button className={active===label?'active':''} aria-label={label} aria-current={active===label?'page':undefined} onClick={()=>setActive(label)} key={label}><Icon name={icon}/><span>{label}</span>{label.includes('Verification')&&<Badge tone="warning">6</Badge>}</button>)}</nav><div className="side-support"><Icon name="alert"/><div><b>Need help?</b><small>Open support center</small></div></div></aside><section className="portal-main"><header className="portal-topbar">{!session&&<span className="portal-preview-label">Static preview</span>}<div className="top-search"><Icon name="search"/><input placeholder="Search Pawssible..." /></div><button className="icon-button" aria-label="Notifications"><Icon name="bell"/><i/></button><div className="top-profile"><span>{initials}</span><div><b>{name}</b><small>{type==='provider'?(providerApproved?'Verified provider':'Verification under review'):'Platform administrator'}</small></div><button className="logout-button" onClick={onLogout}>{session?"Log out":"Back to Pawssible"}</button></div></header>{children}</section></main>
}

function StatCard({ icon, label, value, trend, tone='orange' }: { icon:string; label:string; value:string; trend?:string; tone?:string }) {
  return <article className="stat-card"><span className={`stat-icon ${tone}`}><Icon name={icon}/></span><div><p>{label}</p><h3>{value}</h3>{trend&&<small>{trend}</small>}</div></article>
}

function PawServiceIllustration({ type }: { type:'vet'|'grooming'|'provider' }) {
  return <svg className="paw-service-illustration" viewBox="0 0 240 120" aria-hidden="true">
    <ellipse cx="120" cy="105" rx="78" ry="7" fill="#d68b50" opacity=".2"/>
    <g stroke="#86491f" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      {type==='vet'?<>
        <path d="M65 49 120 17l55 32v52H65Z" fill="#fff4de"/>
        <path d="m58 51 62-37 62 37" fill="none" stroke="#b65f26" strokeWidth="5"/>
        <rect x="107" y="68" width="26" height="33" rx="5" fill="#f2b975"/>
        <rect x="77" y="60" width="19" height="20" rx="4" fill="#ffd191"/>
        <rect x="144" y="60" width="19" height="20" rx="4" fill="#ffd191"/>
        <path d="M114 36h12v7h7v11h-7v7h-12v-7h-7V43h7Z" fill="#df803b" stroke="#b65f26"/>
      </>:type==='grooming'?<>
        <g transform="rotate(-24 118 62)"><rect x="108" y="54" width="22" height="49" rx="10" fill="#e9a36d"/>
          <rect x="80" y="23" width="78" height="39" rx="17" fill="#fff0da"/>
          <path d="M91 32v20m10-23v26m11-27v28m11-28v28m11-26v24m11-20v17" stroke="#b65f26"/>
        </g><circle cx="165" cy="34" r="8" fill="#fff5e8"/><circle cx="179" cy="55" r="5" fill="#fff5e8"/><circle cx="70" cy="45" r="5" fill="#fff5e8"/>
      </>:<>
        <rect x="72" y="28" width="96" height="73" rx="12" fill="#fff3dc"/>
        <path d="M72 45h96v-5q0-12-12-12H84q-12 0-12 12Z" fill="#e7a661"/>
        <path d="M94 22v13m52-13v13" strokeWidth="5"/>
        <path d="m104 72 12 12 25-27" fill="none" stroke="#b65f26" strokeWidth="6"/>
      </>}
    </g>
    <g fill="#bf6b30" opacity=".8"><path d="m48 25 3 7 7 3-7 3-3 7-3-7-7-3 7-3Z"/><circle cx="189" cy="74" r="3"/></g>
  </svg>
}

function PortalGate({ onAuthenticated, onBack }: { onAuthenticated:(session:Session|null)=>void; onBack?:()=>void }) {
  const [screen,setScreen]=useState<'home'|'form'|'admin-preview'|'provider-preview'>('home')
  const [mode,setMode]=useState<'login'|'register'>('login')
  const [busy,setBusy]=useState(false)
  const [error,setError]=useState('')
  const [showPassword,setShowPassword]=useState(false)
  const passwordId=useId()
  const title=mode==='register'?'Create your provider account':'Welcome back'
  const openForm=(next:'login'|'register')=>{setMode(next);setError('');setShowPassword(false);setScreen('form');window.scrollTo(0,0)}
  const goHome=()=>{setScreen('home');setError('');setShowPassword(false);window.scrollTo(0,0)}
  const submit=async (event:FormEvent<HTMLFormElement>)=>{
    event.preventDefault();setError('');setBusy(true)
    const values=new FormData(event.currentTarget)
    const value=(key:string)=>String(values.get(key)||'').trim()
    try {
      let session:Session
      if(mode==='login') {
        session=await login(value('email'),String(values.get('password')||''))
      } else {
        session=await registerProvider({ownerName:value('ownerName'),businessName:value('businessName'),email:value('email'),password:String(values.get('password')||''),phone:value('phone'),address:value('address'),municipality:value('municipality'),category:value('category'),description:value('description')} satisfies ProviderApplication)
      }
      onAuthenticated(session)
    } catch(e) { setError(e instanceof Error?e.message:'The request could not be completed.') }
    finally { setBusy(false) }
  }
  if(screen==='admin-preview'||screen==='provider-preview') {
    return <PortalPreview key={screen} type={screen==='admin-preview'?'admin':'provider'} onClose={goHome}/>
  }
  return <main className="auth-landing">
    <header className="auth-site-header">
      <button type="button" className="auth-brand-button" onClick={goHome} aria-label="Pawssible home"><Logo small/><span className="paw-brand-name">Pawssible<small>Pet care platform</small></span></button>
      <nav className="auth-navigation" aria-label="Account navigation">
        {screen==='home'&&<div className="paw-page-links"><a href="#paw-about-title">About</a><a href="#paw-services">Services</a><a href="#paw-how">How it works</a><a href="#paw-previews">Previews</a></div>}
        <button type="button" className="auth-nav-login" onClick={()=>openForm('login')}>Login</button>
        <button type="button" className="auth-nav-register" onClick={()=>openForm('register')}>Register</button>
      </nav>
    </header>
    {screen==='home'?<div className="paw-home">
      <section className="paw-home-hero" aria-labelledby="paw-home-title">
        <div className="paw-home-copy">
          <div className="auth-story-kicker"><Icon name="pet" size={16}/> LOCAL PET CARE PLATFORM</div>
          <h1 id="paw-home-title">Better pet care,<br/><span>together.</span></h1>
          <p>Connect with pet care services and manage your business in one welcoming Pawssible workspace.</p>
          <div className="paw-home-actions">
            <button type="button" className="auth-nav-register" onClick={()=>openForm('register')}>Register as a provider <Icon name="arrow" size={18}/></button>
            <button type="button" className="auth-nav-login" onClick={()=>openForm('login')}>Login</button>
          </div>
          <a className="paw-preview-jump" href="#paw-previews">Explore dashboard previews <Icon name="arrow" size={16}/></a>
          <div className="paw-hero-location"><Icon name="location" size={16}/> Serving Bulacan, Philippines</div>
        </div>
        <div className="paw-home-art">
          <div className="paw-art-orbit" aria-hidden="true"/>
          <span className="paw-sparkle paw-sparkle-one" aria-hidden="true">✦</span><span className="paw-sparkle paw-sparkle-two" aria-hidden="true">✧</span>
          <div className="paw-art-frame"><img src={petsHero} alt="A golden retriever and a gray cat"/></div>
          <span className="paw-art-badge"><Icon name="pet" size={18}/> Pet care, together</span>
        </div>
      </section>
      <div className="paw-feature-strip" aria-label="Platform features">
        <span><Icon name="shield" size={19}/> Veterinary services</span><i aria-hidden="true"/>
        <span><Icon name="pet" size={19}/> Pet grooming</span><i aria-hidden="true"/>
        <span><Icon name="calendar" size={19}/> Appointment requests</span><i aria-hidden="true"/>
        <span><Icon name="location" size={19}/> Bulacan providers</span>
      </div>
      <section className="paw-home-about" aria-labelledby="paw-about-title">
        <div className="paw-about-heading"><span className="auth-eyebrow">ABOUT PAWSSIBLE</span><h2 id="paw-about-title">What is Pawssible?</h2><p>Pawssible brings pet owners and local pet care providers together in one platform.</p></div>
        <div className="paw-about-grid" id="paw-services">
          <article><div className="paw-service-art"><PawServiceIllustration type="vet"/></div><div className="paw-card-copy"><span className="paw-service-icon"><Icon name="shield" size={19}/></span><h3>Veterinary care</h3><p>Explore veterinary services and request appointments for your pets.</p></div></article>
          <article><div className="paw-service-art"><PawServiceIllustration type="grooming"/></div><div className="paw-card-copy"><span className="paw-service-icon"><Icon name="pet" size={19}/></span><h3>Pet grooming</h3><p>Discover grooming services for your pet's everyday care.</p></div></article>
          <article><div className="paw-service-art"><PawServiceIllustration type="provider"/></div><div className="paw-card-copy"><span className="paw-service-icon"><Icon name="briefcase" size={19}/></span><h3>Provider workspace</h3><p>Service providers can register and manage appointment requests.</p></div></article>
        </div>
      </section>
      <section className="paw-how" id="paw-how" aria-labelledby="paw-how-title">
        <div className="paw-about-heading"><span className="auth-eyebrow">GETTING STARTED</span><h2 id="paw-how-title">How Pawssible works</h2><p>A simple path from joining the platform to managing requests.</p></div>
        <div className="paw-steps">
          <article><span>01</span><h3>Register your business</h3><p>Service providers submit their business details for review.</p></article>
          <article><span>02</span><h3>Get reviewed</h3><p>An administrator reviews the provider application.</p></article>
          <article><span>03</span><h3>Manage appointments</h3><p>Approved providers can manage incoming appointment requests.</p></article>
        </div>
      </section>
      <section className="paw-faq" aria-labelledby="paw-faq-title">
        <div className="paw-about-heading"><span className="auth-eyebrow">COMMON QUESTIONS</span><h2 id="paw-faq-title">Good to know</h2></div>
        <div className="paw-faq-list">
          <details><summary>Who can register?</summary><p>Veterinary and pet grooming service providers can submit a business application.</p></details>
          <details><summary>How do administrators sign in?</summary><p>Administrators and service providers use the same Login page with their existing accounts.</p></details>
          <details><summary>Where is Pawssible available?</summary><p>Pawssible focuses on pet care services in Bulacan, Philippines.</p></details>
        </div>
      </section>
      <section className="paw-preview-links" id="paw-previews" aria-labelledby="paw-preview-title">
        <div className="paw-about-heading"><span className="auth-eyebrow">EXPLORE THE WORKSPACES</span><h2 id="paw-preview-title">Dashboard previews</h2><p>Explore sample dashboards without signing in. All information shown is fictional.</p></div>
        <div className="paw-preview-buttons">
          <button type="button" className="auth-nav-login" onClick={()=>{setScreen('admin-preview');window.scrollTo(0,0)}}><Icon name="shield" size={18}/> Preview Admin <Icon name="arrow" size={16}/></button>
          <button type="button" className="auth-nav-login" onClick={()=>{setScreen('provider-preview');window.scrollTo(0,0)}}><Icon name="briefcase" size={18}/> Preview Service Provider <Icon name="arrow" size={16}/></button>
        </div>
      </section>
      <section className="paw-home-cta">
        <div><span className="auth-eyebrow">PAWSSIBLE PROVIDERS</span><h2>Ready to join Pawssible?</h2><p>Register your pet care business or return to your workspace.</p></div>
        <div className="paw-home-actions"><button type="button" className="auth-nav-register" onClick={()=>openForm('register')}>Register <Icon name="arrow" size={18}/></button><button type="button" className="auth-nav-login" onClick={()=>openForm('login')}>Login</button></div>
      </section>
    </div>:<div className="paw-form-wrap">
      <div className="auth-layout paw-form-layout">
        <section className="auth-story" aria-label="About Pawssible">
          <div className="auth-story-copy"><div className="auth-story-kicker"><Icon name="pet" size={16}/> PAWSSIBLE PET CARE</div><h1>Better pet care, <span>together.</span></h1><p>A welcoming workspace for the people who care for pets across Bulacan.</p><div className="auth-story-tags"><span><Icon name="shield" size={16}/> Veterinary care</span><span><Icon name="pet" size={16}/> Pet grooming</span></div></div>
          <div className="auth-story-art"><img src={petsHero} alt="A golden retriever and a gray cat"/></div>
        </section>
      <section className="auth-panel" aria-label="Pawssible account access">
        <button type="button" className="paw-form-back" onClick={goHome}><Icon name="back" size={16}/> Back to home</button>
        <div className="auth-panel-heading"><span className="auth-eyebrow">PAWSSIBLE WORKSPACE</span><h2>{title}</h2><p>{mode==='login'?'Sign in to your admin or service provider workspace.':'Register your business to join Pawssible.'}</p></div>
    <form key={mode} className={`auth-form ${mode==='register'?'auth-form-register':''}`} onSubmit={submit}>
      {mode==='register'&&<><label><span>Owner full name</span><input name="ownerName" required maxLength={120} autoComplete="name"/></label><label><span>Business name</span><input name="businessName" required maxLength={160}/></label></>}
      <label><span>Email address</span><input name="email" type="email" required maxLength={254} autoComplete="email" placeholder="you@example.com"/></label>
      <div className="auth-field"><label htmlFor={passwordId}><span>Password{mode==='register'?' · at least 10 characters':''}</span></label><div className="auth-password-field"><input id={passwordId} name="password" type={showPassword?'text':'password'} required minLength={mode==='register'?10:1} autoComplete={mode==='login'?'current-password':'new-password'} placeholder="Enter your password"/><button type="button" className="auth-visibility" aria-label={showPassword?'Hide password':'Show password'} onClick={()=>setShowPassword(!showPassword)}>{showPassword?'Hide':'Show'}</button></div></div>
      {mode==='register'&&<><label><span>Contact number</span><input name="phone" type="tel" required maxLength={40} autoComplete="tel"/></label><label><span>Business address</span><input name="address" required maxLength={250} autoComplete="street-address"/></label><label><span>Municipality</span><input name="municipality" required maxLength={100}/></label><label><span>Service category</span><select name="category" required defaultValue=""><option value="" disabled>Select a category</option><option>Veterinary Services</option><option>Pet Grooming Services</option></select></label><label><span>Business description</span><textarea name="description" rows={3} maxLength={3000}/></label><p className="auth-note">The application will stay hidden from public search until an administrator approves it. Secure document upload is not connected to this form yet.</p></>}
      {error&&<p className="auth-error" role="alert">{error}</p>}
      <button type="submit" className="auth-submit" disabled={busy}>{busy?'Please wait…':mode==='login'?'Sign in':'Submit provider application'} <Icon name="arrow" size={17}/></button>
    </form>
        <div className="auth-mode-row"><span>{mode==='login'?'New to Pawssible?':'Already have an account?'}</span><button type="button" className="auth-mode" onClick={()=>openForm(mode==='login'?'register':'login')}>{mode==='login'?'Register your business':'Sign in'}</button></div>
      </section>
      </div>
    </div>}
    <footer className="auth-site-footer"><span>© {new Date().getFullYear()} Pawssible</span><span>Making Better Pet Care Pawssible</span></footer>
  </main>
}

function AppointmentTable({ bookingStatus, setBookingStatus, admin=false }: { bookingStatus:Status; setBookingStatus?:(s:Status)=>void; admin?:boolean }) {
  const rows=[{...appointments[0],status:bookingStatus},...appointments.slice(1)]
  return <div className="table-card"><div className="table-tools"><div className="search-field"><Icon name="search"/><input placeholder="Search booking, owner, or pet" /></div><select><option>All statuses</option><option>Pending</option><option>Confirmed</option><option>Completed</option></select><select><option>All services</option><option>Consultation</option><option>Vaccination</option></select><Button variant="outline" icon="calendar">Date range</Button></div><div className="table-scroll"><table><thead><tr><th>Booking reference</th><th>{admin?'Provider':'Pet owner'}</th><th>Pet / Service</th><th>Schedule</th><th>Estimate</th><th>Status</th><th>Actions</th></tr></thead><tbody>{rows.map((a,i)=><tr key={a.ref}><td><b>{a.ref}</b></td><td>{admin?'Happy Tails Clinic':a.owner}</td><td><b>{a.pet}</b><small>{a.service}</small></td><td>{a.date}<small>{a.time}</small></td><td>{a.price}</td><td><StatusBadge status={a.status}/></td><td>{i===0&&a.status==='Pending'&&!admin?<div className="row-actions"><Button onClick={()=>setBookingStatus?.('Confirmed')}>Approve</Button><Button variant="outline" onClick={()=>setBookingStatus?.('Rejected')}>Reject</Button></div>:<button className="more-button"><Icon name="more"/></button>}</td></tr>)}</tbody></table></div><div className="pagination"><span>Showing 1–4 of 38 appointments</span><div><button disabled><Icon name="back"/></button><button className="active">1</button><button>2</button><button>3</button><button><Icon name="arrow"/></button></div></div></div>
}

const demoDay = '2026-06-15'
const shortDate = (day: string) => new Intl.DateTimeFormat('en-PH', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'Asia/Manila' }).format(new Date(`${day}T00:00:00+08:00`))
const pesos = (amount: number) => new Intl.NumberFormat('en-PH', { style: 'currency', currency: 'PHP' }).format(amount)
const followUps = [
  { pet: 'Mochi', care: 'Vaccination', date: '2026-06-19' },
  { pet: 'Bruno', care: 'Deworming', date: '2026-06-22' },
  { pet: 'Luna', care: 'Wellness checkup', date: '2026-06-25' },
]
const petRecords = [
  { pet: 'Mochi', weight: '6.2 kg', allergies: 'Chicken protein reported by owner', vaccine: 'Rabies', given: '2025-06-19', due: '2026-06-19', notes: 'Weight and owner-reported allergy were reviewed during the last wellness visit.' },
  { pet: 'Bruno', weight: '12.8 kg', allergies: 'None reported', vaccine: 'Canine combination', given: '2026-02-06', due: '2027-02-06', notes: 'Prior appointment and vaccination dates were reconciled with the owner’s paper card.' },
  { pet: 'Luna', weight: '4.1 kg', allergies: 'None reported', vaccine: 'Feline combination', given: '2026-03-11', due: '2027-03-11', notes: 'Owner requested a quiet waiting area. Weight recorded at the last visit.' },
  { pet: 'Max', weight: '18.4 kg', allergies: 'None reported', vaccine: 'Rabies', given: '2026-01-20', due: '2027-01-20', notes: 'Existing records reviewed and a follow-up copy provided to the owner.' },
]
const walkInPriorities = ['Normal', 'Urgent', 'Emergency'] as const
const walkInStatuses = ['Waiting', 'In service', 'Ready for pickup', 'Completed', 'Cancelled'] as const
const walkInStaff = ['Dr. Elena Ramos', 'Dr. Nico Lim', 'Jessa Cruz', 'Unassigned']
const walkInServices = services.filter(service => service.active)
const walkInCustomers = [
  { species: 'Dog', breed: 'Shih Tzu', age: '3', contact: '0900 000 0101' },
  { species: 'Dog', breed: 'Beagle', age: '5', contact: '0900 000 0102' },
  { species: 'Cat', breed: 'Domestic Shorthair', age: '2', contact: '0900 000 0103' },
  { species: 'Dog', breed: 'Aspin', age: '6', contact: '0900 000 0104' },
].map((customer, index) => ({ ...customer, pet: petRecords[index].pet, owner: appointments[index].owner, weight: petRecords[index].weight.replace(' kg', ''), record: petRecords[index].pet }))
type WalkInProfile = Omit<typeof walkInCustomers[number], 'record'>
type WalkInStatus = typeof walkInStatuses[number]
type WalkIn = WalkInProfile & { record?: string; id: number; date: string; arrival: number; started?: number; reason: string; notes: string; service: string; staff: string; priority: typeof walkInPriorities[number]; status: WalkInStatus }
type WalkInDraft = Omit<WalkIn, 'id' | 'date' | 'arrival' | 'started' | 'status'>
const nextWalkIn: Partial<Record<WalkInStatus, [string, WalkInStatus]>> = {
  Waiting: ['Start service', 'In service'],
  'In service': ['Mark ready for pickup', 'Ready for pickup'],
  'Ready for pickup': ['Complete visit', 'Completed'],
}
const seedWalkIns: WalkIn[] = [
  { ...walkInCustomers[3], id: 1, date: demoDay, arrival: 490, started: 502, reason: 'Routine wellness visit', notes: 'Visit summary shared with the owner.', service: 'Routine Wellness Checkup', staff: 'Dr. Nico Lim', priority: 'Normal', status: 'Completed' },
  { ...walkInCustomers[2], id: 2, date: demoDay, arrival: 530, started: 547, reason: 'Scheduled vaccine follow-up', notes: 'Owner brought the previous vaccination card.', service: 'Vaccination', staff: 'Dr. Elena Ramos', priority: 'Normal', status: 'Ready for pickup' },
  { ...walkInCustomers[1], id: 3, date: demoDay, arrival: 568, started: 579, reason: 'Owner requested a consultation', notes: 'Owner remains on site.', service: 'General Consultation', staff: 'Dr. Nico Lim', priority: 'Urgent', status: 'In service' },
  { ...walkInCustomers[0], id: 4, date: demoDay, arrival: 612, reason: 'Owner requested immediate attention after a fall', notes: 'Priority was set manually by reception.', service: 'General Consultation', staff: 'Dr. Elena Ramos', priority: 'Emergency', status: 'Waiting' },
  { ...walkInCustomers[2], id: 5, date: '2026-06-14', arrival: 620, started: 634, reason: 'Bath and brush', notes: 'Pickup completed at the front desk.', service: 'Bath and Blow-dry', staff: 'Jessa Cruz', priority: 'Normal', status: 'Completed' },
]
const walkInNumber = (id: number) => `WI-${String(id).padStart(3, '0')}`
const walkInTime = (minutes: number) => `${Math.floor(minutes / 60) % 12 || 12}:${String(minutes % 60).padStart(2, '0')} ${minutes >= 720 ? 'PM' : 'AM'}`
const emptyWalkInFilters = { date: '', status: '', service: '', staff: '', priority: '' }
const walkInFormStyle = 'form-stack [&_input]:!text-sm [&_select]:!text-sm [&_textarea]:!text-sm [&_label>span]:!text-sm'

function WalkInIntake({ close, onSave, full }: { close: () => void; onSave: (draft: WalkInDraft) => void; full: boolean }) {
  const [lookup, setLookup] = useState('')
  const [profile, setProfile] = useState<WalkInProfile>({ owner: '', contact: '', pet: '', species: '', breed: '', age: '', weight: '' })
  const search = lookup.trim().toLowerCase()
  const matches = search ? walkInCustomers.filter(item => `${item.owner} ${item.pet}`.toLowerCase().includes(search)) : []
  const activeCustomer = walkInCustomers.find(item => item.owner.toLowerCase() === profile.owner.trim().toLowerCase() && item.pet.toLowerCase() === profile.pet.trim().toLowerCase() && item.contact.replace(/\D/g, '') === profile.contact.replace(/\D/g, ''))
  const fields: { key: Exclude<keyof WalkInProfile,'species'>; label: string; type: string }[] = [
    { key: 'owner', label: 'Owner name', type: 'text' }, { key: 'contact', label: 'Contact number', type: 'tel' },
    { key: 'pet', label: 'Pet name', type: 'text' }, { key: 'breed', label: 'Breed', type: 'text' },
    { key: 'age', label: 'Age (years)', type: 'number' }, { key: 'weight', label: 'Weight (kg)', type: 'number' },
  ]
  return <ProviderDialog title="Add walk-in" close={close}>
    <div className={`${walkInFormStyle} mb-4 rounded-xl bg-[var(--surface-2)] p-3`}>
      <label><span>Find an existing customer or pet</span><input type="search" value={lookup} placeholder="Search by owner or pet name" onChange={event => setLookup(event.target.value)}/></label>
      {!!search && (matches.length ? <div className="flex flex-wrap gap-2">{matches.map(item => <Button key={item.pet} variant="outline" className="!whitespace-normal" onClick={() => { setProfile(item); setLookup('') }}>{item.pet} · {item.owner}</Button>)}</div> : <p className="text-sm text-[var(--muted)]">No matches. You can enter the details manually.</p>)}
      {activeCustomer && !search && <p className="text-sm text-[var(--muted)]">Linked to {activeCustomer.pet}’s existing health record.</p>}
    </div>
    <form className={walkInFormStyle} onSubmit={event => {
      event.preventDefault()
      const data = new FormData(event.currentTarget)
      if (full) return
      onSave({ ...profile, owner: profile.owner.trim(), contact: profile.contact.trim(), pet: profile.pet.trim(), breed: profile.breed.trim(), record: activeCustomer?.record, reason: String(data.get('reason')).trim(), service: String(data.get('service')), staff: String(data.get('staff')), priority: data.get('priority') as WalkIn['priority'], notes: '' })
    }}>
      <div className="grid gap-3 sm:grid-cols-2">
        {fields.map(({ key, label, type }) => <label key={key}><span>{label}</span><input required type={type} value={profile[key]} onChange={event => setProfile(previous => ({ ...previous, [key]: event.target.value }))} pattern={type === 'tel' ? '\\+?[0-9][0-9 ]{5,18}[0-9]' : type === 'text' ? '.*\\S.*' : undefined} title={type === 'tel' ? 'Enter a contact number using digits, spaces, and an optional leading plus sign.' : undefined} min={key === 'age' ? 0 : key === 'weight' ? .01 : undefined} step={key === 'age' ? '.1' : key === 'weight' ? '.01' : undefined}/></label>)}
        <label><span>Species</span><select required value={profile.species} onChange={event => setProfile(previous => ({ ...previous, species: event.target.value }))}><option value="">Select species</option>{['Dog','Cat','Other'].map(item => <option key={item}>{item}</option>)}</select></label>
        <label><span>Service</span><select required name="service"><option value="">Select service</option>{walkInServices.map(item => <option key={item.name}>{item.name}</option>)}</select></label>
        <label><span>Assigned staff</span><select name="staff" defaultValue="Unassigned">{walkInStaff.map(item => <option key={item}>{item}</option>)}</select></label>
        <label><span>Priority</span><select name="priority">{walkInPriorities.map(item => <option key={item}>{item}</option>)}</select></label>
      </div>
      <label><span>Reason for visit</span><textarea name="reason" required onChange={event => event.target.setCustomValidity(event.target.value.trim() ? '' : 'Enter a reason for the visit.')}/></label>
      {full && <p className="text-sm font-semibold text-[var(--muted)]">All 18 demo slots for today are in use.</p>}
      <div className="flex flex-wrap justify-end gap-2"><button className="btn btn-outline" type="button" onClick={close}>Cancel</button><button className="btn btn-primary" type="submit" disabled={full}>Add to queue</button></div>
    </form>
  </ProviderDialog>
}
const seedInvoices = [
  { id: 'INV-018', pet: 'Mochi', item: 'General consultation', amount: 350, method: '' },
  { id: 'INV-014', pet: 'Bruno', item: 'Vaccination', amount: 600, method: 'GCash' },
  { id: 'INV-031', pet: 'Max', item: 'Wellness visit', amount: 450, method: 'Cash' },
  { id: 'INV-009', pet: 'Luna', item: 'Wellness checkup', amount: 450, method: 'Card' },
]
const seedRooms = [
  { id: 'A01', type: 'Small dog suite', pet: 'Mochi', start: '2026-06-15', end: '2026-06-17', food: 'Owner-provided dry food, morning and evening. Keep water available.', status: 'Reserved' },
  { id: 'A02', type: 'Medium dog suite', pet: 'Bruno', start: '2026-06-14', end: '2026-06-16', food: 'Use the two labeled meals supplied by the owner.', status: 'Checked in' },
  { id: 'C01', type: 'Quiet cat room', pet: '', start: '', end: '', food: '', status: 'Available' },
]
const seedStock = [
  { id: 'VX-021', name: 'Rabies vaccine', category: 'Vaccines', quantity: 4, threshold: 8, expiry: '2026-07-03' },
  { id: 'VX-025', name: 'Canine combination vaccine', category: 'Vaccines', quantity: 18, threshold: 8, expiry: '2026-11-20' },
  { id: 'MD-011', name: 'Veterinary deworming tablets', category: 'Medicine', quantity: 6, threshold: 10, expiry: '2026-06-13' },
  { id: 'SH-008', name: 'Gentle pet shampoo', category: 'Shop items', quantity: 24, threshold: 5, expiry: '' },
]
const qrAssets = import.meta.glob<string>('./assets/vax-*.svg', { eager: true, query: '?url', import: 'default' })

function ProviderDialog({ title, close, children }: { title: string; close: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  useEffect(() => {
    const dialog = ref.current
    dialog?.showModal()
    return () => { if (dialog?.open) dialog.close() }
  }, [])
  return <dialog ref={ref} aria-labelledby={titleId} onCancel={event => { event.preventDefault(); close() }} className="panel fixed inset-0 m-auto max-h-[85dvh] w-[calc(100%-2rem)] max-w-xl overflow-y-auto text-[var(--text)] backdrop:bg-black/50">
    <div className="mb-4 flex items-start justify-between gap-4"><h2 id={titleId} className="text-xl font-extrabold">{title}</h2><button className="icon-button min-h-11 min-w-11" aria-label="Close dialog" onClick={close}><Icon name="close"/></button></div>
    {children}
  </dialog>
}

function ProviderTable({ headers, rows, empty = 'No matching records.' }: { headers: string[]; rows: { key: string; cells: ReactNode[]; onOpen?: () => void }[]; empty?: string }) {
  return <div className="table-card min-w-0"><div className="table-scroll" tabIndex={0} aria-label="Scrollable records table" role="region"><table className="[&_td]:!text-sm [&_th]:!text-sm"><thead><tr>{headers.map(header => <th scope="col" key={header}>{header}</th>)}</tr></thead><tbody>{rows.map(row => <tr key={row.key} className={row.onOpen ? 'cursor-pointer hover:bg-[var(--surface-2)]' : undefined} onClick={row.onOpen ? event => { if (!(event.target as Element).closest('button, a, input, select')) row.onOpen?.() } : undefined}>{row.cells.map((cell, index) => <td key={index}>{cell}</td>)}</tr>)}{!rows.length && <tr><td colSpan={headers.length}>{empty}</td></tr>}</tbody></table></div></div>
}

function downloadDemo(name: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' }))
  const link = document.createElement('a')
  link.href = url
  link.download = name
  link.click()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}

function ProviderPortal({ bookingStatus, setBookingStatus, providerApproved, updates, notify, ownerQueue, ownerBookings, session, onLogout }: { bookingStatus:Status; setBookingStatus:(s:Status)=>void; providerApproved:boolean; updates:OwnerUpdate[]; notify:(update:Omit<OwnerUpdate,'id'>)=>void; ownerQueue:ReactNode; ownerBookings:Booking[]; session?:Session; onLogout:()=>void }) {
  const [active,setActive]=useState('Dashboard')
  const [otherStatuses, setOtherStatuses] = useState<Record<string, Status>>({})
  const [proposals, setProposals] = useState<Record<string, { date: string; time: string }>>({})
  const [reminded, setReminded] = useState<string[]>([])
  const [invoices, setInvoices] = useState(seedInvoices)
  const [rooms, setRooms] = useState(seedRooms)
  const [stock, setStock] = useState(seedStock)
  const [walkIns, setWalkIns] = useState(seedWalkIns)
  const [walkInFilters, setWalkInFilters] = useState(emptyWalkInFilters)
  const [demoClockStart] = useState(Date.now)
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState('All')
  const [serviceFilter, setServiceFilter] = useState('All services')
  const [appointmentDate, setAppointmentDate] = useState('')
  const [roomDate, setRoomDate] = useState(demoDay)
  const [message, setMessage] = useState('')
  const [modal, setModal] = useState<{ kind: string; key: string } | null>(null)
  const [settingsDirty, setSettingsDirty] = useState(false)
  const [discardSettings, setDiscardSettings] = useState(0)
  const navigatePage = (page: string) => { setActive(page); setQuery(''); setFilter('All'); setMessage('') }
  const selectPage = (page: string) => {
    if (active === 'Settings' && page !== active && settingsDirty) { setModal({ kind: 'settings-leave', key: page }); return }
    navigatePage(page)
  }
  const ownerSample = ownerBookings.find(item => item.ref === appointments[0].ref)!
  const visits = appointments.map((a, i) => i === 0 ? { ...a, status: bookingStatus, date: dateName(ownerSample.day), time: ownerSample.time } : { ...a, status: otherStatuses[a.ref] ?? a.status })
  const pending = visits.filter(a => a.status === 'Pending')
  const confirmed = 8 + Number(visits[0].status === 'Confirmed') - visits.slice(1, 3).filter(a => a.status !== 'Confirmed').length
  const bookedSlots = 8 + Number(['Confirmed', 'Checked in', 'In service', 'Ready for pickup', 'Completed'].includes(bookingStatus))
  const todayWalkIns = walkIns.filter(visit => visit.date === demoDay && visit.status !== 'Cancelled')
  const occupied = bookedSlots + todayWalkIns.length
  const selectedWalkIn = walkIns.find(visit => walkInNumber(visit.id) === modal?.key)
  const selectedVisit = visits.find(visit => visit.ref === modal?.key)
  const record = petRecords.find(pet => pet.pet === modal?.key)
  const invoice = invoices.find(item => item.id === modal?.key)
  const room = rooms.find(item => item.id === modal?.key)
  const stockItem = stock.find(item => item.id === modal?.key)
  const reportUpdate = (owner: string, title: string, detail: string) => {
    notify({ owner, title, message: detail })
    setMessage(`Demo notification added for ${owner}.`)
  }
  const updateVisit = (visit: Visit, status: Status) => {
    if (visit.ref === ownerSample.ref && status === 'Confirmed' && !available(ownerSample.provider,ownerSample,ownerBookings,ownerSample.ref)) { setMessage('That slot is no longer available. Propose a new time.'); return }
    if (status === 'Confirmed' && occupied >= 18) { setMessage('All 18 slots are in use. Propose a different day instead.'); return }
    if (visit.ref === appointments[0].ref) setBookingStatus(status)
    else setOtherStatuses(previous => ({ ...previous, [visit.ref]: status }))
    if (proposals[visit.ref]) setProposals(previous => Object.fromEntries(Object.entries(previous).filter(([key]) => key !== visit.ref)))
    reportUpdate(visit.owner, `${visit.pet} · ${status}`, `${visit.service} at Happy Tails · ${visit.date}, ${visit.time} · ${visit.ref}.`)
    setModal(null)
  }
  const actions = (visit: Visit, includePending = true) => {
    const next = visitSteps[visit.status]
    return <div className="flex flex-wrap items-center gap-2">
      {includePending && visit.status === 'Pending' && <>
        <Button onClick={() => updateVisit(visit, 'Confirmed')}>{proposals[visit.ref] ? 'Accept original time' : 'Accept'}</Button>
        <Button variant="outline" onClick={() => setModal({ kind: 'reschedule', key: visit.ref })}>Reschedule</Button>
        <Button variant="ghost" onClick={() => setModal({ kind: 'decline', key: visit.ref })}>Decline</Button>
      </>}
      {next && <Button onClick={() => updateVisit(visit, next[1])}>{next[0]}</Button>}
      <Button variant="outline" icon="file" onClick={() => setModal({ kind: 'record', key: visit.pet })}>Health record</Button>
    </div>
  }
  const proposalText = (visit: Visit) => {
    const proposal = proposals[visit.ref]
    return proposal && <p className="!text-sm">Proposed: {shortDate(proposal.date)} · {proposal.time}</p>
  }
  const search = (label: string) => <label className="search-field min-h-11 max-w-sm"><Icon name="search"/><input className="!text-sm" aria-label={label} placeholder={label} value={query} onChange={event => setQuery(event.target.value)}/></label>
  const matches = (value: string) => value.toLowerCase().includes(query.trim().toLowerCase())
  const tabs = (options: string[], counts?: Record<string, number>) => <div className="metric-tabs !w-fit max-w-full flex-wrap" aria-label="Filter records">{options.map(item => <button className={`${filter === item ? 'active' : ''} !min-h-11 !text-sm`} key={item} aria-pressed={filter === item} onClick={() => setFilter(item)}>{item}{counts && <b>{counts[item] ?? 0}</b>}</button>)}</div>
  const Dashboard=()=> <div className="portal-content"><PageTitle eyebrow="Monday, June 15, 2026 · Asia/Manila" title="Good morning, Happy Tails!" copy="Here is what is happening with your appointments today." action={<div className="title-buttons"><Button variant="outline" icon="calendar" onClick={() => selectPage('Calendar')}>Set availability</Button><Button icon="plus" onClick={() => { selectPage('Walk-ins'); setModal({ kind: 'walk-add', key: '' }) }}>Record walk-in</Button></div>}/>{!providerApproved&&<div className="notice warning large"><Icon name="alert"/><div><b>Your verification is under review</b><p>You can prepare your profile and services, but your public listing remains hidden until administrator approval.</p></div><Button variant="outline" onClick={() => selectPage('Business Profile')}>View application</Button></div>}<div className="stats-grid"><StatCard icon="calendar" label="Today's appointments" value={String(occupied)} trend={`${todayWalkIns.length} walk-ins included`}/><StatCard icon="clock" label="Pending requests" value={String(pending.length)} trend="Needs your review" tone="amber"/><StatCard icon="check" label="Confirmed" value={String(confirmed)} trend={`${Math.round(confirmed / 18 * 100)}% capacity`} tone="blue"/><StatCard icon="star" label="Average rating" value="4.9" trend="128 total reviews" tone="green"/></div><div className="dashboard-grid"><section className="panel wide"><SectionHeader title="Today's schedule" link="Open calendar" onClick={() => selectPage('Calendar')}/><div className="schedule-list">{visits.slice(0,3).map((a,i)=><div key={a.ref}><time>{a.time}</time><span className={`timeline-dot t${i}`}/><div><h3>{a.pet} · {a.service}</h3><p>{a.owner} · {a.ref}</p></div><StatusBadge status={a.status}/><div className="col-start-3 col-end-5 pb-3">{actions(a, false)}</div></div>)}</div></section><section className="panel"><SectionHeader title="Capacity today" /><div className="capacity-ring" style={{ background: `conic-gradient(var(--orange) 0 ${occupied / 18 * 100}%,var(--gray-bg) ${occupied / 18 * 100}%)` }}><div><b>{occupied}</b><small>of 18 slots</small></div></div><div className="capacity-legend flex-wrap"><span><i className="confirmed"/>{bookedSlots} booked</span><span><i className="walkin"/>{todayWalkIns.length} walk-ins</span><span><i/>{18 - occupied} available</span></div></section><section className="panel wide"><SectionHeader title="Booking activity" link="Last 7 days" onClick={() => selectPage('Reports')}/><div className="bar-chart">{[42,65,52,78,88,68,92].map((v,i)=><div key={i}><span style={{height:`${v}%`}}/><small>{['Mon','Tue','Wed','Thu','Fri','Sat','Sun'][i]}</small></div>)}</div></section><section className="panel"><SectionHeader title="Recent review" link="View all" onClick={() => selectPage('Reviews')}/><div className="review-summary-card"><div><span className="review-avatar">AD</span><div><b>Angela D.</b><small>General Consultation</small></div><strong>★★★★★</strong></div><p>“Kind staff and a very smooth appointment. Mochi was comfortable throughout.”</p><Button variant="outline" onClick={() => selectPage('Reviews')}>Respond</Button></div></section>
    <section className="panel wide"><SectionHeader title="Pending appointments" link="View appointments" onClick={() => selectPage('Appointments')}/>{pending.length ? pending.map(visit => <div key={visit.ref} className="space-y-2 rounded-xl bg-[var(--surface-2)] p-3 text-sm"><strong>{visit.pet} · {visit.service}</strong><p className="text-[var(--muted)]">{visit.owner} · {visit.date} · {visit.time}</p>{proposalText(visit)}{actions(visit)}</div>) : <p className="text-sm text-[var(--muted)]">You're all caught up. No pending appointments.</p>}</section>
    <section className="panel"><SectionHeader title="Due for follow-up"/><div className="divide-y divide-[var(--border)]">{followUps.map(item => <div className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm" key={item.pet}><div><strong>{item.pet} · {item.care}</strong><p className="text-[var(--muted)]">{shortDate(item.date)}</p></div><Button variant="outline" disabled={reminded.includes(item.pet)} onClick={() => {
      setReminded(previous => [...previous, item.pet])
      reportUpdate(visits.find(visit => visit.pet === item.pet)!.owner, `${item.care} reminder for ${item.pet}`, `Happy Tails follow-up is due ${shortDate(item.date)}.`)
    }}>{reminded.includes(item.pet) ? 'Reminder sent' : 'Send reminder'}</Button></div>)}</div></section></div></div>
  const Appointments=()=> <div className="portal-content"><PageTitle eyebrow="Appointment management" title="Appointments" copy="Review requests, manage confirmed visits, and update appointment outcomes." action={<Button icon="plus" onClick={() => selectPage('Calendar')}>Add appointment</Button>}/>{tabs(['All','Pending','Confirmed','Completed','Cancelled'], Object.fromEntries(['All','Pending','Confirmed','Completed','Cancelled'].map(status => [status, status === 'All' ? visits.length : visits.filter(visit => visit.status === status).length])))}
    <div className="panel mb-4 flex flex-wrap items-end gap-3">{search('Search booking, owner, or pet')}
      <div className="form-stack"><label><span className="!text-sm">Service</span><select className="!text-sm" value={serviceFilter} onChange={event => setServiceFilter(event.target.value)}>{['All services', ...new Set(visits.map(visit => visit.service))].map(item => <option key={item}>{item}</option>)}</select></label></div>
      <div className="form-stack"><label><span className="!text-sm">Date</span><input className="!text-sm" type="date" value={appointmentDate} onChange={event => setAppointmentDate(event.target.value)}/></label></div>
      {(appointmentDate || serviceFilter !== 'All services') && <Button variant="ghost" onClick={() => { setAppointmentDate(''); setServiceFilter('All services') }}>Clear filters</Button>}
    </div>
    <ProviderTable headers={['Booking reference','Pet owner','Pet / Service','Schedule','Estimate','Status','Actions']} rows={visits.filter(a => (filter === 'All' || a.status === filter) && (serviceFilter === 'All services' || a.service === serviceFilter) && (!appointmentDate || appointmentDate === (a.ref === appointments[3].ref ? '2026-06-14' : demoDay)) && matches(`${a.ref} ${a.owner} ${a.pet} ${a.service}`)).map(a => ({ key: a.ref, cells: [<b>{a.ref}</b>, a.owner, <div><b>{a.pet}</b><p>{a.service}</p></div>, <div>{a.date}<p>{a.time}</p>{proposalText(a)}</div>, a.price, <StatusBadge status={a.status}/>, actions(a)] }))}/></div>
  const Calendar=()=> <div className="portal-content"><PageTitle eyebrow="Scheduling and capacity" title="Calendar" copy="Confirmed appointments and walk-ins consume capacity. Pending requests do not." action={<Button icon="settings">Availability settings</Button>}/><div className="calendar-layout"><section className="panel calendar-panel"><div className="calendar-toolbar"><div><Button variant="outline">Today</Button><button><Icon name="back"/></button><button><Icon name="arrow"/></button><h2>June 15–21, 2026</h2></div><div className="segment small"><button>Day</button><button className="active">Week</button><button>Month</button></div></div><div className="week-calendar"><div className="times">{['8 AM','10 AM','12 PM','2 PM','4 PM','6 PM'].map(t=><span>{t}</span>)}</div>{['MON 15','TUE 16','WED 17','THU 18','FRI 19'].map((d,i)=><div className="day-column"><b>{d}</b><article className="cal-event confirmed" style={{top:`${70+i*14}px`}}><small>{i%2?'10:30':'9:00'} AM</small><b>{i%2?'Vaccination':'Consultation'}</b><span>{i%2?'Bruno':'Mochi'}</span></article>{i===2&&<article className="cal-event walkin" style={{top:'210px'}}><small>1:30 PM</small><b>Walk-in</b><span>Grooming</span></article>}</div>)}</div></section><aside className="panel availability-panel"><SectionHeader title="June 18 capacity"/><div className="capacity-summary"><b>5</b><span>slots available</span><small>8 total configured</small></div>{['9:00 AM','10:30 AM','1:00 PM','2:30 PM','4:00 PM'].map((t,i)=><div className="capacity-row"><span>{t}</span><div><i style={{width:`${i===1?'100':'50'}%`}}/></div><b>{i===1?'Full':'1 / 2'}</b></div>)}<div className="notice info"><Icon name="clock"/><div><b>Operating hours</b><p>8:00 AM – 6:00 PM</p></div></div></aside></div></div>
  const Services=()=> <div className="portal-content"><PageTitle eyebrow="Provider-managed offerings" title="Service catalog" copy="Keep estimated pricing, durations, and availability accurate." action={<Button icon="plus">Add service</Button>}/><div className="service-admin-grid">{services.map(s=><article className="service-admin-card"><div><span className="service-admin-icon"><Icon name={s.category.startsWith('Veterinary')?'shield':'pet'}/></span><StatusBadge status={s.active?'Approved':'No-show'}/></div><h3>{s.name}</h3><p>{s.category}</p><div><span><small>Starting price</small><b>{s.price}</b></span><span><small>Duration</small><b>{s.duration}</b></span></div><footer><button>Edit details</button><button><Icon name="more"/></button></footer></article>)}</div></div>
  const Reports=()=> <div className="portal-content"><PageTitle eyebrow="Operational analytics" title="Reports" copy="Understand appointment activity and service demand without unsupported payment metrics." action={<Button variant="outline" icon="calendar">Jun 1–30, 2026</Button>}/><div className="stats-grid"><StatCard icon="calendar" label="Appointments" value="284" trend="+12.4% vs May"/><StatCard icon="check" label="Completion rate" value="87%" trend="247 completed" tone="green"/><StatCard icon="briefcase" label="Most booked" value="Consultation" trend="96 bookings" tone="blue"/><StatCard icon="alert" label="No-show rate" value="3.2%" trend="9 appointments" tone="amber"/></div><div className="dashboard-grid"><section className="panel wide"><SectionHeader title="Monthly appointment trend"/><div className="line-chart"><svg viewBox="0 0 600 210"><path className="gridline" d="M20 30H580M20 80H580M20 130H580M20 180H580"/><path className="area" d="M20 170C100 155 120 90 190 120s90-65 150-40 90 80 140 20 70-55 100-65V190H20Z"/><path className="line" d="M20 170C100 155 120 90 190 120s90-65 150-40 90 80 140 20 70-55 100-65"/></svg></div></section><section className="panel"><SectionHeader title="Appointments by status"/><div className="donut-chart"><div><b>284</b><small>Total</small></div></div><div className="report-legend"><span><i className="green"/>Completed <b>68%</b></span><span><i className="blue"/>Confirmed <b>21%</b></span><span><i className="amber"/>Pending <b>8%</b></span><span><i className="gray"/>Other <b>3%</b></span></div></section></div></div>
  const Generic=()=> <div className="portal-content"><PageTitle eyebrow="Service provider workspace" title={active} copy={`Manage ${active.toLowerCase()} using privacy-conscious, role-appropriate tools.`} action={<Button icon="plus">Add new</Button>}/><div className="panel"><div className="generic-toolbar"><div className="search-field"><Icon name="search"/><input placeholder={`Search ${active.toLowerCase()}`} /></div><Button variant="outline" icon="settings">Filters</Button></div>{active==='Notifications'?<div className="notification-list">{['New booking request PWS-240615-018','Appointment reminder for Bruno','New verified customer review','Availability is nearly full on June 18'].map((n,i)=><div><span className={`notif-icon n${i}`}><Icon name={i===2?'star':i===3?'alert':'calendar'}/></span><div><h3>{n}</h3><p>{i===0?'Maria Santos requested a General Consultation for Mochi.':'Review the latest update in your provider workspace.'}</p><small>{i===0?'5 minutes ago':'Yesterday'}</small></div>{i===0&&<i className="unread-dot"/>}</div>)}</div>:<EmptyState title={`${active} workspace ready`} copy="This module uses the shared design system, responsive shell, filters, forms, dialogs, loading, empty, and error patterns defined in the prototype." action="Create first record"/>}</div></div>
  const Customers = () => <div className="portal-content">
    <PageTitle eyebrow="Provider customer records" title="Customers & Pets" copy="View fictional health records for pets seen by Happy Tails."/>
    <div className="mb-4">{search('Search customers or pets')}</div>
    <ProviderTable headers={['Customer','Pet','Weight','Actions']} rows={petRecords.filter(item => matches(`${item.pet} ${visits.find(visit => visit.pet === item.pet)?.owner}`)).map(item => ({
      key: item.pet, cells: [visits.find(visit => visit.pet === item.pet)?.owner, <b>{item.pet}</b>, item.weight, <div className="flex flex-wrap gap-2"><Button variant="outline" icon="file" onClick={() => setModal({ kind: 'record', key: item.pet })}>Health record</Button><Button variant="outline" icon="shield" onClick={() => setModal({ kind: 'card', key: item.pet })}>Vaccination card</Button></div>],
    }))}/>
  </div>
  const Billing = () => <div className="portal-content">
    <PageTitle eyebrow="Clinic billing" title="Billing" copy="Track invoices, receipts, and payments received at the clinic. No payments are processed in this prototype."/>
    {tabs(['All','Unpaid','Paid'])}
    <ProviderTable headers={['Invoice','Pet / Service','Amount','Payment status','Method','Actions']} rows={invoices.filter(item => filter === 'All' || (filter === 'Paid' ? !!item.method : !item.method)).map(item => ({
      key: item.id, cells: [<b>{item.id}</b>, <div><b>{item.pet}</b><p>{item.item}</p></div>, pesos(item.amount), <Badge tone={item.method ? 'success' : 'warning'}>{item.method ? 'Paid' : 'Unpaid'}</Badge>, item.method || '—', <div className="flex flex-wrap gap-2"><Button variant="outline" onClick={() => setModal({ kind: 'invoice', key: item.id })}>View invoice</Button><Button onClick={() => setModal({ kind: item.method ? 'receipt' : 'pay', key: item.id })}>{item.method ? 'View receipt' : 'Record payment'}</Button></div>],
    }))}/>
  </div>
  const roomStatus = (item: typeof seedRooms[number]) => (
    !item.pet || item.status === 'Checked out' || roomDate < item.start || roomDate >= item.end ? 'Available' : item.status
  )
  const Boarding = () => <div className="portal-content">
    <PageTitle eyebrow="Room and stay management" title="Boarding" copy="Check room availability and manage sample stays and feeding instructions."/>
    <div className="form-stack mb-4 max-w-xs"><label><span className="!text-sm">Availability date</span><input type="date" value={roomDate} onChange={event => setRoomDate(event.target.value || demoDay)}/></label></div>
    <div className="service-admin-grid">{rooms.map(item => {
      const status = roomStatus(item)
      return <section className="panel min-w-0 space-y-3" key={item.id}><div className="flex flex-wrap justify-between gap-2"><span className="service-admin-icon"><Icon name="home"/></span><Badge tone={status === 'Available' ? 'success' : status === 'Reserved' ? 'warning' : 'info'}>{status}</Badge></div><h2 className="text-lg font-extrabold">{item.id} · {item.type}</h2>{item.pet && <p className="text-sm text-[var(--muted)]">{item.pet} · {shortDate(item.start)} – {shortDate(item.end)}{item.status === 'Checked out' ? ' · Checked out' : ''}</p>}<div className="flex flex-wrap gap-2">{item.pet && <Button variant="outline" onClick={() => setModal({ kind: 'stay', key: item.id })}>Stay details</Button>}{(!item.pet || item.status === 'Checked out') && <Button onClick={() => setModal({ kind: 'reserve', key: item.id })}>Reserve room</Button>}</div></section>
    })}</div>
  </div>
  const stockAlert = (item: typeof seedStock[number]) => !item.expiry ? '' : item.expiry < demoDay ? 'Expired' : new Date(`${item.expiry}T12:00:00+08:00`).getTime() - new Date(`${demoDay}T12:00:00+08:00`).getTime() <= 30 * 86400000 ? 'Expiring soon' : ''
  const Inventory = () => <div className="portal-content">
    <PageTitle eyebrow="Clinic and shop stock" title="Inventory" copy={`Track vaccines, medicine, and shop items. Expiry alerts are relative to the demo date (${shortDate(demoDay)}).`}/>
    {tabs(['All','Vaccines','Medicine','Shop items','Alerts'])}
    <div className="mb-4">{search('Search stock by name or SKU')}</div>
    <ProviderTable headers={['Item','Category','On hand','Expiry','Alerts','Actions']} rows={stock.filter(item => matches(`${item.id} ${item.name}`) && (filter === 'All' || filter === item.category || (filter === 'Alerts' && (item.quantity <= item.threshold || stockAlert(item))))).map(item => ({
      key: item.id, cells: [<div><b>{item.name}</b><p>{item.id}</p></div>, item.category, `${item.quantity} units`, item.expiry ? shortDate(item.expiry) : 'Not applicable', <div className="flex flex-wrap gap-1">{item.quantity <= item.threshold && <Badge tone="warning">Low stock</Badge>}{stockAlert(item) && <Badge tone={stockAlert(item) === 'Expired' ? 'danger' : 'warning'}>{stockAlert(item)}</Badge>}{item.quantity > item.threshold && !stockAlert(item) && <Badge tone="success">No alerts</Badge>}</div>, <Button variant="outline" onClick={() => setModal({ kind: 'stock', key: item.id })}>Adjust stock</Button>],
    }))}/>
  </div>
  const close = () => setModal(null)
  const save = (text: string) => { setMessage(text); close() }
  const demoMinute = () => Math.min(1439, 620 + Math.max(0, Math.floor((Date.now() - demoClockStart) / 60000)))
  const openWalkIn = (visit: WalkIn) => setModal({ kind: 'walk-detail', key: walkInNumber(visit.id) })
  const addWalkIn = () => setModal({ kind: 'walk-add', key: '' })
  const toInvoiceId = (visit: WalkIn) => `INV-${walkInNumber(visit.id)}`
  const openWalkInvoice = (visit: WalkIn) => {
    const id = toInvoiceId(visit)
    const service = walkInServices.find(item => item.name === visit.service)
    if (visit.status !== 'Completed' || !service) return
    setInvoices(previous => previous.some(item => item.id === id) ? previous : [...previous, { id, pet: visit.pet, item: visit.service, amount: Number(service.price.replace(/[^\d.]/g, '')), method: '' }])
    selectPage('Billing')
    setModal({ kind: 'invoice', key: id })
  }
  const updateWalkIn = (visit: WalkIn, status: WalkInStatus) => {
    const started = status === 'In service' ? Math.max(visit.arrival, demoMinute()) : visit.started
    setWalkIns(previous => previous.map(item => item.id === visit.id ? { ...item, status, started } : item))
    setMessage(`${walkInNumber(visit.id)} · ${status}.`)
  }
  const walkStatusBadge = (status: WalkInStatus) => status === 'Waiting' ? <Badge tone="warning"><span className="status-dot"/>Waiting</Badge> : <StatusBadge status={status}/>
  const priorityBadge = (priority: WalkIn['priority']) => <Badge tone={priority === 'Emergency' ? 'danger' : priority === 'Urgent' ? 'warning' : 'neutral'}>{priority === 'Emergency' && <Icon name="alert" size={13}/>} {priority}</Badge>
  const walkActions = (visit: WalkIn) => {
    const next = nextWalkIn[visit.status]
    return <div className="flex flex-wrap gap-2">
      {next && <><Button onClick={() => updateWalkIn(visit, next[1])}>{next[0]}</Button><Button variant="outline" onClick={() => setModal({ kind: 'walk-cancel', key: walkInNumber(visit.id) })}>Cancel</Button></>}
      {visit.status === 'Completed' && <Button icon="file" onClick={() => openWalkInvoice(visit)}>{invoices.some(item => item.id === toInvoiceId(visit)) ? 'View invoice' : 'Create invoice'}</Button>}
    </div>
  }
  const walkFilterCount = Object.values(walkInFilters).filter(Boolean).length
  const walkWaits = todayWalkIns.flatMap(visit => visit.started === undefined ? [] : [visit.started - visit.arrival])
  const visibleWalkIns = walkIns.filter(visit => matches(`${walkInNumber(visit.id)} ${visit.pet} ${visit.owner} ${visit.service} ${visit.staff}`) &&
    (Object.keys(walkInFilters) as (keyof typeof walkInFilters)[]).every(key => !walkInFilters[key] || visit[key] === walkInFilters[key]))
    .sort((a,b) => walkInPriorities.indexOf(b.priority) - walkInPriorities.indexOf(a.priority) || b.date.localeCompare(a.date) || a.arrival - b.arrival || a.id - b.id)
  const WalkIns = () => <div className="portal-content">
    <PageTitle eyebrow="Service provider workspace" title="Walk-ins" copy="Manage walk-ins using privacy-conscious, role-appropriate tools." action={<Button icon="plus" onClick={addWalkIn}>Add new</Button>}/>
    <div className="stats-grid">
      <StatCard icon="clock" label="Waiting" value={String(todayWalkIns.filter(visit => visit.status === 'Waiting').length)} tone="amber"/>
      <StatCard icon="pet" label="In service" value={String(todayWalkIns.filter(visit => visit.status === 'In service').length)} tone="blue"/>
      <StatCard icon="check" label="Completed today" value={String(todayWalkIns.filter(visit => visit.status === 'Completed').length)} tone="green"/>
      <StatCard icon="chart" label="Average wait" value={walkWaits.length ? `${Math.round(walkWaits.reduce((sum, wait) => sum + wait, 0) / walkWaits.length)} min` : '—'} trend="From arrival to service start"/>
    </div>
    <section className="panel min-w-0" aria-label="Walk-in queue">
      <div className="generic-toolbar flex-wrap"><div className="search-field min-w-0 min-h-11"><Icon name="search"/><input aria-label="Search walk-ins" placeholder="Search walk-ins" className="!text-sm" value={query} onChange={event => setQuery(event.target.value)}/></div><Button variant="outline" icon="settings" onClick={() => setModal({ kind: 'walk-filters', key: '' })}>Filters{walkFilterCount > 0 ? ` (${walkFilterCount})` : ''}</Button></div>
      {walkIns.length === 0 ? <EmptyState title="Walk-ins workspace ready" copy="Add a walk-in to start managing today's visits." action="Create first record" onAction={addWalkIn}/> : <>
        <div className="my-3 flex flex-wrap items-center justify-between gap-2"><h2 className="font-extrabold">Walk-in queue</h2><p className="text-sm text-[var(--muted)]">{visibleWalkIns.length} of {walkIns.length} records · Asia/Manila</p>{(walkFilterCount > 0 || query) && <Button variant="ghost" onClick={() => { setQuery(''); setWalkInFilters(emptyWalkInFilters) }}>Clear search and filters</Button>}</div>
        <ProviderTable headers={['Queue no.', 'Time in', 'Pet and owner', 'Service', 'Assigned staff', 'Priority', 'Status', 'Actions']} empty="No walk-ins match your search or filters." rows={visibleWalkIns.map(visit => ({
          key: walkInNumber(visit.id), onOpen: () => openWalkIn(visit), cells: [
            <button type="button" className="min-h-11 font-bold underline underline-offset-2" aria-label={`Open ${walkInNumber(visit.id)}: ${visit.pet}`} onClick={() => openWalkIn(visit)}>{walkInNumber(visit.id)}</button>,
            <div>{walkInTime(visit.arrival)}{visit.date !== demoDay && <p className="text-[var(--muted)]">{shortDate(visit.date)}</p>}</div>, <div><b>{visit.pet}</b><p>{visit.owner}</p></div>, visit.service, visit.staff, priorityBadge(visit.priority), walkStatusBadge(visit.status), <div className="min-w-36">{walkActions(visit)}</div>,
          ],
        }))}/>
      </>}
    </section>
  </div>
  const form = (onSave: (data: FormData) => void, fields: ReactNode, label: string) => <form className="form-stack [&_input]:!text-sm [&_select]:!text-sm [&_textarea]:!text-sm [&_label>span]:!text-sm" onSubmit={event => {
    event.preventDefault()
    onSave(new FormData(event.currentTarget))
  }}>{fields}<div className="flex flex-wrap justify-end gap-2"><button className="btn btn-outline" type="button" onClick={close}>Cancel</button><button className="btn btn-primary" type="submit">{label}</button></div></form>
  const Dialog = () => {
    if (!modal) return null
    if (modal.kind === 'settings-leave') return <ProviderDialog title="Leave Settings without saving?" close={close}>
      <p className="mb-4 text-sm">Your unsaved changes will be discarded.</p><div className="flex flex-wrap justify-end gap-2"><Button variant="outline" onClick={close}>Keep editing</Button><Button variant="danger" onClick={() => { setDiscardSettings(value => value + 1); navigatePage(modal.key); close() }}>Discard and leave</Button></div>
    </ProviderDialog>
    if (modal.kind === 'walk-add') return <WalkInIntake close={close} full={occupied >= 18} onSave={draft => {
      const id = Math.max(0, ...walkIns.map(visit => visit.id)) + 1
      setWalkIns(previous => [...previous, { ...draft, id, date: demoDay, arrival: demoMinute(), status: 'Waiting' }])
      setQuery('')
      setWalkInFilters(emptyWalkInFilters)
      save(`${walkInNumber(id)} added to the queue.`)
    }}/>
    if (modal.kind === 'walk-filters') {
      const choices = { status: walkInStatuses, service: walkInServices.map(item => item.name), staff: walkInStaff, priority: walkInPriorities }
      return <ProviderDialog title="Filter walk-ins" close={close}>
        {form(data => {
          setWalkInFilters({ date: String(data.get('date')), status: String(data.get('status')), service: String(data.get('service')), staff: String(data.get('staff')), priority: String(data.get('priority')) })
          close()
        }, <div className="grid gap-3 sm:grid-cols-2"><label><span>Date</span><input name="date" type="date" defaultValue={walkInFilters.date}/></label>{Object.entries(choices).map(([key, options]) => <label key={key}><span className="capitalize">{key}</span><select name={key} defaultValue={walkInFilters[key as keyof typeof choices]}><option value="">All</option>{options.map(option => <option key={option}>{option}</option>)}</select></label>)}</div>, 'Apply filters')}
      </ProviderDialog>
    }
    if (selectedWalkIn && modal.kind === 'walk-cancel') return <ProviderDialog key="walk-cancel" title={`Cancel ${walkInNumber(selectedWalkIn.id)}?`} close={close}>
      <p className="mb-4 text-sm">This visit stays in the history as cancelled and no longer uses a capacity slot.</p>
      <div className="flex flex-wrap justify-end gap-2"><Button variant="outline" onClick={() => openWalkIn(selectedWalkIn)}>Keep visit</Button><Button variant="danger" onClick={() => { updateWalkIn(selectedWalkIn, 'Cancelled'); close() }}>Cancel visit</Button></div>
    </ProviderDialog>
    if (selectedWalkIn && modal.kind === 'walk-detail') {
      const health = petRecords.find(item => item.pet === selectedWalkIn.record)
      const visit = selectedWalkIn
      return <ProviderDialog key="walk-detail" title={`${walkInNumber(visit.id)} · ${visit.pet}`} close={close}>
        <div className="space-y-4 text-sm">
          <div className="flex flex-wrap gap-2">{priorityBadge(visit.priority)}{walkStatusBadge(visit.status)}</div>
          <dl className="grid gap-3 rounded-xl bg-[var(--surface-2)] p-3 sm:grid-cols-2">
            {[['Owner', visit.owner], ['Contact number', visit.contact], ['Time in', `${shortDate(visit.date)} · ${walkInTime(visit.arrival)}`], ['Pet', `${visit.species} · ${visit.breed}`], ['Age', `${visit.age} years`], ['Service', visit.service], ['Reason for visit', visit.reason]].map(([label, value]) => <div key={label}><dt className="text-[var(--muted)]">{label}</dt><dd className="break-words font-semibold">{value}</dd></div>)}
          </dl>
          <section className="rounded-xl border border-[var(--border)] p-3"><h3 className="mb-1 font-extrabold">Pet health record</h3><p>Intake weight: {visit.weight} kg</p>{health ? <p>Allergies: {health.allergies}</p> : <p className="text-[var(--muted)]">No previous health record is linked to this visit.</p>}{health && <Button className="mt-2" variant="outline" icon="file" onClick={() => setModal({ kind: 'record', key: health.pet })}>Open health record</Button>}</section>
          <form className={walkInFormStyle} onSubmit={event => {
            event.preventDefault()
            const data = new FormData(event.currentTarget)
            setWalkIns(previous => previous.map(item => item.id === visit.id ? { ...item, staff: String(data.get('staff')), notes: String(data.get('notes')).trim() } : item))
            save(`${walkInNumber(visit.id)} details saved.`)
          }}><label><span>Assigned staff</span><select name="staff" defaultValue={visit.staff}>{walkInStaff.map(item => <option key={item}>{item}</option>)}</select></label><label><span>Visit notes</span><textarea name="notes" defaultValue={visit.notes} placeholder="Add visit notes"/></label><button type="submit" className="btn btn-outline self-start">Save details</button></form>
          <div className="border-t border-[var(--border)] pt-3">{walkActions(visit)}</div>
        </div>
      </ProviderDialog>
    }
    if (selectedVisit && modal.kind === 'reschedule') return <ProviderDialog title={`Propose a new time · ${selectedVisit.pet}`} close={close}>
      <p className="mb-4 text-sm text-[var(--muted)]">The request remains pending and no slot is reserved. The proposed schedule is included in the owner's demo notification.</p>
      {form(data => {
        const date = String(data.get('date')); const time = String(data.get('time'))
        setProposals(previous => ({ ...previous, [selectedVisit.ref]: { date, time } }))
        reportUpdate(selectedVisit.owner, `New appointment time proposed for ${selectedVisit.pet}`, `${shortDate(date)} at ${time} · ${selectedVisit.ref}. Your request remains pending.`)
        close()
      }, <><label><span>Proposed date</span><input type="date" name="date" min="2026-06-16" defaultValue={proposals[selectedVisit.ref]?.date ?? '2026-06-16'} required/></label><label><span>Proposed time</span><select name="time" defaultValue={proposals[selectedVisit.ref]?.time ?? '10:30 AM'}>{['9:00 AM','10:30 AM','2:00 PM','4:00 PM'].map(time => <option key={time}>{time}</option>)}</select></label></>, 'Send proposal')}
    </ProviderDialog>
    if (selectedVisit && modal.kind === 'decline') return <ProviderDialog title={`Decline ${selectedVisit.pet}'s appointment?`} close={close}><p className="mb-4 text-sm">This request will be marked rejected and the owner will receive a demo notification.</p><div className="flex justify-end gap-2"><Button variant="outline" onClick={close}>Keep request</Button><Button variant="danger" onClick={() => updateVisit(selectedVisit, 'Rejected')}>Decline request</Button></div></ProviderDialog>
    if (record) {
      const code = String(petRecords.indexOf(record) + 1).padStart(2, '0')
      const vaccine = <ProviderTable headers={['Vaccine','Date given','Next due']} rows={[{ key: record.vaccine, cells: [record.vaccine, shortDate(record.given), shortDate(record.due)] }]}/>
      return <ProviderDialog title={`${record.pet} · ${modal.kind === 'card' ? 'Vaccination card' : 'Health record'}`} close={close}>
        <div className="space-y-4 text-sm">
          <Badge tone="info">Fictional clinic record</Badge>
          {modal.kind === 'card' ? <><div className="rounded-xl border border-[var(--border)] bg-[var(--surface-2)] p-4"><Logo small/><h3 className="text-lg font-extrabold">Digital vaccination card</h3><p>Happy Tails Veterinary Clinic · VAC-{code}</p></div>{vaccine}<img className="mx-auto w-40" src={qrAssets[`./assets/vax-${code}.svg`]} alt={`Scannable QR code for demo card VAC-${code}`}/><p className="text-center text-[var(--muted)]">Contains the demo card ID only. Not a verified vaccination certificate.</p><Button variant="outline" onClick={() => setModal({ kind: 'record', key: record.pet })}>Back to health record</Button></> : <>
            <dl className="grid gap-3 rounded-xl bg-[var(--surface-2)] p-4 sm:grid-cols-2"><div><dt>Weight</dt><dd><b>{record.weight}</b></dd></div><div><dt>Allergies</dt><dd><b>{record.allergies}</b></dd></div></dl>
            <h3 className="text-base font-extrabold">Vaccine history</h3>{vaccine}
            <div><h3 className="text-base font-extrabold">Visit notes</h3><p>{record.notes}</p></div>
            <div><h3 className="mb-2 text-base font-extrabold">Attachments</h3><Button variant="outline" icon="file" onClick={() => downloadDemo(`${record.pet.toLowerCase()}-visit-summary.txt`, `Pawssible fictional demo\n${record.pet} · Clinic visit summary\n${record.notes}`)}>Download sample visit summary</Button></div>
            <Button icon="shield" onClick={() => setModal({ kind: 'card', key: record.pet })}>Open vaccination card</Button>
          </>}
        </div>
      </ProviderDialog>
    }
    if (invoice) {
      const receipt = modal.kind === 'receipt'
      const documentId = receipt ? invoice.id.replace('INV', 'RCT') : invoice.id
      const summary = `${documentId} · ${invoice.pet} · ${invoice.item} · ${pesos(invoice.amount)} · ${invoice.method ? `Paid (${invoice.method})` : 'Unpaid'}`
      return <ProviderDialog title={modal.kind === 'pay' ? 'Record payment received' : `${receipt ? 'Receipt' : 'Invoice'} ${documentId}`} close={close}>
        <p className="mb-4 rounded-xl bg-[var(--surface-2)] p-4 text-sm">{summary}</p>
        {modal.kind === 'pay' ? form(data => {
          setInvoices(previous => previous.map(item => item.id === invoice.id ? { ...item, method: String(data.get('method')) } : item))
          save(`Payment recorded for ${invoice.id}. A demo receipt is available.`)
        }, <label><span>Payment method received at the clinic</span><select name="method" required><option value="">Choose a method</option><option>Cash</option><option>GCash</option><option>Card</option></select></label>, 'Record payment') : <Button variant="outline" icon="file" onClick={() => downloadDemo(`${documentId}.txt`, `Pawssible sample — not an official document\n${summary}`)}>Download {receipt ? 'receipt' : 'invoice'}</Button>}
      </ProviderDialog>
    }
    if (room && modal.kind === 'reserve') return <ProviderDialog title={`Reserve room ${room.id}`} close={close}>
      {form(data => {
        const start = String(data.get('start')); const end = String(data.get('end'))
        if (end <= start) return
        setRooms(previous => previous.map(item => item.id === room.id ? { ...item, pet: String(data.get('pet')), start, end, food: String(data.get('food')), status: 'Reserved' } : item))
        setRoomDate(start)
        save(`Room ${room.id} reserved.`)
      }, <><label><span>Pet</span><select name="pet">{petRecords.map(item => <option key={item.pet}>{item.pet}</option>)}</select></label><label><span>Check-in date</span><input type="date" name="start" min={demoDay} defaultValue={roomDate} required onChange={event => {
        const end = event.currentTarget.form?.elements.namedItem('end') as HTMLInputElement | null
        if (end && event.currentTarget.value) end.min = new Date(new Date(event.currentTarget.value).getTime() + 86400000).toISOString().slice(0,10)
      }}/></label><label><span>Check-out date</span><input type="date" name="end" min={new Date(new Date(roomDate).getTime() + 86400000).toISOString().slice(0,10)} required/></label><label><span>Feeding instructions</span><textarea name="food" required/></label></>, 'Reserve room')}
    </ProviderDialog>
    if (room) return <ProviderDialog title={`${room.id} · ${room.pet}'s stay`} close={close}><div className="space-y-3 text-sm"><Badge tone="info">{room.status}</Badge><p><b>Check-in:</b> {shortDate(room.start)} · <b>Check-out:</b> {shortDate(room.end)}</p><p><b>Feeding instructions:</b> {room.food}</p>{room.status !== 'Checked out' && <Button onClick={() => {
      const status = room.status === 'Reserved' ? 'Checked in' : 'Checked out'
      setRooms(previous => previous.map(item => item.id === room.id ? { ...item, status } : item))
      save(`${room.pet} · ${status}.`)
    }}>{room.status === 'Reserved' ? 'Check in' : 'Check out'}</Button>}</div></ProviderDialog>
    if (stockItem) return <ProviderDialog title={`Adjust stock · ${stockItem.name}`} close={close}>{form(data => {
      setStock(previous => previous.map(item => item.id === stockItem.id ? { ...item, quantity: Number(data.get('quantity')) } : item))
      save(`Stock updated for ${stockItem.name}.`)
    }, <label><span>New quantity on hand</span><input type="number" name="quantity" min="0" step="1" required defaultValue={stockItem.quantity}/></label>, 'Save quantity')}</ProviderDialog>
    return null
  }
  return <PortalShell type="provider" nav={providerNav} active={active} setActive={selectPage} providerApproved={providerApproved} session={session} onLogout={onLogout}>
    <div role="status" className={message ? 'mx-4 mt-4 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3 text-sm' : 'sr-only'}>{message}</div>
    {active==='Dashboard'?Dashboard():active==='Appointments'?Appointments():active==='Calendar'?<Calendar/>:active==='Walk-ins'?WalkIns():active==='Services'?<Services/>:active==='Reports'?<Reports/>:active==='Customers & Pets'?Customers():active==='Billing'?Billing():active==='Boarding'?Boarding():active==='Inventory'?Inventory():active==='Settings'?null:<Generic/>}
    {active === 'Appointments' && ownerQueue}
    <div hidden={active !== 'Settings'}><ProviderSettings ui={{ Button, Icon, Badge, PageTitle, EmptyState, Dialog: ProviderDialog, Table: ProviderTable, download: downloadDemo }} onDirtyChange={setSettingsDirty} discardVersion={discardSettings}/></div>
    {active === 'Notifications' && updates.length > 0 && <div className="portal-content !pt-0"><section className="panel"><SectionHeader title="Owner notification activity"/><div className="divide-y divide-[var(--border)]">{updates.map(item => <div className="py-3 text-sm" key={item.id}><b>{item.title} · {item.owner}</b><p className="text-[var(--muted)]">{item.message}</p></div>)}</div></section></div>}
    {Dialog()}
  </PortalShell>
}

function AdminPortal({ providerApproved, setProviderApproved, bookingStatus, session, onLogout }: { providerApproved:boolean; setProviderApproved:(v:boolean)=>void; bookingStatus:Status; session?:Session; onLogout:()=>void }) {
  const [active,setActive]=useState('Dashboard')
  const [reviewing,setReviewing]=useState(false)
  const Dashboard=()=> <div className="portal-content"><PageTitle eyebrow="Platform overview · June 15, 2026" title="Administrator dashboard" copy="Monitor Pawssible activity, provider verification, and moderation priorities." action={<Button variant="outline" icon="file">Export overview</Button>}/><div className="admin-stats"><StatCard icon="users" label="Pet owners" value="2,486" trend="+84 this month"/><StatCard icon="briefcase" label="Service providers" value="148" trend="126 active" tone="blue"/><StatCard icon="shield" label="Pending verification" value={providerApproved?'5':'6'} trend="Oldest: 2 days" tone="amber"/><StatCard icon="calendar" label="Total appointments" value="7,842" trend="6,214 completed" tone="green"/><StatCard icon="alert" label="Reported reviews" value="8" trend="3 need attention" tone="red"/></div><div className="dashboard-grid admin"><section className="panel wide"><SectionHeader title="Platform activity" link="Last 30 days"/><div className="line-chart admin-lines"><svg viewBox="0 0 600 210"><path className="gridline" d="M20 30H580M20 80H580M20 130H580M20 180H580"/><path className="line blue-line" d="M20 170C90 150 130 130 190 145s90-90 150-65 90 60 140 15 70-50 100-55"/><path className="line orange-line" d="M20 185C100 178 130 155 190 165s90-40 150-35 90 35 140 0 70-15 100-22"/></svg><div className="chart-labels"><span><i className="blue"/>Appointments</span><span><i className="orange"/>New users</span></div></div></section><section className="panel"><SectionHeader title="Provider categories"/><div className="category-bars"><div><span><b>Veterinary clinics</b><small>82 providers</small></span><div><i style={{width:'72%'}}/></div></div><div><span><b>Grooming businesses</b><small>66 providers</small></span><div><i style={{width:'58%'}}/></div></div></div><p className="prototype-disclaimer">All establishments and metrics shown are fictional prototype data.</p></section><section className="panel wide"><SectionHeader title="Recent verification applications" link="View all"/><div className="compact-table">{['Happy Tails Veterinary Clinic','Bark & Bubble Grooming Studio','San Rafael Animal Care'].map((n,i)=><div><span className="provider-thumb"><Icon name={i===1?'pet':'shield'}/></span><div><h3>{n}</h3><p>{i===1?'Pet Grooming Services':'Veterinary Services'} · Bulacan</p></div><small>{i===0?'2 hours ago':'Yesterday'}</small><StatusBadge status={i===2?'Approved':'Pending'}/><button onClick={()=>{setActive('Verification Requests');setReviewing(true)}}><Icon name="arrow"/></button></div>)}</div></section><section className="panel"><SectionHeader title="Moderation queue" link="Review all"/><div className="moderation-summary"><span><Icon name="alert" size={28}/></span><h3>3 reviews need attention</h3><p>Reported content is awaiting an administrator decision.</p><Button variant="outline" onClick={()=>setActive('Review Moderation')}>Open queue</Button></div></section></div></div>
  const Verification=()=> <div className="portal-content"><PageTitle eyebrow="Provider management" title="Verification requests" copy="Review business identity and applicable credentials before a listing becomes public."/><div className="metric-tabs"><button className="active">Pending <b>{providerApproved?5:6}</b></button><button>Approved <b>126</b></button><button>Rejected <b>11</b></button><button>Suspended <b>3</b></button></div><div className="verification-layout"><section className="panel"><div className="verification-list">{['Happy Tails Veterinary Clinic','Bark & Bubble Grooming Studio','San Rafael Animal Care','Meycauayan Pet Wellness'].map((n,i)=><button className={i===0?'active':''} onClick={()=>setReviewing(true)}><span className="provider-thumb"><Icon name={i===1?'pet':'shield'}/></span><div><h3>{n}</h3><p>{i===1?'Grooming business':'Veterinary clinic'}</p><small>Submitted {i===0?'2 hours ago':`${i+1} days ago`}</small></div><Icon name="arrow"/></button>)}</div></section><section className="panel verification-detail">{reviewing?<><div className="verification-head"><div><Badge tone={providerApproved?'success':'warning'}>{providerApproved?'Approved':'Pending review'}</Badge><h2>Happy Tails Veterinary Clinic</h2><p>Application ID · PRV-2026-0148</p></div><span className="provider-logo"><Icon name="shield" size={30}/></span></div><div className="detail-grid"><div><small>Business category</small><b>Veterinary clinic</b></div><div><small>Authorized representative</small><b>Dr. Elena Ramos</b></div><div><small>Business email</small><b>admin@happytails.example</b></div><div><small>Contact number</small><b>+63 917 555 0148</b></div><div className="full"><small>Complete address</small><b>MacArthur Highway, Malolos, Bulacan</b></div></div><h3>Submitted documents</h3><div className="document-list"><button><span><Icon name="file"/></span><div><b>Business registration.pdf</b><small>PDF · 1.8 MB</small></div><Badge tone="success">Valid format</Badge><Icon name="arrow"/></button><button><span><Icon name="file"/></span><div><b>Professional credentials.pdf</b><small>PDF · 2.4 MB · Private</small></div><Badge tone="info">Review</Badge><Icon name="arrow"/></button></div><div className="notice info"><Icon name="shield"/><div><b>Private verification material</b><p>Documents are visible only to authorized administrators and are never shown publicly.</p></div></div><label className="admin-notes"><span>Internal review notes</span><textarea placeholder="Record verification observations and decisions..." /></label><div className="verification-actions"><Button variant="danger">Reject</Button><Button variant="outline">Request information</Button><Button disabled={providerApproved} onClick={()=>setProviderApproved(true)} icon="check">{providerApproved?'Provider approved':'Approve provider'}</Button></div></>:<EmptyState title="Select an application" copy="Choose a provider request to review business information and private documents."/>}</section></div></div>
  const Users=()=> <div className="portal-content"><PageTitle eyebrow="Role-based account oversight" title="Pet owner accounts" copy="Search accounts and manage access without exposing passwords or unnecessary pet health details."/><div className="table-card"><div className="table-tools"><div className="search-field"><Icon name="search"/><input placeholder="Search users by name, email, or ID"/></div><select><option>All account statuses</option></select><Button variant="outline">Export</Button></div><div className="table-scroll"><table><thead><tr><th>User ID</th><th>Name</th><th>Email</th><th>Registered</th><th>Status</th><th>Actions</th></tr></thead><tbody>{[['USR-20486','Maria Santos','maria.santos@example.com','May 12, 2026'],['USR-20482','Carlo Reyes','carlo.reyes@example.com','May 11, 2026'],['USR-20471','Ana Cruz','ana.cruz@example.com','May 9, 2026']].map((u,i)=><tr><td><b>{u[0]}</b></td><td>{u[1]}</td><td>{u[2]}</td><td>{u[3]}</td><td><Badge tone={i===2?'neutral':'success'}>{i===2?'Suspended':'Active'}</Badge></td><td><button className="more-button"><Icon name="more"/></button></td></tr>)}</tbody></table></div></div></div>
  const Monitoring=()=> <div className="portal-content"><PageTitle eyebrow="System monitoring" title="Appointment overview" copy="Investigate booking issues without approving routine appointments on behalf of providers."/><div className="stats-grid"><StatCard icon="calendar" label="Today" value="184"/><StatCard icon="clock" label="Pending" value="42" tone="amber"/><StatCard icon="check" label="Confirmed" value="118" tone="blue"/><StatCard icon="alert" label="Flagged issues" value="3" tone="red"/></div><AppointmentTable bookingStatus={bookingStatus} admin/></div>
  const Generic=()=> <div className="portal-content"><PageTitle eyebrow="Administrator workspace" title={active} copy="Platform oversight with clear audit trails, privacy safeguards, and role-appropriate controls."/><div className="panel"><div className="generic-toolbar"><div className="search-field"><Icon name="search"/><input placeholder={`Search ${active.toLowerCase()}`}/></div><Button variant="outline" icon="settings">Filters</Button></div>{active==='Review Moderation'?<div className="reported-review"><div className="report-banner"><Icon name="alert"/><div><b>Reported for inappropriate content</b><p>Report received June 14, 2026 · Awaiting review</p></div><StatusBadge status="Pending"/></div><div className="review-context"><div><b>JM</b><span><h3>John M. · ★☆☆☆☆</h3><small>Verified completed appointment · General Consultation</small></span></div><p>“Sample review content under moderation. Administrators should protect legitimate feedback and hide content only when policy requires it.”</p><div className="provider-response"><b>Provider response</b><p>We are sorry the visit did not meet your expectations. Please contact our clinic so we can understand what happened.</p></div></div><label className="admin-notes"><span>Moderation reason</span><textarea placeholder="A reason is required for any moderation action."/></label><div className="verification-actions"><Button variant="outline">Dismiss report</Button><Button variant="danger">Hide review</Button></div></div>:<EmptyState title={`${active} module`} copy="This responsive module follows the shared table, filter, status, confirmation, loading, empty, and error-state patterns." action="View sample records"/>}</div></div>
  return <PortalShell type="admin" nav={adminNav} active={active} setActive={setActive} session={session} onLogout={onLogout}>{active==='Dashboard'?<Dashboard/>:active==='Verification Requests'||active==='Provider Management'?<Verification/>:active==='User Management'?<Users/>:active==='Appointment Monitoring'?<Monitoring/>:<Generic/>}</PortalShell>
}

const ownerUI = { Button, Icon, Badge, Logo, StatusBadge, SectionHeader }
const legacyRef = appointments[0].ref
const seedOwnerBooking: Booking = { ...completedSample, ref: legacyRef, provider: 'happy', pet:'mochi', petName:'Mochi', service:'General Consultation', ...nextSlot('happy', []), day: nextSlot('happy', [])?.day ?? addDays(localDay(), 1), time:'10:30 AM', status:'Pending', timeline:['Request submitted · Pending'] }

function PortalPreview({ type, onClose }: { type:'admin'|'provider'; onClose:()=>void }) {
  const [approved,setApproved]=useState(type==='provider')
  const [status,setStatus]=useState<Status>('Pending')
  const [updates,setUpdates]=useState<OwnerUpdate[]>([])
  return type==='admin'
    ? <AdminPortal providerApproved={approved} setProviderApproved={setApproved} bookingStatus={status} onLogout={onClose}/>
    : <ProviderPortal bookingStatus={status} setBookingStatus={setStatus} providerApproved={approved}
        updates={updates} notify={update=>setUpdates(previous=>[{...update,id:(previous[0]?.id??0)+1},...previous])}
        ownerQueue={null} ownerBookings={[seedOwnerBooking,completedSample]} onLogout={onClose}/>
}

function EmailTemplates({ onAction }: { onAction: () => void }) {
  return <main className="canvas-page"><PageTitle eyebrow="12 — Email notification templates" title="Clear, branded, and privacy-conscious" copy="Simulated previews only. Appointment emails never include sensitive pet health details."/><div className="email-grid">{emailSamples.map(([title,message],index) => <BrandedEmail key={title} ui={ownerUI} event={{ id:title,title,message,booking:index < 8 ? seedOwnerBooking : undefined,security:index >= 8 }} onAction={onAction}/>)}</div></main>
}

export default function App() {
  const [role,setRole]=useState<Role>('landing')

  const [session,setSession]=useState<Session|null>(()=>readSession())
  const [dark,setDark]=useState(false)
  const [providerApproved,setProviderApproved]=useState(false)
  const [updates,setUpdates]=useState<OwnerUpdate[]>([])
  const [bookings,setBookings]=useState<Booking[]>([seedOwnerBooking,completedSample])
  const [reviews,setReviews]=useState<Review[]>([])
  const [events,setEvents]=useState<Event[]>([{ id:'initial-booking',title:'Appointment request submitted',message:'Your booking is awaiting provider approval.',booking:seedOwnerBooking }, ...demoEvents])
  const [queueError,setQueueError]=useState('')
  useEffect(()=>{
    if(!session) return
    let active=true
    void api<{user:Session['user']}>('/me').catch(()=>{if(active){clearSession();setSession(null);setRole('landing')}})
    if(session.user.role==='provider') void api<{provider:{verification_status:string}}>('/provider/profile').then(result=>{if(active)setProviderApproved(result.provider.verification_status==='verified')}).catch(()=>{if(active)setProviderApproved(false)})
    return ()=>{active=false}
  },[session])
  useEffect(() => {
    const remind = () => {
      const due = bookings.filter(item => item.status === 'Confirmed' && slotStamp(item) > Date.now() && slotStamp(item) - Date.now() <= 86400000)
      if (!due.length) return
      setEvents(previous => {
        const fresh = due.filter(item => !previous.some(event => event.id === `reminder-${item.ref}-${item.day}-${item.time}`))
        return fresh.length ? [...fresh.map(item => ({id:`reminder-${item.ref}-${item.day}-${item.time}`,title:'Upcoming appointment reminder',message:'Your confirmed appointment starts within 24 hours.',booking:item})),...previous] : previous
      })
    }
    remind()
    const interval = window.setInterval(remind,60000)
    return () => window.clearInterval(interval)
  }, [bookings])
  const legacy = bookings.find(item => item.ref === legacyRef)!
  const emit = (title: string, message: string, booking: Booking) => setEvents(previous => [{id:crypto.randomUUID(),title,message,booking},...previous])
  const persist = (booking: Booking, title: string, message: string) => {
    const next = { ...booking, timeline:[...booking.timeline,title] }
    setBookings(previous => previous.map(item => item.ref === next.ref ? next : item))
    emit(title,message,next)
  }
  const providerChange = (booking: Booking, status: BookingStatus) => {
    if (status === 'Confirmed' && !available(booking.provider, booking, bookings, booking.ref)) {
      setQueueError('That slot is no longer available. Ask the owner to request another time.'); return
    }
    setQueueError('')
    persist({...booking,status},`Appointment ${status.toLowerCase()}`,`${providerFor(booking.provider).name} updated your booking to ${status.toLowerCase()}.`)
  }
  const decide = (booking: Booking, approve: boolean) => {
    const proposal = booking.reschedule
    if (!proposal || proposal.status !== 'Pending') return
    if (approve && !available(booking.provider, proposal, bookings, booking.ref)) {setQueueError('That proposed slot is no longer available. Decline the request or ask for another time.');return}
    setQueueError('')
    persist({...booking,...(approve ? {day:proposal.day,time:proposal.time} : {}),reschedule:{...proposal,status:approve ? 'Approved' : 'Declined'}},`Rescheduling request ${approve ? 'approved' : 'declined'}`,approve ? 'The appointment schedule was updated.' : 'Your original schedule is unchanged.')
  }
  const queue = bookings.filter(item => (item.ref !== legacyRef && item.ref !== completedSample.ref) || item.reschedule?.status === 'Pending')
  const ownerQueue = <section className="portal-content !pt-0"><div className="panel space-y-3"><SectionHeader title="Pet owner app requests"/><p className="text-sm text-[var(--muted)]">Review connected demo requests by establishment. Pending requests do not reserve slots.</p>
    {queueError && <p className="text-sm" role="alert">{queueError}</p>}
    {!queue.length ? <p className="text-sm">No new requests from the owner app.</p> : <ProviderTable headers={['Reference / Provider','Pet / Service','Schedule','Status','Actions']} rows={queue.map(item => {
      const next = visitSteps[item.status]
      return {key:item.ref,cells:[<div>{item.ref}<p>{providerFor(item.provider).name}</p></div>,<div>{item.petName}<p>{item.service}</p><details><summary>Contact and notes</summary><p>{item.contact}</p><p>{item.notes || 'No notes'}</p></details></div>,<div>{when(item)}{item.reschedule && <p>Reschedule: {item.reschedule.status} · {when(item.reschedule)}</p>}</div>,<StatusBadge status={item.status}/>,<div className="flex flex-wrap gap-2">
        {item.reschedule?.status === 'Pending' && <><Button onClick={() => decide(item,true)}>Approve new time</Button><Button variant="outline" onClick={() => decide(item,false)}>Decline new time</Button></>}
        {item.status === 'Pending' && item.reschedule?.status !== 'Pending' && item.ref !== legacyRef && <><Button onClick={() => providerChange(item,'Confirmed')}>Accept</Button><Button variant="outline" onClick={() => providerChange(item,'Rejected')}>Decline</Button></>}
        {item.status === 'Confirmed' && item.ref !== legacyRef && <Button variant="outline" onClick={() => providerChange(item,'Cancelled')}>Cancel visit</Button>}
        {next && item.ref !== legacyRef && <Button onClick={() => providerChange(item,next[1] as BookingStatus)}>{next[0]}</Button>}
      </div>]}
    })}/>}
  </div></section>
  const openWorkspace=(next:Session|null)=>{setSession(next);if(next)setRole(next.user.role)}
  const logout=()=>{clearSession();setSession(null);setProviderApproved(false);setRole('landing')}
  return <div className={`app ${dark?'dark':''}`}>
    {role==='landing'?<PortalGate onAuthenticated={openWorkspace}/>:role==='overview'?<Overview setRole={setRole}/>:role==='system'?<DesignSystem/>:role==='admin'?(session?.user.role==='admin'?<AdminPortal providerApproved={providerApproved} setProviderApproved={setProviderApproved} bookingStatus={legacy.status} session={session} onLogout={logout}/>:<PortalGate onAuthenticated={openWorkspace} onBack={()=>setRole('landing')}/>):role==='emails'?<EmailTemplates onAction={() => setRole('owner')}/>:null}
    <div hidden={role !== 'owner'}><OwnerApp ui={ownerUI} bookings={bookings} reviews={reviews} events={[...events,...updates.filter(item => item.owner === appointments[0].owner && (!item.message.includes(legacyRef) || item.title.includes('Proposed'))).map(item => ({id:`provider-${item.id}`,title:item.title,message:item.message,booking:item.message.includes(legacyRef) ? legacy : undefined}))]} approved={providerApproved} legacyStatus={legacy.status} toggleTheme={() => setDark(previous => !previous)}
      submit={booking => {setBookings(previous => [booking,...previous]);emit('Appointment request submitted','Your request is awaiting provider approval. No slot was reserved.',booking)}}
      changeBooking={(booking,action,slot) => { if (!['Pending','Confirmed'].includes(booking.status) || slotStamp(booking) <= Date.now()) return; if (action === 'cancel') persist({...booking,status:'Cancelled',reschedule:booking.reschedule?.status === 'Pending' ? {...booking.reschedule,status:'Declined'} : booking.reschedule},'Appointment cancelled','You cancelled this appointment.'); else if (slot && available(booking.provider,slot,bookings,booking.ref)) persist({...booking,reschedule:{...slot,status:'Pending'}},'Rescheduling request submitted',`Requested ${when(slot)}. The original schedule remains in place.`) }}
      saveReview={review => {if (bookings.some(item => item.ref === review.ref && item.status === 'Completed') && review.rating >= 1 && review.rating <= 5) setReviews(previous => [...previous.filter(item => item.ref !== review.ref),review])}}
    /></div>
    {role==='provider'&&(session?.user.role==='provider'?<ProviderPortal bookingStatus={legacy.status} setBookingStatus={status => providerChange(legacy,status as BookingStatus)} providerApproved={providerApproved} ownerQueue={ownerQueue} ownerBookings={bookings} updates={updates} notify={update => setUpdates(previous => [{ ...update, id: (previous[0]?.id ?? 1) + 1 }, ...previous])} session={session} onLogout={logout}/>:<PortalGate onAuthenticated={openWorkspace} onBack={()=>setRole('landing')}/>)}
  </div>
}
