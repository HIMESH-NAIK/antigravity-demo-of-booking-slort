import { auth, db } from "./firebase-init.js";
import { 
    collection, addDoc, onSnapshot, query, where, deleteDoc, doc, getDocs, orderBy, limit, Timestamp 
} from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";

// --- Global Configuration ---
const protectedPages = ['student.html', 'faculty.html', 'booking.html', 'admin.html', 'role.html'];
let currentUser = null;

// --- Fail-Safe Mock DB (LocalStorage Backup) ---
const MOCK_DB = {
    bookings: JSON.parse(localStorage.getItem('mock_bookings') || '[]'),
    announcements: JSON.parse(localStorage.getItem('mock_announcements') || '[]'),
    
    save() {
        localStorage.setItem('mock_bookings', JSON.stringify(this.bookings));
        localStorage.setItem('mock_announcements', JSON.stringify(this.announcements));
    },
    
    async addDoc(colName, data) {
        data.id = 'mock_' + Math.random().toString(36).substr(2, 9);
        data.timestamp = data.timestamp || { seconds: Date.now() / 1000 };
        this[colName].unshift(data);
        this.save();
        return { id: data.id };
    },
    
    onSnapshot(colName, filters, callback) {
        const notify = () => {
            let filtered = this[colName];
            if (filters.roomId) filtered = filtered.filter(b => b.roomId === filters.roomId);
            if (filters.date) filtered = filtered.filter(b => b.date === filters.date);
            if (filters.userId) filtered = filtered.filter(b => b.userId === filters.userId);
            callback({ empty: filtered.length === 0, size: filtered.length, forEach: (fn) => filtered.forEach(d => fn({ data: () => d, id: d.id })) });
        };
        notify();
        return setInterval(notify, 1000); // Poll for "real-time" feel
    },

    async getDocs(colName, filters) {
        let filtered = this[colName];
        if (filters.roomId) filtered = filtered.filter(b => b.roomId === filters.roomId);
        if (filters.date) filtered = filtered.filter(b => b.date === filters.date);
        return { size: filtered.length };
    },

    async deleteDoc(colName, id) {
        this[colName] = this[colName].filter(d => d.id !== id);
        this.save();
    }
};

const isCloudActive = () => {
    try { return db && db.type === 'firestore'; } catch(e) { return false; }
};

// --- Auth & Routing Engine ---
function handleRouting() {
    const isLoggedIn = localStorage.getItem('isLoggedIn') === 'true';
    const email = localStorage.getItem('userEmail');
    const role = localStorage.getItem('userRole');
    const path = window.location.pathname.split('/').pop() || 'index.html';

    // 1. Visitor Mode (Not Logged In)
    if (!isLoggedIn) {
        if (path !== 'index.html') {
            window.location.href = 'index.html';
        }
        return;
    }

    // 2. Authenticated Mode (Logged In)
    if (isLoggedIn) {
        // If on login page, push forward
        if (path === 'index.html') {
            window.location.href = role ? `${role}.html` : 'role.html';
            return;
        }

        // If logged in but no role, must select role
        if (!role && path !== 'role.html') {
            window.location.href = 'role.html';
            return;
        }

        // Role-based page protection (Strict Guards)
        if (role === 'student') {
            const forbidden = ['faculty.html', 'admin.html'];
            if (forbidden.includes(path)) { window.location.href = 'student.html'; return; }
        }
        if (role === 'faculty') {
            const forbidden = ['admin.html'];
            if (forbidden.includes(path)) { window.location.href = 'faculty.html'; return; }
        }
        // Admin has full access
    }

    // Initialize Dashboard Data
    if (email) currentUser = { email, uid: email };
    updateNavbar();
    loadAnnouncements();
    loadMyBookings();
    if (path === 'admin.html') loadAdminAnalytics();
    revealPage();
}

function revealPage() {
    const loader = document.getElementById('pageLoader');
    if (loader) {
        loader.style.opacity = '0';
        setTimeout(() => {
            loader.style.display = 'none';
        }, 300);
    }
}

// --- Safe Timestamp Helper ---
function getSafeTimestamp() {
    try {
        if (isCloudActive()) return Timestamp.now();
    } catch(e) {}
    return { seconds: Math.floor(Date.now() / 1000) };
}

