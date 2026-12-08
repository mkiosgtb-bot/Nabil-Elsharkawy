window.addEventListener('DOMContentLoaded', () => {
  loadLatestProducts();
});

function searchFromHero() {
  const car = document.getElementById('hero-car').value;
  const cat = document.getElementById('hero-category').value;
  const q = document.getElementById('hero-query').value.trim();

  const params = new URLSearchParams();
  if (car) params.set('car', car);
  if (cat) params.set('cat', cat);
  if (q) params.set('q', q);

  window.location.href = `products.html?${params.toString()}`;
}

async function loadLatestProducts() {
  const container = document.getElementById('latest-products');
  const { data, error } = await supabaseClient
    .from('products')
    .select('*')
    .order('id', { ascending: false })
    .limit(8);

  if (error || !data || data.length === 0) {
    container.innerHTML = '<p style="text-align:center; grid-column:1/-1; padding:30px; color:#64748b;">لا توجد قطع مضافة حالياً. أضف أول قطعة من لوحة التحكم!</p>';
    return;
  }

  container.innerHTML = data.map(p => `
    <div class="product-card">
      <a href="product-details.html?id=${p.id}" class="product-img-wrap">
        <span class="origin-tag">${p.origin || 'أصلي'}</span>
        <img src="${p.image_url || DEFAULT_PART_IMG}" alt="${p.name}" loading="lazy" />
      </a>
      <div class="product-body">
        <div>
          <div class="car-tag">🚛 ${p.car_model} ${p.year_range ? '(' + p.year_range + ')' : ''}</div>
          <a href="product-details.html?id=${p.id}" class="product-title" style="display:block;">${p.name}</a>
          <div class="product-price">${Number(p.price).toLocaleString()} ج.م</div>
        </div>
        <div class="card-actions">
          <button class="btn btn-accent" style="flex:1;" onclick='addToCart(${JSON.stringify(p)})'>🛒 أضف للسلة</button>
          <a href="${getWhatsAppLink(p)}" target="_blank" class="btn btn-whatsapp" title="اطلب عبر واتساب">واتساب</a>
        </div>
      </div>
    </div>
  `).join('');
}
