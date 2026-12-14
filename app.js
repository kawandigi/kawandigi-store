import { CATALOG_CATEGORIES, CATALOG_PRODUCTS, WHATSAPP_NUMBER } from './products.js';

let activeCategory = 'all';
let searchQuery = '';
let currentProducts = [...CATALOG_PRODUCTS];
let currentWaNumber = WHATSAPP_NUMBER;
let currentStoreSettings = {
    whatsapp_number: WHATSAPP_NUMBER,
    price_promo_1dev: 69000,
    price_original_1dev: 399000,
    price_promo_alldev: 99000,
    price_original_alldev: 699000
};

let checkoutState = {
    product: null,
    packages: [],
    selectedPkgIdx: 0,
    appliedVoucher: null
};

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

function formatRupiah(num) {
    return 'Rp ' + Number(num || 0).toLocaleString('id-ID');
}

function parsePriceNum(priceVal, fallback = 0) {
    if (typeof priceVal === 'number' && priceVal > 0) return priceVal;
    if (typeof priceVal === 'string') {
        const digits = priceVal.replace(/[^0-9]/g, '');
        if (digits) return parseInt(digits, 10);
    }
    return fallback;
}

function getBadgeClasses(color) {
    if (color === 'orange') return 'bg-gradient-to-r from-[#FF7A00] to-[#F59E0B] text-white border-transparent';
    if (color === 'emerald') return 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 border-emerald-500/30';
    return 'bg-[#5551FA]/15 text-[#5551FA] dark:text-[#A6A1FD] border-[#5551FA]/30';
}

function renderFilters() {
    const container = document.getElementById('catalog-filters');
    if (!container) return;

    container.innerHTML = CATALOG_CATEGORIES.map(cat => {
        const isActive = cat.id === activeCategory;
        return `
            <button type="button" data-cat="${cat.id}" class="cat-chip ${isActive ? 'active' : 'bg-slate-100 dark:bg-[#1B1B3A] text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-[#5551FA]'} px-4 py-2 rounded-xl border text-xs font-bold transition">
                ${cat.label}
            </button>
        `;
    }).join('');

    container.querySelectorAll('.cat-chip').forEach(btn => {
        btn.addEventListener('click', () => {
            activeCategory = btn.dataset.cat;
            renderFilters();
            renderCatalog();
        });
    });
}

