import { useCallback, useEffect, useMemo, useState } from 'react'
import { ActivityIndicator, Alert, Image, KeyboardAvoidingView, Modal, Platform, Pressable, RefreshControl, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Appointment, clearToken, Notification, Pet, Provider, readToken, request, signIn, signUp, User } from '../lib/api'

type Page = 'home' | 'explore' | 'bookings' | 'pets' | 'profile' | 'notifications'
type DaySlots = { day: string; slots: { startsAt: string; endsAt: string; label: string }[] }
const colors = { bg: '#fff9ef', surface: '#ffffff', cream: '#fff1d8', orange: '#ff9f1c', burnt: '#e85d04', brown: '#592a14', muted: '#856e5a', border: '#ecdcc9', green: '#198754', greenBg: '#e7f6ed', amberBg: '#fff2cf', red: '#bd3a32' }
const peso = (value: number) => new Intl.NumberFormat('en-PH', { style: 'currency', currency: 'PHP', maximumFractionDigits: 0 }).format(value)
const prettyDate = (iso: string) => new Intl.DateTimeFormat('en-PH', { timeZone: 'Asia/Manila', month: 'short', day: 'numeric', year: 'numeric' }).format(new Date(iso))
const prettyTime = (iso: string) => new Intl.DateTimeFormat('en-PH', { timeZone: 'Asia/Manila', hour: 'numeric', minute: '2-digit' }).format(new Date(iso))
function nextManilaDay(offset: number) {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Manila', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date())
  const current = `${parts.find(x => x.type === 'year')?.value}-${parts.find(x => x.type === 'month')?.value}-${parts.find(x => x.type === 'day')?.value}`
  const date = new Date(`${current}T12:00:00Z`)
  date.setUTCDate(date.getUTCDate() + offset)
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Manila', year: 'numeric', month: '2-digit', day: '2-digit' }).format(date)
}

function Action({ title, onPress, secondary = false, disabled = false }: { title: string; onPress: () => void; secondary?: boolean; disabled?: boolean }) {
  return <Pressable accessibilityRole="button" disabled={disabled} onPress={onPress} style={[styles.action, secondary && styles.actionSecondary, disabled && styles.disabled]}><Text style={[styles.actionText, secondary && styles.actionSecondaryText]}>{title}</Text></Pressable>
}

function Field({ label, value, onChangeText, placeholder, secureTextEntry = false, keyboardType = 'default', multiline = false }: { label: string; value: string; onChangeText: (text: string) => void; placeholder?: string; secureTextEntry?: boolean; keyboardType?: 'default' | 'email-address' | 'phone-pad' | 'decimal-pad'; multiline?: boolean }) {
  return <View style={styles.fieldWrap}><Text style={styles.fieldLabel}>{label}</Text><TextInput accessibilityLabel={label} value={value} onChangeText={onChangeText} placeholder={placeholder || label} placeholderTextColor="#9d8d7e" secureTextEntry={secureTextEntry} keyboardType={keyboardType} autoCapitalize={keyboardType === 'email-address' ? 'none' : 'sentences'} multiline={multiline} style={[styles.field, multiline && styles.multiline]} /></View>
}

function Sheet({ visible, onClose, title, children }: { visible: boolean; onClose: () => void; title: string; children: React.ReactNode }) {
  return <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}><SafeAreaView style={styles.sheet} edges={['top','bottom']}><View style={styles.sheetHead}><Text style={styles.sheetTitle}>{title}</Text><Pressable onPress={onClose} accessibilityRole="button" accessibilityLabel="Close"><Text style={styles.close}>✕</Text></Pressable></View><ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.sheetBody}>{children}</ScrollView></SafeAreaView></Modal>
}

