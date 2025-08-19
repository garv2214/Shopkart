const API_BASE = 'http://localhost:5001/api';

const els = {
  nav: {
    home: document.getElementById('nav-home'),
    cart: document.getElementById('nav-cart'),
    login: document.getElementById('nav-login')
  },
  userDisplay: document.getElementById('user-display'),
  logoutBtn: document.getElementById('btn-logout'),
  cartCount: document.getElementById('cart-count'),
  sections: {
    home: document.getElementById('section-home'),
    cart: document.getElementById('section-cart'),
    auth: document.getElementById('section-auth')
  },
  // search and suggestions
  search: document.getElementById('search'),
  searchBtn: document.getElementById('btn-search'),
  suggestions: document.getElementById('search-suggestions'),
  // filters & paging
  filterCategory: document.getElementById('filter-category'),
  filterSort: document.getElementById('filter-sort'),
  filterPageSize: document.getElementById('filter-page-size'),
  resultsCount: document.getElementById('results-count'),
  pagination: document.getElementById('pagination'),
  pagePrev: document.getElementById('page-prev'),
  pageNext: document.getElementById('page-next'),
  pageIndicator: document.getElementById('page-indicator'),
  // products
  productsGrid: document.getElementById('products-grid'),
  productsEmpty: document.getElementById('products-empty'),
  // cart
  cartItems: document.getElementById('cart-items'),
  cartEmpty: document.getElementById('cart-empty'),
  cartTotal: document.getElementById('cart-total'),
  checkoutBtn: document.getElementById('btn-checkout'),
  // auth
  tabs: {
    login: document.getElementById('tab-login'),
    signup: document.getElementById('tab-signup')
  },
  forms: {
    login: document.getElementById('form-login'),
    signup: document.getElementById('form-signup')
  },
  inputs: {
    loginEmail: document.getElementById('login-email'),
    loginPassword: document.getElementById('login-password'),
    signupName: document.getElementById('signup-name'),
    signupEmail: document.getElementById('signup-email'),
    signupPassword: document.getElementById('signup-password')
  },
  // modal
  modal: document.getElementById('product-modal'),
  modalImage: document.getElementById('modal-image'),
  modalTitle: document.getElementById('modal-title'),
  modalPrice: document.getElementById('modal-price'),
  modalDesc: document.getElementById('modal-desc'),
  modalAdd: document.getElementById('modal-add'),
  modalThumbs: document.getElementById('modal-thumbs'),
  // toasts
  toasts: document.getElementById('toast-container'),
  // footer
  year: document.getElementById('year')
};

let state = {
  token: localStorage.getItem('token') || null,
  userEmail: localStorage.getItem('userEmail') || null,
  products: [],
  productMap: new Map(),
  categories: ['All'],
  selectedCategory: 'All',
  searchTerm: '',
  sort: 'relevance',
  pageSize: 12,
  currentPage: 1,
  modalProductId: null
};

function setToken(token, email){
  state.token = token;
  state.userEmail = email || state.userEmail;
  if(token){
    localStorage.setItem('token', token);
    if(email) localStorage.setItem('userEmail', email);
  } else {
    localStorage.removeItem('token');
    localStorage.removeItem('userEmail');
  }
  updateAuthUI();
}

function updateAuthUI(){
  const loggedIn = Boolean(state.token);
  els.userDisplay.textContent = loggedIn ? (state.userEmail || 'Logged in') : '';
  els.logoutBtn.style.display = loggedIn ? 'inline-flex' : 'none';
  els.nav.login.style.display = loggedIn ? 'none' : 'inline-flex';
}

function showSection(name){
  for(const [key, el] of Object.entries(els.sections)){
    el.hidden = key !== name;
  }
  for(const el of document.querySelectorAll('.navlink')) el.classList.remove('active');
  if(name === 'home') els.nav.home.classList.add('active');
  if(name === 'cart') els.nav.cart.classList.add('active');
  if(name === 'auth') els.nav.login.classList.add('active');
}

function showToast(message, type='ok'){
  const t = document.createElement('div');
  t.className = `toast ${type}`;
  t.textContent = message;
  els.toasts.appendChild(t);
  setTimeout(() => { t.remove(); }, 3000);
}

