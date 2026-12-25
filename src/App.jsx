
import { useEffect, useMemo, useRef, useState } from 'react'
import { supabase } from './Supabase'
import './App.css'
import Admin from './Admin'

// --------------------------------------------------
// 1. GENERAL HELPERS
// --------------------------------------------------

const FALLBACK_IMAGE =
  'https://images.unsplash.com/photo-1492144534655-ae79c964c9d7?w=1200&q=85'

const formatPrice = (price) =>
  new Intl.NumberFormat('en-KE', {
    style: 'currency',
    currency: 'KES',
    maximumFractionDigits: 0,
  }).format(Number(price || 0))

const number = (value) => Number(value || 0)

const readSaved = (key) => {
  try {
    return JSON.parse(localStorage.getItem(key) || '[]')
  } catch {
    return []
  }
}

// --------------------------------------------------
// 2. WHATSAPP PHONE NUMBER HELPER
// --------------------------------------------------

function normalizeKenyanPhone(value) {
  let phone = String(value || '').replace(/\D/g, '')

  if (phone.startsWith('0') && phone.length === 10) {
    phone = `254${phone.slice(1)}`
  } else if (
    (phone.startsWith('7') || phone.startsWith('1')) &&
    phone.length === 9
  ) {
    phone = `254${phone}`
  }

  if (!/^254[17]\d{8}$/.test(phone)) {
    return null
  }

  return phone
}

// --------------------------------------------------
// 3. INTERACTIVE THREE.JS SHOWROOM
// --------------------------------------------------


function ThreeDShowroom({ car }) {
  const [view, setView] = useState('exterior')
  const [fullScreen, setFullScreen] = useState(false)

  // Exterior photo selection
  const [exteriorPhoto, setExteriorPhoto] = useState('front')

  // Interior photo selection
  const [interiorPhoto, setInteriorPhoto] = useState('dashboard')

  // Get the selected exterior image
  const exteriorImage =
    exteriorPhoto === 'front'
      ? car?.image_front
      : exteriorPhoto === 'side'
        ? car?.image_side
        : car?.image_rear

  // Get the selected interior image
  const interiorImage =
    interiorPhoto === 'dashboard'
      ? car?.image_dashboard
      : car?.image_seats

  // Current image and its description
  const currentImage =
    view === 'exterior' ? exteriorImage : interiorImage

  const currentCaption =
    view === 'exterior'
      ? exteriorPhoto === 'front'
        ? 'Front exterior view'
        : exteriorPhoto === 'side'
          ? 'Full side exterior view'
          : 'Rear exterior view'
      : interiorPhoto === 'dashboard'
        ? 'Dashboard view'
        : 'Seating view'

  const currentMissingMessage =
    view === 'exterior'
      ? `${exteriorPhoto.charAt(0).toUpperCase() + exteriorPhoto.slice(1)} exterior photo unavailable`
      : interiorPhoto === 'dashboard'
        ? 'Dashboard photo unavailable'
        : 'Seat photo unavailable'

  return (
    <div className={`showroom ${fullScreen ? 'showroom-fullscreen' : ''}`}>

      {/* Showroom heading */}
      <div className="showroom-topline">
        <div>
          <span className="eyebrow">GARIHUB VEHICLE SHOWROOM</span>
          <h3>{car.brand} {car.model}</h3>
        </div>

        <button
          type="button"
          className="viewer-fullscreen"
          onClick={() => setFullScreen((current) => !current)}
        >
          {fullScreen ? 'Exit full screen' : 'Full screen'}
        </button>
      </div>

      {/* Vehicle photography */}
      <div className="viewer-stage showroom-photo-stage">

        {currentImage ? (
          <img
            key={currentImage}
            src={currentImage}
            alt={`${car.brand} ${car.model} ${currentCaption}`}
            className={
              view === 'exterior'
                ? 'exterior-showroom-image'
                : 'interior-showroom-image'
            }
          />
        ) : (
          <div className="showroom-empty">
            <span>GARIHUB VEHICLE PHOTOGRAPHY</span>

            <h3>{currentMissingMessage}</h3>

            <p>
              Upload this vehicle's {view === 'exterior'
                ? exteriorPhoto
                : interiorPhoto} photo through the admin dashboard.
            </p>
          </div>
        )}

        {currentImage && (
          <div className="showroom-image-caption">
            <span>{car.brand} {car.model}</span>
            <strong>{currentCaption}</strong>
          </div>
        )}

      </div>

      {/* Main showroom controls */}
      <div className="viewer-controls">

        <button
          type="button"
          className={view === 'exterior' ? 'active' : ''}
          onClick={() => setView('exterior')}
        >
          Exterior
        </button>

        <button
          type="button"
          className={view === 'interior' ? 'active' : ''}
          onClick={() => setView('interior')}
        >
          Interior
        </button>

        <span className="viewer-note">
          {view === 'exterior'
            ? 'Exterior vehicle photography'
            : 'Interior vehicle photography'}
        </span>

      </div>

      {/* Exterior photo controls */}
      {view === 'exterior' && (
        <div className="showroom-photo-controls">

          <button
            type="button"
            className={exteriorPhoto === 'front' ? 'active' : ''}
            onClick={() => setExteriorPhoto('front')}
          >
            Front
          </button>

          <button
            type="button"
            className={exteriorPhoto === 'side' ? 'active' : ''}
            onClick={() => setExteriorPhoto('side')}
          >
            Side
          </button>

          <button
            type="button"
            className={exteriorPhoto === 'rear' ? 'active' : ''}
            onClick={() => setExteriorPhoto('rear')}
          >
            Rear
          </button>

        </div>
      )}

      {/* Interior photo controls */}
      {view === 'interior' && (
        <div className="showroom-photo-controls">

          <button
            type="button"
            className={interiorPhoto === 'dashboard' ? 'active' : ''}
            onClick={() => setInteriorPhoto('dashboard')}
          >
            Dashboard
          </button>

          <button
            type="button"
            className={interiorPhoto === 'seats' ? 'active' : ''}
            onClick={() => setInteriorPhoto('seats')}
          >
            Seats
          </button>

        </div>
      )}

    </div>
  )
}