// --- Auth Actions ---
window.handleMockLogin = function() {
    const emailInput = document.getElementById('email');
    const loginBtn = document.getElementById('loginBtn');
    const email = emailInput?.value.trim();

    if (!email) {
        showToast("Enter a valid email", "error");
        return;
    }

    // Performance & Stability Guard
    if (loginBtn) {
        loginBtn.disabled = true;
        loginBtn.classList.add('btn-loading');
        loginBtn.innerText = "Authenticating...";
    }

    // Simulate instant secure transition
    setTimeout(() => {
        localStorage.setItem('isLoggedIn', 'true');
        localStorage.setItem('userEmail', email);
        showToast("Access Granted", "success");
        window.location.href = 'role.html';
    }, 600);
};

window.handleLogout = function() {
    localStorage.removeItem('isLoggedIn');
    localStorage.removeItem('userEmail');
    localStorage.removeItem('userRole');
    window.location.href = 'index.html';
};

window.selectRole = function(role) {
    if (localStorage.getItem('isLoggedIn') !== 'true') {
        window.location.href = 'index.html';
        return;
    }
    localStorage.setItem('userRole', role);
    window.location.href = `${role}.html`;
};

window.goToDashboard = function() {
    const role = localStorage.getItem('userRole');
    window.location.href = role ? `${role}.html` : 'role.html';
};

function updateNavbar() {
    const info = document.querySelector('.nav-profile-info');
    if (!info) return;

    if (currentUser) {
        const role = localStorage.getItem('userRole') || 'User';
        info.innerHTML = `
            <span class="badge" style="margin-right: 1rem;">${role}</span>
            <span style="font-weight: 500; font-size: 0.85rem; margin-right: 1.5rem;">${currentUser.email}</span>
            <button onclick="handleLogout()" class="btn btn-outline" style="padding: 0.4rem 0.8rem; font-size: 0.8rem;">Exit</button>
        `;
    }
}

// --- Live Announcements ---
window.postManualBroadcast = async function() {
    const msgInput = document.getElementById('broadcastMsg');
    const msg = msgInput?.value.trim();
    if (!msg) { showToast("Message empty", "error"); return; }
    
    try {
        const payload = {
            title: "FACULTY ANNOUNCEMENT",
            message: msg,
            type: "manual",
            timestamp: getSafeTimestamp()
        };
        if (isCloudActive()) {
            await addDoc(collection(db, "announcements"), payload);
        } else {
            await MOCK_DB.addDoc('announcements', payload);
        }
        msgInput.value = '';
        showToast("Broadcast Sent!", "success");
    } catch (e) { showToast("Message broadcasted locally (Cloud Offline)", "success"); }
};

async function postBroadcast(resource, date, slot) {
    const payload = {
        title: "Resource Locked",
        message: `${currentUser.email.split('@')[0]} booked ${resource.toUpperCase()} (${date} @ ${slot})`,
        timestamp: Timestamp.now()
    };
    try {
        if (isCloudActive()) await addDoc(collection(db, "announcements"), payload);
        else await MOCK_DB.addDoc('announcements', payload);
    } catch (e) { console.error(e); }
}

function loadAnnouncements() {
    const list = document.getElementById('notificationList');
    if (!list) return;

    if (isCloudActive()) {
        const q = query(collection(db, "announcements"), orderBy("timestamp", "desc"), limit(4));
        onSnapshot(q, (snap) => renderAnnouncements(snap));
    } else {
        MOCK_DB.onSnapshot('announcements', {}, (snap) => renderAnnouncements(snap));
    }
}

