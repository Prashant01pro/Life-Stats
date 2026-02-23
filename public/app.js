// API Configuration
const API_URL = '/api';

// State Management
let currentMonth = new Date();
let currentWeekStart = 1; // Start with week 1 (days 1-14)
let habits = [];
let trackerData = {};
let moodData = [];

// Authentication State
let authToken = localStorage.getItem('authToken');
let userId = localStorage.getItem('userId');
let username = localStorage.getItem('username');

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    setupEventListeners();
    checkAuthState();
});

// Auth State Management
function checkAuthState() {
    if (authToken) {
        document.getElementById('authModal').style.display = 'none';
        document.getElementById('logoutBtn').style.display = 'block';
        if (username) {
            document.querySelector('.logo').textContent = `${username}'s Stats`;
        }
        initializeUI();
        loadData();
    } else {
        showAuthModal();
        document.getElementById('logoutBtn').style.display = 'none';
    }
}

function showAuthModal() {
    document.getElementById('authModal').style.display = 'block';
    resetAuthForm();
}

function resetAuthForm() {
    document.getElementById('authForm').reset();
    document.getElementById('authError').textContent = '';
}

// UI Initialization
function initializeUI() {
    updateMonthDisplay();
    updateWeekNumber();
    initializeCharts();
}

function updateMonthDisplay() {
    const monthNames = ['January', 'February', 'March', 'April', 'May', 'June',
        'July', 'August', 'September', 'October', 'November', 'December'];
    document.getElementById('currentMonth').textContent =
        `${monthNames[currentMonth.getMonth()]} ${currentMonth.getFullYear()}`;
}

function updateWeekNumber() {
    const weekNum = Math.floor((currentWeekStart - 1) / 14) + 1;
    document.getElementById('weekNumber').textContent = weekNum;
}

// Event Listeners
function setupEventListeners() {
    // Month Navigation
    document.getElementById('prevMonth').addEventListener('click', () => {
        currentMonth.setMonth(currentMonth.getMonth() - 1);
        currentWeekStart = 1;
        updateMonthDisplay();
        updateWeekNumber();
        loadData();
    });

    document.getElementById('nextMonth').addEventListener('click', () => {
        currentMonth.setMonth(currentMonth.getMonth() + 1);
        currentWeekStart = 1;
        updateMonthDisplay();
        updateWeekNumber();
        loadData();
    });

    // Week Navigation
    document.getElementById('prevWeek').addEventListener('click', () => {
        if (currentWeekStart > 1) {
            currentWeekStart -= 14;
            updateWeekNumber();
            updateTableHeaders();
        }
    });

    document.getElementById('nextWeek').addEventListener('click', () => {
        const daysInMonth = new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 0).getDate();
        if (currentWeekStart + 14 < daysInMonth) {
            currentWeekStart += 14;
            updateWeekNumber();
            updateTableHeaders();
        }
    });

    // Add Habit
    document.getElementById('addHabitBtn').addEventListener('click', addHabit);
    document.getElementById('habitInput').addEventListener('keypress', (e) => {
        if (e.key === 'Enter') addHabit();
    });

    // Mood Tracking
    document.getElementById('moodSlider').addEventListener('input', (e) => {
        document.getElementById('moodValue').textContent = e.target.value;
    });
    document.getElementById('saveMoodBtn').addEventListener('click', saveMood);

    // Modal
    document.getElementById('closeModal').addEventListener('click', closeModal);
    document.getElementById('saveHabitBtn').addEventListener('click', updateHabit);
    document.getElementById('deleteHabitBtn').addEventListener('click', deleteHabit);

    // Auth Event Listeners
    document.getElementById('authForm').addEventListener('submit', handleAuthSubmit);
    document.getElementById('authSwitchLink').addEventListener('click', toggleAuthMode);
    document.getElementById('logoutBtn').addEventListener('click', logout);
}

// Authentication Logic
let isRegisterMode = false;

function toggleAuthMode(e) {
    if (e) e.preventDefault();
    isRegisterMode = !isRegisterMode;

    const title = document.getElementById('authTitle');
    const subtitle = document.getElementById('authSubtitle');
    const submitBtn = document.getElementById('authSubmitBtn');
    const switchText = document.getElementById('authSwitchText');
    const switchLink = document.getElementById('authSwitchLink');

    if (isRegisterMode) {
        title.textContent = 'Create Account';
        subtitle.textContent = 'Join us to start tracking your life';
        submitBtn.textContent = 'Register';
        switchText.textContent = 'Already have an account?';
        switchLink.textContent = 'Login';
    } else {
        title.textContent = 'Welcome Back';
        subtitle.textContent = 'Login to track your progress';
        submitBtn.textContent = 'Login';
        switchText.textContent = "Don't have an account?";
        switchLink.textContent = 'Register';
    }
    resetAuthForm();
}

