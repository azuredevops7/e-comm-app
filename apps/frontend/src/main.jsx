import { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Routes, Route, Link, useParams } from 'react-router-dom'
import './index.css'
import { createProductQuery } from './productQuery.js'

const api = async (path, options = {}) => {
  const token = localStorage.getItem('campus-auth-token')
  const response = await fetch(`/api${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {})
    }
  })
  if (!response.ok) throw new Error(`API ${response.status}: ${response.statusText}`)
  if (response.status === 204) return null
  return response.json()
}

const getCartId = () => {
  let id = localStorage.getItem('campus-cart-id')
  if (!id) {
    id = `cart-${globalThis.crypto?.randomUUID?.() || Date.now()}`
    localStorage.setItem('campus-cart-id', id)
  }
  return id
}

const getStoredUser = () => {
  const storedUser = localStorage.getItem('campus-user')
  if (!storedUser) return null
  try {
    return JSON.parse(storedUser)
  } catch (error) {
    console.error('Unable to read saved user profile', error)
    localStorage.removeItem('campus-user')
    return null
  }
}

const productIllustrations = {
  'Canvas Backpack': '🎒',
  'Insulated Water Bottle': '🧴',
  'Classic Notebook Set': '📓',
  'Wireless Mouse': '🖱️',
  'USB-C Hub': '🔌',
  'Desk Lamp': '💡',
  'Ceramic Travel Mug': '☕',
  'Mechanical Pencil Pack': '✏️',
  'Laptop Sleeve 13-inch': '💻',
  'Laptop Sleeve 15-inch': '💻',
  'Bluetooth Headphones': '🎧',
  'Charging Cable USB-C': '🔌',
  'Phone Stand': '📱',
  'Weekly Planner': '📅',
  'Sticky Notes Bundle': '🗒️',
  'Reusable Tote Bag': '🛍️',
  'Wool Blend Beanie': '🧢',
  'Crewneck Sweatshirt': '👕',
  'Cotton T-Shirt': '👕',
  'Desk Organizer': '🗃️',
  'USB Desk Fan': '🌀',
  'Portable SSD 500GB': '💾',
  'Wireless Keyboard': '⌨️',
  'Index Cards': '🗂️',
  'Highlighter Set': '🖍️',
  'Minimalist Wallet': '👛',
  'Lunch Container': '🍱',
  'Cotton Bath Towel': '🧻',
  'Reading Light': '🔦',
  'Sports Water Bottle': '🥤',
  'Canvas Pencil Case': '✏️',
  'Phone Charger 20W': '🔋',
  'Laptop Riser': '💻',
  'Fleece Zip Hoodie': '🧥',
  'Foldable Umbrella': '☂️',
  'Study Timer': '⏱️'
}

const categoryIllustrations = {
  Accessories: '👜',
  Apparel: '👕',
  Electronics: '🔌',
  Home: '🏠',
  Stationery: '📚'
}

function ProductImage({ product, size = 'card' }) {
  const sizeClasses = {
    card: 'h-44 text-6xl',
    detail: 'h-96 text-8xl',
    cart: 'h-14 w-14 shrink-0 rounded-lg text-2xl'
  }
  const illustration = productIllustrations[product.name] || categoryIllustrations[product.category] || '🛍️'
  return <div role="img" aria-label={`${product.name} illustration`} className={`flex items-center justify-center bg-gradient-to-br from-indigo-100 to-amber-100 ${sizeClasses[size]}`}>
    <span aria-hidden="true">{illustration}</span>
  </div>
}

function Layout({ cartCount, user, children }) {
  return <div>
    <header className="sticky top-0 z-10 border-b bg-white/95 backdrop-blur">
      <nav className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
        <Link className="text-xl font-bold text-indigo-700" to="/">Campus Cart</Link>
        <div className="flex gap-5 text-sm">
          <Link to="/products">Shop</Link><Link to="/orders">Orders</Link>
          <Link to="/admin">Admin</Link>
          {user ? <Link className="font-semibold text-indigo-700" to="/profile">{user.name || user.email}</Link> : <Link to="/login">Login</Link>}
          <Link to="/cart">Cart ({cartCount})</Link>
        </div>
      </nav>
    </header>
    {children}
    <footer className="mt-16 border-t py-8 text-center text-sm text-slate-500">Campus Cart · Learning commerce platform</footer>
  </div>
}

function Catalog({ items, search = '' }) {
  const filtered = items.filter(p => p.name.toLowerCase().includes(search.toLowerCase()))
  return <section className="mx-auto max-w-6xl px-6">
    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
      {filtered.map(p => <Link key={p.id} to={`/products/${p.id}`} className="overflow-hidden rounded-2xl border bg-white transition hover:-translate-y-1 hover:shadow-lg">
        <ProductImage product={p} />
        <div className="p-4"><p className="text-xs text-slate-500">{p.category}</p><h3 className="mt-1 font-semibold">{p.name}</h3><p className="mt-2 font-bold">${p.price}</p></div>
      </Link>)}
    </div>
  </section>
}

function Home({ products }) {
  return <main>
    <section className="mx-auto max-w-6xl px-6 py-16">
      <div className="rounded-3xl bg-indigo-700 px-8 py-14 text-white">
        <p className="text-sm uppercase tracking-widest text-indigo-200">New semester edit</p>
        <h1 className="text-4xl font-bold md:text-6xl">Everyday essentials,<br />thoughtfully curated.</h1>
        <Link className="mt-8 inline-block rounded-full bg-white px-6 py-3 font-semibold text-indigo-700" to="/products">Shop collection</Link>
      </div>
    </section>
    <Catalog items={products.slice(0, 4)} />
  </main>
}

function Products() {
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('')
  const [categories, setCategories] = useState([])
  const [result, setResult] = useState({ items: [], page: 1, pages: 1, total: 0 })
  const [page, setPage] = useState(1)
  const [error, setError] = useState('')
  useEffect(() => {
    api('/categories').then(setCategories).catch(e => setError(e.message))
  }, [])
  useEffect(() => {
    const query = createProductQuery({ page, limit: 12, search, category })
    api(`/products?${query}`).then(setResult).catch(e => setError(e.message))
  }, [page, search, category])
  return <main className="mx-auto max-w-6xl px-6 py-10">
    <div className="mb-8 flex items-end justify-between gap-4">
      <div><p className="text-sm text-indigo-600">All products</p><h1 className="text-3xl font-bold">The collection</h1></div>
      <div className="flex gap-3">
        <input aria-label="Search products" className="rounded-xl border px-4 py-3" placeholder="Search..." value={search} onChange={e => { setPage(1); setSearch(e.target.value) }} />
        <select aria-label="Filter by category" className="rounded-xl border px-4 py-3" value={category} onChange={e => { setPage(1); setCategory(e.target.value) }}>
          <option value="">All categories</option>
          {categories.map(value => <option key={value} value={value}>{value}</option>)}
        </select>
      </div>
    </div>
    {error && <p className="mb-4 text-red-600">{error}</p>}
    <Catalog items={result.items} />
    <div className="mt-8 flex items-center justify-between">
      <span className="text-sm text-slate-500">{result.total} products · Page {result.page} of {Math.max(result.pages, 1)}</span>
      <div className="flex gap-2">
        <button disabled={page <= 1} onClick={() => setPage(current => current - 1)} className="rounded-lg border px-4 py-2 disabled:opacity-40">Previous</button>
        <button disabled={page >= result.pages} onClick={() => setPage(current => current + 1)} className="rounded-lg border px-4 py-2 disabled:opacity-40">Next</button>
      </div>
    </div>
  </main>
}

function ProductDetails({ add }) {
  const { id } = useParams()
  const [product, setProduct] = useState(null)
  const [error, setError] = useState('')
  useEffect(() => { api(`/products/${id}`).then(setProduct).catch(e => setError(e.message)) }, [id])
  if (error) return <main className="mx-auto max-w-5xl px-6 py-12 text-red-600">{error}</main>
  if (!product) return <main className="mx-auto max-w-5xl px-6 py-12">Loading product…</main>
  return <main className="mx-auto grid max-w-5xl gap-10 px-6 py-12 md:grid-cols-2">
    <ProductImage product={product} size="detail" />
    <div><p className="text-sm text-indigo-600">{product.category}</p><h1 className="mt-2 text-4xl font-bold">{product.name}</h1>
      <p className="mt-4 text-slate-600">{product.description}</p><p className="mt-6 text-3xl font-bold">${product.price}</p>
      <button onClick={() => add(product)} className="mt-6 rounded-xl bg-indigo-700 px-6 py-3 font-semibold text-white">Add to cart</button>
    </div>
  </main>
}

function Cart({ cart, remove }) {
  const subtotal = cart.reduce((sum, product) => sum + Number(product.price || 0), 0)
  return <main className="mx-auto max-w-3xl px-6 py-12"><h1 className="text-3xl font-bold">Your cart</h1>
    {cart.length ? <>
      <div className="mt-6 divide-y rounded-2xl border bg-white">{cart.map((p, i) => <div key={i} className="flex items-center justify-between gap-4 p-5">
        <div className="flex items-center gap-3"><ProductImage product={p} size="cart" /><span>{p.name}</span></div>
        <div className="flex items-center gap-4"><b>${p.price}</b><button type="button" onClick={() => remove(i)} aria-label={`Remove ${p.name} from cart`} className="rounded-lg border px-3 py-1 text-sm text-red-600 hover:bg-red-50">Remove</button></div>
      </div>)}</div>
      <div className="mt-6 flex justify-between"><b>Subtotal ${subtotal}</b><Link className="rounded-xl bg-indigo-700 px-5 py-3 text-white" to="/checkout">Checkout</Link></div>
    </> : <p className="mt-6 text-slate-500">Your cart is empty.</p>}
  </main>
}

function Checkout({ clear, cart }) {
  const [status, setStatus] = useState('')
  async function submit(e) {
    e.preventDefault()
    if (!localStorage.getItem('campus-auth-token')) {
      setStatus('Please log in before placing an order.')
      return
    }
    if (!cart.length) return setStatus('Your cart is empty.')
    try {
      const order = await api('/orders', { method: 'POST', body: JSON.stringify({ items: cart }) })
      await api(`/carts/${getCartId()}`, { method: 'DELETE' })
      clear()
      setStatus(`Order ${order.id} placed. Payment and confirmation are processing.`)
    } catch (error) { setStatus(error.message) }
  }
  const subtotal = cart.reduce((sum, p) => sum + Number(p.price || 0), 0)
  return <main className="mx-auto max-w-xl px-6 py-12"><h1 className="text-3xl font-bold">Checkout</h1>
    <form onSubmit={submit} className="mt-6 space-y-4">
      <input required className="w-full rounded-xl border p-3" placeholder="Delivery address" />
      <input required type="email" className="w-full rounded-xl border p-3" placeholder="Email" />
      <label className="flex items-start gap-3 rounded-xl border bg-white p-4">
        <input required type="checkbox" className="mt-1" />
        <span><b className="block">Demo payment</b><span className="text-sm text-slate-600">Confirm to simulate payment. No real money will be charged.</span></span>
      </label>
      <button className="w-full rounded-xl bg-indigo-700 p-3 font-semibold text-white">Pay & place order · ${subtotal}</button>
    </form>
    {!localStorage.getItem('campus-auth-token') && <p className="mt-4">Already registered? <Link className="text-indigo-700 underline" to="/login">Log in</Link> before checkout.</p>}
    {status && <p className="mt-4 rounded-xl border p-4">{status}</p>}
  </main>
}

function Orders() {
  const [orders, setOrders] = useState([])
  const [error, setError] = useState('')
  useEffect(() => { api('/orders').then(setOrders).catch(e => setError(e.message)) }, [])
  if (error) return <p className="mt-6 text-red-600">{error}</p>
  return <div className="mt-6 space-y-3">{orders.length ? orders.map(o =>
    <article key={o.id} className="rounded-2xl border bg-white p-6"><b>{o.id}</b><span className="ml-3">${o.total}</span><span className="ml-3 text-slate-500">{o.status}</span></article>
  ) : <p className="rounded-2xl border bg-white p-6 text-slate-500">No orders yet.</p>}</div>
}

function Admin() {
  const [status, setStatus] = useState('')
  const [products, setProducts] = useState([])
  const [editingId, setEditingId] = useState('')
  const formRef = useRef(null)

  async function loadProducts() {
    try {
      const result = await api('/products?limit=100')
      setProducts(result.items || [])
    } catch (error) {
      setStatus(error.message)
    }
  }

  useEffect(() => { loadProducts() }, [])

  async function submit(e) {
    e.preventDefault()
    const formElement = e.currentTarget
    const form = new FormData(formElement)
    try {
      const product = await api(editingId ? `/products/${editingId}` : '/products', {
        method: editingId ? 'PATCH' : 'POST',
        body: JSON.stringify({
        name: form.get('name'), category: form.get('category'), price: Number(form.get('price')),
        stock: Number(form.get('stock') || 0), description: form.get('description')
        })
      })
      setStatus(`${editingId ? 'Updated' : 'Created'} ${product.name}`)
      setEditingId('')
      formElement.reset()
      await loadProducts()
    } catch (error) { setStatus(error.message) }
  }
  async function removeProduct(product) {
    try {
      await api(`/products/${product.id}`, { method: 'DELETE' })
      setStatus(`Deleted ${product.name}`)
      await loadProducts()
    } catch (error) { setStatus(error.message) }
  }
  function editProduct(product) {
    setEditingId(product.id)
    const form = formRef.current
    form.elements.name.value = product.name
    form.elements.category.value = product.category
    form.elements.price.value = product.price
    form.elements.stock.value = product.stock
    form.elements.description.value = product.description
  }

  return <div className="mt-6">
    <form ref={formRef} onSubmit={submit} className="max-w-md space-y-3">
    <input name="name" required className="w-full rounded-xl border p-3" placeholder="Product name" />
    <input name="category" className="w-full rounded-xl border p-3" placeholder="Category" />
    <input name="price" required type="number" step="0.01" className="w-full rounded-xl border p-3" placeholder="Price" />
    <input name="stock" type="number" className="w-full rounded-xl border p-3" placeholder="Stock" />
    <input name="description" className="w-full rounded-xl border p-3" placeholder="Description" />
    <button className="rounded-xl bg-indigo-700 px-5 py-3 text-white">{editingId ? 'Save changes' : 'Create product'}</button>
    {editingId && <button type="button" onClick={() => { setEditingId(''); formRef.current.reset() }} className="ml-2 rounded-xl border px-5 py-3">Cancel</button>}
    </form>
    {status && <p className="mt-4 rounded-lg border p-3">{status}</p>}
    <h2 className="mt-8 text-xl font-semibold">Products</h2>
    <div className="mt-3 divide-y rounded-xl border bg-white">
      {products.map(product => <div key={product.id} className="flex items-center justify-between gap-4 p-4">
        <div><b>{product.name}</b><p className="text-sm text-slate-500">{product.category} · ${product.price} · stock {product.stock}</p></div>
        <div className="flex gap-2">
          <button onClick={() => editProduct(product)} className="rounded border px-3 py-1">Edit</button>
          <button onClick={() => removeProduct(product)} className="rounded border px-3 py-1 text-red-600">Delete</button>
        </div>
      </div>)}
    </div>
  </div>
}

function SimplePage({ title, user, onLogin, onLogout }) {
  const [status, setStatus] = useState('')
  async function submit(e) {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    try {
      if (title === 'Login') {
        const result = await api('/users/login', { method: 'POST', body: JSON.stringify({ email: form.get('email'), password: form.get('password') }) })
        localStorage.setItem('campus-auth-token', result.token)
        localStorage.setItem('campus-user', JSON.stringify(result.user))
        onLogin(result.user)
        setStatus(`Signed in as ${result.user.email}`)
      } else {
        const result = await api('/users/register', { method: 'POST', body: JSON.stringify({
          name: form.get('name'),
          email: form.get('email'),
          password: form.get('password')
        }) })
        setStatus(`Registered ${result.email}`)
      }
    } catch (error) { setStatus(error.message) }
  }
  return <main className="mx-auto max-w-4xl px-6 py-12">
    <h1 className="text-3xl font-bold">{title}</h1>
    {title === 'Login' && <form onSubmit={submit} className="mt-6 max-w-md space-y-3">
      <input name="email" required type="email" className="w-full rounded-xl border p-3" placeholder="Email" />
      <input name="password" required type="password" className="w-full rounded-xl border p-3" placeholder="Password" />
      <button className="rounded-xl bg-indigo-700 px-5 py-3 text-white">Sign in</button>
    </form>}
    {title === 'Login' && <p className="mt-4 text-sm text-slate-600">Don't have an account? <Link className="font-semibold text-indigo-700 underline" to="/register">Create account</Link></p>}
    {title === 'Register' && <form onSubmit={submit} className="mt-6 max-w-md space-y-3">
      <input name="name" required className="w-full rounded-xl border p-3" placeholder="Name" />
      <input name="email" required type="email" className="w-full rounded-xl border p-3" placeholder="Email" />
      <input name="password" required minLength="8" type="password" className="w-full rounded-xl border p-3" placeholder="Password (8+ characters)" />
      <button className="rounded-xl bg-indigo-700 px-5 py-3 text-white">Create account</button>
    </form>}
    {title === 'Profile' && (user ? <section className="mt-6 max-w-md space-y-4 rounded-2xl border bg-white p-6">
      <div><p className="text-sm text-slate-500">Name</p><p className="font-semibold">{user.name || 'Student'}</p></div>
      <div><p className="text-sm text-slate-500">Email</p><p className="font-semibold">{user.email}</p></div>
      <div><p className="text-sm text-slate-500">Account type</p><p className="font-semibold">{user.role}</p></div>
      <button type="button" onClick={onLogout} className="rounded-xl border px-5 py-3 text-red-600">Sign out</button>
    </section> : <p className="mt-6 text-slate-600">Please <Link className="text-indigo-700 underline" to="/login">log in</Link> to view your profile.</p>)}
    {title === 'Order history' && <Orders />}
    {title === 'Admin' && <Admin />}
    {status && <p className="mt-6 rounded-2xl border bg-white p-6">{status}</p>}
  </main>
}

function App() {
  const [cart, setCart] = useState([])
  const [products, setProducts] = useState([])
  const [catalogError, setCatalogError] = useState('')
  const [user, setUser] = useState(getStoredUser)
  useEffect(() => {
    api('/products').then(result => setProducts(result.items || [])).catch(e => setCatalogError(e.message))
    api(`/carts/${getCartId()}`).then(c => setCart(c.items || [])).catch(e => setCatalogError(e.message))
  }, [])
  const add = async product => {
    const next = [...cart, product]
    setCart(next)
    try { await api(`/carts/${getCartId()}`, { method: 'PUT', body: JSON.stringify({ items: next }) }) }
    catch (error) { setCatalogError(error.message) }
  }
  const remove = async index => {
    const next = cart.filter((_, itemIndex) => itemIndex !== index)
    setCart(next)
    try { await api(`/carts/${getCartId()}`, { method: 'PUT', body: JSON.stringify({ items: next }) }) }
    catch (error) { setCatalogError(error.message) }
  }
  const clear = () => setCart([])
  const logout = () => {
    localStorage.removeItem('campus-auth-token')
    localStorage.removeItem('campus-user')
    setUser(null)
  }
  return <BrowserRouter><Layout cartCount={cart.length} user={user}>
    <Routes>
      <Route path="/" element={<Home products={products} />} />
      <Route path="/products" element={<Products />} />
      <Route path="/products/:id" element={<ProductDetails add={add} />} />
      <Route path="/cart" element={<Cart cart={cart} remove={remove} />} />
      <Route path="/checkout" element={<Checkout cart={cart} clear={clear} />} />
      <Route path="/login" element={<SimplePage title="Login" onLogin={setUser} />} />
      <Route path="/register" element={<SimplePage title="Register" />} />
      <Route path="/profile" element={<SimplePage title="Profile" user={user} onLogout={logout} />} />
      <Route path="/orders" element={<SimplePage title="Order history" />} />
      <Route path="/admin" element={<SimplePage title="Admin" />} />
    </Routes>
    {catalogError && <p className="mx-auto max-w-6xl px-6 py-4 text-red-600">{catalogError}</p>}
  </Layout></BrowserRouter>
}

createRoot(document.getElementById('root')).render(<App />)
