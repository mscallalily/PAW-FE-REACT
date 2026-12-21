import { createServer } from 'node:http'
import { DatabaseSync } from 'node:sqlite'
import { createHmac, pbkdf2Sync, randomBytes, timingSafeEqual } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = dirname(fileURLToPath(import.meta.url))
const dbFile = resolve(process.env.PAWSSIBLE_DB || `${root}/pawssible.sqlite3`)
const db = new DatabaseSync(dbFile)
db.exec('PRAGMA foreign_keys=ON; PRAGMA journal_mode=WAL;')
db.exec(readFileSync(`${root}/schema.sql`, 'utf8'))
const secret = process.env.PAWSSIBLE_SECRET || (process.env.PAWSSIBLE_ENV === 'production' ? '' : `local-only-${dbFile}`)
if (!secret) throw new Error('PAWSSIBLE_SECRET is required in production')
const port = Number(process.env.PAWSSIBLE_PORT || 8787)

class HttpError extends Error { constructor(status, message) { super(message); this.status = status } }
const stmt = (sql, ...args) => db.prepare(sql).get(...args)
const rows = (sql, ...args) => db.prepare(sql).all(...args)
const run = (sql, ...args) => db.prepare(sql).run(...args)
const tokenFor = user => {
  const payload = Buffer.from(JSON.stringify({ sub: user.id, role: user.role, exp: Date.now() + 8 * 60 * 60_000 })).toString('base64url')
  return `${payload}.${createHmac('sha256', secret).update(payload).digest('base64url')}`
}
function parseToken(req) {
  const value = req.headers.authorization || ''
  if (!value.startsWith('Bearer ')) throw new HttpError(401, 'Sign in to continue')
  const [payload, signature] = value.slice(7).split('.')
  if (!payload || !signature) throw new HttpError(401, 'Sign in to continue')
  const expected = createHmac('sha256', secret).update(payload).digest()
  let actual
  try { actual = Buffer.from(signature, 'base64url') } catch { throw new HttpError(401, 'Sign in to continue') }
  if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) throw new HttpError(401, 'Sign in to continue')
  let claims
  try { claims = JSON.parse(Buffer.from(payload, 'base64url').toString()) } catch { throw new HttpError(401, 'Sign in to continue') }
  if (claims.exp < Date.now()) throw new HttpError(401, 'Session expired')
  const user = stmt('SELECT id,email,full_name,role,active,email_verified FROM users WHERE id=?', claims.sub)
  if (!user || !user.active || claims.role !== user.role) throw new HttpError(401, 'Account is unavailable')
  return user
}
function passwordHash(password) {
  const salt = randomBytes(16)
  return `pbkdf2_sha256$310000$${salt.toString('base64url')}$${pbkdf2Sync(password, salt, 310000, 32, 'sha256').toString('base64url')}`
}
function passwordValid(password, stored) {
  const [algorithm, rounds, salt, key] = (stored || '').split('$')
  if (algorithm !== 'pbkdf2_sha256') return false
  const expected = Buffer.from(key || '', 'base64url')
  const actual = pbkdf2Sync(password, Buffer.from(salt, 'base64url'), Number(rounds), 32, 'sha256')
  return expected.length === actual.length && timingSafeEqual(expected, actual)
}
async function body(req) {
  let raw = ''; for await (const part of req) { raw += part; if (raw.length > 1_000_000) throw new HttpError(413, 'Request too large') }
  try { return raw ? JSON.parse(raw) : {} } catch { throw new HttpError(400, 'Invalid JSON request') }
}
function send(res, status, value) {
  const raw = JSON.stringify(value)
  res.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'content-length': Buffer.byteLength(raw), 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' })
  res.end(raw)
}
const emailOk = value => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)
function manilaDateParts(date) {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Manila', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(date)
  return Object.fromEntries(parts.filter(part => part.type !== 'literal').map(part => [part.type, part.value]))
}
function manilaInstant(day, time) {
  const [year, month, date] = day.split('-').map(Number), [hour, minute] = time.split(':').map(Number)
  return new Date(Date.UTC(year, month - 1, date, hour - 8, minute))
}
function validScheduledSlot(providerId, start, end) {
  const local = manilaDateParts(start), day = `${local.year}-${local.month}-${local.day}`
  const weekday = new Date(Date.UTC(Number(local.year), Number(local.month) - 1, Number(local.day), 12)).getUTCDay()
  if (stmt('SELECT 1 FROM unavailable_dates WHERE provider_id=? AND day=?', providerId, day)) return false
  const schedule = stmt('SELECT * FROM schedules WHERE provider_id=? AND weekday=?', providerId, weekday)
  if (!schedule) return false
  const begin = `${local.hour}:${local.minute}`
  const endLocal = manilaDateParts(end), finish = `${endLocal.hour}:${endLocal.minute}`
  if (begin < schedule.opens || finish > schedule.closes) return false
  if (schedule.break_start && schedule.break_end && begin < schedule.break_end && finish > schedule.break_start) return false
  const fromOpen = Number(begin.slice(0,2))*60 + Number(begin.slice(3)) - (Number(schedule.opens.slice(0,2))*60 + Number(schedule.opens.slice(3)))
  return fromOpen >= 0 && fromOpen % schedule.slot_minutes === 0
}

