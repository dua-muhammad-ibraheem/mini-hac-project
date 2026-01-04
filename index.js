import supabase from './config.js';

// elements selection
const signupForm = document.querySelector('.signup-box');
const loginForm = document.querySelector('.signin-box');
const toggleCheckbox = document.getElementById('reg-toggle');

// bootstrap modal instance
const authModal = new bootstrap.Modal(document.getElementById('authModal'));

// helper function to show modal instead of alert
function showAlert(title, message) {
    document.getElementById('modalTitle').innerText = title;
    document.getElementById('modalMsg').innerText = message;
    authModal.show();
}

// --sign up ---
if (signupForm) {
    signupForm.addEventListener('submit', async function(e) {
        e.preventDefault();
        
        const btn = signupForm.querySelector('.main-btn');
        const name = document.getElementById('signup-name').value;
        const email = document.getElementById('signup-email').value;
        const pass = document.getElementById('signup-pass').value;

        if (pass.length < 6) {
            showAlert("Security Alert", "Password must be at least 6 characters long!");
            return;
        }

        btn.innerText = "Processing...";
        btn.disabled = true;

        const { data, error } = await supabase.auth.signUp({
            email: email,
            password: pass,
            options: { data: { full_name: name } }
        });

        if (error) {
            showAlert("Signup Error", error.message);
            btn.innerText = "REGISTER";
            btn.disabled = false;
        } else {
            showAlert("Success!", "Account created successfully! Please login now.");
            signupForm.reset();

            if (toggleCheckbox) toggleCheckbox.checked = true; 
            
            btn.innerText = "REGISTER";
            btn.disabled = false;
        }
    });
}

// --- login  ---
if (loginForm) {
    loginForm.addEventListener('submit', async function(e) {
        e.preventDefault();

        const btn = loginForm.querySelector('.main-btn');
        const email = document.getElementById('login-email').value;
        const pass = document.getElementById('login-pass').value;

        btn.innerText = "Authenticating...";
        btn.disabled = true;

        const { data, error } = await supabase.auth.signInWithPassword({
            email: email,
            password: pass
        });

        if (error) {
            showAlert("Login Failed", error.message);
            btn.innerText = "LOGIN NOW";
            btn.disabled = false;
        } else {
            showAlert("Welcome!", "Login successful! Taking you to the main page...");
            
           
            setTimeout(() => {
                window.location.href = "main.html";
            }, 2000);
        }
    });
}