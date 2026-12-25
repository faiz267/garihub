
import { useEffect, useMemo, useState } from 'react'
import { supabase } from './supabase'
import './Admin.css'

const IMAGE_BUCKET = 'car-images'

const IMAGE_SLOTS = [
  { key: 'image_front', label: 'Front view' },
  { key: 'image_side', label: 'Side view' },
  { key: 'image_rear', label: 'Rear view' },
  { key: 'image_dashboard', label: 'Dashboard' },
  { key: 'image_seats', label: 'Seats' },
]

const money = (value) =>
  new Intl.NumberFormat('en-KE', {
    style: 'currency',
    currency: 'KES',
    maximumFractionDigits: 0,
  }).format(Number(value || 0))

const blankCar = {
  brand: '',
  model: '',
  year: new Date().getFullYear(),
  price_kes: '',
  location: 'Mombasa',
  fuel: 'Petrol',
  transmission: 'Automatic',
  mileage: '',
  image_url: '',
  image_front: '',
  image_side: '',
  image_rear: '',
  image_dashboard: '',
  image_seats: '',
  description: '',
  status: 'draft',
  body_type: '',
  engine_cc: '',
  horsepower: '',
  fuel_economy_kml: '',
  seats: '',
  color: '',
  condition: 'Used',
  drivetrain: '',
  popularity: 0,
  seller_phone: '',
}

