// يظبط لينك الصفحة الحالية في النافبار ويعرض عدد الكتب في الكارت
(function () {
    var page = (location.pathname.split("/").pop() || "index.html").toLowerCase();
    var links = document.querySelectorAll("nav ul a");

    links.forEach(function (a) {
        var target = (a.getAttribute("href") || "").split("/").pop().toLowerCase();
        a.classList.remove("active");
        a.removeAttribute("aria-current");
        if (target === page) {
            a.classList.add("active");
            a.setAttribute("aria-current", "page");
        }
    });

    var cartLink = document.querySelector('nav ul a[href="cart.html"]');
    if (!cartLink || !window.BookStore) return;

    var badge = document.createElement("span");
    badge.className = "cart-count";
    cartLink.appendChild(badge);

    function updateBadge() {
        var count = 0;
        try { count = BookStore.computeTotals().itemCount || 0; } catch (e) { count = 0; }
        badge.textContent = count;
        badge.hidden = count === 0;
    }

    // أي تغيير في الكارت من نفس الصفحة يحدّث الرقم
    ["addToCart", "setQty", "removeFromCart", "clearCart"].forEach(function (name) {
        var original = BookStore[name];
        if (typeof original !== "function") return;
        BookStore[name] = function () {
            var result = original.apply(BookStore, arguments);
            updateBadge();
            return result;
        };
    });

    window.addEventListener("storage", updateBadge);
    updateBadge();
})();
