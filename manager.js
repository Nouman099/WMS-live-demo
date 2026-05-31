/* =====================================================
   WMS — Manager Portal Logic | manager.js
   ===================================================== */

'use strict';

let currentSession = null;

document.addEventListener('DOMContentLoaded', () => {
  currentSession = requireAuth('manager');
  if (!currentSession) return;

  document.getElementById('suName').textContent = currentSession.fullName;
  document.getElementById('tuName').textContent  = currentSession.fullName;

  loadDashboard();
  renderInventoryTable();
  renderOrdersTable();
  populateCategoryFilter();
  populateOrderProductSelect();
  startClock();
  checkAlerts();
});

function startClock() {
  const el = document.getElementById('topbarTime');
  const tick = () => el.textContent = new Date().toLocaleTimeString('en-PK', { hour:'2-digit', minute:'2-digit' });
  tick(); setInterval(tick, 1000);
}

function checkAlerts() {
  const low = Products.getLowStock();
  const alertEl = document.getElementById('topbarAlert');
  if (low.length > 0) {
    alertEl.classList.remove('hidden');
    document.getElementById('alertText').textContent = `${low.length} low stock`;
    alertEl.onclick = () => showPage('inventory', null);
  } else alertEl.classList.add('hidden');
}

function showPage(pageId, linkEl) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
  document.getElementById(`page-${pageId}`)?.classList.add('active');
  (linkEl || document.querySelector(`[data-page="${pageId}"]`))?.classList.add('active');
  const titles = { dashboard:'Dashboard', inventory:'Inventory Overview', orders:'Order Management', reports:'Reports & Analytics' };
  document.getElementById('pageTitle').textContent = titles[pageId] || pageId;
  const refreshMap = { dashboard: loadDashboard, inventory: renderInventoryTable, orders: renderOrdersTable };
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
  const stats = getDashboardStats();
  document.getElementById('dashStats').innerHTML = `
    <div class="stat-card">
      <div class="stat-icon" style="background:rgba(0,212,255,0.12)">📦</div>
      <div class="stat-info"><div class="stat-value">${stats.totalProducts}</div><div class="stat-label">Total Products</div></div>
    </div>
    <div class="stat-card">
      <div class="stat-icon" style="background:rgba(16,185,129,0.12)">🏭</div>
      <div class="stat-info"><div class="stat-value">${stats.totalStock.toLocaleString()}</div><div class="stat-label">Total Stock</div></div>
    </div>
    <div class="stat-card">
      <div class="stat-icon" style="background:rgba(245,158,11,0.12)">⚠️</div>
      <div class="stat-info"><div class="stat-value text-warning">${stats.lowStockCount}</div><div class="stat-label">Low Stock</div></div>
    </div>
    <div class="stat-card">
      <div class="stat-icon" style="background:rgba(124,58,237,0.12)">🛒</div>
      <div class="stat-info"><div class="stat-value">${stats.totalOrders}</div><div class="stat-label">Total Orders</div></div>
    </div>
    <div class="stat-card">
      <div class="stat-icon" style="background:rgba(59,130,246,0.12)">⏳</div>
      <div class="stat-info"><div class="stat-value text-warning">${stats.pendingOrders}</div><div class="stat-label">Pending Orders</div></div>
    </div>
    <div class="stat-card">
      <div class="stat-icon" style="background:rgba(16,185,129,0.12)">✅</div>
      <div class="stat-info"><div class="stat-value text-success">${stats.completedOrders}</div><div class="stat-label">Completed Orders</div></div>
    </div>
  `;

  // Low stock
  const lowEl = document.getElementById('lowStockList');
  lowEl.innerHTML = stats.lowStockItems.length === 0
    ? `<div class="empty-state" style="padding:2rem"><div class="empty-icon">✅</div><p>All stock levels are sufficient!</p></div>`
    : stats.lowStockItems.slice(0, 6).map(p => `
        <div class="low-stock-item">
          <div><div class="ls-name">${p.name}</div><div style="font-size:0.75rem;color:var(--text-muted)">${p.productId}</div></div>
          <div style="text-align:right"><div class="ls-stock">${p.quantity} left</div><div style="font-size:0.72rem;color:var(--text-muted)">Min: ${p.minStock}</div></div>
        </div>`).join('');

  // Pending orders
  const pendEl = document.getElementById('pendingOrdersList');
  const pending = Orders.getAll().filter(o => o.status === 'Pending').slice(0, 5);
  pendEl.innerHTML = pending.length === 0
    ? `<div class="empty-state" style="padding:2rem"><div class="empty-icon">✅</div><p>No pending orders!</p></div>`
    : pending.map(o => `
        <div class="recent-order-item">
          <div><div class="ro-id">${o.orderId}</div><div class="ro-product">${o.productName}</div></div>
          <div style="text-align:right">${getStatusBadge(o.status)}<div style="font-size:0.72rem;color:var(--text-muted);margin-top:0.2rem">Qty: ${o.quantity}</div></div>
        </div>`).join('');
  checkAlerts();
}

