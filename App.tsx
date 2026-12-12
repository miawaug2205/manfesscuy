import { FormEvent, useEffect, useMemo, useState } from 'react'
import { ArrowUpRight, Check, Heart, LockKeyhole, LogOut, MessageCircle, Send, ShieldCheck, Sparkles, X } from 'lucide-react'
import { isConfigured, Manfess, supabase } from './supabase'

const categories = ['Semua', 'Love', 'Confession', 'Friendship', 'Random']
const sendCategories = categories.slice(1)

function timeAgo(date: string) {
  const diff = Math.max(0, Date.now() - new Date(date).getTime())
  const minutes = Math.floor(diff / 60000)
  if (minutes < 1) return 'baru saja'
  if (minutes < 60) return `${minutes} menit lalu`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours} jam lalu`
  const days = Math.floor(hours / 24)
  return `${days} hari lalu`
}

export default function App() {
  const [items, setItems] = useState<Manfess[]>([])
  const [category, setCategory] = useState('Semua')
  const [message, setMessage] = useState('')
  const [sendCategory, setSendCategory] = useState('Confession')
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState('')
  const [adminOpen, setAdminOpen] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [session, setSession] = useState<any>(null)
  const [pending, setPending] = useState<Manfess[]>([])
  const [adminTab, setAdminTab] = useState<'pending' | 'published'>('pending')
  const [loadingFeed, setLoadingFeed] = useState(true)
  const [honeypot, setHoneypot] = useState('')

  const filtered = useMemo(() => category === 'Semua' ? items : items.filter(x => x.category === category), [items, category])

  async function loadFeed() {
    if (!supabase) { setLoadingFeed(false); return }
    setLoadingFeed(true)
    const { data, error } = await supabase.from('manfess').select('id,message,category,created_at')
      .eq('status', 'approved').order('created_at', { ascending: false }).limit(80)
    if (!error && data) setItems(data as Manfess[])
    setLoadingFeed(false)
  }

  async function loadAdmin() {
    if (!supabase || !session) return
    const { data, error } = await supabase.from('manfess').select('id,message,category,created_at')
      .eq('status', adminTab === 'pending' ? 'pending' : 'approved')
      .order('created_at', { ascending: false }).limit(100)
    if (!error && data) setPending(data as Manfess[])
  }

    
useEffect(() => {
    loadFeed()

    const client = supabase
    if (!client) return

    client.auth.getSession().then(({ data }) => setSession(data.session))

    const { data: listener } = client.auth.onAuthStateChange(
      (_event, next) => setSession(next)
    )

    const channel = client.channel('public-manfess')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'manfess' },
        () => loadFeed()
      )
      .subscribe()

    return () => {
      listener.subscription.unsubscribe()
      client.removeChannel(channel)
    }
  }, [])

  useEffect(() => {
    loadAdmin()
  }, [session, adminTab])

  async function submit(event: FormEvent) {
    event.preventDefault()
    setNotice('')
    if (honeypot) { setNotice('Pesan gagal dikirim.'); return }
    if (!supabase) { setNotice('Website belum terhubung ke database. Ikuti panduan setup di README.'); return }
    const clean = message.trim()
    if (clean.length < 5) { setNotice('Pesan minimal 5 karakter.'); return }
    if (clean.length > 1000) { setNotice('Pesan maksimal 1.000 karakter.'); return }
    setBusy(true)
    const { error } = await supabase.from('manfess').insert({ message: clean, category: sendCategory })
    setBusy(false)
    if (error) setNotice('Pesan belum berhasil dikirim. Coba beberapa saat lagi.')
    else { setMessage(''); setNotice('Pesan terkirim. Terima kasih sudah berbagi.'); }
  }

  async function login(event: FormEvent) {
    event.preventDefault()
    if (!supabase) return
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) setNotice('Login gagal. Periksa email dan password admin.')
    else { setNotice(''); setPassword('') }
  }

async function moderate(id: string, status: 'approved' | 'rejected') {
  if (!supabase) return

  const { data, error } = await supabase
    .from('manfess')
    .update({ status })
    .eq('id', id)
    .select('id, status')

  if (error) {
    console.error('Moderation error:', error)
    alert('Approval failed: ' + error.message)
    return
  }

  if (!data || data.length === 0) {
    alert('No message was updated. Check your Supabase UPDATE policies.')
    return
  }

  setPending(old => old.filter(x => x.id !== id))

  await loadFeed()
  await loadAdmin()

  alert('Message successfully ' + status + '!')
}

  async function remove(id: string) {
    if (!supabase || !confirm('Hapus pesan ini secara permanen?')) return
    const { error } = await supabase.from('manfess').delete().eq('id', id)
    if (!error) { setPending(old => old.filter(x => x.id !== id)); loadFeed() }
  }

  async function logout() {
    await supabase?.auth.signOut()
    setPending([])
  }

  return <main className="page">
    <header className="topbar">
      <a className="brand" href="#"><span className="brand-mark">m.</span> manfess<span className="dot">.</span></a>
      <nav><a href="#feed">Explore</a><a href="#send">Send a message</a><button className="admin-link" onClick={() => { setAdminOpen(true); setNotice('') }}><LockKeyhole size={15}/> Admin</button></nav>
    </header>

    <section className="hero">
      <div className="eyebrow"><span className="live-dot"/> ANONYMOUS MESSAGE SPACE</div>
      <h1>Some words are<br/><em>better left unnamed.</em></h1>
      <p>A little corner of the internet to let it out.<br className="desktop"/> No names, no profiles. Just honest words.</p>
      <a className="hero-cta" href="#send">Send your manfess <ArrowUpRight size={16}/></a>
      <div className="hero-note"><ShieldCheck size={14}/> No account needed to send</div>
    </section>

    <section className="compose-section" id="send">
      <div className="section-heading"><div><span className="eyebrow">01 / GET IT OFF YOUR CHEST</span><h2>Write it. Release it.</h2></div><span className="step">YOUR SPACE, YOUR WORDS</span></div>
      <form className="compose-card" onSubmit={submit}>
        <div className="compose-top"><span><Sparkles size={15}/> NEW ANONYMOUS MESSAGE</span><span className="anon-pill"><span/> ANONYMOUS</span></div>
        <textarea value={message} onChange={e => setMessage(e.target.value)} maxLength={1000} placeholder="Type the words you've been keeping to yourself..." aria-label="Your anonymous message" required />
        <div className="compose-bottom">
          <div className="compose-options"><label htmlFor="category">CATEGORY</label><select id="category" value={sendCategory} onChange={e => setSendCategory(e.target.value)}>{sendCategories.map(c => <option key={c}>{c}</option>)}</select><span className="char-count">{message.length}/1000</span></div>
          <button className="send-btn" disabled={busy || message.trim().length < 5}>{busy ? 'Sending...' : <>Send anonymously <Send size={15}/></>}</button>
        </div>
        <input className="hp" tabIndex={-1} autoComplete="off" value={honeypot} onChange={e => setHoneypot(e.target.value)} aria-hidden="true" />
        {notice && <p className="notice" role="status">{notice}</p>}
      </form>
      <p className="privacy-note"><LockKeyhole size={13}/> Don't include personal information you wouldn't want shared publicly.</p>
    </section>

    <section className="feed-section" id="feed">
      <div className="section-heading"><div><span className="eyebrow">02 / THE COMMUNITY</span><h2>Words from strangers.</h2></div><div className="feed-count"><span className="live-dot"/> PUBLIC FEED</div></div>
      <div className="filters">{categories.map(c => <button key={c} className={category === c ? 'filter active' : 'filter'} onClick={() => setCategory(c)}>{c}</button>)}</div>
      {!isConfigured && <div className="empty-state"><MessageCircle size={22}/><strong>Database connection needed</strong><span>Tambahkan kredensial Supabase di file .env untuk mengaktifkan feed dan pengiriman pesan.</span></div>}
      {isConfigured && loadingFeed && <div className="empty-state">Loading messages...</div>}
      {isConfigured && !loadingFeed && filtered.length === 0 && <div className="empty-state"><MessageCircle size={22}/><strong>It's quiet here. For now.</strong><span>Jadilah orang pertama yang mengirimkan pesan.</span></div>}
      <div className="feed-grid">{filtered.map((item, index) => <article className="message-card" key={item.id}>
        <div className="message-meta"><span className="message-index">#{String(index + 1).padStart(3, '0')}</span><span className="message-category">{item.category}</span></div>
        <p>{item.message}</p>
        <div className="message-footer"><span><span className="anon-avatar">?</span> anonymous</span><time>{timeAgo(item.created_at)}</time></div>
      </article>)}</div>
      <div className="feed-end"><span/> THAT'S ALL FOR NOW <span/></div>
    </section>

    <footer><a className="brand" href="#"><span className="brand-mark">m.</span> manfess<span className="dot">.</span></a><span>Made for the things left unsaid.</span><span>© {new Date().getFullYear()} MANFESS</span></footer>

    {adminOpen && <div className="modal-backdrop" onMouseDown={e => { if (e.target === e.currentTarget) setAdminOpen(false) }}>
      <section className="admin-modal">
        <div className="modal-head"><div><span className="eyebrow">MANFESS CONTROL ROOM</span><h2>Admin dashboard</h2></div><button className="icon-btn" onClick={() => setAdminOpen(false)} aria-label="Close"><X size={19}/></button></div>
        {!session ? <form className="login-form" onSubmit={login}><p>Sign in with your admin account to moderate public messages.</p><label>Email address<input type="email" value={email} onChange={e => setEmail(e.target.value)} required placeholder="admin@example.com"/></label><label>Password<input type="password" value={password} onChange={e => setPassword(e.target.value)} required placeholder="••••••••"/></label><button className="send-btn full" type="submit">Sign in <ArrowUpRight size={15}/></button></form> :
        <><div className="admin-toolbar"><div className="admin-tabs"><button className={adminTab === 'pending' ? 'selected' : ''} onClick={() => setAdminTab('pending')}>Pending</button><button className={adminTab === 'published' ? 'selected' : ''} onClick={() => setAdminTab('published')}>Published</button></div><button className="logout-btn" onClick={logout}><LogOut size={14}/> Sign out</button></div>
        {pending.length === 0 ? <div className="empty-state compact">Nothing to review.</div> : <div className="admin-list">{pending.map(item => <div className="admin-item" key={item.id}><div className="message-meta"><span className="message-category">{item.category}</span><time>{timeAgo(item.created_at)}</time></div><p>{item.message}</p><div className="admin-actions">{adminTab === 'pending' && <button className="approve" onClick={() => moderate(item.id, 'approved')}><Check size={14}/> Approve</button>}{adminTab === 'published' && <button className="reject" onClick={() => moderate(item.id, 'rejected')}><X size={14}/> Unpublish</button>}<button className="reject" onClick={() => remove(item.id)}>Delete</button></div></div>)}</div>}</>}
      </section>
    </div>}
  </main>
}