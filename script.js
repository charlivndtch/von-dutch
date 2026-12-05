let products = [];
let cart = getJsonCookie('vonDutchCart') || [];

function saveJsonCookie(name, value, days = 7) {
  const expires = new Date(Date.now() + days * 864e5).toUTCString();
  const encodedValue = encodeURIComponent(JSON.stringify(value));
  document.cookie = `${name}=${encodedValue}; expires=${expires}; path=/; SameSite=Lax`;
}

function getJsonCookie(name) {
  const cookies = document.cookie ? document.cookie.split('; ') : [];
  for (const cookie of cookies) {
    const [cookieName, ...rest] = cookie.split('=');
    if (cookieName === name) {
      try {
        return JSON.parse(decodeURIComponent(rest.join('=')));
      } catch (e) {
        console.error('Помилка читання JSON з Cookie:', e);
        return null;
      }
    }
  }
  return null;
}

async function loadProducts() {
  try {
    const response = await fetch('store_db.json');
    if (!response.ok) {
      throw new Error(`HTTP статус: ${response.status}`);
    }
    products = await response.json();
    renderProducts(products, 'products-container');
  } catch (error) {
    console.error('Помилка завантаження store_db.json:', error);
    const container = document.getElementById('products-container');
    if (container) {
      container.innerHTML =
        '<p class="text-danger fw-bold">Не вдалося завантажити store_db.json. Перевірте запуск через Live Server або GitHub Pages / Vercel.</p>';
    }
  }
}

function renderProducts(productsList, containerId = 'products-container') {
  const container = document.getElementById(containerId);
  if (!container) return;

  container.innerHTML = '';

  if (!Array.isArray(productsList) || productsList.length === 0) {
    container.innerHTML = '<p class="fw-bold">Товарів поки немає.</p>';
    return;
  }

  productsList.forEach(product => {
    const discountBadge =
      product.discount && Number(product.discount) > 0
        ? `<span class="discount-badge">-${product.discount}%</span>`
        : '';

    const card = document.createElement('div');
    card.className = 'product-card';
    card.innerHTML = `
      <div>
        <div class="product-img-box mb-3">
          <img src="${product.image}" alt="${product.title}">
          ${discountBadge}
        </div>
        <h5 class="fw-bold fs-6">${product.title}</h5>
      </div>
      <div>
        <p class="fw-bold fs-5 mb-2">${product.price} UAH</p>
        <button class="btn-black-rect w-100" onclick="addToCart(${product.id})">В кошик</button>
      </div>
    `;
    container.appendChild(card);
  });
}

function addToCart(productId) {
  const product = products.find(item => item.id === productId);
  if (!product) return;

  const existingItem = cart.find(item => item.id === productId);

  if (existingItem) {
    existingItem.quantity += 1;
  } else {
    cart.push({
      id: product.id,
      title: product.title,
      price: product.price,
      image: product.image,
      quantity: 1
    });
  }

  saveJsonCookie('vonDutchCart', cart, 7);
  updateCartUI();
}

function changeQuantity(productId, delta) {
  const item = cart.find(i => i.id === productId);
  if (!item) return;

  item.quantity += delta;
  if (item.quantity <= 0) {
    cart = cart.filter(i => i.id !== productId);
  }

  saveJsonCookie('vonDutchCart', cart, 7);
  updateCartUI();
}

function updateCartUI() {
  const countEl = document.getElementById('cart-count');
  const itemsEl = document.getElementById('cart-items');
  const totalEl = document.getElementById('cart-total');

  const totalCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const totalSum = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);

  if (countEl) countEl.textContent = totalCount;
  if (totalEl) totalEl.textContent = totalSum;

  if (!itemsEl) return;

  if (cart.length === 0) {
    itemsEl.innerHTML = '<p class="text-muted">Ваш кошик поки порожній, треба це виправляти!</p>';
    return;
  }

  itemsEl.innerHTML = cart
    .map(
      item => `
      <div class="d-flex justify-content-between align-items-center border-bottom border-dark py-2">
        <div>
          <strong>${item.title}</strong><br>
          <small>${item.price} UAH × ${item.quantity} шт.</small>
        </div>
        <div class="d-flex align-items-center gap-2">
          <button class="btn-filter px-2 py-0" onclick="changeQuantity(${item.id}, -1)">-</button>
          <span class="fw-bold">${item.quantity}</span>
          <button class="btn-filter px-2 py-0" onclick="changeQuantity(${item.id}, 1)">+</button>
        </div>
      </div>
      `
    )
    .join('');
}

const orderForm = document.getElementById('order-form');
if (orderForm) {
  orderForm.addEventListener('submit', e => {
    e.preventDefault();
    if (cart.length === 0) {
      alert('Спочатку додайте товари до кошика!');
      return;
    }

    const name = document.getElementById('order-name')?.value || 'Клієнте';
    cart = [];
    saveJsonCookie('vonDutchCart', cart, 7);
    updateCartUI();
    e.target.reset();

    const modalEl = document.getElementById('cartModal');
    const modalInstance = modalEl ? bootstrap.Modal.getInstance(modalEl) : null;
    if (modalInstance) modalInstance.hide();

    alert(`Дякуємо, ${name}! Ваше замовлення оформлено.`);
  });
}

loadProducts();
updateCartUI();









