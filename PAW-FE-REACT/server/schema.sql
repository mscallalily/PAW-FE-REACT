PRAGMA foreign_keys = ON;
CREATE TABLE IF NOT EXISTS users (
 id INTEGER PRIMARY KEY, email TEXT NOT NULL UNIQUE COLLATE NOCASE,
 full_name TEXT NOT NULL, password_hash TEXT NOT NULL,
 role TEXT NOT NULL CHECK(role IN ('owner','provider','admin')),
 active INTEGER NOT NULL DEFAULT 1, email_verified INTEGER NOT NULL DEFAULT 0,
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS pets (
 id INTEGER PRIMARY KEY, owner_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 name TEXT NOT NULL, species TEXT NOT NULL, breed TEXT NOT NULL DEFAULT '', birthdate TEXT,
 sex TEXT, weight REAL, photo_url TEXT, notes TEXT NOT NULL DEFAULT '', created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS providers (
 id INTEGER PRIMARY KEY, user_id INTEGER NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
 business_name TEXT NOT NULL, phone TEXT NOT NULL, address TEXT NOT NULL,
 municipality TEXT NOT NULL, province TEXT NOT NULL DEFAULT 'Bulacan', category TEXT NOT NULL,
 description TEXT NOT NULL DEFAULT '', verification_status TEXT NOT NULL DEFAULT 'pending'
 CHECK(verification_status IN ('pending','verified','rejected','suspended')),
 rejection_reason TEXT, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS provider_documents (
 id INTEGER PRIMARY KEY, provider_id INTEGER NOT NULL REFERENCES providers(id) ON DELETE CASCADE,
 filename TEXT NOT NULL, storage_key TEXT NOT NULL, uploaded_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS services (
 id INTEGER PRIMARY KEY, provider_id INTEGER NOT NULL REFERENCES providers(id) ON DELETE CASCADE,
 name TEXT NOT NULL, description TEXT NOT NULL DEFAULT '', price REAL NOT NULL CHECK(price >= 0),
 duration_minutes INTEGER NOT NULL CHECK(duration_minutes > 0), active INTEGER NOT NULL DEFAULT 1
);
CREATE TABLE IF NOT EXISTS schedules (
 id INTEGER PRIMARY KEY, provider_id INTEGER NOT NULL REFERENCES providers(id) ON DELETE CASCADE,
 weekday INTEGER NOT NULL CHECK(weekday BETWEEN 0 AND 6), opens TEXT NOT NULL, closes TEXT NOT NULL,
 slot_minutes INTEGER NOT NULL DEFAULT 30, break_start TEXT, break_end TEXT, UNIQUE(provider_id,weekday)
);
CREATE TABLE IF NOT EXISTS unavailable_dates (
 provider_id INTEGER NOT NULL REFERENCES providers(id) ON DELETE CASCADE, day TEXT NOT NULL,
 reason TEXT NOT NULL DEFAULT '', PRIMARY KEY(provider_id,day)
);
CREATE TABLE IF NOT EXISTS appointments (
 id INTEGER PRIMARY KEY, reference TEXT NOT NULL UNIQUE, owner_id INTEGER NOT NULL REFERENCES users(id),
 provider_id INTEGER NOT NULL REFERENCES providers(id), service_id INTEGER NOT NULL REFERENCES services(id),
 pet_id INTEGER NOT NULL REFERENCES pets(id), starts_at TEXT NOT NULL, ends_at TEXT NOT NULL,
 status TEXT NOT NULL DEFAULT 'Pending' CHECK(status IN ('Pending','Confirmed','Rejected','Cancelled','Completed')),
 notes TEXT NOT NULL DEFAULT '', created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE UNIQUE INDEX IF NOT EXISTS one_confirmed_slot ON appointments(provider_id, starts_at)
 WHERE status IN ('Confirmed','Completed');
CREATE TABLE IF NOT EXISTS reviews (
 id INTEGER PRIMARY KEY, appointment_id INTEGER NOT NULL UNIQUE REFERENCES appointments(id) ON DELETE CASCADE,
 owner_id INTEGER NOT NULL REFERENCES users(id), provider_id INTEGER NOT NULL REFERENCES providers(id),
 rating INTEGER NOT NULL CHECK(rating BETWEEN 1 AND 5), body TEXT NOT NULL DEFAULT '',
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS notifications (
 id INTEGER PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 title TEXT NOT NULL, body TEXT NOT NULL, read_at TEXT, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS activity_logs (
 id INTEGER PRIMARY KEY, actor_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
 action TEXT NOT NULL, entity_type TEXT NOT NULL, entity_id INTEGER, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
