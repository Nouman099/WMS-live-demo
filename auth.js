/* =====================================================
   WMS — Auth & Data Engine | auth.js
   Handles: Login, Logout, Sessions, Demo Data Seed
   ===================================================== */

'use strict';

// ── Storage Keys ──────────────────────────────────────
const KEYS = {
  users:     'wms_users',
  products:  'wms_products',
  inventory: 'wms_inventory',
  stockIn:   'wms_stockin',
  stockOut:  'wms_stockout',
  orders:    'wms_orders',
  reports:   'wms_reports',
  session:   'wms_session',
};

// ── Local Storage Helpers ─────────────────────────────
const Store = {
  get: (key)       => { try { return JSON.parse(localStorage.getItem(key)) || []; } catch { return []; } },
  set: (key, val)  => localStorage.setItem(key, JSON.stringify(val)),
  getObj: (key)    => { try { return JSON.parse(localStorage.getItem(key)) || null; } catch { return null; } },
  setObj: (key, v) => localStorage.setItem(key, JSON.stringify(v)),
  remove: (key)    => localStorage.removeItem(key),
};

// ── ID Generator ──────────────────────────────────────
const genId = (prefix) => {
  const num = Date.now().toString().slice(-6);
  return `${prefix}-${num}`;
};

// ── Date Helper ───────────────────────────────────────
const today = () => new Date().toISOString().split('T')[0];
const now   = () => new Date().toLocaleString('en-PK', { timeZone: 'Asia/Karachi' });

