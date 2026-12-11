// My Orders: بيعرض الطلبات الحقيقية للمستخدم المسجل (اللي اتعملت من Checkout)
const fallbackImage =
    "data:image/svg+xml;utf8," +
    encodeURIComponent(
        '<svg xmlns="http://www.w3.org/2000/svg" width="150" height="210" viewBox="0 0 150 210">' +
        '<rect width="150" height="210" rx="8" fill="#234235"/>' +
        '<rect x="12" y="14" width="126" height="182" rx="4" fill="#15251e"/>' +
        '<text x="75" y="108" text-anchor="middle" fill="#ecdfc2" font-family="Georgia" font-size="16" font-weight="bold">BOOK</text>' +
        "</svg>"
    );

const ordersList = document.getElementById("orders-list");
const modal = document.getElementById("order-modal");
const closeModalBtn = document.getElementById("close-modal");

function money(n) {
    return "$" + Number(n).toFixed(2);
}

function orderImage(order) {
    const first = order.items[0];
    const book = first ? BookStore.getBook(first.bookId) : null;
    return book ? BookStore.imageUrl(book.image) : fallbackImage;
}

function orderTitle(order) {
    const first = order.items[0];
    if (!first) return "Order";
    return order.items.length > 1 ? first.title + " + " + (order.items.length - 1) + " more" : first.title;
}

function emptyBox(text, linkText, href) {
    const box = document.createElement("div");
    box.className = "empty-message";
    const p = document.createElement("p");
    p.textContent = text;
    const a = document.createElement("a");
    a.href = href;
    a.className = "shop-link";
    a.textContent = linkText;
    box.append(p, a);
    return box;
}

function displayOrders() {
    ordersList.innerHTML = "";
    const user = BookStore.currentUser();

    if (!user) {
        ordersList.appendChild(emptyBox("Please login to see your orders.", "Login", "login.html?next=my-orders.html"));
        return;
    }

    const orders = BookStore.getUserOrders(user.id).slice().reverse(); // الأحدث الأول

    if (orders.length === 0) {
        ordersList.appendChild(emptyBox("No orders yet!", "Browse Books", "Book-Catalog.html"));
        return;
    }

    orders.forEach(function (order) {
        const card = document.createElement("article");
        card.className = "order-card";

        const left = document.createElement("div");
        left.className = "order-left";

        const img = document.createElement("img");
        img.className = "book-img";
        img.src = orderImage(order);
        img.alt = orderTitle(order);
        img.onerror = function () { img.onerror = null; img.src = fallbackImage; };

        const info = document.createElement("div");
        info.className = "order-info";

        const title = document.createElement("h2");
        title.textContent = orderTitle(order);

        const idText = document.createElement("p");
        idText.className = "order-meta";
        const idSpan = document.createElement("span");
        idSpan.textContent = "Order " + order.id;
        const statusChip = document.createElement("span");
        statusChip.className = "status status-" + String(order.status).toLowerCase();
        statusChip.textContent = order.status;
        idText.append(idSpan, statusChip);

        const dateText = document.createElement("p");
        dateText.className = "order-meta";
        dateText.textContent = "Order Date: " + new Date(order.date).toISOString().split("T")[0];

        info.append(title, idText, dateText);
        left.append(img, info);

        const right = document.createElement("div");
        right.className = "order-right";

        const price = document.createElement("p");
        price.className = "order-price";
        price.textContent = money(order.total);

        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "details-btn";
        btn.textContent = "View Details";
        btn.addEventListener("click", function () { openOrderDetails(order); });

        right.append(price, btn);
        card.append(left, right);
        ordersList.appendChild(card);
    });
}

function openOrderDetails(order) {
    const modalImg = document.getElementById("modal-image");
    modalImg.src = orderImage(order);
    modalImg.alt = orderTitle(order);
    modalImg.onerror = function () { modalImg.onerror = null; modalImg.src = fallbackImage; };

    document.getElementById("modal-book-name").textContent = orderTitle(order);
    document.getElementById("modal-author").textContent = "Subtotal: " + money(order.subtotal);

    document.getElementById("modal-order-id").textContent = order.id;
    document.getElementById("modal-date").textContent = new Date(order.date).toLocaleString();
    document.getElementById("modal-qty").textContent = order.items.reduce(function (s, i) { return s + i.qty; }, 0);
    document.getElementById("modal-items").textContent = order.items
        .map(function (i) { return i.title + " ×" + i.qty; })
        .join(", ");
    document.getElementById("modal-voucher").textContent = order.voucherCode
        ? order.voucherCode + " (-" + money(order.discount) + ")"
        : "—";
    document.getElementById("modal-status").textContent = order.status;
    document.getElementById("modal-price").textContent = money(order.total);
    document.getElementById("modal-payment").textContent = order.payment;
    document.getElementById("modal-address").textContent = order.address;

    modal.style.display = "flex";
}

closeModalBtn.addEventListener("click", function () { modal.style.display = "none"; });
window.addEventListener("click", function (event) {
    if (event.target === modal) modal.style.display = "none";
});

// لو الأدمن غيّر حالة الطلب، الصفحة تتحدّث
window.addEventListener("storage", function (event) {
    if (event.key === BookStore.KEYS.orders || event.key === BookStore.KEYS.session) displayOrders();
});

displayOrders();
