export type BookingStatus = 'Pending' | 'Confirmed' | 'Checked in' | 'In service' | 'Ready for pickup' | 'Completed' | 'Cancelled' | 'Rejected' | 'No-show'
export type Schedule = { day: string; time: string }
export type Booking = Schedule & { ref: string; provider: string; service: string; pet: string; petName: string; contact: string; notes: string; status: BookingStatus; timeline: string[]; reschedule?: Schedule & { status: 'Pending' | 'Approved' | 'Declined' } }
export type Review = { ref: string; rating: number; text: string; date: string }
export type Pet = { id: string; name: string; breed: string; age: string; species: string; sex: string; weight: string; vaccine: string; updated: string; allergies: string }
export type Event = { id: string; title: string; message: string; booking?: Booking; security?: boolean }
export const municipalities = ['Malolos', 'Meycauayan', 'Baliwag']
export const catalog = [
  { id: 'happy', name: 'Happy Tails Veterinary Clinic', category: 'Veterinary Services', town: 'Malolos', address: 'MacArthur Highway, Malolos, Bulacan', hours: '8:00 AM – 6:00 PM', email: 'hello@happytails.example', phone: '+63 900 000 0110', rating: 4.9, reviews: 128, methods: ['Cash','GCash','Card'], receipts: 'Ask the clinic reception for an itemized receipt.', services: [{ name: 'General Consultation', price: 350, duration: '30 min' }, { name: 'Vaccination', price: 600, duration: '25 min' }, { name: 'Routine Wellness Checkup', price: 450, duration: '40 min' }] },
  { id: 'paws', name: 'Paws & Bubbles Grooming', category: 'Pet Grooming Services', town: 'Meycauayan', address: 'Camalig Road, Meycauayan, Bulacan', hours: '9:00 AM – 7:00 PM', email: 'hello@pawsandbubbles.example', phone: '+63 900 000 0111', rating: 4.8, reviews: 96, methods: ['Cash','GCash'], receipts: 'Receipts are available at the grooming counter.', services: [{ name: 'Full Grooming', price: 650, duration: '90 min' }, { name: 'Bath and Blow-dry', price: 450, duration: '60 min' }, { name: 'Nail Trimming', price: 180, duration: '20 min' }] },
  { id: 'green', name: 'Green Cross Pet Clinic', category: 'Veterinary Services', town: 'Baliwag', address: 'B.S. Aquino Avenue, Baliwag, Bulacan', hours: '8:00 AM – 5:00 PM', email: 'hello@greencrosspets.example', phone: '+63 900 000 0112', rating: 4.7, reviews: 74, methods: ['Cash','Card'], receipts: 'Request a receipt from the cashier.', services: [{ name: 'General Consultation', price: 300, duration: '30 min' }, { name: 'Vaccination', price: 550, duration: '25 min' }] },
]
export type Business = typeof catalog[number]
export const publicBusinesses = (approved: boolean) => catalog.filter(item => item.id !== 'happy' || approved)
export const providerFor = (id: string) => catalog.find(item => item.id === id) ?? catalog[0]
export const serviceFor = (id: string, name: string) => providerFor(id).services.find(item => item.name === name) ?? providerFor(id).services[0]
export const pesos = (value: number) => new Intl.NumberFormat('en-PH', { style: 'currency', currency: 'PHP', maximumFractionDigits: 0 }).format(value)
export const localDay = () => {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Manila', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date())
  return ['year','month','day'].map(type => parts.find(part => part.type === type)?.value).join('-')
}
export const addDays = (day: string, count: number) => new Date(Date.parse(`${day}T12:00:00Z`) + count * 86400000).toISOString().slice(0, 10)
export const dateName = (day: string) => new Intl.DateTimeFormat('en-PH', { timeZone: 'Asia/Manila', month: 'short', day: 'numeric', year: 'numeric' }).format(new Date(`${day}T12:00:00+08:00`))
export const when = (slot: Schedule) => `${dateName(slot.day)} · ${slot.time}`
export const slotStamp = (slot: Schedule) => {
  const [clock, period] = slot.time.split(' ')
  const [hour, minute] = clock.split(':').map(Number)
  return Date.parse(`${slot.day}T${String(hour % 12 + (period === 'PM' ? 12 : 0)).padStart(2,'0')}:${String(minute).padStart(2,'0')}:00+08:00`)
}
export const times = ['9:00 AM', '10:30 AM', '1:00 PM', '2:30 PM', '4:00 PM']
export const holdsSlot = (status: BookingStatus) => ['Confirmed', 'Checked in', 'In service', 'Ready for pickup', 'Completed'].includes(status)
export function available(provider: string, slot: Schedule, records: Booking[], exclude?: string) {
  const day = new Date(`${slot.day}T12:00:00Z`).getUTCDay()
  if (day === 0 || !times.includes(slot.time) || slotStamp(slot) <= Date.now()) return false
  if ((provider === 'happy' && slot.time === '1:00 PM') || (provider === 'green' && slot.time === '4:00 PM') || slot.time === '2:30 PM' && day === 6) return false
  return !records.some(b => b.ref !== exclude && b.provider === provider && b.day === slot.day && b.time === slot.time && holdsSlot(b.status))
}
export const nextSlot = (provider: string, records: Booking[]) => Array.from({length: 14}, (_, i) => addDays(localDay(), i + 1)).flatMap(day => times.map(time => ({ day, time }))).find(slot => available(provider, slot, records))
export const initialPets: Pet[] = [
  { id: 'mochi', name: 'Mochi', breed: 'Shih Tzu', age: '3', species: 'Dog', sex: 'Female', weight: '6.2', vaccine: 'Up to date', updated: '2026-06-15', allergies: 'Chicken protein (owner reported)' },
  { id: 'luna', name: 'Luna', breed: 'Domestic Shorthair', age: '2', species: 'Cat', sex: 'Female', weight: '4.1', vaccine: 'Update needed', updated: '2026-05-22', allergies: 'None reported' },
]
export const completedSample: Booking = { ref: 'PWS-240522-006', provider: 'paws', service: 'Full Grooming', pet: 'luna', petName: 'Luna', day: '2026-05-22', time: '10:30 AM', contact: '0900 000 0101', notes: '', status: 'Completed', timeline: ['Request submitted', 'Confirmed by provider', 'Visit completed'] }
export const emailSamples = [
  ['Appointment request submitted', 'Your request is pending. Wait for the provider to approve the appointment.'],
  ['Appointment confirmed', 'Your provider approved the requested appointment.'],
  ['Appointment rejected', 'The provider could not approve this request. You can browse for a different schedule.'],
  ['Appointment cancelled', 'The appointment was cancelled. It no longer reserves capacity.'],
  ['Rescheduling request submitted', 'The original appointment stays in place until the provider approves the change.'],
  ['Rescheduling request approved', 'Your provider accepted your new appointment schedule.'],
  ['Rescheduling request declined', 'The original appointment date and time remain in place.'],
  ['Upcoming appointment reminder', 'Your confirmed appointment is tomorrow.'],
  ['Verify your email', 'Confirm the email used for your Pawssible account.'],
  ['Reset your password', 'Review the password reset requested for your Pawssible account.'],
] as const
export const demoEvents: Event[] = emailSamples.slice(7).map(([title, message], i) => ({ id: `demo-${i}`, title, message, security: i > 0 }))
