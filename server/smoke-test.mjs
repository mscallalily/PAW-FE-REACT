import { spawn } from 'node:child_process'
import { tmpdir } from 'node:os'
import { mkdtempSync, rmSync } from 'node:fs'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { pbkdf2Sync, randomBytes } from 'node:crypto'
import { fileURLToPath } from 'node:url'

const folder = mkdtempSync(join(tmpdir(), 'pawssible-api-'))
const dbFile = join(folder, 'test.sqlite3')
const port = 18787 + Math.floor(Math.random() * 1000)
const secret = 'test-secret-that-is-never-used-in-production'
const database = new DatabaseSync(dbFile)
database.exec(readFileSync(fileURLToPath(new URL('./schema.sql', import.meta.url)), 'utf8'))
const adminPassword='admin-test-password-strong', adminSalt=randomBytes(16)
const adminHash=`pbkdf2_sha256$310000$${adminSalt.toString('base64url')}$${pbkdf2Sync(adminPassword,adminSalt,310000,32,'sha256').toString('base64url')}`
database.prepare("INSERT INTO users(email,full_name,password_hash,role,email_verified) VALUES(?,?,?,'admin',1)").run('admin@test.invalid','Test Admin',adminHash)
database.close()
const child = spawn(process.execPath, [fileURLToPath(new URL('./api.mjs', import.meta.url))], {
  env: { ...process.env, PAWSSIBLE_DB: dbFile, PAWSSIBLE_SECRET: secret, PAWSSIBLE_PORT: String(port) },
  stdio: 'ignore',
})
const base = `http://127.0.0.1:${port}`
async function request(path, { method = 'GET', token, body, expected = 200 } = {}) {
  const response = await fetch(base + path, { method, headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}), ...(body ? { 'Content-Type': 'application/json' } : {}) }, body: body ? JSON.stringify(body) : undefined })
  const result = await response.json()
  if (response.status !== expected) throw new Error(`${method} ${path}: expected ${expected}, got ${response.status}: ${JSON.stringify(result)}`)
  return result
}

try {
  let healthy = false
  for (let i = 0; i < 50 && !healthy; i++) {
    try { healthy = (await request('/api/health')).ok } catch { await new Promise(resolve => setTimeout(resolve, 100)) }
  }
  if (!healthy) throw new Error('API did not start')
  const owner = await request('/api/auth/register', { method: 'POST', expected: 201, body: { fullName: 'Test Owner', email: 'owner@test.invalid', password: 'owner-test-password', role:'admin' } })
  if (owner.user.role !== 'owner') throw new Error('Public registration must create pet-owner accounts only')
  await request('/api/auth/admin-bootstrap', { method:'POST', expected:404, body:{fullName:'Public Admin',email:'public-admin@test.invalid',password:'not-allowed-password'} })
  const ownerLogin = await request('/api/auth/login', { method: 'POST', body: { email: 'owner@test.invalid', password: 'owner-test-password' } })
  if (!ownerLogin.token) throw new Error('Login did not return a session token')
  const pet = await request('/api/pets', { method: 'POST', token: owner.token, expected: 201, body: { name: 'Mochi', species: 'Cat' } })
  await request('/api/pets', { token: ownerLogin.token })
  const other = await request('/api/auth/register', { method: 'POST', expected: 201, body: { fullName: 'Other Owner', email: 'other@test.invalid', password: 'other-test-password' } })
  const otherPet = await request('/api/pets', { method: 'POST', token: other.token, expected: 201, body: { name: 'Bruno', species: 'Dog' } })
  await request(`/api/pets/${pet.pet.id}`, { method: 'PATCH', token: other.token, expected: 404, body: { name: 'Stolen' } })
  const providerRegistration = await request('/api/provider-applications', { method: 'POST', expected: 201, body: { ownerName: 'Test Provider', businessName: 'Bulacan Pet Care', email: 'provider@test.invalid', password: 'provider-test-password', phone: '09000000000', address: 'Malolos', municipality: 'Malolos', category: 'Veterinary Services' } })
  const provider = await request('/api/auth/login', { method:'POST', body:{ email:'provider@test.invalid', password:'provider-test-password' } })
  if (provider.user.role !== 'provider' || providerRegistration.user.id !== provider.user.id) throw new Error('Provider registration/login did not return the same provider account')
  const profile = await request('/api/provider/profile', { token: provider.token })
  if (profile.provider.verification_status !== 'pending') throw new Error('New providers should remain pending administrator verification')
  await request('/api/directory')
  const admin = await request('/api/auth/login', { method: 'POST', body: { email: 'admin@test.invalid', password: adminPassword } })
  if (admin.user.role !== 'admin') throw new Error('Admin login did not return an administrator account')
  const application = (await request('/api/admin/stats', { token: admin.token })).pendingProviders
  if (application !== 1) throw new Error(`Expected one pending provider, got ${application}`)
  await request('/api/admin/providers/1', { method: 'PATCH', token: admin.token, body: { status: 'verified' } })
  if ((await request('/api/provider/profile',{token:provider.token})).provider.verification_status!=='verified') throw new Error('Provider verification status did not update')
  const service = await request('/api/provider/services', { method: 'POST', token: provider.token, expected: 201, body: { name: 'Consultation', price: 350, durationMinutes: 30 } })
  await request('/api/provider/schedule', { method: 'POST', token: provider.token, body: { weekday: 1, opens: '09:00', closes: '17:00' } })
  const localParts = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Manila', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date())
  const localToday = `${localParts.find(p=>p.type==='year').value}-${localParts.find(p=>p.type==='month').value}-${localParts.find(p=>p.type==='day').value}`
  const monday = new Date(`${localToday}T12:00:00Z`)
  do { monday.setUTCDate(monday.getUTCDate()+1) } while (monday.getUTCDay() !== 1)
  const mondayParts = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Manila', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(monday)
  const mondayDay = `${mondayParts.find(p=>p.type==='year').value}-${mondayParts.find(p=>p.type==='month').value}-${mondayParts.find(p=>p.type==='day').value}`
  const available = await request(`/api/providers/1/availability?day=${mondayDay}&durationMinutes=30`)
  if (!available.slots.some(slot => slot.label === '10:00 AM')) throw new Error('The configured provider schedule did not return its bookable hours')
  const start = new Date(`${mondayDay}T10:00:00+08:00`)
  const end = new Date(+start + 30 * 60000)
  const booking = await request('/api/appointments', { method: 'POST', token: owner.token, expected: 201, body: { petId: pet.pet.id, serviceId: service.service.id, startsAt: start.toISOString(), endsAt: end.toISOString() } })
  const second = await request('/api/appointments', { method: 'POST', token: other.token, expected: 201, body: { petId: otherPet.pet.id, serviceId: service.service.id, startsAt: start.toISOString(), endsAt: end.toISOString() } })
  const providerBookings = await request('/api/appointments', { token: provider.token })
  if (providerBookings.appointments.length !== 2) throw new Error('Provider could not see shared appointments')
  await request(`/api/appointments/${booking.id}`, { method: 'PATCH', token: provider.token, body: { status: 'Confirmed' } })
  await request(`/api/appointments/${second.id}`, { method: 'PATCH', token: provider.token, expected: 409, body: { status: 'Confirmed' } })
  console.log('PASS: owner auth, pet isolation, provider registration/login, admin login, provider verification, services/schedules, shared booking, and double-booking prevention')
} finally {
  child.kill()
  await new Promise(resolve => setTimeout(resolve, 150))
  rmSync(folder, { recursive: true, force: true })
}
