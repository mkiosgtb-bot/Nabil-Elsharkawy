let shippingRates = [];

window.addEventListener('DOMContentLoaded', async () => {
  renderCartItems();
  await loadShippingRates();
});

function togglePaymentBox() {
  const method = document.getElementById('payment-method').value;
  const box = document.getElementById('transfer-box');
  box.style.display = (method === 'الدفع عند الاستلام') ? 'none' : 'block';
}

async function loadShippingRates() {
  const govSelect = document.getElementById('c-gov');
  
  // قائمة احتياطية جاهزة عشان القائمة عمرها ما تقف
  const fallbackGovs = [
    { governorate: 'استلام من المحل (طنطا)', cost: 0 },
    { governorate: 'الغربية', cost: 50 },
    { governorate: 'القاهرة والجيزة', cost: 65 },
    { governorate: 'الإسكندرية', cost: 70 },
    { governorate: 'الدقهلية', cost: 60 },
    { governorate: 'الشرقية', cost: 65 },
    { governorate: 'المنوفية', cost: 55 },
    { governorate: 'كفر الشيخ', cost: 55 },
    { governorate: 'البحيرة', cost: 60 },
    { governorate: 'القليوبية', cost: 60 },
    { governorate: 'دمياط', cost: 65 },
    { governorate: 'بورسعيد والإسماعيلية والسويس', cost: 75 },
    { governorate: 'الفيوم وبني سويف والمنيا', cost: 85 },
    { governorate: 'أسيوط وسوهاج وقنا والأقصر وأسوان', cost: 100 },
    { governorate: 'مطروح والبحر الأحمر وسيناء', cost: 110 }
  ];

  try {
    const { data, error } = await supabaseClient.from('shipping_rates').select('*').order('id');
    const list = (!error && data && data.length > 0) ? data : fallbackGovs;
    
    govSelect.innerHTML = list.map(s => 
      `<option value="${s.governorate}" data-cost="${s.cost}">${s.governorate} (${s.cost} ج.م)</option>`
    ).join('');
  } catch (e) {
    govSelect.innerHTML = fallbackGovs.map(s => 
      `<option value="${s.governorate}" data-cost="${s.cost}">${s.governorate} (${s.cost} ج.م)</option>`
    ).join('');
  }
  
  calculateTotals();
}

function renderCartItems() {
  const cart = getCart();
  const container = document.getElementById('cart-items-container');
  if (cart.length === 0) {
    container.innerHTML = '<p style="color:var(--muted); text-align:center; padding:30px;">السلة فارغة حالياً.. <a href="products.html" style="color:#b45309; font-weight:800;">تصفح قطع الغيار</a></p>';
    calculateTotals();
    return;
  }

  container.innerHTML = cart.map((item, idx) => `
    <div class="cart-item">
      <img src="${item.image_url}" alt="${item.name}" />
      <div style="flex:1;">
        <h4 style="font-size:15px;">${item.name}</h4>
        <small style="color:var(--muted);">${item.car_model} | ${item.price} ج.م</small>
      </div>
      <div class="qty-controls">
        <button class="qty-btn" onclick="changeQty(${idx}, -1)">-</button>
        <strong>${item.qty}</strong>
        <button class="qty-btn" onclick="changeQty(${idx}, 1)">+</button>
        <button class="btn btn-danger" style="padding:5px 9px; margin-right:6px;" onclick="removeItem(${idx})">🗑️</button>
      </div>
    </div>
  `).join('');
  calculateTotals();
}

function changeQty(idx, delta) {
  let cart = getCart();
  cart[idx].qty += delta;
  if (cart[idx].qty <= 0) cart.splice(idx, 1);
  saveCart(cart);
  renderCartItems();
}

function removeItem(idx) {
  let cart = getCart();
  cart.splice(idx, 1);
  saveCart(cart);
  renderCartItems();
}

function calculateTotals() {
  const cart = getCart();
  const subtotal = cart.reduce((sum, item) => sum + (item.price * item.qty), 0);
  const govSelect = document.getElementById('c-gov');
  const selectedOption = govSelect.options[govSelect.selectedIndex];
  const shipping = selectedOption ? Number(selectedOption.getAttribute('data-cost') || 0) : 0;

  document.getElementById('sub-total').innerText = subtotal + ' ج.م';
  document.getElementById('ship-total').innerText = shipping + ' ج.م';
  document.getElementById('grand-total').innerText = (subtotal + shipping) + ' ج.م';
}

async function submitOrder() {
  const cart = getCart();
  if (cart.length === 0) { alert('السلة فارغة!'); return; }

  const customer_name = document.getElementById('c-name').value.trim();
  const customer_phone = document.getElementById('c-phone').value.trim();
  const govSelect = document.getElementById('c-gov');
  const governorate = govSelect.value;
  const shipping_cost = Number(govSelect.options[govSelect.selectedIndex]?.getAttribute('data-cost') || 0);
  const address = document.getElementById('c-address').value.trim();
  const car_details = document.getElementById('c-car').value.trim();
  const payment_method = document.getElementById('payment-method').value;
  const receiptFile = document.getElementById('receipt-file').files[0];

  if (!customer_name || !customer_phone || !address) {
    alert('من فضلك اكتب الاسم ورقم الموبايل والعنوان بالتفصيل!');
    return;
  }

  if (payment_method !== 'الدفع عند الاستلام' && !receiptFile) {
    alert('من فضلك ارفع صورة إيصال التحويل!');
    return;
  }

  const btn = document.getElementById('submit-order-btn');
  btn.disabled = true;
  btn.innerText = '⏳ جاري إرسال طلبك...';

  let payment_receipt_url = '';
  if (receiptFile) {
    const fileName = `receipt_${Date.now()}_${receiptFile.name.replace(/[^a-zA-Z0-9.]/g, '')}`;
    const { error: upErr } = await supabaseClient.storage.from('parts-images').upload(fileName, receiptFile);
    if (!upErr) {
      const { data: pub } = supabaseClient.storage.from('parts-images').getPublicUrl(fileName);
      payment_receipt_url = pub.publicUrl;
    }
  }

  const subtotal = cart.reduce((sum, item) => sum + (item.price * item.qty), 0);
  const total_price = subtotal + shipping_cost;

  const { data, error } = await supabaseClient.from('orders').insert([{
    customer_name, customer_phone, governorate, address, car_details,
    payment_method, payment_receipt_url, items: cart, subtotal, shipping_cost, total_price
  }]).select();

  btn.disabled = false;
  btn.innerText = '✅ تأكيد وإرسال الطلب الآن';

  if (error) {
    alert('حدث خطأ أثناء إرسال الطلب: ' + error.message);
  } else {
    localStorage.removeItem('auto_parts_cart');
    alert(`🎉 تم استلام طلبك بنجاح! رقم الطلب: #${data[0].id}\nهنتواصل معاك فوراً لتأكيد الشحن.`);
    window.location.href = 'index.html';
  }
}