export default function HomeScreen() {
  const [user, setUser] = useState<User | null>(null)
  const [authReady, setAuthReady] = useState(false)
  const [registering, setRegistering] = useState(false)
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [authBusy, setAuthBusy] = useState(false)
  const [error, setError] = useState('')
  const [page, setPage] = useState<Page>('home')
  const [providers, setProviders] = useState<Provider[]>([])
  const [pets, setPets] = useState<Pet[]>([])
  const [appointments, setAppointments] = useState<Appointment[]>([])
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [loading, setLoading] = useState(false)
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('All services')
  const [petSheet, setPetSheet] = useState(false)
  const [petName, setPetName] = useState('')
  const [petSpecies, setPetSpecies] = useState('Dog')
  const [petBreed, setPetBreed] = useState('')
  const [petSaving, setPetSaving] = useState(false)
  const [providerDetail, setProviderDetail] = useState<Provider | null>(null)
  const [selectedProvider, setSelectedProvider] = useState<Provider | null>(null)
  const [selectedService, setSelectedService] = useState<Provider['services'][number] | null>(null)
  const [bookingDay, setBookingDay] = useState(nextManilaDay(1))
  const [slots, setSlots] = useState<DaySlots['slots']>([])
  const [slotsLoading, setSlotsLoading] = useState(false)
  const [selectedSlot, setSelectedSlot] = useState<DaySlots['slots'][number] | null>(null)
  const [selectedPet, setSelectedPet] = useState<Pet | null>(null)
  const [bookingNotes, setBookingNotes] = useState('')
  const [bookingBusy, setBookingBusy] = useState(false)
  const [bookingSheet, setBookingSheet] = useState(false)
  const [refreshing, setRefreshing] = useState(false)

  const loadData = useCallback(async (showSpinner = true) => {
    if (showSpinner) setLoading(true)
    setError('')
    try {
      const [directory, petRows, bookingRows, notificationRows] = await Promise.all([
        request<{ providers: Provider[] }>('/directory'), request<{ pets: Pet[] }>('/pets'),
        request<{ appointments: Appointment[] }>('/appointments'), request<{ notifications: Notification[] }>('/notifications'),
      ])
      setProviders(directory.providers); setPets(petRows.pets); setAppointments(bookingRows.appointments); setNotifications(notificationRows.notifications)
    } catch (e) { setError(e instanceof Error ? e.message : 'Hindi makuha ang pinakabagong datos.') }
    finally { setLoading(false); setRefreshing(false) }
  }, [])

  useEffect(() => {
    let active = true
    void (async () => {
      try {
        const token = await readToken()
        if (token) {
          const result = await request<{ user: User }>('/me')
          if (active) setUser(result.user)
        }
      } catch { await clearToken() }
      finally { if (active) setAuthReady(true) }
    })()
    return () => { active = false }
  }, [])
  useEffect(() => {
    if (!user) return
    let active = true
    Promise.all([
      request<{ providers: Provider[] }>('/directory'), request<{ pets: Pet[] }>('/pets'),
      request<{ appointments: Appointment[] }>('/appointments'), request<{ notifications: Notification[] }>('/notifications'),
    ]).then(([directory, petRows, bookingRows, notificationRows]) => {
      if (!active) return
      setProviders(directory.providers); setPets(petRows.pets); setAppointments(bookingRows.appointments); setNotifications(notificationRows.notifications)
    }).catch(e => { if (active) setError(e instanceof Error ? e.message : 'Hindi makuha ang pinakabagong datos.') })
    .finally(() => { if (active) { setLoading(false); setRefreshing(false) } })
    return () => { active = false }
  }, [user])

  const filteredProviders = useMemo(() => providers.filter(provider => {
    const matchesCategory = category === 'All services' || provider.category === category
    const text = `${provider.business_name} ${provider.municipality} ${provider.category} ${provider.services.map(s => s.name).join(' ')}`.toLowerCase()
    return matchesCategory && text.includes(search.trim().toLowerCase())
  }), [providers, search, category])

  async function authenticate() {
    setError('')
    if (!email.trim() || !password) { setError('Ilagay ang email at password.'); return }
    if (registering && (!fullName.trim() || password.length < 10)) { setError('Ilagay ang pangalan at gumamit ng password na hindi bababa sa 10 character.'); return }
    setAuthBusy(true)
    try {
      const account = registering ? await signUp(fullName.trim(), email.trim(), password) : await signIn(email.trim(), password)
      setUser(account); setPassword(''); setPage('home')
    } catch (e) { setError(e instanceof Error ? e.message : 'Hindi nakapag-sign in.') }
    finally { setAuthBusy(false) }
  }

  async function addPet() {
    if (!petName.trim()) { setError('Ilagay ang pangalan ng alaga.'); return }
    setPetSaving(true)
    try {
      const result = await request<{ pet: Pet }>('/pets', { method: 'POST', body: JSON.stringify({ name: petName.trim(), species: petSpecies, breed: petBreed.trim() }) })
      setPets(previous => [result.pet, ...previous]); setPetName(''); setPetBreed(''); setPetSheet(false); setError('')
    } catch (e) { setError(e instanceof Error ? e.message : 'Hindi na-save ang pet profile.') }
    finally { setPetSaving(false) }
  }

  async function removePet(pet: Pet) {
    Alert.alert('Burahin ang pet profile?', `Tatanggalin ang profile ni ${pet.name}.`, [
      { text: 'Huwag muna', style: 'cancel' },
      { text: 'Burahin', style: 'destructive', onPress: () => { void request(`/pets/${pet.id}`, { method: 'DELETE' }).then(() => setPets(previous => previous.filter(item => item.id !== pet.id))).catch(e => setError(e instanceof Error ? e.message : 'Hindi nabura ang profile.')) } },
    ])
  }

  async function openBooking(provider: Provider, service: Provider['services'][number]) {
    if (!pets.length) { setError('Magdagdag muna ng pet profile bago mag-book.'); setPage('pets'); return }
    setProviderDetail(null)
    setSelectedProvider(provider); setSelectedService(service); setSelectedPet(pets[0]); setBookingDay(nextManilaDay(1)); setSelectedSlot(null); setSlots([]); setSlotsLoading(true); setBookingNotes(''); setBookingSheet(true)
  }

  useEffect(() => {
    if (!bookingSheet || !selectedProvider || !selectedService) return
    let active = true
    void request<DaySlots>(`/providers/${selectedProvider.id}/availability?day=${bookingDay}&durationMinutes=${selectedService.duration_minutes}`)
      .then(result => { if (active) setSlots(result.slots) })
      .catch(e => { if (active) setError(e instanceof Error ? e.message : 'Hindi makuha ang oras.') })
      .finally(() => { if (active) setSlotsLoading(false) })
    return () => { active = false }
  }, [bookingSheet, selectedProvider, selectedService, bookingDay])

  async function submitBooking() {
    if (!selectedProvider || !selectedService || !selectedSlot || !selectedPet) { setError('Piliin ang pet, araw, at oras.'); return }
    setBookingBusy(true); setError('')
    try {
      await request('/appointments', { method: 'POST', body: JSON.stringify({ petId: selectedPet.id, serviceId: selectedService.id, startsAt: selectedSlot.startsAt, endsAt: selectedSlot.endsAt, notes: bookingNotes.trim() }) })
      setBookingSheet(false); setSelectedProvider(null); setSelectedService(null); await loadData(false); setPage('bookings')
      Alert.alert('Naipadala ang request', 'Makikita mo ang update kapag sumagot ang service provider.')
    } catch (e) { setError(e instanceof Error ? e.message : 'Hindi naisumite ang booking.') }
    finally { setBookingBusy(false) }
  }

  async function cancelAppointment(item: Appointment) {
    Alert.alert('Kanselahin ang appointment?', `${item.reference} · ${prettyDate(item.starts_at)}`, [
      { text: 'Huwag muna', style: 'cancel' },
      { text: 'Kanselahin', style: 'destructive', onPress: () => { void request(`/appointments/${item.id}`, { method: 'DELETE' }).then(() => loadData(false)).catch(e => setError(e instanceof Error ? e.message : 'Hindi nakansela.')) } },
    ])
  }

  async function logout() { await clearToken(); setUser(null); setProviders([]); setPets([]); setAppointments([]); setPage('home') }

  if (!authReady) return <SafeAreaView style={styles.center}><ActivityIndicator size="large" color={colors.burnt} /><Text style={styles.subtle}>Inihahanda ang Pawssible…</Text></SafeAreaView>
  if (!user) return <SafeAreaView style={styles.authPage} edges={['top','bottom']}><KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.authInner}>
    <Image source={require('../../assets/pawssible-logo.png')} style={styles.logo} resizeMode="contain" />
    <View style={styles.authHero}><Text style={styles.eyebrow}>ALAGA SA BULACAN</Text><Text style={styles.authTitle}>{registering ? 'Gumawa ng account' : 'Mas madaling alaga, Pawssible.'}</Text><Text style={styles.bodyCopy}>Maghanap ng veterinary at grooming services, mag-manage ng pet profiles, at mag-book ng appointment.</Text></View>
    <View style={styles.authCard}>
      {registering && <Field label="Buong pangalan" value={fullName} onChangeText={setFullName} />}
      <Field label="Email address" value={email} onChangeText={setEmail} keyboardType="email-address" />
      <Field label="Password" value={password} onChangeText={setPassword} secureTextEntry />
      {!!error && <Text accessibilityRole="alert" style={styles.error}>{error}</Text>}
      <Pressable disabled={authBusy} onPress={() => void authenticate()} style={[styles.action, styles.authAction, authBusy && styles.disabled]}>{authBusy ? <ActivityIndicator color={colors.brown} /> : <Text style={styles.actionText}>{registering ? 'Gumawa ng account' : 'Mag-sign in'}</Text>}</Pressable>
      <Pressable onPress={() => { setRegistering(!registering); setError('') }} style={styles.linkButton}><Text style={styles.link}>{registering ? 'May account na? Mag-sign in' : 'Wala pang account? Mag-register'}</Text></Pressable>
      <Text style={styles.tinyNote}>Kailangan ng koneksyon sa Pawssible server para magpatuloy.</Text>
    </View>
  </KeyboardAvoidingView></SafeAreaView>
  if (user.role !== 'owner') return <SafeAreaView style={styles.center}><Text style={styles.authTitle}>Pet owner account lang ang gamit ng mobile app.</Text><Action title="Mag-log out" onPress={() => void logout()} /></SafeAreaView>

  const activeAppointments = appointments.filter(item => ['Pending','Confirmed'].includes(item.status)).sort((a,b) => a.starts_at.localeCompare(b.starts_at))
  const pageTitle: Record<Page,string> = { home: 'Home', explore: 'Explore care', bookings: 'Bookings', pets: 'My pets', profile: 'Profile', notifications: 'Notifications' }
  return <SafeAreaView style={styles.app} edges={['top','left','right']}>
    <View style={styles.topBar}>
      <View style={styles.brandLine}><Image source={require('../../assets/pawssible-logo.png')} style={styles.smallLogo} resizeMode="contain" /><View><Text style={styles.brandText}>Pawssible</Text><Text style={styles.brandPlace}>Pet care in Bulacan</Text></View></View>
      <Pressable accessibilityRole="button" accessibilityLabel="Notifications" style={styles.bell} onPress={() => setPage('notifications')}><Text style={styles.bellText}>♧</Text>{notifications.length > 0 && <View style={styles.badgeDot} />}</Pressable>
    </View>
    {!!error && <Pressable onPress={() => setError('')} style={styles.errorBanner}><Text style={styles.error}>{error}</Text><Text style={styles.closeError}>✕</Text></Pressable>}
    <ScrollView key={page} style={styles.scroll} contentContainerStyle={styles.pageContent} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); void loadData(false) }} tintColor={colors.burnt} />}>
      <View style={styles.pageHead}><View><Text style={styles.eyebrow}>{page === 'home' ? 'MAKING BETTER PET CARE PAWSSIBLE' : 'PAWSSIBLE · BULACAN'}</Text><Text style={styles.pageTitle}>{page === 'home' ? `Kumusta, ${user.full_name.split(' ')[0]}!` : pageTitle[page]}</Text></View>{page === 'pets' && <Pressable onPress={() => setPetSheet(true)} style={styles.addCircle}><Text style={styles.plus}>＋</Text></Pressable>}{page === 'notifications' && <Pressable onPress={() => setPage('home')}><Text style={styles.link}>‹  Home</Text></Pressable>}</View>
      {loading && !providers.length && <View style={styles.loading}><ActivityIndicator color={colors.burnt} /><Text style={styles.subtle}>Kinukuha ang datos…</Text></View>}
      {page === 'home' && <>
        <View style={styles.location}><Text style={styles.locationPin}>⌖</Text><Text style={styles.locationText}>Malolos, Bulacan</Text><Text style={styles.locationHint}>⌄</Text></View>
        <Pressable onPress={() => setPage('explore')} style={styles.searchBox}><Text style={styles.searchIcon}>⌕</Text><Text style={styles.searchPlaceholder}>Maghanap ng pet services…</Text></Pressable>
        <View style={styles.hero}><Image source={require('../../assets/pets-hero.png')} style={styles.heroImage} resizeMode="cover" /><View style={styles.heroOverlay}><Text style={styles.heroKicker}>CARE MADE SIMPLE</Text><Text style={styles.heroTitle}>Alagang malapit, para sa alagang mahal.</Text><Action title="Maghanap ng serbisyo" onPress={() => setPage('explore')} /></View></View>
        <View style={styles.sectionHead}><Text style={styles.sectionTitle}>Mga serbisyo</Text><Pressable onPress={() => setPage('explore')}><Text style={styles.link}>Tingnan lahat ›</Text></Pressable></View>
        <View style={styles.categoryRow}><Pressable onPress={() => { setCategory('Veterinary Services'); setPage('explore') }} style={styles.categoryCard}><Text style={styles.categoryIcon}>✚</Text><Text style={styles.categoryName}>Beterinaryo</Text></Pressable><Pressable onPress={() => { setCategory('Pet Grooming Services'); setPage('explore') }} style={styles.categoryCard}><Text style={styles.categoryIcon}>✿</Text><Text style={styles.categoryName}>Grooming</Text></Pressable></View>
        <View style={styles.sectionHead}><Text style={styles.sectionTitle}>Mga alaga mo</Text><Pressable onPress={() => setPage('pets')}><Text style={styles.link}>Tingnan ›</Text></Pressable></View>
        {pets.length ? <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.horizontal}>{pets.slice(0,5).map(pet => <PetCard key={pet.id} pet={pet} />)}</ScrollView> : <Empty title="Magdagdag ng pet profile" subtitle="I-save ang detalye ng alaga para mas mabilis mag-book." action="Magdagdag ng alaga" onPress={() => { setPage('pets'); setPetSheet(true) }} />}
        <View style={styles.sectionHead}><Text style={styles.sectionTitle}>Susunod na appointment</Text><Pressable onPress={() => setPage('bookings')}><Text style={styles.link}>Tingnan ›</Text></Pressable></View>
        {activeAppointments[0] ? <AppointmentCard item={activeAppointments[0]} onCancel={() => void cancelAppointment(activeAppointments[0])} /> : <Empty title="Wala pang naka-book" subtitle="Mag-book ng appointment sa malapit na verified provider." action="Maghanap ng serbisyo" onPress={() => setPage('explore')} />}
      </>}
      {page === 'explore' && <>
        <Text style={styles.bodyCopy}>Mga verified na veterinary clinic at pet grooming service sa Bulacan.</Text>
        <TextInput value={search} onChangeText={setSearch} placeholder="Pangalan, serbisyo, o bayan" placeholderTextColor="#9d8d7e" style={styles.searchInput} />
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
          {['All services','Veterinary Services','Pet Grooming Services'].map(item => <Pressable key={item} onPress={() => setCategory(item)} style={[styles.chip, category === item && styles.chipActive]}><Text style={[styles.chipText, category === item && styles.chipTextActive]}>{item === 'All services' ? 'Lahat' : item === 'Veterinary Services' ? 'Beterinaryo' : 'Grooming'}</Text></Pressable>)}
        </ScrollView>
        {filteredProviders.length ? filteredProviders.map(provider => <ProviderCard key={provider.id} provider={provider} onPress={() => setProviderDetail(provider)} onBook={service => void openBooking(provider, service)} />) : <Empty title="Walang tumugmang provider" subtitle={providers.length ? 'Subukan ang ibang filter o bayan.' : 'Wala pang verified provider sa directory. Subukan ulit mamaya.'} action="I-refresh" onPress={() => void loadData()} />}
      </>}
      {page === 'bookings' && <>
        <Text style={styles.bodyCopy}>Mga booking request, kumpirmadong appointment, at appointment history.</Text>
        {appointments.length ? appointments.map(item => <AppointmentCard key={item.id} item={item} onCancel={() => void cancelAppointment(item)} />) : <Empty title="Wala pang appointment" subtitle="Pagkatapos mong mag-book, dito mo makikita ang update mula sa provider." action="Maghanap ng serbisyo" onPress={() => setPage('explore')} />}
      </>}
      {page === 'pets' && <>
        <Text style={styles.bodyCopy}>Gumawa ng pet profile para magamit sa mga appointment booking.</Text>
        <Action title="＋  Magdagdag ng alaga" onPress={() => setPetSheet(true)} />
        {pets.length ? pets.map(pet => <View key={pet.id} style={styles.petRow}><PetCard pet={pet} /><Pressable accessibilityRole="button" onPress={() => removePet(pet)} style={styles.deleteButton}><Text style={styles.deleteText}>Burahin</Text></Pressable></View>) : <Empty title="Wala pang pet profile" subtitle="Idagdag ang pangalan at species ng alaga mo." />}
      </>}
      {page === 'notifications' && <>
        <Text style={styles.bodyCopy}>Mga update na naka-save sa iyong account.</Text>
        {notifications.length ? notifications.map(item => <View key={item.id} style={styles.notificationCard}><Text style={styles.notificationTitle}>{item.title}</Text><Text style={styles.bodyCopy}>{item.body}</Text><Text style={styles.subtleSmall}>{prettyDate(item.created_at)}</Text></View>) : <Empty title="Wala pang notification" subtitle="Dito lalabas ang booking at account updates." />}
      </>}
      {page === 'profile' && <>
        <View style={styles.profileCard}><View style={styles.avatar}><Text style={styles.avatarText}>{user.full_name.split(' ').slice(0,2).map(part => part[0]).join('').toUpperCase()}</Text></View><Text style={styles.profileName}>{user.full_name}</Text><Text style={styles.bodyCopy}>{user.email}</Text><Text style={styles.verifiedPill}>●  Pawssible account</Text></View>
        <View style={styles.profileMenu}><Text style={styles.sectionTitle}>Account</Text><Text style={styles.bodyCopy}>Ang profile at pet records mo ay nakakabit sa Pawssible account mo.</Text><Action title="I-refresh ang datos" secondary onPress={() => void loadData()} /><Action title="Mag-log out" secondary onPress={() => void logout()} /></View>
        <Text style={styles.tinyNote}>Pawssible · Serbisyong alaga sa Bulacan</Text>
      </>}
    </ScrollView>

    {page !== 'notifications' && <View style={styles.bottomNav}>{([['home','⌂','Home'],['explore','⌕','Explore'],['bookings','▣','Bookings'],['pets','♥','Pets'],['profile','●','Profile']] as const).map(([key,icon,label]) => <Pressable key={key} accessibilityRole="button" accessibilityState={{ selected: page === key }} onPress={() => setPage(key)} style={styles.navItem}><Text style={[styles.navIcon, page === key && styles.navActive]}>{icon}</Text><Text style={[styles.navLabel, page === key && styles.navActive]}>{label}</Text>{key === 'bookings' && activeAppointments.length > 0 && <View style={styles.navDot} />}</Pressable>)}</View>}

    <Sheet visible={petSheet} onClose={() => setPetSheet(false)} title="Bagong pet profile">
      <Text style={styles.bodyCopy}>I-save ang pangunahing detalye ng alaga.</Text>
      <Field label="Pangalan ng alaga" value={petName} onChangeText={setPetName} />
      <Text style={styles.fieldLabel}>Uri ng alaga</Text><View style={styles.chips}>{['Dog','Cat','Other'].map(item => <Pressable key={item} onPress={() => setPetSpecies(item)} style={[styles.chip, petSpecies === item && styles.chipActive]}><Text style={[styles.chipText, petSpecies === item && styles.chipTextActive]}>{item === 'Dog' ? 'Aso' : item === 'Cat' ? 'Pusa' : 'Iba pa'}</Text></Pressable>)}</View>
      <Field label="Lahi (opsyonal)" value={petBreed} onChangeText={setPetBreed} />
      <Action title={petSaving ? 'Sine-save…' : 'I-save ang pet profile'} disabled={petSaving} onPress={() => void addPet()} />
    </Sheet>

    <Sheet visible={!!providerDetail} onClose={() => setProviderDetail(null)} title={providerDetail?.business_name || 'Provider'}>
      {providerDetail && <><Text style={styles.verifiedPill}>✓  Verified provider</Text><Text style={styles.businessAddress}>{providerDetail.address} · {providerDetail.municipality}, {providerDetail.province}</Text><Text style={styles.bodyCopy}>{providerDetail.description || providerDetail.category}</Text><Text style={styles.rating}>★  {providerDetail.rating ?? '—'}  ·  {providerDetail.review_count} reviews</Text><Text style={styles.sectionTitle}>Mga serbisyo</Text>{providerDetail.services.map(service => <ServiceCard key={service.id} service={service} onBook={() => void openBooking(providerDetail, service)} />)}{!providerDetail.services.length && <Text style={styles.bodyCopy}>Hindi pa nagdaragdag ng serbisyo ang provider.</Text>}</>}
    </Sheet>

    <Sheet visible={bookingSheet} onClose={() => setBookingSheet(false)} title="Mag-book ng appointment">
      {selectedProvider && selectedService && <>
        <View style={styles.bookingSummary}><Text style={styles.sectionTitle}>{selectedProvider.business_name}</Text><Text style={styles.bodyCopy}>{selectedService.name} · {peso(selectedService.price)} · {selectedService.duration_minutes} min</Text></View>
        <Text style={styles.fieldLabel}>Pumili ng pet</Text><View style={styles.chips}>{pets.map(pet => <Pressable key={pet.id} onPress={() => setSelectedPet(pet)} style={[styles.chip, selectedPet?.id === pet.id && styles.chipActive]}><Text style={[styles.chipText, selectedPet?.id === pet.id && styles.chipTextActive]}>{pet.name}</Text></Pressable>)}</View>
        <Text style={styles.fieldLabel}>Araw · Manila time</Text><ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>{Array.from({ length: 14 }, (_, index) => nextManilaDay(index + 1)).map(day => <Pressable key={day} onPress={() => { setSelectedSlot(null); setSlotsLoading(true); setBookingDay(day) }} style={[styles.chip, bookingDay === day && styles.chipActive]}><Text style={[styles.chipText, bookingDay === day && styles.chipTextActive]}>{new Intl.DateTimeFormat('en-PH',{timeZone:'Asia/Manila',weekday:'short',month:'short',day:'numeric'}).format(new Date(`${day}T12:00:00+08:00`))}</Text></Pressable>)}</ScrollView>
        <Text style={styles.fieldLabel}>Available na oras</Text>{slotsLoading ? <ActivityIndicator color={colors.burnt} /> : slots.length ? <View style={styles.slots}>{slots.map(slot => <Pressable key={slot.startsAt} onPress={() => setSelectedSlot(slot)} style={[styles.timeChip, selectedSlot?.startsAt === slot.startsAt && styles.chipActive]}><Text style={[styles.chipText, selectedSlot?.startsAt === slot.startsAt && styles.chipTextActive]}>{slot.label}</Text></Pressable>)}</View> : <Text style={styles.bodyCopy}>Walang bakanteng oras sa araw na ito. Pumili ng ibang petsa.</Text>}
        <Field label="Dagdag na concern o note (opsyonal)" value={bookingNotes} onChangeText={setBookingNotes} multiline />
        <Action title={bookingBusy ? 'Ipinapadala…' : 'Ipadala ang appointment request'} disabled={bookingBusy || !selectedSlot || !selectedPet} onPress={() => void submitBooking()} />
      </>}
    </Sheet>
  </SafeAreaView>
}

