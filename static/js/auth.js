// Authentication utilities
function checkAuth() {
    // This is handled by Flask session on server side
    return true;
}

// User dropdown functionality
document.addEventListener('DOMContentLoaded', function() {
    const userDropdown = document.querySelector('.user-dropdown');
    if (userDropdown) {
        const userBtn = userDropdown.querySelector('.user-btn');
        const dropdownContent = userDropdown.querySelector('.dropdown-content');

        userBtn.addEventListener('click', function(e) {
            e.stopPropagation();
            dropdownContent.style.opacity = dropdownContent.style.opacity === '1' ? '0' : '1';
            dropdownContent.style.visibility = dropdownContent.style.visibility === 'visible' ? 'hidden' : 'visible';
        });

        document.addEventListener('click', function() {
            dropdownContent.style.opacity = '0';
            dropdownContent.style.visibility = 'hidden';
        });
    }
});
