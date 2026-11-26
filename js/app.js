const CART_KEY = "tastyBitesCart";
const currency = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });
const pagePrefix = window.location.pathname.includes("/pages/") ? "../" : "";
const pagePath = pagePrefix ? "" : "pages/";

function getCart() {
  try {
    const savedCart = JSON.parse(localStorage.getItem(CART_KEY) || "[]");
    return Array.isArray(savedCart) ? savedCart.filter((item) =>
      foodItems.some((food) => food.id === item.id) && Number.isInteger(item.quantity) && item.quantity > 0
    ) : [];
  } catch (error) {
    console.error("Could not read the shopping cart.", error);
    return [];
  }
}

function saveCart(cart) {
  localStorage.setItem(CART_KEY, JSON.stringify(cart));
  updateCartCount();
}

function updateCartCount() {
  const count = getCart().reduce((total, item) => total + item.quantity, 0);
  document.querySelectorAll(".cart-count").forEach((element) => { element.textContent = count; });
}

function addToCart(id, quantity) {
  const food = foodItems.find((item) => item.id === id);
  if (!food) return;
  const amount = Math.max(1, Number.parseInt(quantity, 10) || 1);
  const cart = getCart();
  const existing = cart.find((item) => item.id === id);
  if (existing) existing.quantity += amount;
  else cart.push({ id, quantity: amount });
  saveCart(cart);
}

function foodCard(food) {
  return `<article class="food-card">
    <a class="food-image-link" href="${pagePath}details.html?id=${encodeURIComponent(food.id)}"><img src="${pagePrefix}images/${food.image}" alt="${food.name}"></a>
    <div class="food-card-content"><span class="food-category">${food.category}</span>
      <h3><a href="${pagePath}details.html?id=${encodeURIComponent(food.id)}">${food.name}</a></h3>
      <p>${food.description}</p><div class="food-card-bottom"><strong>${currency.format(food.price)}</strong>
      <button class="button button-small" type="button" data-add="${food.id}">Add to Cart</button></div>
    </div>
  </article>`;
}

function renderFoodCards(container, items) {
  if (!container) return;
  container.innerHTML = items.map(foodCard).join("");
}

function setupHome() {
  const popular = document.getElementById("popular-foods");
  if (popular) renderFoodCards(popular, foodItems.slice(0, 3));
}

function setupMenu() {
  const container = document.getElementById("menu-foods");
  const search = document.getElementById("menu-search");
  const category = document.getElementById("category-filter");
  if (!container || !search || !category) return;
  [...new Set(foodItems.map((food) => food.category))].forEach((name) => {
    const option = document.createElement("option");
    option.value = name;
    option.textContent = name;
    category.appendChild(option);
  });
  const params = new URLSearchParams(window.location.search);
  search.value = params.get("search") || "";
  const requestedCategory = params.get("category");
  if ([...category.options].some((option) => option.value === requestedCategory)) category.value = requestedCategory;
  const filterFoods = () => {
    const term = search.value.trim().toLowerCase();
    const filtered = foodItems.filter((food) => {
      const matchesCategory = category.value === "All" || food.category === category.value;
      const matchesSearch = `${food.name} ${food.description} ${food.category}`.toLowerCase().includes(term);
      return matchesCategory && matchesSearch;
    });
    renderFoodCards(container, filtered);
    document.getElementById("menu-empty").hidden = filtered.length > 0;
  };
  search.addEventListener("input", filterFoods);
  category.addEventListener("change", filterFoods);
  filterFoods();
}

function setupDetails() {
  const container = document.getElementById("food-details");
  if (!container) return;
  const food = foodItems.find((item) => item.id === new URLSearchParams(window.location.search).get("id"));
  if (!food) {
    document.getElementById("details-error").hidden = false;
    return;
  }
  document.title = `${food.name} | Tasty Bites`;
  container.innerHTML = `<div class="details-image"><img src="../images/${food.image}" alt="${food.name}"></div>
    <div class="details-copy"><p class="eyebrow">${food.category}</p><h1>${food.name}</h1>
      <p>${food.description}</p><p class="details-price">${currency.format(food.price)}</p>
      <label for="food-quantity">Quantity</label><input id="food-quantity" class="quantity-input" type="number" min="1" value="1">
      <button id="details-add" class="button" type="button">Add to Cart</button>
      <p><a class="text-link" href="menu.html">Back to menu</a></p></div>`;
  document.getElementById("details-add").addEventListener("click", () => {
    addToCart(food.id, document.getElementById("food-quantity").value);
    window.location.href = "cart.html";
  });
}

