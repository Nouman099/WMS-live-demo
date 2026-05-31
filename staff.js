/* =====================================================
   WMS — Staff Portal Logic | staff.js
   ===================================================== */

'use strict';

let currentSession = null;

document.addEventListener('DOMContentLoaded', () => {
  currentSession = requireAuth('staff');
  if (!currentSession) return;

  document.getElementById('suName').textContent = currentSession.fullName;
  document.getElementById('tuName').textContent  = currentSession.fullName;

  const hour = new Date().getHours();
  const greet = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
  document.getElementById('staffGreeting').textContent = `${greet}, ${currentSession.fullName}! Ready for today's warehouse operations.`;

  loadDashboard();
  populateProductSelects();
  renderStockInTable();
  renderStockOutTable();
  renderProductsTable();
  populateCategoryChips();
  startClock();
});

function startClock() {
  const el = document.getElementById('topbarTime');
  const tick = () => el.textContent = new Date().toLocaleTimeString('en-PK', { hour:'2-digit', minute:'2-digit' });
  tick(); setInterval(tick, 1000);
}

function showPage(pageId, linkEl) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
  document.getElementById(`page-${pageId}`)?.classList.add('active');
  (linkEl || document.querySelector(`[data-page="${pageId}"]`))?.classList.add('active');
  const titles = { dashboard:'Dashboard', stockin:'Record Stock-In', stockout:'Record Stock-Out', products:'Product Management', search:'Product Search' };
  document.getElementById('pageTitle').textContent = titles[pageId] || pageId;
  const refreshMap = { dashboard: loadDashboard, stockin: renderStockInTable, stockout: renderStockOutTable, products: renderProductsTable };
  if (refreshMap[pageId]) refreshMap[pageId]();
  document.getElementById('sidebar').classList.remove('mobile-open');
  window.scrollTo(0, 0);
}

function toggleSidebar() {
  const sidebar = document.getElementById('sidebar');
  const main    = document.getElementById('portalMain');
  if (window.innerWidth <= 768) sidebar.classList.toggle('mobile-open');
  else { sidebar.classList.toggle('collapsed'); main.classList.toggle('collapsed'); }
}

function handleLogout() {
  confirmAction('Are you sure you want to logout?', () => { showToast('Logging out…', 'info'); setTimeout(logout, 600); });
}

// ── Dashboard ─────────────────────────────────────────
function loadDashboard() {
  const stats   = getDashboardStats();
  const stockIn = StockIn.getAll();
  const stockOut = StockOut.getAll();

  document.getElementById('dashStats').innerHTML = `
    <div class="stat-card">
      <div class="stat-icon" style="background:rgba(0,212,255,0.12)">📦</div>
      <div class="stat-info"><div class="stat-value">${stats.totalProducts}</div><div class="stat-label">Total Products</div></div>
    </div>
    <div class="stat-card">
      <div class="stat-icon" style="background:rgba(16,185,129,0.12)">📥</div>
      <div class="stat-info"><div class="stat-value text-success">${stockIn.length}</div><div class="stat-label">Stock-In Records</div></div>
    </div>
    <div class="stat-card">
      <div class="stat-icon" style="background:rgba(239,68,68,0.12)">📤</div>
      <div class="stat-info"><div class="stat-value text-danger">${stockOut.length}</div><div class="stat-label">Stock-Out Records</div></div>
    </div>
    <div class="stat-card">
      <div class="stat-icon" style="background:rgba(245,158,11,0.12)">⚠️</div>
      <div class="stat-info"><div class="stat-value text-warning">${stats.lowStockCount}</div><div class="stat-label">Low Stock Items</div></div>
    </div>
    <div class="stat-card">
      <div class="stat-icon" style="background:rgba(16,185,129,0.12)">📈</div>
      <div class="stat-info"><div class="stat-value text-success">+${stats.totalStockIn}</div><div class="stat-label">Total Units In</div></div>
    </div>
    <div class="stat-card">
      <div class="stat-icon" style="background:rgba(239,68,68,0.12)">📉</div>
      <div class="stat-info"><div class="stat-value text-danger">-${stats.totalStockOut}</div><div class="stat-label">Total Units Out</div></div>
    </div>
  `;

  // Recent stock-in
  const siEl = document.getElementById('recentStockIn');
  const recentIn = stockIn.slice(-5).reverse();
  siEl.innerHTML = recentIn.length === 0
    ? `<div class="empty-state" style="padding:2rem"><div class="empty-icon">📥</div><p>No stock-in records yet</p></div>`
    : recentIn.map(r => `
        <div class="low-stock-item">
          <div><div class="ls-name">${r.productName}</div><div style="font-size:0.75rem;color:var(--text-muted)">${r.stockInId} · ${fmtDate(r.date)}</div></div>
          <div class="text-success" style="font-weight:700">+${r.quantity}</div>
        </div>`).join('');

  // Recent stock-out
  const soEl = document.getElementById('recentStockOut');
  const recentOut = stockOut.slice(-5).reverse();
  soEl.innerHTML = recentOut.length === 0
    ? `<div class="empty-state" style="padding:2rem"><div class="empty-icon">📤</div><p>No stock-out records yet</p></div>`
    : recentOut.map(r => `
        <div class="low-stock-item">
          <div><div class="ls-name">${r.productName}</div><div style="font-size:0.75rem;color:var(--text-muted)">${r.stockOutId} · ${fmtDate(r.date)}</div></div>
          <div class="text-danger" style="font-weight:700">-${r.quantity}</div>
        </div>`).join('');
}