export default function Admin() {
  // ==========================================
  // AUTHENTICATION
  // ==========================================

  const [session, setSession] = useState(null)
  const [checking, setChecking] = useState(true)
  const [authorized, setAuthorized] = useState(false)

  const [userEmail, setUserEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loginError, setLoginError] = useState('')

  // ==========================================
  // DASHBOARD STATE
  // ==========================================

  const [section, setSection] = useState('overview')
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)

  const [cars, setCars] = useState([])
  const [inquiries, setInquiries] = useState([])

  const [loadingData, setLoadingData] = useState(false)
  const [notice, setNotice] = useState('')

  const [vehicleFilter, setVehicleFilter] = useState('all')
  const [inquiryFilter, setInquiryFilter] = useState('all')

  // ==========================================
  // VEHICLE FORM STATE
  // ==========================================

  const [carForm, setCarForm] = useState(blankCar)
  const [editingId, setEditingId] = useState(null)

  const [savingCar, setSavingCar] = useState(false)
  const [imageFiles, setImageFiles] = useState({})
  const [uploadingImages, setUploadingImages] = useState(false)

  // ==========================================
  // AUTHENTICATION CHECK
  // ==========================================

  useEffect(() => {
    let mounted = true

    async function checkSession() {
      const { data, error } = await supabase.auth.getSession()

      if (!mounted) return

      if (error) {
        setNotice(error.message)
        setChecking(false)
        return
      }

      const current = data.session

      setSession(current)

      if (current) {
        await verifyAdmin(current.user.id)
      } else {
        setChecking(false)
      }
    }

    checkSession()

    const { data: listener } = supabase.auth.onAuthStateChange(
      (_event, nextSession) => {
        if (!mounted) return

        setSession(nextSession)

        if (!nextSession) {
          setAuthorized(false)
          setChecking(false)
        } else {
          setChecking(true)

          setTimeout(() => {
            if (mounted) {
              verifyAdmin(nextSession.user.id)
            }
          }, 0)
        }
      }
    )

    return () => {
      mounted = false
      listener.subscription.unsubscribe()
    }
  }, [])

  // ==========================================
  // VERIFY ADMIN ROLE
  // ==========================================

  async function verifyAdmin(userId) {
    const { data, error } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', userId)
      .maybeSingle()

    if (error) {
      setAuthorized(false)
      setNotice(`Could not verify your account role: ${error.message}`)
    } else {
      setAuthorized(data?.role === 'admin')

      if (data?.role !== 'admin') {
        setNotice('This account does not have administrator access.')
      }
    }

    setChecking(false)
  }

  // ==========================================
  // LOAD DASHBOARD DATA
  // ==========================================

  useEffect(() => {
    if (session && authorized) {
      loadDashboard()
    }
  }, [session, authorized])

  async function loadDashboard() {
    setLoadingData(true)
    setNotice('')

    const [carsResult, inquiriesResult] = await Promise.all([
      supabase
        .from('cars')
        .select('*')
        .order('created_at', { ascending: false }),

      supabase
        .from('inquiries')
        .select('*, cars(brand, model, year)')
        .order('created_at', { ascending: false }),
    ])

    if (carsResult.error) {
      setNotice(`Vehicle loading error: ${carsResult.error.message}`)
    } else {
      setCars(carsResult.data || [])
    }

    if (inquiriesResult.error) {
      setNotice((current) =>
        current
          ? `${current} | Inquiry loading error: ${inquiriesResult.error.message}`
          : `Inquiry loading error: ${inquiriesResult.error.message}`
      )
    } else {
      setInquiries(inquiriesResult.data || [])
    }

    setLoadingData(false)
  }

  // ==========================================
  // LOGIN
  // ==========================================

  async function signIn(event) {
    event.preventDefault()

    setLoginError('')
    setChecking(true)

    const { error } = await supabase.auth.signInWithPassword({
      email: userEmail,
      password,
    })

    if (error) {
      setLoginError(error.message)
      setChecking(false)
    }
  }

  // ==========================================
  // LOGOUT
  // ==========================================

  async function signOut() {
    await supabase.auth.signOut()

    setSession(null)
    setAuthorized(false)
    setSection('overview')
  }

  // ==========================================
  // NAVIGATION FUNCTIONS
  // ==========================================

  function openOverview() {
    setSection('overview')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  // Opens the complete vehicle list with a selected status.
  function openVehicleList(status = 'all') {
    setVehicleFilter(status)
    setEditingId(null)
    setSection('allVehicles')

    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  // Opens customer inquiries with a selected status.
  function openInquiryList(status = 'all') {
    setInquiryFilter(status)
    setSection('inquiries')

    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function openVehicleManagement() {
    setSection('vehicles')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  // ==========================================
  // VEHICLE FORM ACTIONS
  // ==========================================

  function editCar(car) {
    setEditingId(car.id)

    setCarForm({
      ...blankCar,
      ...car,
      price_kes: car.price_kes ?? '',
      mileage: car.mileage ?? '',
    })

    setImageFiles({})
    setSection('vehicles')

    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function startNewCar() {
    setEditingId(null)
    setCarForm({ ...blankCar })
    setImageFiles({})
    setSection('vehicles')

    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  // ==========================================
  // IMAGE SELECTION
  // ==========================================

  function selectImage(slot, file) {
    if (!file) return

    if (!file.type.startsWith('image/')) {
      setNotice('Please select a valid image file.')
      return
    }

    if (file.size > 8 * 1024 * 1024) {
      setNotice('Each image must be 8 MB or smaller.')
      return
    }

    setNotice('')

    setImageFiles((current) => ({
      ...current,
      [slot]: file,
    }))
  }

  // ==========================================
  // UPLOAD VEHICLE PHOTOS
  // ==========================================

  async function uploadCarImages() {
    const uploadedUrls = {}

    const selectedSlots = IMAGE_SLOTS.filter(
      (slot) => imageFiles[slot.key]
    )

    if (selectedSlots.length === 0) {
      return uploadedUrls
    }

    setUploadingImages(true)

    try {
      for (const slot of selectedSlots) {
        const file = imageFiles[slot.key]

        const safeName = file.name
          .toLowerCase()
          .replace(/[^a-z0-9.-]/g, '-')

        const uniqueFolder =
          typeof crypto !== 'undefined' && crypto.randomUUID
            ? crypto.randomUUID()
            : `${Date.now()}-${Math.random().toString(36).slice(2)}`

        const filePath =
          `cars/${uniqueFolder}/${slot.key}-${safeName}`

        const { error: uploadError } = await supabase.storage
          .from(IMAGE_BUCKET)
          .upload(filePath, file, {
            cacheControl: '3600',
            upsert: false,
            contentType: file.type,
          })

        if (uploadError) {
          throw new Error(`${slot.label}: ${uploadError.message}`)
        }

        const { data } = supabase.storage
          .from(IMAGE_BUCKET)
          .getPublicUrl(filePath)

        uploadedUrls[slot.key] = data.publicUrl
      }

      return uploadedUrls
    } finally {
      setUploadingImages(false)
    }
  }

  // ==========================================
  // SAVE VEHICLE
  // ==========================================

  async function saveCar(event) {
    event.preventDefault()

    setSavingCar(true)
    setNotice('')

    try {
      const uploadedUrls = await uploadCarImages()

      const payload = {
        ...carForm,
        ...uploadedUrls,

        year: Number(carForm.year),
        price_kes: Number(carForm.price_kes),

        mileage:
          carForm.mileage === ''
            ? null
            : Number(carForm.mileage),

        engine_cc:
          carForm.engine_cc === ''
            ? null
            : Number(carForm.engine_cc),

        horsepower:
          carForm.horsepower === ''
            ? null
            : Number(carForm.horsepower),

        fuel_economy_kml:
          carForm.fuel_economy_kml === ''
            ? null
            : Number(carForm.fuel_economy_kml),

        seats:
          carForm.seats === ''
            ? null
            : Number(carForm.seats),

        popularity: Number(carForm.popularity || 0),
      }

      payload.image_url =
        payload.image_front || payload.image_url || ''

      let result

      if (editingId) {
        result = await supabase
          .from('cars')
          .update(payload)
          .eq('id', editingId)
      } else {
        result = await supabase
          .from('cars')
          .insert([payload])
      }

      if (result.error) {
        throw new Error(result.error.message)
      }

      setNotice(
        editingId
          ? 'Vehicle and images updated successfully.'
          : 'Vehicle and images added successfully.'
      )

      setEditingId(null)
      setCarForm({ ...blankCar })
      setImageFiles({})

      await loadDashboard()
    } catch (error) {
      setNotice(`Could not save vehicle: ${error.message}`)
    } finally {
      setSavingCar(false)
    }
  }

  // ==========================================
  // CHANGE VEHICLE STATUS
  // ==========================================

  async function changeCarStatus(car, status) {
    const { error } = await supabase
      .from('cars')
      .update({ status })
      .eq('id', car.id)

    if (error) {
      setNotice(`Could not update listing: ${error.message}`)
    } else {
      setNotice(`${car.brand} ${car.model} is now ${status}.`)
      await loadDashboard()
    }
  }

  // ==========================================
  // DELETE VEHICLE
  // ==========================================

  async function deleteCar(car) {
    const confirmed = window.confirm(
      `Delete ${car.brand} ${car.model}? This cannot be undone.`
    )

    if (!confirmed) return

    const { error } = await supabase
      .from('cars')
      .delete()
      .eq('id', car.id)

    if (error) {
      setNotice(`Could not delete vehicle: ${error.message}`)
    } else {
      setNotice('Vehicle deleted.')
      await loadDashboard()
    }
  }

  // ==========================================
  // UPDATE INQUIRY
  // ==========================================

  async function updateInquiry(id, status) {
    const { error } = await supabase
      .from('inquiries')
      .update({ status })
      .eq('id', id)

    if (error) {
      setNotice(`Could not update inquiry: ${error.message}`)
    } else {
      setNotice('Inquiry status updated.')
      await loadDashboard()
    }
  }

  // ==========================================
  // DASHBOARD STATISTICS
  // ==========================================

  const stats = useMemo(() => ({
    total: cars.length,

    published: cars.filter(
      (car) => car.status === 'published'
    ).length,

    drafts: cars.filter(
      (car) => car.status === 'draft'
    ).length,

    sold: cars.filter(
      (car) => car.status === 'sold'
    ).length,

    newInquiries: inquiries.filter(
      (item) => item.status === 'new'
    ).length,

    allInquiries: inquiries.length,
  }), [cars, inquiries])

  // ==========================================
  // FILTER VEHICLES
  // ==========================================

  const visibleCars = useMemo(() => {
    if (vehicleFilter === 'all') {
      return cars
    }

    return cars.filter(
      (car) => car.status === vehicleFilter
    )
  }, [cars, vehicleFilter])

  // ==========================================
  // FILTER INQUIRIES
  // ==========================================

  const visibleInquiries = useMemo(() => {
    if (inquiryFilter === 'all') {
      return inquiries
    }

    return inquiries.filter(
      (item) => item.status === inquiryFilter
    )
  }, [inquiries, inquiryFilter])

  // ==========================================
  // LOADING SCREEN
  // ==========================================

  if (checking) {
    return (
      <div className="admin-screen">
        <div className="admin-loading">
          Checking administrator access…
        </div>
      </div>
    )
  }

  // ==========================================
  // LOGIN SCREEN
  // ==========================================

  if (!session) {
    return (
      <div className="admin-screen">
        <form className="admin-login" onSubmit={signIn}>
          <a className="admin-brand" href="/">
            Gari<span>Hub</span>
            <small>ADMINISTRATION</small>
          </a>

          <span className="admin-eyebrow">
            SECURE ADMIN AREA
          </span>

          <h1>Welcome back.</h1>

          <p>
            Sign in with your authorised GariHub administrator account.
          </p>

          <label>
            Email address

            <input
              type="email"
              value={userEmail}
              onChange={(e) => setUserEmail(e.target.value)}
              required
              autoComplete="username"
            />
          </label>

          <label>
            Password

            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              autoComplete="current-password"
            />
          </label>

          {loginError && (
            <div className="admin-alert error">
              {loginError}
            </div>
          )}

          <button className="admin-primary" type="submit">
            Sign in to dashboard
          </button>

          <a className="admin-back" href="/">
            ← Back to marketplace
          </a>
        </form>
      </div>
    )
  }

  // ==========================================
  // ACCESS DENIED
  // ==========================================

  if (!authorized) {
    return (
      <div className="admin-screen">
        <div className="admin-denied">
          <div className="admin-denied-icon">!</div>

          <h1>Administrator access required</h1>

          <p>
            {notice ||
              'Your account is signed in, but it does not have the admin role.'}
          </p>

          <p>
            Ask the project owner to assign <code>admin</code> to your
            profile role in Supabase.
          </p>

          <button
            className="admin-primary"
            onClick={signOut}
          >
            Sign out
          </button>

          <a className="admin-back" href="/">
            Return to marketplace
          </a>
        </div>
      </div>
    )
  }

  // ==========================================
  // MAIN ADMIN DASHBOARD
  // ==========================================

  return (
    <div
      className={`admin-layout ${
        sidebarCollapsed ? 'sidebar-collapsed' : ''
      }`}
    >

      {/* =====================================
          SIDEBAR
      ===================================== */}

      <aside className="admin-sidebar">

        <div className="admin-sidebar-brand-row">
          <a className="admin-brand" href="/">
            Gari<span>Hub</span>
            <small>ADMINISTRATION</small>
          </a>

          <button
            type="button"
            className="admin-collapse-button"
            onClick={() =>
              setSidebarCollapsed((current) => !current)
            }
            title={
              sidebarCollapsed
                ? 'Expand sidebar'
                : 'Collapse sidebar'
            }
            aria-label={
              sidebarCollapsed
                ? 'Expand sidebar'
                : 'Collapse sidebar'
            }
          >
            {sidebarCollapsed ? '☰' : '‹'}
          </button>
        </div>

        <div className="admin-side-label">
          WORKSPACE
        </div>

        <button
          className={section === 'overview' ? 'selected' : ''}
          onClick={openOverview}
          title="Overview"
        >
          <span className="admin-nav-icon">▦</span>
          <span className="admin-nav-text">Overview</span>
        </button>

        <button
          className={section === 'vehicles' ? 'selected' : ''}
          onClick={openVehicleManagement}
          title="Vehicle management"
        >
          <span className="admin-nav-icon">▣</span>
          <span className="admin-nav-text">Vehicles</span>
        </button>

        <button
          className={section === 'inquiries' ? 'selected' : ''}
          onClick={() => openInquiryList('all')}
          title="Inquiries"
        >
          <span className="admin-nav-icon">✉</span>
          <span className="admin-nav-text">Inquiries</span>

          {stats.newInquiries > 0 && (
            <b>{stats.newInquiries}</b>
          )}
        </button>

        <div className="admin-sidebar-bottom">

          <a href="/" title="View marketplace">
            <span className="admin-nav-icon">←</span>
            <span className="admin-nav-text">
              View marketplace
            </span>
          </a>

          <button onClick={signOut} title="Sign out">
            <span className="admin-nav-icon">↪</span>
            <span className="admin-nav-text">Sign out</span>
          </button>

        </div>
      </aside>

      {/* =====================================
          MAIN CONTENT
      ===================================== */}

      <main className="admin-main">

        {/* TOP BAR */}

        <header className="admin-topbar">
          <div>
            <span className="admin-eyebrow">
              GARIHUB MANAGEMENT
            </span>

            <h1>
              {section === 'overview'
                ? 'Dashboard overview'
                : section === 'vehicles'
                  ? 'Vehicle management'
                  : section === 'allVehicles'
                    ? 'All vehicles'
                    : 'Customer inquiries'}
            </h1>
          </div>

          <div className="admin-account">
            <span className="admin-avatar">
              {(session.user.email || 'A')
                .slice(0, 1)
                .toUpperCase()}
            </span>

            <span>{session.user.email}</span>
          </div>
        </header>

        {/* NOTIFICATIONS */}

        {notice && (
          <div className="admin-alert">
            {notice}

            <button onClick={() => setNotice('')}>
              ×
            </button>
          </div>
        )}

        {loadingData && (
          <div className="admin-loading-inline">
            Refreshing dashboard data…
          </div>
        )}

        {/* =====================================
            DASHBOARD OVERVIEW
        ===================================== */}

        {section === 'overview' && (
          <>

            {/* SIX CLICKABLE STATISTIC CARDS */}

            <div className="admin-stat-grid">

              <article
                className="admin-stat-clickable"
                onClick={() => openVehicleList('all')}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault()
                    openVehicleList('all')
                  }
                }}
              >
                <span>Total vehicles</span>
                <strong>{stats.total}</strong>
                <small>View all vehicle listings →</small>
              </article>

              <article
                className="admin-stat-clickable"
                onClick={() => openVehicleList('published')}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault()
                    openVehicleList('published')
                  }
                }}
              >
                <span>Published</span>
                <strong>{stats.published}</strong>
                <small>View published vehicles →</small>
              </article>

              <article
                className="admin-stat-clickable"
                onClick={() => openVehicleList('draft')}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault()
                    openVehicleList('draft')
                  }
                }}
              >
                <span>Drafts</span>
                <strong>{stats.drafts}</strong>
                <small>View draft listings →</small>
              </article>

              <article
                className="admin-stat-clickable"
                onClick={() => openVehicleList('sold')}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault()
                    openVehicleList('sold')
                  }
                }}
              >
                <span>Sold</span>
                <strong>{stats.sold}</strong>
                <small>View sold vehicles →</small>
              </article>

              <article
                className="admin-stat-clickable"
                onClick={() => openInquiryList('new')}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault()
                    openInquiryList('new')
                  }
                }}
              >
                <span>New inquiries</span>
                <strong>{stats.newInquiries}</strong>
                <small>View new inquiries →</small>
              </article>

              <article
                className="admin-stat-clickable"
                onClick={() => openInquiryList('all')}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault()
                    openInquiryList('all')
                  }
                }}
              >
                <span>Total inquiries</span>
                <strong>{stats.allInquiries}</strong>
                <small>View all inquiries →</small>
              </article>

            </div>

            {/* RECENT VEHICLES */}

            <section className="admin-panel">
              <div className="admin-panel-heading">
                <div>
                  <h2>Recent vehicle listings</h2>
                  <p>
                    Latest vehicles added to GariHub.
                  </p>
                </div>

                <button
                  className="admin-primary small"
                  onClick={startNewCar}
                >
                  + Add vehicle
                </button>
              </div>

              <VehicleTable
                cars={cars.slice(0, 6)}
                onEdit={editCar}
                onStatus={changeCarStatus}
                onDelete={deleteCar}
              />
            </section>

            {/* RECENT INQUIRIES */}

            <section className="admin-panel">
              <div className="admin-panel-heading">
                <div>
                  <h2>Recent inquiries</h2>
                  <p>
                    Latest messages from potential buyers.
                  </p>
                </div>

                <button
                  className="admin-secondary"
                  onClick={() => openInquiryList('all')}
                >
                  View all
                </button>
              </div>

              <InquiryTable
                items={inquiries.slice(0, 5)}
                onStatus={updateInquiry}
              />
            </section>

          </>
        )}

        {/* =====================================
            ALL VEHICLES PAGE
        ===================================== */}

        {section === 'allVehicles' && (
          <section className="admin-panel">

            <div className="admin-panel-heading">
              <div>
                <h2>
                  {vehicleFilter === 'all'
                    ? 'All vehicles'
                    : vehicleFilter === 'published'
                      ? 'Published vehicles'
                      : vehicleFilter === 'draft'
                        ? 'Draft vehicles'
                        : 'Sold vehicles'}
                  {' '}({visibleCars.length})
                </h2>

                <p>
                  View and manage your GariHub vehicle listings.
                </p>
              </div>

              <select
                className="admin-filter"
                value={vehicleFilter}
                onChange={(e) => setVehicleFilter(e.target.value)}
              >
                <option value="all">All vehicles</option>
                <option value="published">Published</option>
                <option value="draft">Drafts</option>
                <option value="sold">Sold</option>
              </select>
            </div>

            <VehicleTable
              cars={visibleCars}
              onEdit={editCar}
              onStatus={changeCarStatus}
              onDelete={deleteCar}
            />

          </section>
        )}

        {/* =====================================
            VEHICLE MANAGEMENT PAGE
        ===================================== */}

        {section === 'vehicles' && (
          <>

            {/* ADD OR EDIT VEHICLE */}

            <section className="admin-panel">

              <div className="admin-panel-heading">
                <div>
                  <h2>
                    {editingId
                      ? 'Edit vehicle'
                      : 'Add a vehicle'}
                  </h2>

                  <p>
                    Enter accurate listing information.
                    Required fields are marked.
                  </p>
                </div>

                {editingId && (
                  <button
                    className="admin-secondary"
                    onClick={startNewCar}
                  >
                    Cancel edit
                  </button>
                )}
              </div>

              <form
                className="admin-car-form"
                onSubmit={saveCar}
              >

                <label>
                  Brand *

                  <input
                    value={carForm.brand}
                    onChange={(e) =>
                      setCarForm({
                        ...carForm,
                        brand: e.target.value,
                      })
                    }
                    required
                  />
                </label>

                <label>
                  Model *

                  <input
                    value={carForm.model}
                    onChange={(e) =>
                      setCarForm({
                        ...carForm,
                        model: e.target.value,
                      })
                    }
                    required
                  />
                </label>

                <label>
                  Year *

                  <input
                    type="number"
                    min="1950"
                    max="2035"
                    value={carForm.year}
                    onChange={(e) =>
                      setCarForm({
                        ...carForm,
                        year: e.target.value,
                      })
                    }
                    required
                  />
                </label>

                <label>
                  Price (KES) *

                  <input
                    type="number"
                    min="0"
                    value={carForm.price_kes}
                    onChange={(e) =>
                      setCarForm({
                        ...carForm,
                        price_kes: e.target.value,
                      })
                    }
                    required
                  />
                </label>

                <label>
                  Location

                  <input
                    value={carForm.location || ''}
                    onChange={(e) =>
                      setCarForm({
                        ...carForm,
                        location: e.target.value,
                      })
                    }
                  />
                </label>

                <label>
                  Mileage (km)

                  <input
                    type="number"
                    min="0"
                    value={carForm.mileage}
                    onChange={(e) =>
                      setCarForm({
                        ...carForm,
                        mileage: e.target.value,
                      })
                    }
                  />
                </label>

                <label>
                  Fuel

                  <select
                    value={carForm.fuel}
                    onChange={(e) =>
                      setCarForm({
                        ...carForm,
                        fuel: e.target.value,
                      })
                    }
                  >
                    {[
                      'Petrol',
                      'Diesel',
                      'Hybrid',
                      'Electric',
                      'Other',
                    ].map((v) => (
                      <option key={v}>{v}</option>
                    ))}
                  </select>
                </label>

                <label>
                  Transmission

                  <select
                    value={carForm.transmission}
                    onChange={(e) =>
                      setCarForm({
                        ...carForm,
                        transmission: e.target.value,
                      })
                    }
                  >
                    {[
                      'Automatic',
                      'Manual',
                      'CVT',
                      'Other',
                    ].map((v) => (
                      <option key={v}>{v}</option>
                    ))}
                  </select>
                </label>

                <label>
                  Body type

                  <input
                    value={carForm.body_type || ''}
                    onChange={(e) =>
                      setCarForm({
                        ...carForm,
                        body_type: e.target.value,
                      })
                    }
                    placeholder="SUV, Sedan, Hatchback…"
                  />
                </label>

                <label>
                  Engine (cc)

                  <input
                    type="number"
                    value={carForm.engine_cc ?? ''}
                    onChange={(e) =>
                      setCarForm({
                        ...carForm,
                        engine_cc: e.target.value,
                      })
                    }
                  />
                </label>

                <label>
                  Horsepower

                  <input
                    type="number"
                    value={carForm.horsepower ?? ''}
                    onChange={(e) =>
                      setCarForm({
                        ...carForm,
                        horsepower: e.target.value,
                      })
                    }
                  />
                </label>

                <label>
                  Fuel economy (km/l)

                  <input
                    type="number"
                    step="0.1"
                    value={carForm.fuel_economy_kml ?? ''}
                    onChange={(e) =>
                      setCarForm({
                        ...carForm,
                        fuel_economy_kml: e.target.value,
                      })
                    }
                  />
                </label>

                <label>
                  Seats

                  <input
                    type="number"
                    value={carForm.seats ?? ''}
                    onChange={(e) =>
                      setCarForm({
                        ...carForm,
                        seats: e.target.value,
                      })
                    }
                  />
                </label>

                <label>
                  Colour

                  <input
                    value={carForm.color || ''}
                    onChange={(e) =>
                      setCarForm({
                        ...carForm,
                        color: e.target.value,
                      })
                    }
                  />
                </label>

                <label>
                  Condition

                  <select
                    value={carForm.condition}
                    onChange={(e) =>
                      setCarForm({
                        ...carForm,
                        condition: e.target.value,
                      })
                    }
                  >
                    <option>Used</option>
                    <option>New</option>
                  </select>
                </label>

                <label>
                  Drivetrain

                  <input
                    value={carForm.drivetrain || ''}
                    onChange={(e) =>
                      setCarForm({
                        ...carForm,
                        drivetrain: e.target.value,
                      })
                    }
                    placeholder="FWD, RWD, AWD, 4WD"
                  />
                </label>

                <label>
                  Seller phone (WhatsApp)

                  <input
                    value={carForm.seller_phone || ''}
                    onChange={(e) =>
                      setCarForm({
                        ...carForm,
                        seller_phone: e.target.value,
                      })
                    }
                    placeholder="Country code + number"
                  />
                </label>

                {/* VEHICLE PHOTO UPLOADS */}

                <div className="admin-image-upload-section">
                  <h3>Vehicle photos</h3>

                  <p>
                    Upload JPG, PNG or WebP images.
                    Maximum 8 MB per image. The front photo
                    is used as the main listing image.
                  </p>

                  <div className="admin-image-upload-grid">

                    {IMAGE_SLOTS.map((slot) => (
                      <label
                        className="admin-image-upload"
                        key={slot.key}
                      >
                        <span>{slot.label}</span>

                        {imageFiles[slot.key] ? (
                          <img
                            src={URL.createObjectURL(
                              imageFiles[slot.key]
                            )}
                            alt={`${slot.label} preview`}
                          />
                        ) : carForm[slot.key] ? (
                          <img
                            src={carForm[slot.key]}
                            alt={`${slot.label} preview`}
                          />
                        ) : null}

                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          onChange={(e) =>
                            selectImage(
                              slot.key,
                              e.target.files?.[0]
                            )
                          }
                        />

                        {imageFiles[slot.key] && (
                          <small>
                            Selected: {imageFiles[slot.key].name}
                          </small>
                        )}

                        {!imageFiles[slot.key] &&
                          !carForm[slot.key] && (
                            <small>No image selected</small>
                          )}
                      </label>
                    ))}

                  </div>

                  {uploadingImages && (
                    <p className="admin-upload-progress">
                      Uploading vehicle photos…
                    </p>
                  )}
                </div>

                {/* LISTING STATUS */}

                <label>
                  Listing status

                  <select
                    value={carForm.status}
                    onChange={(e) =>
                      setCarForm({
                        ...carForm,
                        status: e.target.value,
                      })
                    }
                  >
                    <option value="draft">Draft</option>
                    <option value="published">Published</option>
                    <option value="sold">Sold</option>
                  </select>
                </label>

                {/* DESCRIPTION */}

                <label className="wide">
                  Description

                  <textarea
                    value={carForm.description || ''}
                    onChange={(e) =>
                      setCarForm({
                        ...carForm,
                        description: e.target.value,
                      })
                    }
                    rows="4"
                  />
                </label>

                {/* FORM BUTTONS */}

                <div className="admin-form-actions">

                  <button
                    className="admin-primary"
                    disabled={savingCar || uploadingImages}
                    type="submit"
                  >
                    {uploadingImages
                      ? 'Uploading photos…'
                      : savingCar
                        ? 'Saving…'
                        : editingId
                          ? 'Save changes'
                          : 'Add vehicle'}
                  </button>

                  <button
                    type="button"
                    className="admin-secondary"
                    onClick={startNewCar}
                  >
                    Clear form
                  </button>

                </div>

              </form>
            </section>

            {/* ONE VEHICLE MANAGEMENT TABLE */}

            <section className="admin-panel">

              <div className="admin-panel-heading">
                <div>
                  <h2>All vehicles ({visibleCars.length})</h2>
                  <p>
                    Manage, edit and update your listings.
                  </p>
                </div>

                <select
                  className="admin-filter"
                  value={vehicleFilter}
                  onChange={(e) => setVehicleFilter(e.target.value)}
                >
                  <option value="all">All vehicles</option>
                  <option value="published">Published</option>
                  <option value="draft">Drafts</option>
                  <option value="sold">Sold</option>
                </select>
              </div>

              <VehicleTable
                cars={visibleCars}
                onEdit={editCar}
                onStatus={changeCarStatus}
                onDelete={deleteCar}
              />

            </section>

          </>
        )}

        {/* =====================================
            CUSTOMER INQUIRIES
        ===================================== */}

        {section === 'inquiries' && (
          <section className="admin-panel">

            <div className="admin-panel-heading">
              <div>
                <h2>
                  Customer inquiries ({visibleInquiries.length})
                </h2>

                <p>
                  Respond to people interested in your vehicles.
                </p>
              </div>

              <select
                className="admin-filter"
                value={inquiryFilter}
                onChange={(e) => setInquiryFilter(e.target.value)}
              >
                <option value="all">All statuses</option>
                <option value="new">New</option>
                <option value="contacted">Contacted</option>
                <option value="closed">Closed</option>
              </select>
            </div>

            <InquiryTable
              items={visibleInquiries}
              onStatus={updateInquiry}
            />

          </section>
        )}

      </main>
    </div>
  )
}

