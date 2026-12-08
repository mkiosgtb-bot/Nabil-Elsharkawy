let currentProduct = null;

window.addEventListener('DOMContentLoaded', async () => {
  const params = new URLSearchParams(window.location.search);
  const id = params.get('id');

  if (!id) {
    document.getElementById('details-container').innerHTML = '<p style="text-align:center; padding:40px;">❌ لم يتم تحديد القطعة.</p>';
    return;
  }

  const { data, error } = await supabaseClient
    .from('products')
    .select('*')
    .eq('id', id)
    .single();

  if (error || !data) {
    document.getElementById('details-container').innerHTML = '<p style="text-align:center; padding:40px;">❌ القطعة غير موجودة أو تم حذفها.</p>';
    return;
  }

  currentProduct = data;
  renderDetails(data);
});

function renderDetails(p) {
  const container = document.getElementById('details-container');
  const inStock = p.stock > 0;

  container.innerHTML = `
    <div class="details-card">
      <div>
        <img src="${p.image_url || DEFAULT_PART_IMG}" alt="${p.name}" class="details-img" />
      </div>

      <div>
        <span style="background:var(--primary); color:var(--accent); padding:5px 12px; border-radius:6px; font-weight:800; font-size:13px;">
          ${p.origin || 'أصلي'}
        </span>
        <h1 style="margin:12px 0 8px; color:var(--primary); font-size:28px;">${p.name}</h1>
        <div style="font-size:28px; font-weight:900; color:#b45309; margin-bottom:15px;">
          ${Number(p.price).toLocaleString()} ج.م
        </div>

        <table class="spec-table">
          <tr><td>🚛 السيارة المناسبة:</td><td>${p.car_model}</td></tr>
          <tr><td>📅 الموديل / السنة:</td><td>${p.year_range || 'جميع الموديلات'}</td></tr>
          <tr><td>📂 القسم:</td><td>${p.category}</td></tr>
          <tr><td>🔢 رقم القطعة (OEM):</td><td>${p.part_number || 'غير مسجل'}</td></tr>
          <tr><td>📦 حالة التوفر:</td><td style="color:${inStock ? 'var(--success)' : 'var(--danger)'}; font-weight:800;">
            ${inStock ? `متوفر في المخزن (${p.stock} قطعة)` : 'نفذت الكمية حالياً'}
          </td></tr>
        </table>

        <div class="qty-box">
          <label style="font-weight:800;">الكمية المطلوبة:</label>
          <input type="number" id="detail-qty" value="1" min="1" max="${p.stock || 99}" />
        </div>

        <div style="display:flex; gap:12px; flex-wrap:wrap;">
          <button class="btn btn-accent" style="flex:1; padding:14px; font-size:16px;" ${!inStock ? 'disabled' : ''} onclick="addDetailToCart()">
            🛒 أضف إلى سلة المشتريات
          </button>
          <a href="${getWhatsAppLink(p)}" target="_blank" class="btn btn-whatsapp" style="padding:14px 22px; font-size:16px;">
            💬 اطلب عبر واتساب
          </a>
        </div>
      </div>
    </div>
  `;
}

function addDetailToCart() {
  if (!currentProduct) return;
  const qty = parseInt(document.getElementById('detail-qty').value) || 1;
  let cart = getCart();
  const existing = cart.find(item => item.id === currentProduct.id);
  if (existing) {
    existing.qty += qty;
  } else {
    cart.push({
      id: currentProduct.id,
      name: currentProduct.name,
      price: Number(currentProduct.price),
      image_url: currentProduct.image_url || DEFAULT_PART_IMG,
      car_model: currentProduct.car_model,
      qty: qty
    });
  }
  saveCart(cart);
  showToast(`✅ تم إضافة ${qty} من "${currentProduct.name}" للسلة`);
}
