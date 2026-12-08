// ==========================================
// 🔴 ضع بيانات مشروعك من Supabase ورقم الواتساب هنا 🔴
// ==========================================
const SUPABASE_URL = 'https://zmorscwrhpmvjtxyulfd.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_c-ILv_p9ZSsYELEGGmloDg_vThS0TXE';
const STORE_WHATSAPP = '201009182214'; // اكتب رقم الواتساب بكود الدولة 20 بدون +
const STORE_NAME = 'محل الشرقاوى لقطع غيار السيارات'; // اكتب اسم المحل أو الشركة هنا
// ==========================================

const supabaseClient = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// صورة افتراضية في حالة عدم وجود صورة للقطعة
const DEFAULT_PART_IMG = 'https://placehold.co';

// إشعار سريع
function showToast(msg) {
  let t = document.getElementById('toast');
  if (!t) {
    t = document.createElement('div');
    t.id = 'toast';
    document.body.appendChild(t);
  }
  t.innerText = msg;
  t.style.display = 'block';
  setTimeout(() => { t.style.display = 'none'; }, 3000);
}

// دوال سلة المشتريات (LocalStorage)
function getCart() {
  return JSON.parse(localStorage.getItem('auto_parts_cart') || '[]');
}

function saveCart(cart) {
  localStorage.setItem('auto_parts_cart', JSON.stringify(cart));
  updateCartBadge();
}

function addToCart(product) {
  let cart = getCart();
  const existing = cart.find(item => item.id === product.id);
  if (existing) {
    existing.qty += 1;
  } else {
    cart.push({
      id: product.id,
      name: product.name,
      price: Number(product.price),
      image_url: product.image_url || DEFAULT_PART_IMG,
      car_model: product.car_model,
      qty: 1
    });
  }
  saveCart(cart);
  showToast(`✅ تم إضافة "${product.name}" إلى السلة`);
}

function updateCartBadge() {
  const cart = getCart();
  const totalItems = cart.reduce((sum, item) => sum + item.qty, 0);
  document.querySelectorAll('.cart-badge').forEach(el => {
    el.innerText = totalItems;
  });
}

// رابط واتساب سريع لقطعة معينة
function getWhatsAppLink(product) {
  const text = `السلام عليكم، أستفسر عن توفر القطعة دي:\n- الاسم: ${product.name}\n- السيارة: ${product.car_model}\n- السعر المعروض: ${product.price} ج.م`;
  return `https://wa.me{STORE_WHATSAPP}?text=${encodeURIComponent(text)}`;
}

document.addEventListener('DOMContentLoaded', () => {
  updateCartBadge();
  document.querySelectorAll('.store-title').forEach(el => el.innerText = STORE_NAME);
});
