import { CATALOG_CATEGORIES, CATALOG_PRODUCTS, WHATSAPP_NUMBER } from './products.js';

const SESSION_PIN_KEY = 'kawandigi_store_admin_pin';
let adminPin = sessionStorage.getItem(SESSION_PIN_KEY) || '';
let storeProducts = [...CATALOG_PRODUCTS];
let storeSettings = {
    whatsapp_number: WHATSAPP_NUMBER,
    price_promo_1dev: 69000,
    price_original_1dev: 399000,
    price_promo_alldev: 99000,
    price_original_alldev: 699000
};
let allLicenses = [];
let allMembers = [];
let allOrders = [];
let allVouchers = [];

function showToast(msg, isError = false) {
    const el = document.getElementById('admin-toast');
    if (!el) return;
    el.textContent = msg;
    el.className = `fixed bottom-5 right-5 z-50 px-4 py-3 rounded-xl text-white text-xs font-bold shadow-2xl ${isError ? 'bg-rose-600' : 'bg-emerald-600'}`;
    el.classList.remove('hidden');
    clearTimeout(window.__kdToastTimer);
    window.__kdToastTimer = setTimeout(() => el.classList.add('hidden'), 3200);
}

function formatRupiah(num) {
    return 'Rp ' + Number(num || 0).toLocaleString('id-ID');
}

function normalizeWaPhone(raw) {
    let p = String(raw || '').replace(/[^0-9]/g, '');
    if (p.startsWith('0')) p = '62' + p.slice(1);
    return p;
}

function initTheme() {
    const html = document.documentElement;
    const saved = localStorage.getItem('kawandigi_store_theme');
    if (saved === 'light') html.classList.remove('dark');
    else html.classList.add('dark');

    document.getElementById('btn-theme-toggle')?.addEventListener('click', () => {
        const isDark = html.classList.toggle('dark');
        localStorage.setItem('kawandigi_store_theme', isDark ? 'dark' : 'light');
        if (window.lucide) window.lucide.createIcons();
    });
}

async function apiFetch(path, options = {}) {
    const headers = {
        'Content-Type': 'application/json',
        'X-Admin-Pin': adminPin,
        ...(options.headers || {})
    };
    const res = await fetch(path, { ...options, headers });
    const data = await res.json();
    if (res.status === 401) {
        sessionStorage.removeItem(SESSION_PIN_KEY);
        adminPin = '';
        document.getElementById('admin-app')?.classList.add('hidden');
        document.getElementById('admin-login-gate')?.classList.remove('hidden');
        throw new Error(data.message || 'Sesi berakhir. Silakan login kembali.');
    }
    return data;
}

// =========================================================================
// AUTHENTICATION
// =========================================================================
async function attemptLogin(pin) {
    const res = await fetch('/api/store/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pin })
    });
    const data = await res.json();
    if (!res.ok || data.status !== 'success') {
        throw new Error(data.message || 'PIN Admin salah.');
    }
    adminPin = pin;
    sessionStorage.setItem(SESSION_PIN_KEY, pin);
    document.getElementById('admin-login-gate')?.classList.add('hidden');
    document.getElementById('admin-app')?.classList.remove('hidden');
    await loadAllDashboardData();
}

function initAuth() {
    const form = document.getElementById('admin-login-form');
    const errEl = document.getElementById('admin-login-error');

    form?.addEventListener('submit', async (e) => {
        e.preventDefault();
        errEl?.classList.add('hidden');
        const pin = document.getElementById('admin-pin-input')?.value.trim() || '';
        const btn = document.getElementById('btn-admin-login');
        if (btn) { btn.disabled = true; btn.textContent = 'Memverifikasi...'; }
        try {
            await attemptLogin(pin);
        } catch (err) {
            if (errEl) {
                errEl.textContent = err.message;
                errEl.classList.remove('hidden');
            }
        } finally {
            if (btn) { btn.disabled = false; btn.textContent = 'Masuk ke Dashboard'; }
        }
    });

    document.getElementById('btn-admin-logout')?.addEventListener('click', () => {
        sessionStorage.removeItem(SESSION_PIN_KEY);
        adminPin = '';
        document.getElementById('admin-app')?.classList.add('hidden');
        document.getElementById('admin-login-gate')?.classList.remove('hidden');
        document.getElementById('admin-pin-input').value = '';
    });

    if (adminPin) {
        attemptLogin(adminPin).catch(() => {});
    }
}