// ── Product Selects ───────────────────────────────────
function populateProductSelects() {
  const products = Products.getAll();
  const siSel = document.getElementById('siProduct');
  const soSel = document.getElementById('soProduct');
  const opts = '<option value="">Select product…</option>' +
    products.map(p => `<option value="${p.productId}">${p.productId} — ${p.name} (Stock: ${p.quantity})</option>`).join('');
  if (siSel) siSel.innerHTML = opts;
  if (soSel) soSel.innerHTML = opts;
}

function updateSIProductInfo() {
  const pid = document.getElementById('siProduct').value;
  const box = document.getElementById('siProductInfo');
  if (!pid) { box.classList.add('hidden'); return; }
  const p = Products.getById(pid);
  if (p) {
    box.classList.remove('hidden');
    box.innerHTML = `
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:0.5rem">
        <div><span style="color:var(--text-muted);font-size:0.8rem">Current Stock</span><div style="color:var(--success);font-weight:700;font-size:1.1rem">${p.quantity}</div></div>
        <div><span style="color:var(--text-muted);font-size:0.8rem">Min Level</span><div style="color:var(--text-secondary);font-weight:600">${p.minStock}</div></div>
        <div><span style="color:var(--text-muted);font-size:0.8rem">Category</span><div style="color:var(--text-secondary)">${p.category}</div></div>
        <div><span style="color:var(--text-muted);font-size:0.8rem">Price</span><div style="color:var(--text-secondary)">${fmtCurrency(p.price)}</div></div>
      </div>`;
  }
}

function updateSOProductInfo() {
  const pid = document.getElementById('soProduct').value;
  const box = document.getElementById('soProductInfo');
  if (!pid) { box.classList.add('hidden'); return; }
  const p = Products.getById(pid);
  if (p) {
    const isLow = p.quantity <= p.minStock;
    box.classList.remove('hidden');
    box.innerHTML = `
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:0.5rem">
        <div><span style="color:var(--text-muted);font-size:0.8rem">Available Stock</span>
          <div style="color:${isLow?'var(--warning)':'var(--success)'};font-weight:700;font-size:1.1rem">${p.quantity} ${isLow?'⚠️ LOW':''}</div>
        </div>
        <div><span style="color:var(--text-muted);font-size:0.8rem">Min Level</span><div style="color:var(--text-secondary);font-weight:600">${p.minStock}</div></div>
        <div><span style="color:var(--text-muted);font-size:0.8rem">Category</span><div style="color:var(--text-secondary)">${p.category}</div></div>
        <div><span style="color:var(--text-muted);font-size:0.8rem">Price</span><div style="color:var(--text-secondary)">${fmtCurrency(p.price)}</div></div>
      </div>`;
  }
}

// ── Stock-In ──────────────────────────────────────────
function handleStockIn(e) {
  e.preventDefault();
  const res = StockIn.record({
    productId:   document.getElementById('siProduct').value,
    quantity:    parseInt(document.getElementById('siQty').value),
    note:        document.getElementById('siNote').value.trim(),
    performedBy: currentSession.userId,
  });
  if (!res.ok) { showToast(res.msg, 'error'); return; }
  showToast(`✅ ${res.msg}`, 'success');
  document.getElementById('stockInForm').reset();
  document.getElementById('siProductInfo').classList.add('hidden');
  renderStockInTable();
  populateProductSelects();
  loadDashboard();
}

