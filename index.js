import supabase from './config.js';

// Elements Selection
const signupForm = document.querySelector('.signup-box');
const loginForm = document.querySelector('.signin-box');
const toggleCheckbox = document.getElementById('reg-toggle');

// Bootstrap Modal Instance
const authModal = new bootstrap.Modal(document.getElementById('authModal'));

// Helper function to show Modal instead of Alert
function showAlert(title, message) {
    document.getElementById('modalTitle').innerText = title;
    document.getElementById('modalMsg').innerText = message;
    authModal.show();
}

// --- 1. SIGN UP LOGIC ---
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
            
            // Switch to Login after closing modal (optional) or immediately
            if (toggleCheckbox) toggleCheckbox.checked = true; 
            
            btn.innerText = "REGISTER";
            btn.disabled = false;
        }
    });
}

// --- 2. LOGIN LOGIC ---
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
            
            // Wait 2 seconds so user can see the success modal
            setTimeout(() => {
                window.location.href = "main.html";
            }, 2000);
        }
    });
}