let allProducts = [];

window.addEventListener('DOMContentLoaded', async () => {
  const { data: { session } } = await supabaseClient.auth.getSession();
  if (session) {
    showDashboard();
  }
});

async function loginAdmin() {
  const email = document.getElementById('admin-email').value.trim();
  const password = document.getElementById('admin-password').value;
  const errEl = document.getElementById('login-error');
  errEl.innerText = 'جاري التحقق...';

  const { error } = await supabaseClient.auth.signInWithPassword({ email, password });
  if (error) {
    errEl.innerText = '❌ بيانات الدخول غير صحيحة!';
  } else {
    errEl.innerText = '';
    showDashboard();
  }
}

async function logoutAdmin() {
  await supabaseClient.auth.signOut();
  location.reload();
}

function showDashboard() {
  document.getElementById('login-screen').style.display = 'none';
  document.getElementById('dashboard-screen').style.display = 'block';
  loadOrders();
  loadProducts();
  loadShipping();
}

function switchTab(tabId, btn) {
  document.querySelectorAll('.panel').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
  document.getElementById(tabId).classList.add('active');
  btn.classList.add('active');
}

function compressImage(file, maxWidth = 800, quality = 0.75) {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = (event) => {
      const img = new Image();
      img.src = event.target.result;
      img.onload = () => {
        const canvas = document.createElement('canvas');
        let width = img.width;
        let height = img.height;
        if (width > maxWidth) {
          height = Math.round((height * maxWidth) / width);
          width = maxWidth;
        }
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);
        canvas.toBlob((blob) => {
          resolve(blob);
        }, 'image/webp', quality);
      };
    };
  });
}

async function addProduct() {
  const name = document.getElementById('p-name').value.trim();
  const part_number = document.getElementById('p-number').value.trim();
  const car_model = document.getElementById('p-car').value;
  const year_range = document.getElementById('p-year').value.trim();
  const category = document.getElementById('p-category').value;
  const origin = document.getElementById('p-origin').value;
  const price = parseFloat(document.getElementById('p-price').value);
  const stock = parseInt(document.getElementById('p-stock').value) || 0;
  const imageFile = document.getElementById('p-image').files[0];

  if (!name || !price) {
    alert('من فضلك اكتب اسم القطعة والسعر على الأقل!');
    return;
  }

  const btn = document.getElementById('save-prod-btn');
  btn.disabled = true;
  btn.innerText = '⏳ جاري ضغط الصورة والحفظ...';

  let image_url = '';
  if (imageFile) {
    const compressedBlob = await compressImage(imageFile);
    const fileName = `part_${Date.now()}.webp`;
    const { error: uploadError } = await supabaseClient.storage
      .from('parts-images')
      .upload(fileName, compressedBlob, { contentType: 'image/webp' });

    if (uploadError) {
      alert('خطأ في رفع الصورة: ' + uploadError.message);
      btn.disabled = false;
      btn.innerText = '💾 حفظ وإضافة للمتجر';
      return;
    }
    const { data: pubUrl } = supabaseClient.storage.from('parts-images').getPublicUrl(fileName);
    image_url = pubUrl.publicUrl;
  }

  const { error } = await supabaseClient.from('products').insert([{
    name, part_number, car_model, year_range, category, origin, price, stock, image_url
  }]);

  btn.disabled = false;
  btn.innerText = '💾 حفظ وإضافة للمتجر';

  if (error) {
    alert('خطأ في الحفظ: ' + error.message);
  } else {
    showToast('✅ تم إضافة القطعة بنجاح!');
    document.getElementById('p-name').value = '';
    document.getElementById('p-number').value = '';
    document.getElementById('p-price').value = '';
    document.getElementById('p-image').value = '';
    loadProducts();
  }
}
async function loadProducts() {
  const { data, error } = await supabaseClient.from('products').select('*').order('id', { ascending: false });
  if (error) return;
  allProducts = data;
  document.getElementById('stat-products').innerText = data.length;
  document.getElementById('prod-count-label').innerText = data.length;
  renderProductsTable(data);
}

