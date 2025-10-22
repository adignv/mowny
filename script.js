// ===============================================
// FUNGSI NAVIGASI MOBILE (HAMBURGER MENU)
// ===============================================
const setupMobileMenu = () => {
    const menuToggle = document.getElementById('menu-toggle');
    const mainNav = document.getElementById('main-nav');

    // Pastikan elemen ditemukan sebelum mendaftarkan event listener
    if (menuToggle && mainNav) {
        menuToggle.addEventListener('click', () => {
            // Toggle class 'open' untuk menampilkan/menyembunyikan menu
            mainNav.classList.toggle('open');
        });
        
        // Tutup menu saat link diklik di mobile (UX)
        mainNav.querySelectorAll('a').forEach(link => {
            link.addEventListener('click', () => {
                if (mainNav.classList.contains('open')) {
                    mainNav.classList.remove('open');
                }
            });
        });
    }
};

// ===============================================
// DEKLARASI VARIABEL DOM (Akan null di halaman yang tidak relevan, ini normal)
// ===============================================
const loginForm = document.getElementById('login-form');
const logoutButton = document.getElementById('logout-button');
const displayUsername = document.getElementById('display-username');

// Elemen Dashboard
const transactionForm = document.getElementById('transaction-form');
const dateInput = document.getElementById('date');
const typeInput = document.getElementById('type');
const categoryInput = document.getElementById('category');
const amountInput = document.getElementById('amount');
const descriptionInput = document.getElementById('description');
const transactionsList = document.getElementById('transactions-list');
const currentBalanceEl = document.getElementById('current-balance');
const totalIncomeEl = document.getElementById('total-income');
const totalExpenseEl = document.getElementById('total-expense');

// State Data
let transactions = JSON.parse(localStorage.getItem('transactions')) || [];

// Kategori Transaksi
const categories = {
    pemasukan: ['Gaji', 'Pendapatan Sampingan', 'Hadiah', 'Investasi', 'Lain-lain'],
    pengeluaran: ['Makan & Minum', 'Transportasi', 'Tagihan', 'Hiburan', 'Belanja', 'Edukasi', 'Kesehatan', 'Cicilan', 'Lain-lain']
};

// Variabel untuk instance Chart.js
let balanceChartInstance = null;
let expenseChartInstance = null;

// ===============================================
// FUNGSI UTAMA OTENTIKASI & NAVIGASI
// ===============================================

const checkAuth = () => {
    const isLoggedIn = localStorage.getItem('isLoggedIn') === 'true';
    const path = window.location.pathname;
    const isDashboardPage = path.includes('dashboard.html');
    const isLoginPage = path.includes('index.html') || path.endsWith('/');
    const isInfoPage = !isDashboardPage && !isLoginPage; 

    if (isDashboardPage) {
        if (!isLoggedIn) {
            window.location.href = 'index.html';
        } else {
            // Inisialisasi aplikasi keuangan hanya di dashboard
            initializeApp();
        }
    } else if (isLoggedIn && (isLoginPage || isInfoPage)) {
         // Jika user sudah login dan berada di halaman non-dashboard, arahkan ke dashboard
         window.location.href = 'dashboard.html';
    }
};

const handleLogin = (e) => {
    e.preventDefault(); 
    const usernameInput = document.getElementById('username').value;
    
    localStorage.setItem('isLoggedIn', 'true');
    localStorage.setItem('username', usernameInput);
    
    window.location.href = 'dashboard.html';
};

const handleLogout = () => {
    localStorage.setItem('isLoggedIn', 'false');
    localStorage.removeItem('username');
    window.location.href = 'index.html';
};

// ===============================================
// FUNGSI UTAMA DASHBOARD
// ===============================================

const initializeApp = () => {
    const username = localStorage.getItem('username') || 'Pengguna';
    if (displayUsername) displayUsername.textContent = username;

    if (logoutButton) logoutButton.addEventListener('click', handleLogout);

    if (transactionForm) {
        populateCategories();
        displayTransactions();
        updateSummary(); // Memanggil ini juga merender grafik
        const today = new Date();
        if (dateInput) dateInput.value = today.toISOString().split('T')[0];
        
        transactionForm.addEventListener('submit', handleAddTransaction);
    }
    if (typeInput) typeInput.addEventListener('change', populateCategories);
}


// ===============================================
// FUNGSI PEMBANTU KEUANGAN
// ===============================================

const formatRupiah = (number) => {
    return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(number);
};

const populateCategories = () => {
    if (!categoryInput) return; 
    const selectedType = typeInput.value;
    categoryInput.innerHTML = ''; 
    categories[selectedType].forEach(cat => {
        const option = document.createElement('option');
        option.value = cat;
        option.textContent = cat;
        categoryInput.appendChild(option);
    });
};

const handleAddTransaction = (e) => {
    e.preventDefault();

    const newTransaction = {
        id: Math.floor(Math.random() * 100000000),
        date: dateInput.value,
        type: typeInput.value,
        category: categoryInput.value,
        amount: +amountInput.value,
        description: descriptionInput.value || '-'
    };

    transactions.push(newTransaction);
    saveTransactions();
    displayTransactions();
    updateSummary();
    transactionForm.reset();
    populateCategories(); 
    dateInput.value = new Date().toISOString().split('T')[0];
};

window.deleteTransaction = function(id) {
    transactions = transactions.filter(transaction => transaction.id !== id);
    saveTransactions();
    displayTransactions();
    updateSummary();
}

