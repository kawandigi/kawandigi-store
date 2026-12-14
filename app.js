import { CATALOG_CATEGORIES, CATALOG_PRODUCTS, WHATSAPP_NUMBER } from './products.js';

let activeCategory = 'all';
let searchQuery = '';
let currentProducts = [...CATALOG_PRODUCTS];
let currentWaNumber = WHATSAPP_NUMBER;

function initTheme() {
    const html = document.documentElement;
    const saved = localStorage.getItem('kawandigi_store_theme');
    if (saved === 'light') {
        html.classList.remove('dark');
    } else {
        html.classList.add('dark');
    }

    document.getElementById('btn-theme-toggle')?.addEventListener('click', () => {
        const isDark = html.classList.toggle('dark');
        localStorage.setItem('kawandigi_store_theme', isDark ? 'dark' : 'light');
        if (window.lucide) window.lucide.createIcons();
    });
}

function getBadgeClasses(color) {
    if (color === 'orange') {
        return 'bg-gradient-to-r from-[#FF7A00] to-[#F59E0B] text-white border-transparent';
    }
    if (color === 'emerald') {
        return 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 border-emerald-500/30';
    }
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
                    <div class="flex items-baseline justify-between gap-2">
                        <div>
                            <div class="flex items-baseline gap-2">
                                <span class="text-lg font-black text-[#1E1B4B] dark:text-white">${prod.priceDisplay || 'Hubungi Admin'}</span>
                                ${prod.originalPrice ? `<span class="text-[11px] line-through text-slate-400">${prod.originalPrice}</span>` : ''}
                            </div>
                            <p class="text-[10px] text-slate-500 dark:text-slate-400">${prod.priceNote || ''}</p>
                        </div>
                    </div>

                    <div class="flex items-center gap-2">
                        ${prod.appUrl ? `
                            <a href="${prod.appUrl}" target="_blank" rel="noopener noreferrer" class="flex-1 py-2.5 px-3 rounded-xl bg-gradient-to-r from-[#5551FA] to-[#3B38D4] hover:from-[#6366F1] hover:to-[#5551FA] text-white font-bold text-xs text-center shadow-md shadow-[#5551FA]/25 transition flex items-center justify-center gap-1">
                                <span>${prod.appButtonText || 'Buka App ↗'}</span>
                            </a>
                        ` : `
                            <a href="${waUrl}" target="_blank" rel="noopener noreferrer" class="flex-1 py-2.5 px-3 rounded-xl bg-gradient-to-r from-[#5551FA] to-[#3B38D4] hover:from-[#6366F1] hover:to-[#5551FA] text-white font-bold text-xs text-center shadow-md shadow-[#5551FA]/25 transition flex items-center justify-center gap-1.5">
                                <i data-lucide="message-circle" class="w-3.5 h-3.5"></i>
                                <span>Beli via WA</span>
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

    document.getElementById('modal-prod-packages').innerHTML = pkgs.map(pkg => {
        const waUrl = `https://wa.me/${currentWaNumber}?text=${encodeURIComponent(pkg.waText || `Halo Admin KawanDigi, saya tertarik dengan ${prod.name}.`)}`;
        return `
            <div class="p-3.5 rounded-2xl bg-slate-50 dark:bg-[#0F0F23]/70 border border-slate-200 dark:border-slate-700/70 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                    <div class="font-extrabold text-[#1E1B4B] dark:text-white text-xs sm:text-sm">${pkg.name} — <span class="text-[#5551FA] dark:text-[#7774FF]">${pkg.price}</span></div>
                    <p class="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">${pkg.note || ''}</p>
                </div>
                <a href="${waUrl}" target="_blank" rel="noopener noreferrer" class="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs text-center transition flex items-center justify-center gap-1.5 flex-shrink-0">
                    <i data-lucide="message-circle" class="w-3.5 h-3.5"></i>
                    <span>Pesan Sekarang</span>
                </a>
            </div>
        `;
    }).join('');

    const footer = document.getElementById('modal-prod-footer');
    footer.innerHTML = prod.appUrl
        ? `<a href="${prod.appUrl}" target="_blank" rel="noopener noreferrer" class="px-4 py-2 rounded-xl bg-[#5551FA] hover:bg-[#3B38D4] text-white font-bold text-xs transition flex items-center gap-1.5"><span>Buka Aplikasi Sekarang</span><i data-lucide="external-link" class="w-3.5 h-3.5"></i></a>`
        : '';

    modal?.classList.remove('hidden');
    if (window.lucide) window.lucide.createIcons();
}

function initModal() {
    const modal = document.getElementById('modal-product-detail');
    document.getElementById('btn-close-modal')?.addEventListener('click', () => {
        modal?.classList.add('hidden');
    });
    modal?.addEventListener('click', (e) => {
        if (e.target === modal) modal.classList.add('hidden');
    });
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

function formatRupiah(num) {
    return 'Rp ' + Number(num || 0).toLocaleString('id-ID');
}

async function syncStorefrontFromServer() {
    try {
        const res = await fetch('/api/store/catalog');
        if (!res.ok) return;
        const json = await res.json();
        if (json.status !== 'success') return;

        if (json.settings) {
            if (json.settings.whatsapp_number) {
                currentWaNumber = json.settings.whatsapp_number;
                document.querySelectorAll('a[href*="wa.me/"]').forEach(a => {
                    a.href = a.href.replace(/wa\.me\/[0-9]+/, `wa.me/${currentWaNumber}`);
                });
            }
            const spPromo = document.getElementById('spotlight-price-promo');
            const spOrig = document.getElementById('spotlight-price-orig');
            const spDesc = document.getElementById('spotlight-price-desc');
            if (spPromo && json.settings.price_promo_1dev) {
                spPromo.textContent = formatRupiah(json.settings.price_promo_1dev);
            }
            if (spOrig && json.settings.price_original_1dev) {
                spOrig.textContent = formatRupiah(json.settings.price_original_1dev);
            }
            if (spDesc && json.settings.price_promo_1dev && json.settings.price_promo_alldev) {
                spDesc.innerHTML = `Tersedia pilihan <strong>1 Device (${formatRupiah(json.settings.price_promo_1dev)})</strong> dan <strong>All Device VIP (${formatRupiah(json.settings.price_promo_alldev)})</strong> untuk akses bebas di HP, Laptop, maupun PC.`;
            }
        }

        if (Array.isArray(json.products) && json.products.length > 0) {
            currentProducts = json.products;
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
    initFaq();
    syncStorefrontFromServer();

    document.getElementById('catalog-search')?.addEventListener('input', (e) => {
        searchQuery = e.target.value || '';
        renderCatalog();
    });

    if (window.lucide) window.lucide.createIcons();
});