async function fetchJSON(path, options={}){
  const headers = Object.assign({'Content-Type':'application/json'}, options.headers||{});
  if(state.token) headers['Authorization'] = `Bearer ${state.token}`;
  const res = await fetch(`${API_BASE}${path}`, Object.assign({}, options, { headers }));
  if(!res.ok){
    let msg = 'Request failed';
    try { const data = await res.json(); msg = data.message || msg; } catch {}
    throw new Error(msg);
  }
  try { return await res.json(); } catch { return null; }
}

function deriveCategories(){
  const set = new Set(['All']);
  for(const p of state.products){
    const cat = p.category || 'General';
    set.add(cat);
  }
  state.categories = Array.from(set);
  renderCategoryFilter();
}

function renderCategoryFilter(){
  els.filterCategory.innerHTML = '';
  for(const c of state.categories){
    const opt = document.createElement('option');
    opt.value = c; opt.textContent = c;
    if(c === state.selectedCategory) opt.selected = true;
    els.filterCategory.appendChild(opt);
  }
}

async function loadProducts(){
  try{
    const data = await fetchJSON('/products');
    state.products = Array.isArray(data) ? data : [];
    state.productMap.clear();
    state.products.forEach(p => state.productMap.set(p._id, p));
    deriveCategories();
    applyAndRender();
  }catch(err){
    els.productsGrid.innerHTML = '';
    els.productsEmpty.style.display = 'block';
    els.productsEmpty.textContent = 'Failed to load products';
    console.error(err);
  }
}

function applyFilters(){
  const term = state.searchTerm.trim().toLowerCase();
  let list = state.products.filter(p => !term || p.name.toLowerCase().includes(term));
  if(state.selectedCategory && state.selectedCategory !== 'All'){
    list = list.filter(p => (p.category || 'General') === state.selectedCategory);
  }
  switch(state.sort){
    case 'price-asc': list.sort((a,b)=>Number(a.price)-Number(b.price)); break;
    case 'price-desc': list.sort((a,b)=>Number(b.price)-Number(a.price)); break;
    case 'name-asc': list.sort((a,b)=>a.name.localeCompare(b.name)); break;
    case 'name-desc': list.sort((a,b)=>b.name.localeCompare(a.name)); break;
    default: break;
  }
  return list;
}

function paginate(list){
  const size = Number(state.pageSize)||12;
  const total = list.length;
  const pages = Math.max(1, Math.ceil(total/size));
  if(state.currentPage>pages) state.currentPage = pages;
  const start = (state.currentPage-1)*size;
  const end = start + size;
  return { pageItems: list.slice(start,end), total, pages };
}

function renderProducts(){
  const filtered = applyFilters();
  const { pageItems, total, pages } = paginate(filtered);

  els.resultsCount.textContent = `${total} results`;
  els.pagination.hidden = pages <= 1;
  els.pageIndicator.textContent = `Page ${state.currentPage} of ${pages}`;
  els.pagePrev.disabled = state.currentPage <= 1;
  els.pageNext.disabled = state.currentPage >= pages;

  els.productsGrid.innerHTML = '';
  els.productsEmpty.style.display = pageItems.length ? 'none' : 'block';

  for(const p of pageItems){
    const card = document.createElement('div');
    card.className = 'card';
    card.innerHTML = `
      <img src="${p.image}" alt="${p.name}" data-id="${p._id}" class="img-click" onerror="this.onerror=null;this.src='https://via.placeholder.com/480x360?text=Image+unavailable';">
      <div class="card-body">
        <div class="card-title">${p.name}</div>
        <div class="price">$${Number(p.price).toFixed(2)}</div>
        <div class="muted">${(p.description||'').slice(0,60)}${(p.description||'').length>60?'…':''}</div>
        <div style="display:flex; gap:8px; margin-top:8px;">
          <button class="btn btn-primary" data-add="${p._id}">Add to Cart</button>
          <button class="btn" data-view="${p._id}">View</button>
        </div>
      </div>`;
    card.querySelector('[data-add]').addEventListener('click', () => addToCart(p._id));
    const img = card.querySelector('.img-click');
    const viewBtn = card.querySelector('[data-view]');
    img.addEventListener('click', ()=>openModal(p._id));
    viewBtn.addEventListener('click', ()=>openModal(p._id));
    els.productsGrid.appendChild(card);
  }
}

function applyAndRender(){
  renderProducts();
  refreshCartCount();
}