function renderCatalog() {
    const grid = document.getElementById('catalog-grid');
    const emptyEl = document.getElementById('catalog-empty');
    if (!grid) return;

    const q = searchQuery.trim().toLowerCase();
    const filtered = currentProducts.filter(p => {
        if (p.enabled === false) return false;
        const matchCat = activeCategory === 'all' || p.category === activeCategory;
        const matchSearch = !q ||
            (p.name || '').toLowerCase().includes(q) ||
            (p.tagline || '').toLowerCase().includes(q) ||
            (p.description || '').toLowerCase().includes(q) ||
            (p.categoryLabel || '').toLowerCase().includes(q);
        return matchCat && matchSearch;
    });

    if (filtered.length === 0) {
        grid.innerHTML = '';
        emptyEl?.classList.remove('hidden');
        if (window.lucide) window.lucide.createIcons();
        return;
    }

    emptyEl?.classList.add('hidden');

    grid.innerHTML = filtered.map(prod => {
        const primaryPkg = prod.packages && prod.packages[0];
        const hasFixedPrice = parsePriceNum(primaryPkg?.priceNum || prod.priceDisplay) > 0;
        const waText = primaryPkg?.waText || `Halo Admin KawanDigi, saya tertarik dengan produk ${prod.name}.`;
        const waUrl = `https://wa.me/${currentWaNumber}?text=${encodeURIComponent(waText)}`;

        const cardStyle = prod.isFlagship
            ? 'flagship-card bg-white dark:bg-[#1B1B3A] border-2 border-[#5551FA] dark:border-[#7774FF]'
            : 'bg-white dark:bg-[#1B1B3A] border border-slate-200 dark:border-slate-800 hover:border-[#5551FA]/60 dark:hover:border-[#7774FF]/60 shadow-sm hover:shadow-lg';

        const features = Array.isArray(prod.features) ? prod.features : [];

        return `
            <article class="${cardStyle} rounded-3xl p-5 sm:p-6 flex flex-col justify-between transition duration-200 relative overflow-hidden">
                <div>
                    <div class="flex items-start justify-between gap-3 mb-4">
                        <div class="w-12 h-12 rounded-2xl bg-gradient-to-tr from-[#5551FA] to-[#3B38D4] text-white flex items-center justify-center shadow-md shadow-[#5551FA]/25 flex-shrink-0">
                            <i data-lucide="${prod.icon || 'sparkles'}" class="w-6 h-6"></i>
                        </div>
                        ${prod.badge ? `<span class="px-2.5 py-1 rounded-full border text-[10px] font-black tracking-wide ${getBadgeClasses(prod.badgeColor)}">${prod.badge}</span>` : ''}
                    </div>

                    <div class="space-y-1.5">
                        <span class="text-[11px] font-bold text-[#5551FA] dark:text-[#A6A1FD]">${prod.categoryLabel || 'Produk Digital'}</span>
                        <h3 class="text-lg font-black text-[#1E1B4B] dark:text-white leading-snug">${prod.name}</h3>
                        <p class="text-xs font-semibold text-slate-500 dark:text-slate-300">${prod.tagline || ''}</p>
                    </div>

                    <p class="mt-3 text-xs text-slate-600 dark:text-slate-400 leading-relaxed line-clamp-3">
                        ${prod.description || ''}
                    </p>

                    <ul class="mt-4 space-y-1.5 text-[11px] text-slate-600 dark:text-slate-300">
                        ${features.slice(0, 3).map(f => `
                            <li class="flex items-start gap-1.5">
                                <i data-lucide="check-circle-2" class="w-3.5 h-3.5 text-emerald-500 flex-shrink-0 mt-0.5"></i>
                                <span>${f}</span>
                            </li>
                        `).join('')}
                    </ul>
                </div>

                <div class="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800 space-y-3">
                    <div>
                        <div class="flex items-baseline gap-2">
                            <span class="text-lg font-black text-[#1E1B4B] dark:text-white">${prod.priceDisplay || 'Hubungi Admin'}</span>
                            ${prod.originalPrice ? `<span class="text-[11px] line-through text-slate-400">${prod.originalPrice}</span>` : ''}
                        </div>
                        <p class="text-[10px] text-slate-500 dark:text-slate-400">${prod.priceNote || ''}</p>
                    </div>

                    <div class="flex items-center gap-2">
                        ${prod.appUrl ? `
                            <a href="${prod.appUrl}" target="_blank" rel="noopener noreferrer" class="flex-1 py-2.5 px-3 rounded-xl bg-gradient-to-r from-[#5551FA] to-[#3B38D4] hover:from-[#6366F1] hover:to-[#5551FA] text-white font-bold text-xs text-center shadow-md shadow-[#5551FA]/25 transition flex items-center justify-center gap-1">
                                <span>${prod.appButtonText || 'Buka App ↗'}</span>
                            </a>
                        ` : hasFixedPrice ? `
                            <button type="button" data-buy-prod="${prod.id}" class="btn-buy-direct flex-1 py-2.5 px-3 rounded-xl bg-gradient-to-r from-[#5551FA] to-[#3B38D4] hover:from-[#6366F1] hover:to-[#5551FA] text-white font-bold text-xs text-center shadow-md shadow-[#5551FA]/25 transition flex items-center justify-center gap-1.5">
                                <i data-lucide="shopping-cart" class="w-3.5 h-3.5"></i>
                                <span>Beli Sekarang</span>
                            </button>
                        ` : `
                            <a href="${waUrl}" target="_blank" rel="noopener noreferrer" class="flex-1 py-2.5 px-3 rounded-xl bg-gradient-to-r from-[#5551FA] to-[#3B38D4] hover:from-[#6366F1] hover:to-[#5551FA] text-white font-bold text-xs text-center shadow-md shadow-[#5551FA]/25 transition flex items-center justify-center gap-1.5">
                                <i data-lucide="message-circle" class="w-3.5 h-3.5"></i>
                                <span>Tanya Admin</span>
                            </a>
                        `}
                        <button type="button" data-detail="${prod.id}" class="btn-prod-detail py-2.5 px-3.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-[#1E1B4B] dark:text-white font-bold text-xs transition">
                            Detail
                        </button>
                    </div>
                </div>
            </article>
        `;
    }).join('');

    grid.querySelectorAll('.btn-prod-detail').forEach(btn => {
        btn.addEventListener('click', () => openProductModal(btn.dataset.detail));
    });
    grid.querySelectorAll('.btn-buy-direct').forEach(btn => {
        btn.addEventListener('click', () => openCheckoutModal(btn.dataset.buyProd, 0));
    });

    if (window.lucide) window.lucide.createIcons();
}

