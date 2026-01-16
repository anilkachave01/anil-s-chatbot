const socket = io();

// UI Elements
const loginScreen = document.getElementById('loginScreen');
const dashboardScreen = document.getElementById('dashboardScreen');

const qrImage = document.getElementById('qrImage');
const qrLoader = document.getElementById('qrLoader');
const loginStatusText = document.getElementById('loginStatusText');
const loginStatusDot = document.getElementById('loginStatusDot');

const logsContainer = document.getElementById('logsContainer');
const sendBtn = document.getElementById('sendBtn');
const targetNumber = document.getElementById('targetNumber');
const messageInput = document.getElementById('messageInput');

// View Switcher
function switchView(viewName) {
    const login = document.getElementById('login-screen');
    const dash = document.getElementById('dashboard-screen');

    if (viewName === 'login') {
        login.classList.add('active');
        dash.classList.remove('active');
    } else {
        login.classList.remove('active');
        dash.classList.add('active');
    }
}

// Helper: Add Message to Chat
function addMessage(text, type, sender = '') {
    const div = document.createElement('div');
    div.className = `msg-bubble ${type}`;

    // Remove "empty state" if exists
    const empty = logsContainer.querySelector('.empty-state');
    if (empty) empty.remove();

    if (sender) {
        div.innerHTML = `<span class="msg-meta">${sender}</span>${text}`;
    } else {
        div.innerText = text;
    }

    logsContainer.appendChild(div);
    logsContainer.scrollTop = logsContainer.scrollHeight;
}

function clearLogs() {
    logsContainer.innerHTML = '<div class="empty-state"><p>Console Cleared</p></div>';
}

// --- Socket Events ---

socket.on('connect', () => {
    console.log("Connected to server");
});

socket.on('qr', (qrString) => {
    // We are definitely disconnected if we get a QR
    switchView('login');

    // Generate QR Image on Client Side for speed
    QRCode.toDataURL(qrString, {
        width: 300,
        margin: 2,
        color: {
            dark: '#000000',
            light: '#ffffff'
        }
    }, function (err, url) {
        if (err) return console.error(err);
        qrImage.src = url;
        qrImage.style.display = 'block';
        qrLoader.style.display = 'none';
        loginStatusText.innerText = "Scan Code";
        loginStatusDot.style.backgroundColor = "var(--primary)";
    });
});

socket.on('connection.update', (status) => {
    if (status === 'open') {
        // Connected!
        switchView('dashboard');
        loginStatusText.innerText = "Connected";
        loginStatusDot.style.backgroundColor = "var(--success)";
    }
    else if (status === 'close') {
        // Disconnected
        switchView('login');
        loginStatusText.innerText = "Disconnected";
        loginStatusDot.style.backgroundColor = "var(--danger)";

        // Reset QR view
        qrImage.style.display = 'none';
        qrLoader.style.display = 'flex';
    }
    else if (status === 'connecting') {
        loginStatusText.innerText = "Connecting...";
        loginStatusDot.style.backgroundColor = "#fbbf24"; // yellow
    }
});

socket.on('new_message', (data) => {
    addMessage(data.text, 'incoming', data.from);
});

// --- Send Logic ---
function sendMessage() {
    const number = targetNumber.value.trim();
    const text = messageInput.value.trim();

    if (!number || !text) return; // Silent fail if empty

    addMessage(text, 'outgoing', `To: ${number}`);
    socket.emit('send_message', { number, text });
    messageInput.value = '';
}

sendBtn.addEventListener('click', sendMessage);

messageInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') sendMessage();
});
