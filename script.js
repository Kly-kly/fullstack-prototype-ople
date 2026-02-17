let currentUser = null;

window.db = {
    accounts: [],
    departments: [],
    employees: [],
    requests: []
};

const STORAGE_KEY = 'ipt_demo_v1';
const routes = {
    '/': 'home-page',
    '/login': 'login-page',
    '/register': 'register-page',
    '/verify-email': 'verify-email-page',
    '/profile': 'profile-page',
    '/my-requests': 'my-requests-page',
    '/employees': 'employees-page',
    '/accounts': 'accounts-page',
    '/departments': 'departments-page'
};

const protectedRoutes = ['/profile', '/my-requests', '/employees', '/accounts', '/departments'];
const adminRoutes = ['/employees', '/accounts', '/departments'];

document.addEventListener('DOMContentLoaded', function() {
    loadFromStorage();
    
    if (!window.location.hash || window.location.hash === '#') {
        window.location.hash = '#/';
    }
    
    checkExistingSession();
    handleRouting();
    window.addEventListener('hashchange', handleRouting);
    setupForms();
});

function loadFromStorage() {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
        try {
            window.db = JSON.parse(stored);
        } catch (e) {
            seedData();
        }
    } else {
        seedData();
    }
}

function seedData() {
    window.db = {
        accounts: [
            {
                id: 1,
                firstName: 'Admin',
                lastName: 'User',
                email: 'admin@example.com',
                password: 'Password123!',
                verified: true,
                role: 'admin'
            }
        ],
        departments: [
            { id: 1, name: 'Engineering', description: 'Engineering department' },
            { id: 2, name: 'HR', description: 'Human Resources department' }
        ],
        employees: [],
        requests: []
    };
    saveToStorage();
}

function saveToStorage() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(window.db));
}

function checkExistingSession() {
    const token = localStorage.getItem('auth_token');
    if (token) {
        const user = window.db.accounts.find(acc => acc.email === token);
        if (user) {
            setAuthState(true, user);
        } else {
            localStorage.removeItem('auth_token');
        }
    }
}

function setupForms() {
    const registerForm = document.getElementById('register-form');
    if (registerForm) {
        registerForm.addEventListener('submit', handleRegister);
    }
    
    const loginForm = document.getElementById('login-form');
    if (loginForm) {
        loginForm.addEventListener('submit', handleLogin);
    }
    
    const verifyBtn = document.getElementById('verify-email-btn');
    if (verifyBtn) {
        verifyBtn.addEventListener('click', handleVerification);
    }
    
    const logoutBtn = document.getElementById('logoutBtn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', handleLogout);
    }
}

function handleRegister(e) {
    e.preventDefault();
    
    const firstName = document.getElementById('reg-firstname').value;
    const lastName = document.getElementById('reg-lastname').value;
    const email = document.getElementById('reg-email').value;
    const password = document.getElementById('reg-password').value;
    const confirmPassword = document.getElementById('reg-confirm-password').value;
    
    if (password.length < 6) {
        showError('Password must be at least 6 characters');
        return;
    }
    
    if (password !== confirmPassword) {
        showError('Passwords do not match');
        return;
    }
    
    const existingUser = window.db.accounts.find(acc => acc.email === email);
    if (existingUser) {
        showError('Email already registered');
        return;
    }
    
    const newAccount = {
        id: window.db.accounts.length + 1,
        firstName,
        lastName,
        email,
        password,
        verified: false,
        role: 'user'
    };
    
    window.db.accounts.push(newAccount);
    saveToStorage();
    localStorage.setItem('unverified_email', email);
    showSuccess('Registration successful! Please verify your email.');
    navigateTo('/verify-email');
}

function handleVerification() {
    const email = localStorage.getItem('unverified_email');
    
    if (!email) {
        showError('No unverified email found');
        navigateTo('/register');
        return;
    }
    
    const account = window.db.accounts.find(acc => acc.email === email);
    
    if (account) {
        account.verified = true;
        saveToStorage();
        localStorage.removeItem('unverified_email');
        showSuccess('Email verified successfully! You can now login.');
        navigateTo('/login');
    } else {
        showError('Account not found');
    }
}

function handleLogin(e) {
    e.preventDefault();
    
    const email = document.getElementById('login-email').value;
    const password = document.getElementById('login-password').value;
    
    const account = window.db.accounts.find(acc => 
        acc.email === email && 
        acc.password === password && 
        acc.verified === true
    );
    
    if (account) {
        localStorage.setItem('auth_token', account.email);
        setAuthState(true, account);
        showSuccess('Login successful!');
        navigateTo('/profile');
    } else {
        showError('Invalid email/password or email not verified');
    }
}

function handleLogout(e) {
    e.preventDefault();
    localStorage.removeItem('auth_token');
    setAuthState(false);
    showSuccess('Logged out successfully');
    navigateTo('/');
}

function setAuthState(isAuth, user = null) {
    if (isAuth && user) {
        currentUser = user;
        let bodyClass = 'authenticated';
        
        if (user.role === 'admin') {
            bodyClass += ' is-admin';
        }
        
        document.body.className = bodyClass;
        updateUsernameDisplay(`${user.firstName} ${user.lastName}`);
    } else {
        currentUser = null;
        document.body.className = 'not-authenticated';
        updateUsernameDisplay('Username');
    }
}

