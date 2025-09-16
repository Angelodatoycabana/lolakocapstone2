// Users Management Module (Admin Only)
class UsersManager {
    constructor() {
        this.users = [];
    }

    async render() {
        // Check if user is admin
        if (!authManager.isAdmin()) {
            return `
                <div class="error-message">
                    <i class="fas fa-exclamation-triangle"></i>
                    Access denied. Admin privileges required.
                </div>
            `;
        }

        try {
            await this.loadUsers();
            
            return `
                <div class="users-page">
                    ${this.renderUsersTable()}
                </div>
            `;
        } catch (error) {
            console.error('Error rendering users page:', error);
            return `
                <div class="error-message">
                    <i class="fas fa-exclamation-triangle"></i>
                    Error loading users: ${error.message}
                </div>
            `;
        }
    }

    renderUsersTable() {
        if (this.users.length === 0) {
            return `
                <div class="card">
                    <div class="card-body">
                        <div class="empty-state">
                            <i class="fas fa-users"></i>
                            <h3>No Users Found</h3>
                            <p>No users have been registered in the system yet.</p>
                            <button class="btn btn-primary" onclick="app.showModal('Add User', usersManager.renderAddForm())">
                                <i class="fas fa-plus"></i> Add First User
                            </button>
                        </div>
                    </div>
                </div>
            `;
        }

        return `
            <div class="card">
                <div class="card-header">
                    <h3><i class="fas fa-users"></i> System Users</h3>
                    <p>${this.users.length} user(s) found</p>
                    <div class="header-actions">
                        <button class="btn btn-success" onclick="app.showModal('Add User', usersManager.renderAddForm())">
                            <i class="fas fa-plus"></i> Add User
                        </button>
                    </div>
                </div>
                <div class="card-body">
                    <div class="table-container">
                        <table class="table">
                            <thead>
                                <tr>
                                    <th>Name</th>
                                    <th>Email</th>
                                    <th>Role</th>
                                    <th>Barangay</th>
                                    <th>Phone</th>
                                    <th>Created</th>
                                    <th>Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                ${this.users.map(user => this.renderUserRow(user)).join('')}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        `;
    }

    renderUserRow(user) {
        const fullName = `${user.first_name || ''} ${user.last_name || ''}`.trim() || 'No name';
        const roleClass = user.role === 'admin' ? 'danger' : 'info';
        const currentUserId = authManager.getCurrentUser()?.id;
        const isCurrentUser = user.id === currentUserId;
        
        return `
            <tr>
                <td>
                    <div class="user-info">
                        <strong>${fullName}</strong>
                        ${isCurrentUser ? '<small class="text-muted">(You)</small>' : ''}
                    </div>
                </td>
                <td>${user.email}</td>
                <td>
                    <span class="badge badge-${roleClass}">
                        ${Utils.capitalizeFirst(user.role)}
                    </span>
                </td>
                <td>${user.barangay || '-'}</td>
                <td>${user.phone || '-'}</td>
                <td>${Utils.formatDate(user.created_at)}</td>
                <td>
                    <div class="action-buttons">
                        <button class="btn btn-sm btn-primary" onclick="usersManager.viewUser('${user.id}')" title="View Details">
                            <i class="fas fa-eye"></i>
                        </button>
                        <button class="btn btn-sm btn-warning" onclick="usersManager.editUser('${user.id}')" title="Edit">
                            <i class="fas fa-edit"></i>
                        </button>
                        ${!isCurrentUser ? `
                        <button class="btn btn-sm btn-danger" onclick="usersManager.deleteUser('${user.id}')" title="Delete">
                            <i class="fas fa-trash"></i>
                        </button>
                        ` : ''}
                    </div>
                </td>
            </tr>
        `;
    }

