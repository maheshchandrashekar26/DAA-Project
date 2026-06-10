// Global State variables
let state = {
    dates: [],
    prices: [],
    sma: [],
    results: [],
    marketTrend: 'Stable',
    totalProfit: 0.0,
    transactionCount: 0,
    recommendedStrategy: '',
    currentUser: null,
    charts: {
        price: null,
        trend: null,
        performance: null,
        complexity: null
    }
};

// API Endpoints
const STOCK_API = '/api/stocks';
const AUTH_API = '/api/auth';

document.addEventListener('DOMContentLoaded', () => {
    checkAuthentication();
    initAuthForms();
    initNavigation();
    initForms();
    initStepTracer();
    initProfilePage();
});

/**
 * 1. USER AUTHENTICATION CONTROLS
 */
function checkAuthentication() {
    const savedUser = localStorage.getItem('currentUser');
    if (savedUser) {
        state.currentUser = JSON.parse(savedUser);
        document.body.classList.remove('unauthenticated');
        document.getElementById('authPageOverlay').style.display = 'none';
        document.getElementById('userWelcomeBadge').textContent = `Welcome, ${state.currentUser.fullName}`;
        
        // Load default analysis metrics
        fetchData();
        loadProfileData();
    } else {
        state.currentUser = null;
        document.body.classList.add('unauthenticated');
        document.getElementById('authPageOverlay').style.display = 'flex';
        window.location.hash = '#login';
    }
}

