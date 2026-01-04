import supabase from "./config.js";

// --- 0. FILE SETTINGS ---
const authPage = 'login.html'; 

// Elements
const modal = document.getElementById('post-modal-overlay');
const openBtn = document.getElementById('open-modal-btn');
const closeBtn = document.getElementById('close-modal');
const publishBtn = document.getElementById('publish-btn');
const postsContainer = document.getElementById('posts-container');

// --- A. MODAL LOGIC ---
if(openBtn) openBtn.onclick = () => { modal.style.display = 'flex'; };
if(closeBtn) closeBtn.onclick = () => { modal.style.display = 'none'; };
window.onclick = (e) => { if (e.target === modal) modal.style.display = 'none'; };

// --- B. AUTH & INITIALIZE ---
async function init() {
    const { data: { user } } = await supabase.auth.getUser();
    
    if (user) {
        const userEmail = document.getElementById('nav-user-email');
        const userAvatar = document.getElementById('nav-avatar');
        const welcomeMsg = document.getElementById('welcome-msg');

        if(userEmail) userEmail.innerText = user.email;
        if(userAvatar) userAvatar.innerText = user.email[0].toUpperCase();
        if(welcomeMsg) welcomeMsg.innerText = `Welcome back, ${user.email.split('@')[0]}!`;
        
        fetchPosts(user.id);
    } else {
        window.location.replace(authPage); 
    }
}

// --- C. FETCH POSTS ---
async function fetchPosts(currentUserId) {
    const { data: posts, error } = await supabase
        .from('post-application')
        .select('*')
        .order('created_at', { ascending: false });

    if (error) return console.error(error);

    postsContainer.innerHTML = '';
    posts.forEach(post => {
        const isOwner = post.user_id === currentUserId; 
        const postDate = new Date(post.created_at).toLocaleString('en-GB', {
            day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit'
        });
        
        const safeContent = post.content.replace(/'/g, "\\'").replace(/"/g, '&quot;');

        postsContainer.innerHTML += `
            <div class="post-card">
                <img src="${post['image-url']}" alt="Post" onclick="viewPost('${post.title}', '${safeContent}', '${post['image-url']}')" style="cursor:pointer;">
                <div class="post-content">
                    <div>
                        <span class="post-date" style="color: #2E0D14; font-weight: 700;"><i class="far fa-clock"></i> ${postDate}</span>
                        <h3>${post.title}</h3>
                        <p>${post.content}</p>
                    </div>
                    
                    <div class="post-actions">
                        <button onclick="viewPost('${post.title}', '${safeContent}', '${post['image-url']}')" class="btn-action btn-view">
                            View Details
                        </button>
                        
                        ${isOwner ? `
                            <button onclick="editPost(${post.id}, '${post.title}', '${safeContent}')" class="btn-action">Edit</button>
                            <button onclick="deletePost(${post.id})" class="btn-action btn-delete">Delete</button>
                        ` : ''}
                    </div>
                </div>
            </div>
        `;
    });
}

// --- D. VIEW DETAILS (Wide Layout Fix) ---
window.viewPost = (title, content, url) => {
    Swal.fire({
        title: `<h2 style="color: #2E0D14; font-weight: 800; font-family: 'Plus Jakarta Sans';">${title}</h2>`,
        html: `
            <div style="text-align: left; margin-top: 15px; border-top: 1px solid #eee; padding-top: 20px;">
                <p style="color: #444; font-size: 1.15rem; line-height: 1.8; font-family: 'Plus Jakarta Sans';">
                    ${content}
                </p>
            </div>
        `,
        imageUrl: url,
        imageWidth: '100%',
        imageHeight: '350px', 
        imageAlt: 'Post Image',
        width: '950px', 
        padding: '2rem',
        background: '#fff',
        confirmButtonColor: '#2E0D14',
        confirmButtonText: 'Back to Dashboard',
        showCloseButton: true,
        customClass: {
            image: 'wide-modal-img'
        },
        showClass: {
            popup: 'animate__animated animate__fadeIn'
        }
    });
};

// --- E. CREATE POST ---
if(publishBtn) {
    publishBtn.onclick = async () => {
        const title = document.getElementById('post-title').value;
        const content = document.getElementById('post-content').value;
        const imageFile = document.getElementById('post-image').files[0];

        if (!title || !imageFile || !content) {
            return Swal.fire({ icon: 'error', title: 'Fields Missing', text: 'Please fill everything!', confirmButtonColor: '#2E0D14' });
        }

        publishBtn.innerText = "Publishing...";
        publishBtn.disabled = true;

        try {
            const { data: { user } } = await supabase.auth.getUser();
            const fileName = `${Date.now()}_${imageFile.name}`;
            
            const { error: storageError } = await supabase.storage.from('image-bucket').upload(fileName, imageFile);
            if (storageError) throw storageError;

            const { data: urlData } = supabase.storage.from('image-bucket').getPublicUrl(fileName);
            
            const { error: dbError } = await supabase.from('post-application').insert([{ 
                title, content, 'image-url': urlData.publicUrl, user_id: user.id 
            }]);

            if (dbError) throw dbError;

            Swal.fire({ icon: 'success', title: 'Published!', confirmButtonColor: '#2E0D14' }).then(() => location.reload());
        } catch (err) {
            Swal.fire({ icon: 'error', title: 'Error', text: err.message });
        } finally {
            publishBtn.innerText = "Publish Post";
            publishBtn.disabled = false;
        }
    };
}

// --- F. DELETE & EDIT ---
window.deletePost = async (id) => {
    const result = await Swal.fire({
        title: 'Delete this post?',
        icon: 'warning',
        showCancelButton: true,
        confirmButtonColor: '#d33',
        cancelButtonColor: '#2E0D14',
        confirmButtonText: 'Yes, Delete'
    });

    if (result.isConfirmed) {
        await supabase.from('post-application').delete().eq('id', id);
        location.reload();
    }
};

window.editPost = async (id, oldTitle, oldContent) => {
    const { value: formValues } = await Swal.fire({
        title: 'Edit Post',
        html: `<input id="swal-input1" class="swal2-input" value="${oldTitle}"><textarea id="swal-input2" class="swal2-textarea" style="height:150px;">${oldContent}</textarea>`,
        confirmButtonColor: '#2E0D14',
        showCancelButton: true,
        preConfirm: () => [document.getElementById('swal-input1').value, document.getElementById('swal-input2').value]
    });

    if (formValues) {
        await supabase.from('post-application').update({ title: formValues[0], content: formValues[1] }).eq('id', id);
        location.reload();
    }
};

// --- G. LOGOUT LOGIC ---
const logoutBtn = document.getElementById('logout-btn');

if (logoutBtn) {
    logoutBtn.onclick = async (e) => {
        e.preventDefault(); 
        try {
            const { error } = await supabase.auth.signOut();
            if (error) throw error;
            
           
            window.location.replace('index.html'); 
        } catch (err) {
            console.error("Logout error:", err.message);
           
            window.location.replace('index.html');
        }
    };
} else {
    console.log("Logout button not found on this page");
}

init();