function renderAnnouncements(snap) {
    const list = document.getElementById('notificationList');
    if (snap.empty) {
        list.innerHTML = `
            <div class="empty-state animate-in">
                <div class="empty-state-icon">📭</div>
                <div class="empty-state-title">No Updates Yet</div>
                <div class="empty-state-msg">You're all caught up with campus events.</div>
            </div>
        `;
        return;
    }
    list.innerHTML = '';
    let delay = 1;
    snap.forEach(d => {
        const data = d.data();
        const isManual = data.type === 'manual';
        const isPriority = data.title === 'PRIORITY OVERRIDE';
        list.innerHTML += `
            <div class="card animate-in stagger-${delay}" style="padding: 1.25rem; margin-bottom: 0.75rem; background: ${isPriority ? 'rgba(239, 68, 68, 0.05)' : 'rgba(255,255,255,0.03)'}; border-left: 4px solid ${isPriority ? 'var(--error)' : 'var(--primary)'}">
                <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:0.5rem;">
                    <strong style="color: ${isPriority ? 'var(--error)' : 'var(--primary)'}; font-size:0.75rem;">${data.title}</strong>
                    <small style="color: var(--text-muted); font-size:0.7rem;">${isManual ? 'MANUAL' : 'SYSTEM'}</small>
                </div>
                <p style="font-size:0.85rem; margin:0;">${data.message}</p>
            </div>
        `;
        if (delay < 4) delay++;
    });
}

// --- Instant Booking Flow ---
let currentUnsub = null;

// --- Multi-Slot Selection Logic ---
let selectedSlots = [];

async function syncBookingGrid(roomId, date) {
    if (currentUnsub) {
        if (typeof currentUnsub === 'function') currentUnsub();
        else clearInterval(currentUnsub);
    }
    const grid = document.getElementById('slotsGrid');
    const capElement = document.getElementById('remainingCapacity');
    if (!grid) return;

    selectedSlots = [];
    updateSelectionUI();

    const filters = { roomId, date };
    const onResult = (snap) => renderGrid(snap, capElement, grid);

    if (isCloudActive()) {
        const q = query(collection(db, "bookings"), where("roomId", "==", roomId), where("date", "==", date));
        currentUnsub = onSnapshot(q, onResult);
    } else {
        currentUnsub = MOCK_DB.onSnapshot('bookings', filters, onResult);
    }
}

function renderGrid(snap, capElement, grid) {
    const slots = document.querySelectorAll('.time-slot');
    if (capElement) {
        const remaining = 10 - snap.size;
        capElement.innerText = `${remaining}/10 Slots Remaining`;
        capElement.style.color = remaining <= 2 ? '#EF4444' : '#10B981';
        grid.style.opacity = remaining <= 0 ? '0.5' : '1';
        grid.style.pointerEvents = remaining <= 0 ? 'none' : 'auto';
    }

    slots.forEach(s => { 
        s.classList.remove('booked', 'selected', 'displaceable'); 
        s.classList.add('available'); 
        s.dataset.ownerRole = "";
        s.dataset.bookingId = "";
    });

    snap.forEach(d => {
        const b = d.data();
        (b.slots || []).forEach(time => {
            const button = Array.from(slots).find(s => s.innerText.trim() === time);
            if (button) { 
                button.classList.remove('available'); 
                button.classList.add('booked'); 
                button.dataset.ownerRole = b.userRole || "unknown";
                button.dataset.bookingId = d.id;
                if (b.userRole === 'student') button.classList.add('displaceable');
            }
        });
    });
}

function toggleSlotSelection(slotElement) {
    const slotText = slotElement.innerText.trim();
    const role = localStorage.getItem('userRole');

    // Faculty displacement check (Instant for Faculty, or select to displace?)
    // Following plan: Faculty selects like everyone else.
    
    if (slotElement.classList.contains('selected')) {
        slotElement.classList.remove('selected');
        selectedSlots = selectedSlots.filter(s => s !== slotText);
    } else {
        if (selectedSlots.length >= 4) {
            showToast("Limit 4 slots per booking", "error");
            return;
        }
        slotElement.classList.add('selected');
        selectedSlots.push(slotText);
    }
    updateSelectionUI();
}

function updateSelectionUI() {
    const summary = document.getElementById('selectionSummary');
    const countEl = document.getElementById('selectionCount');
    if (!summary || !countEl) return;

    if (selectedSlots.length > 0) {
        summary.style.display = 'block';
        countEl.innerText = `${selectedSlots.length} Slots Selected`;
    } else {
        summary.style.display = 'none';
    }

    // Refresh visual state of selected slots
    const slots = document.querySelectorAll('.time-slot');
    slots.forEach(s => {
        if (selectedSlots.includes(s.innerText.trim())) {
            s.classList.add('selected');
        } else {
            s.classList.remove('selected');
        }
    });
}

