/* =====================================================
   WMS — Admin Portal Logic | admin.js
   ===================================================== */

'use strict';

// ── Auth Guard ────────────────────────────────────────
let currentSession = null;

document.addEventListener('DOMContentLoaded', () => {
  currentSession = requireAuth('admin');
  if (!currentSession) return;

  // Set user info in UI
  document.getElementById('suName').textContent = currentSession.fullName;
  document.getElementById('tuName').textContent  = currentSession.fullName;

  // Load dashboard by default
  loadDashboard();
  renderUsersTable();
  renderProductsTable();
  renderInventoryTable();
  renderOrdersTable();
  renderReportHistory();
  populateCategoryFilter();
  populateOrderProductSelect();
  startClock();
  checkAlerts();
});

// ── Clock ─────────────────────────────────────────────
function startClock() {
  const el = document.getElementById('topbarTime');
  const tick = () => {
    el.textContent = new Date().toLocaleTimeString('en-PK', { hour:'2-digit', minute:'2-digit' });
  };
  tick();
  setInterval(tick, 1000);
}

// ── Low Stock Alerts in Topbar ────────────────────────
function checkAlerts() {
  const low = Products.getLowStock();
  const alertEl = document.getElementById('topbarAlert');
  const alertText = document.getElementById('alertText');
  if (low.length > 0) {
    alertEl.classList.remove('hidden');
    alertText.textContent = `${low.length} low stock alert${low.length > 1 ? 's' : ''}`;
    alertEl.onclick = () => showPage('inventory', null);
  } else {
    alertEl.classList.add('hidden');
  }
}

// ── Page Navigation ───────────────────────────────────
function showPage(pageId, linkEl) {
  // Hide all pages
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  // Deactivate all nav items
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));

  // Show target page
  const page = document.getElementById(`page-${pageId}`);
  if (page) page.classList.add('active');

  // Activate nav item
  if (linkEl) {
    linkEl.classList.add('active');
  } else {
    document.querySelector(`[data-page="${pageId}"]`)?.classList.add('active');
  }

  // Update breadcrumb
  const titles = {
    dashboard: 'Dashboard', users: 'User Management', products: 'Product Management',
    inventory: 'Inventory', orders: 'Order Management', reports: 'Reports & Analytics'
  };
  document.getElementById('pageTitle').textContent = titles[pageId] || pageId;

  // Refresh data on page switch
  const refreshMap = {
    dashboard: loadDashboard,
    users:     renderUsersTable,
    products:  renderProductsTable,
    inventory: renderInventoryTable,
    orders:    renderOrdersTable,
    reports:   renderReportHistory,
  };
  if (refreshMap[pageId]) refreshMap[pageId]();

  // Close mobile sidebar
  document.getElementById('sidebar').classList.remove('mobile-open');
  window.scrollTo(0, 0);
}

// ── Sidebar Toggle ────────────────────────────────────
function toggleSidebar() {
  const sidebar = document.getElementById('sidebar');
  const main    = document.getElementById('portalMain');
  if (window.innerWidth <= 768) {
    sidebar.classList.toggle('mobile-open');
  } else {
    sidebar.classList.toggle('collapsed');
    main.classList.toggle('collapsed');
  }
}

// ── Logout ────────────────────────────────────────────
function handleLogout() {
  confirmAction('Are you sure you want to logout?', () => {
    showToast('Logging out…', 'info');
    setTimeout(logout, 600);
  });
}