function buildSuggestions(){
  const term = state.searchTerm.trim().toLowerCase();
  if(!term){ els.suggestions.hidden = true; els.suggestions.innerHTML=''; return; }
  const matches = state.products
    .filter(p => p.name.toLowerCase().includes(term))
    .slice(0,8);
  els.suggestions.innerHTML = '';
  if(!matches.length){ els.suggestions.hidden = true; return; }
  for(const p of matches){
    const item = document.createElement('div');
    item.className = 'item';
    item.textContent = p.name;
    item.addEventListener('click', () => {
      els.search.value = p.name;
      state.searchTerm = p.name;
      els.suggestions.hidden = true;
      state.currentPage = 1;
      applyAndRender();
    });
    els.suggestions.appendChild(item);
  }
  els.suggestions.hidden = false;
}

async function refreshCartCount(){
  try{
    const items = await fetchJSON('/cart');
    els.cartCount.textContent = Array.isArray(items) ? items.reduce((a,b)=>a+Number(b.quantity||0),0) : 0;
  }catch{ els.cartCount.textContent = '0'; }
}

async function loadCart(){
  if(!state.token){
    els.cartItems.innerHTML = '';
    els.cartEmpty.style.display = 'block';
    els.cartTotal.textContent = '0.00';
    return;
  }
  try{
    const items = await fetchJSON('/cart');
    renderCart(items);
  }catch(err){
    console.error(err);
    els.cartItems.innerHTML = '';
    els.cartEmpty.style.display = 'block';
    els.cartTotal.textContent = '0.00';
  }
}

function renderCart(items){
  els.cartItems.innerHTML = '';
  const list = Array.isArray(items) ? items : [];
  if(!list.length){
    els.cartEmpty.style.display = 'block';
    els.cartTotal.textContent = '0.00';
    return;
  }
  els.cartEmpty.style.display = 'none';
  let total = 0;
  for(const it of list){
    const product = state.productMap.get(it.productId);
    const price = product ? Number(product.price) : 0;
    const qty = Number(it.quantity||0);
    total += price * qty;

    const row = document.createElement('div');
    row.className = 'cart-item';
    row.innerHTML = `
      <img src="${product?.image || 'https://via.placeholder.com/56'}" alt="${product?.name||it.productId}">
      <div>
        <div>${product?.name || 'Product ' + it.productId}</div>
        <div class="muted">$${price.toFixed(2)}</div>
      </div>
      <div class="qty">x${qty}</div>
      <div>$${(price*qty).toFixed(2)}</div>`;
    els.cartItems.appendChild(row);
  }
  els.cartTotal.textContent = total.toFixed(2);
}

async function addToCart(productId){
  if(!state.token){
    showToast('Please login first','warn');
    location.hash = '#login';
    return;
  }
  try{
    await fetchJSON('/cart/add', { method:'POST', body: JSON.stringify({ productId, quantity: 1 }) });
    await refreshCartCount();
    showToast('Added to cart','ok');
  }catch(err){
    showToast('Failed to add: ' + err.message, 'err');
  }
}

async function checkout(){
  if(!state.token){ showToast('Please login first','warn'); return; }
  try{
    const data = await fetchJSON('/cart/checkout', { method: 'POST' });
    showToast(data?.message || 'Order placed','ok');
    await loadCart();
    await refreshCartCount();
  }catch(err){ showToast('Checkout failed: ' + err.message, 'err'); }
}

function openModal(productId){
  const p = state.productMap.get(productId);
  if(!p) return;
  state.modalProductId = productId;
  els.modalImage.src = p.image;
  els.modalImage.onerror = () => { els.modalImage.onerror = null; els.modalImage.src = 'https://via.placeholder.com/640x480?text=Image+unavailable'; };
  els.modalImage.alt = p.name;
  els.modalTitle.textContent = p.name;
  els.modalPrice.textContent = `$${Number(p.price).toFixed(2)}`;
  els.modalDesc.textContent = p.description || '';
  // thumbnails
  els.modalThumbs.innerHTML = '';
  const gallery = Array.isArray(p.images) && p.images.length ? p.images : [p.image];
  for(const src of gallery){
    const thumb = document.createElement('img');
    thumb.src = src;
    thumb.style.width = '64px';
    thumb.style.height = '64px';
    thumb.style.objectFit = 'cover';
    thumb.style.borderRadius = '8px';
    thumb.style.border = '1px solid #242837';
    thumb.style.cursor = 'pointer';
    thumb.onerror = () => { thumb.onerror=null; thumb.src='https://via.placeholder.com/96?text=No+img'; };
    thumb.addEventListener('click', ()=>{ els.modalImage.src = src; });
    els.modalThumbs.appendChild(thumb);
  }
  els.modal.removeAttribute('hidden');
}