// ═══════════════════════════════════════════════════════
//  DEMO DATA SEEDER
// ═══════════════════════════════════════════════════════
function seedDemoData() {
  // Seed Users
  if (Store.get(KEYS.users).length === 0) {
    Store.set(KEYS.users, [
      {
        userId: 'ADM-001', username: 'admin', password: 'admin123',
        role: 'admin', fullName: 'System Administrator',
        email: 'admin@wms.com', phone: '0300-1234567',
        createdAt: '2026-01-01', status: 'active'
      },
      {
        userId: 'MGR-001', username: 'manager', password: 'manager123',
        role: 'manager', fullName: 'Muhammad Haseeb',
        email: 'manager@wms.com', phone: '0300-7654321',
        createdAt: '2026-01-01', status: 'active'
      },
      {
        userId: 'STF-001', username: 'staff', password: 'staff123',
        role: 'staff', fullName: 'Toseef Arshad',
        email: 'staff@wms.com', phone: '0300-1112233',
        createdAt: '2026-01-01', status: 'active'
      },
    ]);
  }

  // Seed Products
  if (Store.get(KEYS.products).length === 0) {
    const products = [
      { productId:'P-001', name:'Rice Bag 50kg',     quantity:200, price:4500,  category:'Grains',     minStock:50,  createdAt:'2026-01-15', createdBy:'ADM-001', status:'active' },
      { productId:'P-002', name:'Wheat Flour 20kg',  quantity:45,  price:1800,  category:'Grains',     minStock:60,  createdAt:'2026-01-16', createdBy:'ADM-001', status:'active' },
      { productId:'P-003', name:'Sugar 50kg',        quantity:680, price:6000,  category:'Sweeteners', minStock:100, createdAt:'2026-01-17', createdBy:'ADM-001', status:'active' },
      { productId:'P-004', name:'Cooking Oil 16L',   quantity:320, price:3200,  category:'Oils',       minStock:80,  createdAt:'2026-01-18', createdBy:'ADM-001', status:'active' },
      { productId:'P-005', name:'Pulses 25kg',       quantity:150, price:2500,  category:'Legumes',    minStock:40,  createdAt:'2026-01-19', createdBy:'ADM-001', status:'active' },
      { productId:'P-006', name:'Salt 25kg',         quantity:30,  price:500,   category:'Spices',     minStock:50,  createdAt:'2026-01-20', createdBy:'ADM-001', status:'active' },
      { productId:'P-007', name:'Turmeric 5kg',      quantity:90,  price:1200,  category:'Spices',     minStock:25,  createdAt:'2026-01-21', createdBy:'ADM-001', status:'active' },
      { productId:'P-008', name:'Tea Leaves 10kg',   quantity:65,  price:2800,  category:'Beverages',  minStock:20,  createdAt:'2026-01-22', createdBy:'ADM-001', status:'active' },
      { productId:'P-009', name:'Tomato Paste 1kg',  quantity:180, price:350,   category:'Condiments', minStock:50,  createdAt:'2026-01-23', createdBy:'ADM-001', status:'active' },
      { productId:'P-010', name:'Chickpeas 25kg',    quantity:22,  price:2200,  category:'Legumes',    minStock:30,  createdAt:'2026-01-24', createdBy:'ADM-001', status:'active' },
      { productId:'P-011', name:'Maize Corn 50kg',   quantity:110, price:3000,  category:'Grains',     minStock:40,  createdAt:'2026-02-01', createdBy:'STF-001', status:'active' },
      { productId:'P-012', name:'Dried Mango Powder',quantity:55,  price:900,   category:'Spices',     minStock:20,  createdAt:'2026-02-05', createdBy:'STF-001', status:'active' },
    ];
    Store.set(KEYS.products, products);

    // Seed Inventory mirror
    const inventory = products.map(p => ({
      inventoryId: `INV-${p.productId.split('-')[1]}`,
      productId: p.productId,
      currentStock: p.quantity,
      minLevel: p.minStock,
      lastUpdated: today(),
    }));
    Store.set(KEYS.inventory, inventory);
  }

  // Seed Stock-In Records
  if (Store.get(KEYS.stockIn).length === 0) {
    Store.set(KEYS.stockIn, [
      { stockInId:'SI-001', productId:'P-001', productName:'Rice Bag 50kg',    quantity:100, date:'2026-05-01', performedBy:'STF-001', note:'Regular restock' },
      { stockInId:'SI-002', productId:'P-003', productName:'Sugar 50kg',        quantity:200, date:'2026-05-03', performedBy:'STF-001', note:'Bulk purchase' },
      { stockInId:'SI-003', productId:'P-004', productName:'Cooking Oil 16L',   quantity:80,  date:'2026-05-05', performedBy:'STF-001', note:'Weekly delivery' },
      { stockInId:'SI-004', productId:'P-008', productName:'Tea Leaves 10kg',   quantity:30,  date:'2026-05-08', performedBy:'STF-001', note:'Supplier delivery' },
      { stockInId:'SI-005', productId:'P-011', productName:'Maize Corn 50kg',   quantity:60,  date:'2026-05-12', performedBy:'STF-001', note:'New batch' },
    ]);
  }

  // Seed Stock-Out Records
  if (Store.get(KEYS.stockOut).length === 0) {
    Store.set(KEYS.stockOut, [
      { stockOutId:'SO-001', productId:'P-001', productName:'Rice Bag 50kg',   quantity:50,  date:'2026-05-02', performedBy:'STF-001', note:'Customer order' },
      { stockOutId:'SO-002', productId:'P-003', productName:'Sugar 50kg',       quantity:120, date:'2026-05-04', performedBy:'STF-001', note:'Bulk dispatch' },
      { stockOutId:'SO-003', productId:'P-005', productName:'Pulses 25kg',      quantity:30,  date:'2026-05-06', performedBy:'STF-001', note:'Store transfer' },
      { stockOutId:'SO-004', productId:'P-009', productName:'Tomato Paste 1kg', quantity:60,  date:'2026-05-10', performedBy:'STF-001', note:'Order fulfillment' },
    ]);
  }

  // Seed Orders
  if (Store.get(KEYS.orders).length === 0) {
    Store.set(KEYS.orders, [
      { orderId:'ORD-001', productId:'P-001', productName:'Rice Bag 50kg',    quantity:80,  status:'Completed', createdBy:'MGR-001', createdAt:'2026-05-10', updatedAt:'2026-05-12', note:'Urgent order' },
      { orderId:'ORD-002', productId:'P-003', productName:'Sugar 50kg',        quantity:50,  status:'Pending',   createdBy:'MGR-001', createdAt:'2026-05-15', updatedAt:'2026-05-15', note:'Weekly supply' },
      { orderId:'ORD-003', productId:'P-004', productName:'Cooking Oil 16L',   quantity:40,  status:'Processing',createdBy:'MGR-001', createdAt:'2026-05-18', updatedAt:'2026-05-19', note:'Restaurant order' },
      { orderId:'ORD-004', productId:'P-002', productName:'Wheat Flour 20kg',  quantity:30,  status:'Pending',   createdBy:'MGR-001', createdAt:'2026-05-20', updatedAt:'2026-05-20', note:'Bakery order' },
      { orderId:'ORD-005', productId:'P-007', productName:'Turmeric 5kg',       quantity:20,  status:'Cancelled', createdBy:'MGR-001', createdAt:'2026-05-22', updatedAt:'2026-05-23', note:'Customer cancelled' },
    ]);
  }
}