    renderAddForm() {
        return `
            <form id="add-user-form" class="user-form">
                <div class="form-row">
                    <div class="form-group">
                        <label for="first_name" class="required">First Name</label>
                        <input type="text" id="first_name" name="first_name" required>
                    </div>
                    
                    <div class="form-group">
                        <label for="last_name" class="required">Last Name</label>
                        <input type="text" id="last_name" name="last_name" required>
                    </div>
                </div>
                
                <div class="form-group">
                    <label for="email" class="required">Email Address</label>
                    <input type="email" id="email" name="email" required>
                </div>
                
                <div class="form-group">
                    <label for="password" class="required">Password</label>
                    <input type="password" id="password" name="password" required minlength="6">
                    <div class="form-help">Minimum 6 characters</div>
                </div>
                
                <div class="form-row">
                    <div class="form-group">
                        <label for="role" class="required">Role</label>
                        <select id="role" name="role" required onchange="usersManager.toggleBarangayField()">
                            <option value="">Select role...</option>
                            <option value="admin">Admin</option>
                            <option value="staff">Staff</option>
                        </select>
                    </div>
                    
                    <div class="form-group">
                        <label for="phone">Phone Number</label>
                        <input type="tel" id="phone" name="phone">
                    </div>
                </div>
                
                <div class="form-group" id="barangay-group" style="display: none;">
                    <label for="barangay" class="required">Barangay</label>
                    <select id="barangay" name="barangay">
                        <option value="">Select barangay...</option>
                        ${BARANGAYS.map(barangay => `
                            <option value="${barangay}">${barangay}</option>
                        `).join('')}
                    </select>
                </div>
                
                <div class="form-actions">
                    <button type="button" class="btn btn-secondary" onclick="app.hideModal()">Cancel</button>
                    <button type="submit" class="btn btn-primary">
                        <i class="fas fa-save"></i> Add User
                    </button>
                </div>
            </form>
        `;
    }

    renderEditForm(user) {
        const isCurrentUser = user.id === authManager.getCurrentUser()?.id;
        
        return `
            <form id="edit-user-form" class="user-form">
                <input type="hidden" id="user_id" name="id" value="${user.id}">
                
                <div class="form-row">
                    <div class="form-group">
                        <label for="edit_first_name" class="required">First Name</label>
                        <input type="text" id="edit_first_name" name="first_name" value="${user.first_name || ''}" required>
                    </div>
                    
                    <div class="form-group">
                        <label for="edit_last_name" class="required">Last Name</label>
                        <input type="text" id="edit_last_name" name="last_name" value="${user.last_name || ''}" required>
                    </div>
                </div>
                
                <div class="form-group">
                    <label for="edit_email" class="required">Email Address</label>
                    <input type="email" id="edit_email" name="email" value="${user.email}" required>
                </div>
                
                <div class="form-group">
                    <label for="edit_password">New Password</label>
                    <input type="password" id="edit_password" name="password" minlength="6">
                    <div class="form-help">Leave blank to keep current password</div>
                </div>
                
                <div class="form-row">
                    <div class="form-group">
                        <label for="edit_role" class="required">Role</label>
                        <select id="edit_role" name="role" required onchange="usersManager.toggleEditBarangayField()">
                            <option value="admin" ${user.role === 'admin' ? 'selected' : ''}>Admin</option>
                            <option value="staff" ${user.role === 'staff' ? 'selected' : ''}>Staff</option>
                        </select>
                    </div>
                    
                    <div class="form-group">
                        <label for="edit_phone">Phone Number</label>
                        <input type="tel" id="edit_phone" name="phone" value="${user.phone || ''}">
                    </div>
                </div>
                
                <div class="form-group" id="edit-barangay-group" style="${user.role === 'staff' ? 'display: block;' : 'display: none;'}">
                    <label for="edit_barangay" class="required">Barangay</label>
                    <select id="edit_barangay" name="barangay">
                        <option value="">Select barangay...</option>
                        ${BARANGAYS.map(barangay => `
                            <option value="${barangay}" ${barangay === user.barangay ? 'selected' : ''}>${barangay}</option>
                        `).join('')}
                    </select>
                </div>
                
                <div class="form-actions">
                    <button type="button" class="btn btn-secondary" onclick="app.hideModal()">Cancel</button>
                    <button type="submit" class="btn btn-primary">
                        <i class="fas fa-save"></i> Update User
                    </button>
                </div>
            </form>
        `;
    }

