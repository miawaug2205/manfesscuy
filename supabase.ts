import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

export const isConfigured = Boolean(url && anonKey)
export const supabase = isConfigured ? createClient(url!, anonKey!) : null

export type Manfess = {
  id: string
  message: string
  category: string
  created_at: string
}