function PetCard({ pet }: { pet: Pet }) {
  return <View style={styles.petCard}><View style={styles.petIcon}><Text style={styles.petIconText}>{pet.species.toLowerCase() === 'cat' ? '🐈' : pet.species.toLowerCase() === 'dog' ? '🐕' : '🐾'}</Text></View><View style={styles.petInfo}><Text style={styles.petName}>{pet.name}</Text><Text style={styles.petMeta}>{pet.species}{pet.breed ? ` · ${pet.breed}` : ''}</Text></View></View>
}

function ProviderCard({ provider, onPress, onBook }: { provider: Provider; onPress: () => void; onBook: (service: Provider['services'][number]) => void }) {
  return <View style={styles.providerCard}><Pressable onPress={onPress}><View style={styles.providerTitleRow}><View style={styles.providerIcon}><Text style={styles.providerIconText}>{provider.category.startsWith('Veterinary') ? '✚' : '✿'}</Text></View><View style={styles.providerText}><Text style={styles.providerName}>{provider.business_name}</Text><Text style={styles.providerLocation}>{provider.municipality}, Bulacan</Text></View><Text style={styles.rating}>★ {provider.rating ?? 'New'}</Text></View><Text style={styles.verifiedPill}>✓  Verified</Text><Text style={styles.businessAddress}>{provider.address}</Text></Pressable>{provider.services.slice(0,2).map(service => <View key={service.id} style={styles.serviceRow}><View style={{ flex: 1 }}><Text style={styles.serviceName}>{service.name}</Text><Text style={styles.servicePrice}>{peso(service.price)} · {service.duration_minutes} min</Text></View><Pressable onPress={() => onBook(service)} style={styles.bookSmall}><Text style={styles.bookSmallText}>Book</Text></Pressable></View>)}</View>
}