// =========================================================================
// TABS & DATA LOADING
// =========================================================================
function initTabs() {
    const tabs = document.querySelectorAll('.admin-tab');
    const panels = document.querySelectorAll('.admin-panel');

    tabs.forEach(tab => {
        tab.addEventListener('click', () => {
            const target = tab.dataset.tab;
            tabs.forEach(t => {
                t.classList.remove('active', 'bg-[#5551FA]', 'text-white');
                t.classList.add('bg-white', 'dark:bg-[#1B1B3A]', 'text-slate-600', 'dark:text-slate-300', 'border', 'border-slate-200', 'dark:border-slate-800');
            });
            tab.classList.add('active', 'bg-[#5551FA]', 'text-white');
            tab.classList.remove('bg-white', 'dark:bg-[#1B1B3A]', 'text-slate-600', 'dark:text-slate-300', 'border', 'border-slate-200', 'dark:border-slate-800');

            panels.forEach(p => p.classList.add('hidden'));
            document.getElementById(`panel-${target}`)?.classList.remove('hidden');
        });
    });
}

async function loadAllDashboardData() {
    await Promise.all([
        loadOrders(),
        loadStoreCatalog(),
        loadVouchers(),
        loadLicenses(),
        loadMembers()
    ]);
    updateOverviewStats();
    if (window.lucide) window.lucide.createIcons();
}

function updateOverviewStats() {
    document.getElementById('stat-total-products').textContent = storeProducts.length;
    document.getElementById('stat-active-licenses').textContent = allLicenses.filter(l => l.status === 'active').length;
    document.getElementById('stat-unused-licenses').textContent = allLicenses.filter(l => l.status === 'unused').length;
    document.getElementById('stat-total-members').textContent = allMembers.length;

    const pendingCount = allOrders.filter(o => o.status === 'pending').length;
    const badge = document.getElementById('badge-pending-orders');
    if (badge) {
        badge.textContent = pendingCount;
        badge.classList.toggle('hidden', pendingCount === 0);
    }
}

// =========================================================================
// TAB 0: PESANAN MASUK (ORDERS)
// =========================================================================
async function loadOrders() {
    try {
        const res = await apiFetch('/api/store/admin/orders');
        if (res.status === 'success' && Array.isArray(res.data)) {
            allOrders = res.data;
            renderOrdersTable();
        }
    } catch (e) {
        console.warn('Load orders error:', e);
    }
}