// ═══════════════════════════════════════════════════════
//  AUTHENTICATION
// ═══════════════════════════════════════════════════════

/**
 * Login a user by username/password
 * @returns {object|null} user object or null
 */
function loginUser(username, password) {
  const users = Store.get(KEYS.users);
  return users.find(u =>
    u.username.toLowerCase() === username.toLowerCase() &&
    u.password === password &&
    u.status === 'active'
  ) || null;
}

/**
 * Save current session to localStorage
 */
function saveSession(user) {
  Store.setObj(KEYS.session, {
    userId:    user.userId,
    username:  user.username,
    fullName:  user.fullName,
    role:      user.role,
    email:     user.email,
    loginTime: now(),
  });
}

/**
 * Get current logged-in session
 */
function getSession() {
  return Store.getObj(KEYS.session);
}

/**
 * Clear session (logout)
 */
function clearSession() {
  Store.remove(KEYS.session);
}

/**
 * Redirect to the correct portal based on role
 */
function redirectToPortal(role) {
  const portals = {
    admin:   'admin.html',
    manager: 'manager.html',
    staff:   'staff.html',
  };
  window.location.href = portals[role] || 'index.html';
}

/**
 * Guard: Call at top of portal pages to enforce login
 */
function requireAuth(requiredRole) {
  const session = getSession();
  if (!session) {
    window.location.href = 'index.html';
    return null;
  }
  if (requiredRole && session.role !== requiredRole) {
    window.location.href = 'index.html';
    return null;
  }
  return session;
}

/**
 * Logout: clear session & redirect to landing
 */
function logout() {
  clearSession();
  window.location.href = 'index.html';
}

// ═══════════════════════════════════════════════════════
//  TOAST NOTIFICATION SYSTEM
// ═══════════════════════════════════════════════════════
function showToast(message, type = 'info', duration = 4000) {
  const icons = { success:'✅', error:'❌', warning:'⚠️', info:'ℹ️' };
  const container = document.getElementById('toastContainer');
  if (!container) return;

  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  toast.innerHTML = `<span class="toast-icon">${icons[type]}</span><span>${message}</span>`;
  container.appendChild(toast);

  setTimeout(() => {
    toast.style.animation = 'fadeOut 0.3s ease forwards';
    setTimeout(() => toast.remove(), 300);
  }, duration);
}