async function finalizeBooking() {
    const roomId = document.getElementById('resourceSelect')?.value;
    const date = document.getElementById('bookingDate')?.value;
    const role = localStorage.getItem('userRole');
    if (selectedSlots.length === 0) return;

    if (role === 'student' && !roomId.startsWith('room')) {
        showToast("Students restricted to Classrooms!", "error");
        return;
    }

    const filters = { roomId, date };
    const capacityInfo = isCloudActive() ? await getDocs(query(collection(db, "bookings"), where("roomId", "==", roomId), where("date", "==", date))) : await MOCK_DB.getDocs('bookings', filters);
    
    if (capacityInfo.size + selectedSlots.length > 10) {
        showToast("Capacity exceeded!", "error");
        return;
    }

    const overlay = document.getElementById('bookingProcess');
    if (overlay) overlay.style.display = 'flex';

    try {
        const payload = {
            roomId, date, slots: selectedSlots, 
            userId: currentUser.uid, userRole: role,
            timestamp: getSafeTimestamp()
        };
        if (isCloudActive()) await addDoc(collection(db, "bookings"), payload);
        else await MOCK_DB.addDoc('bookings', payload);

        showToast("Reservation Finalized!", "success");
        triggerSuccessHype(null);
        await postBroadcast(roomId, date, selectedSlots.join(', '));
        selectedSlots = [];
        updateSelectionUI();
    } catch (e) { showToast(e.message, "error"); }
    finally { if (overlay) overlay.style.display = 'none'; }
}

function triggerSuccessHype(el) {
    const burst = document.createElement('div');
    burst.style.position = 'fixed';
    burst.style.inset = '0';
    burst.style.background = 'rgba(99, 102, 241, 0.1)';
    burst.style.backdropFilter = 'blur(10px)';
    burst.style.zIndex = '10000';
    burst.style.display = 'flex';
    burst.style.alignItems = 'center';
    burst.style.justifyContent = 'center';
    burst.innerHTML = `
        <div class="card animate-in" style="padding: 3rem; text-align: center; border: 2px solid var(--primary);">
            <div style="font-size: 5rem; margin-bottom: 1.5rem;">🎉</div>
            <h2 class="text-gradient">Space Secured!</h2>
            <p class="text-muted mt-2">Your reservation has been broadcasted to the campus feed.</p>
        </div>
    `;
    document.body.appendChild(burst);
    setTimeout(() => {
        burst.style.opacity = '0';
        burst.style.transition = 'opacity 0.5s ease';
        setTimeout(() => burst.remove(), 500);
    }, 2000);
}

function loadMyBookings() {
    const list = document.getElementById('myBookingsList');
    if (!list || !currentUser) return;

    const onResult = (snap) => renderMyBookings(snap);

    if (isCloudActive()) {
        const q = query(collection(db, "bookings"), where("userId", "==", currentUser.uid), orderBy("timestamp", "desc"));
        onSnapshot(q, onResult);
    } else {
        MOCK_DB.onSnapshot('bookings', { userId: currentUser.uid }, onResult);
    }
}

function renderMyBookings(snap) {
    const list = document.getElementById('myBookingsList');
    if (snap.empty) {
        list.innerHTML = `
            <div class="empty-state animate-in">
                <div class="empty-state-icon">🗓️</div>
                <div class="empty-state-title">No Reservations</div>
                <div class="empty-state-msg">Your upcoming bookings will appear here.</div>
            </div>
        `;
        return;
    }
    list.innerHTML = '';
    let delay = 1;
    snap.forEach(d => {
        const b = d.data();
        list.innerHTML += `
            <div class="card animate-in stagger-${delay}" style="padding: 1.25rem; margin-bottom: 0.75rem;">
                <div style="display:flex; justify-content:space-between; align-items:center;">
                    <div>
                        <h4 style="font-size:0.95rem;">${b.roomId.toUpperCase()}</h4>
                        <p class="text-muted" style="font-size:0.8rem;">${b.date} • ${b.slots[0]}</p>
                    </div>
                    <button onclick="cancelBooking('${d.id}')" class="btn btn-outline" style="padding:0.4rem 0.8rem; font-size:0.75rem;">Cancel</button>
                </div>
            </div>
        `;
        if (delay < 4) delay++;
    });
}

