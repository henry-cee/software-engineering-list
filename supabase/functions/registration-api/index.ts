import { createClient } from 'npm:@supabase/supabase-js@2.120.0'

const SUPABASE_URL = Deno.env.get('SUPABASE_URL') ?? ''
const SUPABASE_SECRET_KEY = Deno.env.get('SUPABASE_SECRET_KEY') ?? Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
const SITE_URL = (Deno.env.get('SITE_URL') ?? 'https://henry-cee.github.io/software-engineering-list').replace(/\/$/, '')

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Content-Type': 'application/json; charset=utf-8'
}

const BROWSER_KEY_PATTERN = /^[a-f0-9]{64}$/i

const db = SUPABASE_URL && SUPABASE_SECRET_KEY
  ? createClient(SUPABASE_URL, SUPABASE_SECRET_KEY, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
        detectSessionInUrl: false
      }
    })
  : null

function respond(status: number, payload: Record<string, unknown>) {
  return new Response(JSON.stringify(payload), { status, headers: corsHeaders })
}

function cleanName(value: unknown) {
  if (typeof value !== 'string') throw new Error('Enter your full name.')
  const name = value.trim().replace(/\s+/g, ' ')
  if (name.length < 2 || name.length > 120) throw new Error('Your name must be between 2 and 120 characters.')
  if (/[<>\u0000-\u001F]/.test(name)) throw new Error('Please remove unsupported characters from your name.')
  return name
}

function cleanMatric(value: unknown) {
  if (typeof value !== 'string') throw new Error('Enter your matriculation number or type NONE.')
  const matric = value.trim().toUpperCase()
  if (matric.length < 2 || matric.length > 40) throw new Error('Your matriculation number must be between 2 and 40 characters. Type NONE if you do not have one.')
  if (matric !== 'NONE' && !/^[A-Z0-9/.-]+$/.test(matric)) {
    throw new Error('Use letters, numbers, slashes, dots or hyphens in your matriculation number.')
  }
  return matric
}

function matricKey(matric: string) {
  return matric === 'NONE' ? null : matric.replace(/\s+/g, '')
}

function normalizeBrowserKey(value: unknown) {
  if (typeof value !== 'string' || !BROWSER_KEY_PATTERN.test(value)) {
    throw new Error('This browser session is invalid. Reload the page and try again.')
  }
  return value.toLowerCase()
}

async function hashBrowserKey(browserKey: string) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(browserKey))
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('')
}

function getBearerToken(request: Request) {
  const header = request.headers.get('Authorization') ?? ''
  const match = header.match(/^Bearer\s+(.+)$/i)
  return match?.[1] ?? ''
}

async function requireAdmin(request: Request) {
  if (!db) throw new Error('The server database is not configured.')
  const token = getBearerToken(request)
  if (!token) return { error: 'Sign in with an approved administrator account.', status: 401 as const }

  const { data, error } = await db.auth.getUser(token)
  if (error || !data.user) return { error: 'Your administrator session is invalid. Sign in again.', status: 401 as const }

  const { data: member, error: memberError } = await db
    .from('admin_members')
    .select('email, role')
    .eq('user_id', data.user.id)
    .maybeSingle()

  if (memberError || !member) return { error: 'This account has not been approved as an administrator.', status: 403 as const }
  return { user: data.user, member }
}

async function studentSubmit(body: Record<string, unknown>) {
  const fullName = cleanName(body.fullName)
  const matricNumber = cleanMatric(body.matricNumber)
  const browserKey = normalizeBrowserKey(body.browserKey)
  const browserKeyHash = await hashBrowserKey(browserKey)

  const { data, error } = await db!
    .from('registrations')
    .insert({
      full_name: fullName,
      matric_number: matricNumber,
      matric_key: matricKey(matricNumber),
      browser_key_hash: browserKeyHash
    })
    .select('id, full_name, matric_number')
    .single()

  if (error?.code === '23505') {
    const { data: browserRecord } = await db!
      .from('registrations')
      .select('id')
      .eq('browser_key_hash', browserKeyHash)
      .maybeSingle()

    if (browserRecord) {
      throw new Error('This browser already has a registration. Open your existing registration to edit it.')
    }
    throw new Error('That matriculation number is already registered. Return to the browser where it was first submitted, or ask an administrator for help.')
  }
  if (error) throw new Error('Your registration could not be saved. Please try again.')

  return {
    ok: true,
    record: {
      id: data.id,
      fullName: data.full_name,
      matricNumber: data.matric_number
    }
  }
}