// ═══════════════════════════════════════════════════════
//  PRODUCT UTILITIES (shared across portals)
// ═══════════════════════════════════════════════════════
const Products = {
  getAll:    ()      => Store.get(KEYS.products),
  getById:   (id)    => Store.get(KEYS.products).find(p => p.productId === id),
  save:      (list)  => Store.set(KEYS.products, list),

  add(product) {
    const list = this.getAll();
    // Enforce unique productId
    if (list.find(p => p.productId === product.productId)) return false;
    list.push(product);
    this.save(list);
    // Sync inventory
    Inventory.add({ productId: product.productId, currentStock: product.quantity, minLevel: product.minStock });
    return true;
  },

  update(updatedProduct) {
    const list = this.getAll();
    const idx = list.findIndex(p => p.productId === updatedProduct.productId);
    if (idx === -1) return false;
    list[idx] = { ...list[idx], ...updatedProduct };
    this.save(list);
    return true;
  },

  delete(productId) {
    const list = this.getAll().filter(p => p.productId !== productId);
    this.save(list);
    Inventory.remove(productId);
  },

  search(query) {
    const q = query.toLowerCase();
    return this.getAll().filter(p =>
      p.productId.toLowerCase().includes(q) ||
      p.name.toLowerCase().includes(q) ||
      p.category.toLowerCase().includes(q)
    );
  },

  getLowStock() {
    return this.getAll().filter(p => p.quantity <= p.minStock);
  },

  getNextId() {
    const list = this.getAll();
    if (list.length === 0) return 'P-001';
    const nums = list.map(p => parseInt(p.productId.split('-')[1]) || 0);
    return `P-${String(Math.max(...nums) + 1).padStart(3, '0')}`;
  }
};

// ── Inventory Utilities ───────────────────────────────
const Inventory = {
  getAll:   ()     => Store.get(KEYS.inventory),
  getById:  (pid)  => Store.get(KEYS.inventory).find(i => i.productId === pid),
  save:     (list) => Store.set(KEYS.inventory, list),

  add({ productId, currentStock, minLevel }) {
    const list = this.getAll();
    const num = productId.split('-')[1];
    list.push({ inventoryId: `INV-${num}`, productId, currentStock, minLevel, lastUpdated: today() });
    this.save(list);
  },

  update(productId, newStock) {
    const list = this.getAll();
    const idx = list.findIndex(i => i.productId === productId);
    if (idx !== -1) {
      list[idx].currentStock = newStock;
      list[idx].lastUpdated  = today();
      this.save(list);
    }
    // Also update product quantity
    const products = Store.get(KEYS.products);
    const pidx = products.findIndex(p => p.productId === productId);
    if (pidx !== -1) {
      products[pidx].quantity = newStock;
      Store.set(KEYS.products, products);
    }
  },

  remove(productId) {
    const list = this.getAll().filter(i => i.productId !== productId);
    this.save(list);
  }
};

// ── Stock-In / Stock-Out Utilities ────────────────────
const StockIn = {
  getAll:  ()     => Store.get(KEYS.stockIn),
  save:    (list) => Store.set(KEYS.stockIn, list),

  record({ productId, quantity, note, performedBy }) {
    const product = Products.getById(productId);
    if (!product) return { ok: false, msg: 'Product not found' };
    const qty = parseInt(quantity);
    if (qty <= 0) return { ok: false, msg: 'Quantity must be positive' };

    const newStock = product.quantity + qty;
    Inventory.update(productId, newStock);

    const list = this.getAll();
    const id = `SI-${String(list.length + 1).padStart(3, '0')}`;
    list.push({ stockInId: id, productId, productName: product.name, quantity: qty, date: today(), performedBy, note: note || '' });
    this.save(list);
    return { ok: true, newStock, msg: `Stock increased to ${newStock}` };
  }
};

const StockOut = {
  getAll:  ()     => Store.get(KEYS.stockOut),
  save:    (list) => Store.set(KEYS.stockOut, list),

  record({ productId, quantity, note, performedBy }) {
    const product = Products.getById(productId);
    if (!product) return { ok: false, msg: 'Product not found' };
    const qty = parseInt(quantity);
    if (qty <= 0) return { ok: false, msg: 'Quantity must be positive' };
    // Business Rule: Stock cannot go negative
    if (product.quantity < qty) return { ok: false, msg: `Insufficient stock. Available: ${product.quantity}` };

    const newStock = product.quantity - qty;
    Inventory.update(productId, newStock);

    const list = this.getAll();
    const id = `SO-${String(list.length + 1).padStart(3, '0')}`;
    list.push({ stockOutId: id, productId, productName: product.name, quantity: qty, date: today(), performedBy, note: note || '' });
    this.save(list);
    return { ok: true, newStock, msg: `Stock decreased to ${newStock}` };
  }
};