// ═══════════════════════════════════════════════════════
//  DASHBOARD
// ═══════════════════════════════════════════════════════
function loadDashboard() {
  const stats = getDashboardStats();

  // Stats Cards
  document.getElementById('dashStats').innerHTML = `
    <div class="stat-card">
      <div class="stat-icon" style="background:rgba(0,212,255,0.12)">📦</div>
      <div class="stat-info">
        <div class="stat-value">${stats.totalProducts}</div>
        <div class="stat-label">Total Products</div>
      </div>
    </div>
    <div class="stat-card">
      <div class="stat-icon" style="background:rgba(16,185,129,0.12)">🏭</div>
      <div class="stat-info">
        <div class="stat-value">${stats.totalStock.toLocaleString()}</div>
        <div class="stat-label">Total Stock Units</div>
      </div>
    </div>
    <div class="stat-card">
      <div class="stat-icon" style="background:rgba(245,158,11,0.12)">⚠️</div>
      <div class="stat-info">
        <div class="stat-value text-warning">${stats.lowStockCount}</div>
        <div class="stat-label">Low Stock Alerts</div>
      </div>
    </div>
    <div class="stat-card">
      <div class="stat-icon" style="background:rgba(124,58,237,0.12)">🛒</div>
      <div class="stat-info">
        <div class="stat-value">${stats.totalOrders}</div>
        <div class="stat-label">Total Orders</div>
      </div>
    </div>
    <div class="stat-card">
      <div class="stat-icon" style="background:rgba(59,130,246,0.12)">⏳</div>
      <div class="stat-info">
        <div class="stat-value text-warning">${stats.pendingOrders}</div>
        <div class="stat-label">Pending Orders</div>
      </div>
    </div>
    <div class="stat-card">
      <div class="stat-icon" style="background:rgba(16,185,129,0.12)">👥</div>
      <div class="stat-info">
        <div class="stat-value">${stats.totalUsers}</div>
        <div class="stat-label">System Users</div>
      </div>
    </div>
  `;

  // Low Stock List
  const lowEl = document.getElementById('lowStockList');
  if (stats.lowStockItems.length === 0) {
    lowEl.innerHTML = `<div class="empty-state" style="padding:2rem"><div class="empty-icon">✅</div><p>All products have sufficient stock!</p></div>`;
  } else {
    lowEl.innerHTML = stats.lowStockItems.slice(0, 6).map(p => `
      <div class="low-stock-item">
        <div>
          <div class="ls-name">${p.name}</div>
          <div style="font-size:0.75rem;color:var(--text-muted)">${p.productId} · ${p.category}</div>
        </div>
        <div style="text-align:right">
          <div class="ls-stock">${p.quantity} left</div>
          <div style="font-size:0.72rem;color:var(--text-muted)">Min: ${p.minStock}</div>
        </div>
      </div>
    `).join('');
  }

  // Recent Orders List
  const ordersEl = document.getElementById('recentOrdersList');
  if (stats.recentOrders.length === 0) {
    ordersEl.innerHTML = `<div class="empty-state" style="padding:2rem"><div class="empty-icon">🛒</div><p>No orders yet</p></div>`;
  } else {
    ordersEl.innerHTML = stats.recentOrders.slice(0, 5).map(o => `
      <div class="recent-order-item">
        <div>
          <div class="ro-id">${o.orderId}</div>
          <div class="ro-product">${o.productName}</div>
        </div>
        <div style="text-align:right">
          ${getStatusBadge(o.status)}
          <div style="font-size:0.72rem;color:var(--text-muted);margin-top:0.2rem">Qty: ${o.quantity}</div>
        </div>
      </div>
    `).join('');
  }

  // Category Chart
  renderCategoryChart();
  checkAlerts();
}

function refreshDashboard() {
  loadDashboard();
  showToast('Dashboard refreshed!', 'success');
}

function renderCategoryChart() {
  const products  = Products.getAll();
  const catMap    = {};
  products.forEach(p => { catMap[p.category] = (catMap[p.category] || 0) + p.quantity; });
  const maxVal = Math.max(...Object.values(catMap), 1);

  document.getElementById('categoryChart').innerHTML = Object.entries(catMap)
    .sort((a, b) => b[1] - a[1])
    .map(([cat, qty]) => `
      <div class="cat-chart-row">
        <div class="cat-label">${cat}</div>
        <div class="cat-bar-outer">
          <div class="cat-bar-inner" style="width:${Math.round((qty/maxVal)*100)}%">${qty}</div>
        </div>
        <div class="cat-total">${qty.toLocaleString()}</div>
      </div>
    `).join('');
}