function renderOrdersTable() {
    const tbody = document.getElementById('admin-orders-body');
    if (!tbody) return;

    const statusFilter = document.getElementById('filter-order-status')?.value || 'all';
    const q = (document.getElementById('search-order')?.value || '').trim().toLowerCase();

    const filtered = allOrders.filter(o => {
        const matchStatus = statusFilter === 'all' || o.status === statusFilter;
        const matchSearch = !q ||
            (o.order_id || '').toLowerCase().includes(q) ||
            (o.customer_name || '').toLowerCase().includes(q) ||
            (o.customer_email || '').toLowerCase().includes(q) ||
            String(o.final_amount || '').includes(q);
        return matchStatus && matchSearch;
    });

    if (filtered.length === 0) {
        tbody.innerHTML = `<tr><td colspan="6" class="py-6 text-center text-slate-400">Belum ada pesanan.</td></tr>`;
        return;
    }

    tbody.innerHTML = filtered.map(o => {
        const dateStr = o.created_at ? new Date(o.created_at).toLocaleString('id-ID', { dateStyle: 'short', timeStyle: 'short' }) : '-';
        let statusBadge = '<span class="px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-500 font-bold text-[10px]">Pending</span>';
        if (o.status === 'paid') statusBadge = '<span class="px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-500 font-bold text-[10px]">Lunas</span>';
        if (o.status === 'cancelled') statusBadge = '<span class="px-2 py-0.5 rounded-full bg-rose-500/15 text-rose-500 font-bold text-[10px]">Dibatalkan</span>';

        const custWa = normalizeWaPhone(o.customer_wa);
        const waReplyText = o.license_key
            ? `Halo Kak ${o.customer_name}, pembayaran untuk *${o.product_name} (${o.package_name})* (Invoice ${o.order_id}) sudah kami terima!\n\nBerikut Kode Lisensi Anda:\n*${o.license_key}*\n\nSilakan login dengan email Google (${o.customer_email}) di https://tools.kawandigi.site lalu masukkan kode lisensi di menu Toko VIP / Lisensi. Terima kasih!`
            : `Halo Kak ${o.customer_name}, pembayaran untuk *${o.product_name}* (Invoice ${o.order_id}) sudah kami konfirmasi! Berikut akses produk Anda: `;

        return `
            <tr class="hover:bg-slate-50 dark:hover:bg-slate-800/30 align-top">
                <td class="py-3 pr-3">
                    <div class="font-mono font-bold text-[#5551FA] dark:text-[#A6A1FD]">${o.order_id}</div>
                    <div class="text-[10px] text-slate-400 mt-0.5">${dateStr}</div>
                </td>
                <td class="py-3 px-3">
                    <div class="font-bold">${o.customer_name}</div>
                    <div class="text-[10px] text-slate-500 font-mono">${o.customer_email}</div>
                    <div class="text-[10px] text-slate-500">${o.customer_wa}</div>
                </td>
                <td class="py-3 px-3">
                    <div class="font-bold">${o.product_name}</div>
                    <div class="text-[10px] text-slate-500">${o.package_name || '-'}</div>
                    ${o.voucher_code ? `<span class="inline-block mt-0.5 px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-500 text-[9px] font-bold">Voucher: ${o.voucher_code} (-${formatRupiah(o.discount_amount)})</span>` : ''}
                </td>
                <td class="py-3 px-3">
                    <div class="font-mono font-black text-sm text-[#1E1B4B] dark:text-white">${formatRupiah(o.final_amount)}</div>
                    ${o.unique_code > 0 ? `<div class="text-[10px] text-emerald-500 font-semibold">Kode unik: -${formatRupiah(o.unique_code)}</div>` : ''}
                </td>
                <td class="py-3 px-3 space-y-1">
                    <div>${statusBadge}</div>
                    ${o.license_key ? `<div class="font-mono text-[10px] font-bold text-[#5551FA] dark:text-[#A6A1FD] select-all">${o.license_key}</div>` : ''}
                </td>
                <td class="py-3 pl-3 text-right">
                    <div class="flex flex-wrap justify-end gap-1.5">
                        ${o.status === 'pending' ? `
                            <button type="button" data-approve-lic="${o.order_id}" class="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-[10px]">
                                Approve + Lisensi
                            </button>
                            <button type="button" data-approve-only="${o.order_id}" class="px-2.5 py-1.5 rounded-lg bg-[#5551FA] hover:bg-[#3B38D4] text-white font-bold text-[10px]">
                                Approve Saja
                            </button>
                            <button type="button" data-cancel-order="${o.order_id}" class="px-2.5 py-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-500 font-bold text-[10px]">
                                Batal
                            </button>
                        ` : o.status === 'paid' && custWa ? `
                            <a href="https://wa.me/${custWa}?text=${encodeURIComponent(waReplyText)}" target="_blank" rel="noopener noreferrer" class="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-[10px] inline-flex items-center gap-1">
                                <i data-lucide="message-circle" class="w-3 h-3"></i>
                                <span>Kirim ke WA</span>
                            </a>
                        ` : `
                            <button type="button" data-del-order="${o.order_id}" class="px-2.5 py-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-500 font-bold text-[10px]">
                                Hapus
                            </button>
                        `}
                    </div>
                </td>
            </tr>
        `;
    }).join('');

    tbody.querySelectorAll('[data-approve-lic]').forEach(btn => {
        btn.addEventListener('click', () => approveOrder(btn.dataset.approveLic, true));
    });
    tbody.querySelectorAll('[data-approve-only]').forEach(btn => {
        btn.addEventListener('click', () => approveOrder(btn.dataset.approveOnly, false));
    });
    tbody.querySelectorAll('[data-cancel-order]').forEach(btn => {
        btn.addEventListener('click', () => cancelOrder(btn.dataset.cancelOrder, false));
    });
    tbody.querySelectorAll('[data-del-order]').forEach(btn => {
        btn.addEventListener('click', () => cancelOrder(btn.dataset.delOrder, true));
    });

    if (window.lucide) window.lucide.createIcons();
}

async function approveOrder(orderId, generateLicense) {
    try {
        const res = await apiFetch('/api/store/admin/orders/approve', {
            method: 'POST',
            body: JSON.stringify({ order_id: orderId, generate_license: generateLicense })
        });
        if (res.status === 'success') {
            showToast(res.data.license_key ? `Order lunas! Lisensi ${res.data.license_key} diterbitkan.` : 'Order berhasil di-approve!');
            await Promise.all([loadOrders(), loadLicenses()]);
            updateOverviewStats();
        }
    } catch (e) { showToast(e.message, true); }
}

async function cancelOrder(orderId, hardDelete) {
    if (!confirm(hardDelete ? `Hapus permanen order ${orderId}?` : `Batalkan order ${orderId}?`)) return;
    try {
        await apiFetch('/api/store/admin/orders/cancel', {
            method: 'POST',
            body: JSON.stringify({ order_id: orderId, hard_delete: hardDelete })
        });
        showToast(hardDelete ? 'Order dihapus.' : 'Order dibatalkan.');
        await loadOrders();
        updateOverviewStats();
    } catch (e) { showToast(e.message, true); }
}

function initOrderControls() {
    document.getElementById('filter-order-status')?.addEventListener('change', renderOrdersTable);
    document.getElementById('search-order')?.addEventListener('input', renderOrdersTable);
    document.getElementById('btn-refresh-orders')?.addEventListener('click', async () => {
        await loadOrders();
        updateOverviewStats();
        showToast('Daftar pesanan diperbarui.');
    });
}

