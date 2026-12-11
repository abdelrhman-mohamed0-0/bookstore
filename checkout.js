// Checkout: الأسعار والفاوتشر من الأدمن، والطلب بيتسجل ويظهر عند الأدمن وفي My Orders
const cartBox = document.getElementById("cartitem");
const paymentBox = document.querySelector(".payment-box");
const voucherInput = document.getElementById("voucher");

const visaBox = document.createElement("div");
visaBox.style.display = "none";
visaBox.innerHTML = `
  <input type="text" id="cardnum" placeholder="Card Number">
  <input type="text" id="cardexp" placeholder="Expiry Date (MM/YY)">
`;
if (paymentBox) paymentBox.appendChild(visaBox);

document.querySelectorAll('input[name="payment"]').forEach((r) => {
  r.onchange = () => {
    visaBox.style.display = r.value === "Visa" ? "block" : "none";
  };
});

function money(n) {
  return "$" + Number(n).toFixed(2);
}

function renderCheckout() {
  const t = BookStore.computeTotals();

  cartBox.innerHTML = "";
  const h2 = document.createElement("h2");
  h2.textContent = "Order Items";
  cartBox.appendChild(h2);

  if (!t.items.length) {
    const p = document.createElement("p");
    p.textContent = "No items in cart.";
    cartBox.appendChild(p);
  }

  t.items.forEach((item) => {
    const row = document.createElement("div");
    row.className = "item-row";

    const name = document.createElement("span");
    name.textContent = item.title;
    const qty = document.createElement("span");
    qty.textContent = "Qty: " + item.qty;
    const total = document.createElement("span");
    total.textContent = money(item.qty * item.price);

    const minus = document.createElement("button");
    minus.type = "button";
    minus.className = "minus";
    minus.textContent = "-";
    const plus = document.createElement("button");
    plus.type = "button";
    plus.className = "plus";
    plus.textContent = "+";

    plus.onclick = () => {
      BookStore.setQty(item.id, item.qty + 1);
      renderCheckout();
    };
    minus.onclick = () => {
      if (item.qty > 1) BookStore.setQty(item.id, item.qty - 1);
      else BookStore.removeFromCart(item.id);
      renderCheckout();
    };

    row.append(name, qty, total, minus, plus);
    cartBox.appendChild(row);
  });

  document.getElementById("subtotal-val").textContent = money(t.subtotal);
  document.getElementById("shipping-val").textContent = money(t.shipping);
  document.getElementById("discount-val").textContent = money(t.discount);
  document.getElementById("final-total-val").textContent = money(t.total);

  const voucherSpan = document.querySelector("#voucherbox .total span");
  if (voucherSpan) voucherSpan.textContent = t.total.toFixed(2) + "$";

  if (t.voucher) voucherInput.value = t.voucher.code;
  if (t.voucherError) alert(t.voucherError);
}

document.getElementById("applyvoucher").onclick = () => {
  const code = voucherInput.value.trim().toUpperCase();
  const subtotal = BookStore.computeTotals().subtotal;
  const r = BookStore.validateVoucher(code, BookStore.currentUser(), subtotal);

  if (r.ok) {
    BookStore.setAppliedCode(r.voucher.code);
    alert("Voucher applied: " + money(r.discount) + " discount");
  } else {
    BookStore.setAppliedCode(null);
    alert(r.error);
  }
  renderCheckout();
};

// place el order
function placeorder() {
  if (!BookStore.getCart().length) return alert("Your cart is empty");

  if (!BookStore.currentUser()) {
    alert("Please login first to place your order.");
    location.href = "login.html?next=checkout.html";
    return;
  }

  const name = document.getElementById("custname").value.trim();
  const phone = document.getElementById("custphone").value.trim();
  const address = document.getElementById("custaddress").value.trim();
  if (!name || !phone || !address) return alert("Enter your name, phone and address");

  const checkedPayment = document.querySelector('input[name="payment"]:checked');
  if (!checkedPayment) return alert("Choose a payment method");
  const payment = checkedPayment.value;

  if (payment === "Visa") {
    const cardnum = document.getElementById("cardnum").value.trim();
    const cardexp = document.getElementById("cardexp").value.trim();
    if (!cardnum || !cardexp) return alert("Enter the card number and expiry date");
  }

  const result = BookStore.placeOrder({ name, phone, address, payment });
  if (!result.ok) {
    if (result.error === "login") {
      location.href = "login.html?next=checkout.html";
      return;
    }
    alert(result.error);
    renderCheckout();
    return;
  }

  const o = result.order;
  alert(
    `Order ${o.id} Confirmed!\nDate: ${new Date(o.date).toLocaleDateString()}\n` +
    (o.voucherCode ? `Voucher ${o.voucherCode}: -${money(o.discount)}\n` : "") +
    `Total: ${money(o.total)}\nPayment: ${payment}`
  );

  voucherInput.value = "";
  location.href = "my-orders.html";
}

window.addEventListener("storage", (e) => {
  if (e.key && e.key.indexOf("bs_") === 0) renderCheckout();
});

renderCheckout();
