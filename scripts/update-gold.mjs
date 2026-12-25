import fs from 'node:fs';
import path from 'node:path';

const OUT_PATH = path.resolve('public/data/gold.json');

async function main() {
  let data = null;
  let source = '';

  // 1. Thử lấy trực tiếp từ API Phú Quý
  try {
    const res = await fetch(
      `https://be.phuquy.com.vn/jewelry/product-payment-service/api/sync-price-history/get-sync-table-history?_t=${Date.now()}`,
      { headers: { 'User-Agent': 'Mozilla/5.0' } }
    );
    if (res.ok) {
      const json = await res.json();
      if (json && Array.isArray(json.data) && json.data.length > 0) {
        const keys = ['24K', 'NPQ', 'SJC'];
        const filtered = keys
          .map(k => json.data.find(i => i.productType === k))
          .filter(Boolean);
        if (filtered.length === 3) {
          data = filtered;
          source = 'phuquy';
        }
      }
    }
  } catch {}

  // 2. Fallback sang vang.today
  if (!data) {
    const res = await fetch('https://www.vang.today/api/prices');
    if (!res.ok) throw new Error(`vang.today HTTP ${res.status}`);
    const json = await res.json();
    const p = json?.prices;
    if (!p) throw new Error('Invalid vang.today payload');
    const jw = p.DOJINHTV || p.PQHN24NTT;
    const ring = p.SJ9999 || p.BT9999NTT;
    const sjc = p.SJL1L10 || p.VNGSJC;
    if (!jw || !ring || !sjc) throw new Error('Missing gold keys in vang.today');
    data = [
      { productType: '24K', productTypeName: 'Vàng trang sức 999.9', priceIn: Math.round(jw.buy / 10), priceOut: Math.round(jw.sell / 10) },
      { productType: 'NPQ', productTypeName: 'Nhẫn tròn Phú Quý 999.9', priceIn: Math.round(ring.buy / 10), priceOut: Math.round(ring.sell / 10) },
      { productType: 'SJC', productTypeName: 'Vàng miếng SJC', priceIn: Math.round(sjc.buy / 10), priceOut: Math.round(sjc.sell / 10) }
    ];
    source = 'vang.today';
  }

  fs.mkdirSync(path.dirname(OUT_PATH), { recursive: true });
  fs.writeFileSync(OUT_PATH, JSON.stringify({ updatedAt: new Date().toISOString(), source, data }, null, 2));
  console.log(`Updated ${OUT_PATH} from ${source}`);
}

main().catch(err => {
  console.error('Failed to update gold.json:', err.message);
  process.exit(1);
});