// =========================================================================
// TAB: VOUCHER DISKON
// =========================================================================
async function loadVouchers() {
    try {
        const res = await apiFetch('/api/store/admin/vouchers');
        if (res.status === 'success' && Array.isArray(res.data)) {
            allVouchers = res.data;
            renderVouchersTable();
        }
    } catch (e) {
        console.warn('Load vouchers error:', e);
    }
}

function renderVouchersTable() {
    const tbody = document.getElementById('admin-vouchers-body');
    if (!tbody) return;

    if (allVouchers.length === 0) {
        tbody.innerHTML = `<tr><td colspan="5" class="py-6 text-center text-slate-400">Belum ada kode voucher.</td></tr>`;
        return;
    }

    tbody.innerHTML = allVouchers.map(v => {
        const discLabel = v.discount_type === 'percent' ? `${v.discount_value}%` : formatRupiah(v.discount_value);
        const usageLabel = v.max_uses > 0 ? `${v.used_count} / ${v.max_uses}` : `${v.used_count} / ∞`;
        const statusBadge = v.active
            ? '<span class="px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-500 font-bold text-[10px]">Aktif</span>'
            : '<span class="px-2 py-0.5 rounded-full bg-slate-500/15 text-slate-400 font-bold text-[10px]">Nonaktif</span>';

        return `
            <tr class="hover:bg-slate-50 dark:hover:bg-slate-800/30">
                <td class="py-2.5 pr-3 font-mono font-black text-[#5551FA] dark:text-[#A6A1FD]">${v.code}</td>
                <td class="py-2.5 px-3 font-bold">${discLabel}</td>
                <td class="py-2.5 px-3 font-mono">${usageLabel}</td>
                <td class="py-2.5 px-3">${statusBadge}</td>
                <td class="py-2.5 pl-3 text-right space-x-1.5">
                    <button type="button" data-toggle-v="${v.code}" class="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 font-bold text-[10px]">
                        ${v.active ? 'Nonaktifkan' : 'Aktifkan'}
                    </button>
                    <button type="button" data-del-v="${v.code}" class="px-2.5 py-1 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-500 font-bold text-[10px]">
                        Hapus
                    </button>
                </td>
            </tr>
        `;
    }).join('');

    tbody.querySelectorAll('[data-toggle-v]').forEach(btn => {
        btn.addEventListener('click', async () => {
            const v = allVouchers.find(x => x.code === btn.dataset.toggleV);
            if (!v) return;
            await apiFetch('/api/store/admin/vouchers/save', {
                method: 'POST',
                body: JSON.stringify({ ...v, active: !v.active })
            });
            await loadVouchers();
            showToast(`Voucher ${v.code} diperbarui.`);
        });
    });

    tbody.querySelectorAll('[data-del-v]').forEach(btn => {
        btn.addEventListener('click', async () => {
            const code = btn.dataset.delV;
            if (!confirm(`Hapus voucher ${code}?`)) return;
            await apiFetch('/api/store/admin/vouchers/delete', {
                method: 'POST',
                body: JSON.stringify({ code })
            });
            await loadVouchers();
            showToast(`Voucher ${code} dihapus.`);
        });
    });
}

function initVoucherForm() {
    document.getElementById('form-add-voucher')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const code = document.getElementById('v-code').value.trim().toUpperCase();
        const discount_type = document.getElementById('v-type').value;
        const discount_value = parseInt(document.getElementById('v-value').value, 10) || 0;
        const max_uses = parseInt(document.getElementById('v-max-uses').value, 10) || 0;

        try {
            const res = await apiFetch('/api/store/admin/vouchers/save', {
                method: 'POST',
                body: JSON.stringify({ code, discount_type, discount_value, max_uses, active: true })
            });
            if (res.status === 'success') {
                document.getElementById('form-add-voucher').reset();
                await loadVouchers();
                showToast(`Voucher ${res.code} berhasil disimpan!`);
            }
        } catch (err) { showToast(err.message, true); }
    });
}

// =========================================================================
// TAB 1: PRODUK TOKO
// =========================================================================
async function loadStoreCatalog() {
    try {
        const res = await fetch('/api/store/catalog');
        const json = await res.json();
        if (json.status === 'success') {
            if (Array.isArray(json.products) && json.products.length > 0) {
                storeProducts = json.products;
            }
            if (json.settings) {
                storeSettings = { ...storeSettings, ...json.settings };
            }
        }
    } catch (e) {
        console.warn('Load store catalog error:', e);
    }
    renderAdminProducts();
    populateSettingsForm();
}

async function saveStoreProductsToServer() {
    const res = await apiFetch('/api/store/admin/products', {
        method: 'POST',
        body: JSON.stringify({ products: storeProducts })
    });
    if (res.status !== 'success') throw new Error(res.message || 'Gagal menyimpan produk.');
    updateOverviewStats();
}