function renderStockInTable() {
  const records = StockIn.getAll().slice().reverse();
  const tbody = document.getElementById('stockInTableBody');
  if (!tbody) return;
  tbody.innerHTML = records.length === 0
    ? `<tr><td colspan="5"><div class="empty-state" style="padding:2rem"><div class="empty-icon">📥</div><p>No stock-in records</p></div></td></tr>`
    : records.map(r => `
        <tr>
          <td><code style="color:var(--success);font-size:0.82rem">${r.stockInId}</code></td>
          <td>${r.productName}</td>
          <td><strong class="text-success">+${r.quantity}</strong></td>
          <td>${fmtDate(r.date)}</td>
          <td style="max-width:120px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${r.note||'—'}</td>
        </tr>`).join('');
}

// ── Stock-Out ─────────────────────────────────────────
function handleStockOut(e) {
  e.preventDefault();
  const res = StockOut.record({
    productId:   document.getElementById('soProduct').value,
    quantity:    parseInt(document.getElementById('soQty').value),
    note:        document.getElementById('soNote').value.trim(),
    performedBy: currentSession.userId,
  });
  if (!res.ok) { showToast(res.msg, 'error'); return; }
  showToast(`✅ ${res.msg}`, 'success');
  document.getElementById('stockOutForm').reset();
  document.getElementById('soProductInfo').classList.add('hidden');
  renderStockOutTable();
  populateProductSelects();
  loadDashboard();
}

function renderStockOutTable() {
  const records = StockOut.getAll().slice().reverse();
  const tbody = document.getElementById('stockOutTableBody');
  if (!tbody) return;
  tbody.innerHTML = records.length === 0
    ? `<tr><td colspan="5"><div class="empty-state" style="padding:2rem"><div class="empty-icon">📤</div><p>No stock-out records</p></div></td></tr>`
    : records.map(r => `
        <tr>
          <td><code style="color:var(--danger);font-size:0.82rem">${r.stockOutId}</code></td>
          <td>${r.productName}</td>
          <td><strong class="text-danger">-${r.quantity}</strong></td>
          <td>${fmtDate(r.date)}</td>
          <td style="max-width:120px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${r.note||'—'}</td>
        </tr>`).join('');
}

// ── Products ──────────────────────────────────────────
function populateCategoryFilter() {
  const cats = [...new Set(Products.getAll().map(p => p.category))].sort();
  const sel  = document.getElementById('catFilter');
  if (sel) sel.innerHTML = '<option value="">All Categories</option>' + cats.map(c => `<option value="${c}">${c}</option>`).join('');
  const dl = document.getElementById('categoryList');
  if (dl) dl.innerHTML = cats.map(c => `<option value="${c}">`).join('');
}

function renderProductsTable() {
  populateCategoryFilter();
  const query   = (document.getElementById('productSearch')?.value || '').toLowerCase();
  const catFilt = document.getElementById('catFilter')?.value || '';
  let   items   = Products.getAll();
  if (query)   items = items.filter(p => p.name.toLowerCase().includes(query) || p.productId.toLowerCase().includes(query) || p.category.toLowerCase().includes(query));
  if (catFilt) items = items.filter(p => p.category === catFilt);

  const tbody = document.getElementById('productsTableBody');
  tbody.innerHTML = items.length === 0
    ? `<tr><td colspan="8"><div class="empty-state"><div class="empty-icon">📦</div><h3>No products found</h3></div></td></tr>`
    : items.map(p => {
        const isLow = p.quantity <= p.minStock;
        return `<tr>
          <td><code style="color:var(--primary);font-size:0.82rem">${p.productId}</code></td>
          <td><strong style="color:var(--text-primary)">${p.name}</strong></td>
          <td><span class="badge badge-muted">${p.category}</span></td>
          <td><strong style="color:${isLow?'var(--warning)':'var(--success)'}">${p.quantity}</strong></td>
          <td>${p.minStock}</td>
          <td>${fmtCurrency(p.price)}</td>
          <td>${getStatusBadge(isLow?'Low':'OK')}</td>
          <td>
            <button class="btn btn-outline btn-sm" onclick="editProduct('${p.productId}')">✏️ Edit</button>
          </td>
        </tr>`;
      }).join('');

  const countEl = document.getElementById('productCount');
  if (countEl) countEl.textContent = `Showing ${items.length} of ${Products.getAll().length} products`;
}

function openProductModal(productId = null) {
  document.getElementById('productModalTitle').textContent = productId ? 'Edit Product' : 'Add Product';
  document.getElementById('productForm').reset();
  document.getElementById('pProductId').value = '';
  document.getElementById('pId').value = Products.getNextId();
  if (productId) {
    const p = Products.getById(productId);
    if (!p) return;
    document.getElementById('pProductId').value = p.productId;
    document.getElementById('pId').value        = p.productId;
    document.getElementById('pName').value      = p.name;
    document.getElementById('pCategory').value  = p.category;
    document.getElementById('pPrice').value     = p.price;
    document.getElementById('pQuantity').value  = p.quantity;
    document.getElementById('pMinStock').value  = p.minStock;
  }
  populateCategoryFilter();
  openModal('productModal');
}
function editProduct(id) { openProductModal(id); }