// ── Order Utilities ───────────────────────────────────
const Orders = {
  getAll:   ()     => Store.get(KEYS.orders),
  getById:  (id)   => Store.get(KEYS.orders).find(o => o.orderId === id),
  save:     (list) => Store.set(KEYS.orders, list),

  create({ productId, quantity, note, createdBy }) {
    const product = Products.getById(productId);
    if (!product) return { ok: false, msg: 'Product not found' };
    const qty = parseInt(quantity);
    // Business Rule: Cannot order more than available stock
    if (product.quantity < qty) return { ok: false, msg: `Insufficient stock. Available: ${product.quantity}` };

    const list = this.getAll();
    const id   = `ORD-${String(list.length + 1).padStart(3, '0')}`;
    list.push({
      orderId: id, productId, productName: product.name, quantity: qty,
      status: 'Pending', createdBy, createdAt: today(), updatedAt: today(), note: note || ''
    });
    this.save(list);
    return { ok: true, orderId: id, msg: `Order ${id} created successfully` };
  },

  updateStatus(orderId, newStatus, updatedBy) {
    const list  = this.getAll();
    const idx   = list.findIndex(o => o.orderId === orderId);
    if (idx === -1) return { ok: false, msg: 'Order not found' };

    // Business Rule: Complete order = deduct stock
    if (newStatus === 'Completed' && list[idx].status !== 'Completed') {
      const result = StockOut.record({
        productId: list[idx].productId,
        quantity:  list[idx].quantity,
        note:      `Order ${orderId} fulfilled`,
        performedBy: updatedBy
      });
      if (!result.ok) return result;
    }

    list[idx].status    = newStatus;
    list[idx].updatedAt = today();
    this.save(list);
    return { ok: true, msg: `Order ${orderId} updated to ${newStatus}` };
  },

  delete(orderId) {
    const list = this.getAll().filter(o => o.orderId !== orderId);
    this.save(list);
  },

  getNextId() {
    const list = this.getAll();
    if (list.length === 0) return 'ORD-001';
    const nums = list.map(o => parseInt(o.orderId.split('-')[1]) || 0);
    return `ORD-${String(Math.max(...nums) + 1).padStart(3, '0')}`;
  }
};

// ── User Utilities (Admin only) ───────────────────────
const Users = {
  getAll:   ()     => Store.get(KEYS.users),
  getById:  (id)   => Store.get(KEYS.users).find(u => u.userId === id),
  save:     (list) => Store.set(KEYS.users, list),

  add(user) {
    const list = this.getAll();
    if (list.find(u => u.username === user.username)) return { ok: false, msg: 'Username already exists' };
    list.push(user);
    this.save(list);
    return { ok: true };
  },

  update(updated) {
    const list = this.getAll();
    const idx = list.findIndex(u => u.userId === updated.userId);
    if (idx === -1) return { ok: false, msg: 'User not found' };
    list[idx] = { ...list[idx], ...updated };
    this.save(list);
    return { ok: true };
  },

  delete(userId) {
    // Cannot delete admin
    const user = this.getById(userId);
    if (user && user.role === 'admin') return { ok: false, msg: 'Cannot delete admin account' };
    const list = this.getAll().filter(u => u.userId !== userId);
    this.save(list);
    return { ok: true };
  },

  getNextId(role) {
    const list = this.getAll();
    const prefix = role === 'admin' ? 'ADM' : role === 'manager' ? 'MGR' : 'STF';
    const same = list.filter(u => u.userId.startsWith(prefix));
    return `${prefix}-${String(same.length + 1).padStart(3, '0')}`;
  }
};