function closeModal(){
  state.modalProductId = null;
  els.modal.setAttribute('hidden','');
}

function route(){
  const hash = (location.hash || '#home').replace('#','');
  if(hash === 'home'){ showSection('home'); }
  else if(hash === 'cart'){ showSection('cart'); loadCart(); }
  else { showSection('auth'); }
}

function wireEvents(){
  // search & suggestions
  els.search.addEventListener('input', () => {
    state.searchTerm = els.search.value;
    buildSuggestions();
  });
  els.searchBtn.addEventListener('click', () => {
    state.searchTerm = els.search.value;
    state.currentPage = 1;
    els.suggestions.hidden = true;
    applyAndRender();
  });
  document.addEventListener('click', (e)=>{
    if(!els.suggestions.contains(e.target) && e.target !== els.search){
      els.suggestions.hidden = true;
    }
  });

  // filters
  els.filterCategory.addEventListener('change', ()=>{ state.selectedCategory = els.filterCategory.value; state.currentPage=1; applyAndRender(); });
  els.filterSort.addEventListener('change', ()=>{ state.sort = els.filterSort.value; state.currentPage=1; applyAndRender(); });
  els.filterPageSize.addEventListener('change', ()=>{ state.pageSize = Number(els.filterPageSize.value)||12; state.currentPage=1; applyAndRender(); });

  // paging
  els.pagePrev.addEventListener('click', ()=>{ if(state.currentPage>1){ state.currentPage--; renderProducts(); } });
  els.pageNext.addEventListener('click', ()=>{ state.currentPage++; renderProducts(); });

  // auth
  els.logoutBtn.addEventListener('click', () => { setToken(null,null); route(); refreshCartCount(); showToast('Logged out','ok'); });
  els.checkoutBtn.addEventListener('click', checkout);

  els.tabs.login.addEventListener('click', () => {
    els.tabs.login.classList.add('active');
    els.tabs.signup.classList.remove('active');
    els.forms.login.hidden = false; els.forms.signup.hidden = true; 
  });
  els.tabs.signup.addEventListener('click', () => {
    els.tabs.signup.classList.add('active');
    els.tabs.login.classList.remove('active');
    els.forms.signup.hidden = false; els.forms.login.hidden = true; 
  });

  els.forms.login.addEventListener('submit', async (e) => {
    e.preventDefault();
    try{
      const email = els.inputs.loginEmail.value.trim();
      const password = els.inputs.loginPassword.value;
      const data = await fetchJSON('/auth/login', { method:'POST', body: JSON.stringify({ email, password }) });
      if(data?.token){ setToken(data.token, email); location.hash = '#home'; await refreshCartCount(); showToast('Welcome back!','ok'); }
      else showToast('Login failed','err');
    }catch(err){ showToast('Login failed: ' + err.message, 'err'); }
  });

  els.forms.signup.addEventListener('submit', async (e) => {
    e.preventDefault();
    try{
      const name = els.inputs.signupName.value.trim();
      const email = els.inputs.signupEmail.value.trim();
      const password = els.inputs.signupPassword.value;
      const data = await fetchJSON('/auth/signup', { method:'POST', body: JSON.stringify({ name, email, password }) });
      if(data?.token){ setToken(data.token, email); location.hash = '#home'; await refreshCartCount(); showToast('Account created!','ok'); }
      else showToast('Signup failed','err');
    }catch(err){ showToast('Signup failed: ' + err.message, 'err'); }
  });

  // modal
  els.modalAdd.addEventListener('click', ()=>{ if(state.modalProductId) addToCart(state.modalProductId); });
  els.modal.addEventListener('click', (e)=>{ if(e.target.dataset.dismiss==='modal' || e.target.classList.contains('modal-close')) closeModal(); });
  document.addEventListener('keydown', (e)=>{ if(e.key==='Escape' && !els.modal.hasAttribute('hidden')) closeModal(); });

  // routing
  window.addEventListener('hashchange', route);
}

(async function init(){
  els.year.textContent = new Date().getFullYear();
  updateAuthUI();
  wireEvents();
  await loadProducts();
  await refreshCartCount();
  route();
})();