function ServiceCard({ service, onBook }: { service: Provider['services'][number]; onBook: () => void }) {
  return <View style={styles.serviceCard}><View style={{ flex: 1 }}><Text style={styles.serviceName}>{service.name}</Text><Text style={styles.bodyCopy}>{service.description || `${service.duration_minutes} minutes`}</Text><Text style={styles.servicePrice}>{peso(service.price)} · {service.duration_minutes} min</Text></View><Pressable onPress={onBook} style={styles.bookSmall}><Text style={styles.bookSmallText}>Book</Text></Pressable></View>
}

function AppointmentCard({ item, onCancel }: { item: Appointment; onCancel: () => void }) {
  const pending = item.status === 'Pending', confirmed = item.status === 'Confirmed'
  return <View style={styles.appointmentCard}><View style={styles.appointmentTop}><Text style={styles.appointmentRef}>{item.reference}</Text><Text style={[styles.status, pending ? styles.statusPending : confirmed ? styles.statusConfirmed : styles.statusDone]}>{item.status}</Text></View><Text style={styles.providerName}>{item.business_name}</Text><Text style={styles.bodyCopy}>{item.service}</Text><Text style={styles.appointmentWhen}>{prettyDate(item.starts_at)} · {prettyTime(item.starts_at)} Manila</Text>{item.notes ? <Text style={styles.subtleSmall}>Note: {item.notes}</Text> : null}{pending && <Text style={styles.pendingNote}>Naghihintay ng kumpirmasyon mula sa provider.</Text>}{confirmed && <Text style={styles.verifiedPill}>Appointment confirmed</Text>}{['Pending','Confirmed'].includes(item.status) && <Pressable onPress={onCancel} style={styles.cancelButton}><Text style={styles.cancelText}>Kanselahin</Text></Pressable>}</View>
}