async function studentRead(body: Record<string, unknown>) {
  const browserKey = normalizeBrowserKey(body.browserKey)
  const browserKeyHash = await hashBrowserKey(browserKey)

  let { data, error } = await db!
    .from('registrations')
    .select('id, full_name, matric_number')
    .eq('browser_key_hash', browserKeyHash)
    .maybeSingle()

  if (error) throw new Error('Your registration could not be retrieved. Please try again.')

  // One-time compatibility for a browser that registered before browser linking existed.
  // Only claim automatically when exactly one unlinked legacy record is present.
  if (!data && body.claimLegacy === true) {
    const { data: legacyRecords, error: legacyError } = await db!
      .from('registrations')
      .select('id, full_name, matric_number')
      .is('browser_key_hash', null)
      .order('created_at', { ascending: true })
      .limit(2)

    if (legacyError) throw new Error('Your earlier registration could not be linked. Please contact an administrator.')

    if (legacyRecords?.length === 1) {
      const { data: claimed, error: claimError } = await db!
        .from('registrations')
        .update({ browser_key_hash: browserKeyHash })
        .eq('id', legacyRecords[0].id)
        .is('browser_key_hash', null)
        .select('id, full_name, matric_number')
        .maybeSingle()

      if (claimError) throw new Error('Your earlier registration could not be linked. Please try again.')
      data = claimed
    } else if ((legacyRecords?.length ?? 0) > 1) {
      throw new Error('This browser has an older registration, but several older records exist. An administrator must connect the correct record once.')
    }
  }

  if (!data) throw new Error('No registration is linked to this browser. Open the browser where you registered, or start a new registration on this browser.')
  return { ok: true, record: { id: data.id, fullName: data.full_name, matricNumber: data.matric_number } }
}

async function studentUpdate(body: Record<string, unknown>) {
  const browserKey = normalizeBrowserKey(body.browserKey)
  const browserKeyHash = await hashBrowserKey(browserKey)
  const fullName = cleanName(body.fullName)
  const matricNumber = cleanMatric(body.matricNumber)

  const { data, error } = await db!
    .from('registrations')
    .update({
      full_name: fullName,
      matric_number: matricNumber,
      matric_key: matricKey(matricNumber),
      updated_at: new Date().toISOString()
    })
    .eq('browser_key_hash', browserKeyHash)
    .select('id, full_name, matric_number')
    .maybeSingle()

  if (error?.code === '23505') {
    throw new Error('That matriculation number belongs to another registration. Check it and try again.')
  }
  if (error) throw new Error('Your changes could not be saved. Please try again.')
  if (!data) throw new Error('This browser is not linked to a registration. Open the browser where you first registered.')
  return { ok: true, record: { id: data.id, fullName: data.full_name, matricNumber: data.matric_number } }
}

async function adminRecords() {
  const { data, error, count } = await db!
    .from('registrations')
    .select('id, full_name, matric_number, created_at, updated_at', { count: 'exact' })
    .order('created_at', { ascending: true })
    .range(0, 9999)

  if (error) throw new Error('The student list could not be loaded.')
  return {
    ok: true,
    records: data ?? [],
    total: count ?? data?.length ?? 0,
    truncated: (count ?? 0) > 10000,
    role: 'public'
  }
}


async function adminUpdateRegistration(body: Record<string, unknown>) {
  const id = typeof body.id === 'string' ? body.id.trim() : ''
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id)) {
    throw new Error('Choose a valid student record.')
  }
  const fullName = cleanName(body.fullName)
  const matricNumber = cleanMatric(body.matricNumber)
  const { data, error } = await db!
    .from('registrations')
    .update({
      full_name: fullName,
      matric_number: matricNumber,
      matric_key: matricKey(matricNumber),
      updated_at: new Date().toISOString()
    })
    .eq('id', id)
    .select('id, full_name, matric_number, created_at, updated_at')
    .maybeSingle()

  if (error?.code === '23505') {
    throw new Error('That matriculation number is already assigned to another registration.')
  }
  if (error) throw new Error('The student record could not be updated.')
  if (!data) throw new Error('That student record no longer exists.')
  return { ok: true, record: data }
}

