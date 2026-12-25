import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY

const configured =
  url?.startsWith('https://') &&
  key &&
  !key.includes('YOUR_')

export const supabase = createClient(
  configured ? url : 'https://placeholder.supabase.co',
  configured ? key : 'placeholder-anon-key'
)