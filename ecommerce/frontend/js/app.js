const API = 'http://localhost:5000/api';
let state = {
  user: JSON.parse(localStorage.getItem('user') || 'null'),
  token: localStorage.getItem('token') || '',
  cart: JSON.parse(localStorage.getItem('cart') || '[]'),
  products: [],
  orders: []
};

// ── UTILS ──────────────────────────────────────────────────────────────────
const api = async (path, options = {}) => {
  const res = await fetch(`${API}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(state.token ? { Authorization: `Bearer ${state.token}` } : {}),
      ...options.headers
    },
    body: options.body ? JSON.stringify(options.body) : undefined
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || 'Request failed');
  return data;
};

const toast = (msg) => {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.classList.add('show');
  setTimeout(() => el.classList.remove('show'), 3000);
};

const showPage = (id) => {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.getElementById(id)?.classList.add('active');
};

const fmt = (n) => '₹' + Number(n).toFixed(2);

// ── NAV ────────────────────────────────────────────────────────────────────
const renderNav = () => {
  const u = state.user;
  document.getElementById('nav-links').innerHTML = u ? `
    <a href="#" onclick="showPage('page-shop')">Shop</a>
    <a href="#" onclick="showPage('page-orders')">My Orders</a>
    ${u.role === 'admin' ? `<a href="#" onclick="loadAdmin(); showPage('page-admin')">Admin</a>` : ''}
    <button onclick="logout()">Logout (${u.name})</button>
    <button class="cart-btn" onclick="openCart()">🛒 Cart (${state.cart.length})</button>
  ` : `
    <a href="#" onclick="showPage('page-auth')">Login</a>
    <button class="cart-btn" onclick="openCart()">🛒 Cart (${state.cart.length})</button>
  `;
};

const logout = () => {
  state.user = null; state.token = '';
  localStorage.removeItem('user'); localStorage.removeItem('token');
  renderNav();
  showPage('page-shop');
  toast('Logged out');
};

// ── AUTH ───────────────────────────────────────────────────────────────────
let isLogin = true;

const toggleAuth = () => {
  isLogin = !isLogin;
  document.getElementById('auth-title').textContent = isLogin ? 'Welcome back' : 'Create account';
  document.getElementById('auth-subtitle').textContent = isLogin ? 'Sign in to your account' : 'Join our store today';
  document.getElementById('auth-btn').textContent = isLogin ? 'Sign In' : 'Register';
  document.getElementById('auth-toggle-text').innerHTML = isLogin
    ? `Don't have an account? <span onclick="toggleAuth()">Register</span>`
    : `Already have an account? <span onclick="toggleAuth()">Sign In</span>`;
  document.getElementById('auth-name').style.display = isLogin ? 'none' : 'block';
  document.getElementById('auth-role').style.display = isLogin ? 'none' : 'block';
};

const submitAuth = async () => {
  const email = document.getElementById('auth-email').value;
  const password = document.getElementById('auth-password').value;
  const name = document.getElementById('auth-name-input').value;
  const role = document.getElementById('auth-role-input').value;
  try {
    const data = await api(isLogin ? '/auth/login' : '/auth/register', {
      method: 'POST',
      body: isLogin ? { email, password } : { name, email, password, role }
    });
    state.user = data; state.token = data.token;
    localStorage.setItem('user', JSON.stringify(data));
    localStorage.setItem('token', data.token);
    renderNav();
    showPage('page-shop');
    loadProducts();
    toast(`Welcome, ${data.name}!`);
  } catch (err) {
    toast(err.message);
  }
};

// ── PRODUCTS ───────────────────────────────────────────────────────────────
const loadProducts = async () => {
  try {
    const search = document.getElementById('search-input')?.value || '';
    const category = document.getElementById('category-filter')?.value || '';
    let q = '';
    if (search) q += `?search=${search}`;
    if (category) q += `${q ? '&' : '?'}category=${category}`;
    state.products = await api(`/products${q}`);
    renderProducts();
  } catch (err) { toast(err.message); }
};

const renderProducts = () => {
  const grid = document.getElementById('product-grid');
  if (!state.products.length) {
    grid.innerHTML = `<div class="empty-state" style="grid-column:1/-1"><div class="icon">🛍️</div><p>No products found</p></div>`;
    return;
  }
  grid.innerHTML = state.products.map(p => `
    <div class="product-card">
      <div class="product-img">${p.image ? `<img src="${p.image}" style="width:100%;height:100%;object-fit:cover">` : getCategoryEmoji(p.category)}</div>
      <div class="product-info">
        <div class="product-name">${p.name}</div>
        <div class="product-cat">${p.category}</div>
        <div class="product-price">${fmt(p.price)}</div>
        <div class="product-stock">${p.stock > 0 ? `${p.stock} in stock` : '<span style="color:var(--danger)">Out of stock</span>'}</div>
        <button class="btn btn-primary" style="width:100%" ${p.stock === 0 ? 'disabled' : ''} onclick="addToCart('${p._id}','${p.name}',${p.price})">Add to Cart</button>
      </div>
    </div>
  `).join('');
};

const getCategoryEmoji = (cat) => {
  const map = { Electronics: '💻', Clothing: '👕', Food: '🍎', Books: '📚', Sports: '⚽', Home: '🏠', Beauty: '💄', Toys: '🧸' };
  return map[cat] || '📦';
};

// ── CART ───────────────────────────────────────────────────────────────────
const addToCart = (id, name, price) => {
  const existing = state.cart.find(i => i.id === id);
  if (existing) existing.qty++;
  else state.cart.push({ id, name, price, qty: 1 });
  localStorage.setItem('cart', JSON.stringify(state.cart));
  renderNav();
  renderCart();
  toast(`${name} added to cart`);
};

const removeFromCart = (id) => {
  state.cart = state.cart.filter(i => i.id !== id);
  localStorage.setItem('cart', JSON.stringify(state.cart));
  renderNav();
  renderCart();
};

const renderCart = () => {
  const items = document.getElementById('cart-items');
  if (!state.cart.length) {
    items.innerHTML = '<div class="empty-state"><div class="icon">🛒</div><p>Your cart is empty</p></div>';
    document.getElementById('cart-total-amt').textContent = fmt(0);
    return;
  }
  items.innerHTML = state.cart.map(i => `
    <div class="cart-item">
      <div>
        <div class="cart-item-name">${i.name}</div>
        <div class="cart-item-price">${fmt(i.price)} × ${i.qty}</div>
      </div>
      <div style="display:flex;align-items:center;gap:0.5rem">
        <span style="font-weight:600">${fmt(i.price * i.qty)}</span>
        <button class="btn btn-danger btn-sm" onclick="removeFromCart('${i.id}')">✕</button>
      </div>
    </div>
  `).join('');
  const total = state.cart.reduce((s, i) => s + i.price * i.qty, 0);
  document.getElementById('cart-total-amt').textContent = fmt(total);
};

const openCart = () => {
  renderCart();
  document.getElementById('cart-sidebar').classList.add('open');
  document.getElementById('cart-overlay').classList.add('open');
};

const closeCart = () => {
  document.getElementById('cart-sidebar').classList.remove('open');
  document.getElementById('cart-overlay').classList.remove('open');
};

const openCheckout = () => {
  if (!state.cart.length) return toast('Your cart is empty');
  if (!state.user) { closeCart(); showPage('page-auth'); return toast('Please login to checkout'); }
  closeCart();
  document.getElementById('checkout-modal').classList.add('open');
};

const submitCheckout = async () => {
  const street = document.getElementById('addr-street').value;
  const city = document.getElementById('addr-city').value;
  const state_val = document.getElementById('addr-state').value;
  const zip = document.getElementById('addr-zip').value;
  if (!street || !city || !state_val || !zip) return toast('Please fill all address fields');
  try {
    await api('/orders', {
      method: 'POST',
      body: {
        items: state.cart.map(i => ({ productId: i.id, quantity: i.qty })),
        shippingAddress: { street, city, state: state_val, zip }
      }
    });
    state.cart = [];
    localStorage.setItem('cart', JSON.stringify([]));
    renderNav();
    document.getElementById('checkout-modal').classList.remove('open');
    toast('Order placed successfully! 🎉');
    showPage('page-orders');
    loadOrders();
  } catch (err) { toast(err.message); }
};

// ── ORDERS ─────────────────────────────────────────────────────────────────
const loadOrders = async () => {
  if (!state.user) return;
  try {
    state.orders = await api('/orders/my');
    renderOrders();
  } catch (err) { toast(err.message); }
};

const renderOrders = () => {
  const cont = document.getElementById('orders-list');
  if (!state.orders.length) {
    cont.innerHTML = '<div class="empty-state"><div class="icon">📦</div><p>No orders yet</p></div>';
    return;
  }
  cont.innerHTML = state.orders.map(o => `
    <div class="card" style="margin-bottom:1rem">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:0.8rem">
        <div>
          <div style="font-weight:600;font-size:0.9rem">Order #${o._id.slice(-8).toUpperCase()}</div>
          <div style="color:var(--muted);font-size:0.8rem">${new Date(o.createdAt).toLocaleDateString()}</div>
        </div>
        <div style="text-align:right">
          <span class="badge badge-${o.status}">${o.status}</span>
          <div style="font-weight:700;color:var(--accent);margin-top:0.3rem">${fmt(o.totalAmount)}</div>
        </div>
      </div>
      <div style="font-size:0.83rem;color:var(--muted)">
        ${o.items.map(i => `${i.name} × ${i.quantity}`).join(', ')}
      </div>
    </div>
  `).join('');
};

// ── ADMIN ──────────────────────────────────────────────────────────────────
const loadAdmin = async () => {
  try {
    const [products, orders] = await Promise.all([api('/products'), api('/orders')]);
    state.products = products;
    const revenue = orders.reduce((s, o) => s + o.totalAmount, 0);
    document.getElementById('stat-products').textContent = products.length;
    document.getElementById('stat-orders').textContent = orders.length;
    document.getElementById('stat-revenue').textContent = fmt(revenue);
    document.getElementById('stat-pending').textContent = orders.filter(o => o.status === 'pending').length;
    renderAdminProducts(products);
    renderAdminOrders(orders);
  } catch (err) { toast(err.message); }
};

const renderAdminProducts = (products) => {
  document.getElementById('admin-products-table').innerHTML = products.length ? products.map(p => `
    <tr>
      <td>${p.name}</td>
      <td>${p.category}</td>
      <td>${fmt(p.price)}</td>
      <td>${p.stock}</td>
      <td>
        <button class="btn btn-ghost btn-sm" onclick="openEditProduct('${p._id}')">Edit</button>
        <button class="btn btn-danger btn-sm" onclick="deleteProduct('${p._id}')">Delete</button>
      </td>
    </tr>
  `).join('') : '<tr><td colspan="5" style="text-align:center;color:var(--muted)">No products</td></tr>';
};

const renderAdminOrders = (orders) => {
  document.getElementById('admin-orders-table').innerHTML = orders.length ? orders.map(o => `
    <tr>
      <td>#${o._id.slice(-8).toUpperCase()}</td>
      <td>${o.user?.name || 'N/A'}</td>
      <td>${fmt(o.totalAmount)}</td>
      <td><span class="badge badge-${o.status}">${o.status}</span></td>
      <td>
        <select onchange="updateOrderStatus('${o._id}', this.value)" style="background:var(--surface2);border:1px solid var(--border);color:var(--text);padding:0.3rem;border-radius:4px;font-size:0.8rem">
          ${['pending','processing','shipped','delivered','cancelled'].map(s => `<option value="${s}" ${o.status===s?'selected':''}>${s}</option>`).join('')}
        </select>
      </td>
    </tr>
  `).join('') : '<tr><td colspan="5" style="text-align:center;color:var(--muted)">No orders</td></tr>';
};

let editingProductId = null;

const openAddProduct = () => {
  editingProductId = null;
  document.getElementById('product-modal-title').textContent = 'Add Product';
  document.getElementById('product-form').reset();
  document.getElementById('product-modal').classList.add('open');
};

const openEditProduct = async (id) => {
  editingProductId = id;
  const p = state.products.find(x => x._id === id);
  if (!p) return;
  document.getElementById('product-modal-title').textContent = 'Edit Product';
  document.getElementById('p-name').value = p.name;
  document.getElementById('p-desc').value = p.description;
  document.getElementById('p-price').value = p.price;
  document.getElementById('p-category').value = p.category;
  document.getElementById('p-stock').value = p.stock;
  document.getElementById('p-image').value = p.image || '';
  document.getElementById('product-modal').classList.add('open');
};

const submitProduct = async () => {
  const body = {
    name: document.getElementById('p-name').value,
    description: document.getElementById('p-desc').value,
    price: parseFloat(document.getElementById('p-price').value),
    category: document.getElementById('p-category').value,
    stock: parseInt(document.getElementById('p-stock').value),
    image: document.getElementById('p-image').value
  };
  if (!body.name || !body.price || !body.category) return toast('Fill required fields');
  try {
    if (editingProductId) await api(`/products/${editingProductId}`, { method: 'PUT', body });
    else await api('/products', { method: 'POST', body });
    document.getElementById('product-modal').classList.remove('open');
    toast(editingProductId ? 'Product updated' : 'Product added');
    loadAdmin();
  } catch (err) { toast(err.message); }
};

const deleteProduct = async (id) => {
  if (!confirm('Delete this product?')) return;
  try {
    await api(`/products/${id}`, { method: 'DELETE' });
    toast('Product deleted');
    loadAdmin();
  } catch (err) { toast(err.message); }
};

const updateOrderStatus = async (id, status) => {
  try {
    await api(`/orders/${id}/status`, { method: 'PUT', body: { status } });
    toast('Order status updated');
  } catch (err) { toast(err.message); }
};

// ── INIT ───────────────────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  renderNav();
  loadProducts();
  if (state.user) loadOrders();
});