// ── Inventory ─────────────────────────────────────────
function populateCategoryFilter() {
  const cats = [...new Set(Products.getAll().map(p => p.category))].sort();
  const sel  = document.getElementById('invCatFilter');
  if (sel) { sel.innerHTML = '<option value="">All Categories</option>' + cats.map(c => `<option value="${c}">${c}</option>`).join(''); }
}

function renderInventoryTable() {
  const products = Products.getAll();
  const query    = (document.getElementById('invSearch')?.value || '').toLowerCase();
  const catFilt  = document.getElementById('invCatFilter')?.value || '';
  const stFilt   = document.getElementById('invStatusFilter')?.value || '';

  let items = products;
  if (query)          items = items.filter(p => p.name.toLowerCase().includes(query) || p.productId.toLowerCase().includes(query));
  if (catFilt)        items = items.filter(p => p.category === catFilt);
  if (stFilt === 'low') items = items.filter(p => p.quantity <= p.minStock);
  if (stFilt === 'ok')  items = items.filter(p => p.quantity > p.minStock);

  const totalStock = products.reduce((s, p) => s + p.quantity, 0);
  const low = products.filter(p => p.quantity <= p.minStock);
  const invStatsEl = document.getElementById('invStats');
  if (invStatsEl) {
    invStatsEl.innerHTML = `
      <div class="stat-card"><div class="stat-icon" style="background:rgba(0,212,255,0.12)">📦</div><div class="stat-info"><div class="stat-value">${products.length}</div><div class="stat-label">Products</div></div></div>
      <div class="stat-card"><div class="stat-icon" style="background:rgba(16,185,129,0.12)">🏭</div><div class="stat-info"><div class="stat-value">${totalStock.toLocaleString()}</div><div class="stat-label">Total Units</div></div></div>
      <div class="stat-card"><div class="stat-icon" style="background:rgba(245,158,11,0.12)">⚠️</div><div class="stat-info"><div class="stat-value text-warning">${low.length}</div><div class="stat-label">Low Stock</div></div></div>
      <div class="stat-card"><div class="stat-icon" style="background:rgba(16,185,129,0.12)">✅</div><div class="stat-info"><div class="stat-value text-success">${products.length - low.length}</div><div class="stat-label">Sufficient</div></div></div>
    `;
  }
  const badge = document.getElementById('invLowBadge');
  if (badge) badge.textContent = low.length > 0 ? `⚠️ ${low.length} Low Stock` : '';

  const tbody = document.getElementById('inventoryTableBody');
  tbody.innerHTML = items.length === 0
    ? `<tr><td colspan="8"><div class="empty-state"><div class="empty-icon">🏭</div><h3>No results found</h3></div></td></tr>`
    : items.map(p => {
        const pct = Math.min(Math.round((p.quantity / Math.max(p.minStock * 3, 1)) * 100), 100);
        const cls = p.quantity === 0 ? 'critical' : p.quantity <= p.minStock ? 'low' : 'ok';
        return `
          <tr>
            <td><code style="color:var(--primary);font-size:0.82rem">${p.productId}</code></td>
            <td><strong style="color:var(--text-primary)">${p.name}</strong></td>
            <td><span class="badge badge-muted">${p.category}</span></td>
            <td><strong style="color:${cls==='ok'?'var(--success)':'var(--warning)'}">${p.quantity}</strong></td>
            <td>${p.minStock}</td>
            <td><div class="stock-bar-wrap"><div class="stock-bar"><div class="stock-bar-fill ${cls}" style="width:${pct}%"></div></div><span class="stock-bar-pct">${pct}%</span></div></td>
            <td>${fmtCurrency(p.price)}</td>
            <td>${getStatusBadge(p.quantity <= p.minStock ? 'Low' : 'OK')}</td>
          </tr>`;
      }).join('');
}

