// الكارت: بيقرأ الكتب والأسعار الحالية من الأدمن، وكود الخصم من الفاوتشرات اللي الأدمن عملها
const itemsContainer = document.getElementById("cart-items");
const subtotalLabel = document.getElementById("subtotal-label");
const subtotalValue = document.getElementById("subtotal-value");
const grandTotal = document.getElementById("grand-total");
const discountLine = document.getElementById("discount-line");
const discountLabel = document.getElementById("discount-label");
const discountValue = document.getElementById("discount-value");
const couponInput = document.getElementById("coupon");
const couponMsg = document.getElementById("coupon-msg");
const applyBtn = document.querySelector(".apply-btn");

const FALLBACK_IMG =
    "data:image/svg+xml;utf8," +
    encodeURIComponent(
        '<svg xmlns="http://www.w3.org/2000/svg" width="150" height="210" viewBox="0 0 150 210">' +
        '<rect width="150" height="210" rx="8" fill="#234235"/>' +
        '<rect x="12" y="14" width="126" height="182" rx="4" fill="#15251e"/>' +
        '<text x="75" y="108" text-anchor="middle" fill="#ecdfc2" font-family="Georgia" font-size="16" font-weight="bold">BOOK</text>' +
        "</svg>"
    );

function makeEl(tag, className, text) {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (text !== undefined) el.textContent = text;
    return el;
}

function renderCart() {
    const t = BookStore.computeTotals();
    itemsContainer.innerHTML = "";

    if (t.items.length === 0) {
        const empty = makeEl("p", "empty-cart", "Your cart is empty.");
        itemsContainer.appendChild(empty);
    }

    t.items.forEach((item) => {
        const row = makeEl("div", "product-row");

        const info = makeEl("div", "product-info prod");
        const img = makeEl("img", "cart-img");
        img.src = BookStore.imageUrl(item.image);
        img.alt = item.title;
        img.onerror = () => { img.onerror = null; img.src = FALLBACK_IMG; };
        info.appendChild(img);
        info.appendChild(makeEl("span", "bn", item.title));

        const price = makeEl("div", "item-price", "$" + item.price.toFixed(2));

        const qtyWrap = makeEl("div", "item-qty");
        const selector = makeEl("div", "qty-selector");
        const minus = makeEl("button", "", "-");
        const input = makeEl("input");
        input.type = "text";
        input.value = item.qty;
        const plus = makeEl("button", "", "+");
        minus.type = "button";
        plus.type = "button";
        selector.append(minus, input, plus);
        qtyWrap.appendChild(selector);

        const total = makeEl("div", "total", "$" + (item.price * item.qty).toFixed(2));

        const remove = makeEl("span", "remove-item", "×");
        remove.title = "Remove";

        row.append(info, price, qtyWrap, total, remove);
        itemsContainer.appendChild(row);

        plus.addEventListener("click", () => updateQty(item.id, item.qty + 1));
        minus.addEventListener("click", () => updateQty(item.id, item.qty - 1));
        input.addEventListener("change", () => {
            const value = parseInt(input.value, 10);
            updateQty(item.id, isNaN(value) ? item.qty : value);
        });
        remove.addEventListener("click", () => {
            BookStore.removeFromCart(item.id);
            renderCart();
        });
    });

    subtotalLabel.textContent = "Subtotal (" + t.itemCount + (t.itemCount === 1 ? " item)" : " items)");
    subtotalValue.textContent = "$" + t.subtotal.toFixed(2);

    // الخصم
    if (t.voucher) {
        discountLine.style.display = "";
        discountLabel.textContent = "Discount (" + t.voucher.code + ")";
        discountValue.textContent = "-$" + t.discount.toFixed(2);
        couponInput.value = t.voucher.code;
    } else {
        discountLine.style.display = "none";
    }
    grandTotal.textContent = "$" + Math.max(0, t.subtotal - t.discount).toFixed(2);

    if (t.voucherError) {
        couponMsg.textContent = t.voucherError;
        couponMsg.style.color = "#b00020";
    }
}

function updateQty(id, newQty) {
    BookStore.setQty(id, newQty < 1 ? 1 : newQty);
    renderCart();
}

applyBtn.addEventListener("click", () => {
    const code = couponInput.value.trim().toUpperCase();
    const subtotal = BookStore.computeTotals().subtotal;
    const r = BookStore.validateVoucher(code, BookStore.currentUser(), subtotal);
    if (r.ok) {
        BookStore.setAppliedCode(r.voucher.code);
        renderCart();
        couponMsg.textContent = "Voucher applied: -$" + r.discount.toFixed(2);
        couponMsg.style.color = "green";
    } else {
        BookStore.setAppliedCode(null);
        renderCart();
        couponMsg.textContent = r.error;
        couponMsg.style.color = "#b00020";
    }
});

// تحديث تلقائي لو الأدمن غيّر أسعار/كتب/فاوتشرات
window.addEventListener("storage", (e) => {
    if (e.key && e.key.indexOf("bs_") === 0 || e.key === "cart") renderCart();
});

renderCart();
