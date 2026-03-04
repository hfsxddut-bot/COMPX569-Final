document.addEventListener("DOMContentLoaded", () => {
const username = document.querySelector('#username');
const password = document.querySelector('#password');
const loginBtn = document.querySelector('#loginBtn');

loginBtn.addEventListener("click", async (e) => {
    e.preventDefault()
    const name = username.value.trim();
    const pass = password.value.trim();

    if (!name || !pass) {
        alert("Please enter both username and password.");
        return;
    }

    try {
        const response = await fetch('/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username: name, password: pass })
        });

        const data = await response.json();
        console.log("Login response:", data);

        if (data.success) {
            console.log("Login successful");
            window.location.href = "/dashboard";
        } else {
            alert(data.message);
        }
    } catch (error) {
        console.error("Error checking username availability:", error);
        alert("An error occurred. Please try again.");
    }  
});
});