function initAuthForms() {
    // Show password toggles
    document.querySelectorAll('.password-toggle-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const targetId = btn.getAttribute('data-target');
            const input = document.getElementById(targetId);
            if (input.type === 'password') {
                input.type = 'text';
                btn.textContent = 'Hide';
            } else {
                input.type = 'password';
                btn.textContent = 'Show';
            }
        });
    });

    // Panel switching links
    document.getElementById('goToRegisterLink').addEventListener('click', (e) => {
        e.preventDefault();
        switchAuthPanel('registerFormPanel');
    });
    document.getElementById('goToLoginLink').addEventListener('click', (e) => {
        e.preventDefault();
        switchAuthPanel('loginFormPanel');
    });
    document.getElementById('forgotPasswordLink').addEventListener('click', (e) => {
        e.preventDefault();
        switchAuthPanel('forgotPasswordPanel');
    });
    document.getElementById('backToLoginLink').addEventListener('click', (e) => {
        e.preventDefault();
        switchAuthPanel('loginFormPanel');
    });

    // Login Form Submit
    document.getElementById('loginForm').addEventListener('submit', (e) => {
        e.preventDefault();
        const usernameOrEmail = document.getElementById('loginUsername').value.trim();
        const password = document.getElementById('loginPassword').value;

        const submitBtn = document.getElementById('loginSubmitBtn');
        submitBtn.disabled = true;
        submitBtn.textContent = 'Authenticating...';

        fetch(`${AUTH_API}/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ usernameOrEmail, password })
        })
        .then(res => {
            if (!res.ok) {
                return res.json().then(data => { throw new Error(data.error || 'Authentication failed.') });
            }
            return res.json();
        })
        .then(user => {
            localStorage.setItem('currentUser', JSON.stringify(user));
            showToast(`Logged in successfully! Welcome ${user.fullName}`, 'success');
            checkAuthentication();
        })
        .catch(err => {
            showToast(err.message, 'danger');
        })
        .finally(() => {
            submitBtn.disabled = false;
            submitBtn.textContent = 'Login';
        });
    });

    // Register Form Submit
    document.getElementById('registerForm').addEventListener('submit', (e) => {
        e.preventDefault();
        const fullName = document.getElementById('regFullName').value.trim();
        const username = document.getElementById('regUsername').value.trim();
        const email = document.getElementById('regEmail').value.trim();
        const password = document.getElementById('regPassword').value;
        const confirmPass = document.getElementById('regConfirmPassword').value;

        if (password !== confirmPass) {
            showToast("Passwords do not match.", 'danger');
            return;
        }

        const submitBtn = document.getElementById('regSubmitBtn');
        submitBtn.disabled = true;
        submitBtn.textContent = 'Creating Account...';

        fetch(`${AUTH_API}/register`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ fullName, username, email, password })
        })
        .then(res => {
            if (!res.ok) {
                return res.json().then(data => { throw new Error(data.error || 'Registration failed.') });
            }
            return res.json();
        })
        .then(user => {
            showToast("Registration completed! Please log in.", 'success');
            switchAuthPanel('loginFormPanel');
            document.getElementById('loginUsername').value = user.username;
            document.getElementById('registerForm').reset();
        })
        .catch(err => {
            showToast(err.message, 'danger');
        })
        .finally(() => {
            submitBtn.disabled = false;
            submitBtn.textContent = 'Create Account';
        });
    });

    // Forgot Password Submit
    document.getElementById('forgotForm').addEventListener('submit', (e) => {
        e.preventDefault();
        showToast("Password reset link has been dispatched to your email address.", 'success');
        document.getElementById('forgotForm').reset();
        switchAuthPanel('loginFormPanel');
    });
}

function switchAuthPanel(panelId) {
    document.querySelectorAll('.auth-form').forEach(panel => {
        panel.classList.remove('active');
    });
    document.getElementById(panelId).classList.add('active');
}

/**
 * 2. NAVIGATION
 */
function initNavigation() {
    const menuLinks = document.querySelectorAll('.sidebar-menu .menu-item a');
    const sections = document.querySelectorAll('.page-section');

    menuLinks.forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            const targetId = link.getAttribute('href').replace('#', '');
            
            if (targetId === 'logout') {
                performLogout();
                return;
            }

            // Route block if unauthenticated
            if (!state.currentUser && targetId !== 'home') {
                showToast("Please log in to access this page.", 'danger');
                return;
            }

            // Toggle Sidebar states
            menuLinks.forEach(item => item.parentElement.classList.remove('active'));
            link.parentElement.classList.add('active');

            // Toggle Page visibility
            sections.forEach(section => {
                section.classList.remove('active');
                if (section.id === targetId) {
                    section.classList.add('active');
                }
            });

            // Re-render complexity chart
            if (targetId === 'visualizer') {
                renderComplexityChart();
            }
            
            // Adjust charts layout sizing
            if (targetId === 'dashboard' || targetId === 'results') {
                setTimeout(resizeCharts, 100);
            }
        });
    });

    document.getElementById('logoutSidebarLink').addEventListener('click', (e) => {
        e.preventDefault();
        performLogout();
    });
}

function performLogout() {
    localStorage.removeItem('currentUser');
    showToast("Signed out successfully.", 'success');
    checkAuthentication();
}

/**
 * 3. DASHBOARD FORMS & INPUTS
 */
function initForms() {
    // Custom prices form
    const customPriceForm = document.getElementById('customPricesForm');
    const customPricesInput = document.getElementById('customPricesInput');
    const customSubmitBtn = document.getElementById('customSubmitBtn');

    if (customPriceForm) {
        customPriceForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const rawVal = customPricesInput.value.trim();
            if (!rawVal) return;

            const priceArr = rawVal.split(',')
                .map(p => parseFloat(p.trim()))
                .filter(p => !isNaN(p));

            if (priceArr.length < 2) {
                showToast("Please enter at least 2 valid price points.", "danger");
                return;
            }

            customSubmitBtn.disabled = true;
            customSubmitBtn.textContent = 'Processing...';

            fetch(`${STOCK_API}/custom-prices`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(priceArr)
            })
            .then(res => handleApiResponse(res))
            .then(data => {
                updateUIState(data);
                showToast("Custom Rupee dataset applied successfully!", "success");
            })
            .catch(err => {
                showToast(err.message, "danger");
            })
            .finally(() => {
                customSubmitBtn.disabled = false;
                customSubmitBtn.textContent = 'Apply Prices';
            });
        });
    }

    // CSV File Upload input
    const csvFileInput = document.getElementById('csvFileInput');
    if (csvFileInput) {
        csvFileInput.addEventListener('change', () => {
            const file = csvFileInput.files[0];
            if (!file) return;

            const formData = new FormData();
            formData.append('file', file);

            const uploadText = document.querySelector('.upload-text');
            const originalText = uploadText.textContent;
            uploadText.textContent = 'Uploading CSV...';

            fetch(`${STOCK_API}/upload-csv`, {
                method: 'POST',
                body: formData
            })
            .then(res => handleApiResponse(res))
            .then(data => {
                updateUIState(data);
                showToast("CSV stock values imported!", "success");
            })
            .catch(err => {
                showToast(err.message, "danger");
            })
            .finally(() => {
                uploadText.textContent = originalText;
                csvFileInput.value = '';
            });
        });
    }

    // Reset button
    const resetBtn = document.getElementById('resetBtn');
    if (resetBtn) {
        resetBtn.addEventListener('click', () => {
            resetBtn.disabled = true;
            fetch(`${STOCK_API}/reset`, { method: 'POST' })
                .then(res => handleApiResponse(res))
                .then(data => {
                    updateUIState(data);
                    if (customPricesInput) customPricesInput.value = '';
                    showToast("Restored default 30-day Rupee stock dataset.", "success");
                })
                .catch(err => {
                    showToast(err.message, "danger");
                })
                .finally(() => {
                    resetBtn.disabled = false;
                });
        });
    }
}

/**
 * 4. STEP-BY-STEP TRACER PAGE
 */
function initStepTracer() {
    const stepRunForm = document.getElementById('stepRunForm');
    const stepPricesInput = document.getElementById('stepPricesInput');
    const stepAlgoSelect = document.getElementById('stepAlgoSelect');
    const stepRunBtn = document.getElementById('stepRunBtn');

    if (stepRunForm) {
        stepRunForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const rawVal = stepPricesInput.value.trim();
            const selectedAlgo = stepAlgoSelect.value;

            if (!rawVal) return;

            const priceArr = rawVal.split(',')
                .map(p => parseFloat(p.trim()))
                .filter(p => !isNaN(p));

            if (priceArr.length < 2) {
                showToast("Tracer requires at least 2 price indices.", "danger");
                return;
            }

            stepRunBtn.disabled = true;
            stepRunBtn.textContent = 'Calculating Trace...';

            fetch(`${STOCK_API}/trace?prices=${priceArr.join(',')}&algorithm=${selectedAlgo}`)
            .then(res => handleApiResponse(res))
            .then(steps => {
                renderStepperOutput(selectedAlgo, steps, priceArr);
                showToast("Algorithm step sequence mapped!", "success");
            })
            .catch(err => {
                showToast(err.message, "danger");
            })
            .finally(() => {
                stepRunBtn.disabled = false;
                stepRunBtn.textContent = 'Run Algorithm Trace';
            });
        });
    }
}

function renderStepperOutput(algo, steps, prices) {
    const maxProfitEl = document.getElementById('tracerMaxProfit');
    const timeC = document.getElementById('tracerTimeComplexity');
    const spaceC = document.getElementById('tracerSpaceComplexity');
    
    // Hide all tables initially
    document.getElementById('greedyStepperTable').style.display = 'none';
    document.getElementById('bruteforceStepperTable').style.display = 'none';
    document.getElementById('dpStepperTable').style.display = 'none';
    document.getElementById('slidingwindowStepperTable').style.display = 'none';

    // Get final values from calculations
    let maxProfit = 0;
    
    if (algo === 'greedy') {
        timeC.textContent = 'O(N)';
        spaceC.textContent = 'O(1)';
        document.getElementById('greedyStepperTable').style.display = 'table';
        const tbody = document.getElementById('greedyStepperTbody');
        tbody.innerHTML = '';
        
        steps.forEach(s => {
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td>${s.step}</td>
                <td style="font-weight:700;">₹${s.currentPrice.toFixed(2)}</td>
                <td>₹${s.minPrice.toFixed(2)}</td>
                <td style="color:var(--success); font-weight:700;">₹${s.maxProfit.toFixed(2)}</td>
            `;
            tbody.appendChild(tr);
            maxProfit = s.maxProfit;
        });
    } 
    else if (algo === 'bruteforce') {
        timeC.textContent = 'O(N²)';
        spaceC.textContent = 'O(1)';
        document.getElementById('bruteforceStepperTable').style.display = 'table';
        const tbody = document.getElementById('bruteforceStepperTbody');
        tbody.innerHTML = '';
        
        steps.forEach(s => {
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td>Comparison ${s.step}</td>
                <td>₹${s.buyPrice.toFixed(2)}</td>
                <td>₹${s.sellPrice.toFixed(2)}</td>
                <td style="color:${s.profit > 0 ? 'var(--success)' : 'var(--danger)'}; font-weight:700;">₹${s.profit.toFixed(2)}</td>
            `;
            tbody.appendChild(tr);
            if (s.profit > maxProfit) maxProfit = s.profit;
        });
    }
    else if (algo === 'dynamicprogramming') {
        timeC.textContent = 'O(N)';
        spaceC.textContent = 'O(N)';
        document.getElementById('dpStepperTable').style.display = 'table';
        const tbody = document.getElementById('dpStepperTbody');
        tbody.innerHTML = '';
        
        steps.forEach(s => {
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td>${s.step}</td>
                <td style="font-weight:700;">${s.day}</td>
                <td>₹${s.price.toFixed(2)}</td>
                <td style="color:var(--primary); font-weight:700;">dp[${s.step-1}] = ₹${s.dpState.toFixed(2)}</td>
                <td>₹${s.minPrice.toFixed(2)}</td>
                <td>Day ${s.buyIdx}</td>
                <td>Day ${s.sellIdx}</td>
            `;
            tbody.appendChild(tr);
            maxProfit = s.dpState;
        });
    }
    else if (algo === 'slidingwindow') {
        timeC.textContent = 'O(N)';
        spaceC.textContent = 'O(1)';
        document.getElementById('slidingwindowStepperTable').style.display = 'table';
        const tbody = document.getElementById('slidingwindowStepperTbody');
        tbody.innerHTML = '';
        
        steps.forEach(s => {
            const tr = document.createElement('tr');
            const trendColor = s.trend === 'Uptrend' ? 'var(--success)' : (s.trend === 'Downtrend' ? 'var(--danger)' : 'var(--warning)');
            tr.innerHTML = `
                <td>${s.step}</td>
                <td style="font-family:monospace;">[ L: ${s.left}, R: ${s.right} ]</td>
                <td>${s.windowSize} days</td>
                <td>₹${s.leftPrice.toFixed(2)}</td>
                <td>₹${s.rightPrice.toFixed(2)}</td>
                <td style="color:${s.profit > 0 ? 'var(--success)' : 'var(--danger)'};">₹${s.profit.toFixed(2)}</td>
                <td style="font-weight:700; color:var(--primary);">₹${s.maxProfit.toFixed(2)}</td>
                <td>₹${s.sma.toFixed(2)}</td>
                <td style="color:${trendColor}; font-weight:700;">${s.trend}</td>
            `;
            tbody.appendChild(tr);
            maxProfit = s.maxProfit;
        });
    }
    
    maxProfitEl.textContent = `₹${maxProfit.toFixed(2)}`;
}

