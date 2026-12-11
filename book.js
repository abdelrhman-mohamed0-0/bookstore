// صفحة تفاصيل الكتاب — بتقرأ من نفس الداتا اللي الأدمن بيديرها
const params = new URLSearchParams(window.location.search);
const id = params.get("id");
const book = BookStore.getBook(id);

const bookSection = document.getElementById("book");
const addButton = document.getElementById("add-button");

const FALLBACK_IMG =
    "data:image/svg+xml;utf8," +
    encodeURIComponent(
        '<svg xmlns="http://www.w3.org/2000/svg" width="150" height="210" viewBox="0 0 150 210">' +
        '<rect width="150" height="210" rx="8" fill="#234235"/>' +
        '<rect x="12" y="14" width="126" height="182" rx="4" fill="#15251e"/>' +
        '<text x="75" y="108" text-anchor="middle" fill="#ecdfc2" font-family="Georgia" font-size="16" font-weight="bold">BOOK</text>' +
        "</svg>"
    );

if (book) {
    document.title = book.title;
    bookSection.hidden = false;

    const img = document.getElementById("book-image");
    img.src = BookStore.imageUrl(book.image);
    img.alt = book.title;
    img.onerror = () => { img.onerror = null; img.src = FALLBACK_IMG; };

    document.getElementById("book-title").textContent = book.title;
    document.getElementById("book-price").textContent = "$" + Number(book.price).toFixed(2);
    document.getElementById("book-author").textContent = book.author;
    document.getElementById("book-description").textContent = book.description;

    addButton.addEventListener("click", () => {
        if (!BookStore.addToCart(book.id)) {
            alert("This book is no longer available.");
            location.href = "Book-Catalog.html";
            return;
        }
        const originalText = addButton.textContent;
        addButton.textContent = "Added!!";
        addButton.disabled = true;
        setTimeout(() => {
            addButton.textContent = originalText;
            addButton.disabled = false;
        }, 1000);
    });
} else {
    // الكتاب مش موجود (اتحذف أو id غلط)
    const main = document.querySelector("main");
    main.hidden = false;
    main.innerHTML = "";
    const msg = document.createElement("p");
    msg.style.cssText = "text-align:center;padding:40px;width:100%";
    msg.textContent = "Book not found. ";
    const a = document.createElement("a");
    a.href = "Book-Catalog.html";
    a.textContent = "Back to Catalog";
    msg.appendChild(a);
    main.appendChild(msg);
}
