let allProductsData = [];
let filteredData = [];
let currentPage = 1;
const ITEMS_PER_PAGE = 20; // عدد القطع في كل صفحة

window.addEventListener('DOMContentLoaded', async () => {
  // قراءة الفلاتر لو جاية من الصفحة الرئيسية
  const params = new URLSearchParams(window.location.search);
  if (params.get('car')) document.getElementById('f-car').value = params.get('car');
  if (params.get('cat')) document.getElementById('f-category').value = params.get('cat');
  if (params.get('q')) document.getElementById('f-query').value = params.get('q');

  await fetchAllProducts();
});

async function fetchAllProducts() {
  const { data, error } = await supabaseClient
    .from('products')
    .select('*')
    .order('id', { ascending: false });

  if (error) {
    document.getElementById('results-count').innerText = '❌ حدث خطأ في تحميل البيانات';
    return;
  }

  allProductsData = data || [];
  applyFilters();
}

function applyFilters() {
  const q = document.getElementById('f-query').value.trim().toLowerCase();
  const car = document.getElementById('f-car').value;
  const cat = document.getElementById('f-category').value;
  const origin = document.getElementById('f-origin').value;
  const sortBy = document.getElementById('sort-by').value;

  filteredData = allProductsData.filter(p => {
    const matchQ = !q || p.name.toLowerCase().includes(q) || (p.part_number && p.part_number.toLowerCase().includes(q));
    const matchCar = !car || p.car_model === car;
    const matchCat = !cat || p.category === cat;
    const matchOrigin = !origin || p.origin === origin;
    return matchQ && matchCar && matchCat && matchOrigin;
  });

  if (sortBy === 'price-asc') {
    filteredData.sort((a, b) => Number(a.price) - Number(b.price));
  } else if (sortBy === 'price-desc') {
    filteredData.sort((a, b) => Number(b.price) - Number(a.price));
  }

  currentPage = 1;
  renderCurrentPage();
}

function resetFilters() {
  document.getElementById('f-query').value = '';
  document.getElementById('f-car').value = '';
  document.getElementById('f-category').value = '';
  document.getElementById('f-origin').value = '';
  document.getElementById('sort-by').value = 'newest';
  applyFilters();
}

function renderCurrentPage() {
  const container = document.getElementById('products-container');
  const countEl = document.getElementById('results-count');
  countEl.innerText = `عدد القطع المتاحة: ${filteredData.length} قطعة`;

  if (filteredData.length === 0) {
    container.innerHTML = '<p style="text-align:center; grid-column:1/-1; padding:40px; font-weight:700; color:#64748b;">لا توجد قطع غيار مطابقة لبحثك حالياً.</p>';
    document.getElementById('pagination-controls').innerHTML = '';
    return;
  }

  const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
  const pageItems = filteredData.slice(startIndex, startIndex + ITEMS_PER_PAGE);

  container.innerHTML = pageItems.map(p => `
    <div class="product-card">
      <a href="product-details.html?id=${p.id}" class="product-img-wrap">
        <span class="origin-tag">${p.origin || 'أصلي'}</span>
        <img src="${p.image_url || DEFAULT_PART_IMG}" alt="${p.name}" loading="lazy" />
      </a>
      <div class="product-body">
        <div>
          <div class="car-tag">🚛 ${p.car_model} ${p.year_range ? '(' + p.year_range + ')' : ''}</div>
          <a href="product-details.html?id=${p.id}" class="product-title" style="display:block;">${p.name}</a>
          ${p.part_number ? `<small style="color:#64748b; display:block; margin-bottom:5px;">رقم القطعة: ${p.part_number}</small>` : ''}
          <div class="product-price">${Number(p.price).toLocaleString()} ج.م</div>
        </div>
        <div class="card-actions">
         <button class="btn btn-accent" style="flex:1;" onclick="addProductById(${p.id})">🛒 أضف للسلة</button>

          <a href="${getWhatsAppLink(p)}" target="_blank" class="btn btn-whatsapp">واتساب</a>
        </div>
      </div>
    </div>
  `).join('');

  renderPagination();
}

function renderPagination() {
  const totalPages = Math.ceil(filteredData.length / ITEMS_PER_PAGE);
  const controls = document.getElementById('pagination-controls');

  if (totalPages <= 1) {
    controls.innerHTML = '';
    return;
  }

  let html = `<button class="page-btn" ${currentPage === 1 ? 'disabled' : ''} onclick="goToPage(${currentPage - 1})">السابق</button>`;

  for (let i = 1; i <= totalPages; i++) {
    if (i === 1 || i === totalPages || (i >= currentPage - 2 && i <= currentPage + 2)) {
      html += `<button class="page-btn ${i === currentPage ? 'active' : ''}" onclick="goToPage(${i})">${i}</button>`;
    } else if (i === currentPage - 3 || i === currentPage + 3) {
      html += `<span>...</span>`;
    }
  }

  html += `<button class="page-btn" ${currentPage === totalPages ? 'disabled' : ''} onclick="goToPage(${currentPage + 1})">التالي</button>`;
  controls.innerHTML = html;
}

function goToPage(page) {
  currentPage = page;
  renderCurrentPage();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function addProductById(id) {
  const product = allProductsData.find(item => item.id === id);
  if (product) {
    addToCart(product);
  }
}
