/**
 * KawanDigi Official Product Catalog
 * Anda dapat menambah, mengedit, atau mengubah harga/link produk dengan mudah di file ini.
 */

export const WHATSAPP_NUMBER = '6282245565454';

export const CATALOG_CATEGORIES = [
    { id: 'all', label: 'Semua Produk' },
    { id: 'ai-creator', label: 'AI & Konten Kreator' },
    { id: 'video-live', label: 'Video & Live Tools' },
    { id: 'automation', label: 'Bisnis & Otomatisasi' }
];

export const CATALOG_PRODUCTS = [
    {
        id: 'kawandigi-creator-tools',
        name: 'KawanDigi Creator Tools',
        tagline: 'Suite AI All-in-One: UGC Affiliate, Sketsa Drama & Character Maker',
        category: 'ai-creator',
        categoryLabel: 'AI & Konten Kreator',
        badge: 'TERLARIS • FLAGSHIP',
        badgeColor: 'orange',
        icon: 'sparkles',
        priceDisplay: 'Rp 69.000',
        originalPrice: 'Rp 399.000',
        priceNote: 'Mulai Rp 69rb (1 Device) / Rp 99rb (All Device VIP)',
        status: 'Tersedia • Akses Instan',
        isFlagship: true,
        appUrl: 'https://tools.kawandigi.site',
        appButtonText: 'Buka Aplikasi ↗',
        description: 'Platform web AI terlengkap untuk kreator & affiliate TikTok, Shopee, Reels, dan YouTube Shorts. Cukup upload foto atau link produk untuk menghasilkan naskah viral, storyboard visual, dan prompt siap pakai untuk Google Flow / Veo.',
        features: [
            'AI UGC Affiliate Video Creator (Riset hook & storyboard 9:16 otomatis)',
            'AI Sketsa Drama & Product Placement (Rekomendasi konsep drama 30–60s + Stepper Klip 10s)',
            'AI Influencer & Character Maker (3-Step Builder + Character Sheet konsisten)',
            'Google Flow / Veo Studio Integration & Panduan Tag Karakter',
            'BYOK (Bring Your Own Key) Gemini API — bebas kuota bulanan',
            'Lisensi Lifetime (Sekali bayar aktif selamanya)'
        ],
        packages: [
            {
                name: 'Lisensi 1 Device',
                price: 'Rp 69.000',
                priceNum: 69000,
                tier: 'all_access',
                deviceScope: 'single_device',
                note: 'Terkunci khusus di 1 HP atau 1 PC',
                waText: 'Halo Admin KawanDigi, saya ingin membeli Lisensi KawanDigi Creator Tools (1 Device - Rp 69.000).'
            },
            {
                name: 'Lisensi All Device (VIP)',
                price: 'Rp 99.000',
                priceNum: 99000,
                tier: 'all_access',
                deviceScope: 'all_devices',
                note: 'Bebas akses di banyak HP, Laptop, & PC (1 Email)',
                waText: 'Halo Admin KawanDigi, saya ingin membeli Lisensi KawanDigi Creator Tools (All Device VIP - Rp 99.000).'
            }
        ]
    },
    {
        id: 'ai-clipper-tool',
        name: 'KawanDigi AI Clipper Tool',
        tagline: 'Potong Video Panjang Jadi Klip Pendek Viral Otomatis',
        category: 'video-live',
        categoryLabel: 'Video & Live Tools',
        badge: 'BARU',
        badgeColor: 'brand',
        icon: 'scissors',
        priceDisplay: 'Hubungi Admin',
        originalPrice: '',
        priceNote: 'Tersedia paket lisensi desktop & update berkala',
        status: 'Tersedia',
        isFlagship: false,
        appUrl: null,
        description: 'Otomatisasi pemotongan video podcast, kajian, atau review panjang menjadi puluhan klip vertikal 9:16 siap upload ke TikTok, Instagram Reels, dan YouTube Shorts.',
        features: [
            'Deteksi otomatis momen paling menarik (Auto-Highlight)',
            'Crop vertikal 9:16 cerdas mengikuti wajah pembicara',
            'Generate subtitle / caption dinamis siap baca',
            'Batch export puluhan klip sekaligus hemat waktu editing'
        ],
        packages: [
            {
                name: 'Lisensi AI Clipper Tool',
                price: 'Tanya Promo',
                note: 'Konsultasi kebutuhan & aktivasi via WhatsApp',
                waText: 'Halo Admin KawanDigi, saya tertarik dengan produk KawanDigi AI Clipper Tool. Boleh info detail dan harganya?'
            }
        ]
    },
    {
        id: 'kawandigi-live-studio',
        name: 'KawanDigi Live Studio',
        tagline: 'Overlay & Manajemen Live Streaming TikTok / Shopee',
        category: 'video-live',
        categoryLabel: 'Video & Live Tools',
        badge: 'POPULER',
        badgeColor: 'brand',
        icon: 'radio',
        priceDisplay: 'Hubungi Admin',
        originalPrice: '',
        priceNote: 'Cocok untuk host live & toko online',
        status: 'Tersedia',
        isFlagship: false,
        appUrl: null,
        description: 'Tingkatkan tampilan profesional dan konversi keranjang kuning saat live streaming dengan tools kontrol visual, overlay promo dinamis, dan integrasi OBS yang ringan.',
        features: [
            'Overlay etalase, flash sale, & call-to-action interaktif',
            'Preset tampilan vertikal (9:16) & horizontal (16:9)',
            'Ringan dijalankan bersamaan dengan OBS / TikTok Live Studio',
            'Panduan setup lengkap untuk pemula'
        ],
        packages: [
            {
                name: 'Paket KawanDigi Live Studio',
                price: 'Tanya Promo',
                note: 'Konsultasi setup & lisensi via WhatsApp',
                waText: 'Halo Admin KawanDigi, saya tertarik dengan produk KawanDigi Live Studio. Boleh info detail dan harganya?'
            }
        ]
    },
    {
        id: 'tools-video-motion',
        name: 'Tools Video Motion & Visual FX',
        tagline: 'Aset & Generator Motion Graphic Siap Pakai',
        category: 'video-live',
        categoryLabel: 'Video & Live Tools',
        badge: 'KREATIF',
        badgeColor: 'emerald',
        icon: 'wand-2',
        priceDisplay: 'Hubungi Admin',
        originalPrice: '',
        priceNote: 'Aset grafis & efek visual siap tempel',
        status: 'Tersedia',
        isFlagship: false,
        appUrl: null,
        description: 'Lengkapi video promosi dan konten edukasi Anda dengan animasi teks, transisi modern, dan efek motion yang membuat penonton betah menonton hingga detik terakhir.',
        features: [
            'Koleksi elemen motion & transisi resolusi tinggi',
            'Kompatibel dengan CapCut, Premiere, dan editor populer',
            'Gaya visual modern cocok untuk iklan & affiliate',
            'Akses download instan tanpa batas'
        ],
        packages: [
            {
                name: 'Akses Tools Video Motion',
                price: 'Tanya Promo',
                note: 'Info lengkap & pembelian via WhatsApp',
                waText: 'Halo Admin KawanDigi, saya ingin info lebih lanjut tentang Tools Video Motion & Visual FX.'
            }
        ]
    },
    {
        id: 'ai-agent-affiliate',
        name: 'AI Agent Affiliate Content Creator',
        tagline: 'Asisten AI Riset Produk & Ide Konten Harian Otomatis',
        category: 'automation',
        categoryLabel: 'Bisnis & Otomatisasi',
        badge: 'OTOMASI',
        badgeColor: 'brand',
        icon: 'bot',
        priceDisplay: 'Hubungi Admin',
        originalPrice: '',
        priceNote: 'Solusi hemat waktu untuk tim affiliate',
        status: 'Tersedia',
        isFlagship: false,
        appUrl: null,
        description: 'Bangun alur kerja produksi konten affiliate yang konsisten setiap hari. Membantu riset angle jualan, menyusun kalender konten, dan mempercepat eksekusi tim.',
        features: [
            'Otomatisasi riset selling point & pain point audiens',
            'Template workflow siap pakai untuk produksi massal',
            'Integrasi alur kerja AI modern yang efisien',
            'Dukungan konsultasi implementasi'
        ],
        packages: [
            {
                name: 'Paket AI Agent Affiliate',
                price: 'Tanya Promo',
                note: 'Konsultasi & pemesanan via WhatsApp',
                waText: 'Halo Admin KawanDigi, saya tertarik dengan AI Agent Affiliate Content Creator. Boleh info detailnya?'
            }
        ]
    },
    {
        id: 'mentoring-ai-creator',
        name: 'Kelas & Mentoring Eksklusif AI Creator',
        tagline: 'Bimbingan Praktis Monetisasi Konten AI & Affiliate',
        category: 'ai-creator',
        categoryLabel: 'AI & Konten Kreator',
        badge: 'EKSLUSIF',
        badgeColor: 'orange',
        icon: 'graduation-cap',
        priceDisplay: 'Hubungi Admin',
        originalPrice: '',
        priceNote: 'Belajar terarah langsung dengan praktisi',
        status: 'Pendaftaran Dibuka',
        isFlagship: false,
        appUrl: null,
        description: 'Program pendampingan langkah demi langkah mulai dari riset produk laris, produksi video AI realistis dengan Google Flow / Veo, hingga strategi FYP dan konversi komisi.',
        features: [
            'Materi video terstruktur dari nol sampai siap upload',
            'Studi kasus nyata produk winning di TikTok & Shopee',
            'Trik menjaga konsistensi karakter & produk di video AI',
            'Akses tanya jawab & update materi berkala'
        ],
        packages: [
            {
                name: 'Daftar Kelas & Mentoring',
                price: 'Tanya Jadwal',
                note: 'Info kuota & biaya via WhatsApp',
                waText: 'Halo Admin KawanDigi, saya ingin bertanya tentang Kelas & Mentoring Eksklusif AI Creator.'
            }
        ]
    }
];