function renderAdminProducts() {
    const list = document.getElementById('admin-products-list');
    if (!list) return;

    list.innerHTML = storeProducts.map((p, idx) => {
        const isVisible = p.enabled !== false;
        return `
            <div class="p-4 rounded-2xl bg-white dark:bg-[#1B1B3A] border ${isVisible ? 'border-slate-200 dark:border-slate-800' : 'border-rose-500/40 opacity-75'} flex flex-col justify-between gap-3">
                <div class="flex items-start justify-between gap-3">
                    <div class="flex items-center gap-3 min-w-0">
                        <div class="w-10 h-10 rounded-xl bg-gradient-to-tr from-[#5551FA] to-[#3B38D4] text-white flex items-center justify-center flex-shrink-0">
                            <i data-lucide="${p.icon || 'sparkles'}" class="w-5 h-5"></i>
                        </div>
                        <div class="min-w-0">
                            <div class="flex items-center gap-1.5 flex-wrap">
                                <h4 class="font-black text-sm truncate">${p.name}</h4>
                                ${p.isFlagship ? '<span class="px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-500 text-[9px] font-black">FLAGSHIP</span>' : ''}
                                ${!isVisible ? '<span class="px-1.5 py-0.5 rounded bg-rose-500/15 text-rose-500 text-[9px] font-black">TERSEMBUNYI</span>' : ''}
                            </div>
                            <p class="text-[11px] text-slate-500 dark:text-slate-400 truncate">${p.categoryLabel || p.category} • <strong>${p.priceDisplay || '-'}</strong></p>
                        </div>
                    </div>
                </div>

                <p class="text-xs text-slate-600 dark:text-slate-300 line-clamp-2">${p.tagline || p.description || ''}</p>

                <div class="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
                    <button type="button" data-toggle-idx="${idx}" class="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-[11px] font-bold transition">
                        ${isVisible ? 'Sembunyikan' : 'Tampilkan'}
                    </button>
                    <div class="flex items-center gap-1.5">
                        <button type="button" data-edit-idx="${idx}" class="px-3 py-1.5 rounded-lg bg-[#5551FA]/15 hover:bg-[#5551FA]/25 text-[#5551FA] dark:text-[#A6A1FD] text-[11px] font-bold transition">
                            Edit
                        </button>
                        <button type="button" data-del-idx="${idx}" class="px-3 py-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-500 text-[11px] font-bold transition">
                            Hapus
                        </button>
                    </div>
                </div>
            </div>
        `;
    }).join('');

    list.querySelectorAll('[data-toggle-idx]').forEach(btn => {
        btn.addEventListener('click', async () => {
            const idx = parseInt(btn.dataset.toggleIdx, 10);
            storeProducts[idx].enabled = storeProducts[idx].enabled === false ? true : false;
            try {
                await saveStoreProductsToServer();
                renderAdminProducts();
                showToast('Status produk diperbarui.');
            } catch (e) { showToast(e.message, true); }
        });
    });

    list.querySelectorAll('[data-edit-idx]').forEach(btn => {
        btn.addEventListener('click', () => openProductEditor(parseInt(btn.dataset.editIdx, 10)));
    });

    list.querySelectorAll('[data-del-idx]').forEach(btn => {
        btn.addEventListener('click', async () => {
            const idx = parseInt(btn.dataset.delIdx, 10);
            if (!confirm(`Hapus produk "${storeProducts[idx].name}"?`)) return;
            storeProducts.splice(idx, 1);
            try {
                await saveStoreProductsToServer();
                renderAdminProducts();
                showToast('Produk dihapus.');
            } catch (e) { showToast(e.message, true); }
        });
    });

    if (window.lucide) window.lucide.createIcons();
}

function openProductEditor(idx = -1) {
    const modal = document.getElementById('modal-edit-product');
    const title = document.getElementById('modal-edit-title');
    const isEdit = idx >= 0 && storeProducts[idx];
    const p = isEdit ? storeProducts[idx] : {
        id: '',
        name: '',
        category: 'ai-creator',
        tagline: '',
        priceDisplay: '',
        originalPrice: '',
        badge: '',
        badgeColor: 'brand',
        icon: 'sparkles',
        appUrl: '',
        priceNote: '',
        description: '',
        features: [],
        isFlagship: false,
        enabled: true
    };

    title.textContent = isEdit ? `Edit Produk: ${p.name}` : 'Tambah Produk Baru';
    document.getElementById('prod-id').value = isEdit ? String(idx) : '';
    document.getElementById('prod-name').value = p.name || '';
    document.getElementById('prod-category').value = p.category || 'ai-creator';
    document.getElementById('prod-tagline').value = p.tagline || '';
    document.getElementById('prod-price').value = p.priceDisplay || '';
    document.getElementById('prod-orig-price').value = p.originalPrice || '';
    document.getElementById('prod-badge').value = p.badge || '';
    document.getElementById('prod-badge-color').value = p.badgeColor || 'brand';
    document.getElementById('prod-icon').value = p.icon || 'sparkles';
    document.getElementById('prod-app-url').value = p.appUrl || '';
    document.getElementById('prod-price-note').value = p.priceNote || '';
    document.getElementById('prod-desc').value = p.description || '';
    document.getElementById('prod-features').value = Array.isArray(p.features) ? p.features.join('\n') : '';
    document.getElementById('prod-flagship').checked = !!p.isFlagship;
    document.getElementById('prod-enabled').checked = p.enabled !== false;

    modal?.classList.remove('hidden');
}

