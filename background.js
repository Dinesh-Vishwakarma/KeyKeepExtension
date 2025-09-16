// This script handles background tasks, such as listening for messages from content scripts and managing authentication state.

const keykeepUrl = "https://key-keep-secure-password-manager.vercel.app";

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.action === 'savePassword') {
        const { username, password, url } = request.data;

        // 1. Check if the user is logged in to the KeyKeep website.
        chrome.cookies.get({ url: keykeepUrl, name: 'token' }, (cookie) => {
            if (cookie && cookie.value) {
                // User is logged in.
                // Open a new tab to a special page on the website to handle saving.
                // We pass the credentials as URL parameters.
                console.log("User is logged in. Opening save page.");
                const saveUrl = new URL(`${keykeepUrl}/save-from-extension.html`);
                saveUrl.searchParams.append('username', username);
                saveUrl.searchParams.append('password', password);
                saveUrl.searchParams.append('url', url);

                chrome.tabs.create({ url: saveUrl.href });

            } else {
                // User is not logged in.
                // Store the credentials temporarily and open the login page.
                console.log("User is not logged in. Storing credentials and opening login page.");
                chrome.storage.local.set({ pendingCredential: { username, password, url } }, () => {
                    chrome.tabs.create({ url: `${keykeepUrl}/index.html` });
                });
            }
        });
        // Return true to indicate that we will send a response asynchronously.
        // This is not strictly necessary here since we don't use sendResponse, but it's good practice.
        return true;
    }
});