async function route(req, res) {
  const url = new URL(req.url, 'http://localhost')
  const path = url.pathname.replace(/\/$/, '') || '/'
  const method = req.method
  const data = ['POST', 'PATCH', 'DELETE'].includes(method) ? await body(req) : {}
  if (path === '/api/health' && method === 'GET') return send(res, 200, { ok: true, service: 'pawssible-api' })
  if (path === '/api/auth/register' && method === 'POST') {
    const email = String(data.email || '').trim().toLowerCase(), name = String(data.fullName || '').trim(), password = String(data.password || '')
    if (!emailOk(email) || !name || name.length > 120) throw new HttpError(400, 'Enter a valid email and full name')
    if (password.length < 10 || password.length > 200) throw new HttpError(400, 'Password must be at least 10 characters')
    let result
    try { result = run("INSERT INTO users(email,full_name,password_hash,role) VALUES(?,?,?,'owner')", email, name, passwordHash(password)) }
    catch (e) { if (String(e).includes('UNIQUE')) throw new HttpError(409, 'An account with that email already exists'); throw e }
    const user = stmt('SELECT id,email,full_name,role,active,email_verified FROM users WHERE id=?', Number(result.lastInsertRowid))
    return send(res, 201, { token: tokenFor(user), user })
  }
  if (path === '/api/auth/login' && method === 'POST') {
    const found = stmt('SELECT * FROM users WHERE email=? COLLATE NOCASE', String(data.email || '').trim())
    if (!found || !passwordValid(String(data.password || ''), found.password_hash) || !found.active) throw new HttpError(401, 'Email or password is incorrect')
    const user = { id: found.id, email: found.email, full_name: found.full_name, role: found.role, active: found.active, email_verified: found.email_verified }
    return send(res, 200, { token: tokenFor(user), user })
  }
  if (path === '/api/provider-applications' && method === 'POST') {
    const email = String(data.email || '').trim().toLowerCase(), name = String(data.ownerName || '').trim(), password = String(data.password || '')
    if (!emailOk(email) || !name || ['businessName','phone','address','municipality','category'].some(key => !String(data[key] || '').trim())) throw new HttpError(400, 'Complete the owner and business details')
    if (password.length < 10) throw new HttpError(400, 'Password must be at least 10 characters')
    db.exec('BEGIN IMMEDIATE')
    try {
      const userResult = run("INSERT INTO users(email,full_name,password_hash,role) VALUES(?,?,?,'provider')", email, name, passwordHash(password))
      const userId = Number(userResult.lastInsertRowid)
      run('INSERT INTO providers(user_id,business_name,phone,address,municipality,province,category,description) VALUES(?,?,?,?,?,?,?,?)', userId, String(data.businessName).trim(), String(data.phone).trim(), String(data.address).trim(), String(data.municipality).trim(), 'Bulacan', String(data.category).trim(), String(data.description || '').slice(0, 3000))
      db.exec('COMMIT')
      const user = stmt('SELECT id,email,full_name,role,active,email_verified FROM users WHERE id=?', userId)
      return send(res, 201, { token: tokenFor(user), user, verificationStatus: 'pending' })
    } catch (e) { db.exec('ROLLBACK'); if (String(e).includes('UNIQUE')) throw new HttpError(409, 'An account with that email already exists'); throw e }
  }
  if (path.startsWith('/api/auth/')) throw new HttpError(404,'Authentication endpoint not found')
  if (path === '/api/directory' && method === 'GET') {
    const providers = rows("SELECT p.*,ROUND(AVG(r.rating),1) rating,COUNT(r.id) review_count FROM providers p LEFT JOIN reviews r ON r.provider_id=p.id WHERE p.verification_status='verified' GROUP BY p.id ORDER BY p.business_name")
    return send(res, 200, { providers: providers.map(p => ({ ...p, services: rows('SELECT id,name,description,price,duration_minutes FROM services WHERE provider_id=? AND active=1', p.id), schedules: rows('SELECT weekday,opens,closes,slot_minutes,break_start,break_end FROM schedules WHERE provider_id=? ORDER BY weekday', p.id) })) })
  }
  const availabilityMatch = path.match(/^\/api\/providers\/(\d+)\/availability$/)
  if (availabilityMatch && method === 'GET') {
    const providerId = Number(availabilityMatch[1]), day = url.searchParams.get('day') || '', duration = Number(url.searchParams.get('durationMinutes') || 30)
    if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || !Number.isInteger(duration) || duration < 5 || duration > 1440) throw new HttpError(400, 'Choose a valid date and service duration')
    const provider = stmt("SELECT id FROM providers WHERE id=? AND verification_status='verified'", providerId)
    if (!provider) throw new HttpError(404, 'Verified provider not found')
    const todayParts=manilaDateParts(new Date()), today=`${todayParts.year}-${todayParts.month}-${todayParts.day}`
    const weekday = new Date(Date.UTC(Number(day.slice(0,4)), Number(day.slice(5,7))-1, Number(day.slice(8,10)),12)).getUTCDay()
    const schedule = stmt('SELECT * FROM schedules WHERE provider_id=? AND weekday=?', providerId, weekday)
    const unavailable = !!stmt('SELECT 1 FROM unavailable_dates WHERE provider_id=? AND day=?', providerId, day)
    const slots = []
    if (schedule && !unavailable && day >= today) {
      const startMinutes = Number(schedule.opens.slice(0,2))*60 + Number(schedule.opens.slice(3))
      const finishMinutes = Number(schedule.closes.slice(0,2))*60 + Number(schedule.closes.slice(3))
      for (let minute=startMinutes; minute+duration<=finishMinutes; minute+=schedule.slot_minutes) {
        const hh=String(Math.floor(minute/60)).padStart(2,'0'), mm=String(minute%60).padStart(2,'0'), starts=manilaInstant(day,`${hh}:${mm}`), ends=new Date(+starts+duration*60000)
        if (schedule.break_start && schedule.break_end) {
          const br=Number(schedule.break_start.slice(0,2))*60+Number(schedule.break_start.slice(3)), be=Number(schedule.break_end.slice(0,2))*60+Number(schedule.break_end.slice(3))
          if (minute < be && minute+duration > br) continue
        }
        const occupied=stmt("SELECT 1 FROM appointments WHERE provider_id=? AND status IN ('Confirmed','Completed') AND starts_at < ? AND ends_at > ?",providerId,ends.toISOString(),starts.toISOString())
        if (!occupied && +starts>Date.now()) slots.push({ startsAt:starts.toISOString(), endsAt:ends.toISOString(), label:`${String((Math.floor(minute/60)+11)%12+1).padStart(2,'0')}:${mm} ${minute<720?'AM':'PM'}` })
      }
    }
    return send(res,200,{ day, slots })
  }
  const user = parseToken(req)
  if (path === '/api/me' && method === 'GET') return send(res, 200, { user })
  if (path === '/api/provider/profile' && method === 'GET') {
    if (user.role!=='provider') throw new HttpError(403,'Provider account required')
    const provider=stmt('SELECT id,business_name,phone,address,municipality,province,category,description,verification_status,rejection_reason FROM providers WHERE user_id=?',user.id)
    if (!provider) throw new HttpError(404,'Provider profile not found')
    return send(res,200,{provider})
  }
  if (path === '/api/pets' && method === 'GET') return send(res, 200, { pets: rows('SELECT * FROM pets WHERE owner_id=? ORDER BY id DESC', user.id) })
  if (path === '/api/pets' && method === 'POST') {
    if (user.role !== 'owner') throw new HttpError(403, 'Owner account required')
    const name = String(data.name || '').trim(), species = String(data.species || '').trim()
    if (!name || !species) throw new HttpError(400, 'Pet name and species are required')
    const saved = run('INSERT INTO pets(owner_id,name,species,breed,birthdate,sex,weight,notes) VALUES(?,?,?,?,?,?,?,?)', user.id, name, species, String(data.breed || '').slice(0, 100), data.birthdate || null, data.sex || null, data.weight ?? null, String(data.notes || '').slice(0, 2000))
    return send(res, 201, { pet: stmt('SELECT * FROM pets WHERE id=?', Number(saved.lastInsertRowid)) })
  }
  const petMatch = path.match(/^\/api\/pets\/(\d+)$/)
  if (petMatch && ['PATCH','DELETE'].includes(method)) {
    const pet = stmt('SELECT id FROM pets WHERE id=? AND owner_id=?', Number(petMatch[1]), user.id)
    if (!pet) throw new HttpError(404, 'Pet profile not found')
    if (method === 'DELETE') { run('DELETE FROM pets WHERE id=?', pet.id); return send(res, 200, { ok: true }) }
    const fields = ['name','species','breed','birthdate','sex','weight','photo_url','notes'].filter(key => key in data)
    if (!fields.length) throw new HttpError(400, 'No editable fields supplied')
    run(`UPDATE pets SET ${fields.map(key => `${key}=?`).join(',')} WHERE id=?`, ...fields.map(key => data[key]), pet.id)
    return send(res, 200, { pet: stmt('SELECT * FROM pets WHERE id=?', pet.id) })
  }
  if (path === '/api/appointments' && method === 'GET') {
    const predicate = user.role === 'owner' ? ['a.owner_id=?', user.id] : user.role === 'provider' ? ['p.user_id=?', user.id] : ['1=1', null]
    const appointments = predicate[1] == null
      ? rows('SELECT a.*,s.name service,p.business_name FROM appointments a JOIN services s ON s.id=a.service_id JOIN providers p ON p.id=a.provider_id ORDER BY starts_at DESC')
      : rows(`SELECT a.*,s.name service,p.business_name FROM appointments a JOIN services s ON s.id=a.service_id JOIN providers p ON p.id=a.provider_id WHERE ${predicate[0]} ORDER BY starts_at DESC`, predicate[1])
    return send(res, 200, { appointments })
  }
  if (path === '/api/appointments' && method === 'POST') {
    if (user.role !== 'owner') throw new HttpError(403, 'Owner account required')
    const start = new Date(data.startsAt), end = new Date(data.endsAt), petId = Number(data.petId), serviceId = Number(data.serviceId)
    if (!Number.isFinite(+start) || !Number.isFinite(+end) || +start <= Date.now() || +end <= +start || !petId || !serviceId) throw new HttpError(400, 'Choose a valid future appointment time, pet, and service')
    const pet = stmt('SELECT id FROM pets WHERE id=? AND owner_id=?', petId, user.id)
    const service = stmt("SELECT s.*,p.id provider_id FROM services s JOIN providers p ON p.id=s.provider_id WHERE s.id=? AND s.active=1 AND p.verification_status='verified'", serviceId)
    if (!pet || !service) throw new HttpError(400, 'Pet or available service not found')
    if (+end - +start !== service.duration_minutes * 60_000 || !validScheduledSlot(service.provider_id,start,end)) throw new HttpError(409,'That time does not match the provider schedule')
    db.exec('BEGIN IMMEDIATE')
    try {
      const clash = stmt("SELECT 1 FROM appointments WHERE provider_id=? AND status IN ('Confirmed','Completed') AND starts_at < ? AND ends_at > ?", service.provider_id, end.toISOString(), start.toISOString())
      if (clash) throw new HttpError(409, 'That appointment time is no longer available')
      const reference = `PWS-${randomBytes(5).toString('hex').toUpperCase()}`
      const saved = run('INSERT INTO appointments(reference,owner_id,provider_id,service_id,pet_id,starts_at,ends_at,notes) VALUES(?,?,?,?,?,?,?,?)', reference, user.id, service.provider_id, serviceId, petId, start.toISOString(), end.toISOString(), String(data.notes || '').slice(0, 2000))
      db.exec('COMMIT')
      return send(res, 201, { id: Number(saved.lastInsertRowid), reference, status: 'Pending' })
    } catch (e) { db.exec('ROLLBACK'); throw e }
  }
  if (path === '/api/provider/services' && method === 'POST') {
    if (user.role !== 'provider') throw new HttpError(403, 'Provider account required')
    const provider = stmt('SELECT id FROM providers WHERE user_id=?', user.id)
    const name = String(data.name || '').trim(), price = Number(data.price), duration = Number(data.durationMinutes)
    if (!provider || !name || !Number.isFinite(price) || price < 0 || !Number.isInteger(duration) || duration < 5 || duration > 1440) throw new HttpError(400, 'Enter a service name, valid price, and duration')
    const saved = run('INSERT INTO services(provider_id,name,description,price,duration_minutes) VALUES(?,?,?,?,?)', provider.id, name, String(data.description || '').slice(0, 2000), price, duration)
    return send(res, 201, { service: stmt('SELECT * FROM services WHERE id=?', Number(saved.lastInsertRowid)) })
  }
  if (path === '/api/provider/schedule' && method === 'POST') {
    if (user.role !== 'provider') throw new HttpError(403, 'Provider account required')
    const weekday = Number(data.weekday), opens = String(data.opens || ''), closes = String(data.closes || ''), slot = Number(data.slotMinutes || 30)
    if (!Number.isInteger(weekday) || weekday < 0 || weekday > 6 || !/^\d{2}:\d{2}$/.test(opens) || !/^\d{2}:\d{2}$/.test(closes) || opens >= closes || !Number.isInteger(slot) || slot < 5 || slot > 480) throw new HttpError(400, 'Enter valid operating hours')
    const provider = stmt('SELECT id FROM providers WHERE user_id=?', user.id)
    if (!provider) throw new HttpError(404, 'Provider profile not found')
    run('INSERT INTO schedules(provider_id,weekday,opens,closes,slot_minutes,break_start,break_end) VALUES(?,?,?,?,?,?,?) ON CONFLICT(provider_id,weekday) DO UPDATE SET opens=excluded.opens,closes=excluded.closes,slot_minutes=excluded.slot_minutes,break_start=excluded.break_start,break_end=excluded.break_end', provider.id, weekday, opens, closes, slot, data.breakStart || null, data.breakEnd || null)
    return send(res, 200, { schedule: stmt('SELECT * FROM schedules WHERE provider_id=? AND weekday=?', provider.id, weekday) })
  }
  const appointmentMatch = path.match(/^\/api\/appointments\/(\d+)$/)
  if (appointmentMatch && method === 'PATCH') {
    if (!['provider','admin'].includes(user.role)) throw new HttpError(403, 'Provider or administrator account required')
    const status = data.status
    if (!['Confirmed','Rejected','Cancelled','Completed'].includes(status)) throw new HttpError(400, 'Invalid appointment status')
    const appointment = stmt('SELECT a.*,p.user_id provider_user FROM appointments a JOIN providers p ON p.id=a.provider_id WHERE a.id=?', Number(appointmentMatch[1]))
    if (!appointment || (user.role === 'provider' && appointment.provider_user !== user.id)) throw new HttpError(404, 'Appointment not found')
    if (!['Pending','Confirmed'].includes(appointment.status) || (status === 'Completed' && appointment.status !== 'Confirmed')) throw new HttpError(409, 'Appointment status cannot be changed')
    if (status === 'Confirmed') {
      const clash = stmt("SELECT 1 FROM appointments WHERE provider_id=? AND id<>? AND status IN ('Confirmed','Completed') AND starts_at < ? AND ends_at > ?", appointment.provider_id, appointment.id, appointment.ends_at, appointment.starts_at)
      if (clash) throw new HttpError(409, 'That appointment time has already been booked')
    }
    run('UPDATE appointments SET status=? WHERE id=?', status, appointment.id)
    run('INSERT INTO notifications(user_id,title,body) VALUES(?,?,?)', appointment.owner_id, `Appointment ${status.toLowerCase()}`, `Your appointment status is now ${status.toLowerCase()}.`)
    run('INSERT INTO activity_logs(actor_id,action,entity_type,entity_id) VALUES(?,?,?,?)', user.id, `appointment.${status.toLowerCase()}`, 'appointment', appointment.id)
    return send(res, 200, { id: appointment.id, status })
  }
  if (appointmentMatch && method === 'DELETE') {
    if (user.role !== 'owner') throw new HttpError(403,'Owner account required')
    const appointment=stmt('SELECT id,owner_id,status,starts_at FROM appointments WHERE id=?',Number(appointmentMatch[1]))
    if (!appointment || appointment.owner_id!==user.id) throw new HttpError(404,'Appointment not found')
    if (!['Pending','Confirmed'].includes(appointment.status) || +new Date(appointment.starts_at)<=Date.now()) throw new HttpError(409,'This appointment can no longer be cancelled')
    run("UPDATE appointments SET status='Cancelled' WHERE id=?",appointment.id)
    run('INSERT INTO notifications(user_id,title,body) VALUES(?,?,?)',user.id,'Appointment cancelled','Your appointment was cancelled.')
    return send(res,200,{id:appointment.id,status:'Cancelled'})
  }
  if (path === '/api/notifications' && method === 'GET') return send(res, 200, { notifications: rows('SELECT * FROM notifications WHERE user_id=? ORDER BY id DESC LIMIT 100', user.id) })
  if (path === '/api/admin/stats' && method === 'GET') {
    if (user.role !== 'admin') throw new HttpError(403, 'Administrator account required')
    const stats = Object.fromEntries(['users','providers','appointments','reviews'].map(table => [table, stmt(`SELECT COUNT(*) n FROM ${table}`).n]))
    stats.pendingProviders = stmt("SELECT COUNT(*) n FROM providers WHERE verification_status='pending'").n
    stats.appointmentStatuses = Object.fromEntries(rows('SELECT status,COUNT(*) n FROM appointments GROUP BY status').map(row => [row.status, row.n]))
    return send(res, 200, stats)
  }
  const providerDecision = path.match(/^\/api\/admin\/providers\/(\d+)$/)
  if (providerDecision && method === 'PATCH') {
    if (user.role !== 'admin') throw new HttpError(403, 'Administrator account required')
    if (!['verified','rejected','suspended'].includes(data.status)) throw new HttpError(400, 'Invalid verification decision')
    const providerId = Number(providerDecision[1])
    const provider = stmt('SELECT id,user_id FROM providers WHERE id=?', providerId)
    if (!provider) throw new HttpError(404, 'Provider application not found')
    run('UPDATE providers SET verification_status=?,rejection_reason=? WHERE id=?', data.status, String(data.reason || '').slice(0, 1000) || null, providerId)
    run('INSERT INTO notifications(user_id,title,body) VALUES(?,?,?)', provider.user_id, `Provider application ${data.status}`, `Your business application is ${data.status}.`)
    run('INSERT INTO activity_logs(actor_id,action,entity_type,entity_id) VALUES(?,?,?,?)', user.id, `provider.${data.status}`, 'provider', providerId)
    return send(res, 200, { status: data.status })
  }
  throw new HttpError(404, 'API endpoint not found')
}

const server = createServer(async (req, res) => {
  try { await route(req, res) }
  catch (error) {
    if (error instanceof HttpError) return send(res, error.status, { error: error.message })
    if (String(error).includes('UNIQUE constraint failed')) return send(res, 409, { error: 'That record already exists' })
    console.error('Request failed:', error)
    send(res, 500, { error: 'The request could not be completed' })
  }
})
server.listen(port, process.env.PAWSSIBLE_HOST || '127.0.0.1', () => console.log(`Pawssible API listening on port ${port}; DB ${dbFile}`))
for (const signal of ['SIGINT','SIGTERM']) process.on(signal, () => server.close(() => { db.close(); process.exit(0) }))
