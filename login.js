const loginForm = document.querySelector(".login-card");

if (BookStore.currentUser()) {
    location.href = "index.html";
}

loginForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const email = document.getElementById("login-email").value;
    const password = document.getElementById("login-password").value;
    const r = BookStore.login(email, password);
    if (!r.ok) return alert(r.error);

    const next = new URLSearchParams(location.search).get("next");
    // نسمح بصفحات داخل الموقع بس
    location.href = next && /^[\w-]+\.html$/.test(next) ? next : "index.html";
});