// ═══════════════════════════════════════════════════════
//  USERS TABLE
// ═══════════════════════════════════════════════════════
function renderUsersTable() {
  const query      = (document.getElementById('userSearch')?.value || '').toLowerCase();
  const roleFilter = document.getElementById('roleFilter')?.value || '';
  let   users      = Users.getAll();

  if (query)      users = users.filter(u => u.fullName.toLowerCase().includes(query) || u.username.toLowerCase().includes(query) || u.userId.toLowerCase().includes(query));
  if (roleFilter) users = users.filter(u => u.role === roleFilter);

  const tbody = document.getElementById('usersTableBody');
  tbody.innerHTML = users.length === 0 ?
    `<tr><td colspan="8"><div class="empty-state"><div class="empty-icon">👥</div><h3>No users found</h3></div></td></tr>` :
    users.map(u => `
      <tr>
        <td><code style="color:var(--primary);font-size:0.82rem">${u.userId}</code></td>
        <td><strong style="color:var(--text-primary)">${u.fullName}</strong></td>
        <td>${u.username}</td>
        <td>${getRoleBadge(u.role)}</td>
        <td>${u.email || '—'}</td>
        <td>${getStatusBadge(u.status)}</td>
        <td>${fmtDate(u.createdAt)}</td>
        <td>
          <div class="actions">
            <button class="btn btn-outline btn-sm" onclick="editUser('${u.userId}')">✏️ Edit</button>
            ${u.role !== 'admin' ? `<button class="btn btn-danger btn-sm" onclick="deleteUser('${u.userId}')">🗑️</button>` : ''}
          </div>
        </td>
      </tr>
    `).join('');

  document.getElementById('userCount').textContent = `Showing ${users.length} of ${Users.getAll().length} users`;
}

function getRoleBadge(role) {
  const map = { admin:'badge-danger', manager:'badge-warning', staff:'badge-info' };
  const cap = role.charAt(0).toUpperCase() + role.slice(1);
  return `<span class="badge ${map[role] || 'badge-muted'}">${cap}</span>`;
}

// ── User Modal ────────────────────────────────────────
function openUserModal(userId = null) {
  document.getElementById('userModalTitle').textContent = userId ? 'Edit User' : 'Add User';
  document.getElementById('userForm').reset();
  document.getElementById('uUserId').value = '';

  if (userId) {
    const u = Users.getById(userId);
    if (!u) return;
    document.getElementById('uUserId').value    = u.userId;
    document.getElementById('uFullName').value  = u.fullName;
    document.getElementById('uUsername').value  = u.username;
    document.getElementById('uRole').value      = u.role;
    document.getElementById('uEmail').value     = u.email || '';
    document.getElementById('uPhone').value     = u.phone || '';
    document.getElementById('uStatus').value    = u.status;
    document.getElementById('uPassword').placeholder = 'Leave blank to keep current';
    document.getElementById('uPassword').required = false;
  } else {
    document.getElementById('uPassword').placeholder = 'Password';
    document.getElementById('uPassword').required = true;
  }
  openModal('userModal');
}
function editUser(id) { openUserModal(id); }

function saveUser(e) {
  e.preventDefault();
  const userId   = document.getElementById('uUserId').value;
  const fullName = document.getElementById('uFullName').value.trim();
  const username = document.getElementById('uUsername').value.trim();
  const password = document.getElementById('uPassword').value;
  const role     = document.getElementById('uRole').value;
  const email    = document.getElementById('uEmail').value.trim();
  const phone    = document.getElementById('uPhone').value.trim();
  const status   = document.getElementById('uStatus').value;

  if (userId) {
    // Edit existing user
    const existing = Users.getById(userId);
    const updated  = { ...existing, fullName, username, role, email, phone, status };
    if (password) updated.password = password;
    const res = Users.update(updated);
    showToast(res.ok ? `User ${fullName} updated!` : res.msg, res.ok ? 'success' : 'error');
  } else {
    // New user
    const newId = Users.getNextId(role);
    const res = Users.add({ userId: newId, username, password, role, fullName, email, phone, createdAt: today(), status });
    showToast(res.ok ? `User ${fullName} added! ID: ${newId}` : res.msg, res.ok ? 'success' : 'error');
  }

  closeModal('userModal');
  renderUsersTable();
}

