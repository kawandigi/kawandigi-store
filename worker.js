/**
 * KawanDigi Official Store - Cloudflare Worker & D1 API
 * Shares `kawandigi-db` with tools.kawandigi.site for unified License, Member, Order, Voucher, and Store management.
 */

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const db = env.DB;

    const corsHeaders = {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, DELETE, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, X-Admin-Pin',
      'Content-Type': 'application/json'
    };

    if (request.method === 'OPTIONS') {
      return new Response(null, { headers: corsHeaders });
    }

    const ensureD1Tables = async () => {
      if (!db) return;
      await db.prepare(`
        CREATE TABLE IF NOT EXISTS app_settings (
          key TEXT PRIMARY KEY,
          value TEXT NOT NULL,
          updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
      `).run();

      await db.prepare(`
        CREATE TABLE IF NOT EXISTS device_licenses (
          license_key TEXT PRIMARY KEY,
          tier TEXT NOT NULL,
          tier_name TEXT NOT NULL,
          device_id TEXT NOT NULL,
          device_name TEXT,
          email TEXT,
          device_scope TEXT DEFAULT 'single_device',
          status TEXT DEFAULT 'active',
          notes TEXT DEFAULT '',
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          activated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          last_verified DATETIME DEFAULT CURRENT_TIMESTAMP
        )
      `).run();

      await db.prepare(`
        CREATE TABLE IF NOT EXISTS members (
          id TEXT PRIMARY KEY,
          name TEXT,
          email TEXT UNIQUE,
          picture TEXT,
          plan TEXT,
          total_generates INTEGER DEFAULT 0,
          xp INTEGER DEFAULT 10,
          level TEXT DEFAULT 'Novice Creator',
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          last_active DATETIME DEFAULT CURRENT_TIMESTAMP
        )
      `).run();

      await db.prepare(`
        CREATE TABLE IF NOT EXISTS store_vouchers (
          code TEXT PRIMARY KEY,
          discount_type TEXT DEFAULT 'fixed',
          discount_value INTEGER DEFAULT 0,
          max_uses INTEGER DEFAULT 0,
          used_count INTEGER DEFAULT 0,
          active INTEGER DEFAULT 1,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
      `).run();

      await db.prepare(`
        CREATE TABLE IF NOT EXISTS store_orders (
          order_id TEXT PRIMARY KEY,
          product_id TEXT,
          product_name TEXT,
          package_name TEXT,
          tier TEXT DEFAULT 'all_access',
          device_scope TEXT DEFAULT 'single_device',
          base_price INTEGER DEFAULT 0,
          voucher_code TEXT DEFAULT '',
          discount_amount INTEGER DEFAULT 0,
          unique_code INTEGER DEFAULT 0,
          final_amount INTEGER DEFAULT 0,
          customer_name TEXT,
          customer_email TEXT,
          customer_wa TEXT,
          status TEXT DEFAULT 'pending',
          license_key TEXT DEFAULT '',
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          paid_at DATETIME
        )
      `).run();
    };

    const getStoredAdminPin = async () => {
      const fallback = (env.ADMIN_PIN || 'kawandigi88').trim();
      if (!db) return fallback;
      try {
        await ensureD1Tables();
        const row = await db.prepare("SELECT value FROM app_settings WHERE key = 'store_admin_pin'").first();
        if (row && row.value && row.value.trim().length >= 4) {
          return row.value.trim();
        }
      } catch (e) {
        console.warn('Read store_admin_pin error:', e.message);
      }
      return fallback;
    };

    const verifyAdminRequest = async (req) => {
      const provided = (req.headers.get('X-Admin-Pin') || '').trim();
      if (!provided) return false;
      const expected = await getStoredAdminPin();
      return provided === expected;
    };

    const upsertSetting = async (key, value) => {
      if (!db) return;
      await db.prepare(`
        INSERT INTO app_settings (key, value, updated_at)
        VALUES (?, ?, CURRENT_TIMESTAMP)
        ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = CURRENT_TIMESTAMP
      `).bind(key, String(value)).run();
    };

    const evaluateVoucher = async (codeRaw, basePrice) => {
      const code = (codeRaw || '').trim().toUpperCase();
      if (!code) return { valid: false, message: 'Kode voucher kosong.' };
      if (!db) return { valid: false, message: 'Database belum terhubung.' };

      const v = await db.prepare('SELECT * FROM store_vouchers WHERE UPPER(code) = ?').bind(code).first();
      if (!v || !v.active) {
        return { valid: false, message: 'Kode voucher tidak ditemukan atau sudah tidak aktif.' };
      }
      if (v.max_uses > 0 && v.used_count >= v.max_uses) {
        return { valid: false, message: 'Kuota pemakaian voucher ini sudah habis.' };
      }

      let discountAmount = 0;
      if (v.discount_type === 'percent') {
        discountAmount = Math.round((basePrice * Math.min(100, Math.max(0, v.discount_value))) / 100);
      } else {
        discountAmount = Math.min(basePrice, Math.max(0, v.discount_value));
      }

      return {
        valid: true,
        code: v.code,
        discount_type: v.discount_type,
        discount_value: v.discount_value,
        discount_amount: discountAmount,
        after_voucher: Math.max(0, basePrice - discountAmount)
      };
    };

    // =========================================================================
    // API ROUTES
    // =========================================================================
    if (url.pathname.startsWith('/api/')) {
      try {
        // 1. Public Storefront Catalog & Settings
        if (url.pathname === '/api/store/catalog' && request.method === 'GET') {
          let products = null;
          const settings = {
            whatsapp_number: '6282245565454',
            price_promo_1dev: 69000,
            price_original_1dev: 399000,
            price_promo_alldev: 99000,
            price_original_alldev: 699000
          };

          if (db) {
            await ensureD1Tables();
            const { results } = await db.prepare('SELECT key, value FROM app_settings').all();
            if (results) {
              for (const row of results) {
                if (row.key === 'store_products' && row.value) {
                  try {
                    const parsed = JSON.parse(row.value);
                    if (Array.isArray(parsed)) products = parsed;
                  } catch {}
                } else if (row.key === 'whatsapp_number' && row.value) {
                  settings.whatsapp_number = row.value.trim();
                } else if (row.key === 'price_promo_1dev' && row.value) {
                  settings.price_promo_1dev = parseInt(row.value, 10) || settings.price_promo_1dev;
                } else if (row.key === 'price_original_1dev' && row.value) {
                  settings.price_original_1dev = parseInt(row.value, 10) || settings.price_original_1dev;
                } else if (row.key === 'price_promo_alldev' && row.value) {
                  settings.price_promo_alldev = parseInt(row.value, 10) || settings.price_promo_alldev;
                } else if (row.key === 'price_original_alldev' && row.value) {
                  settings.price_original_alldev = parseInt(row.value, 10) || settings.price_original_alldev;
                }
              }
            }
          }

          return new Response(JSON.stringify({ status: 'success', products, settings }), { headers: corsHeaders });
        }

        // 1b. Public Validate Voucher
        if (url.pathname === '/api/store/voucher/validate' && request.method === 'POST') {
          if (!db) return new Response(JSON.stringify({ status: 'error', message: 'Database belum terhubung.' }), { status: 500, headers: corsHeaders });
          await ensureD1Tables();
          const body = await request.json();
          const basePrice = Math.max(0, parseInt(body?.base_price || '0', 10) || 0);
          const result = await evaluateVoucher(body?.code, basePrice);
          if (!result.valid) {
            return new Response(JSON.stringify({ status: 'error', message: result.message }), { status: 400, headers: corsHeaders });
          }
          return new Response(JSON.stringify({ status: 'success', data: result }), { headers: corsHeaders });
        }

        // 1c. Public Create Order (with Subtractive Unique Code)
        if (url.pathname === '/api/store/orders/create' && request.method === 'POST') {
          if (!db) return new Response(JSON.stringify({ status: 'error', message: 'Database belum terhubung.' }), { status: 500, headers: corsHeaders });
          await ensureD1Tables();

          const body = await request.json();
          const customerName = (body?.customer_name || '').trim();
          const customerEmail = (body?.customer_email || '').trim().toLowerCase();
          const customerWa = (body?.customer_wa || '').trim();
          const basePrice = Math.max(0, parseInt(body?.base_price || '0', 10) || 0);

          if (!customerName || !customerEmail || !customerWa || basePrice <= 0) {
            return new Response(JSON.stringify({ status: 'error', message: 'Nama, Email Google, No. WA, dan paket wajib diisi.' }), { status: 400, headers: corsHeaders });
          }

          let voucherCode = '';
          let discountAmount = 0;
          if (body?.voucher_code && body.voucher_code.trim()) {
            const vRes = await evaluateVoucher(body.voucher_code, basePrice);
            if (!vRes.valid) {
              return new Response(JSON.stringify({ status: 'error', message: vRes.message }), { status: 400, headers: corsHeaders });
            }
            voucherCode = vRes.code;
            discountAmount = vRes.discount_amount;
          }

          const afterVoucher = Math.max(0, basePrice - discountAmount);

          // Generate subtractive unique code (101 - 499) so final amount is LOWER than base price
          let uniqueCode = 0;
          let finalAmount = afterVoucher;

          if (afterVoucher > 1500) {
            const recentRes = await db.prepare("SELECT final_amount FROM store_orders WHERE status = 'pending' AND created_at >= datetime('now', '-1 day')").all();
            const activeAmounts = new Set((recentRes.results || []).map(r => r.final_amount));

            for (let attempt = 0; attempt < 25; attempt++) {
              const candidate = Math.floor(Math.random() * 399) + 101; // 101..499
              const candidateFinal = afterVoucher - candidate;
              if (candidateFinal > 0 && !activeAmounts.has(candidateFinal)) {
                uniqueCode = candidate;
                finalAmount = candidateFinal;
                break;
              }
            }
            if (uniqueCode === 0) {
              uniqueCode = Math.floor(Math.random() * 399) + 101;
              finalAmount = Math.max(1000, afterVoucher - uniqueCode);
            }
          }

          const now = new Date();
          const datePart = now.toISOString().slice(0, 10).replace(/-/g, '');
          const randSuffix = Math.random().toString(36).substring(2, 6).toUpperCase();
          const orderId = `KD-${datePart}-${randSuffix}`;

          await db.prepare(`
            INSERT INTO store_orders (
              order_id, product_id, product_name, package_name, tier, device_scope,
              base_price, voucher_code, discount_amount, unique_code, final_amount,
              customer_name, customer_email, customer_wa, status, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', CURRENT_TIMESTAMP)
          `).bind(
            orderId,
            (body.product_id || '').trim(),
            (body.product_name || 'Produk KawanDigi').trim(),
            (body.package_name || '').trim(),
            (body.tier || 'all_access').trim(),
            (body.device_scope || 'single_device').trim(),
            basePrice,
            voucherCode,
            discountAmount,
            uniqueCode,
            finalAmount,
            customerName,
            customerEmail,
            customerWa
          ).run();

          if (voucherCode) {
            await db.prepare('UPDATE store_vouchers SET used_count = used_count + 1 WHERE code = ?').bind(voucherCode).run();
          }

          return new Response(JSON.stringify({
            status: 'success',
            data: {
              order_id: orderId,
              product_name: (body.product_name || 'Produk KawanDigi').trim(),
              package_name: (body.package_name || '').trim(),
              base_price: basePrice,
              voucher_code: voucherCode,
              discount_amount: discountAmount,
              unique_code: uniqueCode,
              final_amount: finalAmount,
              customer_name: customerName,
              customer_email: customerEmail,
              customer_wa: customerWa
            }
          }), { headers: corsHeaders });
        }

        // 2. Admin Login Verification
        if (url.pathname === '/api/store/admin/login' && request.method === 'POST') {
          const body = await request.json();
          const pin = (body?.pin || '').trim();
          const expected = await getStoredAdminPin();
          if (pin && pin === expected) {
            return new Response(JSON.stringify({ status: 'success' }), { headers: corsHeaders });
          }
          return new Response(JSON.stringify({ status: 'error', message: 'PIN Admin salah.' }), { status: 401, headers: corsHeaders });
        }

        // Protected Admin Routes
        if (url.pathname.startsWith('/api/store/admin/')) {
          const isAuthorized = await verifyAdminRequest(request);
          if (!isAuthorized) {
            return new Response(JSON.stringify({ status: 'error', message: 'Unauthorized: PIN Admin tidak valid.' }), { status: 401, headers: corsHeaders });
          }

          if (!db) {
            return new Response(JSON.stringify({ status: 'error', message: 'Database D1 belum terhubung ke Worker.' }), { status: 500, headers: corsHeaders });
          }
          await ensureD1Tables();

          // 3. Save Store Products
          if (url.pathname === '/api/store/admin/products' && request.method === 'POST') {
            const body = await request.json();
            if (!Array.isArray(body?.products)) {
              return new Response(JSON.stringify({ status: 'error', message: 'Format daftar produk tidak valid.' }), { status: 400, headers: corsHeaders });
            }
            await upsertSetting('store_products', JSON.stringify(body.products));
            return new Response(JSON.stringify({ status: 'success', total: body.products.length }), { headers: corsHeaders });
          }

          // 4. Save Store Settings & Security PIN
          if (url.pathname === '/api/store/admin/settings' && request.method === 'POST') {
            const body = await request.json();
            if (body.whatsapp_number) {
              const cleanWa = String(body.whatsapp_number).replace(/[^0-9]/g, '');
              if (cleanWa) await upsertSetting('whatsapp_number', cleanWa);
            }
            if (body.price_promo_1dev) await upsertSetting('price_promo_1dev', parseInt(body.price_promo_1dev, 10));
            if (body.price_original_1dev) await upsertSetting('price_original_1dev', parseInt(body.price_original_1dev, 10));
            if (body.price_promo_alldev) await upsertSetting('price_promo_alldev', parseInt(body.price_promo_alldev, 10));
            if (body.price_original_alldev) await upsertSetting('price_original_alldev', parseInt(body.price_original_alldev, 10));

            if (body.new_admin_pin && String(body.new_admin_pin).trim().length >= 4) {
              await upsertSetting('store_admin_pin', String(body.new_admin_pin).trim());
            }

            return new Response(JSON.stringify({ status: 'success', message: 'Pengaturan toko berhasil disimpan.' }), { headers: corsHeaders });
          }

          // 5. List All Licenses (Shared with tools.kawandigi.site)
          if (url.pathname === '/api/store/admin/licenses' && request.method === 'GET') {
            const res = await db.prepare(`
              SELECT license_key, tier, tier_name, device_scope, status, notes, device_id, device_name, email, created_at, activated_at, last_verified
              FROM device_licenses
              ORDER BY rowid DESC
            `).all();
            return new Response(JSON.stringify({ status: 'success', data: res.results || [] }), { headers: corsHeaders });
          }

          // 6. Generate 1..10 License Keys
          if (url.pathname === '/api/store/admin/licenses/generate' && request.method === 'POST') {
            const body = await request.json();
            const tier = (body.tier || 'all_access').toLowerCase().trim();
            const deviceScope = (body.device_scope || 'single_device').toLowerCase().trim();
            const notes = (body.notes || '').trim();
            const count = Math.min(Math.max(parseInt(body.count || '1', 10) || 1, 1), 10);

            let tierName = 'All-Access VIP';
            let prefix = 'KD-VIP';
            if (tier === 'ugc') {
              tierName = 'AI UGC Affiliate Pro';
              prefix = 'KD-UGC';
            } else if (tier === 'drama') {
              tierName = 'AI Drama & Series Pro';
              prefix = 'KD-DRAMA';
            }

            const scopePrefix = deviceScope === 'all_devices' ? 'ALL' : '1DEV';
            const created = [];

            for (let i = 0; i < count; i++) {
              const randPart = Math.random().toString(36).substring(2, 6).toUpperCase() + '-' + (Date.now() + i).toString(36).substring(4).toUpperCase();
              const newKey = `${prefix}-${scopePrefix}-${randPart}`;

              await db.prepare(`
                INSERT INTO device_licenses (license_key, tier, tier_name, device_id, device_name, email, device_scope, status, notes, created_at)
                VALUES (?, ?, ?, '', '', '', ?, 'unused', ?, CURRENT_TIMESTAMP)
              `).bind(newKey, tier, tierName, deviceScope, notes).run();

              created.push({
                license_key: newKey,
                tier,
                tier_name: tierName,
                device_scope: deviceScope,
                status: 'unused',
                notes,
                created_at: new Date().toISOString()
              });
            }

            return new Response(JSON.stringify({ status: 'success', data: created }), { headers: corsHeaders });
          }

          // 7. Revoke / Delete License
          if (url.pathname === '/api/store/admin/licenses/revoke' && request.method === 'POST') {
            const body = await request.json();
            const key = (body.license_key || '').trim();
            if (!key) {
              return new Response(JSON.stringify({ status: 'error', message: 'Kode lisensi wajib diisi.' }), { status: 400, headers: corsHeaders });
            }
            await db.prepare('DELETE FROM device_licenses WHERE license_key = ?').bind(key).run();
            return new Response(JSON.stringify({ status: 'success', message: 'Lisensi berhasil dihapus/dicabut.' }), { headers: corsHeaders });
          }

          // 8. List Members
          if (url.pathname === '/api/store/admin/members' && request.method === 'GET') {
            const { results } = await db.prepare(`
              SELECT id, name, email, picture, plan, created_at, last_active
              FROM members
              ORDER BY last_active DESC
            `).all();
            return new Response(JSON.stringify({ status: 'success', data: results || [] }), { headers: corsHeaders });
          }

          // 9. Delete Member
          if (url.pathname === '/api/store/admin/members/delete' && request.method === 'POST') {
            const body = await request.json();
            const email = (body.email || '').trim().toLowerCase();
            if (!email) {
              return new Response(JSON.stringify({ status: 'error', message: 'Email wajib diisi.' }), { status: 400, headers: corsHeaders });
            }
            await db.prepare('DELETE FROM members WHERE LOWER(email) = ?').bind(email).run();
            return new Response(JSON.stringify({ status: 'success', message: `User ${email} dihapus.` }), { headers: corsHeaders });
          }

          // 10. List Orders
          if (url.pathname === '/api/store/admin/orders' && request.method === 'GET') {
            const { results } = await db.prepare('SELECT * FROM store_orders ORDER BY rowid DESC LIMIT 200').all();
            return new Response(JSON.stringify({ status: 'success', data: results || [] }), { headers: corsHeaders });
          }

          // 11. Approve Order (+ optionally generate license)
          if (url.pathname === '/api/store/admin/orders/approve' && request.method === 'POST') {
            const body = await request.json();
            const orderId = (body.order_id || '').trim();
            if (!orderId) {
              return new Response(JSON.stringify({ status: 'error', message: 'Order ID wajib diisi.' }), { status: 400, headers: corsHeaders });
            }

            const order = await db.prepare('SELECT * FROM store_orders WHERE order_id = ?').bind(orderId).first();
            if (!order) {
              return new Response(JSON.stringify({ status: 'error', message: 'Pesanan tidak ditemukan.' }), { status: 404, headers: corsHeaders });
            }

            let generatedKey = order.license_key || '';
            if (body.generate_license && !generatedKey) {
              const tier = (body.tier || order.tier || 'all_access').toLowerCase().trim();
              const deviceScope = (body.device_scope || order.device_scope || 'single_device').toLowerCase().trim();
              let tierName = 'All-Access VIP';
              let prefix = 'KD-VIP';
              if (tier === 'ugc') { tierName = 'AI UGC Affiliate Pro'; prefix = 'KD-UGC'; }
              else if (tier === 'drama') { tierName = 'AI Drama & Series Pro'; prefix = 'KD-DRAMA'; }

              const scopePrefix = deviceScope === 'all_devices' ? 'ALL' : '1DEV';
              const randPart = Math.random().toString(36).substring(2, 6).toUpperCase() + '-' + Date.now().toString(36).substring(4).toUpperCase();
              generatedKey = `${prefix}-${scopePrefix}-${randPart}`;

              const noteStr = `${order.order_id} • ${order.customer_name} (${order.customer_email})`;
              await db.prepare(`
                INSERT INTO device_licenses (license_key, tier, tier_name, device_id, device_name, email, device_scope, status, notes, created_at)
                VALUES (?, ?, ?, '', '', '', ?, 'unused', ?, CURRENT_TIMESTAMP)
              `).bind(generatedKey, tier, tierName, deviceScope, noteStr).run();
            }

            await db.prepare(`
              UPDATE store_orders
              SET status = 'paid', license_key = ?, paid_at = CURRENT_TIMESTAMP
              WHERE order_id = ?
            `).bind(generatedKey, orderId).run();

            return new Response(JSON.stringify({
              status: 'success',
              data: { order_id: orderId, status: 'paid', license_key: generatedKey }
            }), { headers: corsHeaders });
          }

          // 12. Cancel / Delete Order
          if (url.pathname === '/api/store/admin/orders/cancel' && request.method === 'POST') {
            const body = await request.json();
            const orderId = (body.order_id || '').trim();
            if (!orderId) return new Response(JSON.stringify({ status: 'error', message: 'Order ID wajib diisi.' }), { status: 400, headers: corsHeaders });
            if (body.hard_delete) {
              await db.prepare('DELETE FROM store_orders WHERE order_id = ?').bind(orderId).run();
            } else {
              await db.prepare("UPDATE store_orders SET status = 'cancelled' WHERE order_id = ?").bind(orderId).run();
            }
            return new Response(JSON.stringify({ status: 'success' }), { headers: corsHeaders });
          }

          // 13. List Vouchers
          if (url.pathname === '/api/store/admin/vouchers' && request.method === 'GET') {
            const { results } = await db.prepare('SELECT * FROM store_vouchers ORDER BY rowid DESC').all();
            return new Response(JSON.stringify({ status: 'success', data: results || [] }), { headers: corsHeaders });
          }

          // 14. Save Voucher
          if (url.pathname === '/api/store/admin/vouchers/save' && request.method === 'POST') {
            const body = await request.json();
            const code = (body.code || '').trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '');
            if (!code) return new Response(JSON.stringify({ status: 'error', message: 'Kode voucher wajib diisi.' }), { status: 400, headers: corsHeaders });
            const discountType = body.discount_type === 'percent' ? 'percent' : 'fixed';
            const discountValue = Math.max(0, parseInt(body.discount_value || '0', 10) || 0);
            const maxUses = Math.max(0, parseInt(body.max_uses || '0', 10) || 0);
            const active = body.active === false ? 0 : 1;

            await db.prepare(`
              INSERT INTO store_vouchers (code, discount_type, discount_value, max_uses, used_count, active, created_at)
              VALUES (?, ?, ?, ?, 0, ?, CURRENT_TIMESTAMP)
              ON CONFLICT(code) DO UPDATE SET
                discount_type = excluded.discount_type,
                discount_value = excluded.discount_value,
                max_uses = excluded.max_uses,
                active = excluded.active
            `).bind(code, discountType, discountValue, maxUses, active).run();

            return new Response(JSON.stringify({ status: 'success', code }), { headers: corsHeaders });
          }

          // 15. Delete Voucher
          if (url.pathname === '/api/store/admin/vouchers/delete' && request.method === 'POST') {
            const body = await request.json();
            const code = (body.code || '').trim().toUpperCase();
            if (!code) return new Response(JSON.stringify({ status: 'error', message: 'Kode wajib diisi.' }), { status: 400, headers: corsHeaders });
            await db.prepare('DELETE FROM store_vouchers WHERE UPPER(code) = ?').bind(code).run();
            return new Response(JSON.stringify({ status: 'success' }), { headers: corsHeaders });
          }
        }

        return new Response(JSON.stringify({ status: 'error', message: 'Endpoint tidak ditemukan.' }), { status: 404, headers: corsHeaders });
      } catch (err) {
        return new Response(JSON.stringify({ status: 'error', error: err.message }), { status: 500, headers: corsHeaders });
      }
    }

    // Serve static files
    if (env.ASSETS) {
      return env.ASSETS.fetch(request);
    }
    return new Response('Assets binding not configured', { status: 404 });
  }
};