function renderProductsTable(list) {
  const tbody = document.getElementById('products-tbody');
  tbody.innerHTML = list.map(p => `
    <tr>
      <td><img src="${p.image_url || DEFAULT_PART_IMG}" class="prod-img" /></td>
      <td><strong>${p.name}</strong><br><small style="color:#64748b">${p.part_number || ''}</small></td>
      <td>${p.car_model}<br><small>${p.year_range || ''}</small></td>
      <td>${p.category}<br><span class="badge-ship">${p.origin || ''}</span></td>
      <td><input type="number" id="price-${p.id}" value="${p.price}" style="width:95px; padding:5px;" /></td>
      <td><input type="number" id="stock-${p.id}" value="${p.stock}" style="width:70px; padding:5px;" /></td>
      <td>
        <button class="btn btn-success" style="padding:6px 10px;" onclick="updateProduct(${p.id})">حفظ</button>
        <button class="btn btn-danger" style="padding:6px 10px;" onclick="deleteProduct(${p.id})">حذف</button>
      </td>
    </tr>
  `).join('');
}

function filterAdminProducts() {
  const q = document.getElementById('search-admin-prod').value.toLowerCase();
  const filtered = allProducts.filter(p =>
    p.name.toLowerCase().includes(q) || p.car_model.toLowerCase().includes(q) || (p.part_number && p.part_number.toLowerCase().includes(q))
  );
  renderProductsTable(filtered);
}

async function updateProduct(id) {
  const price = parseFloat(document.getElementById(`price-${id}`).value);
  const stock = parseInt(document.getElementById(`stock-${id}`).value);
  const { error } = await supabaseClient.from('products').update({ price, stock }).eq('id', id);
  if (!error) showToast('✅ تم تحديث السعر والمخزون');
}

async function deleteProduct(id) {
  if (!confirm('متأكد إنك عايز تمسح القطعة دي؟')) return;
  const { error } = await supabaseClient.from('products').delete().eq('id', id);
  if (!error) {
    showToast('🗑️ تم حذف القطعة');
    loadProducts();
  }
}

async function loadOrders() {
  const { data, error } = await supabaseClient.from('orders').select('*').order('id', { ascending: false });
  if (error) return;

  document.getElementById('stat-orders').innerText = data.length;
  document.getElementById('stat-pending').innerText = data.filter(o => o.status === 'قيد المراجعة').length;
  const totalSales = data.filter(o => o.status !== 'ملغي').reduce((acc, o) => acc + Number(o.total_price), 0);
  document.getElementById('stat-sales').innerText = totalSales.toLocaleString();

  const tbody = document.getElementById('orders-tbody');
  tbody.innerHTML = data.map(o => {
    const itemsList = (o.items || []).map(i => `• ${i.name} (×${i.qty}) - ${i.price * i.qty} ج.م`).join('<br>');
    const receiptLink = o.payment_receipt_url ? `<br><a href="${o.payment_receipt_url}" target="_blank" style="color:blue; font-weight:700;">📎 عرض الإيصال</a>` : '';
    return `
      <tr>
        <td><strong>#${o.id}</strong><br><small>${new Date(o.created_at).toLocaleDateString('ar-EG')}</small></td>
        <td><strong>${o.customer_name}</strong><br><a href="tel:${o.customer_phone}">${o.customer_phone}</a><br><small>${o.car_details || ''}</small></td>
        <td><strong>${o.governorate}</strong><br><small>${o.address}</small></td>
        <td style="font-size:13px;">${itemsList}</td>
        <td>${o.payment_method}${receiptLink}</td>
        <td><strong>${o.total_price} ج.م</strong><br><small>(شحن: ${o.shipping_cost})</small></td>
        <td>
          <select onchange="updateOrderStatus(${o.id}, this.value)" style="padding:6px; font-weight:700;">
            <option value="قيد المراجعة" ${o.status==='قيد المراجعة'?'selected':''}>🟡 قيد المراجعة</option>
            <option value="جاري التجهيز" ${o.status==='جاري التجهيز'?'selected':''}>🔵 جاري التجهيز</option>
            <option value="خرج للتوصيل" ${o.status==='خرج للتوصيل'?'selected':''}>🚚 خرج للتوصيل</option>
            <option value="تم التسليم" ${o.status==='تم التسليم'?'selected':''}>🟢 تم التسليم</option>
            <option value="ملغي" ${o.status==='ملغي'?'selected':''}>🔴 ملغي</option>
          </select>
        </td>
                <td style="display:flex; gap:5px; flex-wrap:wrap;">
          <button class="btn btn-dark" style="padding:6px 10px;" onclick='printInvoice(${JSON.stringify(o)})'>🖨️ فاتورة</button>
          <button class="btn btn-danger" style="padding:6px 10px;" onclick="deleteOrder(${o.id})">🗑️ حذف</button>
        </td>

      </tr>
    `;
  }).join('');
}

