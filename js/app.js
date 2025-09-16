// Main Application Controller
class App {
    constructor() {
        this.currentPage = 'dashboard';
        this.init();
    }

    async init() {
        // Wait for DOM to be ready
        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', () => this.setupApp());
        } else {
            this.setupApp();
        }
    }

    setupApp() {
        this.setupEventListeners();
        this.setupNavigation();
        this.setupModals();
        this.setupSidebar();
        
        // Show loading screen initially
        authManager.showLoading();
    }

    setupEventListeners() {
        // Login form
        const loginForm = document.getElementById('login-form');
        if (loginForm) {
            loginForm.addEventListener('submit', (e) => this.handleLogin(e));
        }

        // Logout button
        const logoutBtn = document.getElementById('logout-btn');
        if (logoutBtn) {
            logoutBtn.addEventListener('click', () => this.handleLogout());
        }

        // Navigation menu
        const navItems = document.querySelectorAll('.nav-item');
        navItems.forEach(item => {
            item.addEventListener('click', (e) => this.handleNavigation(e));
        });

        // Modal close
        const modalClose = document.getElementById('modal-close');
        const modalOverlay = document.getElementById('modal-overlay');
        
        if (modalClose) {
            modalClose.addEventListener('click', () => Utils.hideModal());
        }
        
        if (modalOverlay) {
            modalOverlay.addEventListener('click', (e) => {
                if (e.target === modalOverlay) {
                    Utils.hideModal();
                }
            });
        }

        // Keyboard shortcuts
        document.addEventListener('keydown', (e) => this.handleKeyboardShortcuts(e));
    }

    setupNavigation() {
        // Handle browser back/forward
        window.addEventListener('popstate', (e) => {
            const page = e.state?.page || 'dashboard';
            this.navigateToPage(page);
        });

        // Set initial page from URL
        const hash = window.location.hash.replace('#', '');
        if (hash) {
            this.navigateToPage(hash);
        }
    }

    setupModals() {
        // Close modal on Escape key
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                Utils.hideModal();
            }
        });
    }

    setupSidebar() {
        const sidebarToggle = document.getElementById('sidebar-toggle');
        const sidebar = document.getElementById('sidebar');
        
        if (sidebarToggle && sidebar) {
            sidebarToggle.addEventListener('click', () => {
                sidebar.classList.toggle('open');
            });
        }

        // Close sidebar when clicking outside on mobile
        document.addEventListener('click', (e) => {
            if (window.innerWidth <= 768) {
                if (!sidebar.contains(e.target) && !sidebarToggle.contains(e.target)) {
                    sidebar.classList.remove('open');
                }
            }
        });
    }

    async handleLogin(e) {
        e.preventDefault();
        
        const formData = new FormData(e.target);
        const email = formData.get('email');
        const password = formData.get('password');
        
        const errorEl = document.getElementById('login-error');
        
        // Clear previous errors
        if (errorEl) {
            errorEl.style.display = 'none';
            errorEl.textContent = '';
        }

        // Validate inputs
        if (!Utils.validateEmail(email)) {
            this.showLoginError('Please enter a valid email address');
            return;
        }

        if (!Utils.validateRequired(password)) {
            this.showLoginError('Please enter your password');
            return;
        }

        // Show loading
        const submitBtn = e.target.querySelector('button[type="submit"]');
        const originalText = submitBtn.innerHTML;
        submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Signing In...';
        submitBtn.disabled = true;

        try {
            const result = await authManager.signIn(email, password);
            
            if (result.success) {
                // Login successful - auth state change will handle UI update
                Utils.showNotification('Login successful!', 'success');
            } else {
                this.showLoginError(result.error);
            }
        } catch (error) {
            this.showLoginError('An unexpected error occurred. Please try again.');
        } finally {
            // Reset button
            submitBtn.innerHTML = originalText;
            submitBtn.disabled = false;
        }
    }

    showLoginError(message) {
        const errorEl = document.getElementById('login-error');
        if (errorEl) {
            errorEl.textContent = message;
            errorEl.style.display = 'block';
        }
    }

    async handleLogout() {
        try {
            await authManager.signOut();
            Utils.showNotification('Logged out successfully', 'info');
        } catch (error) {
            Utils.showNotification('Error logging out', 'error');
        }
    }

    handleNavigation(e) {
        e.preventDefault();
        
        const navItem = e.currentTarget;
        const page = navItem.dataset.page;
        
        if (page) {
            this.navigateToPage(page);
        }
    }

    navigateToPage(page) {
        // Update active nav item
        const navItems = document.querySelectorAll('.nav-item');
        navItems.forEach(item => {
            item.classList.remove('active');
            if (item.dataset.page === page) {
                item.classList.add('active');
            }
        });

        // Update URL
        window.history.pushState({ page }, '', `#${page}`);
        
        // Load page content
        this.loadPageContent(page);
        
        // Close sidebar on mobile
        if (window.innerWidth <= 768) {
            const sidebar = document.getElementById('sidebar');
            if (sidebar) {
                sidebar.classList.remove('open');
            }
        }
    }

    async loadPageContent(page) {
        const pageContent = document.getElementById('page-content');
        const pageTitle = document.getElementById('page-title');
        const pageSubtitle = document.getElementById('page-subtitle');
        
        if (!pageContent) return;

        // Show loading
        pageContent.innerHTML = '<div class="dashboard-loading"><div class="spinner"></div> Loading...</div>';

        try {
            let content = '';
            let title = '';
            let subtitle = '';

            switch (page) {
                case 'dashboard':
                    content = await this.loadDashboard();
                    title = authManager.isAdmin() ? 'Admin Dashboard' : 'Staff Dashboard';
                    subtitle = authManager.isAdmin() 
                        ? 'Manage all senior citizens and municipality-wide events'
                        : `Manage seniors in ${authManager.getBarangay()} barangay`;
                    break;
                    
                case 'seniors':
                    content = await this.loadSeniors();
                    title = 'Senior Citizens';
                    subtitle = 'Manage senior citizen records';
                    break;
                    
                case 'events':
                    content = await this.loadEvents();
                    title = 'Events';
                    subtitle = 'Manage events and meetings';
                    break;
                    
                case 'attendance':
                    content = await this.loadAttendance();
                    title = 'Attendance';
                    subtitle = 'Track event attendance';
                    break;
                    
                case 'benefits':
                    content = await this.loadBenefits();
                    title = 'Benefits';
                    subtitle = 'Manage benefits distribution';
                    break;
                    
                case 'reports':
                    content = await this.loadReports();
                    title = 'Reports';
                    subtitle = 'Generate and view reports';
                    break;
                    
                case 'users':
                    if (authManager.isAdmin()) {
                        content = await this.loadUsers();
                        title = 'User Management';
                        subtitle = 'Manage system users';
                    } else {
                        content = '<div class="error-message">Access denied. Admin privileges required.</div>';
                        title = 'Access Denied';
                        subtitle = '';
                    }
                    break;
                    
                default:
                    content = '<div class="error-message">Page not found.</div>';
                    title = 'Not Found';
                    subtitle = '';
            }

            pageContent.innerHTML = content;
            
            if (pageTitle) pageTitle.textContent = title;
            if (pageSubtitle) pageSubtitle.textContent = subtitle;
            
            this.currentPage = page;
            
        } catch (error) {
            console.error('Error loading page:', error);
            pageContent.innerHTML = `
                <div class="error-message">
                    <i class="fas fa-exclamation-triangle"></i>
                    Error loading page: ${error.message}
                </div>
            `;
        }
    }

    async loadDashboard() {
        if (typeof dashboardManager !== 'undefined') {
            return await dashboardManager.render();
        }
        return '<div class="error-message">Dashboard module not loaded.</div>';
    }

    async loadSeniors() {
        if (typeof seniorsManager !== 'undefined') {
            return await seniorsManager.render();
        }
        return '<div class="error-message">Seniors module not loaded.</div>';
    }

    async loadEvents() {
        if (typeof eventsManager !== 'undefined') {
            return await eventsManager.render();
        }
        return '<div class="error-message">Events module not loaded.</div>';
    }

    async loadAttendance() {
        if (typeof attendanceManager !== 'undefined') {
            return await attendanceManager.render();
        }
        return '<div class="error-message">Attendance module not loaded.</div>';
    }

    async loadBenefits() {
        if (typeof benefitsManager !== 'undefined') {
            return await benefitsManager.render();
        }
        return '<div class="error-message">Benefits module not loaded.</div>';
    }

    async loadReports() {
        if (typeof reportsManager !== 'undefined') {
            return await reportsManager.render();
        }
        return '<div class="error-message">Reports module not loaded.</div>';
    }

    async loadUsers() {
        if (typeof usersManager !== 'undefined') {
            return await usersManager.render();
        }
        return '<div class="error-message">Users module not loaded.</div>';
    }

    handleKeyboardShortcuts(e) {
        // Ctrl/Cmd + K for search (if implemented)
        if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
            e.preventDefault();
            // Implement search functionality
        }
        
        // Escape to close modals
        if (e.key === 'Escape') {
            Utils.hideModal();
        }
    }

    // Public methods for other modules to use
    refreshCurrentPage() {
        this.loadPageContent(this.currentPage);
    }

    showModal(title, content) {
        Utils.showModal(title, content);
    }

    hideModal() {
        Utils.hideModal();
    }

    showNotification(message, type = 'info') {
        Utils.showNotification(message, type);
    }
}

// Initialize the application
const app = new App();

// Export for use in other modules
window.app = app;