    renderUserDetails(user) {
        const fullName = `${user.first_name || ''} ${user.last_name || ''}`.trim() || 'No name';
        const roleClass = user.role === 'admin' ? 'danger' : 'info';
        const isCurrentUser = user.id === authManager.getCurrentUser()?.id;
        
        return `
            <div class="user-details">
                <div class="user-header">
                    <div class="user-avatar">
                        <i class="fas fa-user"></i>
                    </div>
                    <div class="user-info">
                        <h3>${fullName}</h3>
                        <p class="user-email">${user.email}</p>
                        <p class="user-role">
                            <span class="badge badge-${roleClass}">${Utils.capitalizeFirst(user.role)}</span>
                            ${isCurrentUser ? '<span class="badge badge-info">Current User</span>' : ''}
                        </p>
                    </div>
                </div>
                
                <div class="user-details-grid">
                    <div class="detail-section">
                        <h4><i class="fas fa-info-circle"></i> Personal Information</h4>
                        <div class="detail-item">
                            <label>First Name:</label>
                            <span>${user.first_name || 'Not provided'}</span>
                        </div>
                        <div class="detail-item">
                            <label>Last Name:</label>
                            <span>${user.last_name || 'Not provided'}</span>
                        </div>
                        <div class="detail-item">
                            <label>Email:</label>
                            <span>${user.email}</span>
                        </div>
                        <div class="detail-item">
                            <label>Phone:</label>
                            <span>${user.phone || 'Not provided'}</span>
                        </div>
                    </div>
                    
                    <div class="detail-section">
                        <h4><i class="fas fa-cog"></i> System Information</h4>
                        <div class="detail-item">
                            <label>Role:</label>
                            <span class="badge badge-${roleClass}">${Utils.capitalizeFirst(user.role)}</span>
                        </div>
                        <div class="detail-item">
                            <label>Barangay:</label>
                            <span>${user.barangay || 'Not applicable'}</span>
                        </div>
                        <div class="detail-item">
                            <label>Created:</label>
                            <span>${Utils.formatDateTime(user.created_at)}</span>
                        </div>
                        <div class="detail-item">
                            <label>Last Updated:</label>
                            <span>${Utils.formatDateTime(user.updated_at)}</span>
                        </div>
                    </div>
                </div>
                
                <div class="user-actions">
                    <button class="btn btn-warning" onclick="usersManager.editUser('${user.id}')">
                        <i class="fas fa-edit"></i> Edit User
                    </button>
                    ${!isCurrentUser ? `
                    <button class="btn btn-danger" onclick="usersManager.deleteUser('${user.id}')">
                        <i class="fas fa-trash"></i> Delete User
                    </button>
                    ` : ''}
                </div>
            </div>
        `;
    }

    async loadUsers() {
        try {
            const { data, error } = await dbManager.getUsers();
            if (error) throw error;
            
            this.users = data || [];
        } catch (error) {
            console.error('Error loading users:', error);
            Utils.showNotification('Error loading users: ' + error.message, 'error');
        }
    }

    async viewUser(id) {
        try {
            const user = this.users.find(u => u.id === id);
            if (!user) {
                Utils.showNotification('User not found', 'error');
                return;
            }
            
            app.showModal('User Details', this.renderUserDetails(user));
        } catch (error) {
            Utils.showNotification('Error loading user details: ' + error.message, 'error');
        }
    }

    async editUser(id) {
        try {
            const user = this.users.find(u => u.id === id);
            if (!user) {
                Utils.showNotification('User not found', 'error');
                return;
            }
            
            app.showModal('Edit User', this.renderEditForm(user));
            
            // Setup form submission
            setTimeout(() => {
                const form = document.getElementById('edit-user-form');
                if (form) {
                    form.addEventListener('submit', (e) => this.handleEditUser(e, id));
                }
            }, 100);
        } catch (error) {
            Utils.showNotification('Error loading user for editing: ' + error.message, 'error');
        }
    }

    async deleteUser(id) {
        const user = this.users.find(u => u.id === id);
        if (!user) {
            Utils.showNotification('User not found', 'error');
            return;
        }

        const fullName = `${user.first_name || ''} ${user.last_name || ''}`.trim() || user.email;
        
        if (!confirm(`Are you sure you want to delete user "${fullName}"? This action cannot be undone.`)) {
            return;
        }
        
        try {
            const { error } = await dbManager.deleteUser(id);
            if (error) throw error;
            
            Utils.showNotification('User deleted successfully', 'success');
            this.loadUsers().then(() => {
                app.refreshCurrentPage();
            });
        } catch (error) {
            Utils.showNotification('Error deleting user: ' + error.message, 'error');
        }
    }