// ==========================================
// VEHICLE TABLE COMPONENT
// ==========================================

function VehicleTable({ cars, onEdit, onStatus, onDelete }) {
  if (!cars.length) {
    return (
      <p className="admin-empty">
        No vehicle listings found.
      </p>
    )
  }

  return (
    <div className="admin-table-wrap">
      <table className="admin-table">

        <thead>
          <tr>
            <th>Vehicle</th>
            <th>Price</th>
            <th>Location</th>
            <th>Status</th>
            <th>Actions</th>
          </tr>
        </thead>

        <tbody>
          {cars.map((car) => (
            <tr key={car.id}>

              <td>
                <div className="admin-vehicle-cell">
                  <img
                    src={
                      car.image_front ||
                      car.image_url ||
                      'https://images.unsplash.com/photo-1492144534655-ae79c964c9d7?w=120&q=70'
                    }
                    alt={`${car.brand} ${car.model}`}
                  />

                  <span>
                    <strong>
                      {car.brand} {car.model}
                    </strong>

                    <small>{car.year}</small>
                  </span>
                </div>
              </td>

              <td>{money(car.price_kes)}</td>

              <td>{car.location || '—'}</td>

              <td>
                <span className={`status-pill ${car.status}`}>
                  {car.status}
                </span>
              </td>

              <td>
                <div className="admin-row-actions">

                  <button onClick={() => onEdit(car)}>
                    Edit
                  </button>

                  {car.status === 'published' ? (
                    <button
                      onClick={() => onStatus(car, 'draft')}
                    >
                      Unpublish
                    </button>
                  ) : (
                    <button
                      onClick={() => onStatus(car, 'published')}
                    >
                      Publish
                    </button>
                  )}

                  <button
                    className="danger"
                    onClick={() => onDelete(car)}
                  >
                    Delete
                  </button>

                </div>
              </td>

            </tr>
          ))}
        </tbody>

      </table>
    </div>
  )
}