function updateUsernameDisplay(username) {
    const userDropdown = document.getElementById('userDropdown');
    if (userDropdown) {
        userDropdown.textContent = username;
    }
}

function showError(message) {
    showToast(message, 'danger');
}

function showSuccess(message) {
    showToast(message, 'success');
}

function showToast(message, type) {
    let toastContainer = document.querySelector('.toast-container');
    if (!toastContainer) {
        toastContainer = document.createElement('div');
        toastContainer.className = 'toast-container position-fixed top-0 end-0 p-3';
        document.body.appendChild(toastContainer);
    }
    
    const toastId = 'toast-' + Date.now();
    const toastHtml = `
        <div id="${toastId}" class="toast align-items-center text-white bg-${type} border-0" role="alert">
            <div class="d-flex">
                <div class="toast-body">
                    ${message}
                </div>
                <button type="button" class="btn-close btn-close-white me-2 m-auto" data-bs-dismiss="toast"></button>
            </div>
        </div>
    `;
    
    toastContainer.insertAdjacentHTML('beforeend', toastHtml);
    
    const toastElement = document.getElementById(toastId);
    const toast = new bootstrap.Toast(toastElement, { autohide: true, delay: 3000 });
    toast.show();
    
    toastElement.addEventListener('hidden.bs.toast', function() {
        this.remove();
    });
}

function navigateTo(hash) {
    window.location.hash = hash;
}

function handleRouting() {
    let hash = window.location.hash.slice(1) || '/';
    if (hash === '') hash = '/';
    
    hideAllPages();
    
    let pageId = routes[hash];
    
    if (!pageId) {
        showNotFoundPage();
        return;
    }
    
    if (protectedRoutes.includes(hash) && !isAuthenticated()) {
        navigateTo('/login');
        return;
    }
    
    if (adminRoutes.includes(hash) && !isAdmin()) {
        navigateTo('/');
        return;
    }
    
    showPage(pageId);
    renderPageContent(hash);
}

function renderPageContent(hash) {
    switch(hash) {
        case '/verify-email':
            renderVerifyEmailPage();
            break;
        case '/profile':
            renderProfile();
            break;
    }
}

function renderVerifyEmailPage() {
    const email = localStorage.getItem('unverified_email');
    const emailDisplay = document.getElementById('verification-email');
    if (emailDisplay) {
        emailDisplay.textContent = email || 'No email found';
    }
}

function renderProfile() {
    if (!currentUser) return;
    
    const profilePage = document.getElementById('profile-page');
    if (!profilePage) return;
    
    profilePage.innerHTML = `
        <div class="row justify-content-center">
            <div class="col-md-8">
                <div class="card">
                    <div class="card-header bg-primary text-white">
                        <h4 class="mb-0">User Profile</h4>
                    </div>
                    <div class="card-body">
                        <div class="row mb-3">
                            <div class="col-sm-4 fw-bold">Full Name:</div>
                            <div class="col-sm-8">${currentUser.firstName} ${currentUser.lastName}</div>
                        </div>
                        <div class="row mb-3">
                            <div class="col-sm-4 fw-bold">Email:</div>
                            <div class="col-sm-8">${currentUser.email}</div>
                        </div>
                        <div class="row mb-3">
                            <div class="col-sm-4 fw-bold">Role:</div>
                            <div class="col-sm-8">
                                <span class="badge ${currentUser.role === 'admin' ? 'bg-danger' : 'bg-info'}">
                                    ${currentUser.role.toUpperCase()}
                                </span>
                            </div>
                        </div>
                        <div class="row mb-3">
                            <div class="col-sm-4 fw-bold">Verified:</div>
                            <div class="col-sm-8">
                                ${currentUser.verified ? 
                                    '<span class="text-success">✅ Verified</span>' : 
                                    '<span class="text-warning">⏳ Pending</span>'
                                }
                            </div>
                        </div>
                        <div class="d-grid gap-2 d-md-flex justify-content-md-end mt-4">
                            <button class="btn btn-primary" onclick="editProfile()">
                                <i class="bi bi-pencil"></i> Edit Profile
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    `;
}

function hideAllPages() {
    document.querySelectorAll('.page').forEach(page => {
        page.classList.remove('active');
    });
}

function showPage(pageId) {
    const page = document.getElementById(pageId);
    if (page) {
        page.classList.add('active');
    } else {
        showNotFoundPage();
    }
}

function showNotFoundPage() {
    const notFoundPage = document.getElementById('not-found-page');
    if (notFoundPage) {
        notFoundPage.classList.add('active');
    }
}

function isAuthenticated() {
    return document.body.classList.contains('authenticated');
}

function isAdmin() {
    return document.body.classList.contains('is-admin');
}

function editProfile() {
    alert('Edit Profile feature coming soon!');
}

window.testAdmin = function() {
    const admin = window.db.accounts.find(acc => acc.role === 'admin');
    if (admin) {
        setAuthState(true, admin);
        handleRouting();
    }
};

window.testUser = function() {
    let user = window.db.accounts.find(acc => acc.role === 'user' && acc.verified);
    if (!user) {
        user = {
            id: 999,
            firstName: 'Test',
            lastName: 'User',
            email: 'test@example.com',
            password: 'password',
            verified: true,
            role: 'user'
        };
        window.db.accounts.push(user);
        saveToStorage();
    }
    setAuthState(true, user);
    handleRouting();
};

window.testLogout = function() {
    setAuthState(false);
    navigateTo('/');
};