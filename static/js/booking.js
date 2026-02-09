// Booking flow management
let currentStep = 1;
let bookingData = {
    service_id: '',
    service_name: '',
    date: '',
    time: '',
    full_name: '',
    email: '',
    mobile: '',
    description: ''
};

// Initialize booking page
document.addEventListener('DOMContentLoaded', function() {
    initializeDatePicker();
    setupServiceSelection();
    setupFormValidation();
    updateNavigationButtons();
});

function initializeDatePicker() {
    const dateInput = document.getElementById('appointmentDate');
    const today = new Date();
    const maxDate = new Date();
    maxDate.setMonth(maxDate.getMonth() + 2);

    dateInput.min = today.toISOString().split('T')[0];
    dateInput.max = maxDate.toISOString().split('T')[0];

    dateInput.addEventListener('change', function() {
        bookingData.date = this.value;
        loadAvailableSlots();
    });
}

function setupServiceSelection() {
    const serviceOptions = document.querySelectorAll('.service-option');
    serviceOptions.forEach(option => {
        option.addEventListener('click', function() {
            // Remove previous selection
            serviceOptions.forEach(opt => opt.classList.remove('selected'));

            // Add selection to clicked option
            this.classList.add('selected');

            // Store service data
            bookingData.service_id = this.dataset.service;
            bookingData.service_name = this.querySelector('h3').textContent;

            // Enable next button
            document.getElementById('nextBtn').disabled = false;
        });
    });
}

async function loadAvailableSlots() {
    const timeSlotsContainer = document.getElementById('timeSlots');
    timeSlotsContainer.innerHTML = '<div class="loading">Loading available slots...</div>';

    try {
        const response = await fetch(`/api/available-slots?date=${bookingData.date}&service_id=${bookingData.service_id}`);
        const slots = await response.json();

        if (slots.error) {
            timeSlotsContainer.innerHTML = `<div class="error">${slots.error}</div>`;
            return;
        }

        if (slots.length === 0) {
            timeSlotsContainer.innerHTML = '<div class="no-slots">No available slots for this date.</div>';
            return;
        }

        timeSlotsContainer.innerHTML = slots.map(slot =>
            `<div class="time-slot" data-time="${slot}">${slot}</div>`
        ).join('');

        // Add click handlers to time slots
        setupTimeSlotSelection();

    } catch (error) {
        console.error('Error loading slots:', error);
        timeSlotsContainer.innerHTML = '<div class="error">Error loading time slots.</div>';
    }
}

function setupTimeSlotSelection() {
    const timeSlots = document.querySelectorAll('.time-slot');
    timeSlots.forEach(slot => {
        slot.addEventListener('click', function() {
            timeSlots.forEach(s => s.classList.remove('selected'));
            this.classList.add('selected');
            bookingData.time = this.dataset.time;
            document.getElementById('nextBtn').disabled = false;
        });
    });
}

function setupFormValidation() {
    const form = document.getElementById('detailsForm');
    const inputs = form.querySelectorAll('input, textarea');

    inputs.forEach(input => {
        input.addEventListener('input', validateStep3);
    });
}

function validateStep3() {
    const form = document.getElementById('detailsForm');
    const formData = new FormData(form);

    bookingData.full_name = formData.get('fullName');
    bookingData.email = formData.get('email');
    bookingData.mobile = formData.get('mobile');
    bookingData.description = formData.get('description');

    const isValid = bookingData.full_name &&
                   bookingData.email &&
                   bookingData.mobile &&
                   bookingData.description;

    document.getElementById('nextBtn').disabled = !isValid;
}

function nextStep() {
    if (!validateCurrentStep()) {
        return;
    }

    if (currentStep < 5) {
        // Hide current step
        document.getElementById(`step${currentStep}`).classList.remove('active');
        document.querySelector(`[data-step="${currentStep}"]`).classList.remove('active');
        document.querySelector(`[data-step="${currentStep}"]`).classList.add('completed');

        currentStep++;

        // Show next step
        document.getElementById(`step${currentStep}`).classList.add('active');
        document.querySelector(`[data-step="${currentStep}"]`).classList.add('active');

        // Handle specific step logic
        if (currentStep === 4) {
            populateReviewStep();
        } else if (currentStep === 5) {
            submitBooking();
        }

        updateNavigationButtons();
    }
}

function previousStep() {
    if (currentStep > 1) {
        // Hide current step
        document.getElementById(`step${currentStep}`).classList.remove('active');
        document.querySelector(`[data-step="${currentStep}"]`).classList.remove('active');

        currentStep--;

        // Show previous step
        document.getElementById(`step${currentStep}`).classList.add('active');
        document.querySelector(`[data-step="${currentStep}"]`).classList.remove('completed');
        document.querySelector(`[data-step="${currentStep}"]`).classList.add('active');

        updateNavigationButtons();
    }
}

function validateCurrentStep() {
    switch (currentStep) {
        case 1:
            return bookingData.service_id !== '';
        case 2:
            return bookingData.date !== '' && bookingData.time !== '';
        case 3:
            return bookingData.full_name && bookingData.email &&
                   bookingData.mobile && bookingData.description;
        case 4:
            return true;
        default:
            return false;
    }
}

function populateReviewStep() {
    document.getElementById('reviewService').textContent = bookingData.service_name;
    document.getElementById('reviewDateTime').textContent =
        `${formatDate(bookingData.date)} at ${bookingData.time}`;
    document.getElementById('reviewContact').innerHTML =
        `${bookingData.full_name}<br>${bookingData.email}<br>${bookingData.mobile}`;
    document.getElementById('reviewDescription').textContent = bookingData.description;
}

async function submitBooking() {
    document.getElementById('loadingOverlay').style.display = 'flex';

    try {
        const response = await fetch('/api/bookings', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(bookingData)
        });

        const result = await response.json();

        if (result.success) {
            document.getElementById('confirmationId').textContent = result.booking_id;
        } else {
            alert('Booking failed: ' + result.error);
            currentStep = 4; // Go back to review step
            document.getElementById(`step5`).classList.remove('active');
            document.getElementById(`step4`).classList.add('active');
        }

    } catch (error) {
        console.error('Booking error:', error);
        alert('Booking failed. Please try again.');
        currentStep = 4;
        document.getElementById(`step5`).classList.remove('active');
        document.getElementById(`step4`).classList.add('active');
    } finally {
        document.getElementById('loadingOverlay').style.display = 'none';
        updateNavigationButtons();
    }
}

function updateNavigationButtons() {
    const prevBtn = document.getElementById('prevBtn');
    const nextBtn = document.getElementById('nextBtn');

    // Hide navigation buttons on confirmation step
    if (currentStep === 5) {
        prevBtn.style.display = 'none';
        nextBtn.style.display = 'none';
        return;
    }

    // Show/hide previous button
    prevBtn.style.display = currentStep === 1 ? 'none' : 'block';

    // Update next button text and state
    if (currentStep === 4) {
        nextBtn.innerHTML = '<i class="fas fa-check"></i> Confirm Booking';
    } else {
        nextBtn.innerHTML = 'Next <i class="fas fa-arrow-right"></i>';
    }

    // Enable/disable next button based on validation
    nextBtn.disabled = !validateCurrentStep();
}

// Utility functions
function formatDate(dateString) {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric'
    });
}