function deleteUser(userId) {
  const u = Users.getById(userId);
  confirmAction(`Delete user "${u?.fullName}"? This cannot be undone.`, () => {
    const res = Users.delete(userId);
    showToast(res.ok ? 'User deleted.' : res.msg, res.ok ? 'success' : 'error');
    renderUsersTable();
  });
}

// ═══════════════════════════════════════════════════════
//  PRODUCTS TABLE
// ═══════════════════════════════════════════════════════
function populateCategoryFilter() {
  const cats   = [...new Set(Products.getAll().map(p => p.category))].sort();
  const select = document.getElementById('categoryFilter');
  if (select) {
    const existing = [...select.options].map(o => o.value);
    cats.forEach(c => { if (!existing.includes(c)) select.add(new Option(c, c)); });
  }
  // Datalist for product form
  const dl = document.getElementById('categoryList');
  if (dl) { dl.innerHTML = cats.map(c => `<option value="${c}">`).join(''); }
}

function renderProductsTable() {
  const query    = (document.getElementById('productSearch')?.value || '').toLowerCase();
  const catFilt  = document.getElementById('categoryFilter')?.value || '';
  const stFilt   = document.getElementById('stockFilter')?.value    || '';
  let   products = Products.getAll();

  if (query)    products = products.filter(p => p.name.toLowerCase().includes(query) || p.productId.toLowerCase().includes(query) || p.category.toLowerCase().includes(query));
  if (catFilt)  products = products.filter(p => p.category === catFilt);
  if (stFilt === 'low') products = products.filter(p => p.quantity <= p.minStock);
  if (stFilt === 'ok')  products = products.filter(p => p.quantity > p.minStock);

  const tbody = document.getElementById('productsTableBody');
  tbody.innerHTML = products.length === 0 ?
    `<tr><td colspan="8"><div class="empty-state"><div class="empty-icon">📦</div><h3>No products found</h3></div></td></tr>` :
    products.map(p => {
      const isLow = p.quantity <= p.minStock;
      return `
        <tr>
          <td><code style="color:var(--primary);font-size:0.82rem">${p.productId}</code></td>
          <td><strong style="color:var(--text-primary)">${p.name}</strong></td>
          <td><span class="badge badge-muted">${p.category}</span></td>
          <td><strong style="color:${isLow ? 'var(--warning)' : 'var(--success)'}">${p.quantity}</strong></td>
          <td>${p.minStock}</td>
          <td>${fmtCurrency(p.price)}</td>
          <td>${getStatusBadge(isLow ? 'Low' : 'OK')}</td>
          <td>
            <div class="actions">
              <button class="btn btn-outline btn-sm" onclick="editProduct('${p.productId}')">✏️</button>
              <button class="btn btn-danger btn-sm" onclick="deleteProduct('${p.productId}')">🗑️</button>
            </div>
          </td>
        </tr>
      `;
    }).join('');

  document.getElementById('productCount').textContent =
    `Showing ${products.length} of ${Products.getAll().length} products`;
}

function openProductModal(productId = null) {
  document.getElementById('productModalTitle').textContent = productId ? 'Edit Product' : 'Add Product';
  document.getElementById('productForm').reset();
  document.getElementById('pProductId').value = '';

  const nextId = Products.getNextId();
  document.getElementById('pId').value = nextId;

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
  const editId  = document.getElementById('pProductId').value;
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
  populateCategoryFilter();
  renderInventoryTable();
  populateOrderProductSelect();
  checkAlerts();
}

function deleteProduct(productId) {
  const p = Products.getById(productId);
  confirmAction(`Delete "${p?.name}"? All related data will be lost.`, () => {
    Products.delete(productId);
    showToast('Product deleted.', 'success');
    renderProductsTable();
    renderInventoryTable();
    populateOrderProductSelect();
    checkAlerts();
  });
}