async function updateOrderStatus(id, status) {
  const { error } = await supabaseClient.from('orders').update({ status }).eq('id', id);
  if (!error) {
    showToast(`✅ تم تغيير حالة الطلب #${id} إلى (${status})`);
    loadOrders();
  }
}

function printInvoice(order) {
  const w = window.open('', '_blank');
  const itemsHtml = order.items.map(i => `<tr><td>${i.name}</td><td>${i.qty}</td><td>${i.price}</td><td>${i.price * i.qty}</td></tr>`).join('');
  w.document.write(`
    <html dir="rtl"><head><title>فاتورة #${order.id}</title>
    <style>body{font-family:Arial;padding:20px;} table{width:100%;border-collapse:collapse;margin-top:15px;} th,td{border:1px solid #000;padding:8px;text-align:right;}</style>
    </head><body>
    <h2>فاتورة بيع قطع غيار - طلب رقم #${order.id}</h2>
    <p><strong>العميل:</strong> ${order.customer_name} | <strong>الموبايل:</strong> ${order.customer_phone}</p>
    <p><strong>العنوان:</strong> ${order.governorate} - ${order.address}</p>
    <table><thead><tr><th>القطعة</th><th>الكمية</th><th>السعر</th><th>الإجمالي</th></tr></thead><tbody>${itemsHtml}</tbody></table>
    <h3>الشحن: ${order.shipping_cost} ج.م | الإجمالي المطلوب: ${order.total_price} ج.م</h3>
    <script>window.print();<\/script></body></html>
  `);
  w.document.close();
}

async function loadShipping() {
  const { data } = await supabaseClient.from('shipping_rates').select('*').order('id');
  if (!data) return;
  document.getElementById('shipping-tbody').innerHTML = data.map(s => `
    <tr>
      <td><strong>${s.governorate}</strong></td>
      <td><input type="number" id="ship-${s.id}" value="${s.cost}" style="width:120px;" /></td>
      <td><button class="btn btn-success" onclick="updateShipping(${s.id})">حفظ السعر</button></td>
    </tr>
  `).join('');
}

async function updateShipping(id) {
  const cost = parseFloat(document.getElementById(`ship-${id}`).value);
  const { error } = await supabaseClient.from('shipping_rates').update({ cost }).eq('id', id);
  if (!error) showToast('✅ تم تحديث سعر الشحن');
}

async function deleteOrder(id) {
  if (!confirm(`متأكد إنك عايز تمسح الطلب رقم #${id} نهائياً؟`)) return;
  const { error } = await supabaseClient.from('orders').delete().eq('id', id);
  if (error) {
    alert('خطأ في الحذف: ' + error.message);
  } else {
    showToast(`🗑️ تم حذف الطلب #${id}`);
    loadOrders();
  }
}