function openProductModal(productId) {
    const prod = currentProducts.find(p => p.id === productId);
    if (!prod) return;

    const modal = document.getElementById('modal-product-detail');
    document.getElementById('modal-prod-category').textContent = prod.categoryLabel || 'Produk Digital';
    document.getElementById('modal-prod-title').textContent = prod.name;
    document.getElementById('modal-prod-desc').textContent = prod.description || '';

    const iconWrap = document.getElementById('modal-prod-icon-wrap');
    iconWrap.innerHTML = `<i data-lucide="${prod.icon || 'sparkles'}" class="w-5 h-5"></i>`;

    const features = Array.isArray(prod.features) ? prod.features : [];
    document.getElementById('modal-prod-features').innerHTML = features.map(f => `
        <li class="flex items-start gap-2">
            <i data-lucide="check-circle-2" class="w-4 h-4 text-emerald-500 flex-shrink-0 mt-0.5"></i>
            <span>${f}</span>
        </li>
    `).join('');

    const pkgs = Array.isArray(prod.packages) && prod.packages.length > 0
        ? prod.packages
        : [{ name: prod.name, price: prod.priceDisplay || 'Tanya Admin', note: prod.priceNote || '', waText: `Halo Admin KawanDigi, saya tertarik dengan ${prod.name}.` }];

    document.getElementById('modal-prod-packages').innerHTML = pkgs.map((pkg, idx) => {
        const priceNum = parsePriceNum(pkg.priceNum || pkg.price);
        if (priceNum > 0) {
            return `
                <div class="p-3.5 rounded-2xl bg-slate-50 dark:bg-[#0F0F23]/70 border border-slate-200 dark:border-slate-700/70 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                        <div class="font-extrabold text-[#1E1B4B] dark:text-white text-xs sm:text-sm">${pkg.name} — <span class="text-[#5551FA] dark:text-[#7774FF]">${formatRupiah(priceNum)}</span></div>
                        <p class="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">${pkg.note || ''}</p>
                    </div>
                    <button type="button" data-checkout-prod="${prod.id}" data-checkout-pkg="${idx}" class="btn-open-checkout px-4 py-2 rounded-xl bg-gradient-to-r from-[#5551FA] to-[#3B38D4] hover:from-[#6366F1] hover:to-[#5551FA] text-white font-bold text-xs text-center transition flex items-center justify-center gap-1.5 flex-shrink-0 shadow-sm">
                        <i data-lucide="qr-code" class="w-3.5 h-3.5"></i>
                        <span>Pesan Sekarang</span>
                    </button>
                </div>
            `;
        }

        const waUrl = `https://wa.me/${currentWaNumber}?text=${encodeURIComponent(pkg.waText || `Halo Admin KawanDigi, saya tertarik dengan ${prod.name}.`)}`;
        return `
            <div class="p-3.5 rounded-2xl bg-slate-50 dark:bg-[#0F0F23]/70 border border-slate-200 dark:border-slate-700/70 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                    <div class="font-extrabold text-[#1E1B4B] dark:text-white text-xs sm:text-sm">${pkg.name} — <span class="text-[#5551FA] dark:text-[#7774FF]">${pkg.price}</span></div>
                    <p class="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">${pkg.note || ''}</p>
                </div>
                <a href="${waUrl}" target="_blank" rel="noopener noreferrer" class="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs text-center transition flex items-center justify-center gap-1.5 flex-shrink-0">
                    <i data-lucide="message-circle" class="w-3.5 h-3.5"></i>
                    <span>Tanya Admin</span>
                </a>
            </div>
        `;
    }).join('');

    document.querySelectorAll('.btn-open-checkout').forEach(btn => {
        btn.addEventListener('click', () => {
            modal?.classList.add('hidden');
            openCheckoutModal(btn.dataset.checkoutProd, parseInt(btn.dataset.checkoutPkg, 10) || 0);
        });
    });

    const footer = document.getElementById('modal-prod-footer');
    footer.innerHTML = prod.appUrl
        ? `<a href="${prod.appUrl}" target="_blank" rel="noopener noreferrer" class="px-4 py-2 rounded-xl bg-[#5551FA] hover:bg-[#3B38D4] text-white font-bold text-xs transition flex items-center gap-1.5"><span>Buka Aplikasi Sekarang</span><i data-lucide="external-link" class="w-3.5 h-3.5"></i></a>`
        : '';

    modal?.classList.remove('hidden');
    if (window.lucide) window.lucide.createIcons();
}