function initProductEditor() {
    const modal = document.getElementById('modal-edit-product');
    const close = () => modal?.classList.add('hidden');

    document.getElementById('btn-add-product')?.addEventListener('click', () => openProductEditor(-1));
    document.getElementById('btn-close-edit-product')?.addEventListener('click', close);
    document.getElementById('btn-cancel-edit-product')?.addEventListener('click', close);

    document.getElementById('btn-reset-products')?.addEventListener('click', async () => {
        if (!confirm('Kembalikan daftar produk ke bawaan awal?')) return;
        storeProducts = [...CATALOG_PRODUCTS];
        try {
            await saveStoreProductsToServer();
            renderAdminProducts();
            showToast('Katalog direset ke default.');
        } catch (e) { showToast(e.message, true); }
    });

    document.getElementById('form-edit-product')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const idxRaw = document.getElementById('prod-id').value;
        const isEdit = idxRaw !== '';
        const idx = isEdit ? parseInt(idxRaw, 10) : -1;

        const catId = document.getElementById('prod-category').value;
        const catObj = CATALOG_CATEGORIES.find(c => c.id === catId);
        const name = document.getElementById('prod-name').value.trim();
        const priceDisplay = document.getElementById('prod-price').value.trim() || 'Hubungi Admin';
        const priceNote = document.getElementById('prod-price-note').value.trim();
        const features = document.getElementById('prod-features').value
            .split('\n')
            .map(s => s.trim())
            .filter(Boolean);

        const existing = isEdit ? storeProducts[idx] : {};
        const updated = {
            ...existing,
            id: existing.id || name.toLowerCase().replace(/[^a-z0-9]+/g, '-') + '-' + Date.now().toString(36),
            name,
            category: catId,
            categoryLabel: catObj ? catObj.label : 'Produk Digital',
            tagline: document.getElementById('prod-tagline').value.trim(),
            priceDisplay,
            originalPrice: document.getElementById('prod-orig-price').value.trim(),
            badge: document.getElementById('prod-badge').value.trim(),
            badgeColor: document.getElementById('prod-badge-color').value,
            icon: document.getElementById('prod-icon').value.trim() || 'sparkles',
            appUrl: document.getElementById('prod-app-url').value.trim() || null,
            priceNote,
            description: document.getElementById('prod-desc').value.trim(),
            features,
            isFlagship: document.getElementById('prod-flagship').checked,
            enabled: document.getElementById('prod-enabled').checked,
            packages: existing.packages && existing.packages.length > 0 ? existing.packages : [{
                name,
                price: priceDisplay,
                note: priceNote || 'Info & pembelian via WhatsApp',
                waText: `Halo Admin KawanDigi, saya tertarik membeli produk ${name}.`
            }]
        };

        if (isEdit) storeProducts[idx] = updated;
        else storeProducts.unshift(updated);

        try {
            await saveStoreProductsToServer();
            renderAdminProducts();
            close();
            showToast('Produk berhasil disimpan ke database!');
        } catch (err) {
            showToast(err.message, true);
        }
    });
}

// =========================================================================
// TAB 2: LISENSI (D1 SHARED)
// =========================================================================
async function loadLicenses() {
    try {
        const res = await apiFetch('/api/store/admin/licenses');
        if (res.status === 'success' && Array.isArray(res.data)) {
            allLicenses = res.data;
            renderLicensesTable();
        }
    } catch (e) {
        console.warn('Load licenses error:', e);
    }
}