// ── Orders ────────────────────────────────────────────
function populateOrderProductSelect() {
  const sel = document.getElementById('oProductId');
  if (!sel) return;
  sel.innerHTML = '<option value="">Select product…</option>' +
    Products.getAll().map(p => `<option value="${p.productId}">${p.productId} — ${p.name} (Stock: ${p.quantity})</option>`).join('');
}

function updateAvailableStock() {
  const pid = document.getElementById('oProductId').value;
  const info = document.getElementById('stockInfo');
  const avail = document.getElementById('availStock');
  if (pid) {
    const p = Products.getById(pid);
    if (p) { info.classList.remove('hidden'); avail.textContent = p.quantity; avail.style.color = p.quantity <= p.minStock ? 'var(--warning)' : 'var(--success)'; }
  } else info.classList.add('hidden');
}

function renderOrdersTable() {
  const query  = (document.getElementById('orderSearch')?.value || '').toLowerCase();
  const stFilt = document.getElementById('orderStatusFilter')?.value || '';
  let   orders = Orders.getAll();
  if (query)  orders = orders.filter(o => o.orderId.toLowerCase().includes(query) || o.productName.toLowerCase().includes(query));
  if (stFilt) orders = orders.filter(o => o.status === stFilt);

  const all = Orders.getAll();
  const statsEl = document.getElementById('orderStats');
  if (statsEl) {
    statsEl.innerHTML = `
      <div class="stat-card"><div class="stat-icon" style="background:rgba(0,212,255,0.12)">🛒</div><div class="stat-info"><div class="stat-value">${all.length}</div><div class="stat-label">Total Orders</div></div></div>
      <div class="stat-card"><div class="stat-icon" style="background:rgba(245,158,11,0.12)">⏳</div><div class="stat-info"><div class="stat-value text-warning">${all.filter(o=>o.status==='Pending').length}</div><div class="stat-label">Pending</div></div></div>
      <div class="stat-card"><div class="stat-icon" style="background:rgba(59,130,246,0.12)">🔄</div><div class="stat-info"><div class="stat-value text-primary-color">${all.filter(o=>o.status==='Processing').length}</div><div class="stat-label">Processing</div></div></div>
      <div class="stat-card"><div class="stat-icon" style="background:rgba(16,185,129,0.12)">✅</div><div class="stat-info"><div class="stat-value text-success">${all.filter(o=>o.status==='Completed').length}</div><div class="stat-label">Completed</div></div></div>
    `;
  }

  const tbody = document.getElementById('ordersTableBody');
  tbody.innerHTML = orders.length === 0
    ? `<tr><td colspan="7"><div class="empty-state"><div class="empty-icon">🛒</div><h3>No orders found</h3></div></td></tr>`
    : orders.map(o => `
        <tr>
          <td><code style="color:var(--primary)">${o.orderId}</code></td>
          <td>${o.productName}</td>
          <td>${o.quantity}</td>
          <td>${getStatusBadge(o.status)}</td>
          <td>${fmtDate(o.createdAt)}</td>
          <td style="max-width:120px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${o.note||'—'}</td>
          <td>
            <div class="actions">
              <select class="form-control" style="width:auto;padding:0.3rem 0.5rem;font-size:0.78rem"
                onchange="changeOrderStatus('${o.orderId}',this.value)">
                <option ${o.status==='Pending'    ?'selected':''} value="Pending">Pending</option>
                <option ${o.status==='Processing' ?'selected':''} value="Processing">Processing</option>
                <option ${o.status==='Completed'  ?'selected':''} value="Completed">Completed</option>
                <option ${o.status==='Cancelled'  ?'selected':''} value="Cancelled">Cancelled</option>
              </select>
            </div>
          </td>
        </tr>`).join('');

  const countEl = document.getElementById('orderCount');
  if (countEl) countEl.textContent = `Showing ${orders.length} of ${all.length} orders`;
}

function openOrderModal() {
  document.getElementById('orderForm').reset();
  document.getElementById('stockInfo').classList.add('hidden');
  populateOrderProductSelect();
  openModal('orderModal');
}

function saveOrder(e) {
  e.preventDefault();
  const res = Orders.create({
    productId:   document.getElementById('oProductId').value,
    quantity:    parseInt(document.getElementById('oQuantity').value),
    note:        document.getElementById('oNote').value.trim(),
    createdBy:   currentSession.userId,
  });
  if (!res.ok) { showToast(res.msg, 'error'); return; }
  const status = document.getElementById('oStatus').value;
  if (status !== 'Pending') Orders.updateStatus(res.orderId, status, currentSession.userId);
  showToast(res.msg, 'success');
  closeModal('orderModal');
  renderOrdersTable();
  loadDashboard();
}