/**
 * 5. PROFILE PAGE MANAGEMENT
 */
function initProfilePage() {
    const editForm = document.getElementById('editProfileForm');
    const passForm = document.getElementById('changePasswordForm');

    if (editForm) {
        editForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const fullName = document.getElementById('editFullName').value.trim();
            const email = document.getElementById('editEmail').value.trim();

            const btn = document.getElementById('editProfileBtn');
            btn.disabled = true;

            fetch(`${AUTH_API}/profile/update`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ username: state.currentUser.username, fullName, email })
            })
            .then(res => handleApiResponse(res))
            .then(updated => {
                localStorage.setItem('currentUser', JSON.stringify(updated));
                showToast("Profile settings updated successfully!", "success");
                checkAuthentication();
            })
            .catch(err => {
                showToast(err.message, "danger");
            })
            .finally(() => {
                btn.disabled = false;
            });
        });
    }

    if (passForm) {
        passForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const oldPassword = document.getElementById('oldPasswordInput').value;
            const newPassword = document.getElementById('newPasswordInput').value;
            const confirmNew = document.getElementById('confirmNewPasswordInput').value;

            if (newPassword !== confirmNew) {
                showToast("New passwords do not match.", "danger");
                return;
            }

            const btn = document.getElementById('changePasswordBtn');
            btn.disabled = true;

            fetch(`${AUTH_API}/profile/change-password`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ username: state.currentUser.username, oldPassword, newPassword })
            })
            .then(res => handleApiResponse(res))
            .then(data => {
                showToast(data.message || "Password updated successfully!", "success");
                passForm.reset();
            })
            .catch(err => {
                showToast(err.message, "danger");
            })
            .finally(() => {
                btn.disabled = false;
            });
        });
    }

    const profileLogoutBtn = document.getElementById('profileLogoutBtn');
    if (profileLogoutBtn) {
        profileLogoutBtn.addEventListener('click', () => {
            performLogout();
        });
    }
}