async function handleAuthSubmit(e) {
    e.preventDefault();
    const usernameInput = document.getElementById('username').value.trim();
    const passwordInput = document.getElementById('password').value;
    const errorDisplay = document.getElementById('authError');

    errorDisplay.textContent = '';

    if (!usernameInput || !passwordInput) {
        errorDisplay.textContent = 'Username and password are required';
        return;
    }

    const endpoint = isRegisterMode ? '/auth/register' : '/auth/login';

    try {
        const response = await fetch(`${API_URL}${endpoint}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username: usernameInput, password: passwordInput })
        });

        const data = await response.json();

        if (!response.ok) {
            errorDisplay.textContent = data.error || 'Authentication failed';
            return;
        }

        // Success
        authToken = data.token;
        userId = data.user.id;
        username = data.user.username;

        localStorage.setItem('authToken', authToken);
        localStorage.setItem('userId', userId);
        localStorage.setItem('username', username);

        checkAuthState();
    } catch (error) {
        console.error('Auth error:', error);
        errorDisplay.textContent = 'Server error. Please try again later.';
    }
}

function logout() {
    authToken = null;
    userId = null;
    username = null;
    localStorage.removeItem('authToken');
    localStorage.removeItem('userId');
    localStorage.removeItem('username');
    location.reload(); // Refresh to clear all state
}

// Authenticated Fetch Helper
async function authFetch(url, options = {}) {
    if (!authToken) {
        showAuthModal();
        throw new Error('No auth token');
    }

    const authOptions = {
        ...options,
        headers: {
            ...options.headers,
            'Authorization': `Bearer ${authToken}`,
            'Content-Type': 'application/json'
        }
    };

    const response = await fetch(url, authOptions);

    if (response.status === 401) {
        logout();
        throw new Error('Session expired');
    }

    return response;
}

// Data Loading
async function loadData() {
    try {
        await Promise.all([
            loadHabits(),
            loadTrackerData(),
            loadMoodData(),
            loadStats()
        ]);
        renderHabitTable();
        updateCharts();
        updateAnalytics();
    } catch (error) {
        console.error('Error loading data:', error);
    }
}

async function loadHabits() {
    try {
        const response = await authFetch(`${API_URL}/habits`);
        habits = await response.json();
    } catch (error) {
        console.error('Error loading habits:', error);
        habits = [];
    }
}

async function loadTrackerData() {
    try {
        const month = currentMonth.getMonth() + 1;
        const year = currentMonth.getFullYear();
        const response = await authFetch(`${API_URL}/tracker?month=${month}&year=${year}`);
        const data = await response.json();
        trackerData = data.reduce((acc, item) => {
            if (!acc[item.habitId]) acc[item.habitId] = {};
            acc[item.habitId][item.day] = item.status;
            return acc;
        }, {});
    } catch (error) {
        console.error('Error loading tracker data:', error);
        trackerData = {};
    }
}

async function loadMoodData() {
    try {
        const month = currentMonth.getMonth() + 1;
        const year = currentMonth.getFullYear();
        const response = await authFetch(`${API_URL}/mood?month=${month}&year=${year}`);
        moodData = await response.json();
    } catch (error) {
        console.error('Error loading mood data:', error);
        moodData = [];
    }
}

async function loadStats() {
    try {
        const response = await authFetch(`${API_URL}/stats`);
        const stats = await response.json();

        document.getElementById('habitStreak').textContent = stats.habitStreak || 0;
        document.getElementById('tasksDone').textContent = stats.tasksDone || 0;

        // Calculate completion percentage
        const totalPossible = habits.length * new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 0).getDate();
        const completed = Object.values(trackerData).reduce((sum, habitData) => {
            return sum + Object.values(habitData).filter(status => status === 'complete').length;
        }, 0);
        const completionRate = totalPossible > 0 ? ((completed / totalPossible) * 100).toFixed(0) : 0;
        document.getElementById('completionPercent').textContent = completionRate + '%';
    } catch (error) {
        console.error('Error loading stats:', error);
    }
}

// Habit Management
async function addHabit() {
    const input = document.getElementById('habitInput');
    const habitName = input.value.trim();

    if (!habitName) return;

    try {
        const response = await authFetch(`${API_URL}/habits`, {
            method: 'POST',
            body: JSON.stringify({
                name: habitName,
                color: generateRandomColor()
            })
        });

        const newHabit = await response.json();
        habits.push(newHabit);
        renderHabitTable();
        input.value = '';

        // Show success feedback
        input.placeholder = 'Habit added! ✓';
        setTimeout(() => {
            input.placeholder = 'Add new habit...';
        }, 2000);
    } catch (error) {
        console.error('Error adding habit:', error);
        alert('Failed to add habit. Please try again.');
    }
}

function generateRandomColor() {
    const colors = ['#6B9FD8', '#FF9FB7', '#8CD47E', '#FFD56B', '#A78BFA', '#FB923C'];
    return colors[Math.floor(Math.random() * colors.length)];
}

async function updateHabit() {
    const modal = document.getElementById('habitModal');
    const habitId = modal.dataset.habitId;
    const newName = document.getElementById('editHabitName').value.trim();

    if (!newName) return;

    try {
        await authFetch(`${API_URL}/habits/${habitId}`, {
            method: 'PUT',
            body: JSON.stringify({ name: newName })
        });

        const habit = habits.find(h => h._id === habitId);
        if (habit) habit.name = newName;

        renderHabitTable();
        closeModal();
    } catch (error) {
        console.error('Error updating habit:', error);
        alert('Failed to update habit. Please try again.');
    }
}

async function deleteHabit() {
    const modal = document.getElementById('habitModal');
    const habitId = modal.dataset.habitId;

    if (!confirm('Are you sure you want to delete this habit?')) return;

    try {
        await authFetch(`${API_URL}/habits/${habitId}`, {
            method: 'DELETE'
        });

        habits = habits.filter(h => h._id !== habitId);
        renderHabitTable();
        closeModal();
    } catch (error) {
        console.error('Error deleting habit:', error);
        alert('Failed to delete habit. Please try again.');
    }
}

function openHabitModal(habitId) {
    const habit = habits.find(h => h._id === habitId);
    if (!habit) return;

    const modal = document.getElementById('habitModal');
    modal.style.display = 'block';
    modal.dataset.habitId = habitId;
    document.getElementById('editHabitName').value = habit.name;
}

function closeModal() {
    document.getElementById('habitModal').style.display = 'none';
}

// Table Rendering
function updateTableHeaders() {
    const daysInMonth = new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 0).getDate();
    const dayOfWeek = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
    const dayHeaders = document.querySelectorAll('.day-header');

    dayHeaders.forEach((header, index) => {
        const day = currentWeekStart + index;
        if (day <= daysInMonth) {
            const date = new Date(currentMonth.getFullYear(), currentMonth.getMonth(), day);
            const dow = dayOfWeek[date.getDay()];
            header.innerHTML = `${dow}<br><span class="day-num">${day}</span>`;
        } else {
            header.innerHTML = '-';
        }
    });

    renderHabitTable();
}

function renderHabitTable() {
    const tbody = document.getElementById('habitTableBody');
    tbody.innerHTML = '';

    const daysInMonth = new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 0).getDate();
    const dayOfWeek = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

    // Update table headers with current dates
    const dayHeaders = document.querySelectorAll('.day-header');
    dayHeaders.forEach((header, index) => {
        const day = currentWeekStart + index;
        if (day <= daysInMonth) {
            const date = new Date(currentMonth.getFullYear(), currentMonth.getMonth(), day);
            const dow = dayOfWeek[date.getDay()];
            header.innerHTML = `${dow}<br><span class="day-num">${day}</span>`;
        } else {
            header.innerHTML = '-';
        }
    });

    habits.forEach((habit, index) => {
        const row = document.createElement('tr');
        row.className = 'habit-row';

        // Habit name cell
        const nameCell = document.createElement('td');
        nameCell.className = 'habit-name-cell';
        nameCell.innerHTML = `
            <span class="habit-row-number">${index + 1}</span>
            <span class="habit-name-text">${habit.name}</span>
        `;
        nameCell.querySelector('.habit-name-text').addEventListener('click', () => openHabitModal(habit._id));
        row.appendChild(nameCell);

        // Create checkboxes for 14 days (2 weeks)
        for (let i = 0; i < 14; i++) {
            const day = currentWeekStart + i;
            const cell = document.createElement('td');
            cell.className = 'habit-checkbox';
            cell.classList.add(i < 7 ? 'week-1' : 'week-2');

            if (day <= daysInMonth) {
                const checkbox = document.createElement('input');
                checkbox.type = 'checkbox';
                checkbox.checked = trackerData[habit._id]?.[day] === 'complete';
                checkbox.addEventListener('change', () => toggleHabitStatus(habit._id, day, checkbox));
                cell.appendChild(checkbox);
            } else {
                cell.innerHTML = '-';
            }

            row.appendChild(cell);
        }

        tbody.appendChild(row);
    });
}

async function toggleHabitStatus(habitId, day, checkbox) {
    const status = checkbox.checked ? 'complete' : 'none';

    try {
        await authFetch(`${API_URL}/tracker`, {
            method: 'POST',
            body: JSON.stringify({
                habitId,
                day,
                month: currentMonth.getMonth() + 1,
                year: currentMonth.getFullYear(),
                status
            })
        });

        if (!trackerData[habitId]) trackerData[habitId] = {};
        trackerData[habitId][day] = status;

        await loadStats();
        updateAnalytics();
    } catch (error) {
        console.error('Error toggling habit status:', error);
        checkbox.checked = !checkbox.checked; // Revert on error
    }
}

// Mood Tracking
async function saveMood() {
    const moodValue = parseInt(document.getElementById('moodSlider').value);
    const today = new Date();

    try {
        await authFetch(`${API_URL}/mood`, {
            method: 'POST',
            body: JSON.stringify({
                date: today.toISOString(),
                mood: moodValue
            })
        });

        await loadMoodData();
        await loadStats();
        updateCharts();

        // Visual feedback
        const btn = document.getElementById('saveMoodBtn');
        const originalText = btn.textContent;
        btn.textContent = 'Saved! ✓';
        btn.style.background = '#8CD47E';
        setTimeout(() => {
            btn.textContent = originalText;
            btn.style.background = '';
        }, 2000);
    } catch (error) {
        console.error('Error saving mood:', error);
        alert('Failed to save mood. Please try again.');
    }
}

// Charts
let moodChart, weeklyChart;

function initializeCharts() {
    const moodCtx = document.getElementById('moodChart').getContext('2d');
    moodChart = new Chart(moodCtx, {
        type: 'line',
        data: {
            labels: [],
            datasets: [{
                label: 'Mood',
                data: [],
                borderColor: '#6B9FD8',
                backgroundColor: 'rgba(107, 159, 216, 0.1)',
                tension: 0.4,
                fill: true,
                pointRadius: 3,
                pointHoverRadius: 5
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    max: 10,
                    ticks: { stepSize: 2 }
                }
            }
        }
    });

    const weeklyCtx = document.getElementById('weeklyChart').getContext('2d');
    weeklyChart = new Chart(weeklyCtx, {
        type: 'bar',
        data: {
            labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
            datasets: [{
                label: 'Completed',
                data: [0, 0, 0, 0, 0, 0, 0],
                backgroundColor: '#6B9FD8',
                borderRadius: 6
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: { stepSize: 1 }
                }
            }
        }
    });
}

function updateCharts() {
    // Update mood chart
    const moodLabels = moodData.map(d => new Date(d.date).getDate());
    const moodValues = moodData.map(d => d.mood);

    moodChart.data.labels = moodLabels;
    moodChart.data.datasets[0].data = moodValues;
    moodChart.update();

    // Update weekly chart
    updateWeeklyChart();
}

function updateWeeklyChart() {
    const weeklyData = [0, 0, 0, 0, 0, 0, 0];

    Object.values(trackerData).forEach(habitData => {
        Object.entries(habitData).forEach(([day, status]) => {
            if (status === 'complete') {
                const date = new Date(currentMonth.getFullYear(), currentMonth.getMonth(), day);
                const dayOfWeek = date.getDay();
                weeklyData[dayOfWeek === 0 ? 6 : dayOfWeek - 1]++;
            }
        });
    });

    weeklyChart.data.datasets[0].data = weeklyData;
    weeklyChart.update();
}

// Analytics
function updateAnalytics() {
    // Calculate consistency
    const daysInMonth = new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 0).getDate();
    const today = new Date();
    const currentDay = currentMonth.getMonth() === today.getMonth() &&
        currentMonth.getFullYear() === today.getFullYear()
        ? today.getDate()
        : daysInMonth;

    const totalPossible = habits.length * currentDay;
    const completed = Object.values(trackerData).reduce((sum, habitData) => {
        return sum + Object.values(habitData).filter(status => status === 'complete').length;
    }, 0);

    const consistency = totalPossible > 0 ? (completed / totalPossible) * 100 : 0;
    document.getElementById('consistencyPercent2').textContent = consistency.toFixed(0) + '%';
    document.getElementById('consistencyBar').style.width = consistency + '%';
}

// Initialize fadeIn animation
const style = document.createElement('style');
style.textContent = `
    @keyframes fadeIn {
        from {
            opacity: 0;
            transform: translateY(10px);
        }
        to {
            opacity: 1;
            transform: translateY(0);
        }
    }
`;
document.head.appendChild(style);