function changeOrderStatus(orderId, newStatus) {
  const res = Orders.updateStatus(orderId, newStatus, currentSession.userId);
  showToast(res.ok ? res.msg : res.msg, res.ok ? 'success' : 'error');
  if (res.ok) { renderOrdersTable(); renderInventoryTable(); checkAlerts(); }
}

// ── Reports ───────────────────────────────────────────
function generateReport(type) {
  const report = Reports.generate(type, currentSession.userId);
  const d = report.data;
  let html = '';
  if (type === 'Inventory') {
    html = `<div class="report-stat-grid">
      <div class="report-stat-item"><div class="rs-val">${d.totalProducts}</div><div class="rs-lbl">Products</div></div>
      <div class="report-stat-item"><div class="rs-val">${d.totalStockUnits.toLocaleString()}</div><div class="rs-lbl">Total Units</div></div>
      <div class="report-stat-item"><div class="rs-val text-warning">${d.lowStockItems}</div><div class="rs-lbl">Low Stock</div></div>
    </div>
    <div class="table-wrapper"><table class="data-table">
      <thead><tr><th>ID</th><th>Name</th><th>Stock</th><th>Min</th><th>Status</th></tr></thead>
      <tbody>${d.items.map(i=>`<tr><td><code style="color:var(--primary)">${i.id}</code></td><td>${i.name}</td><td>${i.stock}</td><td>${i.min}</td><td>${getStatusBadge(i.status)}</td></tr>`).join('')}</tbody>
    </table></div>`;
  } else if (type === 'Sales') {
    html = `<div class="report-stat-grid">
      <div class="report-stat-item"><div class="rs-val">${d.totalOrders}</div><div class="rs-lbl">Total Orders</div></div>
      <div class="report-stat-item"><div class="rs-val text-success">${d.completed}</div><div class="rs-lbl">Completed</div></div>
      <div class="report-stat-item"><div class="rs-val text-warning">${d.pending}</div><div class="rs-lbl">Pending</div></div>
    </div>
    <div class="table-wrapper"><table class="data-table">
      <thead><tr><th>Order ID</th><th>Product</th><th>Qty</th><th>Status</th><th>Date</th></tr></thead>
      <tbody>${d.items.map(o=>`<tr><td><code style="color:var(--primary)">${o.orderId}</code></td><td>${o.productName}</td><td>${o.quantity}</td><td>${getStatusBadge(o.status)}</td><td>${fmtDate(o.createdAt)}</td></tr>`).join('')}</tbody>
    </table></div>`;
  } else if (type === 'StockMovement') {
    html = `<div class="report-stat-grid">
      <div class="report-stat-item"><div class="rs-val text-success">+${d.totalIn}</div><div class="rs-lbl">Total In</div></div>
      <div class="report-stat-item"><div class="rs-val text-danger">-${d.totalOut}</div><div class="rs-lbl">Total Out</div></div>
    </div>
    <div class="table-wrapper"><table class="data-table">
      <thead><tr><th>Type</th><th>Product</th><th>Qty</th><th>Date</th></tr></thead>
      <tbody>
        ${d.stockIn.map(r=>`<tr><td><span class="badge badge-success">IN</span></td><td>${r.productName}</td><td class="text-success">+${r.quantity}</td><td>${fmtDate(r.date)}</td></tr>`).join('')}
        ${d.stockOut.map(r=>`<tr><td><span class="badge badge-danger">OUT</span></td><td>${r.productName}</td><td class="text-danger">-${r.quantity}</td><td>${fmtDate(r.date)}</td></tr>`).join('')}
      </tbody>
    </table></div>`;
  }
  document.getElementById('reportTitle').textContent = `${type} Report — ${today()}`;
  document.getElementById('reportContent').innerHTML = html;
  document.getElementById('reportOutput').style.display = 'block';
  document.getElementById('reportOutput').scrollIntoView({ behavior:'smooth' });
  showToast(`${type} report generated!`, 'success');
}

function openModal(id)  { document.getElementById(id).classList.add('active'); }
function closeModal(id) { document.getElementById(id).classList.remove('active'); }

document.querySelectorAll('.modal-overlay').forEach(o => {
  o.addEventListener('click', e => { if (e.target === o) o.classList.remove('active'); });
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') document.querySelectorAll('.modal-overlay.active').forEach(m => m.classList.remove('active'));
});