function setupCart() {
  const itemsContainer = document.getElementById("cart-items");
  const summary = document.getElementById("cart-summary");
  if (!itemsContainer || !summary) return;
  const render = () => {
    const cart = getCart();
    if (cart.length === 0) {
      itemsContainer.innerHTML = '<div class="empty-cart"><h2>Your cart is empty</h2><p>There are plenty of tasty things to try.</p><a class="button" href="menu.html">Browse menu</a></div>';
      summary.innerHTML = "";
      return;
    }
    itemsContainer.innerHTML = `<div class="cart-list">${cart.map((entry) => {
      const food = foodItems.find((item) => item.id === entry.id);
      return `<article class="cart-item"><img src="../images/${food.image}" alt="${food.name}">
        <div class="cart-item-info"><h3>${food.name}</h3><p>${currency.format(food.price)} each</p>
        <div class="quantity-control"><button type="button" aria-label="Decrease ${food.name} quantity" data-change="-1" data-id="${food.id}">Decrease</button>
        <span>${entry.quantity}</span><button type="button" aria-label="Increase ${food.name} quantity" data-change="1" data-id="${food.id}">Increase</button></div></div>
        <strong>${currency.format(food.price * entry.quantity)}</strong>
        <button class="remove-button" type="button" data-remove="${food.id}">Remove</button></article>`;
    }).join("")}</div>`;
    const subtotal = cart.reduce((total, entry) => total + foodItems.find((food) => food.id === entry.id).price * entry.quantity, 0);
    summary.innerHTML = `<h2>Order summary</h2><div class="summary-row"><span>Subtotal</span><strong>${currency.format(subtotal)}</strong></div>
      <div class="summary-row"><span>Delivery</span><strong>Free</strong></div><div class="summary-row summary-total"><span>Total</span><strong>${currency.format(subtotal)}</strong></div>
      <a class="button button-wide" href="checkout.html">Proceed to checkout</a>`;
  };
  itemsContainer.addEventListener("click", (event) => {
    const changeButton = event.target.closest("[data-change]");
    const removeButton = event.target.closest("[data-remove]");
    if (changeButton) {
      const cart = getCart();
      const entry = cart.find((item) => item.id === changeButton.dataset.id);
      if (entry) {
        entry.quantity += Number(changeButton.dataset.change);
        saveCart(cart.filter((item) => item.quantity > 0));
        render();
      }
    }
    if (removeButton) {
      saveCart(getCart().filter((item) => item.id !== removeButton.dataset.remove));
      render();
    }
  });
  render();
}

function setupCheckout() {
  const form = document.getElementById("checkout-form");
  const summary = document.getElementById("checkout-summary");
  if (!form || !summary) return;
  const cart = getCart();
  if (!cart.length) {
    summary.innerHTML = '<p>Your cart is empty.</p><a class="text-link" href="menu.html">Browse the menu</a>';
    form.querySelector("button[type=submit]").disabled = true;
    return;
  }
  const subtotal = cart.reduce((total, entry) => {
    const food = foodItems.find((item) => item.id === entry.id);
    return total + food.price * entry.quantity;
  }, 0);
  summary.innerHTML = `${cart.map((entry) => {
    const food = foodItems.find((item) => item.id === entry.id);
    return `<div class="summary-row"><span>${food.name} x ${entry.quantity}</span><strong>${currency.format(food.price * entry.quantity)}</strong></div>`;
  }).join("")}<div class="summary-row summary-total"><span>Total</span><strong>${currency.format(subtotal)}</strong></div>`;
  const confirmation = document.getElementById("order-confirmation");
  document.getElementById("continue-shopping").addEventListener("click", () => {
    window.location.href = "../index.html";
  });
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    if (!form.reportValidity()) return;
    const orderId = `TB-${Math.random().toString(36).slice(2, 8).toUpperCase().padEnd(6, "0")}`;
    document.getElementById("confirmation-order-id").textContent = orderId;
    document.getElementById("confirmation-total").textContent = currency.format(subtotal);
    localStorage.removeItem(CART_KEY);
    updateCartCount();
    form.hidden = true;
    summary.innerHTML = "";
    confirmation.hidden = false;
    window.requestAnimationFrame(() => {
      confirmation.classList.add("is-visible");
      document.getElementById("continue-shopping").focus();
    });
  });
}

function setupContact() {
  const form = document.getElementById("contact-form");
  if (!form) return;
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    if (!form.reportValidity()) return;
    document.getElementById("contact-feedback").textContent = "Thanks for your message! This demo form does not send data.";
    form.reset();
  });
}

document.addEventListener("click", (event) => {
  const addButton = event.target.closest("[data-add]");
  if (addButton) {
    addToCart(addButton.dataset.add, 1);
    const originalText = addButton.textContent;
    addButton.textContent = "Added!";
    addButton.disabled = true;
    window.setTimeout(() => {
      addButton.textContent = originalText;
      addButton.disabled = false;
    }, 900);
  }
});

document.querySelectorAll(".nav-toggle").forEach((button) => {
  button.addEventListener("click", () => {
    const nav = button.parentElement.querySelector(".main-nav");
    const isOpen = nav.classList.toggle("nav-open");
    button.setAttribute("aria-expanded", String(isOpen));
  });
});

updateCartCount();
setupHome();
setupMenu();
setupDetails();
setupCart();
setupCheckout();
setupContact();
