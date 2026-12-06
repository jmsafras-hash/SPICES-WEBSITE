// ============================================================================
// SAFI SPICES — Core Interactive Application Logic (Pure Vanilla JS)
// Features: Currency Switcher, Persistent Spice Bag Drawer, WhatsApp Checkout,
//           Quick View Modal, Category Filters, Scroll Reveal, Mobile Menu,
//           FAQ Accordion, Forms & Luxury Toast Notifications.
// ============================================================================

(function () {
  const STORAGE_CART_KEY = 'safi_spices_bag_v1';
  const STORAGE_CURRENCY_KEY = 'safi_spices_currency_v1';
  const WHATSAPP_NUMBER = '94771234567'; // Replace with live Safi Spices WhatsApp business number

  const state = {
    currency: localStorage.getItem(STORAGE_CURRENCY_KEY) || 'LKR',
    cart: JSON.parse(localStorage.getItem(STORAGE_CART_KEY) || '[]'),
    activeModalProduct: null,
    selectedWeightIndex: 0
  };

  // --- Formatting Helpers ---
  function formatPrice(priceLKR, priceUSD, multiplier = 1) {
    if (state.currency === 'USD') {
      return '$' + (priceUSD * multiplier).toFixed(2);
    }
    const val = Math.round((priceLKR * multiplier) / 10) * 10;
    return 'LKR ' + val.toLocaleString('en-US');
  }

  function saveCart() {
    localStorage.setItem(STORAGE_CART_KEY, JSON.stringify(state.cart));
    updateCartUI();
  }

  // --- Toast Notification ---
  function showToast(title, subtitle = '') {
    let container = document.getElementById('safi-toast-container');
    if (!container) {
      container = document.createElement('div');
      container.id = 'safi-toast-container';
      container.className = 'fixed bottom-6 right-6 z-[90] flex flex-col gap-3 pointer-events-none max-w-sm';
      document.body.appendChild(container);
    }

    const toast = document.createElement('div');
    toast.className = 'safi-toast pointer-events-auto bg-espresso text-parchment border border-saffron/30 rounded-xl px-5 py-3.5 shadow-warm-lg flex items-start gap-3';
    toast.innerHTML = `
      <span class="w-6 h-6 rounded-full bg-saffron/20 text-saffron flex items-center justify-center shrink-0 mt-0.5">
        <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7"/></svg>
      </span>
      <div>
        <p class="text-sm font-semibold tracking-wide">${title}</p>
        ${subtitle ? `<p class="text-xs text-parchment/70 mt-0.5">${subtitle}</p>` : ''}
      </div>
    `;
    container.appendChild(toast);
    requestAnimationFrame(() => toast.classList.add('show'));
    setTimeout(() => {
      toast.classList.remove('show');
      setTimeout(() => toast.remove(), 350);
    }, 3200);
  }

  // --- Cart Operations ---
  function addToBag(productId, weightIndex = 0, qty = 1) {
    const product = (window.SAFI_PRODUCTS || []).find((p) => p.id === productId);
    if (!product) return;
    const weightObj = (product.weights && product.weights[weightIndex]) || { label: product.weightLabel, multiplier: 1 };
    const key = `${product.id}__${weightObj.label}`;
    const existing = state.cart.find((item) => item.key === key);

    if (existing) {
      existing.qty += qty;
    } else {
      state.cart.push({
        key,
        id: product.id,
        name: product.name,
        image: product.image,
        weightLabel: weightObj.label,
        multiplier: weightObj.multiplier,
        priceLKR: product.priceLKR,
        priceUSD: product.priceUSD,
        qty
      });
    }
    saveCart();
    showToast(`Added to Spice Bag`, `${product.name} (${weightObj.label})`);
  }

  function updateCartQty(key, delta) {
    const idx = state.cart.findIndex((i) => i.key === key);
    if (idx === -1) return;
    state.cart[idx].qty += delta;
    if (state.cart[idx].qty <= 0) {
      state.cart.splice(idx, 1);
    }
    saveCart();
  }

  function removeCartItem(key) {
    state.cart = state.cart.filter((i) => i.key !== key);
    saveCart();
  }

  function clearCart() {
    state.cart = [];
    saveCart();
  }

  // --- Inject Global Spice Bag Drawer & Quick View Modal ---
  function injectGlobalOverlays() {
    if (!document.getElementById('safi-bag-drawer')) {
      const drawerHTML = `
        <div id="safi-bag-drawer" class="drawer-backdrop fixed inset-0 z-[80] bg-espresso/65 backdrop-blur-sm flex justify-end" aria-hidden="true">
          <div class="drawer-panel w-full max-w-md bg-parchment h-full shadow-2xl flex flex-col border-l border-sand-dark">
            <div class="px-6 py-5 bg-espresso text-parchment flex items-center justify-between">
              <div>
                <p class="text-[11px] uppercase tracking-[0.22em] text-saffron font-semibold">Safi Spices Order Bag</p>
                <h3 class="font-serif text-2xl font-semibold mt-0.5">Your Spice Selection</h3>
              </div>
              <button data-close-bag class="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition" aria-label="Close bag">
                <svg class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12"/></svg>
              </button>
            </div>

            <div id="bag-items-list" class="flex-1 overflow-y-auto p-6 space-y-4"></div>

            <div class="p-6 bg-sand/70 border-t border-sand-dark space-y-4">
              <div class="flex items-center justify-between text-sm">
                <span class="text-nutmeg">Estimated Total</span>
                <span id="bag-subtotal" class="font-serif text-2xl font-bold text-espresso">LKR 0</span>
              </div>
              <p class="text-xs text-nutmeg leading-relaxed">
                Islandwide delivery in Sri Lanka &amp; worldwide air-express shipping available. Confirm your order directly via WhatsApp or send an inquiry.
              </p>
              <div class="grid grid-cols-1 gap-2.5">
                <button id="bag-whatsapp-btn" class="btn-primary w-full py-3.5 px-5 rounded-xl bg-cardamom hover:bg-cardamom-light text-parchment font-semibold text-sm flex items-center justify-center gap-2.5">
                  <svg class="w-4 h-4 fill-current" viewBox="0 0 24 24"><path d="M12.031 6.172c-3.181 0-5.767 2.586-5.768 5.766-.001 1.298.38 2.27 1.019 3.287l-.582 2.128 2.182-.573c.978.58 1.911.928 3.145.929 3.178 0 5.767-2.587 5.768-5.766.001-3.187-2.575-5.77-5.764-5.771zm3.392 8.244c-.144.405-.837.774-1.17.824-.299.045-.677.063-1.092-.069-.252-.08-.575-.187-.988-.365-1.739-.751-2.874-2.502-2.961-2.617-.087-.116-.708-.94-.708-1.793s.448-1.273.607-1.446c.159-.173.346-.217.462-.217l.332.006c.106.005.249-.04.39.298.144.347.491 1.2.534 1.287.043.087.072.188.014.304-.058.116-.087.188-.173.289l-.26.304c-.087.086-.177.18-.076.354.101.174.449.741.964 1.201.662.591 1.221.774 1.394.86s.274.072.376-.043c.101-.116.433-.506.549-.68.116-.173.231-.145.39-.087s1.011.477 1.184.564.289.13.332.202c.045.072.045.419-.1.824zM12 2C6.486 2 2 6.486 2 12c0 1.768.463 3.493 1.339 5.01L2 22l5.121-1.343A9.956 9.956 0 0012 22c5.514 0 10-4.486 10-10S17.514 2 12 2z"/></svg>
                  Order Instantly via WhatsApp
                </button>
                <a href="contact.html" class="w-full py-3 px-5 rounded-xl border border-espresso/20 text-espresso hover:bg-espresso hover:text-parchment font-semibold text-sm text-center transition">
                  Request Formal Invoice / Export Quote
                </a>
              </div>
            </div>
          </div>
        </div>
      `;
      document.body.insertAdjacentHTML('beforeend', drawerHTML);
    }

    if (!document.getElementById('safi-quickview-modal')) {
      const modalHTML = `
        <div id="safi-quickview-modal" class="modal-backdrop fixed inset-0 z-[85] bg-espresso/75 backdrop-blur-sm flex items-center justify-center p-4" aria-hidden="true">
          <div class="modal-card bg-parchment rounded-3xl max-w-3xl w-full overflow-hidden shadow-2xl border border-sand-dark grid grid-cols-1 md:grid-cols-2 relative">
            <button data-close-modal class="absolute top-4 right-4 z-10 w-10 h-10 rounded-full bg-espresso/80 text-parchment hover:bg-cinnamon flex items-center justify-center transition" aria-label="Close quick view">
              <svg class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12"/></svg>
            </button>
            <div class="bg-espresso relative min-h-[260px] md:min-h-[420px]">
              <img id="qv-img" src="" alt="" class="w-full h-full object-cover" />
              <span id="qv-badge" class="absolute top-4 left-4 px-3 py-1 rounded-full bg-espresso/85 text-saffron text-xs font-semibold uppercase tracking-wider border border-saffron/30"></span>
            </div>
            <div class="p-6 md:p-8 flex flex-col justify-between">
              <div>
                <p id="qv-origin" class="text-xs uppercase tracking-[0.2em] text-cinnamon font-semibold"></p>
                <h3 id="qv-name" class="font-serif text-3xl font-bold text-espresso mt-1"></h3>
                <p id="qv-sinhala" class="text-xs text-nutmeg italic mt-0.5"></p>
                <p id="qv-price" class="font-serif text-2xl font-bold text-cinnamon mt-3"></p>
                <p id="qv-desc" class="text-sm text-nutmeg leading-relaxed mt-3"></p>

                <div class="mt-4 p-3.5 rounded-xl bg-sand/70 border border-sand-dark">
                  <p class="text-[11px] uppercase tracking-wider text-espresso/70 font-semibold">Tasting Notes</p>
                  <p id="qv-notes" class="text-xs text-espresso mt-1"></p>
                  <div class="grid grid-cols-3 gap-3 mt-3 pt-2.5 border-t border-sand-dark/80 text-[11px]">
                    <div>
                      <span class="text-nutmeg block">Aroma</span>
                      <div id="qv-aroma" class="flex gap-1 mt-1"></div>
                    </div>
                    <div>
                      <span class="text-nutmeg block">Heat</span>
                      <div id="qv-heat" class="flex gap-1 mt-1"></div>
                    </div>
                    <div>
                      <span class="text-nutmeg block">Sweetness</span>
                      <div id="qv-sweet" class="flex gap-1 mt-1"></div>
                    </div>
                  </div>
                </div>

                <div class="mt-4">
                  <p class="text-xs uppercase tracking-wider text-espresso/75 font-semibold mb-2">Select Pack Size</p>
                  <div id="qv-weights" class="flex flex-wrap gap-2"></div>
                </div>
              </div>

              <div class="mt-6 pt-4 border-t border-sand-dark flex gap-3">
                <button id="qv-add-btn" class="btn-primary flex-1 py-3.5 px-5 rounded-xl bg-cinnamon hover:bg-cinnamon-dark text-parchment font-semibold text-sm">
                  Add to Spice Bag
                </button>
              </div>
            </div>
          </div>
        </div>
      `;
      document.body.insertAdjacentHTML('beforeend', modalHTML);
    }

    // Bind Drawer Events
    const bagBackdrop = document.getElementById('safi-bag-drawer');
    bagBackdrop.addEventListener('click', (e) => {
      if (e.target === bagBackdrop || e.target.closest('[data-close-bag]')) {
        closeBagDrawer();
      }
    });

    document.getElementById('bag-whatsapp-btn').addEventListener('click', () => {
      if (!state.cart.length) {
        showToast('Your Spice Bag is empty', 'Explore our collection and add spices first.');
        return;
      }
      const lines = state.cart.map(
        (item, idx) =>
          `${idx + 1}. ${item.name} (${item.weightLabel}) × ${item.qty} — ${formatPrice(
            item.priceLKR * item.qty,
            item.priceUSD * item.qty,
            item.multiplier
          )}`
      );
      const totalLKR = state.cart.reduce((sum, i) => sum + i.priceLKR * i.multiplier * i.qty, 0);
      const totalUSD = state.cart.reduce((sum, i) => sum + i.priceUSD * i.multiplier * i.qty, 0);
      const message =
        `Hello Safi Spices! I would like to place an order:\n\n` +
        lines.join('\n') +
        `\n\nEstimated Total: ${formatPrice(totalLKR, totalUSD, 1)}\nPlease confirm availability and delivery details.`;
      const url = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
      window.open(url, '_blank', 'noopener');
      showToast('Opening WhatsApp Order', 'Your curated Safi Spices list is pre-filled.');
    });

    // Bind Quick View Events
    const qvBackdrop = document.getElementById('safi-quickview-modal');
    qvBackdrop.addEventListener('click', (e) => {
      if (e.target === qvBackdrop || e.target.closest('[data-close-modal]')) {
        closeQuickView();
      }
    });

    document.getElementById('qv-add-btn').addEventListener('click', () => {
      if (state.activeModalProduct) {
        addToBag(state.activeModalProduct.id, state.selectedWeightIndex, 1);
        closeQuickView();
        openBagDrawer();
      }
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        closeBagDrawer();
        closeQuickView();
      }
    });
  }

  function openBagDrawer() {
    const el = document.getElementById('safi-bag-drawer');
    if (el) {
      el.classList.add('open');
      el.setAttribute('aria-hidden', 'false');
      document.body.style.overflow = 'hidden';
    }
  }

  function closeBagDrawer() {
    const el = document.getElementById('safi-bag-drawer');
    if (el) {
      el.classList.remove('open');
      el.setAttribute('aria-hidden', 'true');
      document.body.style.overflow = '';
    }
  }

  function renderRatingDots(score, activeColor = 'bg-saffron') {
    let html = '';
    for (let i = 1; i <= 5; i++) {
      html += `<span class="w-2.5 h-2.5 rounded-full ${i <= score ? activeColor : 'bg-espresso/15'}"></span>`;
    }
    return html;
  }

  function openQuickView(productId) {
    const product = (window.SAFI_PRODUCTS || []).find((p) => p.id === productId);
    if (!product) return;
    state.activeModalProduct = product;
    state.selectedWeightIndex = 0;

    document.getElementById('qv-img').src = product.image;
    document.getElementById('qv-img').alt = product.name;
    document.getElementById('qv-badge').textContent = product.badge || product.grade;
    document.getElementById('qv-origin').textContent = `${product.origin} • ${product.grade}`;
    document.getElementById('qv-name').textContent = product.name;
    document.getElementById('qv-sinhala').textContent = product.sinhalaName;
    document.getElementById('qv-desc').textContent = product.shortDesc;
    document.getElementById('qv-notes').textContent = product.tastingNotes;
    document.getElementById('qv-aroma').innerHTML = renderRatingDots(product.aroma, 'bg-saffron');
    document.getElementById('qv-heat').innerHTML = renderRatingDots(product.heat, 'bg-cinnamon');
    document.getElementById('qv-sweet').innerHTML = renderRatingDots(product.sweetness, 'bg-cardamom');

    const updateModalPriceAndWeights = () => {
      const weights = product.weights || [{ label: product.weightLabel, multiplier: 1 }];
      const chosen = weights[state.selectedWeightIndex] || weights[0];
      document.getElementById('qv-price').textContent = formatPrice(product.priceLKR, product.priceUSD, chosen.multiplier);

      const weightsWrap = document.getElementById('qv-weights');
      weightsWrap.innerHTML = weights
        .map(
          (w, idx) => `
          <button type="button" data-weight-idx="${idx}" class="px-3.5 py-1.5 rounded-lg text-xs font-semibold border transition ${
            idx === state.selectedWeightIndex
              ? 'bg-espresso text-parchment border-espresso'
              : 'bg-white text-espresso border-sand-dark hover:border-espresso'
          }">${w.label}</button>`
        )
        .join('');

      weightsWrap.querySelectorAll('[data-weight-idx]').forEach((btn) => {
        btn.addEventListener('click', () => {
          state.selectedWeightIndex = Number(btn.getAttribute('data-weight-idx'));
          updateModalPriceAndWeights();
        });
      });
    };

    updateModalPriceAndWeights();

    const modal = document.getElementById('safi-quickview-modal');
    modal.classList.add('open');
    modal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
  }

  function closeQuickView() {
    const modal = document.getElementById('safi-quickview-modal');
    if (modal) {
      modal.classList.remove('open');
      modal.setAttribute('aria-hidden', 'true');
      document.body.style.overflow = '';
    }
  }

  function updateCartUI() {
    const totalCount = state.cart.reduce((sum, i) => sum + i.qty, 0);
    document.querySelectorAll('[data-bag-count]').forEach((badge) => {
      badge.textContent = totalCount;
      badge.classList.toggle('hidden', totalCount === 0);
    });

    const listEl = document.getElementById('bag-items-list');
    const subtotalEl = document.getElementById('bag-subtotal');
    if (!listEl || !subtotalEl) return;

    if (!state.cart.length) {
      listEl.innerHTML = `
        <div class="h-full flex flex-col items-center justify-center text-center py-12 px-4">
          <div class="w-16 h-16 rounded-full bg-sand flex items-center justify-center text-cinnamon mb-4">
            <svg class="w-7 h-7" fill="none" stroke="currentColor" stroke-width="1.6" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z"/></svg>
          </div>
          <p class="font-serif text-2xl font-semibold text-espresso">Your Spice Bag is Empty</p>
          <p class="text-sm text-nutmeg mt-2 max-w-xs">Discover hand-harvested Alba cinnamon, Kandy pepper, and signature Sri Lankan blends.</p>
          <a href="products.html" class="mt-6 px-6 py-2.5 rounded-full bg-espresso text-parchment text-xs uppercase tracking-widest font-semibold hover:bg-cinnamon transition">Explore Spices</a>
        </div>
      `;
      subtotalEl.textContent = formatPrice(0, 0, 1);
      return;
    }

    listEl.innerHTML = state.cart
      .map(
        (item) => `
        <div class="flex gap-3.5 p-3.5 bg-white rounded-2xl border border-sand-dark/80 shadow-sm">
          <img src="${item.image}" alt="${item.name}" class="w-20 h-20 rounded-xl object-cover shrink-0 bg-sand" />
          <div class="flex-1 min-w-0">
            <div class="flex items-start justify-between gap-2">
              <h4 class="font-serif text-lg font-bold text-espresso leading-tight truncate">${item.name}</h4>
              <button data-remove-key="${item.key}" class="text-nutmeg/60 hover:text-cinnamon transition" aria-label="Remove item">
                <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12"/></svg>
              </button>
            </div>
            <p class="text-xs text-nutmeg mt-0.5">${item.weightLabel}</p>
            <div class="flex items-center justify-between mt-3">
              <div class="inline-flex items-center rounded-lg border border-sand-dark bg-parchment">
                <button data-qty-key="${item.key}" data-qty-delta="-1" class="w-7 h-7 flex items-center justify-center text-espresso hover:text-cinnamon font-bold">−</button>
                <span class="px-2.5 text-xs font-semibold text-espresso">${item.qty}</span>
                <button data-qty-key="${item.key}" data-qty-delta="1" class="w-7 h-7 flex items-center justify-center text-espresso hover:text-cinnamon font-bold">+</button>
              </div>
              <span class="font-semibold text-sm text-cinnamon">${formatPrice(item.priceLKR * item.qty, item.priceUSD * item.qty, item.multiplier)}</span>
            </div>
          </div>
        </div>
      `
      )
      .join('');

    listEl.querySelectorAll('[data-qty-key]').forEach((btn) => {
      btn.addEventListener('click', () => {
        updateCartQty(btn.getAttribute('data-qty-key'), Number(btn.getAttribute('data-qty-delta')));
      });
    });
    listEl.querySelectorAll('[data-remove-key]').forEach((btn) => {
      btn.addEventListener('click', () => {
        removeCartItem(btn.getAttribute('data-remove-key'));
      });
    });

    const totalLKR = state.cart.reduce((sum, i) => sum + i.priceLKR * i.multiplier * i.qty, 0);
    const totalUSD = state.cart.reduce((sum, i) => sum + i.priceUSD * i.multiplier * i.qty, 0);
    subtotalEl.textContent = formatPrice(totalLKR, totalUSD, 1);
  }

  // --- Product Card Renderer (Used on Home & Products pages) ---
  function createProductCardHTML(product) {
    return `
      <article class="spice-card group bg-white rounded-3xl overflow-hidden border border-sand-dark/80 shadow-sm hover:shadow-warm transition-all duration-300 flex flex-col">
        <div class="relative aspect-[4/3] overflow-hidden bg-espresso cursor-pointer" data-quickview="${product.id}">
          <img src="${product.image}" alt="${product.name}" loading="lazy" class="spice-card-img w-full h-full object-cover" />
          <div class="absolute inset-0 bg-gradient-to-t from-espresso/60 via-transparent to-transparent opacity-60 group-hover:opacity-80 transition"></div>
          <span class="absolute top-3.5 left-3.5 px-3 py-1 rounded-full bg-espresso/85 backdrop-blur-sm text-saffron text-[11px] font-semibold uppercase tracking-wider border border-saffron/30">
            ${product.badge}
          </span>
          <button type="button" data-quickview="${product.id}" class="absolute bottom-3.5 right-3.5 px-3.5 py-1.5 rounded-full bg-parchment/95 text-espresso text-xs font-semibold opacity-0 translate-y-2 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-300 shadow-md hover:bg-saffron hover:text-espresso">
            Quick View
          </button>
        </div>
        <div class="p-5 sm:p-6 flex-1 flex flex-col justify-between">
          <div>
            <div class="flex items-center justify-between gap-2 text-[11px] uppercase tracking-widest text-cinnamon font-semibold">
              <span>${product.category}</span>
              <span class="text-nutmeg/80 font-medium normal-case tracking-normal">${product.weightLabel}</span>
            </div>
            <h3 class="font-serif text-2xl font-bold text-espresso mt-1.5 group-hover:text-cinnamon transition cursor-pointer" data-quickview="${product.id}">
              ${product.name}
            </h3>
            <p class="text-xs text-nutmeg/80 italic">${product.sinhalaName} • ${product.origin}</p>
            <p class="text-sm text-nutmeg leading-relaxed mt-2.5 line-clamp-2">${product.shortDesc}</p>
          </div>
          <div class="mt-5 pt-4 border-t border-sand flex items-center justify-between gap-3">
            <div>
              <span class="text-[10px] uppercase tracking-wider text-nutmeg block">From</span>
              <span class="font-serif text-2xl font-bold text-espresso" data-price-lkr="${product.priceLKR}" data-price-usd="${product.priceUSD}">
                ${formatPrice(product.priceLKR, product.priceUSD, 1)}
              </span>
            </div>
            <button type="button" data-add-bag="${product.id}" class="btn-primary px-4 py-2.5 rounded-xl bg-espresso hover:bg-cinnamon text-parchment text-xs font-semibold tracking-wide flex items-center gap-1.5">
              <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M12 4v16m8-8H4"/></svg>
              Add to Bag
            </button>
          </div>
        </div>
      </article>
    `;
  }

  function bindProductCardActions(container) {
    container.querySelectorAll('[data-add-bag]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        addToBag(btn.getAttribute('data-add-bag'), 0, 1);
      });
    });
    container.querySelectorAll('[data-quickview]').forEach((el) => {
      el.addEventListener('click', () => {
        openQuickView(el.getAttribute('data-quickview'));
      });
    });
  }

  // --- Currency Switcher ---
  function setCurrency(nextCurrency) {
    state.currency = nextCurrency;
    localStorage.setItem(STORAGE_CURRENCY_KEY, nextCurrency);
    document.querySelectorAll('[data-currency-toggle]').forEach((btn) => {
      btn.textContent = state.currency;
    });
    document.querySelectorAll('[data-price-lkr]').forEach((el) => {
      const lkr = Number(el.getAttribute('data-price-lkr'));
      const usd = Number(el.getAttribute('data-price-usd'));
      el.textContent = formatPrice(lkr, usd, 1);
    });
    updateCartUI();
    showToast(`Currency updated to ${state.currency}`, 'All spice prices now display in ' + state.currency + '.');
  }

  // --- Home Featured Grid ---
  function initFeaturedProducts() {
    const grid = document.getElementById('featured-spices-grid');
    if (!grid || !window.SAFI_PRODUCTS) return;
    const featured = window.SAFI_PRODUCTS.filter((p) => p.featured).slice(0, 6);
    grid.innerHTML = featured.map(createProductCardHTML).join('');
    bindProductCardActions(grid);
  }

  // --- Products Catalog Page (Filtering + Search + Sort) ---
  function initCatalogPage() {
    const grid = document.getElementById('catalog-spices-grid');
    if (!grid || !window.SAFI_PRODUCTS) return;

    const searchInput = document.getElementById('catalog-search');
    const sortSelect = document.getElementById('catalog-sort');
    const countLabel = document.getElementById('catalog-count');
    const filterButtons = document.querySelectorAll('[data-filter-category]');

    const params = new URLSearchParams(window.location.search);
    let activeCategory = params.get('category') || 'All';

    function syncFilterButtons() {
      filterButtons.forEach((btn) => {
        const cat = btn.getAttribute('data-filter-category');
        btn.classList.toggle('active', cat === activeCategory);
      });
    }

    function renderCatalog() {
      const query = (searchInput ? searchInput.value : '').trim().toLowerCase();
      const sortMode = sortSelect ? sortSelect.value : 'featured';

      let list = window.SAFI_PRODUCTS.filter((p) => {
        const matchCat = activeCategory === 'All' || p.category === activeCategory;
        const matchSearch =
          !query ||
          p.name.toLowerCase().includes(query) ||
          p.sinhalaName.toLowerCase().includes(query) ||
          p.origin.toLowerCase().includes(query) ||
          p.shortDesc.toLowerCase().includes(query);
        return matchCat && matchSearch;
      });

      if (sortMode === 'price-asc') {
        list.sort((a, b) => a.priceLKR - b.priceLKR);
      } else if (sortMode === 'price-desc') {
        list.sort((a, b) => b.priceLKR - a.priceLKR);
      } else if (sortMode === 'heat-desc') {
        list.sort((a, b) => b.heat - a.heat);
      }

      if (countLabel) {
        countLabel.textContent = `Showing ${list.length} authentic ${list.length === 1 ? 'spice' : 'spices'}`;
      }

      if (!list.length) {
        grid.innerHTML = `
          <div class="col-span-full py-16 text-center bg-sand/50 rounded-3xl border border-sand-dark">
            <p class="font-serif text-3xl text-espresso font-bold">No matching spices found</p>
            <p class="text-sm text-nutmeg mt-2">Try clearing your search or choosing another category.</p>
          </div>
        `;
        return;
      }

      grid.innerHTML = list.map(createProductCardHTML).join('');
      bindProductCardActions(grid);
    }

    filterButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        activeCategory = btn.getAttribute('data-filter-category');
        syncFilterButtons();
        renderCatalog();
      });
    });

    if (searchInput) searchInput.addEventListener('input', renderCatalog);
    if (sortSelect) sortSelect.addEventListener('change', renderCatalog);

    syncFilterButtons();
    renderCatalog();
  }

  // --- Navbar Scroll & Mobile Drawer ---
  function initNavigation() {
    const nav = document.querySelector('.site-nav');
    if (nav) {
      const isTransparentHero = nav.hasAttribute('data-transparent-hero');
      const onScroll = () => {
        if (!isTransparentHero || window.scrollY > 36) {
          nav.classList.add('nav-scrolled');
        } else {
          nav.classList.remove('nav-scrolled');
        }
      };
      onScroll();
      window.addEventListener('scroll', onScroll, { passive: true });
    }

    const mobileToggle = document.getElementById('mobile-menu-toggle');
    const mobileMenu = document.getElementById('mobile-menu');
    if (mobileToggle && mobileMenu) {
      mobileToggle.addEventListener('click', () => {
        const isHidden = mobileMenu.classList.toggle('hidden');
        mobileToggle.setAttribute('aria-expanded', String(!isHidden));
      });
    }

    document.querySelectorAll('[data-open-bag]').forEach((btn) => {
      btn.addEventListener('click', openBagDrawer);
    });

    document.querySelectorAll('[data-currency-toggle]').forEach((btn) => {
      btn.textContent = state.currency;
      btn.addEventListener('click', () => {
        setCurrency(state.currency === 'LKR' ? 'USD' : 'LKR');
      });
    });
  }

  // --- Scroll Reveal Observer ---
  function initScrollReveals() {
    const els = document.querySelectorAll('.reveal');
    if (!els.length) return;
    if (!('IntersectionObserver' in window)) {
      els.forEach((el) => el.classList.add('is-visible'));
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12 }
    );
    els.forEach((el) => observer.observe(el));
  }

  // --- FAQ Accordion ---
  function initFAQ() {
    document.querySelectorAll('.faq-trigger').forEach((trigger) => {
      trigger.addEventListener('click', () => {
        const item = trigger.closest('.faq-item');
        const wasOpen = item.classList.contains('open');
        document.querySelectorAll('.faq-item.open').forEach((openItem) => openItem.classList.remove('open'));
        if (!wasOpen) item.classList.add('open');
      });
    });
  }

  // --- Recipe & Spice Pairing Tabs ---
  function initTabs() {
    document.querySelectorAll('[data-tab-group]').forEach((group) => {
      const triggers = group.querySelectorAll('[data-tab-target]');
      const panels = group.querySelectorAll('[data-tab-panel]');
      triggers.forEach((btn) => {
        btn.addEventListener('click', () => {
          const target = btn.getAttribute('data-tab-target');
          triggers.forEach((t) => {
            const active = t === btn;
            t.classList.toggle('bg-espresso', active);
            t.classList.toggle('text-parchment', active);
            t.classList.toggle('bg-white', !active);
            t.classList.toggle('text-espresso', !active);
          });
          panels.forEach((p) => {
            p.classList.toggle('hidden', p.getAttribute('data-tab-panel') !== target);
          });
        });
      });
    });
  }

  // --- Marketing Forms (Newsletter, Wholesale Quote, Contact) ---
  function initForms() {
    document.querySelectorAll('[data-safi-form]').forEach((form) => {
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        const formType = form.getAttribute('data-safi-form');
        if (formType === 'newsletter') {
          showToast('Welcome to Safi Spices!', 'Use code SAFI10 on your first order for 10% off.');
        } else if (formType === 'wholesale') {
          showToast('Wholesale Quote Request Received', 'Our export desk will respond within 12 business hours.');
        } else {
          showToast('Message Sent to Safi Spices', 'Thank you! Our team will get back to you shortly.');
        }
        form.reset();
      });
    });
  }

  // --- Bootstrap on DOM Ready ---
  document.addEventListener('DOMContentLoaded', () => {
    injectGlobalOverlays();
    initNavigation();
    initFeaturedProducts();
    initCatalogPage();
    initScrollReveals();
    initFAQ();
    initTabs();
    initForms();
    updateCartUI();
  });

  // Expose helper globally if needed
  window.SafiApp = { addToBag, openQuickView, openBagDrawer, clearCart };
})();