// =========================================================================
// CHECKOUT & QRIS PAYMENT FLOW (SUBTRACTIVE UNIQUE CODE + VOUCHER)
// =========================================================================
function updateCheckoutSummary() {
    const pkg = checkoutState.packages[checkoutState.selectedPkgIdx];
    const basePrice = parsePriceNum(pkg?.priceNum || pkg?.price);
    let discount = 0;

    if (checkoutState.appliedVoucher) {
        const v = checkoutState.appliedVoucher;
        if (v.discount_type === 'percent') {
            discount = Math.round((basePrice * Math.min(100, v.discount_value)) / 100);
        } else {
            discount = Math.min(basePrice, v.discount_value);
        }
    }

    const est = Math.max(0, basePrice - discount);
    document.getElementById('co-sum-base').textContent = formatRupiah(basePrice);

    const discRow = document.getElementById('co-sum-disc-row');
    if (discount > 0) {
        discRow.classList.remove('hidden');
        document.getElementById('co-sum-disc').textContent = `- ${formatRupiah(discount)}`;
    } else {
        discRow.classList.add('hidden');
    }

    document.getElementById('co-sum-est').textContent = formatRupiah(est);
}

function openCheckoutModal(productId, pkgIdx = 0) {
    const prod = currentProducts.find(p => p.id === productId) || currentProducts[0];
    if (!prod) return;

    const rawPkgs = Array.isArray(prod.packages) && prod.packages.length > 0
        ? prod.packages
        : [{ name: prod.name, price: prod.priceDisplay, priceNum: parsePriceNum(prod.priceDisplay) }];

    checkoutState = {
        product: prod,
        packages: rawPkgs.filter(pk => parsePriceNum(pk.priceNum || pk.price) > 0),
        selectedPkgIdx: pkgIdx,
        appliedVoucher: null
    };

    if (checkoutState.packages.length === 0) return;
    if (checkoutState.selectedPkgIdx >= checkoutState.packages.length) checkoutState.selectedPkgIdx = 0;

    document.getElementById('checkout-modal-title').textContent = `Checkout: ${prod.name}`;
    document.getElementById('checkout-modal-sub').textContent = 'Isi data untuk mendapatkan nominal kode unik & QRIS';

    const pkgSelect = document.getElementById('co-package');
    pkgSelect.innerHTML = checkoutState.packages.map((pk, idx) => {
        const pNum = parsePriceNum(pk.priceNum || pk.price);
        return `<option value="${idx}" ${idx === checkoutState.selectedPkgIdx ? 'selected' : ''}>${pk.name} (${formatRupiah(pNum)})</option>`;
    }).join('');

    // Reset form & voucher UI
    document.getElementById('checkout-form')?.classList.remove('hidden');
    document.getElementById('checkout-payment-step')?.classList.add('hidden');
    document.getElementById('co-voucher-input').value = '';
    document.getElementById('co-voucher-msg')?.classList.add('hidden');
    document.getElementById('co-form-error')?.classList.add('hidden');

    updateCheckoutSummary();
    document.getElementById('modal-checkout')?.classList.remove('hidden');
    if (window.lucide) window.lucide.createIcons();
}