    toggleBarangayField() {
        const roleSelect = document.getElementById('role');
        const barangayGroup = document.getElementById('barangay-group');
        const barangaySelect = document.getElementById('barangay');
        
        if (roleSelect && barangayGroup && barangaySelect) {
            if (roleSelect.value === 'staff') {
                barangayGroup.style.display = 'block';
                barangaySelect.required = true;
            } else {
                barangayGroup.style.display = 'none';
                barangaySelect.required = false;
                barangaySelect.value = '';
            }
        }
    }

    toggleEditBarangayField() {
        const roleSelect = document.getElementById('edit_role');
        const barangayGroup = document.getElementById('edit-barangay-group');
        const barangaySelect = document.getElementById('edit_barangay');
        
        if (roleSelect && barangayGroup && barangaySelect) {
            if (roleSelect.value === 'staff') {
                barangayGroup.style.display = 'block';
                barangaySelect.required = true;
            } else {
                barangayGroup.style.display = 'none';
                barangaySelect.required = false;
                barangaySelect.value = '';
            }
        }
    }

    // Form handlers
    async handleAddUser(e) {
        e.preventDefault();
        
        const formData = Utils.serializeForm(e.target);
        
        // Validate required fields
        if (!Utils.validateRequired(formData.first_name) || 
            !Utils.validateRequired(formData.last_name) ||
            !Utils.validateRequired(formData.email) ||
            !Utils.validateRequired(formData.password) ||
            !Utils.validateRequired(formData.role)) {
            Utils.showNotification('Please fill in all required fields', 'warning');
            return;
        }
        
        // Validate email
        if (!Utils.validateEmail(formData.email)) {
            Utils.showNotification('Please enter a valid email address', 'warning');
            return;
        }
        
        // Validate password
        if (formData.password.length < 6) {
            Utils.showNotification('Password must be at least 6 characters long', 'warning');
            return;
        }
        
        // Validate barangay for staff
        if (formData.role === 'staff' && !formData.barangay) {
            Utils.showNotification('Please select a barangay for staff users', 'warning');
            return;
        }
        
        // Clear barangay for admin users
        if (formData.role === 'admin') {
            formData.barangay = null;
        }
        
        try {
            const { data, error } = await dbManager.createUser(formData);
            if (error) throw error;
            
            Utils.showNotification('User added successfully', 'success');
            app.hideModal();
            this.loadUsers().then(() => {
                app.refreshCurrentPage();
            });
        } catch (error) {
            Utils.showNotification('Error adding user: ' + error.message, 'error');
        }
    }

    async handleEditUser(e, id) {
        e.preventDefault();
        
        const formData = Utils.serializeForm(e.target);
        
        // Validate required fields
        if (!Utils.validateRequired(formData.first_name) || 
            !Utils.validateRequired(formData.last_name) ||
            !Utils.validateRequired(formData.email) ||
            !Utils.validateRequired(formData.role)) {
            Utils.showNotification('Please fill in all required fields', 'warning');
            return;
        }
        
        // Validate email
        if (!Utils.validateEmail(formData.email)) {
            Utils.showNotification('Please enter a valid email address', 'warning');
            return;
        }
        
        // Validate password if provided
        if (formData.password && formData.password.length < 6) {
            Utils.showNotification('Password must be at least 6 characters long', 'warning');
            return;
        }
        
        // Validate barangay for staff
        if (formData.role === 'staff' && !formData.barangay) {
            Utils.showNotification('Please select a barangay for staff users', 'warning');
            return;
        }
        
        // Clear barangay for admin users
        if (formData.role === 'admin') {
            formData.barangay = null;
        }
        
        // Remove empty password
        if (!formData.password) {
            delete formData.password;
        }
        
        try {
            const { data, error } = await dbManager.updateUser(id, formData);
            if (error) throw error;
            
            Utils.showNotification('User updated successfully', 'success');
            app.hideModal();
            this.loadUsers().then(() => {
                app.refreshCurrentPage();
            });
        } catch (error) {
            Utils.showNotification('Error updating user: ' + error.message, 'error');
        }
    }
}

// Initialize users manager
const usersManager = new UsersManager();

// Setup form handlers when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    // Add user form handler
    document.addEventListener('submit', (e) => {
        if (e.target.id === 'add-user-form') {
            usersManager.handleAddUser(e);
        }
    });
});

// Export for use in other modules
window.usersManager = usersManager;
