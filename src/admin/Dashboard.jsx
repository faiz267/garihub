import { useEffect, useState } from 'react'
import { supabase } from '../Supabase'

export default function Dashboard() {
  const [cars, setCars] = useState(0)
  const [inquiries, setInquiries] = useState(0)
  const [error, setError] = useState('')

  useEffect(() => {
    async function loadStats() {
      const [carResult, inquiryResult] = await Promise.all([
        supabase.from('cars').select('*', { count: 'exact', head: true }),
        supabase.from('inquiries').select('*', { count: 'exact', head: true })
      ])

      if (carResult.error || inquiryResult.error) {
        setError(
          carResult.error?.message || inquiryResult.error?.message
        )
        return
      }

      setCars(carResult.count || 0)
      setInquiries(inquiryResult.count || 0)
    }

    loadStats()
  }, [])

  return (
    <>
      <h2>Dashboard</h2>

      {error && <p role="alert">{error}</p>}

      <div className="two">
        <div className="box">
          <h3>Total Cars</h3>
          <h2>{cars}</h2>
        </div>

        <div className="box">
          <h3>Total Inquiries</h3>
          <h2>{inquiries}</h2>
        </div>
      </div>
    </>
  )
}