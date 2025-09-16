// Authentication Module
class AuthManager {
    constructor() {
        this.currentUser = null;
        this.userRole = null;
        this.userBarangay = null;
        this.init();
    }

    async init() {
        // Check for existing session
        const { data: { session } } = await supabase.auth.getSession();
        if (session) {
            await this.setUser(session.user);
        }

        // Listen for auth changes
        supabase.auth.onAuthStateChange(async (event, session) => {
            if (event === 'SIGNED_IN' && session) {
                await this.setUser(session.user);
                this.showApp();
            } else if (event === 'SIGNED_OUT') {
                this.clearUser();
                this.showLogin();
            }
        });
    }

    async setUser(user) {
        this.currentUser = user;
        
        // Get user role and barangay from users table
        const { data: userData, error } = await supabase
            .from('users')
            .select('role, barangay')
            .eq('id', user.id)
            .single();

        if (error) {
            console.error('Error fetching user data:', error);
            return;
        }

        this.userRole = userData.role;
        this.userBarangay = userData.barangay;

        // Update UI
        this.updateUserInfo();
        this.updateNavigation();
    }

    clearUser() {
        this.currentUser = null;
        this.userRole = null;
        this.userBarangay = null;
    }

    updateUserInfo() {
        const userNameEl = document.getElementById('user-name');
        const userRoleEl = document.getElementById('user-role');

        if (userNameEl && userRoleEl) {
            userNameEl.textContent = this.currentUser?.email || 'User';
            userRoleEl.textContent = this.userRole || 'Unknown';
        }
    }

    updateNavigation() {
        // Show/hide admin-only menu items
        const adminItems = document.querySelectorAll('.admin-only');
        adminItems.forEach(item => {
            item.style.display = this.userRole === 'admin' ? 'block' : 'none';
        });

        // Update page titles based on role
        const pageTitle = document.getElementById('page-title');
        const pageSubtitle = document.getElementById('page-subtitle');

        if (this.userRole === 'admin') {
            if (pageTitle) pageTitle.textContent = 'Admin Dashboard';
            if (pageSubtitle) pageSubtitle.textContent = 'Manage all senior citizens and municipality-wide events';
        } else {
            if (pageTitle) pageTitle.textContent = 'Staff Dashboard';
            if (pageSubtitle) pageSubtitle.textContent = `Manage seniors in ${this.userBarangay} barangay`;
        }
    }

    async signIn(email, password) {
        try {
            const { data, error } = await supabase.auth.signInWithPassword({
                email,
                password
            });

            if (error) throw error;
            return { success: true, data };
        } catch (error) {
            return { success: false, error: error.message };
        }
    }

    async signOut() {
        try {
            const { error } = await supabase.auth.signOut();
            if (error) throw error;
            return { success: true };
        } catch (error) {
            return { success: false, error: error.message };
        }
    }

    showLogin() {
        document.getElementById('loading-screen').style.display = 'none';
        document.getElementById('login-screen').style.display = 'flex';
        document.getElementById('app').style.display = 'none';
    }

    showApp() {
        document.getElementById('loading-screen').style.display = 'none';
        document.getElementById('login-screen').style.display = 'none';
        document.getElementById('app').style.display = 'flex';
    }

    showLoading() {
        document.getElementById('loading-screen').style.display = 'flex';
        document.getElementById('login-screen').style.display = 'none';
        document.getElementById('app').style.display = 'none';
    }

    isAdmin() {
        return this.userRole === 'admin';
    }

    isStaff() {
        return this.userRole === 'staff';
    }

    getBarangay() {
        return this.userBarangay;
    }

    getCurrentUser() {
        return this.currentUser;
    }
}

// Initialize auth manager
const authManager = new AuthManager();

// Export for use in other modules
window.authManager = authManager;
