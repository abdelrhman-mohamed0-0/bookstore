/* ==========================================================================
   store.js  —  الطبقة المشتركة بين الأدمن والموقع (Admin <-> User)
   --------------------------------------------------------------------------
   كل البيانات بتتخزن في localStorage بنفس المفاتيح، فأي تعديل في الأدمن
   بيظهر فورًا في الموقع (وفي نفس الوقت في التابات المفتوحة التانية).

   مهم: الفولدرين لازم يتفتحوا من نفس الـ origin (نفس السيرفر/البورت)
   مثلاً:  http://localhost:5500/user/...  و  http://localhost:5500/admin/...
   ========================================================================== */
(function (global) {
  "use strict";

  var KEYS = {
    books: "bs_books",
    vouchers: "bs_vouchers",
    orders: "bs_orders",
    users: "bs_users",
    session: "bs_session",        // اليوزر الحالي
    cart: "cart",                 // نفس المفتاح القديم  [{id, qty}]
    applied: "bs_applied_voucher" // الفاوتشر المطبق حاليًا
  };

  var SHIPPING = 5; // نفس قيمة الشحن اللي كانت في checkout.js

  /* ---------------------------- helpers ---------------------------- */
  function read(key, fallback) {
    try {
      var v = JSON.parse(localStorage.getItem(key));
      return v === null || v === undefined ? fallback : v;
    } catch (e) {
      return fallback;
    }
  }

  function write(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (e) {
      console.error("Storage write failed:", e);
      return false; // غالبًا المساحة خلصت (الصور كبيرة)
    }
  }

  function round2(n) {
    return Math.round((Number(n) || 0) * 100) / 100;
  }

  function normEmail(e) {
    return String(e || "").trim().toLowerCase();
  }

  /* ---------------------------- seed data ---------------------------- */
  var SEED_BOOKS = [
    { id: 1, title: "Utopia", author: "أحمد خالد توفيق", price: 13.99, category: "Fiction", language: "Arabic", image: "book1.jpg",
      description: "تدور أحداث الرواية في المستقبل، حيث ينقسم المجتمع إلى طبقتين مختلفتين تمامًا؛ طبقة غنية تعيش في رفاهية داخل مدينة منعزلة تُسمى يوتوبيا، وطبقة فقيرة تعيش في ظروف صعبة خارجها. تأخذنا الرواية في رحلة تكشف الفوارق الاجتماعية وتأثيرها على الإنسان والمجتمع." },
    { id: 2, title: "P. S. I like you", author: "Kasie West", price: 9.99, category: "Romance", language: "English", image: "book2.jpg",
      description: "Lily loves music and writing songs, but she never expects to find a special connection through a simple note left in her classroom. As she continues exchanging messages with a mystery person, she starts developing feelings without knowing who is on the other side. A sweet story about friendship, love, and unexpected connections." },
    { id: 3, title: "The magic of reality", author: "Richard Dawkins", price: 15.99, category: "Science", language: "English", image: "book3.jpg",
      description: "Have you ever wondered how the world around us really works? This book explores fascinating questions about nature, science, and the universe. Richard Dawkins explains scientific ideas in a simple and interesting way, showing how science helps us understand the mysteries of reality." },
    { id: 4, title: "قصة الحضارة", author: "ويل ديورانت", price: 12.99, category: "History", language: "Arabic", image: "book4.jpeg",
      description: "يأخذنا هذا الكتاب في رحلة واسعة عبر تاريخ الحضارات الإنسانية، بداية من المجتمعات القديمة وحتى تطور الدول والثقافات المختلفة. يتناول حياة الشعوب وأفكارها وفنونها وفلسفتها، ويساعد القارئ على فهم كيف تشكل العالم الذي نعيش فيه اليوم." },
    { id: 5, title: "A wrinkle in time", author: "Madeleine L'Engle", price: 16.99, category: "Fiction", language: "English", image: "book5.jpg",
      description: "Meg Murry is an ordinary girl who finds herself on an extraordinary adventure through time and space. Along with her brother and friend, she travels across strange worlds to find her missing father. A magical story filled with adventure, courage, friendship, and the power of love." },
    { id: 6, title: "انت لي", author: "منى المرشود", price: 10.99, category: "Romance", language: "Arabic", image: "book6.jpg",
      description: "رواية اجتماعية رومانسية تحكي قصة حب تبدأ منذ الطفولة وتستمر عبر سنوات طويلة، وسط العديد من التحديات والتغيرات التي تمر بها الشخصيات. تأخذنا الرواية في رحلة مليئة بالمشاعر والذكريات والمواقف الإنسانية، وتناقش معنى الحب والوفاء والتضحية." }
  ];

  var SEED_VOUCHERS = [
    { code: "BOOK10", type: "percent", value: 10, minOrder: 0, maxUses: 0, expiresAt: "", oneUsePerUser: false, active: true, usedCount: 0, usedBy: [] },
    { code: "WELCOME5", type: "fixed", value: 5, minOrder: 15, maxUses: 0, expiresAt: "", oneUsePerUser: true, active: true, usedCount: 0, usedBy: [] }
  ];

  function ensureSeed() {
    if (localStorage.getItem(KEYS.books) === null) write(KEYS.books, SEED_BOOKS);
    if (localStorage.getItem(KEYS.vouchers) === null) write(KEYS.vouchers, SEED_VOUCHERS);
    if (localStorage.getItem(KEYS.orders) === null) write(KEYS.orders, []);
    if (localStorage.getItem(KEYS.users) === null) write(KEYS.users, []);
  }

  /* ---------------------------- images ---------------------------- */
  // الصور القديمة (book1.jpg) نسبية لفولدر اليوزر، فالأدمن بيبعت basePath = "../user/"
  function imageUrl(img, basePath) {
    if (!img) return "";
    if (/^(data:|https?:|blob:|\/)/i.test(img)) return img;
    return (basePath || "") + img;
  }

  // يصغّر الصورة ويحوّلها Data URL عشان تتحفظ في localStorage بحجم معقول
  function fileToDataUrl(file, maxSize, quality) {
    maxSize = maxSize || 600;
    quality = quality || 0.8;
    return new Promise(function (resolve, reject) {
      if (!file || !/^image\//.test(file.type)) return reject(new Error("الملف مش صورة"));
      var reader = new FileReader();
      reader.onerror = function () { reject(new Error("فشل قراءة الملف")); };
      reader.onload = function () {
        var img = new Image();
        img.onerror = function () { reject(new Error("فشل تحميل الصورة")); };
        img.onload = function () {
          var scale = Math.min(1, maxSize / Math.max(img.width, img.height));
          var w = Math.round(img.width * scale), h = Math.round(img.height * scale);
          var canvas = document.createElement("canvas");
          canvas.width = w; canvas.height = h;
          var ctx = canvas.getContext("2d");
          ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, w, h);
          ctx.drawImage(img, 0, 0, w, h);
          resolve(canvas.toDataURL("image/jpeg", quality));
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  /* ---------------------------- books ---------------------------- */
  function getBooks() { return read(KEYS.books, []); }

  function getBook(id) {
    id = Number(id);
    return getBooks().find(function (b) { return b.id === id; }) || null;
  }

  // إضافة (من غير id) أو تعديل (بـ id). بترجع الكتاب أو null لو الحفظ فشل
  function saveBook(book) {
    var books = getBooks();
    var clean = {
      id: book.id ? Number(book.id) : 0,
      title: String(book.title || "").trim(),
      author: String(book.author || "").trim(),
      price: round2(book.price),
      category: String(book.category || "").trim() || "Other",
      language: String(book.language || "").trim() || "English",
      image: book.image || "",
      description: String(book.description || "").trim()
    };
    if (!clean.id) {
      clean.id = books.reduce(function (m, b) { return Math.max(m, b.id); }, 0) + 1;
      books.push(clean);
    } else {
      var i = books.findIndex(function (b) { return b.id === clean.id; });
      if (i === -1) books.push(clean); else books[i] = clean;
    }
    return write(KEYS.books, books) ? clean : null;
  }

  function deleteBook(id) {
    id = Number(id);
    write(KEYS.books, getBooks().filter(function (b) { return b.id !== id; }));
  }

  /* ---------------------------- users / auth ---------------------------- */
  // ملحوظة: ده نظام تجريبي للمشروع الجامعي — الباسورد متخزن عادي في المتصفح.
  // في موقع حقيقي لازم يبقى فيه Backend وهاش للباسورد.
  function getUsers() { return read(KEYS.users, []); }

  function signup(name, email, password) {
    name = String(name || "").trim();
    email = normEmail(email);
    if (!name || !email || !password) return { ok: false, error: "املأ كل الحقول" };
    if (String(password).length < 6) return { ok: false, error: "الباسورد لازم 6 حروف على الأقل" };
    var users = getUsers();
    if (users.some(function (u) { return u.email === email; })) {
      return { ok: false, error: "الإيميل ده متسجل قبل كده" };
    }
    var user = {
      id: users.reduce(function (m, u) { return Math.max(m, u.id); }, 0) + 1,
      name: name, email: email, password: password, createdAt: new Date().toISOString()
    };
    users.push(user);
    if (!write(KEYS.users, users)) return { ok: false, error: "تعذر الحفظ" };
    write(KEYS.session, { id: user.id });
    return { ok: true, user: publicUser(user) };
  }

  function login(email, password) {
    email = normEmail(email);
    var user = getUsers().find(function (u) { return u.email === email && u.password === password; });
    if (!user) return { ok: false, error: "الإيميل أو الباسورد غلط" };
    write(KEYS.session, { id: user.id });
    return { ok: true, user: publicUser(user) };
  }

  function logout() { localStorage.removeItem(KEYS.session); }

  function publicUser(u) { return { id: u.id, name: u.name, email: u.email }; }

  function currentUser() {
    var s = read(KEYS.session, null);
    if (!s) return null;
    var u = getUsers().find(function (x) { return x.id === s.id; });
    return u ? publicUser(u) : null;
  }

  /* ---------------------------- cart ---------------------------- */
  // الكارت بيخزن [{id, qty}] بس — والتفاصيل (الاسم/السعر/الصورة) بتتجاب من الكتب
  // فلو الأدمن غيّر السعر أو حذف كتاب، الكارت بيتحدّث لوحده.
  function getCart() {
    var c = read(KEYS.cart, []);
    return Array.isArray(c) ? c : [];
  }

  function saveCart(cart) {
    write(KEYS.cart, cart.map(function (i) { return { id: Number(i.id), qty: Math.max(1, Number(i.qty) || 1) }; }));
  }

  function addToCart(id) {
    id = Number(id);
    if (!getBook(id)) return false;
    var cart = getCart();
    var item = cart.find(function (i) { return Number(i.id) === id; });
    if (item) item.qty = (Number(item.qty) || 1) + 1; else cart.push({ id: id, qty: 1 });
    saveCart(cart);
    return true;
  }

  function setQty(id, qty) {
    id = Number(id);
    var cart = getCart();
    var item = cart.find(function (i) { return Number(i.id) === id; });
    if (item) { item.qty = Math.max(1, Number(qty) || 1); saveCart(cart); }
  }

  function removeFromCart(id) {
    id = Number(id);
    saveCart(getCart().filter(function (i) { return Number(i.id) !== id; }));
  }

  function clearCart() { localStorage.removeItem(KEYS.cart); }

  // عناصر الكارت + بيانات الكتاب الحالية. الكتب اللي اتحذفت بتتشال.
  function getCartDetailed() {
    var books = getBooks();
    var cart = getCart();
    var out = [];
    var changed = false;
    cart.forEach(function (i) {
      var b = books.find(function (x) { return x.id === Number(i.id); });
      if (!b) { changed = true; return; }
      out.push({ id: b.id, title: b.title, author: b.author, price: b.price, image: b.image, qty: Math.max(1, Number(i.qty) || 1) });
    });
    if (changed) saveCart(out);
    return out;
  }

  /* ---------------------------- vouchers ---------------------------- */
  function getVouchers() { return read(KEYS.vouchers, []); }

  function saveVoucher(v) {
    var code = String(v.code || "").trim().toUpperCase().replace(/\s+/g, "");
    if (!code) return { ok: false, error: "اكتب كود الفاوتشر" };
    var value = Number(v.value);
    if (!(value > 0)) return { ok: false, error: "قيمة الخصم لازم تكون أكبر من صفر" };
    if (v.type === "percent" && value > 100) return { ok: false, error: "النسبة لازم تكون من 1 لـ 100" };

    var list = getVouchers();
    var existing = list.find(function (x) { return x.code === code; });
    var item = {
      code: code,
      type: v.type === "fixed" ? "fixed" : "percent",
      value: value,
      minOrder: Math.max(0, Number(v.minOrder) || 0),
      maxUses: Math.max(0, parseInt(v.maxUses, 10) || 0), // 0 = من غير حد
      expiresAt: v.expiresAt || "",
      oneUsePerUser: !!v.oneUsePerUser,
      active: v.active !== false,
      usedCount: existing ? existing.usedCount : 0,
      usedBy: existing ? existing.usedBy : []
    };
    if (existing) list[list.indexOf(existing)] = item; else list.push(item);
    return write(KEYS.vouchers, list) ? { ok: true, voucher: item } : { ok: false, error: "تعذر الحفظ" };
  }

  function deleteVoucher(code) {
    code = String(code || "").toUpperCase();
    write(KEYS.vouchers, getVouchers().filter(function (v) { return v.code !== code; }));
    if (getAppliedCode() === code) setAppliedCode(null);
  }

  function getAppliedCode() { return read(KEYS.applied, null); }

  function setAppliedCode(code) {
    if (code) write(KEYS.applied, String(code).toUpperCase());
    else localStorage.removeItem(KEYS.applied);
  }

  // بيتحقق من الفاوتشر ويحسب الخصم (من غير ما يستهلكه)
  function validateVoucher(code, user, subtotal) {
    code = String(code || "").trim().toUpperCase();
    if (!code) return { ok: false, error: "اكتب كود الخصم" };
    var v = getVouchers().find(function (x) { return x.code === code; });
    if (!v || !v.active) return { ok: false, error: "الكود غلط أو مش شغال" };
    if (v.expiresAt && new Date(v.expiresAt + "T23:59:59") < new Date()) return { ok: false, error: "الكود ده منتهي" };
    if (v.maxUses && v.usedCount >= v.maxUses) return { ok: false, error: "الكود ده استُنفد" };
    if (v.minOrder && subtotal < v.minOrder) return { ok: false, error: "الحد الأدنى للطلب $" + v.minOrder.toFixed(2) };
    if (v.oneUsePerUser && user && v.usedBy.indexOf(user.id) !== -1) return { ok: false, error: "انت استخدمت الكود ده قبل كده" };

    var discount = v.type === "percent" ? round2(subtotal * v.value / 100) : Math.min(v.value, subtotal);
    return { ok: true, voucher: v, discount: round2(discount) };
  }

  /* ---------------------------- totals ---------------------------- */
  function computeTotals() {
    var items = getCartDetailed();
    var subtotal = round2(items.reduce(function (s, i) { return s + i.price * i.qty; }, 0));
    var user = currentUser();
    var voucher = null, discount = 0, voucherError = "";
    var code = getAppliedCode();

    if (code && items.length) {
      var r = validateVoucher(code, user, subtotal);
      if (r.ok) { voucher = r.voucher; discount = r.discount; }
      else { voucherError = r.error; setAppliedCode(null); } // الفاوتشر مبقاش صالح
    }

    var shipping = items.length ? SHIPPING : 0;
    return {
      items: items,
      itemCount: items.reduce(function (s, i) { return s + i.qty; }, 0),
      subtotal: subtotal,
      voucher: voucher,
      discount: discount,
      voucherError: voucherError,
      shipping: shipping,
      total: round2(Math.max(0, subtotal - discount + shipping))
    };
  }

  /* ---------------------------- orders ---------------------------- */
  function getOrders() { return read(KEYS.orders, []); }

  function getUserOrders(userId) {
    return getOrders().filter(function (o) { return o.userId === userId; });
  }

  function placeOrder(info) {
    var user = currentUser();
    if (!user) return { ok: false, error: "login" };

    var t = computeTotals();
    if (!t.items.length) return { ok: false, error: "الكارت فاضي" };

    // لو الفاوتشر اتطبق، نتأكد منه تاني وقت الشراء ونستهلكه
    var vouchers = getVouchers();
    var usedCode = "";
    if (t.voucher) {
      var re = validateVoucher(t.voucher.code, user, t.subtotal);
      if (!re.ok) return { ok: false, error: re.error };
      var idx = vouchers.findIndex(function (v) { return v.code === t.voucher.code; });
      vouchers[idx].usedCount += 1;
      if (vouchers[idx].usedBy.indexOf(user.id) === -1) vouchers[idx].usedBy.push(user.id);
      usedCode = t.voucher.code;
    }

    var orders = getOrders();
    var nextNum = orders.reduce(function (m, o) { return Math.max(m, o.num || 0); }, 1000) + 1;
    var order = {
      num: nextNum,
      id: "ORD-" + nextNum,
      userId: user.id,
      userName: user.name,
      userEmail: user.email,
      items: t.items.map(function (i) { return { bookId: i.id, title: i.title, price: i.price, qty: i.qty }; }),
      subtotal: t.subtotal,
      discount: t.discount,
      voucherCode: usedCode,
      shipping: t.shipping,
      total: t.total,
      name: info.name, phone: info.phone, address: info.address,
      payment: info.payment,
      status: "Pending",
      date: new Date().toISOString()
    };
    orders.push(order);

    if (!write(KEYS.orders, orders)) return { ok: false, error: "تعذر حفظ الطلب" };
    write(KEYS.vouchers, vouchers);
    clearCart();
    setAppliedCode(null);
    return { ok: true, order: order };
  }

  function updateOrderStatus(id, status) {
    var orders = getOrders();
    var o = orders.find(function (x) { return x.id === id; });
    if (o) { o.status = status; write(KEYS.orders, orders); }
  }

  /* ---------------------------- navbar (user site) ---------------------------- */
  function updateNav() {
    var user = currentUser();
    var loginLink = document.querySelector('.navbar a[href="login.html"]');
    var signupLink = document.querySelector('.navbar a[href="signup.html"]');
    if (!loginLink) return;
    if (user) {
      loginLink.textContent = "Logout (" + user.name.split(" ")[0] + ")";
      loginLink.href = "#";
      loginLink.addEventListener("click", function (e) {
        e.preventDefault();
        logout();
        location.href = "index.html";
      });
      if (signupLink && signupLink.parentElement) signupLink.parentElement.style.display = "none";
    }
  }

  ensureSeed();
  if (typeof document !== "undefined") {
    document.addEventListener("DOMContentLoaded", updateNav);
  }

  global.BookStore = {
    KEYS: KEYS, SHIPPING: SHIPPING,
    imageUrl: imageUrl, fileToDataUrl: fileToDataUrl,
    getBooks: getBooks, getBook: getBook, saveBook: saveBook, deleteBook: deleteBook,
    getUsers: getUsers, signup: signup, login: login, logout: logout, currentUser: currentUser,
    getCart: getCart, addToCart: addToCart, setQty: setQty, removeFromCart: removeFromCart,
    clearCart: clearCart, getCartDetailed: getCartDetailed,
    getVouchers: getVouchers, saveVoucher: saveVoucher, deleteVoucher: deleteVoucher,
    getAppliedCode: getAppliedCode, setAppliedCode: setAppliedCode, validateVoucher: validateVoucher,
    computeTotals: computeTotals,
    getOrders: getOrders, getUserOrders: getUserOrders, placeOrder: placeOrder, updateOrderStatus: updateOrderStatus
  };
})(window);
