// Admin dashboard functionality
let allAdminBookings = [];
let currentBookingId = null;

document.addEventListener('DOMContentLoaded', function() {
    loadAdminBookings();
});

async function loadAdminBookings() {
    try {
        const response = await fetch('/api/admin/bookings');
        allAdminBookings = await response.json();
        updateAdminStats();
        displayAdminBookings();
    } catch (error) {
        console.error('Error loading admin bookings:', error);
    }
}

function updateAdminStats() {
    const today = new Date().toISOString().split('T')[0];
    const total = allAdminBookings.length;
    const todayBookings = allAdminBookings.filter(b => b.date === today).length;
    const pending = allAdminBookings.filter(b => b.status === 'confirmed').length;

    document.getElementById('totalBookingsCount').textContent = total;
    document.getElementById('todayBookingsCount').textContent = todayBookings;
    document.getElementById('pendingBookingsCount').textContent = pending;
}

function displayAdminBookings() {
    const bookingsList = document.getElementById('adminBookingsList');

    if (allAdminBookings.length === 0) {
        bookingsList.innerHTML = `
            <div style="text-align: center; padding: 3rem; color: #6c757d;">
                <i class="fas fa-inbox" style="font-size: 3rem; margin-bottom: 1rem;"></i>
                <h3>No bookings found</h3>
                <p>No appointments have been booked yet.</p>
            </div>
        `;
        return;
    }

    bookingsList.innerHTML = allAdminBookings.map(booking => `
        <div class="admin-booking-card">
            <div class="admin-booking-info">
                <h4>${booking.service_name}</h4>
                <p><strong>${booking.full_name}</strong></p>
                <p>${booking.email}</p>
                <p>${booking.mobile}</p>
                <p>ID: ${booking.booking_id}</p>
            </div>
            <div class="admin-booking-date">
                <div class="date">${formatDate(booking.date)}</div>
                <div class="time">${booking.time}</div>
            </div>
            <div class="admin-booking-status">
                <span class="booking-status status-${booking.status}">${booking.status}</span>
            </div>
            <div class="admin-booking-actions">
                <button class="btn btn-sm btn-primary" onclick="viewBookingDetails('${booking.booking_id}')">
                    <i class="fas fa-eye"></i>
                </button>
                <button class="btn btn-sm btn-secondary" onclick="editBookingStatus('${booking.booking_id}', '${booking.status}')">
                    <i class="fas fa-edit"></i>
                </button>
            </div>
        </div>
    `).join('');
}

function filterAdminBookings() {
    const statusFilter = document.getElementById('statusFilter').value;
    const dateFilter = document.getElementById('dateFilter').value;

    let filtered = allAdminBookings;

    if (statusFilter !== 'all') {
        filtered = filtered.filter(booking => booking.status === statusFilter);
    }

    if (dateFilter) {
        filtered = filtered.filter(booking => booking.date === dateFilter);
    }

    // Update display with filtered results
    const bookingsList = document.getElementById('adminBookingsList');
    bookingsList.innerHTML = filtered.map(booking => `
        <div class="admin-booking-card">
            <div class="admin-booking-info">
                <h4>${booking.service_name}</h4>
                <p><strong>${booking.full_name}</strong></p>
                <p>${booking.email}</p>
                <p>${booking.mobile}</p>
                <p>ID: ${booking.booking_id}</p>
            </div>
            <div class="admin-booking-date">
                <div class="date">${formatDate(booking.date)}</div>
                <div class="time">${booking.time}</div>
            </div>
            <div class="admin-booking-status">
                <span class="booking-status status-${booking.status}">${booking.status}</span>
            </div>
            <div class="admin-booking-actions">
                <button class="btn btn-sm btn-primary" onclick="viewBookingDetails('${booking.booking_id}')">
                    <i class="fas fa-eye"></i>
                </button>
                <button class="btn btn-sm btn-secondary" onclick="editBookingStatus('${booking.booking_id}', '${booking.status}')">
                    <i class="fas fa-edit"></i>
                </button>
            </div>
        </div>
    `).join('');
}

function clearFilters() {
    document.getElementById('statusFilter').value = 'all';
    document.getElementById('dateFilter').value = '';
    displayAdminBookings();
}

function viewBookingDetails(bookingId) {
    const booking = allAdminBookings.find(b => b.booking_id === bookingId);
    if (!booking) return;

    const modalDetails = document.getElementById('modalBookingDetails');
    modalDetails.innerHTML = `
        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; margin-bottom: 2rem;">
            <div>
                <h4>Service Details</h4>
                <p><strong>Service:</strong> ${booking.service_name}</p>
                <p><strong>Date:</strong> ${formatDate(booking.date)}</p>
                <p><strong>Time:</strong> ${booking.time}</p>
                <p><strong>Status:</strong> <span class="booking-status status-${booking.status}">${booking.status}</span></p>
            </div>
            <div>
                <h4>Customer Details</h4>
                <p><strong>Name:</strong> ${booking.full_name}</p>
                <p><strong>Email:</strong> ${booking.email}</p>
                <p><strong>Mobile:</strong> ${booking.mobile}</p>
                <p><strong>Booking ID:</strong> ${booking.booking_id}</p>
            </div>
        </div>
        <div>
            <h4>Description</h4>
            <div style="background: #f8f9fa; padding: 1rem; border-radius: 8px; margin: 1rem 0;">
                ${booking.description}
            </div>
        </div>
        <div style="margin-top: 1rem; padding-top: 1rem; border-top: 1px solid #e9ecef; font-size: 0.9rem; color: #6c757d;">
            <p><strong>Created:</strong> ${formatDateTime(booking.created_at)}</p>
        </div>
    `;

    document.getElementById('statusSelect').value = booking.status;
    currentBookingId = bookingId;
    document.getElementById('bookingModal').style.display = 'flex';
}

function editBookingStatus(bookingId, currentStatus) {
    currentBookingId = bookingId;
    document.getElementById('statusSelect').value = currentStatus;

    // Show a simple prompt or you could show the modal
    const newStatus = prompt(`Change status for booking ${bookingId}:`, currentStatus);
    if (newStatus && ['confirmed', 'completed', 'cancelled'].includes(newStatus)) {
        updateBookingStatus(bookingId, newStatus);
    }
}

async function updateBookingStatus(bookingId = null, status = null) {
    const id = bookingId || currentBookingId;
    const newStatus = status || document.getElementById('statusSelect').value;

    if (!id || !newStatus) return;

    try {
        const response = await fetch(`/api/admin/bookings/${id}/status`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ status: newStatus })
        });

        const result = await response.json();

        if (result.success) {
            // Update local data
            const booking = allAdminBookings.find(b => b.booking_id === id);
            if (booking) {
                booking.status = newStatus;
            }

            // Refresh display
            displayAdminBookings();
            updateAdminStats();
            closeModal();

            alert('Booking status updated successfully');
        } else {
            alert('Error updating booking status: ' + result.error);
        }
    } catch (error) {
        console.error('Error updating booking status:', error);
        alert('Error updating booking status');
    }
}

function closeModal() {
    document.getElementById('bookingModal').style.display = 'none';
    currentBookingId = null;
}

// Utility functions
function formatDate(dateString) {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
        year: 'numeric'
    });
}

function formatDateTime(timestamp) {
    const date = new Date(timestamp._seconds * 1000);
    return date.toLocaleString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
}

// Close modal when clicking outside
window.onclick = function(event) {
    const modal = document.getElementById('bookingModal');
    if (event.target === modal) {
        closeModal();
    }
}
