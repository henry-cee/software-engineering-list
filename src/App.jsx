import { useEffect, useMemo, useState } from 'react'
import { Link, Navigate, Route, Routes, useSearchParams } from 'react-router-dom'
import {
  ArrowRight,
  BadgeCheck,
  Check,
  CheckCircle2,
  Code2,
  Copy,
  Download,
  FileSpreadsheet,
  FileText,
  Fingerprint,
  GraduationCap,
  KeyRound,
  LockKeyhole,
  LogOut,
  RefreshCw,
  Search,
  ShieldCheck,
  Sparkles,
  UserRoundPlus,
  Users,
  X
} from 'lucide-react'
import { jsPDF } from 'jspdf'
import { callRegistrationApi, isSupabaseConfigured, supabase } from './lib/supabase'

function BrandMark({ large = false }) {
  return (
    <span className={large ? 'brand-mark brand-mark-large' : 'brand-mark'} aria-hidden="true">
      <Code2 size={large ? 36 : 23} strokeWidth={2.3} />
      <span className="brand-mark-dot" />
    </span>
  )
}

function SplashScreen() {
  return (
    <main className="splash-screen">
      <div className="splash-orbit splash-orbit-one" />
      <div className="splash-orbit splash-orbit-two" />
      <div className="splash-content">
        <BrandMark large />
        <p className="splash-kicker">STUDENT REGISTRATION PORTAL</p>
        <h1>SOFTWARE<br /><span>ENGINEERING</span></h1>
        <div className="splash-rule"><span /></div>
      </div>
      <p className="splash-credit">made by Gozie</p>
    </main>
  )
}

function SplashGate({ children }) {
  const [visible, setVisible] = useState(true)

  useEffect(() => {
    const timer = window.setTimeout(() => setVisible(false), 1150)
    return () => window.clearTimeout(timer)
  }, [])

  return visible ? <SplashScreen /> : children
}

function Field({ label, hint, children }) {
  return (
    <label className="field">
      <span className="field-label">{label}</span>
      {children}
      {hint && <span className="field-hint">{hint}</span>}
    </label>
  )
}

function Notice({ tone = 'info', children, onClose }) {
  const Icon = tone === 'success' ? CheckCircle2 : tone === 'error' ? X : Sparkles
  return (
    <div className={'notice notice-' + tone} role="status">
      <Icon size={18} />
      <div>{children}</div>
      {onClose && <button className="notice-close" onClick={onClose} aria-label="Dismiss message"><X size={16} /></button>}
    </div>
  )
}

function PageFooter() {
  return <footer className="page-footer"><span>SOFTWARE ENGINEERING</span><span>made by Gozie</span></footer>
}

