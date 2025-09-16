// js/auth.js - MODIFIED FOR KEYKEEP EXTENSION INTEGRATION

document.addEventListener('DOMContentLoaded', () => {
    const loginForm = document.getElementById('loginForm');
    const registerForm = document.getElementById('registerForm');
    const API_BASE_URL = '/api/auth';

    // --- Toast Notification ---
    function showToast(message, type = 'info') {
        const toastContainer = document.getElementById('toastContainer');
        if (!toastContainer) {
            console.warn('Toast container not found! Using alert as fallback.');
            alert(message);
            return;
        }
        const toast = document.createElement('div');
        toast.className = `toast toast-${type}`;
        toast.textContent = message;
        toastContainer.appendChild(toast);
        setTimeout(() => {
            toast.classList.add('show');
            setTimeout(() => {
                toast.classList.remove('show');
                setTimeout(() => toast.remove(), 500);
            }, 5000);
        }, 100);
    }

    // --- LOGIN PAGE LOGIC ---
    if (loginForm) {
        const urlParams = new URLSearchParams(window.location.search);
        const email = urlParams.get('email');
        const registered = urlParams.get('registered');

        if (registered === 'true') {
            showToast('Registration successful! Please sign in.', 'success');
        }
        if (email) {
            document.getElementById('email').value = decodeURIComponent(email);
            document.getElementById('password').focus();
        }

        loginForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const email = document.getElementById('email').value;
            const password = document.getElementById('password').value;
            const errorContainer = document.getElementById('loginError');
            errorContainer.textContent = '';

            try {
                const response = await fetch(`${API_BASE_URL}/login`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ email, password }),
                });

                const data = await response.json();

                if (response.ok) {
                    localStorage.setItem('token', data.token);

                    // EXTENSION INTEGRATION: Check for pending credentials
                    if (window.chrome && chrome.storage && chrome.storage.local) {
                        chrome.storage.local.get('pendingCredential', (result) => {
                            if (result.pendingCredential) {
                                // If pending credential exists, redirect to the special save page
                                window.location.href = 'save-from-extension.html';
                            } else {
                                // Otherwise, proceed with the normal redirect
                                if (data.profileInitialized) {
                                    window.location.href = 'vault.html';
                                } else {
                                    window.location.href = 'Profile.html';
                                }
                            }
                        });
                    } else {
                        // Fallback for browsers without extension support
                        if (data.profileInitialized) {
                            window.location.href = 'vault.html';
                        } else {
                            window.location.href = 'Profile.html';
                        }
                    }
                } else {
                    errorContainer.textContent = data.msg || 'Login failed. Please try again.';
                }
            } catch (error) {
                errorContainer.textContent = 'Network error. Please check your connection.';
            }
        });
    }

    // --- REGISTER PAGE LOGIC ---
    if (registerForm) {
        registerForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const email = document.getElementById('registerEmail').value;
            const password = document.getElementById('registerPassword').value;
            const confirmPassword = document.getElementById('confirmPassword').value;
            const errorContainer = document.getElementById('registerError');
            errorContainer.textContent = '';

            if (password !== confirmPassword) {
                errorContainer.textContent = 'Passwords do not match.';
                return;
            }
            if (password.length < 8) {
                errorContainer.textContent = 'Password must be at least 8 characters long.';
                return;
            }

            try {
                const response = await fetch(`${API_BASE_URL}/register`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ email, password }),
                });

                const data = await response.json();

                if (response.ok) {
                    window.location.href = `index.html?registered=true&email=${encodeURIComponent(email)}`;
                } else {
                    errorContainer.textContent = data.msg || 'Registration failed. Please try again.';
                }
            } catch (error) {
                errorContainer.textContent = 'Network error. Please check your connection.';
            }
        });
    }
});