// ═══════════════════════════════════════════════════════
//  INVENTORY TABLE
// ═══════════════════════════════════════════════════════
function renderInventoryTable() {
  const products  = Products.getAll();
  const query     = (document.getElementById('invSearch')?.value || '').toLowerCase();
  const stFilter  = document.getElementById('invStatusFilter')?.value || '';

  let items = products;
  if (query)           items = items.filter(p => p.name.toLowerCase().includes(query) || p.productId.toLowerCase().includes(query));
  if (stFilter === 'low') items = items.filter(p => p.quantity <= p.minStock);
  if (stFilter === 'ok')  items = items.filter(p => p.quantity > p.minStock);

  // Inventory stats
  const invStatsEl = document.getElementById('invStats');
  if (invStatsEl) {
    const low = products.filter(p => p.quantity <= p.minStock);
    const totalStock = products.reduce((s, p) => s + p.quantity, 0);
    invStatsEl.innerHTML = `
      <div class="stat-card">
        <div class="stat-icon" style="background:rgba(0,212,255,0.12)">📦</div>
        <div class="stat-info"><div class="stat-value">${products.length}</div><div class="stat-label">Total Products</div></div>
      </div>
      <div class="stat-card">
        <div class="stat-icon" style="background:rgba(16,185,129,0.12)">🏭</div>
        <div class="stat-info"><div class="stat-value">${totalStock.toLocaleString()}</div><div class="stat-label">Total Stock Units</div></div>
      </div>
      <div class="stat-card">
        <div class="stat-icon" style="background:rgba(245,158,11,0.12)">⚠️</div>
        <div class="stat-info"><div class="stat-value text-warning">${low.length}</div><div class="stat-label">Low Stock Items</div></div>
      </div>
      <div class="stat-card">
        <div class="stat-icon" style="background:rgba(16,185,129,0.12)">✅</div>
        <div class="stat-info"><div class="stat-value text-success">${products.length - low.length}</div><div class="stat-label">Sufficient Stock</div></div>
      </div>
    `;
  }

  const invBadge = document.getElementById('invLowBadge');
  const lowCount = products.filter(p => p.quantity <= p.minStock).length;
  if (invBadge) invBadge.textContent = lowCount > 0 ? `⚠️ ${lowCount} Low Stock` : '';

  const tbody = document.getElementById('inventoryTableBody');
  tbody.innerHTML = items.length === 0 ?
    `<tr><td colspan="8"><div class="empty-state"><div class="empty-icon">🏭</div><h3>No inventory records found</h3></div></td></tr>` :
    items.map(p => {
      const pct    = Math.min(Math.round((p.quantity / Math.max(p.minStock * 3, 1)) * 100), 100);
      const cls    = p.quantity === 0 ? 'critical' : p.quantity <= p.minStock ? 'low' : 'ok';
      const inv    = Inventory.getById(p.productId);
      return `
        <tr>
          <td><code style="color:var(--primary);font-size:0.82rem">${p.productId}</code></td>
          <td><strong style="color:var(--text-primary)">${p.name}</strong></td>
          <td><span class="badge badge-muted">${p.category}</span></td>
          <td><strong style="color:${cls === 'ok' ? 'var(--success)' : 'var(--warning)'}">${p.quantity}</strong></td>
          <td>${p.minStock}</td>
          <td>
            <div class="stock-bar-wrap">
              <div class="stock-bar"><div class="stock-bar-fill ${cls}" style="width:${pct}%"></div></div>
              <span class="stock-bar-pct">${pct}%</span>
            </div>
          </td>
          <td>${getStatusBadge(p.quantity <= p.minStock ? 'Low' : 'OK')}</td>
          <td>${fmtDate(inv?.lastUpdated || p.createdAt)}</td>
        </tr>
      `;
    }).join('');
}

// ═══════════════════════════════════════════════════════
//  ORDERS TABLE
// ═══════════════════════════════════════════════════════
function populateOrderProductSelect() {
  const sel = document.getElementById('oProductId');
  if (!sel) return;
  const current = sel.value;
  sel.innerHTML = '<option value="">Select product…</option>' +
    Products.getAll().map(p => `<option value="${p.productId}">${p.productId} — ${p.name} (Stock: ${p.quantity})</option>`).join('');
  if (current) sel.value = current;
}