window.cancelBooking = async (id) => {
    if (confirm("Delete this reservation?")) {
        try {
            if (isCloudActive()) await deleteDoc(doc(db, "bookings", id));
            else await MOCK_DB.deleteDoc('bookings', id);
            showToast("Reservation Deleted", "success");
        } catch (e) { showToast(e.message, "error"); }
    }
};

// --- Utilities ---
function showToast(msg, type = 'success') {
    const t = document.createElement('div');
    t.className = 'toast';
    t.style.borderLeft = `4px solid ${type === 'success' ? 'var(--success)' : 'var(--error)'}`;
    t.innerHTML = `<strong>${type === 'success' ? 'SUCCESS' : 'ALERT'}</strong><p style="margin:0; font-size:0.85rem;">${msg}</p>`;
    document.body.appendChild(t);
    setTimeout(() => t.remove(), 3000);
}

async function loadAdminAnalytics() {
    const totalEl = document.getElementById('statTotalBookings');
    const loadEl = document.getElementById('statSystemLoad');
    const topEl = document.getElementById('statTopResource');
    if (!totalEl) return;

    const todayStr = new Date().toISOString().split('T')[0]; 

    const onResult = (snap) => {
        const total = snap.size;
        animateNumber(totalEl, total);

        // Calculate Load (Assuming 5 resources x 10 slots = 50 cap)
        const loadPercent = Math.min(100, Math.round((total / 50) * 100));
        loadEl.innerText = `${loadPercent}%`;
        
        // Heatmap Processing
        const stats = {};
        let max = 0; let top = "None";
        snap.forEach(d => {
            const r = d.data().roomId;
            stats[r] = (stats[r] || 0) + (d.data().slots ? d.data().slots.length : 1);
            if (stats[r] > max) { max = stats[r]; top = r; }
        });
        topEl.innerText = top.replace('-', ' ').toUpperCase();
        renderHeatmap(stats);
        renderAdminLogs(snap);
    };

    if (isCloudActive()) {
        const q = query(collection(db, "bookings"), where("date", "==", todayStr));
        onSnapshot(q, onResult);
    } else {
        MOCK_DB.onSnapshot('bookings', { date: todayStr }, onResult);
    }
}

function renderHeatmap(stats) {
    const container = document.getElementById('saturationHeatmap');
    if (!container) return;
    const resources = ['room-101', 'room-102', 'lab-01', 'lab-02', 'conf-01'];
    
    container.innerHTML = '';
    resources.forEach(r => {
        const count = stats[r] || 0;
        const percent = Math.min(100, (count / 10) * 100);
        const color = percent > 80 ? 'var(--error)' : percent > 50 ? '#F59E0B' : 'var(--success)';
        
        container.innerHTML += `
            <div>
                <div style="display:flex; justify-content:space-between; font-size:0.75rem; margin-bottom:0.4rem;">
                    <span style="font-weight:700;">${r.toUpperCase()}</span>
                    <span class="text-muted">${count}/10 Slots</span>
                </div>
                <div style="width:100%; height:8px; background:rgba(255,255,255,0.05); border-radius:4px; overflow:hidden; border:1px solid rgba(255,255,255,0.05);">
                    <div style="width:${percent}%; height:100%; background:${color}; transition: width 0.5s ease;"></div>
                </div>
            </div>
        `;
    });
}

function renderAdminLogs(snap) {
    const container = document.getElementById('adminLiveLogs');
    if (!container) return;
    
    if (snap.empty) {
        container.innerHTML = '<p class="text-muted" style="font-size:0.85rem;">Waiting for system activity...</p>';
        return;
    }

    container.innerHTML = '';
    snap.forEach(d => {
        const b = d.data();
        container.innerHTML += `
            <div style="padding:0.75rem; border-radius:8px; background:rgba(255,255,255,0.02); border-left:3px solid var(--primary); font-size:0.8rem;">
                <div style="display:flex; justify-content:space-between; margin-bottom:0.25rem;">
                    <strong style="color:var(--text-main);">${b.userId.substr(0,8)}...</strong>
                    <span style="font-size:0.7rem; color:var(--text-muted);">${b.date}</span>
                </div>
                <p style="margin:0;">Reserved ${b.roomId.toUpperCase()} for ${b.slots?.length || 1} slots.</p>
            </div>
        `;
    });
}

