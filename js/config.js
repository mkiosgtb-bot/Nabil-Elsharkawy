const SUPABASE_URL = 'https://zmorscwrhpmvjtxyulfd.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_c-ILv_p9ZSsYELEGGmloDg_vThS0TXE';
const STORE_WHATSAPP = '201009182214';
const STORE_NAME = 'الشرقاوي لقطع غيار السيارات - نبيل الشرقاوي';

let supabaseClient = null;
try {
  if (window.supabase) {
    supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  }
} catch (e) {
  console.error(e);
}

const DEFAULT_PART_IMG = 'https://placehold.co';

function showToast(msg) {
  let t = document.getElementById('toast');
  if (!t) {
    t = document.createElement('div');
    t.id = 'toast';
    t.style.cssText = 'position:fixed;bottom:20px;left:20px;background:#0f172a;color:#fff;padding:14px 22px;border-radius:10px;border-right:5px solid #f59e0b;z-index:9999;font-weight:700;box-shadow:0 10px 20px rgba(0,0,0,0.3);';
    document.body.appendChild(t);
  }
  t.innerText = msg;
  t.style.display = 'block';
  setTimeout(() => { t.style.display = 'none'; }, 3000);
}

function getCart() {
  try {
    return JSON.parse(localStorage.getItem('auto_parts_cart') || '[]');
  } catch (e) {
    return [];
  }
}

function saveCart(cart) {
  localStorage.setItem('auto_parts_cart', JSON.stringify(cart));
  updateCartBadge();
}

function addToCart(productOrId, name, price, image_url, car_model) {
  let itemData = {};
  if (typeof productOrId === 'object' && productOrId !== null) {
    itemData = {
      id: productOrId.id,
      name: productOrId.name,
      price: Number(productOrId.price) || 0,
      image_url: productOrId.image_url || DEFAULT_PART_IMG,
      car_model: productOrId.car_model || ''
    };
  } else {
    itemData = {
      id: productOrId,
      name: name || 'قطعة غيار',
      price: Number(price) || 0,
      image_url: image_url || DEFAULT_PART_IMG,
      car_model: car_model || ''
    };
  }

  let cart = getCart();
  const existing = cart.find(item => String(item.id) === String(itemData.id));
  if (existing) {
    existing.qty = (Number(existing.qty) || 1) + 1;
  } else {
    cart.push({ ...itemData, qty: 1 });
  }
  saveCart(cart);
  showToast(`✅ تم إضافة "${itemData.name}" إلى السلة`);
}

function updateCartBadge() {
  const cart = getCart();
  const totalItems = cart.reduce((sum, item) => sum + (Number(item.qty) || 1), 0);
  document.querySelectorAll('.cart-badge').forEach(el => {
    el.innerText = totalItems;
  });
}

function getWhatsAppLink(product) {
  const slash = String.fromCharCode(47);
  const text = "السلام عليكم، أستفسر عن القطعة دي:\n- الاسم: " + product.name + "\n- السيارة: " + (product.car_model || "") + "\n- السعر: " + product.price + " ج.م";
  return "https:" + slash + slash + "wa.me" + slash + STORE_WHATSAPP + "?text=" + encodeURIComponent(text);
}


document.addEventListener('DOMContentLoaded', () => {
  updateCartBadge();
  document.querySelectorAll('.store-title').forEach(el => el.innerText = STORE_NAME);
});
