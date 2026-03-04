const username = document.querySelector('#username');
const password = document.querySelector('#password');
const password2 = document.querySelector('#password2');
const passWordCheck = document.querySelector('#passWordCheck');
const usernameCheck = document.querySelector('#usernameCheck');
const container = document.querySelector('#allArticlesList');
const sortButtons = document.querySelectorAll('.sort-btn');


username.addEventListener("input", async () => {
    const name = username.value.trim();
    if (!name) {
        return;
    }
    try {
        const response = await fetch(`/check-username?username=${name}`);
        const data = await response.json();

        if (data.exists) {  
            usernameCheck.textContent = "Username is already taken";
            usernameCheck.classList.add("checkFailed")
            usernameCheck.classList.remove("checkSucceeded")
        } else {
            usernameCheck.textContent = "Username is available";
            usernameCheck.classList.add("checkSucceeded")
            usernameCheck.classList.remove("checkFailed")
        }
    } catch (error) {
        console.error("Error checking username availability:", error);
    }
});

sortButtons.forEach(button => {
    button.addEventListener('click', () => {
        const sortBy = button.dataset.sort;      
        const targetId = button.dataset.container; 
        
        const container = document.querySelector(`#${targetId}`);
        
        if (!container) return;

        const cards = Array.from(container.querySelectorAll('.article-card'));

        if (cards.length === 0) return;

        cards.sort((a, b) => {
            let valA = (a.dataset[sortBy] || "").toLowerCase();
            let valB = (b.dataset[sortBy] || "").toLowerCase();

            if (sortBy === 'date') {
                return new Date(valB) - new Date(valA); 
            }
            return valA.localeCompare(valB); 
        });

        
        container.innerHTML = '';
        cards.forEach(card => container.appendChild(card));
    });
});

password2.addEventListener("input", () => {
    if (password.value !== password2.value) {
        passWordCheck.textContent = "Passwords do not match";
        passWordCheck.classList.add("checkFailed")
        passWordCheck.classList.remove("checkSucceeded")
    }else {
        passWordCheck.textContent = "Passwords match";
        passWordCheck.classList.add("checkSucceeded")
        passWordCheck.classList.remove("checkFailed")
    }
});
