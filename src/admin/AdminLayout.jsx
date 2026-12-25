import { useEffect, useState } from 'react'
import { NavLink, Outlet } from 'react-router-dom'
import {
  LayoutDashboard,
  Car,
  Mail,
  LogOut
} from 'lucide-react'
import { supabase } from '../supabase'

export default function AdminLayout() {
  const [session, setSession] = useState()
  const [role, setRole] = useState()
  const [msg, setMsg] = useState('')

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session)
    })

    const { data } = supabase.auth.onAuthStateChange(
      (_event, session) => setSession(session)
    )

    return () => data.subscription.unsubscribe()
  }, [])

  const id = session?.user.id

  useEffect(() => {
    setRole(undefined)

    if (id) {
      supabase
        .from('profiles')
        .select('role')
        .eq('id', id)
        .single()
        .then(({ data }) => {
          setRole(data?.role || 'none')
        })
    }
  }, [id])

  async function login(e) {
    e.preventDefault()

    const f = new FormData(e.target)

    const { error } = await supabase.auth.signInWithPassword({
      email: f.get('email'),
      password: f.get('password')
    })

    setMsg(error ? error.message : '')
  }

  if (session === undefined || (id && !role)) {
    return <p className="box">Loading...</p>
  }

  if (!session) {
    return (
      <form className="box login" onSubmit={login}>
        <h2>GariHub Admin Login</h2>

        <input
          name="email"
          type="email"
          placeholder="Email"
          required
        />

        <input
          name="password"
          type="password"
          placeholder="Password"
          required
        />

        <button type="submit">Log in</button>

        <p role="alert">{msg}</p>
      </form>
    )
  }

  const out = (
    <button onClick={() => supabase.auth.signOut()}>
      <LogOut size={16} /> Log out
    </button>
  )

  if (role !== 'admin') {
    return (
      <div className="box login">
        <p>This account is not an administrator.</p>
        {out}
      </div>
    )
  }

  return (
    <div className="admin">
      <aside>
        <b>GariHub Admin</b>

        <NavLink to="/admin" end>
          <LayoutDashboard size={18} /> Dashboard
        </NavLink>

        <NavLink to="/admin/cars">
          <Car size={18} /> Cars
        </NavLink>

        <NavLink to="/admin/inquiries">
          <Mail size={18} /> Inquiries
        </NavLink>

        {out}
      </aside>

      <main className="page">
        <Outlet />
      </main>
    </div>
  )
}