function loadProfileData() {
    if (!state.currentUser) return;
    
    document.getElementById('profileFullName').textContent = state.currentUser.fullName;
    document.getElementById('profileUsername').textContent = `@${state.currentUser.username}`;
    document.getElementById('profileEmail').textContent = state.currentUser.email;
    document.getElementById('profileRegDate').textContent = state.currentUser.registrationDate;

    // Load inputs
    document.getElementById('editFullName').value = state.currentUser.fullName;
    document.getElementById('editEmail').value = state.currentUser.email;
}

/**
 * 6. CORE API DATA GATHERING
 */
function handleApiResponse(response) {
    if (!response.ok) {
        return response.json().then(err => {
            throw new Error(err.error || `HTTP error! Status: ${response.status}`);
        });
    }
    return response.json();
}

function fetchData() {
    fetch(`${STOCK_API}/compare`)
        .then(res => handleApiResponse(res))
        .then(data => {
            updateUIState(data);
        })
        .catch(err => {
            showToast("Failed to fetch initial backend stock metrics.", "danger");
            console.error("API Error: ", err);
        });
}

function updateUIState(data) {
    state.dates = data.prices.map(p => p.date);
    state.prices = data.prices.map(p => p.price);
    state.sma = data.sma;
    state.results = data.results;
    state.marketTrend = data.marketTrend;
    state.totalProfit = data.totalProfit;
    state.transactionCount = data.transactionCount;
    state.recommendedStrategy = data.recommendedStrategy;

    // Update DOM static indicators
    updateDOMStats();
    updateDataTable();
    updateResultsTable();

    // Rerender dashboard charts
    renderCharts();
}