// ==========================================
// INQUIRY TABLE COMPONENT
// ==========================================

function InquiryTable({ items, onStatus }) {
  if (!items.length) {
    return (
      <p className="admin-empty">
        No inquiries to display.
      </p>
    )
  }

  return (
    <div className="admin-table-wrap">
      <table className="admin-table">

        <thead>
          <tr>
            <th>Customer</th>
            <th>Vehicle</th>
            <th>Contact</th>
            <th>Message</th>
            <th>Status</th>
            <th>Update</th>
          </tr>
        </thead>

        <tbody>
          {items.map((item) => (
            <tr key={item.id}>

              <td>
                <strong>{item.name}</strong>

                <small>
                  {new Date(item.created_at).toLocaleString('en-KE')}
                </small>
              </td>

              <td>
                {item.cars
                  ? `${item.cars.brand} ${item.cars.model}`
                  : `Vehicle #${item.car_id}`}
              </td>

              <td>
                <span>{item.phone}</span>
                <small>
                  {item.email || 'No email supplied'}
                </small>
              </td>

              <td className="inquiry-message">
                {item.message}
              </td>

              <td>
                <span className={`status-pill ${item.status}`}>
                  {item.status}
                </span>
              </td>

              <td>
                <select
                  value={item.status}
                  onChange={(e) =>
                    onStatus(item.id, e.target.value)
                  }
                >
                  <option value="new">New</option>
                  <option value="contacted">Contacted</option>
                  <option value="closed">Closed</option>
                </select>
              </td>

            </tr>
          ))}
        </tbody>

      </table>
    </div>
  )
}