function updateAvailableStock() {
  const productId = document.getElementById('oProductId').value;
  const infoEl    = document.getElementById('stockInfo');
  const availEl   = document.getElementById('availStock');
  if (productId) {
    const p = Products.getById(productId);
    if (p) {
      infoEl.classList.remove('hidden');
      availEl.textContent = p.quantity;
      availEl.style.color = p.quantity <= p.minStock ? 'var(--warning)' : 'var(--success)';
    }
  } else {
    infoEl.classList.add('hidden');
  }
}

function renderOrdersTable() {
  const query      = (document.getElementById('orderSearch')?.value || '').toLowerCase();
  const statusFilt = document.getElementById('orderStatusFilter')?.value || '';
  let   orders     = Orders.getAll();

  if (query)      orders = orders.filter(o => o.orderId.toLowerCase().includes(query) || o.productName.toLowerCase().includes(query));
  if (statusFilt) orders = orders.filter(o => o.status === statusFilt);

  // Order stats
  const all = Orders.getAll();
  const orderStatsEl = document.getElementById('orderStats');
  if (orderStatsEl) {
    orderStatsEl.innerHTML = `
      <div class="stat-card">
        <div class="stat-icon" style="background:rgba(0,212,255,0.12)">🛒</div>
        <div class="stat-info"><div class="stat-value">${all.length}</div><div class="stat-label">Total Orders</div></div>
      </div>
      <div class="stat-card">
        <div class="stat-icon" style="background:rgba(245,158,11,0.12)">⏳</div>
        <div class="stat-info"><div class="stat-value text-warning">${all.filter(o=>o.status==='Pending').length}</div><div class="stat-label">Pending</div></div>
      </div>
      <div class="stat-card">
        <div class="stat-icon" style="background:rgba(59,130,246,0.12)">🔄</div>
        <div class="stat-info"><div class="stat-value text-primary-color">${all.filter(o=>o.status==='Processing').length}</div><div class="stat-label">Processing</div></div>
      </div>
      <div class="stat-card">
        <div class="stat-icon" style="background:rgba(16,185,129,0.12)">✅</div>
        <div class="stat-info"><div class="stat-value text-success">${all.filter(o=>o.status==='Completed').length}</div><div class="stat-label">Completed</div></div>
      </div>
    `;
  }

  const tbody = document.getElementById('ordersTableBody');
  tbody.innerHTML = orders.length === 0 ?
    `<tr><td colspan="8"><div class="empty-state"><div class="empty-icon">🛒</div><h3>No orders found</h3></div></td></tr>` :
    orders.map(o => `
      <tr>
        <td><code style="color:var(--primary)">${o.orderId}</code></td>
        <td>${o.productName}</td>
        <td>${o.quantity}</td>
        <td>${getStatusBadge(o.status)}</td>
        <td>${o.createdBy}</td>
        <td>${fmtDate(o.createdAt)}</td>
        <td style="max-width:140px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap" title="${o.note}">${o.note || '—'}</td>
        <td>
          <div class="actions">
            <select class="form-control" style="width:auto;padding:0.3rem 0.5rem;font-size:0.78rem"
              onchange="changeOrderStatus('${o.orderId}', this.value)">
              <option ${o.status==='Pending'    ? 'selected':''} value="Pending">Pending</option>
              <option ${o.status==='Processing' ? 'selected':''} value="Processing">Processing</option>
              <option ${o.status==='Completed'  ? 'selected':''} value="Completed">Completed</option>
              <option ${o.status==='Cancelled'  ? 'selected':''} value="Cancelled">Cancelled</option>
            </select>
            <button class="btn btn-danger btn-sm" onclick="deleteOrder('${o.orderId}')">🗑️</button>
          </div>
        </td>
      </tr>
    `).join('');

  const countEl = document.getElementById('orderCount');
  if (countEl) countEl.textContent = `Showing ${orders.length} of ${all.length} orders`;
}