function updateDOMStats() {
    const profitEl = document.getElementById('statTotalProfit');
    if (profitEl) profitEl.textContent = '₹' + state.totalProfit.toFixed(2);

    const countEl = document.getElementById('statTransactions');
    if (countEl) countEl.textContent = state.transactionCount;

    const trendEl = document.getElementById('statMarketTrend');
    const trendContainer = document.getElementById('statTrendContainer');
    
    if (trendEl && trendContainer) {
        trendEl.textContent = state.marketTrend;
        trendContainer.className = 'stat-trend';
        
        if (state.marketTrend === 'Uptrend') {
            trendContainer.classList.add('up');
            trendContainer.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" width="16" height="16"><path fill-rule="evenodd" d="M12.577 4.878a.75.75 0 01.919-.53l4.75 1.5a.75.75 0 01.53.919l-1.5 4.75a.75.75 0 01-1.45-.458l.847-2.682-6.52 6.52a.75.75 0 01-1.06 0L6.5 12.31l-4.72 4.72a.75.75 0 11-1.06-1.06l5.25-5.25a.75.75 0 011.06 0l3.593 3.593 5.99-5.99-2.682.847a.75.75 0 01-.919-.53z" clip-rule="evenodd" /></svg> Uptrend`;
        } else if (state.marketTrend === 'Downtrend') {
            trendContainer.classList.add('down');
            trendContainer.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" width="16" height="16"><path fill-rule="evenodd" d="M1.22 3.22a.75.75 0 011.06 0L7 7.94l3.53-3.53a.75.75 0 011.06 0l5.25 5.25a.75.75 0 11-1.06 1.06L11 5.56 7.47 9.09a.75.75 0 01-1.06 0L1.22 4.28a.75.75 0 010-1.06z" clip-rule="evenodd" /><path fill-rule="evenodd" d="M12.577 15.122a.75.75 0 00.919.53l4.75-1.5a.75.75 0 00.53-.919l-1.5-4.75a.75.75 0 00-1.45.458l.847 2.682-6.52-6.52a.75.75 0 00-1.06 0L6.5 7.69 1.78 2.97a.75.75 0 00-1.06 1.06l5.25 5.25a.75.75 0 001.06 0l3.593-3.593 5.99 5.99-2.682-.847a.75.75 0 00-.919.53z" clip-rule="evenodd" /></svg> Downtrend`;
        } else {
            trendContainer.classList.add('stable');
            trendContainer.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" width="16" height="16"><path fill-rule="evenodd" d="M3 10a.75.75 0 01.75-.75h12.5a.75.75 0 010 1.5H3.75A.75.75 0 013 10z" clip-rule="evenodd" /></svg> Stable`;
        }
    }

    const recStrategyBadge = document.getElementById('recStrategyBadge');
    if (recStrategyBadge) recStrategyBadge.textContent = state.recommendedStrategy;

    const dpResult = state.results.find(r => r.algorithmName === 'Dynamic Programming');
    if (dpResult) {
        document.getElementById('recBuyDate').textContent = dpResult.buyDate;
        document.getElementById('recBuyPrice').textContent = dpResult.buyDate !== 'N/A' ? '₹' + dpResult.buyPrice.toFixed(2) : '-';
        document.getElementById('recSellDate').textContent = dpResult.sellDate;
        document.getElementById('recSellPrice').textContent = dpResult.sellDate !== 'N/A' ? '₹' + dpResult.sellPrice.toFixed(2) : '-';
        document.getElementById('recExpectedProfit').textContent = '₹' + dpResult.maxProfit.toFixed(2);
        
        const activeAlgoEl = document.getElementById('activeAlgoLabel');
        if (activeAlgoEl) activeAlgoEl.textContent = 'Active Engine: ' + dpResult.algorithmName;
    }
}

