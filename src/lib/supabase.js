import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || 'https://xynpqcsolgwtomwzybka.supabase.co'
// Supabase publishable keys are designed for use in public browser applications.
const supabasePublishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || 'sb_publishable_-uwHtk_qHV5noxGlYw9gcQ_C1JoiZDm'

export const isSupabaseConfigured = Boolean(supabaseUrl && supabasePublishableKey)

export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabasePublishableKey, {
      auth: {
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: true
      }
    })
  : null

export async function callRegistrationApi(action, payload = {}) {
  if (!supabase) {
    throw new Error('The registration service is not connected yet. Please try again later.')
  }

  const { data, error } = await supabase.functions.invoke('registration-api', {
    body: { action, ...payload }
  })

  if (error) {
    let message = error.message || 'The request could not be completed.'
    try {
      const response = error.context
      if (response && typeof response.json === 'function') {
        const body = await response.json()
        message = body.error || message
      }
    } catch {
      // Keep the original SDK error message when the response has no JSON body.
    }
    throw new Error(message)
  }

  if (data?.error) {
    throw new Error(data.error)
  }

  return data
}