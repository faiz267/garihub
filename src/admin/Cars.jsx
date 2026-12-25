import { useEffect, useState } from 'react'
import { supabase } from '../supabase'

export default function Cars() {
  const [cars, setCars] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    async function loadCars() {
      const { data, error } = await supabase
        .from('cars')
        .select('*')
        .order('created_at', { ascending: false })

      if (error) {
        setError(error.message)
      } else {
        setCars(data || [])
      }

      setLoading(false)
    }

    loadCars()
  }, [])

  return (
    <>
      <h2>Manage Cars</h2>

      {loading && <p>Loading cars...</p>}

      {error && <p role="alert">{error}</p>}

      {!loading && !error && cars.length === 0 && (
        <p>No cars have been added yet.</p>
      )}

      {cars.map(car => (
        <div className="box" key={car.id}>
          <h3>{car.brand} {car.model}</h3>
          <p>KES {Number(car.price).toLocaleString('en-KE')}</p>
        </div>
      ))}
    </>
  )
}