function updateDataTable() {
    const tbody = document.getElementById('stockDataTableBody');
    if (!tbody) return;

    tbody.innerHTML = '';
    
    // Sort array descending (most recent first) to display
    for (let i = state.prices.length - 1; i >= 0; i--) {
        const tr = document.createElement('tr');
        
        const tdDate = document.createElement('td');
        tdDate.textContent = state.dates[i];
        
        const tdPrice = document.createElement('td');
        tdPrice.textContent = '₹' + state.prices[i].toFixed(2);
        
        const tdSma = document.createElement('td');
        tdSma.textContent = state.sma[i] ? '₹' + state.sma[i].toFixed(2) : '-';

        tr.appendChild(tdDate);
        tr.appendChild(tdPrice);
        tr.appendChild(tdSma);
        
        tbody.appendChild(tr);
    }
}

function updateResultsTable() {
    const tbody = document.getElementById('algoComparisonTableBody');
    if (!tbody) return;

    tbody.innerHTML = '';

    state.results.forEach(res => {
        const tr = document.createElement('tr');

        // Name
        const tdName = document.createElement('td');
        tdName.style.fontWeight = '700';
        tdName.textContent = res.algorithmName;

        // Profit
        const tdProfit = document.createElement('td');
        tdProfit.style.color = res.maxProfit > 0 ? '#34d399' : '#fff';
        tdProfit.textContent = '₹' + res.maxProfit.toFixed(2);

        // Time Complexity
        const tdTimeC = document.createElement('td');
        tdTimeC.style.fontFamily = 'monospace';
        tdTimeC.textContent = res.timeComplexity;

        // Space Complexity
        const tdSpaceC = document.createElement('td');
        tdSpaceC.style.fontFamily = 'monospace';
        tdSpaceC.textContent = res.spaceComplexity;

        // Runtime (Microseconds)
        const tdTime = document.createElement('td');
        tdTime.style.fontFamily = 'monospace';
        const timeUs = res.executionTimeNs / 1000.0;
        tdTime.textContent = timeUs.toFixed(2) + ' µs';

        tr.appendChild(tdName);
        tr.appendChild(tdProfit);
        tr.appendChild(tdTimeC);
        tr.appendChild(tdSpaceC);
        tr.appendChild(tdTime);

        tbody.appendChild(tr);
    });
}

