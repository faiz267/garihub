import { useEffect, useState } from 'react'
import { supabase } from '../Supabase'

export default function Inquiries() {
  const [rows, setRows] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    async function loadInquiries() {
      const { data, error } = await supabase
        .from('inquiries')
        .select('*, cars(model)')
        .order('created_at', { ascending: false })

      if (error) {
        setError(error.message)
      } else {
        setRows(data)
      }
    }

    loadInquiries()
  }, [])

  return (
    <>
      <h2>Inquiries</h2>

      {error && <p role="alert">{error}</p>}

      {rows === null && !error && <p>Loading inquiries...</p>}

      {rows?.length === 0 && <p>No inquiries yet.</p>}

      {rows?.map(r => (
        <div className="box" key={r.id}>
          <b>{r.name}</b>

          <p>
            <a href={`tel:${r.phone}`}>
              {r.phone}
            </a>
          </p>

          <p>
            {r.cars?.model}: {r.message}
          </p>
        </div>
      ))}
    </>
  )
}