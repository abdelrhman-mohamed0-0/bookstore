const signupForm = document.querySelector(".login-card");

signupForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const name = document.getElementById("signup-name").value;
    const email = document.getElementById("signup-email").value;
    const password = document.getElementById("signup-password").value;
    const confirm = document.getElementById("signup-confirm-password").value;

    if (password !== confirm) return alert("Passwords do not match");

    const r = BookStore.signup(name, email, password);
    if (!r.ok) return alert(r.error);

    alert("Account created. Welcome, " + r.user.name + "!");
    location.href = "index.html";
});
