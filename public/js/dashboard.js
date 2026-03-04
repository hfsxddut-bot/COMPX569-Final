const editBtn = document.querySelector('#editBtn');
const editForm = document.querySelector('#editForm');
const accountForm = document.querySelector('#accountForm');
const deleteBtn = document.querySelector('#deleteAccount');
const form= document.querySelector("#newArticleForm");
const sortButtons = document.querySelectorAll('.sort-btn');
const saveEditBtn = document.querySelector('#saveEditBtn');
const cancelEditBtn = document.querySelector('#cancelEditBtn');
const myArticlesList = document.querySelector('#myArticlesList');
const allArticlesList = document.querySelector('#allArticlesList');
const editUsername = document.querySelector('#editusername');
const password = document.querySelector('.password');
const password2 = document.querySelector('.password2');
const passWordCheck = document.querySelector('.password_check');

// Quill for new article and edit article
const quill = new Quill('#editor-container', {
    theme: 'snow',
    modules: {
        toolbar: [
            [{ 'header': [1, 2, false] }],    
            ['bold', 'italic', 'underline'],  
            [{ 'list': 'ordered'}, { 'list': 'bullet' }], 
            ['clean']                          
        ]
    }
});

const quillEdit = new Quill('#edit-editor-container', {
    theme: 'snow',
    modules: {
        toolbar: [
            [{ 'header': [1, 2, false] }],
            ['bold', 'italic', 'underline'],
            [{ 'list': 'ordered'}, { 'list': 'bullet' }],
            ['clean']
        ]
    }
});

editUsername.addEventListener("input", async () => {
    const name = editUsername.value.trim();
        if (!name) {
            return;
        }

    try {
        const response = await fetch(`/check-username?username=${name}`);
        const data = await response.json();

        if (data.exists) {  
            document.querySelector('.username_check').textContent = "Username is already taken";
            document.querySelector('.username_check').style.color = "red";
        }else {
            document.querySelector('.username_check').textContent = "Username is available";
            document.querySelector('.username_check').style.color = "green";
        }
    }catch (error) {
        console.error("Error checking username availability:", error);
    }
});

password2.addEventListener("input", () => {
    if (password.value !== password2.value) {
        passWordCheck.textContent = "Passwords do not match";
        passWordCheck.style.color = "red";
    }else {
        passWordCheck.textContent = "Passwords match";
        passWordCheck.style.color = "green";
    }
});

// save current editing article id and images to delete
let currentEditingId = null;
let imagesToDelete = [];  

sortButtons.forEach(button => {
    button.addEventListener('click', () => {
            const sortBy = button.dataset.sort;    // 'title' or 'date'or 'author'
            const targetId = button.dataset.container; // myArticlesList or allArticlesList
            const container = document.querySelector(`#${targetId}`);
            
            // get all article cards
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

            // clear and re-append sorted cards in required order
            container.innerHTML = '';
            cards.forEach(card => container.appendChild(card));
    });
});


editBtn.addEventListener('click', () => {
    editForm.style.display = editForm.style.display === 'none' ? 'block' : 'none';
});

accountForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    //a smaller container special for text
    const formData = Object.fromEntries(new FormData(accountForm));

    try {
        const res = await fetch('/edit', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(formData)
        });

        const data = await res.json(); 

        if (data.success) {
            alert('Account updated!');
            window.location.reload(); 
        } else {
            alert(data.message || 'Update failed');
        }
    } catch (err) {
        console.error(err);
        alert('Error updating account');
    }
});

// delete account
deleteBtn.addEventListener('click', async () => {
    if (!confirm("Are you sure you want to delete your account?")){
         return;
    }

    try {
        const res = await fetch('/delete', { method: 'POST' });
        if (res.ok) {
            window.location.href = '/';
        }
    } catch (err) {
        console.error(err);
        alert('Error deleting account');
    }

});

form.addEventListener("submit", async (e) => {
    e.preventDefault();

    document.querySelector("#quillContent").value = quill.root.innerHTML;

    // 2. a big container for pic and text
    const formData = new FormData(form);

    try {
        const res = await fetch("/articles", {
            method: "POST",
            body: formData 
        });

        const data = await res.json();
        if (data.success) {
            alert("Article published！");
            location.reload();
        } else {
            alert("err: " + data.message);
        }
    } catch (err) {
        console.error("err", err);
    }
});