function initCheckoutModal() {
    const modal = document.getElementById('modal-checkout');
    const close = () => modal?.classList.add('hidden');

    document.getElementById('btn-close-checkout')?.addEventListener('click', close);
    modal?.addEventListener('click', (e) => {
        if (e.target === modal) close();
    });

    document.getElementById('btn-spotlight-buy')?.addEventListener('click', () => {
        const flagship = currentProducts.find(p => p.id === 'kawandigi-creator-tools') || currentProducts[0];
        if (flagship) openCheckoutModal(flagship.id, 1); // Default All-Device VIP or user can switch
    });

    document.getElementById('co-package')?.addEventListener('change', (e) => {
        checkoutState.selectedPkgIdx = parseInt(e.target.value, 10) || 0;
        updateCheckoutSummary();
    });

    // Validate Voucher Button
    document.getElementById('btn-apply-voucher')?.addEventListener('click', async () => {
        const code = document.getElementById('co-voucher-input').value.trim();
        const msgEl = document.getElementById('co-voucher-msg');
        if (!code) {
            checkoutState.appliedVoucher = null;
            msgEl.classList.add('hidden');
            updateCheckoutSummary();
            return;
        }

        const pkg = checkoutState.packages[checkoutState.selectedPkgIdx];
        const basePrice = parsePriceNum(pkg?.priceNum || pkg?.price);

        try {
            const res = await fetch('/api/store/voucher/validate', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ code, base_price: basePrice })
            });
            const json = await res.json();
            if (!res.ok || json.status !== 'success') {
                checkoutState.appliedVoucher = null;
                msgEl.textContent = json.message || 'Kode voucher tidak valid.';
                msgEl.className = 'text-[11px] font-bold text-rose-500';
                msgEl.classList.remove('hidden');
            } else {
                checkoutState.appliedVoucher = json.data;
                msgEl.textContent = `Voucher ${json.data.code} aktif! Hemat ${formatRupiah(json.data.discount_amount)}.`;
                msgEl.className = 'text-[11px] font-bold text-emerald-500';
                msgEl.classList.remove('hidden');
            }
            updateCheckoutSummary();
        } catch {
            msgEl.textContent = 'Gagal memeriksa voucher. Coba lagi.';
            msgEl.className = 'text-[11px] font-bold text-rose-500';
            msgEl.classList.remove('hidden');
        }
    });

    // Submit Order -> Generate Subtractive Unique Code & Show QRIS
    document.getElementById('checkout-form')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const errEl = document.getElementById('co-form-error');
        errEl.classList.add('hidden');

        const pkg = checkoutState.packages[checkoutState.selectedPkgIdx];
        const basePrice = parsePriceNum(pkg?.priceNum || pkg?.price);
        const btn = document.getElementById('btn-submit-order');
        if (btn) { btn.disabled = true; btn.textContent = 'Membuat Invoice & Kode Unik...'; }

        try {
            const res = await fetch('/api/store/orders/create', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    product_id: checkoutState.product.id,
                    product_name: checkoutState.product.name,
                    package_name: pkg.name,
                    tier: pkg.tier || 'all_access',
                    device_scope: pkg.deviceScope || 'single_device',
                    base_price: basePrice,
                    voucher_code: checkoutState.appliedVoucher?.code || '',
                    customer_name: document.getElementById('co-name').value.trim(),
                    customer_email: document.getElementById('co-email').value.trim(),
                    customer_wa: document.getElementById('co-wa').value.trim()
                })
            });
            const json = await res.json();
            if (!res.ok || json.status !== 'success') {
                throw new Error(json.message || 'Gagal membuat pesanan.');
            }

            const order = json.data;
            document.getElementById('checkout-modal-title').textContent = 'Pembayaran QRIS';
            document.getElementById('checkout-modal-sub').textContent = 'Scan QRIS & transfer sesuai nominal tepat';
            document.getElementById('pay-order-id').textContent = order.order_id;
            document.getElementById('pay-final-amount').textContent = formatRupiah(order.final_amount);

            const parts = [`Harga: ${formatRupiah(order.base_price)}`];
            if (order.discount_amount > 0) parts.push(`Voucher (${order.voucher_code}): -${formatRupiah(order.discount_amount)}`);
            if (order.unique_code > 0) parts.push(`Kode Unik: -${formatRupiah(order.unique_code)}`);
            document.getElementById('pay-breakdown').textContent = parts.join('  •  ');

            const copyBtn = document.getElementById('btn-copy-amount');
            copyBtn.onclick = () => {
                navigator.clipboard.writeText(String(order.final_amount));
                copyBtn.textContent = 'Tersalin ✓';
                setTimeout(() => { copyBtn.textContent = 'Salin'; }, 2000);
            };

            const waMessage = [
                `Halo Admin KawanDigi, saya sudah melakukan pembayaran QRIS:`,
                ``,
                `*No. Invoice:* ${order.order_id}`,
                `*Produk:* ${order.product_name} (${order.package_name})`,
                `*Nama:* ${order.customer_name}`,
                `*Email Google:* ${order.customer_email}`,
                order.voucher_code ? `*Voucher:* ${order.voucher_code}` : null,
                `*Total Transfer:* ${formatRupiah(order.final_amount)}`,
                ``,
                `Mohon dicek dan dibantu aktivasi ya kak. Terima kasih!`
            ].filter(Boolean).join('\n');

            document.getElementById('btn-confirm-wa').href = `https://wa.me/${currentWaNumber}?text=${encodeURIComponent(waMessage)}`;

            document.getElementById('checkout-form')?.classList.add('hidden');
            document.getElementById('checkout-payment-step')?.classList.remove('hidden');
            if (window.lucide) window.lucide.createIcons();
        } catch (err) {
            errEl.textContent = err.message;
            errEl.classList.remove('hidden');
        } finally {
            if (btn) { btn.disabled = false; btn.textContent = 'Lanjut ke Pembayaran QRIS →'; }
        }
    });
}