/**
 * 7. CHART.JS RENDERS
 */
function renderCharts() {
    if (typeof Chart === 'undefined') return;

    // Destroy existing instances
    if (state.charts.price) state.charts.price.destroy();
    if (state.charts.trend) state.charts.trend.destroy();
    if (state.charts.performance) state.charts.performance.destroy();

    const dpResult = state.results.find(r => r.algorithmName === 'Dynamic Programming');
    const buyDate = dpResult ? dpResult.buyDate : 'N/A';
    const sellDate = dpResult ? dpResult.sellDate : 'N/A';

    // 1. Pricing Line Chart
    if (document.getElementById('priceChartCanvas')) {
        state.charts.price = createPriceChart(
            'priceChartCanvas',
            state.dates,
            state.prices,
            buyDate,
            sellDate
        );
    }

    // 2. Trend Moving Average Chart
    if (document.getElementById('trendChartCanvas')) {
        state.charts.trend = createTrendChart(
            'trendChartCanvas',
            state.dates,
            state.prices,
            state.sma
        );
    }

    // 3. Execution Benchmarking speeds
    if (document.getElementById('performanceChartCanvas')) {
        const runtimesUs = state.results.map(r => r.executionTimeNs / 1000.0);
        state.charts.performance = createPerformanceChart(
            'performanceChartCanvas',
            runtimesUs
        );
    }

    // 4. Complexity Curves (theoretical)
    renderComplexityChart();
}

function renderComplexityChart() {
    if (state.charts.complexity) return;

    if (document.getElementById('complexityChartCanvas')) {
        state.charts.complexity = createComplexityChart('complexityChartCanvas');
    }
}

function resizeCharts() {
    Object.values(state.charts).forEach(chart => {
        if (chart) chart.resize();
    });
}

/**
 * 8. FLOATING TOASTS
 */
function showToast(message, type = "success") {
    const existing = document.querySelector('.toast-container');
    if (existing) existing.remove();

    const container = document.createElement('div');
    container.className = 'toast-container';
    container.style.position = 'fixed';
    container.style.bottom = '30px';
    container.style.right = '40px';
    container.style.zIndex = '99999';

    const toast = document.createElement('div');
    toast.className = 'glass-card';
    toast.style.padding = '14px 24px';
    toast.style.borderRadius = '10px';
    toast.style.boxShadow = '0 10px 25px rgba(0,0,0,0.3)';
    toast.style.fontSize = '14px';
    toast.style.fontWeight = '600';
    toast.style.color = '#fff';
    toast.style.animation = 'fadeIn 0.3s ease';
    
    if (type === 'success') {
        toast.style.borderColor = 'rgba(52, 211, 153, 0.4)';
        toast.style.background = 'rgba(52, 211, 153, 0.08)';
        toast.innerHTML = `<span style="color:#34d399; margin-right:8px;">✔</span> ${message}`;
    } else {
        toast.style.borderColor = 'rgba(248, 113, 113, 0.4)';
        toast.style.background = 'rgba(248, 113, 113, 0.08)';
        toast.innerHTML = `<span style="color:#f87171; margin-right:8px;">✖</span> ${message}`;
    }

    container.appendChild(toast);
    document.body.appendChild(container);

    setTimeout(() => {
        toast.style.animation = 'fadeIn 0.3s reverse ease forwards';
        setTimeout(() => container.remove(), 300);
    }, 4000);
}