// --------------------------------------------------
// 4. MAIN GARIHUB APPLICATION
// --------------------------------------------------

export default function App() {
  // Vehicle listings and loading state.
  const [cars, setCars] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')

  // Search and filters.
  const [search, setSearch] = useState('')
  const [brand, setBrand] = useState('All')
  const [fuel, setFuel] = useState('All')
  const [transmission, setTransmission] = useState('All')
  const [bodyType, setBodyType] = useState('All')
  const [condition, setCondition] = useState('All')
  const [maxPrice, setMaxPrice] = useState('All')
  const [minYear, setMinYear] = useState('')
  const [sortBy, setSortBy] = useState('newest')

  // Favourites.
  const [showFavourites, setShowFavourites] = useState(false)
  const [favourites, setFavourites] = useState(() =>
    readSaved('garihub-favourites')
  )

  // Vehicle comparison.
  const [compareCars, setCompareCars] = useState([])
  const [showCompare, setShowCompare] = useState(false)

  // Selected vehicle.
  const [selectedCar, setSelectedCar] = useState(null)
  const [photoView, setPhotoView] = useState('Front')

  // Customer inquiry form.
  const [inquiryName, setInquiryName] = useState('')
  const [inquiryPhone, setInquiryPhone] = useState('')
  const [inquiryEmail, setInquiryEmail] = useState('')
  const [inquiryMessage, setInquiryMessage] = useState('')

  const [sendingInquiry, setSendingInquiry] = useState(false)
  const [inquiryStatus, setInquiryStatus] = useState('')

  // Vehicle detail tabs.
  const [activeTab, setActiveTab] = useState('details')

  // ------------------------------------------------
  // 5. ADMIN ROUTING
  // ------------------------------------------------

  if (window.location.pathname.replace(/\/$/, '') === '/admin') {
    return <Admin />
  }

  // ------------------------------------------------
  // 6. SAVE FAVOURITES
  // ------------------------------------------------

  useEffect(() => {
    localStorage.setItem(
      'garihub-favourites',
      JSON.stringify(favourites)
    )
  }, [favourites])

  // ------------------------------------------------
  // 7. LOAD VEHICLES FROM SUPABASE
  // ------------------------------------------------

  useEffect(() => {
    let active = true

    async function loadCars() {
      setLoading(true)
      setLoadError('')

      const { data, error } = await supabase
        .from('cars')
        .select('*')
        .eq('status', 'published')
        .order('created_at', { ascending: false })

      if (!active) return

      if (error) {
        setLoadError(error.message)
        setCars([])
      } else {
        setCars(
          (data || []).map((car) => ({
            ...car,

            price: number(car.price_kes),

            image: car.image_front || car.image_url || FALLBACK_IMAGE,

            // Keep the five uploaded photo URLs available.
            image_front: car.image_front || car.image_url || '',
            image_side: car.image_side || '',
            image_rear: car.image_rear || '',
            image_dashboard: car.image_dashboard || '',
            image_seats: car.image_seats || '',

            mileage: number(car.mileage),

            body_type: car.body_type || car.body || '',

            engine_cc: car.engine_cc || car.cc || null,

            horsepower: car.horsepower || car.hp || null,

            fuel_economy_kml:
              car.fuel_economy_kml || car.kml || null,

            color: car.color || car.colour || '',

            condition: car.condition || 'Used',

            popularity: number(car.popularity),
          }))
        )
      }

      setLoading(false)
    }

    loadCars()

    return () => {
      active = false
    }
  }, [])

  // ------------------------------------------------
  // 8. DYNAMIC FILTER OPTIONS
  // ------------------------------------------------

  const brands = useMemo(
    () => ['All', ...new Set(cars.map((car) => car.brand).filter(Boolean))],
    [cars]
  )

  const fuels = useMemo(
    () => ['All', ...new Set(cars.map((car) => car.fuel).filter(Boolean))],
    [cars]
  )

  const transmissions = useMemo(
    () => [
      'All',
      ...new Set(cars.map((car) => car.transmission).filter(Boolean)),
    ],
    [cars]
  )

  const bodies = useMemo(
    () => [
      'All',
      ...new Set(cars.map((car) => car.body_type).filter(Boolean)),
    ],
    [cars]
  )

  // ------------------------------------------------
  // 9. FILTER AND SORT VEHICLES
  // ------------------------------------------------

  const filteredCars = useMemo(() => {
    let result = [...cars]

    const term = search.trim().toLowerCase()

    if (term) {
      result = result.filter((car) =>
        `${car.brand} ${car.model} ${car.year} ${car.location}`
          .toLowerCase()
          .includes(term)
      )
    }

    if (brand !== 'All') {
      result = result.filter((car) => car.brand === brand)
    }

    if (fuel !== 'All') {
      result = result.filter((car) => car.fuel === fuel)
    }

    if (transmission !== 'All') {
      result = result.filter(
        (car) => car.transmission === transmission
      )
    }

    if (bodyType !== 'All') {
      result = result.filter(
        (car) => car.body_type === bodyType
      )
    }

    if (condition !== 'All') {
      result = result.filter(
        (car) => car.condition === condition
      )
    }

    if (maxPrice !== 'All') {
      result = result.filter(
        (car) => car.price <= Number(maxPrice)
      )
    }

    if (minYear) {
      result = result.filter(
        (car) => number(car.year) >= Number(minYear)
      )
    }

    if (showFavourites) {
      result = result.filter(
        (car) => favourites.includes(car.id)
      )
    }

    if (sortBy === 'price-low') {
      result.sort((a, b) => a.price - b.price)
    } else if (sortBy === 'price-high') {
      result.sort((a, b) => b.price - a.price)
    } else if (sortBy === 'popular') {
      result.sort((a, b) => b.popularity - a.popularity)
    } else {
      result.sort(
        (a, b) =>
          new Date(b.created_at || 0) -
          new Date(a.created_at || 0)
      )
    }

    return result
  }, [
    cars,
    search,
    brand,
    fuel,
    transmission,
    bodyType,
    condition,
    maxPrice,
    minYear,
    sortBy,
    showFavourites,
    favourites,
  ])

  const popularBrands = useMemo(
    () => brands.filter((item) => item !== 'All').slice(0, 8),
    [brands]
  )

  // ------------------------------------------------
  // 10. RESET FILTERS
  // ------------------------------------------------

  function resetFilters() {
    setSearch('')
    setBrand('All')
    setFuel('All')
    setTransmission('All')
    setBodyType('All')
    setCondition('All')
    setMaxPrice('All')
    setMinYear('')
    setSortBy('newest')
    setShowFavourites(false)
  }

  // ------------------------------------------------
  // 11. FAVOURITES
  // ------------------------------------------------

  function toggleFavourite(id) {
    setFavourites((current) =>
      current.includes(id)
        ? current.filter((item) => item !== id)
        : [...current, id]
    )
  }

  // ------------------------------------------------
  // 12. VEHICLE COMPARISON
  // ------------------------------------------------

  function toggleCompare(car) {
    setCompareCars((current) => {
      if (current.some((item) => item.id === car.id)) {
        return current.filter((item) => item.id !== car.id)
      }

      if (current.length >= 3) {
        window.alert('You can compare up to 3 vehicles at a time.')
        return current
      }

      return [...current, car]
    })
  }

  // ------------------------------------------------
  // 13. CUSTOMER INQUIRY SUBMISSION
  // ------------------------------------------------

  async function submitInquiry(event) {
    event.preventDefault()

    if (!selectedCar) return

    setSendingInquiry(true)
    setInquiryStatus('')

    const { error } = await supabase
      .from('inquiries')
      .insert([
        {
          car_id: selectedCar.id,
          name: inquiryName.trim(),
          phone: inquiryPhone.trim(),
          email: inquiryEmail.trim() || null,
          message: inquiryMessage.trim(),
        },
      ])

    setSendingInquiry(false)

    if (error) {
      setInquiryStatus(
        `Could not send your inquiry: ${error.message}`
      )
      return
    }

    setInquiryStatus(
      'Your inquiry has been sent successfully. The seller can follow up using your phone number.'
    )

    setInquiryName('')
    setInquiryPhone('')
    setInquiryEmail('')
    setInquiryMessage('')
  }

  // ------------------------------------------------
  // 14. INDIVIDUAL SELLER WHATSAPP INTEGRATION
  // ------------------------------------------------

  function contactSeller(car) {
    const phone = normalizeKenyanPhone(car.seller_phone)

    if (!phone) {
      window.alert(
        'This seller has not added a valid Kenyan WhatsApp number. Please use the inquiry form.'
      )
      return
    }

    const message =
      `Hello, I found your ${car.year || ''} ${car.brand} ${car.model} on GariHub. Is it still available?`

    const whatsappUrl =
      `https://wa.me/${phone}?text=${encodeURIComponent(message)}`

    window.open(
      whatsappUrl,
      '_blank',
      'noopener,noreferrer'
    )
  }

  // ------------------------------------------------
  // 15. SIMILAR VEHICLES
  // ------------------------------------------------

  const similarCars = selectedCar
    ? cars
        .filter(
          (car) =>
            car.id !== selectedCar.id &&
            (
              car.brand === selectedCar.brand ||
              car.body_type === selectedCar.body_type
            )
        )
        .slice(0, 3)
    : []

  // ------------------------------------------------
  // 16. MAIN MARKETPLACE INTERFACE
  // ------------------------------------------------

  return (
    <div className="garihub">

      {/* Navigation bar */}
      <header className="navbar">

        <a href="#home" className="logo">
          Gari<span>Hub</span>
          <small>KENYA</small>
        </a>

        <nav>
          <a href="#home">Home</a>
          <a href="#cars">Browse cars</a>
          <a href="#brands">Brands</a>
          <a href="#about">About</a>
        </nav>

        <div className="nav-actions">

          <button
            className={`nav-favourite ${
              showFavourites ? 'nav-active' : ''
            }`}
            onClick={() => {
              setShowFavourites((v) => !v)

              document
                .querySelector('#cars')
                ?.scrollIntoView({ behavior: 'smooth' })
            }}
          >
            ♡ Favourites ({favourites.length})
          </button>

          <a href="#cars" className="sell-button">
            Find a car
          </a>

        </div>
      </header>

      <main>

{/* Hero section */}
<section className="hero" id="home">

  <div className="hero-content">

    <span className="eyebrow">
      KENYA'S PREMIUM CAR MARKETPLACE
    </span>

    <h1>
      Your next<br />
      <span>great drive</span><br />
      starts here.
    </h1>

    <p>
      Discover exceptional vehicles from across Kenya.
      Explore detailed specifications, compare your options
      and connect directly with sellers.
    </p>

    <div className="hero-actions">
      <a href="#cars" className="hero-button">
        Explore collection <span>→</span>
      </a>

      <span className="hero-note">
        <span className="hero-note-dot"></span>
        Find your next vehicle with GariHub
      </span>
    </div>

    <div className="hero-stats">

      <div>
        <strong>{cars.length}+</strong>
        <small>Listed vehicles</small>
      </div>

      <div>
        <strong>All Kenya</strong>
        <small>Nationwide marketplace</small>
      </div>

      <div>
        <strong>360°</strong>
        <small>Vehicle exploration</small>
      </div>

    </div>

  </div>

  <div className="hero-image">

    <img
      src={cars[0]?.image || FALLBACK_IMAGE}
      alt="Featured vehicle available on GariHub"
    />

    <div className="hero-image-shade"></div>

    <div className="hero-image-top">
      <span className="hero-live-dot"></span>
      GARIHUB FEATURED COLLECTION
    </div>

    <div className="hero-image-label">
      <span>DISCOVER YOUR NEXT CAR</span>
      <strong>Make every journey count.</strong>
    </div>

    <div className="hero-image-number">
      <span>01</span>
      <span> / GARIHUB KENYA</span>
    </div>

  </div>

</section>


        {/* Search bar */}
        <section className="search-section">

          <div className="search-box">

            <span>⌕</span>

            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by car name, brand, year or location..."
            />

            <button
              onClick={() =>
                document
                  .querySelector('#cars')
                  ?.scrollIntoView({ behavior: 'smooth' })
              }
            >
              Search cars
            </button>

          </div>
        </section>

        {/* Vehicle listings */}
        <section className="cars-section" id="cars">

          <div className="section-heading">

            <div>
              <span className="eyebrow">
                THE GARIHUB COLLECTION
              </span>

              <h2>
                {showFavourites
                  ? 'Your favourites'
                  : 'Explore vehicles'}
              </h2>

              <p>
                Find a vehicle that suits your needs and budget.
              </p>
            </div>

            <span className="result-count">
              {filteredCars.length} vehicles found
            </span>

          </div>

          {/* Vehicle filters */}
          <div className="filters">

            <label>
              Brand
              <select
                value={brand}
                onChange={(e) => setBrand(e.target.value)}
              >
                {brands.map((item) => (
                  <option key={item}>{item}</option>
                ))}
              </select>
            </label>

            <label>
              Maximum price
              <select
                value={maxPrice}
                onChange={(e) => setMaxPrice(e.target.value)}
              >
                <option value="All">Any budget</option>
                <option value="1000000">Under KSh 1M</option>
                <option value="2000000">Under KSh 2M</option>
                <option value="3000000">Under KSh 3M</option>
                <option value="5000000">Under KSh 5M</option>
                <option value="10000000">Under KSh 10M</option>
                <option value="20000000">Under KSh 20M</option>
              </select>
            </label>

            <label>
              Fuel
              <select
                value={fuel}
                onChange={(e) => setFuel(e.target.value)}
              >
                {fuels.map((item) => (
                  <option key={item}>{item}</option>
                ))}
              </select>
            </label>

            <label>
              Transmission
              <select
                value={transmission}
                onChange={(e) => setTransmission(e.target.value)}
              >
                {transmissions.map((item) => (
                  <option key={item}>{item}</option>
                ))}
              </select>
            </label>

            <label>
              Body type
              <select
                value={bodyType}
                onChange={(e) => setBodyType(e.target.value)}
              >
                {bodies.map((item) => (
                  <option key={item}>
                    {item || 'Not specified'}
                  </option>
                ))}
              </select>
            </label>

            <label>
              Condition
              <select
                value={condition}
                onChange={(e) => setCondition(e.target.value)}
              >
                <option value="All">Any condition</option>
                <option>New</option>
                <option>Used</option>
              </select>
            </label>

            <label>
              Year from
              <input
                type="number"
                min="1990"
                max="2035"
                placeholder="e.g. 2018"
                value={minYear}
                onChange={(e) => setMinYear(e.target.value)}
              />
            </label>

            <label>
              Sort by
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
              >
                <option value="newest">Newest first</option>
                <option value="popular">Most popular</option>
                <option value="price-low">Price: low to high</option>
                <option value="price-high">Price: high to low</option>
              </select>
            </label>

            <button
              className="clear-filter"
              onClick={resetFilters}
            >
              Reset filters
            </button>

          </div>

          {/* Loading state */}
          {loading && (
            <div className="empty-state">
              <h3>Loading GariHub vehicles…</h3>
              <p>Connecting to the vehicle listings.</p>
            </div>
          )}

          {/* Database error */}
          {loadError && (
            <div className="empty-state error-state">
              <h3>Unable to load vehicles</h3>
              <p>{loadError}</p>

              <button onClick={() => window.location.reload()}>
                Try again
              </button>
            </div>
          )}

          {/* No results */}
          {!loading &&
            !loadError &&
            filteredCars.length === 0 && (
              <div className="empty-state">
                <h3>No vehicles found</h3>
                <p>Try changing your search or filters.</p>

                <button onClick={resetFilters}>
                  Clear filters
                </button>
              </div>
            )}

          {/* Vehicle cards */}
          {!loading &&
            !loadError &&
            filteredCars.length > 0 && (

              <div className="car-grid">

                {filteredCars.map((car) => {
                  const isFavourite = favourites.includes(car.id)

                  const isCompared = compareCars.some(
                    (item) => item.id === car.id
                  )

                  return (
                    <article className="car-card" key={car.id}>

                      {/* Vehicle image */}
                      <div
                        className="car-image"
                        onClick={() => {
                          setSelectedCar(car)
                          setPhotoView('Front')
                          setActiveTab('details')
                        }}
                      >

                        <img
                          src={car.image}
                          alt={`${car.brand} ${car.model}`}
                          loading="lazy"
                        />

                        <span className="year-tag">
                          {car.year || 'Year n/a'}
                        </span>

                        <button
                          className={`heart ${
                            isFavourite ? 'active' : ''
                          }`}
                          onClick={(e) => {
                            e.stopPropagation()
                            toggleFavourite(car.id)
                          }}
                          aria-label="Toggle favourite"
                        >
                          {isFavourite ? '♥' : '♡'}
                        </button>

                      </div>

                      {/* Vehicle information */}
                      <div className="car-info">

                        <span className="car-location">
                          ⌖ {car.location || 'Kenya'} · {car.condition}
                        </span>

                        <h3>
                          {car.brand} {car.model}
                        </h3>

                        <div className="car-specs">
                          <span>{car.fuel || 'Fuel n/a'}</span>
                          <span>
                            {car.transmission || 'Transmission n/a'}
                          </span>
                          <span>
                            {number(car.mileage).toLocaleString('en-KE')} km
                          </span>
                        </div>

                        <div className="car-bottom">

                          <strong>
                            {formatPrice(car.price)}
                          </strong>

                          <button
                            onClick={() => {
                              setSelectedCar(car)
                              setPhotoView('Front')
                              setActiveTab('details')
                            }}
                          >
                            View details →
                          </button>

                        </div>

                        <button
                          type="button"
                          className="whatsapp-button card-whatsapp"
                          onClick={() => contactSeller(car)}
                        >
                          WhatsApp seller
                        </button>

                        <label className="compare-check">

                          <input
                            type="checkbox"
                            checked={isCompared}
                            onChange={() => toggleCompare(car)}
                          />

                          Add to compare

                        </label>

                      </div>
                    </article>
                  )
                })}

              </div>
            )}

        </section>

        {/* Popular brands */}
        <section className="brands-section" id="brands">

          <span className="eyebrow">
            BROWSE BY MAKE
          </span>

          <h2>Popular brands</h2>

          <div className="brand-list">

            {popularBrands.map((item) => (
              <button
                key={item}
                onClick={() => {
                  setBrand(item)
                  setShowFavourites(false)

                  document
                    .querySelector('#cars')
                    ?.scrollIntoView({ behavior: 'smooth' })
                }}
              >
                {item}
                <span>→</span>
              </button>
            ))}

          </div>
        </section>

        {/* Vehicle comparison floating bar */}
        {compareCars.length > 0 && (
          <div className="compare-bar">

            <span>
              {compareCars.length} of 3 vehicles selected
            </span>

            <button onClick={() => setShowCompare(true)}>
              Compare vehicles
            </button>

            <button
              className="compare-clear"
              onClick={() => setCompareCars([])}
            >
              Clear
            </button>

          </div>
        )}

        {/* About GariHub */}
        <section className="about-section" id="about">

          <span className="eyebrow">
            ABOUT GARIHUB
          </span>

          <h2>
            A clearer way to find your next car.
          </h2>

          <p>
            GariHub is a Kenyan vehicle marketplace designed
            to make discovering and comparing cars easier.
            Review listing information, explore the 3D concept
            showroom and send an inquiry to a seller.
          </p>

        </section>

      </main>

      {/* Footer */}
      <footer>

        <a href="#home" className="logo">
          Gari<span>Hub</span>
          <small>KENYA</small>
        </a>

        <p>
          © {new Date().getFullYear()} GariHub. All rights reserved.
        </p>

        <a href="#home">Back to top ↑</a>

      </footer>

      {/* ------------------------------------------------
          17. VEHICLE DETAILS MODAL
      ------------------------------------------------ */}

      {selectedCar && (
        <div
          className="modal-backdrop"
          onClick={() => {
            setSelectedCar(null)
            setInquiryStatus('')
          }}
        >

          <div
            className="car-modal"
            onClick={(e) => e.stopPropagation()}
          >

            <button
              className="modal-close"
              onClick={() => {
                setSelectedCar(null)
                setInquiryStatus('')
              }}
            >
              ×
            </button>

            <div className="modal-content">

              {/* Vehicle heading */}
              <div className="modal-heading">

                <span className="eyebrow">
                  VEHICLE DETAILS
                </span>

                <h2>
                  {selectedCar.brand} {selectedCar.model}
                </h2>

                <strong className="modal-price">
                  {formatPrice(selectedCar.price)}
                </strong>

                <p>
                  {selectedCar.year} · {selectedCar.location || 'Kenya'} · {selectedCar.condition}
                </p>

              </div>

              {/* Vehicle photo gallery */}
              <div className="photo-viewer">

                <img
                  src={
                    selectedCar[
                      `image_${photoView.toLowerCase()}`
                    ] ||
                    selectedCar.image ||
                    FALLBACK_IMAGE
                  }
                  alt={`${selectedCar.brand} ${selectedCar.model} ${photoView} view`}
                />

                <div className="photo-tabs">

                  {['Front', 'Side', 'Rear', 'Dashboard', 'Seats'].map(
                    (view) => (
                      <button
                        key={view}
                        className={
                          photoView === view ? 'active' : ''
                        }
                        onClick={() => setPhotoView(view)}
                      >
                        {view}
                      </button>
                    )
                  )}

                </div>

                <small className="photo-note">
                  If a separate {photoView.toLowerCase()} photo has
                  been added to this listing, it will appear here.
                  Otherwise, the main listing photo is shown.
                </small>

              </div>

              {/* Vehicle detail navigation */}
              <div className="detail-tabs">

                <button
                  className={
                    activeTab === 'details' ? 'active' : ''
                  }
                  onClick={() => setActiveTab('details')}
                >
                  Specifications
                </button>

                <button
                  className={
                    activeTab === '3d' ? 'active' : ''
                  }
                  onClick={() => setActiveTab('3d')}
                >
                  3D showroom
                </button>

                <button
                  className={
                    activeTab === 'seller' ? 'active' : ''
                  }
                  onClick={() => setActiveTab('seller')}
                >
                  Contact seller
                </button>

              </div>

              {/* 3D showroom */}
              {activeTab === '3d' && (
                <ThreeDShowroom car={selectedCar} />
              )}

              {/* Vehicle specifications */}
              {activeTab === 'details' && (
                <>
                  <div className="spec-grid">

                    {[
                      ['Year', selectedCar.year],

                      [
                        'Mileage',
                        `${number(selectedCar.mileage).toLocaleString('en-KE')} km`,
                      ],

                      ['Fuel', selectedCar.fuel],

                      ['Transmission', selectedCar.transmission],

                      [
                        'Engine',
                        selectedCar.engine_cc
                          ? `${selectedCar.engine_cc} cc`
                          : 'Not provided',
                      ],

                      [
                        'Horsepower',
                        selectedCar.horsepower
                          ? `${selectedCar.horsepower} hp`
                          : 'Not provided',
                      ],

                      [
                        'Fuel economy',
                        selectedCar.fuel_economy_kml
                          ? `${selectedCar.fuel_economy_kml} km/l`
                          : 'Not provided',
                      ],

                      [
                        'Body type',
                        selectedCar.body_type || 'Not provided',
                      ],

                      [
                        'Seats',
                        selectedCar.seats || 'Not provided',
                      ],

                      [
                        'Drivetrain',
                        selectedCar.drivetrain || 'Not provided',
                      ],

                      [
                        'Colour',
                        selectedCar.color || 'Not provided',
                      ],

                      [
                        'Condition',
                        selectedCar.condition || 'Used',
                      ],

                    ].map(([label, value]) => (
                      <div key={label}>
                        <small>{label}</small>

                        <strong>
                          {value || 'Not provided'}
                        </strong>
                      </div>
                    ))}

                  </div>

                  <p className="modal-description">
                    {selectedCar.description ||
                      'Contact the seller for more information about this vehicle.'}
                  </p>

                  {/* Similar vehicles */}
                  {similarCars.length > 0 && (
                    <div className="similar-cars">

                      <h3>Similar vehicles</h3>

                      {similarCars.map((car) => (
                        <button
                          key={car.id}
                          onClick={() => {
                            setSelectedCar(car)
                            setPhotoView('Front')
                          }}
                        >

                          <img src={car.image} alt="" />

                          <span>
                            {car.brand} {car.model}

                            <small>
                              {formatPrice(car.price)}
                            </small>
                          </span>

                        </button>
                      ))}

                    </div>
                  )}
                </>
              )}

              {/* Seller contact section */}
              {activeTab === 'seller' && (
                <>
                  <h3>Send an inquiry</h3>

                  <form
                    className="inquiry-form"
                    onSubmit={submitInquiry}
                  >

                    <input
                      value={inquiryName}
                      onChange={(e) =>
                        setInquiryName(e.target.value)
                      }
                      placeholder="Your full name"
                      required
                    />

                    <input
                      type="tel"
                      value={inquiryPhone}
                      onChange={(e) =>
                        setInquiryPhone(e.target.value)
                      }
                      placeholder="Your phone number"
                      required
                    />

                    <input
                      type="email"
                      value={inquiryEmail}
                      onChange={(e) =>
                        setInquiryEmail(e.target.value)
                      }
                      placeholder="Your email (optional)"
                    />

                    <textarea
                      value={inquiryMessage}
                      onChange={(e) =>
                        setInquiryMessage(e.target.value)
                      }
                      placeholder="Your message about this vehicle…"
                      required
                    />

                    <button
                      className="primary-action"
                      type="submit"
                      disabled={sendingInquiry}
                    >
                      {sendingInquiry
                        ? 'Sending…'
                        : 'Send inquiry'}
                    </button>

                  </form>

                  {inquiryStatus && (
                    <p className="inquiry-status">
                      {inquiryStatus}
                    </p>
                  )}

                  <button
                    type="button"
                    className="whatsapp-button"
                    onClick={() => contactSeller(selectedCar)}
                  >
                    Contact seller on WhatsApp
                  </button>

                </>
              )}

            </div>
          </div>
        </div>
      )}

      {/* ------------------------------------------------
          18. VEHICLE COMPARISON MODAL
      ------------------------------------------------ */}

      {showCompare && (
        <div
          className="modal-backdrop"
          onClick={() => setShowCompare(false)}
        >

          <div
            className="compare-modal"
            onClick={(e) => e.stopPropagation()}
          >

            <button
              className="modal-close"
              onClick={() => setShowCompare(false)}
            >
              ×
            </button>

            <span className="eyebrow">
              SIDE-BY-SIDE
            </span>

            <h2>Compare vehicles</h2>

            <div className="comparison-table-wrap">

              <table className="comparison-table">

                <thead>
                  <tr>
                    <th>Specification</th>

                    {compareCars.map((car) => (
                      <th key={car.id}>
                        {car.brand} {car.model}
                        <small>{car.year}</small>
                      </th>
                    ))}
                  </tr>
                </thead>

                <tbody>

                  {[
                    ['Price', (c) => formatPrice(c.price)],
                    ['Year', (c) => c.year],

                    [
                      'Mileage',
                      (c) =>
                        `${number(c.mileage).toLocaleString('en-KE')} km`,
                    ],

                    ['Fuel', (c) => c.fuel],
                    ['Transmission', (c) => c.transmission],

                    [
                      'Engine',
                      (c) =>
                        c.engine_cc
                          ? `${c.engine_cc} cc`
                          : 'Not provided',
                    ],

                    [
                      'Horsepower',
                      (c) =>
                        c.horsepower
                          ? `${c.horsepower} hp`
                          : 'Not provided',
                    ],

                    [
                      'Fuel economy',
                      (c) =>
                        c.fuel_economy_kml
                          ? `${c.fuel_economy_kml} km/l`
                          : 'Not provided',
                    ],

                    ['Body type', (c) => c.body_type],
                    ['Seats', (c) => c.seats],
                    ['Location', (c) => c.location],

                  ].map(([label, getValue]) => (
                    <tr key={label}>
                      <td>{label}</td>

                      {compareCars.map((car) => (
                        <td key={car.id}>
                          {getValue(car) || 'Not provided'}
                        </td>
                      ))}
                    </tr>
                  ))}

                </tbody>
              </table>

            </div>

            <button
              className="primary-action"
              onClick={() => {
                setCompareCars([])
                setShowCompare(false)
              }}
            >
              Clear comparison
            </button>

          </div>
        </div>
      )}

    </div>
  )
}