function renderLicensesTable() {
    const tbody = document.getElementById('admin-licenses-body');
    if (!tbody) return;

    const statusFilter = document.getElementById('filter-lic-status')?.value || 'all';
    const q = (document.getElementById('search-lic')?.value || '').trim().toLowerCase();

    const filtered = allLicenses.filter(l => {
        const matchStatus = statusFilter === 'all' || l.status === statusFilter;
        const matchSearch = !q ||
            (l.license_key || '').toLowerCase().includes(q) ||
            (l.email || '').toLowerCase().includes(q) ||
            (l.notes || '').toLowerCase().includes(q);
        return matchStatus && matchSearch;
    });

    if (filtered.length === 0) {
        tbody.innerHTML = `<tr><td colspan="5" class="py-6 text-center text-slate-400">Tidak ada data lisensi.</td></tr>`;
        return;
    }

    tbody.innerHTML = filtered.slice(0, 100).map(l => {
        const statusBadge = l.status === 'active'
            ? '<span class="px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-500 font-bold text-[10px]">Active</span>'
            : '<span class="px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-500 font-bold text-[10px]">Unused</span>';

        const scopeLabel = l.device_scope === 'all_devices' ? 'All Device VIP' : '1 Device';

        return `
            <tr class="hover:bg-slate-50 dark:hover:bg-slate-800/30">
                <td class="py-2.5 pr-3 font-mono font-bold text-[#5551FA] dark:text-[#A6A1FD]">
                    <div class="flex items-center gap-1.5">
                        <span>${l.license_key}</span>
                        <button type="button" data-copy-key="${l.license_key}" class="text-slate-400 hover:text-[#5551FA]" title="Salin Kode">
                            <i data-lucide="copy" class="w-3.5 h-3.5"></i>
                        </button>
                    </div>
                </td>
                <td class="py-2.5 px-3">
                    <div class="font-bold">${l.tier_name}</div>
                    <div class="text-[10px] text-slate-500">${scopeLabel}</div>
                </td>
                <td class="py-2.5 px-3">${statusBadge}</td>
                <td class="py-2.5 px-3 text-[11px]">
                    ${l.email ? `<div class="font-semibold">${l.email}</div>` : ''}
                    ${l.notes ? `<div class="text-slate-500">${l.notes}</div>` : (!l.email ? '<span class="text-slate-400">-</span>' : '')}
                </td>
                <td class="py-2.5 pl-3 text-right">
                    <button type="button" data-revoke-key="${l.license_key}" class="px-2.5 py-1 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-500 font-bold text-[11px]">
                        Hapus
                    </button>
                </td>
            </tr>
        `;
    }).join('');

    tbody.querySelectorAll('[data-copy-key]').forEach(btn => {
        btn.addEventListener('click', () => {
            navigator.clipboard.writeText(btn.dataset.copyKey);
            showToast(`Kode ${btn.dataset.copyKey} disalin!`);
        });
    });

    tbody.querySelectorAll('[data-revoke-key]').forEach(btn => {
        btn.addEventListener('click', async () => {
            const key = btn.dataset.revokeKey;
            if (!confirm(`Hapus/cabut lisensi ${key}?`)) return;
            try {
                await apiFetch('/api/store/admin/licenses/revoke', {
                    method: 'POST',
                    body: JSON.stringify({ license_key: key })
                });
                allLicenses = allLicenses.filter(x => x.license_key !== key);
                renderLicensesTable();
                updateOverviewStats();
                showToast('Lisensi dihapus.');
            } catch (e) { showToast(e.message, true); }
        });
    });

    if (window.lucide) window.lucide.createIcons();
}

function initLicenseControls() {
    document.getElementById('filter-lic-status')?.addEventListener('change', renderLicensesTable);
    document.getElementById('search-lic')?.addEventListener('input', renderLicensesTable);

    document.getElementById('btn-generate-license')?.addEventListener('click', async () => {
        const tier = document.getElementById('gen-lic-tier').value;
        const device_scope = document.getElementById('gen-lic-scope').value;
        const count = parseInt(document.getElementById('gen-lic-count').value, 10) || 1;
        const notes = document.getElementById('gen-lic-notes').value.trim();

        try {
            const res = await apiFetch('/api/store/admin/licenses/generate', {
                method: 'POST',
                body: JSON.stringify({ tier, device_scope, count, notes })
            });
            if (res.status === 'success' && Array.isArray(res.data)) {
                allLicenses = [...res.data, ...allLicenses];
                renderLicensesTable();
                updateOverviewStats();

                const outBox = document.getElementById('gen-lic-output');
                const keysBox = document.getElementById('gen-lic-keys');
                keysBox.innerHTML = res.data.map(k => `
                    <div class="flex items-center justify-between gap-2 p-2 rounded-lg bg-white dark:bg-[#0F0F23] border border-emerald-500/30 font-mono text-xs">
                        <span class="font-bold select-all">${k.license_key}</span>
                        <button type="button" data-copy-new="${k.license_key}" class="px-2.5 py-1 rounded bg-[#5551FA] text-white font-sans font-bold text-[10px]">Salin</button>
                    </div>
                `).join('');
                keysBox.querySelectorAll('[data-copy-new]').forEach(b => {
                    b.addEventListener('click', () => {
                        navigator.clipboard.writeText(b.dataset.copyNew);
                        showToast(`Kode ${b.dataset.copyNew} disalin!`);
                    });
                });
                outBox?.classList.remove('hidden');
                showToast(`${res.data.length} kode lisensi berhasil dibuat!`);
            }
        } catch (e) {
            showToast(e.message, true);
        }
    });
}