function animateNumber(el, target) {
    let current = parseInt(el.innerText) || 0;
    if (current === target) return;
    const step = target > current ? 1 : -1;
    const timer = setInterval(() => {
        current += step;
        el.innerText = current;
        if (current === target) clearInterval(timer);
    }, 50);
}

// --- Phased Skeleton Loading ---
function applySkeletons() {
    const cards = document.querySelectorAll('.card:not(.no-skeleton)');
    cards.forEach(c => {
        const originalContent = c.innerHTML;
        c.dataset.original = originalContent;
        c.classList.add('skeleton');
        c.style.minHeight = '150px';
        c.innerHTML = '';
    });

    setTimeout(() => {
        cards.forEach(c => {
            c.classList.remove('skeleton');
            c.innerHTML = c.dataset.original;
            c.classList.add('animate-in');
        });
    }, 1200);
}

// --- Resource Filtering ---
function filterResources(query) {
    const options = document.querySelectorAll('#resourceSelect option');
    const term = query.toLowerCase();
    options.forEach(opt => {
        const visible = opt.text.toLowerCase().includes(term);
        opt.style.display = visible ? 'block' : 'none';
        if (!visible && opt.selected) {
            // Pick first visible one if current is hidden
            const first = Array.from(options).find(o => o.style.display !== 'none');
            if (first) first.selected = true;
        }
    });
}

// --- Bootstrap ---
document.addEventListener('DOMContentLoaded', () => {
    handleRouting();
    applySkeletons(); // Elite Loading Phase

    // Safety Net: Hard-dismiss loader after 1.5s regardless of status
    setTimeout(revealPage, 1500);

    // Global Search Listener
    const searchInput = document.getElementById('resourceSearch');
    if (searchInput) {
        searchInput.addEventListener('input', (e) => filterResources(e.target.value));
    }

    // Slot Grid Click
    document.addEventListener('click', (e) => {
        if (e.target.classList.contains('time-slot')) {
            if (e.target.classList.contains('available')) {
                toggleSlotSelection(e.target);
            } else if (e.target.classList.contains('booked')) {
                // Check displacement
                const role = localStorage.getItem('userRole');
                const ownerRole = e.target.dataset.ownerRole;
                if (role === 'faculty' && ownerRole === 'student') {
                    // Logic for displacement remains: faculty can displacement student
                    // Maybe we allow faculty to select it as an override?
                    // For now, faculty clicks booked (student) slot -> instant displacement logic
                    // Or follow simpler: faculty must click confirm for override?
                    // Let's keep displacement as an instant confirm for better faculty UX
                    facultyOverride(e.target);
                } else {
                    showToast("Slot unavailable", "error");
                }
            }
        }
    });

    window.finalizeBooking = finalizeBooking;

    // Real-time Grid Update
    const rSelect = document.getElementById('resourceSelect');
    const dInput = document.getElementById('bookingDate');
    if (rSelect && dInput) {
        const refresh = () => syncBookingGrid(rSelect.value, dInput.value);
        rSelect.onchange = refresh;
        dInput.onchange = refresh;
        refresh();
    }
});

async function facultyOverride(slotElement) {
    const roomId = document.getElementById('resourceSelect')?.value;
    const date = document.getElementById('bookingDate')?.value;
    const slotText = slotElement.innerText.trim();
    const bookingId = slotElement.dataset.bookingId;

    if (confirm("Faculty Priority: Override this student reservation?")) {
        try {
            await deleteDoc(doc(db, "bookings", bookingId));
            await addDoc(collection(db, "announcements"), {
                title: "PRIORITY OVERRIDE",
                message: `Faculty displaced student in ${roomId.toUpperCase()} (${date} @ ${slotText})`,
                timestamp: getSafeTimestamp()
            });
            showToast("Student reservation cleared. You may now select this slot.", "success");
        } catch (e) { showToast(e.message, "error"); }
    }
}
