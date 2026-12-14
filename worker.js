/**
 * KawanDigi Official Store - Cloudflare Worker & D1 API
 * Shares `kawandigi-db` with tools.kawandigi.site for unified License, Member, and Store management.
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