function StudentHome() {
  const [name, setName] = useState('')
  const [matricNumber, setMatricNumber] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [result, setResult] = useState(null)
  const [copied, setCopied] = useState(false)

  async function submit(event) {
    event.preventDefault()
    setError('')
    setBusy(true)
    try {
      const response = await callRegistrationApi('student_submit', {
        fullName: name,
        matricNumber
      })
      setResult(response)
      sessionStorage.setItem('se-registration-edit-code', response.editCode)
    } catch (err) {
      setError(err.message || 'We could not submit your registration.')
    } finally {
      setBusy(false)
    }
  }

  async function copyCode() {
    try {
      await navigator.clipboard.writeText(result.editCode)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1800)
    } catch {
      setCopied(false)
    }
  }

  return (
    <div className="site-shell">
      <header className="topbar">
        <Link to="/" className="brand-lockup">
          <BrandMark />
          <span><strong>SOFTWARE ENGINEERING</strong><small>STUDENT PORTAL</small></span>
        </Link>
        <span className="topbar-status"><span className="status-dot" /> REGISTRATION PORTAL</span>
      </header>

      <main className="home-layout">
        <section className="intro-panel">
          <div className="eyebrow"><span className="eyebrow-line" /> CLASS DIRECTORY <span className="eyebrow-year">· 2026</span></div>
          <h1>Your name.<br /><span>Your place.</span></h1>
          <p className="intro-copy">A simple place for Software Engineering students to register their details and keep them up to date.</p>
          <div className="intro-points">
            <div><span className="point-icon"><Fingerprint size={17} /></span><span><strong>One record per matric number</strong><small>Update your details whenever they change.</small></span></div>
            <div><span className="point-icon"><LockKeyhole size={17} /></span><span><strong>Your details stay yours</strong><small>Your private edit code protects your record.</small></span></div>
          </div>
          <div className="intro-watermark">SE<span>.</span></div>
        </section>

        <section className="form-panel">
          {!result ? (
            <>
              <div className="form-heading">
                <div className="form-icon"><GraduationCap size={22} /></div>
                <div><p className="section-kicker">GET STARTED</p><h2>Student registration</h2></div>
              </div>
              <p className="form-description">Enter your details exactly as you want them to appear in the class list.</p>
              {error && <Notice tone="error">{error}</Notice>}
              {!isSupabaseConfigured && <Notice tone="info">The page design is ready. The registration database still needs to be connected.</Notice>}
              <form onSubmit={submit} className="registration-form">
                <Field label="Full name" hint="Use your official name">
                  <input
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    placeholder="e.g. Ada Okafor"
                    autoComplete="name"
                    maxLength={120}
                    required
                    disabled={busy}
                  />
                </Field>
                <Field label="Matriculation number" hint="Type NONE if you do not have one">
                  <input
                    value={matricNumber}
                    onChange={(event) => setMatricNumber(event.target.value)}
                    placeholder="e.g. SE/2026/001 or NONE"
                    autoComplete="off"
                    maxLength={40}
                    required
                    disabled={busy}
                  />
                </Field>
                <button className="primary-button" type="submit" disabled={busy || !isSupabaseConfigured}>
                  {busy ? <><span className="button-spinner" /> Sending registration...</> : <>Submit registration <ArrowRight size={18} /></>}
                </button>
              </form>
              <div className="privacy-note"><ShieldCheck size={17} /><span>Your information is only available to authorised administrators. You can access your own record with your private edit code.</span></div>
            </>
          ) : (
            <div className="success-view">
              <div className="success-emblem"><BadgeCheck size={34} /></div>
              <p className="section-kicker">REGISTRATION RECEIVED</p>
              <h2>You're on the list.</h2>
              <p className="form-description">Your details have been submitted successfully. Keep this private edit code safe so you can update your record later.</p>
              <div className="submitted-card">
                <span>REGISTERED NAME</span><strong>{result.record?.fullName || name.trim()}</strong>
                <span>MATRICULATION NUMBER</span><strong>{result.record?.matricNumber || matricNumber.trim().toUpperCase()}</strong>
              </div>
              <div className="code-label"><KeyRound size={16} /> YOUR PRIVATE EDIT CODE</div>
              <div className="code-box"><code>{result.editCode.match(/.{1,6}/g)?.join('-') || result.editCode}</code><button onClick={copyCode} aria-label="Copy edit code"><Copy size={18} /></button></div>
              <p className="code-warning">Save this code now. It is shown only once and is needed to edit your registration.</p>
              {copied && <Notice tone="success">Edit code copied.</Notice>}
              <Link to="/student/edit" className="primary-button link-button">Continue to edit page <ArrowRight size={18} /></Link>
              <button className="text-button" onClick={() => { setResult(null); setName(''); setMatricNumber('') }}>Register another student</button>
            </div>
          )}
        </section>
      </main>

      <section className="bottom-strip">
        <span><span className="strip-number">01</span> Enter your details</span>
        <span className="strip-separator" />
        <span><span className="strip-number">02</span> Submit once</span>
        <span className="strip-separator" />
        <span><span className="strip-number">03</span> Keep your edit code</span>
      </section>
      <PageFooter />
    </div>
  )
}