// =========================================================================
// TAB 3: MEMBERS / USERS
// =========================================================================
async function loadMembers() {
    try {
        const res = await apiFetch('/api/store/admin/members');
        if (res.status === 'success' && Array.isArray(res.data)) {
            allMembers = res.data;
            renderMembersTable();
        }
    } catch (e) {
        console.warn('Load members error:', e);
    }
}

function renderMembersTable() {
    const tbody = document.getElementById('admin-members-body');
    if (!tbody) return;

    const q = (document.getElementById('search-member')?.value || '').trim().toLowerCase();
    const filtered = allMembers.filter(m => !q || (m.name || '').toLowerCase().includes(q) || (m.email || '').toLowerCase().includes(q));

    if (filtered.length === 0) {
        tbody.innerHTML = `<tr><td colspan="5" class="py-6 text-center text-slate-400">Tidak ada user ditemukan.</td></tr>`;
        return;
    }

    tbody.innerHTML = filtered.slice(0, 100).map(m => {
        const lastStr = m.last_active ? new Date(m.last_active).toLocaleDateString('id-ID') : '-';
        const isVip = (m.plan || '').toLowerCase().includes('vip') || (m.plan || '').toLowerCase().includes('superadmin');
        return `
            <tr class="hover:bg-slate-50 dark:hover:bg-slate-800/30">
                <td class="py-2.5 pr-3 font-bold">${m.name || 'Member'}</td>
                <td class="py-2.5 px-3 font-mono text-[11px] text-slate-500 dark:text-slate-300">${m.email}</td>
                <td class="py-2.5 px-3">
                    <span class="px-2 py-0.5 rounded-full text-[10px] font-bold ${isVip ? 'bg-amber-500/15 text-amber-500' : 'bg-slate-500/15 text-slate-500 dark:text-slate-300'}">
                        ${m.plan || 'Member'}
                    </span>
                </td>
                <td class="py-2.5 px-3 text-[11px] text-slate-500">${lastStr}</td>
                <td class="py-2.5 pl-3 text-right">
                    <button type="button" data-del-member="${m.email}" class="px-2.5 py-1 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-500 font-bold text-[11px]">
                        Hapus
                    </button>
                </td>
            </tr>
        `;
    }).join('');

    tbody.querySelectorAll('[data-del-member]').forEach(btn => {
        btn.addEventListener('click', async () => {
            const email = btn.dataset.delMember;
            if (!confirm(`Hapus user ${email} dari database?`)) return;
            try {
                await apiFetch('/api/store/admin/members/delete', {
                    method: 'POST',
                    body: JSON.stringify({ email })
                });
                allMembers = allMembers.filter(x => x.email !== email);
                renderMembersTable();
                updateOverviewStats();
                showToast('User dihapus.');
            } catch (e) { showToast(e.message, true); }
        });
    });
}

// =========================================================================
// TAB 4: PENGATURAN & PIN
// =========================================================================
function populateSettingsForm() {
    document.getElementById('set-wa-number').value = storeSettings.whatsapp_number || WHATSAPP_NUMBER;
    document.getElementById('set-price-1dev').value = storeSettings.price_promo_1dev || 69000;
    document.getElementById('set-orig-1dev').value = storeSettings.price_original_1dev || 399000;
    document.getElementById('set-price-alldev').value = storeSettings.price_promo_alldev || 99000;
    document.getElementById('set-orig-alldev').value = storeSettings.price_original_alldev || 699000;
}

function initSettingsForm() {
    document.getElementById('admin-settings-form')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const payload = {
            whatsapp_number: document.getElementById('set-wa-number').value.trim(),
            price_promo_1dev: document.getElementById('set-price-1dev').value,
            price_original_1dev: document.getElementById('set-orig-1dev').value,
            price_promo_alldev: document.getElementById('set-price-alldev').value,
            price_original_alldev: document.getElementById('set-orig-alldev').value
        };
        const newPin = document.getElementById('set-new-pin').value.trim();
        if (newPin) {
            if (newPin.length < 4) {
                showToast('PIN Admin minimal 4 karakter.', true);
                return;
            }
            payload.new_admin_pin = newPin;
        }

        try {
            await apiFetch('/api/store/admin/settings', {
                method: 'POST',
                body: JSON.stringify(payload)
            });
            if (newPin) {
                adminPin = newPin;
                sessionStorage.setItem(SESSION_PIN_KEY, newPin);
                document.getElementById('set-new-pin').value = '';
            }
            showToast('Pengaturan toko berhasil disimpan!');
        } catch (err) {
            showToast(err.message, true);
        }
    });
}

document.addEventListener('DOMContentLoaded', () => {
    initTheme();
    initTabs();
    initOrderControls();
    initVoucherForm();
    initProductEditor();
    initLicenseControls();
    initSettingsForm();
    document.getElementById('search-member')?.addEventListener('input', renderMembersTable);
    initAuth();
    if (window.lucide) window.lucide.createIcons();
});
