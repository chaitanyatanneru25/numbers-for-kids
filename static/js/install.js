/**
 * Maths app - Title screen and installing
 */

(() => {
    const STARTED = 'mathsForKid.started'; // Reloading the page does not show the title again
    const title = document.getElementById('titleScreen');
    const installButtons = document.querySelectorAll('.install-btn');
    let offer = null;

    function start() {
        sessionStorage.setItem(STARTED, 'yes');
        title.classList.add('leaving');
        setTimeout(() => { title.hidden = true; }, 450);
        window.soundEngine.playStreak();
    }

    if (sessionStorage.getItem(STARTED)) {
        title.hidden = true;
    } else {
        document.getElementById('titlePlayBtn').addEventListener('click', start);
        document.getElementById('titlePlayBtn').focus();
    }

    // The browser says when the app can be installed. Until then the buttons stay hidden.
    window.addEventListener('beforeinstallprompt', (e) => {
        e.preventDefault();
        offer = e;
        installButtons.forEach(button => { button.hidden = false; });
    });
    installButtons.forEach(button => button.addEventListener('click', async () => {
        if (!offer) return;
        offer.prompt();
        await offer.userChoice;
        offer = null;
        installButtons.forEach(b => { b.hidden = true; });
    }));
    window.addEventListener('appinstalled', () => installButtons.forEach(b => { b.hidden = true; }));

    if ('serviceWorker' in navigator) {
        navigator.serviceWorker.register('sw.js').catch(err => console.error('Offline copy not saved:', err));
    }
})();