function StudentEdit() {
  const [params] = useSearchParams()
  const [editCode, setEditCode] = useState(() => sessionStorage.getItem('se-registration-edit-code') || '')
  const [record, setRecord] = useState(null)
  const [name, setName] = useState('')
  const [matricNumber, setMatricNumber] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  useEffect(() => {
    const codeFromUrl = params.get('code')
    if (codeFromUrl) setEditCode(codeFromUrl)
  }, [params])

  async function loadRecord(event) {
    event?.preventDefault()
    setBusy(true)
    setError('')
    setNotice('')
    try {
      const response = await callRegistrationApi('student_read', { editCode })
      setRecord(response.record)
      setName(response.record.fullName)
      setMatricNumber(response.record.matricNumber)
      sessionStorage.setItem('se-registration-edit-code', editCode)
    } catch (err) {
      setRecord(null)
      setError(err.message || 'That edit code was not recognised.')
    } finally {
      setBusy(false)
    }
  }

  async function saveRecord(event) {
    event.preventDefault()
    setBusy(true)
    setError('')
    setNotice('')
    try {
      const response = await callRegistrationApi('student_update', {
        editCode,
        fullName: name,
        matricNumber
      })
      setRecord(response.record)
      setName(response.record.fullName)
      setMatricNumber(response.record.matricNumber)
      setNotice('Your details have been updated and resubmitted successfully.')
    } catch (err) {
      setError(err.message || 'Your changes could not be saved.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="site-shell">
      <header className="topbar">
        <Link to="/" className="brand-lockup"><BrandMark /><span><strong>SOFTWARE ENGINEERING</strong><small>STUDENT PORTAL</small></span></Link>
        <Link to="/" className="back-link">Back to registration <ArrowRight size={15} /></Link>
      </header>
      <main className="edit-layout">
        <div className="edit-intro">
          <div className="eyebrow"><span className="eyebrow-line" /> PERSONAL RECORD</div>
          <h1>Keep your<br /><span>details current.</span></h1>
          <p>Your edit code is the key to your registration. Enter it to securely retrieve your own record.</p>
          <div className="secure-stamp"><ShieldCheck size={20} /><span><strong>Private access</strong><small>Only the matching code can open this record.</small></span></div>
        </div>
        <section className="form-panel edit-card">
          {!record ? (
            <>
              <div className="form-heading"><div className="form-icon"><KeyRound size={21} /></div><div><p className="section-kicker">RETURNING STUDENT</p><h2>Open your record</h2></div></div>
              <p className="form-description">Use the private edit code you received after registration.</p>
              {error && <Notice tone="error">{error}</Notice>}
              <form onSubmit={loadRecord} className="registration-form">
                <Field label="Private edit code" hint="You can paste the code with or without hyphens">
                  <input value={editCode} onChange={(event) => setEditCode(event.target.value.toUpperCase())} placeholder="XXXXXX-XXXXXX-XXXXXX-XXXXXX" autoComplete="off" required disabled={busy} />
                </Field>
                <button className="primary-button" type="submit" disabled={busy || !isSupabaseConfigured}>{busy ? <><span className="button-spinner" /> Checking code...</> : <>Open my record <ArrowRight size={18} /></>}</button>
              </form>
            </>
          ) : (
            <>
              <div className="form-heading"><div className="form-icon success-form-icon"><Check size={21} /></div><div><p className="section-kicker">YOUR RECORD</p><h2>Edit your details</h2></div></div>
              {error && <Notice tone="error">{error}</Notice>}
              {notice && <Notice tone="success">{notice}</Notice>}
              <form onSubmit={saveRecord} className="registration-form">
                <Field label="Full name" hint="Use your official name">
                  <input value={name} onChange={(event) => setName(event.target.value)} maxLength={120} required disabled={busy} />
                </Field>
                <Field label="Matriculation number" hint="Enter NONE if you do not have one">
                  <input value={matricNumber} onChange={(event) => setMatricNumber(event.target.value)} maxLength={40} required disabled={busy} />
                </Field>
                <button className="primary-button" type="submit" disabled={busy}>{busy ? <><span className="button-spinner" /> Resubmitting...</> : <>Save &amp; resubmit <RefreshCw size={17} /></>}</button>
              </form>
              <button className="text-button" onClick={() => { setRecord(null); setNotice('') }}>Use a different edit code</button>
            </>
          )}
        </section>
      </main>
      <PageFooter />
    </div>
  )
}

function csvSafe(value) {
  const text = String(value ?? '')
  const protectedText = /^[\s]*[=+\-@]/.test(text) ? "'" + text : text
  return '"' + protectedText.replace(/"/g, '""') + '"'
}

function downloadCsv(records) {
  const rows = [
    ['S/N', 'Full name', 'Matriculation number', 'Registered at', 'Last updated'],
    ...records.map((item, index) => [
      index + 1,
      item.full_name,
      item.matric_number,
      new Date(item.created_at).toLocaleString('en-NG'),
      new Date(item.updated_at).toLocaleString('en-NG')
    ])
  ]
  const csv = '\uFEFF' + rows.map((row) => row.map(csvSafe).join(',')).join('\r\n')
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = 'software-engineering-students.csv'
  anchor.click()
  URL.revokeObjectURL(url)
}

function downloadPdf(records) {
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' })
  const pageWidth = doc.internal.pageSize.getWidth()
  doc.setFillColor(16, 25, 35)
  doc.rect(0, 0, pageWidth, 30, 'F')
  doc.setTextColor(255, 255, 255)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(16)
  doc.text('SOFTWARE ENGINEERING', 14, 13)
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(8)
  doc.text('STUDENT REGISTRATION LIST', 14, 21)
  doc.setTextColor(35, 45, 56)
  doc.setFontSize(9)
  doc.text('Total records: ' + records.length, 14, 39)
  doc.text('Generated: ' + new Date().toLocaleString('en-NG'), pageWidth - 14, 39, { align: 'right' })
  const startY = 47
  const pageHeight = doc.internal.pageSize.getHeight()
  const rowHeight = 8
  let y = startY
  doc.setFillColor(231, 237, 241)
  doc.rect(14, y, pageWidth - 28, rowHeight, 'F')
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(8)
  doc.text('S/N', 17, y + 5.2)
  doc.text('FULL NAME', 34, y + 5.2)
  doc.text('MATRICULATION NUMBER', 142, y + 5.2)
  doc.text('DATE REGISTERED', 222, y + 5.2)
  y += rowHeight
  doc.setFont('helvetica', 'normal')
  records.forEach((item, index) => {
    if (y > pageHeight - 16) {
      doc.addPage()
      y = 18
    }
    if (index % 2 === 0) {
      doc.setFillColor(248, 250, 251)
      doc.rect(14, y, pageWidth - 28, rowHeight, 'F')
    }
    doc.setTextColor(36, 46, 57)
    doc.text(String(index + 1), 17, y + 5.2)
    doc.text(doc.splitTextToSize(item.full_name || '', 100)[0] || '', 34, y + 5.2)
    doc.text(doc.splitTextToSize(item.matric_number || '', 70)[0] || '', 142, y + 5.2)
    doc.text(new Date(item.created_at).toLocaleDateString('en-NG'), 222, y + 5.2)
    y += rowHeight
  })
  doc.save('software-engineering-students.pdf')
}

function AdminLogin({ onSignedIn }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [bootstrapEnabled, setBootstrapEnabled] = useState(false)
  const [bootstrapCode, setBootstrapCode] = useState('')
  const [ownerEmail, setOwnerEmail] = useState('')
  const [ownerPassword, setOwnerPassword] = useState('')
  const [setupBusy, setSetupBusy] = useState(false)
  const [setupError, setSetupError] = useState('')
  const [setupMessage, setSetupMessage] = useState('')

  useEffect(() => {
    let active = true
    callRegistrationApi('bootstrap_status')
      .then((response) => {
        if (active) setBootstrapEnabled(Boolean(response.enabled))
      })
      .catch(() => {
        if (active) setBootstrapEnabled(false)
      })
    return () => { active = false }
  }, [])

  async function login(event) {
    event.preventDefault()
    setBusy(true)
    setError('')
    try {
      const { error: signInError } = await supabase.auth.signInWithPassword({ email, password })
      if (signInError) throw signInError
      await onSignedIn()
    } catch (err) {
      setError(err.message || 'Sign-in failed. Check your details and administrator access.')
      if (supabase) await supabase.auth.signOut()
    } finally {
      setBusy(false)
    }
  }

  async function setupOwner(event) {
    event.preventDefault()
    setSetupBusy(true)
    setSetupError('')
    setSetupMessage('')
    try {
      const response = await callRegistrationApi('bootstrap_owner', {
        bootstrapCode,
        email: ownerEmail.trim(),
        password: ownerPassword
      })
      setSetupMessage(response.message || 'Owner account created. Sign in below.')
      setBootstrapEnabled(false)
      setEmail(ownerEmail.trim())
      setPassword('')
      setBootstrapCode('')
      setOwnerPassword('')
    } catch (err) {
      setSetupError(err.message || 'The owner account could not be created.')
    } finally {
      setSetupBusy(false)
    }
  }

  return (
    <section className="admin-login-card">
      <div className="admin-login-emblem"><LockKeyhole size={25} /></div>
      <p className="section-kicker">RESTRICTED WORKSPACE</p>
      <h2>Welcome back.</h2>
      <p className="form-description">Sign in with your approved administrator account to open the control room.</p>
      {error && <Notice tone="error">{error}</Notice>}
      {setupMessage && <Notice tone="success">{setupMessage}</Notice>}
      <form onSubmit={login} className="registration-form">
        <Field label="Administrator email"><input type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="name@example.com" autoComplete="username" required disabled={busy} /></Field>
        <Field label="Password"><input type="password" value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Enter your password" autoComplete="current-password" required disabled={busy} /></Field>
        <button className="primary-button" type="submit" disabled={busy || !isSupabaseConfigured}>{busy ? <><span className="button-spinner" /> Signing in...</> : <>Enter control room <ArrowRight size={18} /></>}</button>
      </form>
      {bootstrapEnabled && (
        <div className="owner-bootstrap">
          <div className="section-icon"><KeyRound size={18} /></div>
          <p className="section-kicker">FIRST-TIME OWNER SETUP</p>
          <h3>Create the control-room owner</h3>
          <p className="form-description">This one-time setup is available only until the first owner account is created. Keep the private setup code confidential.</p>
          {setupError && <Notice tone="error">{setupError}</Notice>}
          <form onSubmit={setupOwner} className="registration-form">
            <Field label="One-time setup code"><input value={bootstrapCode} onChange={(event) => setBootstrapCode(event.target.value.toUpperCase())} autoComplete="off" spellCheck="false" placeholder="Enter your private setup code" required disabled={setupBusy} /></Field>
            <Field label="Owner email"><input type="email" value={ownerEmail} onChange={(event) => setOwnerEmail(event.target.value)} placeholder="owner@example.com" autoComplete="email" required disabled={setupBusy} /></Field>
            <Field label="Create password"><input type="password" value={ownerPassword} onChange={(event) => setOwnerPassword(event.target.value)} placeholder="At least 12 characters" minLength={12} autoComplete="new-password" required disabled={setupBusy} /></Field>
            <button className="primary-button" type="submit" disabled={setupBusy}>{setupBusy ? <><span className="button-spinner" /> Creating owner...</> : <>Create owner account <ArrowRight size={18} /></>}</button>
          </form>
        </div>
      )}
      {!isSupabaseConfigured && <Notice tone="info">Administrator sign-in will be enabled after the database connection is configured.</Notice>}
      <div className="login-security"><ShieldCheck size={16} /> Access is checked securely on the server.</div>
    </section>
  )
}
function AdminDashboard({ session }) {
  const [records, setRecords] = useState([])
  const [admins, setAdmins] = useState([])
  const [role, setRole] = useState('admin')
  const [search, setSearch] = useState('')
  const [inviteEmail, setInviteEmail] = useState('')
  const [busy, setBusy] = useState(true)
  const [inviteBusy, setInviteBusy] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [truncated, setTruncated] = useState(false)

  async function reload() {
    setBusy(true)
    setError('')
    try {
      const [recordData, adminData] = await Promise.all([
        callRegistrationApi('admin_records'),
        callRegistrationApi('admin_list_members')
      ])
      setRecords(recordData.records || [])
      setTruncated(Boolean(recordData.truncated))
      setRole(recordData.role || 'admin')
      setAdmins(adminData.members || [])
    } catch (err) {
      setError(err.message || 'Could not load the dashboard.')
    } finally {
      setBusy(false)
    }
  }

  useEffect(() => { reload() }, [])

  const filteredRecords = useMemo(() => {
    const term = search.trim().toLowerCase()
    if (!term) return records
    return records.filter((record) =>
      record.full_name.toLowerCase().includes(term) ||
      record.matric_number.toLowerCase().includes(term)
    )
  }, [records, search])

  const noMatricCount = useMemo(() => records.filter((item) => item.matric_number === 'NONE').length, [records])

  async function inviteAdmin(event) {
    event.preventDefault()
    setInviteBusy(true)
    setError('')
    setMessage('')
    try {
      const response = await callRegistrationApi('admin_invite', { email: inviteEmail.trim() })
      setMessage(response.message || 'Administrator invitation sent.')
      setInviteEmail('')
      await reload()
    } catch (err) {
      setError(err.message || 'Could not invite this administrator.')
    } finally {
      setInviteBusy(false)
    }
  }

  async function removeAdmin(userId) {
    if (!window.confirm('Remove administrator access for this account?')) return
    setError('')
    setMessage('')
    try {
      await callRegistrationApi('admin_remove', { userId })
      setMessage('Administrator access removed.')
      await reload()
    } catch (err) {
      setError(err.message || 'Could not remove administrator.')
    }
  }

  return (
    <div className="admin-dashboard">
      <header className="admin-topbar">
        <Link to="/control-room" className="brand-lockup"><BrandMark /><span><strong>SE CONTROL ROOM</strong><small>ADMINISTRATOR WORKSPACE</small></span></Link>
        <div className="admin-user"><span className="admin-avatar">{session.user.email?.slice(0, 1).toUpperCase()}</span><span className="admin-email">{session.user.email}</span><button className="icon-button" title="Sign out" onClick={() => supabase.auth.signOut()}><LogOut size={17} /></button></div>
      </header>

      <main className="dashboard-main">
        <div className="dashboard-heading">
          <div><div className="eyebrow"><span className="eyebrow-line" /> ADMINISTRATOR VIEW</div><h1>The class, <span>in one place.</span></h1><p>Registration records and administrator access, kept together securely.</p></div>
          <span className="secure-pill"><ShieldCheck size={15} /> AUTHENTICATED · {role.toUpperCase()}</span>
        </div>

        {error && <Notice tone="error">{error}</Notice>}
        {message && <Notice tone="success" onClose={() => setMessage('')}>{message}</Notice>}

        <section className="stats-grid">
          <div className="stat-card stat-card-primary"><div className="stat-icon"><Users size={20} /></div><span>TOTAL REGISTRATIONS</span><strong>{busy ? '—' : records.length.toLocaleString('en-NG')}</strong><small>Student records currently saved</small></div>
          <div className="stat-card"><div className="stat-icon"><Fingerprint size={20} /></div><span>UNIQUE MATRIC NUMBERS</span><strong>{busy ? '—' : (records.length - noMatricCount).toLocaleString('en-NG')}</strong><small>Verified as one record per number</small></div>
          <div className="stat-card"><div className="stat-icon"><GraduationCap size={20} /></div><span>WITHOUT MATRIC NUMBER</span><strong>{busy ? '—' : noMatricCount.toLocaleString('en-NG')}</strong><small>Students who entered NONE</small></div>
        </section>

        <section className="records-panel">
          <div className="panel-heading">
            <div><p className="section-kicker">REGISTRATION DATABASE</p><h2>Student directory <span className="count-chip">{records.length}</span></h2><p>Only authorised administrators can see this information.</p></div>
            <div className="export-actions">
              <button className="secondary-button" disabled={busy || records.length === 0} onClick={() => downloadCsv(records)}><FileSpreadsheet size={17} /> Export CSV</button>
              <button className="secondary-button secondary-button-dark" disabled={busy || records.length === 0} onClick={() => downloadPdf(records)}><FileText size={17} /> Export PDF</button>
            </div>
          </div>
          <div className="table-toolbar">
            <div className="search-box"><Search size={17} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search name or matric number..." /></div>
            <button className="refresh-button" onClick={reload} disabled={busy}><RefreshCw size={16} className={busy ? 'spin' : ''} /> Refresh</button>
          </div>
          {truncated && <Notice tone="info">This view shows the first 10,000 records. Ask for a paginated export if your list grows beyond that.</Notice>}
          <div className="table-wrap">
            <table className="records-table">
              <thead><tr><th>NO.</th><th>FULL NAME</th><th>MATRICULATION NUMBER</th><th>DATE SUBMITTED</th></tr></thead>
              <tbody>
                {busy ? <tr><td colSpan="4" className="table-empty">Loading student records...</td></tr> :
                  filteredRecords.length === 0 ? <tr><td colSpan="4" className="table-empty">{search ? 'No matching student found.' : 'No registrations have been submitted yet.'}</td></tr> :
                    filteredRecords.map((item, index) => (
                      <tr key={item.id}><td className="row-number">{index + 1}</td><td className="student-name">{item.full_name}</td><td><span className={item.matric_number === 'NONE' ? 'matric-none' : 'matric-value'}>{item.matric_number}</span></td><td className="date-value">{new Date(item.created_at).toLocaleDateString('en-NG', { day: '2-digit', month: 'short', year: 'numeric' })}</td></tr>
                    ))}
              </tbody>
            </table>
          </div>
          <div className="table-foot"><span>Showing {filteredRecords.length.toLocaleString('en-NG')} of {records.length.toLocaleString('en-NG')} records</span><span>DATA PROTECTED BY SERVER-SIDE ACCESS RULES</span></div>
        </section>

        <section className="admin-management">
          <div className="admin-management-copy"><div className="section-icon"><ShieldCheck size={19} /></div><p className="section-kicker">TEAM ACCESS</p><h2>Administrators</h2><p>Invite other approved people to manage the student list. They receive an email invitation to set up their own account.</p></div>
          <div className="admin-management-content">
            <form onSubmit={inviteAdmin} className="invite-form">
              <Field label="Invite by email"><input type="email" value={inviteEmail} onChange={(event) => setInviteEmail(event.target.value)} placeholder="administrator@example.com" required disabled={inviteBusy} /></Field>
              <button className="primary-button invite-button" type="submit" disabled={inviteBusy}>{inviteBusy ? 'Sending...' : <><UserRoundPlus size={17} /> Invite administrator</>}</button>
            </form>
            <div className="admin-list">
              {admins.map((admin) => (
                <div className="admin-list-item" key={admin.user_id}>
                  <span className="admin-list-avatar">{(admin.email || '?').slice(0, 1).toUpperCase()}</span>
                  <span className="admin-list-details"><strong>{admin.email}</strong><small>{admin.role}</small></span>
                  {role === 'owner' && admin.role !== 'owner' && <button className="remove-admin-button" onClick={() => removeAdmin(admin.user_id)} title="Remove administrator access"><X size={16} /></button>}
                </div>
              ))}
              {admins.length === 0 && <p className="admin-list-empty">No administrator accounts were returned.</p>}
            </div>
          </div>
        </section>
      </main>
      <PageFooter />
    </div>
  )
}

function ControlRoom() {
  const [session, setSession] = useState(null)

  useEffect(() => {
    if (!supabase) return undefined
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, nextSession) => setSession(nextSession))
    return () => subscription.unsubscribe()
  }, [])

  if (!isSupabaseConfigured) {
    return (
      <div className="control-shell">
        <header className="topbar"><Link to="/" className="brand-lockup"><BrandMark /><span><strong>SE CONTROL ROOM</strong><small>ADMINISTRATOR WORKSPACE</small></span></Link></header>
        <main className="control-centered"><AdminLogin onSignedIn={async () => {}} /><p className="control-note">The control-room address is public. Student records remain locked until a verified administrator signs in.</p></main>
        <PageFooter />
      </div>
    )
  }

  return (
    <div className="control-shell">
      {!session ? (
        <>
          <header className="topbar"><Link to="/" className="brand-lockup"><BrandMark /><span><strong>SE CONTROL ROOM</strong><small>ADMINISTRATOR WORKSPACE</small></span></Link></header>
          <main className="control-centered"><AdminLogin onSignedIn={async () => {}} /><p className="control-note">The control-room address is public. Student records remain locked until a verified administrator signs in.</p></main>
          <PageFooter />
        </>
      ) : (
        <AdminDashboard session={session} />
      )}
    </div>
  )
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<SplashGate><StudentHome /></SplashGate>} />
      <Route path="/student/edit" element={<SplashGate><StudentEdit /></SplashGate>} />
      <Route path="/control-room" element={<SplashGate><ControlRoom /></SplashGate>} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}