// This script is injected into web pages to detect password forms and display a save prompt.

document.addEventListener('submit', (event) => {
    const form = event.target;
    const passwordInput = form.querySelector('input[type="password"]');

    if (passwordInput) {
        // Found a form with a password field.
        const password = passwordInput.value;

        // Try to find the username/email field.
        let usernameInput = form.querySelector('input[type="email"]');
        if (!usernameInput) {
            usernameInput = form.querySelector('input[type="text"][name*="user"], input[type="text"][name*="email"], input[type="text"][id*="user"], input[type="text"][id*="email"]');
        }

        // A fallback to the first text input if no specific username field is found
        if (!usernameInput) {
            usernameInput = form.querySelector('input[type="text"]');
        }

        if (usernameInput && password) {
            const username = usernameInput.value;
            const url = window.location.hostname;

            // Prevent the prompt from showing if fields are empty
            if (username.trim() === '' || password.trim() === '') {
                return;
            }

            // Create and show the save prompt
            showSavePrompt(username, password, url);
        }
    }
});

function showSavePrompt(username, password, url) {
    // Remove any existing prompt
    const existingPrompt = document.getElementById('keykeep-save-prompt');
    if (existingPrompt) {
        existingPrompt.remove();
    }

    // Create the prompt element
    const prompt = document.createElement('div');
    prompt.id = 'keykeep-save-prompt';
    prompt.style.position = 'fixed';
    prompt.style.top = '20px';
    prompt.style.right = '20px';
    prompt.style.padding = '20px';
    prompt.style.backgroundColor = '#f9f9f9';
    prompt.style.border = '1px solid #ccc';
    prompt.style.borderRadius = '8px';
    prompt.style.zIndex = '999999';
    prompt.style.boxShadow = '0 4px 8px rgba(0,0,0,0.1)';
    prompt.style.fontFamily = 'Arial, sans-serif';
    prompt.style.fontSize = '14px';

    prompt.innerHTML = `
        <div style="font-weight: bold; margin-bottom: 10px;">Save this password in KeyKeep?</div>
        <div><strong>URL:</strong> ${url}</div>
        <div><strong>Username:</strong> ${username}</div>
        <div style="margin-top: 15px; text-align: right;">
            <button id="keykeep-save-btn" style="padding: 8px 12px; border: none; background-color: #4CAF50; color: white; border-radius: 4px; cursor: pointer; margin-left: 10px;">Save</button>
            <button id="keykeep-notnow-btn" style="padding: 8px 12px; border: none; background-color: #f44336; color: white; border-radius: 4px; cursor: pointer;">Not Now</button>
        </div>
    `;

    document.body.appendChild(prompt);

    // Add event listeners for the buttons
    document.getElementById('keykeep-save-btn').addEventListener('click', () => {
        chrome.runtime.sendMessage({
            action: 'savePassword',
            data: { username, password, url }
        });
        prompt.remove();
    });

    document.getElementById('keykeep-notnow-btn').addEventListener('click', () => {
        prompt.remove();
    });
}