function openOrderModal() {
  document.getElementById('orderModalTitle').textContent = 'Create Order';
  document.getElementById('orderForm').reset();
  document.getElementById('oOrderId').value = '';
  document.getElementById('stockInfo').classList.add('hidden');
  populateOrderProductSelect();
  openModal('orderModal');
}

function saveOrder(e) {
  e.preventDefault();
  const productId = document.getElementById('oProductId').value;
  const quantity  = parseInt(document.getElementById('oQuantity').value);
  const status    = document.getElementById('oStatus').value;
  const note      = document.getElementById('oNote').value.trim();

  const res = Orders.create({ productId, quantity, note, createdBy: currentSession.userId });
  if (!res.ok) { showToast(res.msg, 'error'); return; }

  // If status is not Pending, update it immediately
  if (status !== 'Pending') {
    Orders.updateStatus(res.orderId, status, currentSession.userId);
  }

  showToast(res.msg, 'success');
  closeModal('orderModal');
  renderOrdersTable();
  renderInventoryTable();
  loadDashboard();
}

function changeOrderStatus(orderId, newStatus) {
  const res = Orders.updateStatus(orderId, newStatus, currentSession.userId);
  showToast(res.ok ? res.msg : res.msg, res.ok ? 'success' : 'error');
  if (res.ok) {
    renderOrdersTable();
    renderInventoryTable();
    checkAlerts();
  }
}

function deleteOrder(orderId) {
  confirmAction(`Delete order ${orderId}? This cannot be undone.`, () => {
    Orders.delete(orderId);
    showToast('Order deleted.', 'success');
    renderOrdersTable();
  });
}