function Empty({ title, subtitle, action, onPress }: { title: string; subtitle: string; action?: string; onPress?: () => void }) {
  return <View style={styles.empty}><View style={styles.emptyIcon}><Text style={styles.emptyPaw}>🐾</Text></View><Text style={styles.emptyTitle}>{title}</Text><Text style={styles.bodyCopy}>{subtitle}</Text>{action && onPress && <Action title={action} secondary onPress={onPress} />}</View>
}

const styles = StyleSheet.create({
  app: { flex: 1, backgroundColor: colors.bg }, center: { flex: 1, gap: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bg, padding: 24 },
  authPage: { flex: 1, backgroundColor: colors.bg }, authInner: { flex: 1, justifyContent: 'center', paddingHorizontal: 24, paddingVertical: 28 }, logo: { width: 156, height: 92, alignSelf: 'center', marginBottom: 15 }, authHero: { marginBottom: 22 }, eyebrow: { color: colors.burnt, fontSize: 10, fontWeight: '900', letterSpacing: 1.5, marginBottom: 7 }, authTitle: { color: colors.brown, fontSize: 30, fontWeight: '900', lineHeight: 36 }, bodyCopy: { color: colors.muted, fontSize: 14, lineHeight: 21, marginTop: 7 }, authCard: { padding: 18, borderRadius: 20, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, gap: 13 }, authAction: { marginTop: 4 }, tinyNote: { color: colors.muted, fontSize: 11, lineHeight: 16, textAlign: 'center', marginTop: 8 }, error: { color: colors.red, fontSize: 13, lineHeight: 18 }, linkButton: { alignItems: 'center', paddingVertical: 8 }, link: { color: colors.burnt, fontSize: 13, fontWeight: '800' },
  topBar: { height: 64, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 18, borderBottomWidth: 1, borderColor: colors.border, backgroundColor: colors.surface }, brandLine: { flexDirection: 'row', alignItems: 'center', gap: 8 }, smallLogo: { width: 60, height: 48 }, brandText: { color: colors.brown, fontSize: 16, fontWeight: '900' }, brandPlace: { color: colors.muted, fontSize: 11 }, bell: { width: 42, height: 42, borderRadius: 14, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' }, bellText: { color: colors.brown, fontSize: 22 }, badgeDot: { position: 'absolute', width: 8, height: 8, borderRadius: 4, right: 8, top: 7, backgroundColor: colors.burnt },
  scroll: { flex: 1 }, pageContent: { padding: 18, paddingBottom: 28, gap: 14 }, pageHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 2 }, pageTitle: { color: colors.brown, fontSize: 25, fontWeight: '900' }, sectionHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 9 }, sectionTitle: { color: colors.brown, fontSize: 17, fontWeight: '900' },
  location: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', gap: 6, backgroundColor: colors.cream, borderRadius: 30, paddingHorizontal: 13, paddingVertical: 9 }, locationPin: { color: colors.burnt, fontSize: 16 }, locationText: { color: colors.brown, fontSize: 12, fontWeight: '800' }, locationHint: { color: colors.muted, marginLeft: 8 }, searchBox: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, paddingHorizontal: 15, height: 48, borderRadius: 14 }, searchIcon: { fontSize: 22, color: colors.burnt }, searchPlaceholder: { color: colors.muted, fontSize: 13 }, searchInput: { height: 48, borderWidth: 1, borderColor: colors.border, borderRadius: 14, paddingHorizontal: 14, backgroundColor: colors.surface, color: colors.brown, fontSize: 14 },
  hero: { minHeight: 175, borderRadius: 22, overflow: 'hidden', backgroundColor: colors.orange }, heroImage: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, width: '100%', height: '100%', opacity: 0.38 }, heroOverlay: { padding: 18, justifyContent: 'center', gap: 7 }, heroKicker: { color: colors.brown, fontSize: 9, fontWeight: '900', letterSpacing: 1.4 }, heroTitle: { color: colors.brown, fontSize: 22, fontWeight: '900', lineHeight: 27, maxWidth: 260 }, categoryRow: { flexDirection: 'row', gap: 12 }, categoryCard: { flex: 1, minHeight: 94, justifyContent: 'center', gap: 6, borderWidth: 1, borderColor: colors.border, borderRadius: 18, padding: 14, backgroundColor: colors.surface }, categoryIcon: { color: colors.burnt, fontSize: 23, fontWeight: '900' }, categoryName: { color: colors.brown, fontWeight: '800', fontSize: 13 },
  action: { minHeight: 46, paddingHorizontal: 17, borderRadius: 13, backgroundColor: colors.orange, alignItems: 'center', justifyContent: 'center', alignSelf: 'flex-start' }, actionText: { color: colors.brown, fontWeight: '900', fontSize: 13 }, actionSecondary: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.orange }, actionSecondaryText: { color: colors.burnt }, disabled: { opacity: 0.5 }, fieldWrap: { gap: 6 }, fieldLabel: { color: colors.brown, fontWeight: '800', fontSize: 13, marginTop: 7 }, field: { minHeight: 48, paddingHorizontal: 13, borderWidth: 1, borderColor: colors.border, borderRadius: 12, color: colors.brown, backgroundColor: colors.surface, fontSize: 14 }, multiline: { minHeight: 84, textAlignVertical: 'top', paddingTop: 12 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingVertical: 8 }, chip: { borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, paddingHorizontal: 13, paddingVertical: 9, borderRadius: 22 }, chipActive: { borderColor: colors.orange, backgroundColor: colors.orange }, chipText: { color: colors.muted, fontSize: 12, fontWeight: '700' }, chipTextActive: { color: colors.brown, fontWeight: '900' },
  petCard: { flexDirection: 'row', alignItems: 'center', gap: 11, minWidth: 175, padding: 13, borderWidth: 1, borderColor: colors.border, borderRadius: 17, backgroundColor: colors.surface }, petIcon: { width: 43, height: 43, borderRadius: 14, backgroundColor: colors.cream, alignItems: 'center', justifyContent: 'center' }, petIconText: { fontSize: 21 }, petInfo: { flex: 1 }, petName: { color: colors.brown, fontWeight: '900', fontSize: 14 }, petMeta: { color: colors.muted, fontSize: 11, marginTop: 3 }, horizontal: { gap: 10 }, petRow: { gap: 8, alignItems: 'flex-end' }, addCircle: { width: 42, height: 42, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.orange }, plus: { color: colors.brown, fontSize: 24 }, deleteButton: { padding: 8 }, deleteText: { color: colors.red, fontWeight: '800', fontSize: 12 },
  providerCard: { gap: 10, padding: 14, borderWidth: 1, borderColor: colors.border, borderRadius: 18, backgroundColor: colors.surface }, providerTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 10 }, providerIcon: { width: 43, height: 43, borderRadius: 14, backgroundColor: colors.cream, alignItems: 'center', justifyContent: 'center' }, providerIconText: { fontSize: 20, color: colors.burnt, fontWeight: '900' }, providerText: { flex: 1 }, providerName: { color: colors.brown, fontSize: 15, fontWeight: '900' }, providerLocation: { color: colors.muted, fontSize: 12, marginTop: 3 }, rating: { color: '#bc7200', fontWeight: '900', fontSize: 12 }, verifiedPill: { alignSelf: 'flex-start', overflow: 'hidden', color: colors.green, backgroundColor: colors.greenBg, borderRadius: 20, paddingHorizontal: 9, paddingVertical: 5, fontSize: 11, fontWeight: '800' }, businessAddress: { color: colors.muted, fontSize: 12, lineHeight: 18 }, serviceRow: { flexDirection: 'row', alignItems: 'center', gap: 8, borderTopWidth: 1, borderColor: colors.border, paddingTop: 10 }, serviceName: { color: colors.brown, fontSize: 13, fontWeight: '800' }, servicePrice: { color: colors.burnt, fontSize: 12, fontWeight: '900', marginTop: 3 }, bookSmall: { paddingHorizontal: 13, paddingVertical: 8, borderRadius: 10, backgroundColor: colors.orange }, bookSmallText: { color: colors.brown, fontWeight: '900', fontSize: 12 }, serviceCard: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 13, borderBottomWidth: 1, borderColor: colors.border },
  appointmentCard: { padding: 15, borderWidth: 1, borderColor: colors.border, borderRadius: 18, backgroundColor: colors.surface, gap: 7 }, appointmentTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }, appointmentRef: { color: colors.muted, fontSize: 11, fontWeight: '700' }, status: { overflow: 'hidden', paddingHorizontal: 9, paddingVertical: 5, borderRadius: 20, fontSize: 11, fontWeight: '900' }, statusPending: { color: '#885400', backgroundColor: colors.amberBg }, statusConfirmed: { color: colors.green, backgroundColor: colors.greenBg }, statusDone: { color: colors.muted, backgroundColor: '#f2efec' }, appointmentWhen: { color: colors.brown, fontWeight: '800', fontSize: 13 }, pendingNote: { color: '#885400', fontSize: 12, backgroundColor: colors.amberBg, padding: 9, borderRadius: 10 }, cancelButton: { alignSelf: 'flex-start', padding: 7 }, cancelText: { color: colors.red, fontSize: 12, fontWeight: '800' },
  bottomNav: { minHeight: 67, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around', borderTopWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, paddingBottom: Platform.OS === 'android' ? 3 : 0 }, navItem: { minWidth: 55, alignItems: 'center', justifyContent: 'center', gap: 2 }, navIcon: { color: colors.muted, fontSize: 20, fontWeight: '800' }, navLabel: { color: colors.muted, fontSize: 10, fontWeight: '700' }, navActive: { color: colors.burnt, fontWeight: '900' }, navDot: { position: 'absolute', top: 0, right: 10, width: 7, height: 7, borderRadius: 4, backgroundColor: colors.orange },
  sheet: { flex: 1, backgroundColor: colors.bg }, sheetHead: { minHeight: 58, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 18, borderBottomWidth: 1, borderColor: colors.border, backgroundColor: colors.surface }, sheetTitle: { color: colors.brown, fontSize: 18, fontWeight: '900' }, close: { fontSize: 19, color: colors.muted, padding: 7 }, sheetBody: { padding: 18, gap: 13 }, bookingSummary: { borderRadius: 14, backgroundColor: colors.cream, padding: 13 }, slots: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 }, timeChip: { minWidth: 85, alignItems: 'center', borderWidth: 1, borderColor: colors.border, borderRadius: 12, backgroundColor: colors.surface, padding: 11 },
  empty: { alignItems: 'center', gap: 8, padding: 21, borderRadius: 17, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface }, emptyIcon: { width: 49, height: 49, alignItems: 'center', justifyContent: 'center', borderRadius: 16, backgroundColor: colors.cream }, emptyPaw: { fontSize: 24 }, emptyTitle: { color: colors.brown, fontSize: 15, fontWeight: '900', textAlign: 'center' }, loading: { gap: 9, alignItems: 'center', padding: 26 }, subtle: { color: colors.muted, fontSize: 13 }, subtleSmall: { color: colors.muted, fontSize: 11 }, errorBanner: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#fdebea', padding: 11, marginHorizontal: 14, marginTop: 8, borderRadius: 12 }, closeError: { color: colors.red, fontWeight: '900' },
  profileCard: { alignItems: 'center', gap: 9, padding: 22, borderRadius: 20, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border }, avatar: { width: 68, height: 68, borderRadius: 24, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.orange }, avatarText: { color: colors.brown, fontSize: 21, fontWeight: '900' }, profileName: { color: colors.brown, fontSize: 18, fontWeight: '900' }, profileMenu: { gap: 12, borderRadius: 18, padding: 15, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface }, notificationCard: { gap: 5, padding: 14, borderRadius: 15, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface }, notificationTitle: { color: colors.brown, fontWeight: '900', fontSize: 14 },
})