async function adminDeleteRegistration(body: Record<string, unknown>) {
  const id = typeof body.id === 'string' ? body.id.trim() : ''
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id)) {
    throw new Error('Choose a valid student record.')
  }
  const { data, error } = await db!
    .from('registrations')
    .delete()
    .eq('id', id)
    .select('id')
    .maybeSingle()

  if (error) throw new Error('The student record could not be deleted.')
  if (!data) throw new Error('That student record no longer exists.')
  return { ok: true, deletedId: id }
}

async function adminMembers() {
  const { data, error } = await db!
    .from('admin_members')
    .select('user_id, email, role, created_at')
    .order('created_at', { ascending: true })
  if (error) throw new Error('The administrator list could not be loaded.')
  return { ok: true, members: data ?? [] }
}

async function inviteAdmin(body: Record<string, unknown>) {
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : ''
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) {
    throw new Error('Enter a valid administrator email address.')
  }
  if (!SITE_URL) throw new Error('Set the SITE_URL server setting before sending invitations.')

  const { data, error } = await db!.auth.admin.inviteUserByEmail(email, {
    redirectTo: SITE_URL + '/control-room'
  })
  if (error || !data.user) {
    throw new Error(error?.message || 'The administrator invitation could not be created.')
  }

  const { error: insertError } = await db!.from('admin_members').upsert({
    user_id: data.user.id,
    email,
    role: 'admin'
  }, { onConflict: 'user_id' })

  if (insertError) throw new Error('The invitation was created, but administrator access could not be saved. Contact the project owner.')
  return { ok: true, message: 'Invitation sent to ' + email + '.' }
}

async function removeAdmin(body: Record<string, unknown>, currentUserId: string) {
  const userId = typeof body.userId === 'string' ? body.userId : ''
  if (!userId) throw new Error('Choose an administrator to remove.')
  if (userId === currentUserId) throw new Error('You cannot remove your own administrator access.')

  const { data: target, error: lookupError } = await db!
    .from('admin_members')
    .select('role')
    .eq('user_id', userId)
    .maybeSingle()

  if (lookupError || !target) throw new Error('That administrator could not be found.')
  if (target.role === 'owner') throw new Error('The owner account cannot be removed here.')

  const { error } = await db!.from('admin_members').delete().eq('user_id', userId)
  if (error) throw new Error('Administrator access could not be removed.')
  return { ok: true }
}

Deno.serve(async (request: Request) => {
  if (request.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  if (request.method !== 'POST') return respond(405, { error: 'Use POST for this endpoint.' })
  if (!db) return respond(500, { error: 'The server database is not configured.' })

  try {
    const body = await request.json() as Record<string, unknown>
    const action = typeof body.action === 'string' ? body.action : ''

    if (action === 'bootstrap_status') return respond(200, await bootstrapStatus())
    if (action === 'bootstrap_owner') return respond(200, await bootstrapOwner(body))
    if (action === 'student_submit') return respond(200, await studentSubmit(body))
    if (action === 'student_read') return respond(200, await studentRead(body))
    if (action === 'student_update') return respond(200, await studentUpdate(body))

    // This project is intentionally configured as an open test portal:
    // anyone with the Control Room URL can view and manage test registrations.
    if (action === 'admin_records') return respond(200, await adminRecords())
    if (action === 'admin_update_registration') return respond(200, await adminUpdateRegistration(body))
    if (action === 'admin_delete_registration') return respond(200, await adminDeleteRegistration(body))

    const access = await requireAdmin(request)
    if ('error' in access) return respond(access.status, { error: access.error })

    if (action === 'admin_records') return respond(200, await adminRecords(access.member))
    if (action === 'admin_list_members') return respond(200, await adminMembers())
    if (action === 'admin_invite') return respond(200, await inviteAdmin(body))
    if (action === 'admin_remove') {
      if (access.member.role !== 'owner') return respond(403, { error: 'Only the owner can remove administrator access.' })
      return respond(200, await removeAdmin(body, access.user.id))
    }

    return respond(400, { error: 'Unknown request.' })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Something went wrong.'
    return respond(400, { error: message })
  }
})