function saveProduct(e) {
  e.preventDefault();
  const editId = document.getElementById('pProductId').value;
  const product = {
    productId: editId || document.getElementById('pId').value,
    name:      document.getElementById('pName').value.trim(),
    category:  document.getElementById('pCategory').value.trim(),
    price:     parseFloat(document.getElementById('pPrice').value),
    quantity:  parseInt(document.getElementById('pQuantity').value),
    minStock:  parseInt(document.getElementById('pMinStock').value),
    createdAt: today(),
    createdBy: currentSession.userId,
    status: 'active',
  };
  if (editId) {
    Products.update(product);
    Inventory.update(product.productId, product.quantity);
    showToast(`Product "${product.name}" updated!`, 'success');
  } else {
    const ok = Products.add(product);
    if (!ok) return showToast('Product ID already exists!', 'error');
    showToast(`Product "${product.name}" added!`, 'success');
  }
  closeModal('productModal');
  renderProductsTable();
  populateProductSelects();
}

// ── Product Search ────────────────────────────────────
function populateCategoryChips() {
  const cats = [...new Set(Products.getAll().map(p => p.category))].sort();
  const el = document.getElementById('searchCategoryChips');
  if (!el) return;
  el.innerHTML = `<button class="chip chip-active" onclick="filterByCategory('')">All</button>` +
    cats.map(c => `<button class="chip" onclick="filterByCategory('${c}')">${c}</button>`).join('');
}

function filterByCategory(cat) {
  document.getElementById('heroSearch').value = cat;
  document.querySelectorAll('.chip').forEach(c => c.classList.remove('chip-active'));
  event.target?.classList.add('chip-active');
  handleSearch();
}

function handleSearch() {
  const query = document.getElementById('heroSearch').value.trim();
  if (!query) {
    document.getElementById('searchResults').innerHTML = '';
    return;
  }
  const results = Products.search(query);
  renderSearchResults(results, query);
}

function renderSearchResults(results, query) {
  const el = document.getElementById('searchResults');
  if (results.length === 0) {
    el.innerHTML = `<div class="empty-state"><div class="empty-icon">🔍</div><h3>No products found</h3><p>Try a different search term</p></div>`;
    return;
  }
  el.innerHTML = `
    <p style="color:var(--text-muted);margin-bottom:1rem;font-size:0.9rem">Found ${results.length} result${results.length > 1 ? 's' : ''} for "<strong style="color:var(--primary)">${query}</strong>"</p>
    <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(280px,1fr));gap:1rem">
      ${results.map(p => {
        const isLow = p.quantity <= p.minStock;
        const pct = Math.min(Math.round((p.quantity / Math.max(p.minStock * 3, 1)) * 100), 100);
        const cls = p.quantity === 0 ? 'critical' : isLow ? 'low' : 'ok';
        return `
          <div class="glass-card" style="padding:1.25rem">
            <div style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:0.75rem">
              <div>
                <code style="color:var(--primary);font-size:0.8rem">${p.productId}</code>
                <h4 style="color:var(--text-primary);margin-top:0.2rem">${p.name}</h4>
              </div>
              ${getStatusBadge(isLow?'Low':'OK')}
            </div>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:0.5rem;margin-bottom:0.75rem;font-size:0.85rem">
              <div><span style="color:var(--text-muted)">Category</span><div>${p.category}</div></div>
              <div><span style="color:var(--text-muted)">Price</span><div>${fmtCurrency(p.price)}</div></div>
              <div><span style="color:var(--text-muted)">Stock</span><div style="color:${isLow?'var(--warning)':'var(--success)'};font-weight:700">${p.quantity}</div></div>
              <div><span style="color:var(--text-muted)">Min Level</span><div>${p.minStock}</div></div>
            </div>
            <div class="stock-bar-wrap">
              <div class="stock-bar"><div class="stock-bar-fill ${cls}" style="width:${pct}%"></div></div>
              <span class="stock-bar-pct">${pct}%</span>
            </div>
          </div>`;
      }).join('')}
    </div>`;
}

function openModal(id)  { document.getElementById(id).classList.add('active'); }
function closeModal(id) { document.getElementById(id).classList.remove('active'); }

document.querySelectorAll('.modal-overlay').forEach(o => {
  o.addEventListener('click', e => { if (e.target === o) o.classList.remove('active'); });
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') document.querySelectorAll('.modal-overlay.active').forEach(m => m.classList.remove('active'));
});