function initModal() {
    const modal = document.getElementById('modal-product-detail');
    document.getElementById('btn-close-modal')?.addEventListener('click', () => modal?.classList.add('hidden'));
    modal?.addEventListener('click', (e) => { if (e.target === modal) modal.classList.add('hidden'); });
}

function initFaq() {
    document.querySelectorAll('.faq-trigger').forEach(btn => {
        btn.addEventListener('click', () => {
            const item = btn.closest('.faq-item');
            const content = item?.querySelector('.faq-content');
            const icon = btn.querySelector('svg');
            if (!content) return;
            const isHidden = content.classList.toggle('hidden');
            if (icon) icon.style.transform = isHidden ? 'rotate(0deg)' : 'rotate(180deg)';
        });
    });
}

async function syncStorefrontFromServer() {
    try {
        const res = await fetch('/api/store/catalog');
        if (!res.ok) return;
        const json = await res.json();
        if (json.status !== 'success') return;

        if (json.settings) {
            currentStoreSettings = { ...currentStoreSettings, ...json.settings };
            if (json.settings.whatsapp_number) {
                currentWaNumber = json.settings.whatsapp_number;
                document.querySelectorAll('a[href*="wa.me/"]').forEach(a => {
                    a.href = a.href.replace(/wa\.me\/[0-9]+/, `wa.me/${currentWaNumber}`);
                });
            }
            const spPromo = document.getElementById('spotlight-price-promo');
            const spOrig = document.getElementById('spotlight-price-orig');
            const spDesc = document.getElementById('spotlight-price-desc');
            if (spPromo && json.settings.price_promo_1dev) spPromo.textContent = formatRupiah(json.settings.price_promo_1dev);
            if (spOrig && json.settings.price_original_1dev) spOrig.textContent = formatRupiah(json.settings.price_original_1dev);
            if (spDesc && json.settings.price_promo_1dev && json.settings.price_promo_alldev) {
                spDesc.innerHTML = `Tersedia pilihan <strong>1 Device (${formatRupiah(json.settings.price_promo_1dev)})</strong> dan <strong>All Device VIP (${formatRupiah(json.settings.price_promo_alldev)})</strong> untuk akses bebas di HP, Laptop, maupun PC.`;
            }
        }

        if (Array.isArray(json.products) && json.products.length > 0) {
            currentProducts = json.products;
        }

        // Sync Creator Tools package prices with storeSettings
        const ct = currentProducts.find(p => p.id === 'kawandigi-creator-tools');
        if (ct && Array.isArray(ct.packages)) {
            if (ct.packages[0] && currentStoreSettings.price_promo_1dev) {
                ct.packages[0].priceNum = currentStoreSettings.price_promo_1dev;
                ct.packages[0].price = formatRupiah(currentStoreSettings.price_promo_1dev);
            }
            if (ct.packages[1] && currentStoreSettings.price_promo_alldev) {
                ct.packages[1].priceNum = currentStoreSettings.price_promo_alldev;
                ct.packages[1].price = formatRupiah(currentStoreSettings.price_promo_alldev);
            }
        }

        renderCatalog();
    } catch (e) {
        console.warn('[KawanDigi Store] Menggunakan katalog default:', e);
    }
}

document.addEventListener('DOMContentLoaded', () => {
    initTheme();
    renderFilters();
    renderCatalog();
    initModal();
    initCheckoutModal();
    initFaq();
    syncStorefrontFromServer();

    document.getElementById('catalog-search')?.addEventListener('input', (e) => {
        searchQuery = e.target.value || '';
        renderCatalog();
    });

    if (window.lucide) window.lucide.createIcons();
});