function displayTransactions() {
    if (!transactionsList) return;
    transactionsList.innerHTML = '';

    if (transactions.length === 0) {
        transactionsList.innerHTML = '<p class="no-transactions">Belum ada transaksi. Ayo tambahkan!</p>';
        return;
    }

    const sortedTransactions = [...transactions].sort((a, b) => new Date(b.date) - new Date(a.date));

    sortedTransactions.forEach(transaction => {
        const item = document.createElement('div');
        item.classList.add('transaction-item', transaction.type);

        const amountClass = transaction.type === 'pemasukan' ? 'pemasukan-text' : 'pengeluaran-text';

        item.innerHTML = `
            <div class="transaction-info">
                <div class="category">${transaction.category}</div>
                <div class="description">${transaction.description} (${new Date(transaction.date).toLocaleDateString('id-ID', {day: '2-digit', month: 'short', year: 'numeric'})})</div>
            </div>
            <div class="transaction-amount ${amountClass}">
                ${formatRupiah(transaction.amount)}
            </div>
            <div class="transaction-actions">
                <button onclick="deleteTransaction(${transaction.id})">&#10006;</button>
            </div>
        `;
        transactionsList.appendChild(item);
    });
}

function saveTransactions() {
    localStorage.setItem('transactions', JSON.stringify(transactions));
}

function updateSummary() {
    if (!currentBalanceEl) return;
    const income = transactions.filter(t => t.type === 'pemasukan').reduce((acc, t) => acc + t.amount, 0);
    const expense = transactions.filter(t => t.type === 'pengeluaran').reduce((acc, t) => acc + t.amount, 0);
    const balance = income - expense;

    currentBalanceEl.textContent = formatRupiah(balance);
    totalIncomeEl.textContent = formatRupiah(income);
    totalExpenseEl.textContent = formatRupiah(expense);
    
    // Panggil fungsi render charts
    renderCharts(income, expense);
}

// ===============================================
// FUNGSI VISUALISASI GRAFIK (CHART.JS)
// ===============================================

function renderCharts(totalIncome, totalExpense) {
    
    // --- 1. Grafik Batang (Pemasukan vs Pengeluaran) ---
    const balanceCtx = document.getElementById('balanceChart');
    
    if (balanceCtx) {
        if (balanceChartInstance) {
            balanceChartInstance.destroy();
        }
        
        balanceChartInstance = new Chart(balanceCtx, {
            type: 'bar',
            data: {
                labels: ['Pemasukan', 'Pengeluaran'],
                datasets: [{
                    label: 'Jumlah (Rp)',
                    data: [totalIncome, totalExpense],
                    backgroundColor: [
                        'rgba(33, 150, 243, 0.7)', 
                        'rgba(255, 82, 82, 0.7)'   
                    ],
                    borderColor: [
                        'rgba(33, 150, 243, 1)',
                        'rgba(255, 82, 82, 1)'
                    ],
                    borderWidth: 1
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: true,
                scales: {
                    y: {
                        beginAtZero: true,
                        ticks: {
                            callback: function(value) {
                                return formatRupiah(value);
                            }
                        }
                    }
                },
                plugins: {
                    legend: {
                        display: false
                    }
                }
            }
        });
    }

    // --- 2. Grafik Donat (Komposisi Pengeluaran per Kategori) ---
    const expenseCtx = document.getElementById('expenseCategoryChart');
    
    if (expenseCtx) {
        // Hitung total pengeluaran berdasarkan kategori
        const expenseData = transactions
            .filter(t => t.type === 'pengeluaran')
            .reduce((acc, t) => {
                acc[t.category] = (acc[t.category] || 0) + t.amount;
                return acc;
            }, {});
            
        const labels = Object.keys(expenseData);
        const data = Object.values(expenseData);
        
        if (expenseChartInstance) {
            expenseChartInstance.destroy();
        }
        
        // Fungsi sederhana untuk menghasilkan warna acak
        const dynamicColors = () => {
            const r = Math.floor(Math.random() * 255);
            const g = Math.floor(Math.random() * 255);
            const b = Math.floor(Math.random() * 255);
            return `rgba(${r},${g},${b},0.7)`;
        };
        const backgroundColors = labels.map(() => dynamicColors());

        expenseChartInstance = new Chart(expenseCtx, {
            type: 'doughnut',
            data: {
                labels: labels,
                datasets: [{
                    label: 'Pengeluaran',
                    data: data,
                    backgroundColor: backgroundColors,
                    hoverOffset: 4
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: true,
                plugins: {
                    legend: {
                        position: 'bottom',
                    },
                    tooltip: {
                        callbacks: {
                            label: function(context) {
                                let label = context.label || '';
                                if (label) {
                                    label += ': ';
                                }
                                if (context.parsed !== null) {
                                    label += formatRupiah(context.parsed);
                                }
                                return label;
                            }
                        }
                    }
                }
            }
        });
    }
}

// ===============================================
// PANGGIL FUNGSI SAAT HALAMAN DIMUAT
// ===============================================

document.addEventListener('DOMContentLoaded', () => {
    // 1. Setup menu mobile di semua halaman
    setupMobileMenu();
    
    // 2. Cek otentikasi
    checkAuth();
    
    // 3. Tambahkan event listener login (HANYA jika ada di index.html)
    if (loginForm) {
        loginForm.addEventListener('submit', handleLogin);
    }
});