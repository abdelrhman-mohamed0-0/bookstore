// الكتالوج بيتبني من الداتا اللي الأدمن بيديرها (shared/store.js)
const searchInput = document.getElementById("search");
const categorySelect = document.getElementById("category");
const booksBox = document.getElementById("books");
const noResults = document.getElementById("no-results");
const genreGroup = document.getElementById("genre-group");
const languageGroup = document.getElementById("language-group");

const FALLBACK_IMG =
    "data:image/svg+xml;utf8," +
    encodeURIComponent(
        '<svg xmlns="http://www.w3.org/2000/svg" width="150" height="210" viewBox="0 0 150 210">' +
        '<rect width="150" height="210" rx="8" fill="#234235"/>' +
        '<rect x="12" y="14" width="126" height="182" rx="4" fill="#15251e"/>' +
        '<text x="75" y="108" text-anchor="middle" fill="#ecdfc2" font-family="Georgia" font-size="16" font-weight="bold">BOOK</text>' +
        "</svg>"
    );

function fillOptions(group, values) {
    group.innerHTML = "";
    values.forEach((v) => {
        const opt = document.createElement("option");
        opt.value = v;
        opt.textContent = v;
        group.appendChild(opt);
    });
}

function buildCard(book) {
    const card = document.createElement("div");
    card.className = "card";
    card.dataset.id = book.id;
    card.dataset.category = book.category;
    card.dataset.language = book.language;
    card.dataset.price = book.price;

    // الغلاف واقف على رف خشب
    const shelf = document.createElement("div");
    shelf.className = "shelf";

    const cover = document.createElement("a");
    cover.className = "cover-frame";
    cover.href = "book.html?id=" + book.id;
    cover.setAttribute("aria-label", book.title);

    const img = document.createElement("img");
    img.src = BookStore.imageUrl(book.image);
    img.alt = book.title;
    img.onerror = () => { img.onerror = null; img.src = FALLBACK_IMG; };
    cover.appendChild(img);
    shelf.appendChild(cover);

    const container = document.createElement("div");
    container.className = "container";

    const h4 = document.createElement("h4");
    h4.dir = "auto";
    const b = document.createElement("b");
    b.textContent = book.title;
    h4.appendChild(b);

    const author = document.createElement("p");
    author.className = "author";
    author.dir = "auto";
    author.textContent = book.author;

    const price = document.createElement("p");
    price.className = "price";
    price.textContent = "$" + Number(book.price).toFixed(2);

    const actions = document.createElement("div");
    actions.className = "actions";

    const btn = document.createElement("button");
    btn.className = "add-to-cart";
    btn.textContent = "Add to Cart";
    btn.addEventListener("click", () => {
        if (!BookStore.addToCart(book.id)) {
            alert("This book is no longer available.");
            renderBooks();
            return;
        }
        btn.textContent = "Added!!";
        btn.disabled = true;
        setTimeout(() => {
            btn.textContent = "Add to Cart";
            btn.disabled = false;
        }, 1000);
    });

    const details = document.createElement("a");
    details.className = "details";
    details.href = "book.html?id=" + book.id;
    details.textContent = "Details";

    actions.append(btn, details);
    container.append(h4, author, price, actions);
    card.append(shelf, container);
    return card;
}

function renderBooks() {
    const books = BookStore.getBooks();

    // نحافظ على الفلتر المختار قبل إعادة بناء القوائم
    const previous = categorySelect.value;
    const genres = [...new Set(books.map((b) => b.category))].sort();
    const languages = [...new Set(books.map((b) => b.language))].sort();
    fillOptions(genreGroup, genres);
    fillOptions(languageGroup, languages);
    categorySelect.value = [...categorySelect.options].some((o) => o.value === previous) ? previous : "all";

    booksBox.innerHTML = "";
    books.forEach((book) => booksBox.appendChild(buildCard(book)));
    filterBooks();
}

function filterBooks() {
    const searchText = searchInput.value.toLowerCase().trim();
    const selected = categorySelect.value;
    let visibleCount = 0;

    booksBox.querySelectorAll(".card").forEach((card) => {
        const title = card.querySelector("h4").textContent.toLowerCase();
        const book = BookStore.getBook(card.dataset.id);
        const author = book ? book.author.toLowerCase() : "";

        const matchesSearch = title.includes(searchText) || author.includes(searchText);
        const matchesCategory =
            selected === "all" || selected === card.dataset.category || selected === card.dataset.language;

        if (matchesSearch && matchesCategory) {
            card.style.display = "block";
            visibleCount++;
        } else {
            card.style.display = "none";
        }
    });

    noResults.style.display = visibleCount === 0 ? "block" : "none";
}

searchInput.addEventListener("input", filterBooks);
categorySelect.addEventListener("change", filterBooks);

// لو الأدمن عدّل حاجة (في تاب تاني) الصفحة تتحدّث لوحدها
window.addEventListener("storage", (e) => {
    if (e.key === BookStore.KEYS.books) renderBooks();
});

renderBooks();