// ═══════════════════════════════════════════════════════
//  REPORTS
// ═══════════════════════════════════════════════════════
function generateReport(type) {
  const report = Reports.generate(type, currentSession.userId);
  const d      = report.data;
  let   html   = '';

  if (type === 'Inventory') {
    html = `
      <div class="report-stat-grid">
        <div class="report-stat-item"><div class="rs-val">${d.totalProducts}</div><div class="rs-lbl">Products</div></div>
        <div class="report-stat-item"><div class="rs-val">${d.totalStockUnits.toLocaleString()}</div><div class="rs-lbl">Total Units</div></div>
        <div class="report-stat-item"><div class="rs-val text-warning">${d.lowStockItems}</div><div class="rs-lbl">Low Stock</div></div>
        <div class="report-stat-item"><div class="rs-val">${d.categories}</div><div class="rs-lbl">Categories</div></div>
      </div>
      <div class="table-wrapper">
        <table class="data-table">
          <thead><tr><th>Product ID</th><th>Name</th><th>Stock</th><th>Min Level</th><th>Status</th></tr></thead>
          <tbody>${d.items.map(i => `
            <tr>
              <td><code style="color:var(--primary)">${i.id}</code></td>
              <td>${i.name}</td><td>${i.stock}</td><td>${i.min}</td>
              <td>${getStatusBadge(i.status)}</td>
            </tr>`).join('')}</tbody>
        </table>
      </div>`;
  } else if (type === 'Sales') {
    html = `
      <div class="report-stat-grid">
        <div class="report-stat-item"><div class="rs-val">${d.totalOrders}</div><div class="rs-lbl">Total Orders</div></div>
        <div class="report-stat-item"><div class="rs-val text-success">${d.completed}</div><div class="rs-lbl">Completed</div></div>
        <div class="report-stat-item"><div class="rs-val text-warning">${d.pending}</div><div class="rs-lbl">Pending</div></div>
        <div class="report-stat-item"><div class="rs-val text-danger">${d.cancelled}</div><div class="rs-lbl">Cancelled</div></div>
      </div>
      <div class="table-wrapper">
        <table class="data-table">
          <thead><tr><th>Order ID</th><th>Product</th><th>Qty</th><th>Status</th><th>Date</th></tr></thead>
          <tbody>${d.items.map(o => `
            <tr><td><code style="color:var(--primary)">${o.orderId}</code></td>
            <td>${o.productName}</td><td>${o.quantity}</td>
            <td>${getStatusBadge(o.status)}</td><td>${fmtDate(o.createdAt)}</td></tr>`).join('')}</tbody>
        </table>
      </div>`;
  } else if (type === 'StockMovement') {
    html = `
      <div class="report-stat-grid">
        <div class="report-stat-item"><div class="rs-val text-success">${d.totalIn}</div><div class="rs-lbl">Total Stock In</div></div>
        <div class="report-stat-item"><div class="rs-val text-danger">${d.totalOut}</div><div class="rs-lbl">Total Stock Out</div></div>
        <div class="report-stat-item"><div class="rs-val">${d.stockIn.length}</div><div class="rs-lbl">Stock-In Records</div></div>
        <div class="report-stat-item"><div class="rs-val">${d.stockOut.length}</div><div class="rs-lbl">Stock-Out Records</div></div>
      </div>
      <h5 style="color:var(--success);margin-bottom:0.75rem">📥 Stock-In Records</h5>
      <div class="table-wrapper" style="margin-bottom:1rem">
        <table class="data-table">
          <thead><tr><th>ID</th><th>Product</th><th>Qty</th><th>Date</th><th>By</th></tr></thead>
          <tbody>${d.stockIn.map(r => `<tr><td><code>${r.stockInId}</code></td><td>${r.productName}</td><td class="text-success">+${r.quantity}</td><td>${fmtDate(r.date)}</td><td>${r.performedBy}</td></tr>`).join('')}</tbody>
        </table>
      </div>
      <h5 style="color:var(--danger);margin-bottom:0.75rem">📤 Stock-Out Records</h5>
      <div class="table-wrapper">
        <table class="data-table">
          <thead><tr><th>ID</th><th>Product</th><th>Qty</th><th>Date</th><th>By</th></tr></thead>
          <tbody>${d.stockOut.map(r => `<tr><td><code>${r.stockOutId}</code></td><td>${r.productName}</td><td class="text-danger">-${r.quantity}</td><td>${fmtDate(r.date)}</td><td>${r.performedBy}</td></tr>`).join('')}</tbody>
        </table>
      </div>`;
  }

  document.getElementById('reportTitle').textContent = `${type} Report — Generated ${today()}`;
  document.getElementById('reportContent').innerHTML = html;
  document.getElementById('reportOutput').style.display = 'block';
  document.getElementById('reportOutput').scrollIntoView({ behavior: 'smooth' });
  showToast(`${type} report generated!`, 'success');
  renderReportHistory();
}

function renderReportHistory() {
  const reports = Reports.getAll().slice().reverse();
  const el = document.getElementById('reportHistory');
  if (!el) return;
  if (reports.length === 0) {
    el.innerHTML = `<div class="empty-state" style="padding:2rem"><div class="empty-icon">📋</div><p>No reports generated yet</p></div>`;
    return;
  }
  el.innerHTML = reports.map(r => `
    <div class="rh-item">
      <div>
        <span style="color:var(--primary);font-weight:600">${r.reportId}</span>
        <span style="margin-left:0.75rem;color:var(--text-secondary)">${r.type} Report</span>
      </div>
      <div style="display:flex;align-items:center;gap:0.75rem">
        <span style="color:var(--text-muted);font-size:0.8rem">${fmtDate(r.generatedDate)}</span>
        <span style="color:var(--text-muted);font-size:0.8rem">by ${r.generatedBy}</span>
      </div>
    </div>
  `).join('');
}

function printReport() {
  window.print();
}

// ═══════════════════════════════════════════════════════
//  MODAL HELPERS
// ═══════════════════════════════════════════════════════
function openModal(id) {
  document.getElementById(id).classList.add('active');
}
function closeModal(id) {
  document.getElementById(id).classList.remove('active');
}

// Close modal on overlay click
document.querySelectorAll('.modal-overlay').forEach(overlay => {
  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) overlay.classList.remove('active');
  });
});

// Escape key
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    document.querySelectorAll('.modal-overlay.active').forEach(m => m.classList.remove('active'));
  }
});