// ── Reports Utilities ─────────────────────────────────
const Reports = {
  getAll:  ()     => Store.get(KEYS.reports),
  save:    (list) => Store.set(KEYS.reports, list),

  generate(type, generatedBy) {
    let data = {};
    if (type === 'Inventory') {
      const products = Products.getAll();
      data = {
        totalProducts: products.length,
        totalStockUnits: products.reduce((s, p) => s + p.quantity, 0),
        lowStockItems: products.filter(p => p.quantity <= p.minStock).length,
        categories: [...new Set(products.map(p => p.category))].length,
        items: products.map(p => ({ id: p.productId, name: p.name, stock: p.quantity, min: p.minStock, status: p.quantity <= p.minStock ? 'Low' : 'OK' }))
      };
    } else if (type === 'Sales') {
      const orders = Orders.getAll();
      data = {
        totalOrders: orders.length,
        completed:   orders.filter(o => o.status === 'Completed').length,
        pending:     orders.filter(o => o.status === 'Pending').length,
        cancelled:   orders.filter(o => o.status === 'Cancelled').length,
        items: orders
      };
    } else if (type === 'StockMovement') {
      data = {
        stockIn:  StockIn.getAll(),
        stockOut: StockOut.getAll(),
        totalIn:  StockIn.getAll().reduce((s, r) => s + r.quantity, 0),
        totalOut: StockOut.getAll().reduce((s, r) => s + r.quantity, 0),
      };
    }

    const list = this.getAll();
    const id = `RPT-${String(list.length + 1).padStart(3, '0')}`;
    list.push({ reportId: id, type, generatedBy, generatedDate: today(), data });
    this.save(list);
    return { id, type, data };
  }
};

// ── Dashboard Stats ───────────────────────────────────
function getDashboardStats() {
  const products  = Products.getAll();
  const orders    = Orders.getAll();
  const stockIn   = StockIn.getAll();
  const stockOut  = StockOut.getAll();
  const users     = Users.getAll();
  const lowStock  = Products.getLowStock();

  return {
    totalProducts:   products.length,
    totalStock:      products.reduce((s, p) => s + p.quantity, 0),
    lowStockCount:   lowStock.length,
    totalOrders:     orders.length,
    pendingOrders:   orders.filter(o => o.status === 'Pending').length,
    completedOrders: orders.filter(o => o.status === 'Completed').length,
    totalStockIn:    stockIn.reduce((s, r) => s + r.quantity, 0),
    totalStockOut:   stockOut.reduce((s, r) => s + r.quantity, 0),
    totalUsers:      users.length,
    recentStockIn:   stockIn.slice(-5).reverse(),
    recentOrders:    orders.slice(-5).reverse(),
    lowStockItems:   lowStock,
    categories:      [...new Set(products.map(p => p.category))],
  };
}

// ── Confirm Dialog ────────────────────────────────────
function confirmAction(message, onConfirm) {
  const overlay = document.createElement('div');
  overlay.className = 'modal-overlay active';
  overlay.innerHTML = `
    <div class="modal" style="max-width:380px">
      <div class="modal-header">
        <span class="modal-title">⚠️ Confirm Action</span>
      </div>
      <p style="color:var(--text-secondary);margin-bottom:1.5rem">${message}</p>
      <div class="modal-footer">
        <button class="btn btn-outline" onclick="this.closest('.modal-overlay').remove()">Cancel</button>
        <button class="btn btn-danger" id="confirmOkBtn">Yes, Proceed</button>
      </div>
    </div>`;
  document.body.appendChild(overlay);
  overlay.querySelector('#confirmOkBtn').addEventListener('click', () => {
    overlay.remove();
    onConfirm();
  });
  overlay.addEventListener('click', (e) => { if (e.target === overlay) overlay.remove(); });
}

// ── Format Helpers ────────────────────────────────────
function fmtCurrency(amount) {
  return `PKR ${Number(amount).toLocaleString('en-PK')}`;
}

function fmtDate(dateStr) {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  return d.toLocaleDateString('en-PK', { day: '2-digit', month: 'short', year: 'numeric' });
}

function getStatusBadge(status) {
  const map = {
    'Pending':    'badge-warning',
    'Processing': 'badge-info',
    'Completed':  'badge-success',
    'Cancelled':  'badge-danger',
    'active':     'badge-success',
    'inactive':   'badge-muted',
    'OK':         'badge-success',
    'Low':        'badge-warning',
  };
  return `<span class="badge ${map[status] || 'badge-muted'}">${status}</span>`;
}

// ── Initialize on every page ──────────────────────────
(function init() {
  seedDemoData();
})();
