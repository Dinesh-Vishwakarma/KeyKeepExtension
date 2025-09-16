document.addEventListener('DOMContentLoaded', async () => {
    const mainContainer = document.getElementById('mainContainer');
    const passwordModal = document.getElementById('passwordModal');
    const modalOverlay = document.getElementById('modalOverlay');
    const token = localStorage.getItem('token');

    // --- Utility Functions (adapted from vault.js) ---

    function showToast(message, type = 'info') {
        const toastContainer = document.getElementById('toastContainer');
        if (!toastContainer) {
            console.warn('Toast container not found!');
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

    function openPasswordModal(message, callback) {
        passwordModal.innerHTML = `
            <h2>Password Required</h2>
            <p>${message}</p>
            <form id="passwordPromptForm">
                <div class="input-group">
                    <label for="modalPassword">Master Password:</label>
                    <input type="password" id="modalPassword" required autocomplete="current-password">
                </div>
                <div class="modal-actions">
                    <button type="submit" class="button primary">Submit</button>
                </div>
            </form>
        `;
        modalOverlay.classList.add('show');
        const form = passwordModal.querySelector('#passwordPromptForm');
        passwordModal.querySelector('#modalPassword').focus();

        form.onsubmit = (e) => {
            e.preventDefault();
            modalOverlay.classList.remove('show');
            callback(passwordModal.querySelector('#modalPassword').value);
        };
    }

    async function saveCredentials(masterPassword, { url, username, password }) {
        mainContainer.innerHTML = '<h1>Encrypting and saving...</h1>';

        const vaultData = {
            title: url, // Use the hostname as the title
            url: `https://${url}`,
            username: username,
            password: password,
            category: 'other',
            notes: 'Saved via KeyKeep Extension'
        };

        const requestBody = { password: masterPassword, vaultData };

        try {
            const response = await fetch('/api/vault/save', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify(requestBody)
            });

            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.error || 'Failed to save credential');
            }

            showToast('Credential saved successfully!', 'success');

            // Clear pending credential from storage if it exists
            if (chrome && chrome.storage) {
                chrome.storage.local.remove('pendingCredential', () => {
                    console.log('Pending credential cleared from storage.');
                });
            }

            setTimeout(() => {
                window.close();
            }, 2000);

        } catch (err) {
            mainContainer.innerHTML = `<h1>Error!</h1><p>${err.message}</p><p>You can close this tab.</p>`;
            showToast(`Error: ${err.message}`, 'error');
        }
    }

    // --- Main Logic ---

    if (!token) {
        mainContainer.innerHTML = '<h1>Error</h1><p>You are not logged in. Please log in to KeyKeep first.</p>';
        return;
    }

    const urlParams = new URLSearchParams(window.location.search);
    const username = urlParams.get('username');
    const password = urlParams.get('password');
    const url = urlParams.get('url');

    if (username && password && url) {
        // Case 1: Credentials passed directly in URL
        mainContainer.innerHTML = `
            <h1>Save to KeyKeep</h1>
            <p><strong>URL:</strong> ${url}</p>
            <p><strong>Username:</strong> ${username}</p>
            <p>Enter your master password to save this credential.</p>
        `;
        openPasswordModal('Enter your master password to encrypt and save this credential.', (masterPassword) => {
            if (masterPassword) {
                saveCredentials(masterPassword, { url, username, password });
            } else {
                mainContainer.innerHTML = '<h1>Save Canceled</h1><p>You can close this tab.</p>';
            }
        });
    } else if (chrome && chrome.storage) {
        // Case 2: Check for pending credentials from storage (after login)
        chrome.storage.local.get('pendingCredential', (result) => {
            const cred = result.pendingCredential;
            if (cred) {
                mainContainer.innerHTML = `
                    <h1>Save to KeyKeep</h1>
                    <p>Found a pending password to save for <strong>${cred.url}</strong>.</p>
                    <p>Enter your master password to continue.</p>
                `;
                openPasswordModal('Enter your master password to encrypt and save the pending credential.', (masterPassword) => {
                    if (masterPassword) {
                        saveCredentials(masterPassword, cred);
                    } else {
                         mainContainer.innerHTML = '<h1>Save Canceled</h1><p>You can close this tab.</p>';
                    }
                });
            } else {
                mainContainer.innerHTML = '<h1>Nothing to Save</h1><p>No pending credentials found. You can close this tab.</p>';
            }
        });
    } else {
        mainContainer.innerHTML = '<h1>Error</h1><p>No credentials provided. You can close this tab.</p>';
    }
});