// Handle myarticles list (edit, delete)
myArticlesList.addEventListener("click", async (e) => {
    // 1.delete article
    if (e.target.classList.contains("deleteArticleBtn")) {
        const articleId = e.target.dataset.id;
        if (!confirm("Confirm delete?")) return;
        const res = await fetch(`/delete-article/${articleId}`, { method: "POST" });
        const data = await res.json();
        if (data.success) location.reload();
    }

    // 2. edit
    if (e.target.classList.contains("editArticleBtn")) {
        currentEditingId = e.target.dataset.id;//target article id (this id)
        const card = e.target.closest('.article-card');
        
        // title and content
        const title = card.getAttribute('data-title');
        const contentHtml = card.querySelector('.article-content').innerHTML;

        // fill the quill with content 
        document.querySelector('#editArticleTitleInput').value = title;
        quillEdit.clipboard.dangerouslyPasteHTML(contentHtml);

        // process pics
        const previewContainer = document.querySelector('#current-images-preview');
        if (previewContainer) {
            previewContainer.innerHTML = '';
            imagesToDelete = []; 
            
            const images = card.querySelectorAll('.image-gallery img');
            //add pics to tthe pics waiting to be deleted and show them
            images.forEach(img => {
                const imgName = img.src.split('/').pop();//get file name in the last
                const wrapper = document.createElement('div');
                wrapper.className = 'edit-img-wrapper';
                wrapper.style.cssText = "position: relative; cursor: pointer; display: inline-block; margin: 5px;";
                wrapper.innerHTML = `
                    <img src="${img.src}" width="80" style="border: 1px solid #ddd;">
                    <div class="remove-overlay" data-name="${imgName}" style="position: absolute; top:0; left:0; width:100%; height:100%; background: rgba(255,0,0,0.5); display:none; color:white; text-align:center; line-height:80px;">Delete</div>
                `;
                
                // delete or cancel
                wrapper.onclick = () => {
                    const overlay = wrapper.querySelector('.remove-overlay');
                    if (overlay.style.display === 'none') {
                        overlay.style.display = 'block';
                        imagesToDelete.push(imgName);
                    } else {
                        overlay.style.display = 'none';
                        imagesToDelete = imagesToDelete.filter(name => name !== imgName);
                    }
                };
                previewContainer.appendChild(wrapper);
            });
        }

        document.querySelector('#editArticleModal').style.display = 'block';//wait until everything is ok then open
    }
});
// Handle myarticles list only for likes
document.addEventListener('click', async (e) => {
    const btn = e.target.closest('.like-btn');
    if (!btn) return;

    const articleId = btn.dataset.id;
    const res = await fetch('/toggle-like', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ articleId })
    });

    const data = await res.json();
    if (data.success) {

        btn.querySelector('.like-count').innerText = data.total;

        btn.classList.toggle('liked-active', data.liked);
    }
});

//save edited article
saveEditBtn.addEventListener("click", async (e) => {
    const updatedTitle = document.querySelector('#editArticleTitleInput').value;
    const updatedContent = quillEdit.root.innerHTML;

    //in case of <p><br></p> of quill itself
    if (!updatedTitle || updatedContent === '<p><br></p>') {
        return alert("Title and content cannot be empty");
    }

    // use format (for it is different from "form" submit)
    const formData = new FormData();
    formData.append('title', updatedTitle);
    formData.append('content', updatedContent);
    formData.append('imagesToDelete', JSON.stringify(imagesToDelete));

    // add new pic
    const fileInput = document.querySelector('#editImageInput');
    if (fileInput && fileInput.files.length > 0) {
        for (let i = 0; i < fileInput.files.length; i++) {
            formData.append('image', fileInput.files[i]);
        }
    }


    //send data
    try {
        const res = await fetch(`/edit-article/${currentEditingId}`, {
            method: 'POST',
            body: formData 
        });

        const result = await res.json();
        if (result.success) {
            alert("Succeeded!");
            location.reload();
        } else {
            alert("Error: " + result.message);
        }
    } catch (err) {
        console.error("Save error:", err);
    }
});


cancelEditBtn.onclick = () => {

    document.querySelector('#editArticleModal').style.display = 'none';
};



allArticlesList.addEventListener('click', async (e) => {
    // for main comment window
    const toggleBtn = e.target.closest('.toggle-comments-btn');
    if (toggleBtn) {
        const articleId = toggleBtn.dataset.id;
        const container = document.querySelector(`#comment-container-${articleId}`);
        if (container) {
            container.style.display = (container.style.display === 'none' || container.style.display === '') ? 'block' : 'none';
        }
    }

    // main comment lv.0 send
    if (e.target.classList.contains('post-comment-btn')) {
        const articleId = e.target.dataset.id;
        const input = document.querySelector(`#comment-input-${articleId}`);
        const content = input.value.trim();
        if (!content) {
            return alert("Content cannot be empty!");
        }

        const res = await fetch(`/articles/${articleId}/comments`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ content: content, parentId: null })
        });
        if ((await res.json()).success){
             location.reload();
        }
    }

    // for follow-ups window
    if (e.target.classList.contains('show-reply-btn')) {
        const commentId = e.target.dataset.commentId;
        const replyBox = document.querySelector(`#reply-box-${commentId}`);
        if (replyBox) {
            replyBox.style.display = (replyBox.style.display === 'none') ? 'block' : 'none';
        }
    }

    // follow-ups lv.n send
    if (e.target.classList.contains('send-reply-btn')) {
        //get parent and its  articleId and parentId
        const btn = e.target;
        const articleId = btn.dataset.articleId;
        const parentId = btn.dataset.parentId;
        
        //catch the follow-up corresponding to the main comment
        const input = document.querySelector(`#reply-input-${parentId}`);
        const content = input ? input.value.trim() : "";

        if (!content) {
            return alert("The comment cannot be empty！");
        }

        try {
            const res = await fetch(`/articles/${articleId}/comments`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ 
                    content: content, 
                    parentId: parentId 
                })
            });

            const data = await res.json();
            if (data.success) {
                location.reload(); 
            } else {
                alert("Error：" + data.message);
            }
        } catch (err) {
            console.error("Fetch error:", err);
        }
    }


    if (e.target.classList.contains('delete-comment-btn')) {
        const commentId = e.target.dataset.commentId;
        if (!confirm("Are you sure to delete this comment?")) return;

        const res = await fetch(`/comments/${commentId}`, { method: 'DELETE' });
        if ((await res.json()).success) location.reload();
    }
});
