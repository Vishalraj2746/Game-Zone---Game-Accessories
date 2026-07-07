document.addEventListener('DOMContentLoaded', function () {

  // ── State variables declared FIRST (before any function calls) ──
  // Track wishlisted products
  const wishlistedIds = new Set();

  // All products store for filtering
  let allProducts = [];
  let activeCategory = 'all';
  let activeSearch = '';

  // Cart state
  if (!window.gamezoneCart) {
    window.gamezoneCart = [];
  }
  let cart = window.gamezoneCart;
  const cartBadge = document.querySelector('.cart-badge');

  // ── Initialise ──
  checkAdminAccess();
  checkLoginStatus();

  // Reset product data if stale (< 10 items)
  if (localStorage.getItem('gamezone_products')) {
    const existingProducts = JSON.parse(localStorage.getItem('gamezone_products'));
    if (existingProducts.length < 10) {
      localStorage.removeItem('gamezone_products');
    }
  }

  // Load products from data manager
  loadProducts();

  // ── Internal helpers ──
  function loadProducts() {
    if (window.gameZoneData) {
      const products = window.gameZoneData.getProducts();
      renderProducts(products);
      setupDataChangeListener();
    } else {
      setTimeout(loadProducts, 100);
    }
  }


  // Render products function
  function renderProducts(products) {
    allProducts = products;
    applyFilters();
  }

  // Apply search + category filters then render
  function applyFilters() {
    const container = document.querySelector('.grid[data-products-container]');
    if (!container) return;

    const query = activeSearch.toLowerCase();
    const filtered = allProducts.filter(p => {
      const matchCat = activeCategory === 'all' ||
        (p.category || '').toLowerCase() === activeCategory.toLowerCase();
      const matchSearch = !query ||
        p.name.toLowerCase().includes(query) ||
        (p.category || '').toLowerCase().includes(query) ||
        (p.description || '').toLowerCase().includes(query);
      return matchCat && matchSearch;
    });

    // Remove existing product cards, keep spinner
    container.querySelectorAll('.card').forEach(c => c.remove());
    container.querySelectorAll('.no-results-msg').forEach(e => e.remove());

    if (filtered.length === 0) {
      const empty = document.createElement('p');
      empty.className = 'no-results-msg';
      empty.style.cssText = 'grid-column:1/-1;text-align:center;color:var(--muted);padding:60px 0;font-size:1rem;';
      empty.textContent = 'No products match your search.';
      container.appendChild(empty);
      return;
    }

    // Badge assignment — cycle through a few products
    const badgeMap = { 1:'New', 2:'Best Seller', 3:'New', 5:'Best Seller', 7:'New', 10:'Best Seller', 15:'New' };

    // Mock ratings for display
    const ratings = [4.5, 4.8, 4.3, 4.7, 4.9, 4.6, 4.4, 4.8, 4.5, 4.7, 4.3, 4.9, 4.6, 4.4, 4.8, 4.5, 4.7, 4.2];
    const reviewCounts = [128, 256, 94, 312, 487, 178, 63, 219, 145, 331, 87, 504, 223, 116, 389, 142, 267, 78];

    filtered.forEach((product, index) => {
      const priceInfo = window.gameZoneData.calculateFinalPrice(product);
      const outOfStock = product.stock <= 0;
      const badge = badgeMap[product.id] || null;
      const rating = ratings[index % ratings.length];
      const reviews = reviewCounts[index % reviewCounts.length];
      const fullStars = Math.floor(rating);
      const hasHalf = rating % 1 >= 0.5;
      const isWishlisted = wishlistedIds.has(product.id);

      // Build star HTML
      let starsHtml = '';
      for (let i = 1; i <= 5; i++) {
        if (i <= fullStars) starsHtml += '<span class="star star--full">★</span>';
        else if (i === fullStars + 1 && hasHalf) starsHtml += '<span class="star star--half">★</span>';
        else starsHtml += '<span class="star star--empty">★</span>';
      }

      const productCard = document.createElement('div');
      productCard.className = 'card';
      productCard.setAttribute('data-product-id', product.id);

      productCard.innerHTML = `
        <div class="card-clickable" data-navigate-id="${product.id}">
          <div class="card-image-wrap">
            ${badge ? `<span class="card-label-badge card-label-badge--${badge === 'New' ? 'new' : 'best'}">${badge}</span>` : ''}
            ${priceInfo.finalPrice < product.originalPrice ? `<span class="card-discount-tag">-${priceInfo.discount}%</span>` : ''}
            <button class="card-wishlist${isWishlisted ? ' card-wishlist--active' : ''}" data-id="${product.id}" aria-label="Wishlist">
              <svg viewBox="0 0 24 24" fill="${isWishlisted ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>
              </svg>
            </button>
            ${outOfStock ? '<div class="card-sold-out">Sold Out</div>' : ''}
            <img src="${product.image}" alt="${product.name}" class="card-img" loading="lazy">
          </div>

          <div class="card-body">
            <p class="card-category">${(product.category || 'Gaming').toUpperCase()}</p>
            <h4 class="card-name">${product.name}</h4>

            <div class="card-rating">
              <div class="stars">${starsHtml}</div>
              <span class="card-rating-count">(${reviews})</span>
            </div>

            <div class="card-price-row">
              <span class="card-current-price product-price">₹${priceInfo.finalPrice.toLocaleString('en-IN')}</span>
              ${priceInfo.finalPrice < product.originalPrice
                ? `<span class="card-original-price">₹${product.originalPrice.toLocaleString('en-IN')}</span>
                   <span class="card-saving-badge">${priceInfo.discount}% off</span>`
                : ''}
            </div>
          </div>
        </div>

        <div class="card-actions">
          <div class="card-actions-row">

            <!-- ADD TO CART — icon-only circle -->
            <button class="gz-btn-cart add-to-cart"
              onclick="addToCart('${product.name}', ${priceInfo.finalPrice}, ${product.id}); event.stopPropagation();"
              aria-label="Add to cart"
              ${outOfStock ? 'disabled' : ''}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/>
                <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"/>
              </svg>
            </button>

            <!-- BUY NOW — dark glass pill -->
            <button class="gz-btn-buy buy-now-btn"
              onclick="buyNow(${product.id}); event.stopPropagation();"
              ${outOfStock ? 'disabled' : ''}>
              Buy Now
            </button>

          </div>
        </div>
      `;

      // Wishlist toggle
      productCard.querySelector('.card-wishlist').addEventListener('click', e => {
        e.stopPropagation();
        const btn = e.currentTarget;
        const id = product.id;
        if (wishlistedIds.has(id)) {
          wishlistedIds.delete(id);
          btn.classList.remove('card-wishlist--active');
          btn.querySelector('svg').setAttribute('fill', 'none');
        } else {
          wishlistedIds.add(id);
          btn.classList.add('card-wishlist--active');
          btn.querySelector('svg').setAttribute('fill', 'currentColor');
        }
      });

      // Ripple effect on Add to Cart button
      const cartBtn = productCard.querySelector('.gz-btn-cart');
      if (cartBtn) {
        cartBtn.addEventListener('click', function(e) {
          e.stopPropagation();
          const rect = this.getBoundingClientRect();
          const ripple = document.createElement('span');
          ripple.className = 'gz-btn-ripple';
          const size = Math.max(rect.width, rect.height) * 1.2;
          ripple.style.cssText = `
            width: ${size}px;
            height: ${size}px;
            left: ${e.clientX - rect.left - size / 2}px;
            top: ${e.clientY - rect.top - size / 2}px;
          `;
          this.appendChild(ripple);
          ripple.addEventListener('animationend', () => ripple.remove());
        });
      }

      // Clickable card upper area → navigate to product details
      const clickableArea = productCard.querySelector('.card-clickable');
      if (clickableArea) {
        clickableArea.addEventListener('click', () => {
          viewProductDetails(product.id);
        });
      }

      container.appendChild(productCard);
    });
  }

  
  // Setup data change listener
  function setupDataChangeListener() {
    window.addEventListener('gamezoneDataChange', (event) => {
      const { type, action, data } = event.detail;
      
      if (type === 'product') {
        // Reload products when data changes
        const products = window.gameZoneData.getProducts();
        renderProducts(products);
        console.log('Products reloaded due to data change:', action);
      }
    });
  }
  
  // View product details
  function viewProductDetails(productId) {
    const product = window.gameZoneData.getProduct(productId);
    if (product) {
      // Store product in localStorage for product page
      localStorage.setItem('selectedProduct', JSON.stringify(product));
      window.location.href = 'product.html';
    }
  }
  
  // Make functions global so onclick attributes work
  window.viewProductDetails = viewProductDetails;
  window.renderProducts = renderProducts;
  window.applyFilters = applyFilters;
  
  // Buy Now function - opens buy page
  function buyNow(productId) {
    const product = window.gameZoneData.getProduct(productId);
    if (!product) {
      showNotification('Product not found', 'error');
      return;
    }
    
    if (product.stock <= 0) {
      showNotification('Product is out of stock', 'error');
      return;
    }
    
    // Store product in localStorage for buy page
    localStorage.setItem('buyNowProduct', JSON.stringify(product));
    
    // Open buy page
    window.location.href = `buy-now.html?id=${productId}`;
  }
  
  // Make buyNow function global
  window.buyNow = buyNow;
  
  // Initialize cart from localStorage — deduplicates on load
  function initializeCart() {
    const savedCart = localStorage.getItem('gamezone_cart');
    if (savedCart) {
      const parsed = JSON.parse(savedCart);
      // Merge any duplicate IDs that may have been stored previously
      const merged = [];
      parsed.forEach(item => {
        const existing = merged.find(m => m.id === item.id);
        if (existing) {
          existing.quantity += (item.quantity || 1);
        } else {
          merged.push({ ...item, quantity: item.quantity || 1 });
        }
      });
      cart = merged;
      window.gamezoneCart = cart;
      localStorage.setItem('gamezone_cart', JSON.stringify(cart));
    } else {
      cart = [];
      window.gamezoneCart = cart;
    }
    updateCartBadge();
  }
  
  // Update cart badge display
  function updateCartBadge() {
    if (cartBadge) {
      const totalCount = cart.reduce((sum, item) => sum + item.quantity, 0);
      cartBadge.textContent = totalCount;
      if (totalCount > 0) {
        cartBadge.style.display = 'inline-block';
      } else {
        cartBadge.style.display = 'none';
      }
    }
  }
  
  // Add to cart function
  function addToCart(productName, price, productId) {
    // Always use the global cart reference
    cart = window.gamezoneCart;
    
    // Check if item already exists in cart
    const existingItem = cart.find(item => item.id === productId);
    
    if (existingItem) {
      // Increment quantity if item exists
      existingItem.quantity += 1;
    } else {
      // Add new item if it doesn't exist
      const product = window.gameZoneData.getProduct(productId);
      const newItem = {
        id: productId,
        name: productName,
        price: price,
        quantity: 1,
        image: product ? product.image : `images/${productName.toLowerCase().replace(/\s+/g, '-')}.jpg`
      };
      cart.push(newItem);
    }
    
    // Update global reference
    window.gamezoneCart = cart;
    
    // Save to localStorage
    localStorage.setItem('gamezone_cart', JSON.stringify(cart));
    updateCartBadge();
    
    // Show feedback to user
    showAddToCartFeedback(productName);
  }

  // Expose addToCart globally for onclick attributes in dynamically created cards
  window.addToCart = addToCart;
  
  // Show visual feedback when item is added to cart
  function showAddToCartFeedback(productName) {
    // Create feedback element
    const feedback = document.createElement('div');
    feedback.className = 'cart-feedback';
    feedback.textContent = `${productName} added to cart!`;
    feedback.style.cssText = `
      position: fixed;
      top: 20px;
      right: 20px;
      background: linear-gradient(135deg, #28a745, #20c997);
      color: white;
      padding: 12px 20px;
      border-radius: 8px;
      font-weight: 600;
      z-index: 1000;
      animation: slideIn 0.3s ease;
      box-shadow: 0 4px 12px rgba(40, 167, 69, 0.3);
    `;
    
    document.body.appendChild(feedback);
    
    // Remove feedback after 2 seconds
    setTimeout(() => {
      feedback.style.animation = 'slideOut 0.3s ease';
      setTimeout(() => {
        document.body.removeChild(feedback);
      }, 300);
    }, 2000);
  }
  
  // View details function
  function viewDetails(productName, price, image) {
    // Navigate to product page with product information
    const params = new URLSearchParams({
      product: productName,
      price: price,
      image: image
    });
    window.location.href = `product.html?${params.toString()}`;
  }

  // (setupAddToCartButtons removed — inline onclick handlers are the sole trigger)
  
  // Add CSS animations for feedback
  const style = document.createElement('style');
  style.textContent = `
    @keyframes slideIn {
      from {
        transform: translateX(100%);
        opacity: 0;
      }
      to {
        transform: translateX(0);
        opacity: 1;
      }
    }
    
    @keyframes slideOut {
      from {
        transform: translateX(0);
        opacity: 1;
      }
      to {
        transform: translateX(100%);
        opacity: 0;
      }
    }
  `;
  document.head.appendChild(style);
  
  // Initialize cart
  initializeCart();

  // Get all category elements
  const categories = document.querySelectorAll('.glow-category');

  // Function to close all dropdowns except the current one
  function closeOtherDropdowns(currentCategory) {
    categories.forEach(category => {
      if (category !== currentCategory) {
        category.classList.remove('active');
      }
    });
  }

  // Add click event listeners for all devices
  categories.forEach(category => {
    const categoryButton = category.querySelector('span');

    // Handle click on category button
    categoryButton.addEventListener('click', function (e) {
      e.stopPropagation();
      const isActive = category.classList.contains('active');
      closeOtherDropdowns(category);

      // Toggle the clicked category
      if (!isActive) {
        category.classList.add('active');
      } else {
        category.classList.remove('active');
      }
    });

    // Handle hover for non-touch devices
    if (window.matchMedia('(hover: hover)').matches) {
      category.addEventListener('mouseenter', function () {
        closeOtherDropdowns(category);
        category.classList.add('active');
      });

      category.addEventListener('mouseleave', function () {
        // Don't hide if dropdown is being hovered
        if (!category.matches(':hover')) {
          category.classList.remove('active');
        }
      });

      // Keep dropdown open when hovering over it
      const dropdown = category.querySelector('.dropdown');
      if (dropdown) {
        dropdown.addEventListener('mouseenter', function () {
          category.classList.add('active');
        });

        dropdown.addEventListener('mouseleave', function () {
          category.classList.remove('active');
        });
      }
    }
  });

  // Close dropdown when clicking outside
  document.addEventListener('click', function (e) {
    if (!e.target.closest('.glow-category')) {
      categories.forEach(category => {
        category.classList.remove('active');
      });
    }
  });

  // Close dropdowns when pressing Escape key
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      categories.forEach(category => {
        category.classList.remove('active');
      });
    }
  });

  // Search bar clear button functionality
  const searchInput = document.getElementById('searchInput');
  const clearBtn = document.getElementById('clearSearch');

  if (searchInput && clearBtn) {
    searchInput.addEventListener('input', function () {
      if (this.value.length > 0) {
        clearBtn.classList.add('visible');
      } else {
        clearBtn.classList.remove('visible');
      }
    });
  }

  // Category pill active state + live filtering
  const shopCats = document.querySelectorAll('.shop-cat');
  shopCats.forEach(btn => {
    btn.addEventListener('click', function () {
      shopCats.forEach(b => b.classList.remove('active'));
      this.classList.add('active');
      activeCategory = this.dataset.cat || 'all';
      applyFilters();
    });
  });

  // Wire search to live filtering
  const searchInputLive = document.getElementById('searchInput');
  if (searchInputLive) {
    searchInputLive.addEventListener('input', function () {
      activeSearch = this.value.trim();
      applyFilters();
    });
  }

  const footerYear = document.getElementById('footerYear');
  if (footerYear) {
    footerYear.textContent = String(new Date().getFullYear());
  }

  // Check login status and show/hide profile button
  function checkLoginStatus() {
    const isLoggedIn = localStorage.getItem('isLoggedIn') === 'true';
    const profileBtn = document.getElementById('profileBtn');
    const profileName = document.getElementById('profileName');
    const headerLoginBtn = document.getElementById('headerLoginBtn');
    const headerSignupBtn = document.getElementById('headerSignupBtn');
    
    if (isLoggedIn) {
      const userData = localStorage.getItem('gamezone_user');
      if (userData) {
        const user = JSON.parse(userData);
        if (profileName) {
          profileName.textContent = user.name.split(' ')[0]; // Show first name only
        }
      }
      if (profileBtn) profileBtn.style.display = 'flex';
      if (headerLoginBtn) headerLoginBtn.style.display = 'none';
      if (headerSignupBtn) headerSignupBtn.style.display = 'none';
    } else {
      if (profileBtn) profileBtn.style.display = 'none';
      if (headerLoginBtn) headerLoginBtn.style.display = 'inline-block';
      if (headerSignupBtn) headerSignupBtn.style.display = 'inline-block';
    }
    
    return isLoggedIn;
  }

  // Header background shift on scroll
  const header = document.querySelector('header');
  if (header) {
    window.addEventListener('scroll', function () {
      if (window.scrollY > 50) {
        header.classList.add('scrolled');
      } else {
        header.classList.remove('scrolled');
      }
    });
    if (window.scrollY > 50) {
      header.classList.add('scrolled');
    }
  }

  // Check admin access
  function checkAdminAccess() {
    const isAdmin = localStorage.getItem('isAdmin') === 'true';
    const adminLinks = document.querySelectorAll('.admin-only');
    
    adminLinks.forEach(link => {
      link.style.display = isAdmin ? 'block' : 'none';
    });
  }

  // Global logout function
  window.logout = function() {
    // Clear all session data
    localStorage.removeItem('isLoggedIn');
    localStorage.removeItem('gamezone_user');
    localStorage.removeItem('isAdmin');
    localStorage.removeItem('adminUser');
    
    // Redirect to home page
    window.location.href = 'index.html';
  };
});
