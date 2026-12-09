window.addEventListener('DOMContentLoaded', async () => {
  await syncCartPricesFromDB();
  renderCartItems();
});

// سحب الأسعار الحقيقية من Supabase لضمان إن السعر عمره ما يكون صفر
async function syncCartPricesFromDB() {
  let cart = getCart();
  if (cart.length === 0) return;

  const ids = cart.map(item => item.id).filter(Boolean);
  if (ids.length === 0) return;

  const { data, error } = await supabaseClient
    .from('products')
    .select('id, name, price, image_url, car_model')
    .in('id', ids);

  if (!error && data) {
    cart = cart.map(item => {
      const dbProd = data.find(p => String(p.id) === String(item.id));
      if (dbProd) {
        return {
          ...item,
          name: dbProd.name,
          price: Number(dbProd.price) || 0,
          image_url: dbProd.image_url || item.image_url || DEFAULT_PART_IMG,
          car_model: dbProd.car_model || item.car_model || ''
        };
      }
      return item;
    });
    saveCart(cart);
  }
}

function togglePaymentBox() {
  const methodEl = document.getElementById('payment-method');
  const box = document.getElementById('transfer-box');
  if (!methodEl || !box) return;
  box.style.display = (methodEl.value === 'الدفع عند الاستلام') ? 'none' : 'block';
}

function renderCartItems() {
  const cart = getCart();
  const container = document.getElementById('cart-items-container');
  if (!container) return;

  if (cart.length === 0) {
    container.innerHTML = '<p style="color:#64748b; text-align:center; padding:30px;">السلة فارغة حالياً.. <a href="products.html" style="color:#b45309; font-weight:800;">تصفح قطع الغيار</a></p>';
    calculateTotals();
    return;
  }

  container.innerHTML = cart.map((item, idx) => {
    const unitPrice = Number(item.price) || 0;
    const qty = Number(item.qty) || 1;
    const itemTotal = unitPrice * qty;
    return `
      <div class="cart-item" style="display:flex;align-items:center;justify-content:space-between;gap:12px;padding:14px 0;border-bottom:1px solid #e2e8f0;">
        <img src="${item.image_url || DEFAULT_PART_IMG}" alt="${item.name}" style="width:65px;height:65px;object-fit:cover;border-radius:8px;" />
        <div style="flex:1;">
          <h4 style="font-size:15px;margin-bottom:4px;">${item.name}</h4>
          <small style="color:#64748b;">${item.car_model || ''} | سعر القطعة: ${unitPrice} ج.م</small>
          <div style="color:#b45309;font-weight:800;font-size:14px;margin-top:3px;">الإجمالي: ${itemTotal} ج.م</div>
        </div>
        <div class="qty-controls" style="display:flex;align-items:center;gap:8px;">
          <button type="button" class="qty-btn" onclick="changeQty(${idx}, -1)">-</button>
          <strong>${qty}</strong>
          <button type="button" class="qty-btn" onclick="changeQty(${idx}, 1)">+</button>
          <button type="button" class="btn btn-danger" style="padding:5px 9px;margin-right:6px;" onclick="removeItem(${idx})">🗑️</button>
        </div>
      </div>
    `;
  }).join('');

  calculateTotals();
}

function changeQty(idx, delta) {
  let cart = getCart();
  if (!cart[idx]) return;
  cart[idx].qty = (Number(cart[idx].qty) || 1) + delta;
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
  const subtotal = cart.reduce((sum, item) => sum + ((Number(item.price) || 0) * (Number(item.qty) || 1)), 0);

  const govSelect = document.getElementById('c-gov');
  let shipping = 0;
  if (govSelect && govSelect.selectedIndex >= 0) {
    const selectedOption = govSelect.options[govSelect.selectedIndex];
    shipping = Number(selectedOption.getAttribute('data-cost') || 0);
  }

  const subEl = document.getElementById('sub-total');
  const shipEl = document.getElementById('ship-total');
  const grandEl = document.getElementById('grand-total');

  if (subEl) subEl.innerText = subtotal + ' ج.م';
  if (shipEl) shipEl.innerText = shipping + ' ج.م';
  if (grandEl) grandEl.innerText = (subtotal + shipping) + ' ج.م';
}

async function submitOrder() {
  const cart = getCart();
  if (cart.length === 0) {
    alert('⚠️ السلة فارغة! أضف قطع غيار أولاً.');
    return;
  }

  const customer_name = (document.getElementById('c-name')?.value || '').trim();
  const customer_phone = (document.getElementById('c-phone')?.value || '').trim();
  const govSelect = document.getElementById('c-gov');
  const governorate = govSelect ? govSelect.value : 'غير محدد';
  const shipping_cost = govSelect && govSelect.selectedIndex >= 0
    ? Number(govSelect.options[govSelect.selectedIndex].getAttribute('data-cost') || 0)
    : 0;
  const address = (document.getElementById('c-address')?.value || '').trim();
  const car_details = (document.getElementById('c-car')?.value || '').trim();
  const payment_method = document.getElementById('payment-method')?.value || 'الدفع عند الاستلام';
  const receiptInput = document.getElementById('receipt-file');
  const receiptFile = receiptInput && receiptInput.files ? receiptInput.files[0] : null;

  if (!customer_name || !customer_phone || !address) {
    alert('⚠️ من فضلك اكتب الاسم ورقم الموبايل والعنوان بالتفصيل!');
    return;
  }

  if (payment_method !== 'الدفع عند الاستلام' && !receiptFile) {
    alert('⚠️ من فضلك ارفع صورة إيصال التحويل!');
    return;
  }

  const btn = document.getElementById('submit-order-btn');
  if (btn) {
    btn.disabled = true;
    btn.innerText = '⏳ جاري إرسال طلبك...';
  }

  try {
    let payment_receipt_url = '';
    if (receiptFile) {
      const fileName = `receipt_${Date.now()}.jpg`;
      const { error: upErr } = await supabaseClient.storage.from('parts-images').upload(fileName, receiptFile);
      if (!upErr) {
        const { data: pub } = supabaseClient.storage.from('parts-images').getPublicUrl(fileName);
        payment_receipt_url = pub.publicUrl;
      }
    }

    const subtotal = cart.reduce((sum, item) => sum + ((Number(item.price) || 0) * (Number(item.qty) || 1)), 0);
    const total_price = subtotal + shipping_cost;

    const { data, error } = await supabaseClient.from('orders').insert([{
      customer_name,
      customer_phone,
      governorate,
      address,
      car_details,
      payment_method,
      payment_receipt_url,
      items: cart,
      subtotal,
      shipping_cost,
      total_price
    }]).select();

    if (error) {
      alert('❌ خطأ في إرسال الطلب: ' + error.message);
    } else {
      localStorage.removeItem('auto_parts_cart');
      const orderId = (data && data[0]) ? data[0].id : '';
      alert(`🎉 تم استلام طلبك بنجاح! رقم الطلب: #${orderId}\nسنتواصل معك فوراً لتأكيد الشحن.`);
      window.location.href = 'index.html';
    }
  } catch (err) {
    alert('❌ حدث خطأ غير متوقع: ' + err.message);
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.innerText = '✅ تأكيد وإرسال الطلب الآن';
    }
  }
}

