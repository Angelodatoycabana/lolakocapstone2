// Seniors Management Module
class SeniorsManager {
    constructor() {
        this.seniors = [];
        this.filters = {
            classification: '',
            has_benefit: '',
            barangay: '',
            search: ''
        };
    }

    async render() {
        try {
            await this.loadSeniors();
            
            return `
                <div class="seniors-page">
                    ${this.renderFilters()}
                    ${this.renderSeniorsTable()}
                </div>
            `;
        } catch (error) {
            console.error('Error rendering seniors page:', error);
            return `
                <div class="error-message">
                    <i class="fas fa-exclamation-triangle"></i>
                    Error loading seniors: ${error.message}
                </div>
            `;
        }
    }

    renderFilters() {
        const isAdmin = authManager.isAdmin();
        
        return `
            <div class="filter-form">
                <div class="form-row">
                    <div class="form-group">
                        <label for="search-seniors">Search</label>
                        <input type="text" id="search-seniors" placeholder="Search by name, address, or phone..." 
                               value="${this.filters.search}">
                    </div>
                    
                    <div class="form-group">
                        <label for="filter-classification">Classification</label>
                        <select id="filter-classification">
                            <option value="">All Classifications</option>
                            <option value="local" ${this.filters.classification === 'local' ? 'selected' : ''}>Local</option>
                            <option value="national" ${this.filters.classification === 'national' ? 'selected' : ''}>National</option>
                        </select>
                    </div>
                    
                    <div class="form-group">
                        <label for="filter-benefit">Benefit Status</label>
                        <select id="filter-benefit">
                            <option value="">All</option>
                            <option value="true" ${this.filters.has_benefit === 'true' ? 'selected' : ''}>With Benefits</option>
                            <option value="false" ${this.filters.has_benefit === 'false' ? 'selected' : ''}>Without Benefits</option>
                        </select>
                    </div>
                    
                    ${isAdmin ? `
                    <div class="form-group">
                        <label for="filter-barangay">Barangay</label>
                        <select id="filter-barangay">
                            <option value="">All Barangays</option>
                            ${BARANGAYS.map(barangay => `
                                <option value="${barangay}" ${this.filters.barangay === barangay ? 'selected' : ''}>
                                    ${barangay}
                                </option>
                            `).join('')}
                        </select>
                    </div>
                    ` : ''}
                </div>
                
                <div class="filter-actions">
                    <button class="btn btn-primary" onclick="seniorsManager.applyFilters()">
                        <i class="fas fa-filter"></i> Apply Filters
                    </button>
                    <button class="btn btn-secondary" onclick="seniorsManager.clearFilters()">
                        <i class="fas fa-times"></i> Clear
                    </button>
                    <button class="btn btn-success" onclick="app.showModal('Add Senior Citizen', seniorsManager.renderAddForm())">
                        <i class="fas fa-plus"></i> Add Senior
                    </button>
                </div>
            </div>
        `;
    }

    renderSeniorsTable() {
        if (this.seniors.length === 0) {
            return `
                <div class="card">
                    <div class="card-body">
                        <div class="empty-state">
                            <i class="fas fa-users"></i>
                            <h3>No Senior Citizens Found</h3>
                            <p>No seniors match your current filters, or no seniors have been registered yet.</p>
                            <button class="btn btn-primary" onclick="app.showModal('Add Senior Citizen', seniorsManager.renderAddForm())">
                                <i class="fas fa-plus"></i> Add First Senior
                            </button>
                        </div>
                    </div>
                </div>
            `;
        }

        return `
            <div class="card">
                <div class="card-header">
                    <h3><i class="fas fa-users"></i> Senior Citizens</h3>
                    <p>${this.seniors.length} senior(s) found</p>
                </div>
                <div class="card-body">
                    <div class="table-container">
                        <table class="table">
                            <thead>
                                <tr>
                                    <th>Name</th>
                                    <th>Age</th>
                                    <th>Barangay</th>
                                    <th>Classification</th>
                                    <th>Benefit Status</th>
                                    <th>Phone</th>
                                    <th>Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                ${this.seniors.map(senior => this.renderSeniorRow(senior)).join('')}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        `;
    }

    renderSeniorRow(senior) {
        const age = Utils.getAge(senior.birthdate);
        const fullName = `${senior.first_name} ${senior.middle_name || ''} ${senior.last_name}`.trim();
        const benefitStatus = senior.has_benefit ? 
            '<span class="badge badge-success">With Benefits</span>' : 
            '<span class="badge badge-warning">No Benefits</span>';
        
        return `
            <tr>
                <td>
                    <div class="senior-info">
                        <strong>${fullName}</strong>
                        <small class="text-muted">${senior.address || 'No address'}</small>
                    </div>
                </td>
                <td>${age} years</td>
                <td>${senior.barangay}</td>
                <td>
                    <span class="badge badge-${senior.classification === 'local' ? 'primary' : 'info'}">
                        ${Utils.capitalizeFirst(senior.classification)}
                    </span>
                </td>
                <td>${benefitStatus}</td>
                <td>${senior.phone || 'No phone'}</td>
                <td>
                    <div class="action-buttons">
                        <button class="btn btn-sm btn-primary" onclick="seniorsManager.viewSenior('${senior.id}')" title="View Details">
                            <i class="fas fa-eye"></i>
                        </button>
                        <button class="btn btn-sm btn-warning" onclick="seniorsManager.editSenior('${senior.id}')" title="Edit">
                            <i class="fas fa-edit"></i>
                        </button>
                        <button class="btn btn-sm btn-info" onclick="seniorsManager.generateSeniorID('${senior.id}')" title="Generate ID">
                            <i class="fas fa-id-card"></i>
                        </button>
                        <button class="btn btn-sm btn-danger" onclick="seniorsManager.deleteSenior('${senior.id}')" title="Delete">
                            <i class="fas fa-trash"></i>
                        </button>
                    </div>
                </td>
            </tr>
        `;
    }

    renderAddForm() {
        const isAdmin = authManager.isAdmin();
        const userBarangay = authManager.getBarangay();
        
        return `
            <form id="add-senior-form" class="senior-form">
                <div class="form-row">
                    <div class="form-group">
                        <label for="first_name" class="required">First Name</label>
                        <input type="text" id="first_name" name="first_name" required>
                    </div>
                    
                    <div class="form-group">
                        <label for="middle_name">Middle Name</label>
                        <input type="text" id="middle_name" name="middle_name">
                    </div>
                    
                    <div class="form-group">
                        <label for="last_name" class="required">Last Name</label>
                        <input type="text" id="last_name" name="last_name" required>
                    </div>
                </div>
                
                <div class="form-row">
                    <div class="form-group">
                        <label for="birthdate" class="required">Birth Date</label>
                        <input type="date" id="birthdate" name="birthdate" required>
                    </div>
                    
                    <div class="form-group">
                        <label for="barangay" class="required">Barangay</label>
                        <select id="barangay" name="barangay" required>
                            ${BARANGAYS.map(barangay => `
                                <option value="${barangay}" ${!isAdmin && barangay === userBarangay ? 'selected' : ''}>
                                    ${barangay}
                                </option>
                            `).join('')}
                        </select>
                    </div>
                    
                    <div class="form-group">
                        <label for="classification" class="required">Classification</label>
                        <select id="classification" name="classification" required>
                            <option value="local">Local</option>
                            <option value="national">National</option>
                        </select>
                    </div>
                </div>
                
                <div class="form-group">
                    <label for="address">Address</label>
                    <textarea id="address" name="address" rows="3"></textarea>
                </div>
                
                <div class="form-row">
                    <div class="form-group">
                        <label for="phone">Phone Number</label>
                        <input type="tel" id="phone" name="phone">
                    </div>
                    
                    <div class="form-group">
                        <label for="email">Email Address</label>
                        <input type="email" id="email" name="email">
                    </div>
                </div>
                
                <div class="form-row">
                    <div class="form-group">
                        <label for="emergency_contact_name">Emergency Contact Name</label>
                        <input type="text" id="emergency_contact_name" name="emergency_contact_name">
                    </div>
                    
                    <div class="form-group">
                        <label for="emergency_contact_phone">Emergency Contact Phone</label>
                        <input type="tel" id="emergency_contact_phone" name="emergency_contact_phone">
                    </div>
                </div>
                
                <div class="form-actions">
                    <button type="button" class="btn btn-secondary" onclick="app.hideModal()">Cancel</button>
                    <button type="submit" class="btn btn-primary">
                        <i class="fas fa-save"></i> Save Senior
                    </button>
                </div>
            </form>
        `;
    }

    renderEditForm(senior) {
        return `
            <form id="edit-senior-form" class="senior-form">
                <input type="hidden" id="senior_id" name="id" value="${senior.id}">
                
                <div class="form-row">
                    <div class="form-group">
                        <label for="edit_first_name" class="required">First Name</label>
                        <input type="text" id="edit_first_name" name="first_name" value="${senior.first_name}" required>
                    </div>
                    
                    <div class="form-group">
                        <label for="edit_middle_name">Middle Name</label>
                        <input type="text" id="edit_middle_name" name="middle_name" value="${senior.middle_name || ''}">
                    </div>
                    
                    <div class="form-group">
                        <label for="edit_last_name" class="required">Last Name</label>
                        <input type="text" id="edit_last_name" name="last_name" value="${senior.last_name}" required>
                    </div>
                </div>
                
                <div class="form-row">
                    <div class="form-group">
                        <label for="edit_birthdate" class="required">Birth Date</label>
                        <input type="date" id="edit_birthdate" name="birthdate" value="${Utils.formatDateForInput(senior.birthdate)}" required>
                    </div>
                    
                    <div class="form-group">
                        <label for="edit_barangay" class="required">Barangay</label>
                        <select id="edit_barangay" name="barangay" required>
                            ${BARANGAYS.map(barangay => `
                                <option value="${barangay}" ${barangay === senior.barangay ? 'selected' : ''}>
                                    ${barangay}
                                </option>
                            `).join('')}
                        </select>
                    </div>
                    
                    <div class="form-group">
                        <label for="edit_classification" class="required">Classification</label>
                        <select id="edit_classification" name="classification" required>
                            <option value="local" ${senior.classification === 'local' ? 'selected' : ''}>Local</option>
                            <option value="national" ${senior.classification === 'national' ? 'selected' : ''}>National</option>
                        </select>
                    </div>
                </div>
                
                <div class="form-group">
                    <label for="edit_address">Address</label>
                    <textarea id="edit_address" name="address" rows="3">${senior.address || ''}</textarea>
                </div>
                
                <div class="form-row">
                    <div class="form-group">
                        <label for="edit_phone">Phone Number</label>
                        <input type="tel" id="edit_phone" name="phone" value="${senior.phone || ''}">
                    </div>
                    
                    <div class="form-group">
                        <label for="edit_email">Email Address</label>
                        <input type="email" id="edit_email" name="email" value="${senior.email || ''}">
                    </div>
                </div>
                
                <div class="form-row">
                    <div class="form-group">
                        <label for="edit_emergency_contact_name">Emergency Contact Name</label>
                        <input type="text" id="edit_emergency_contact_name" name="emergency_contact_name" value="${senior.emergency_contact_name || ''}">
                    </div>
                    
                    <div class="form-group">
                        <label for="edit_emergency_contact_phone">Emergency Contact Phone</label>
                        <input type="tel" id="edit_emergency_contact_phone" name="emergency_contact_phone" value="${senior.emergency_contact_phone || ''}">
                    </div>
                </div>
                
                <div class="form-actions">
                    <button type="button" class="btn btn-secondary" onclick="app.hideModal()">Cancel</button>
                    <button type="submit" class="btn btn-primary">
                        <i class="fas fa-save"></i> Update Senior
                    </button>
                </div>
            </form>
        `;
    }

    renderSeniorDetails(senior) {
        const age = Utils.getAge(senior.birthdate);
        const fullName = `${senior.first_name} ${senior.middle_name || ''} ${senior.last_name}`.trim();
        
        return `
            <div class="senior-details">
                <div class="senior-header">
                    <div class="senior-avatar">
                        <i class="fas fa-user"></i>
                    </div>
                    <div class="senior-info">
                        <h3>${fullName}</h3>
                        <p class="senior-age">${age} years old</p>
                        <p class="senior-location">${senior.barangay} Barangay</p>
                    </div>
                </div>
                
                <div class="senior-details-grid">
                    <div class="detail-section">
                        <h4><i class="fas fa-info-circle"></i> Personal Information</h4>
                        <div class="detail-item">
                            <label>Birth Date:</label>
                            <span>${Utils.formatDate(senior.birthdate)}</span>
                        </div>
                        <div class="detail-item">
                            <label>Classification:</label>
                            <span class="badge badge-${senior.classification === 'local' ? 'primary' : 'info'}">
                                ${Utils.capitalizeFirst(senior.classification)}
                            </span>
                        </div>
                        <div class="detail-item">
                            <label>Address:</label>
                            <span>${senior.address || 'No address provided'}</span>
                        </div>
                    </div>
                    
                    <div class="detail-section">
                        <h4><i class="fas fa-phone"></i> Contact Information</h4>
                        <div class="detail-item">
                            <label>Phone:</label>
                            <span>${senior.phone || 'No phone number'}</span>
                        </div>
                        <div class="detail-item">
                            <label>Email:</label>
                            <span>${senior.email || 'No email address'}</span>
                        </div>
                        <div class="detail-item">
                            <label>Emergency Contact:</label>
                            <span>${senior.emergency_contact_name || 'Not provided'}</span>
                        </div>
                        <div class="detail-item">
                            <label>Emergency Phone:</label>
                            <span>${senior.emergency_contact_phone || 'Not provided'}</span>
                        </div>
                    </div>
                    
                    <div class="detail-section">
                        <h4><i class="fas fa-gift"></i> Benefits Status</h4>
                        <div class="detail-item">
                            <label>Status:</label>
                            <span class="badge badge-${senior.has_benefit ? 'success' : 'warning'}">
                                ${senior.has_benefit ? 'With Benefits' : 'No Benefits'}
                            </span>
                        </div>
                        <div class="detail-item">
                            <label>Registration Date:</label>
                            <span>${Utils.formatDate(senior.created_at)}</span>
                        </div>
                    </div>
                </div>
                
                <div class="detail-actions">
                    <button class="btn btn-warning" onclick="seniorsManager.editSenior('${senior.id}')">
                        <i class="fas fa-edit"></i> Edit Senior
                    </button>
                    <button class="btn btn-info" onclick="seniorsManager.generateSeniorID('${senior.id}')">
                        <i class="fas fa-id-card"></i> Generate ID
                    </button>
                    <button class="btn btn-success" onclick="benefitsManager.showAddBenefitForm('${senior.id}')">
                        <i class="fas fa-gift"></i> Add Benefit
                    </button>
                </div>
            </div>
        `;
    }

    async loadSeniors() {
        try {
            const { data, error } = await dbManager.getSeniors(this.filters);
            if (error) throw error;
            
            this.seniors = data || [];
            
            // Apply client-side search filter
            if (this.filters.search) {
                const searchTerm = this.filters.search.toLowerCase();
                this.seniors = this.seniors.filter(senior => {
                    const fullName = `${senior.first_name} ${senior.middle_name || ''} ${senior.last_name}`.toLowerCase();
                    return fullName.includes(searchTerm) ||
                           (senior.address && senior.address.toLowerCase().includes(searchTerm)) ||
                           (senior.phone && senior.phone.includes(searchTerm));
                });
            }
        } catch (error) {
            console.error('Error loading seniors:', error);
            Utils.showNotification('Error loading seniors: ' + error.message, 'error');
        }
    }

    applyFilters() {
        const searchInput = document.getElementById('search-seniors');
        const classificationSelect = document.getElementById('filter-classification');
        const benefitSelect = document.getElementById('filter-benefit');
        const barangaySelect = document.getElementById('filter-barangay');
        
        this.filters.search = searchInput ? searchInput.value : '';
        this.filters.classification = classificationSelect ? classificationSelect.value : '';
        this.filters.has_benefit = benefitSelect ? benefitSelect.value : '';
        this.filters.barangay = barangaySelect ? barangaySelect.value : '';
        
        this.loadSeniors().then(() => {
            app.refreshCurrentPage();
        });
    }

    clearFilters() {
        this.filters = {
            classification: '',
            has_benefit: '',
            barangay: '',
            search: ''
        };
        
        // Reset form inputs
        const searchInput = document.getElementById('search-seniors');
        const classificationSelect = document.getElementById('filter-classification');
        const benefitSelect = document.getElementById('filter-benefit');
        const barangaySelect = document.getElementById('filter-barangay');
        
        if (searchInput) searchInput.value = '';
        if (classificationSelect) classificationSelect.value = '';
        if (benefitSelect) benefitSelect.value = '';
        if (barangaySelect) barangaySelect.value = '';
        
        this.loadSeniors().then(() => {
            app.refreshCurrentPage();
        });
    }

    async viewSenior(id) {
        try {
            const { data, error } = await dbManager.getSenior(id);
            if (error) throw error;
            
            app.showModal('Senior Details', this.renderSeniorDetails(data));
        } catch (error) {
            Utils.showNotification('Error loading senior details: ' + error.message, 'error');
        }
    }

    async editSenior(id) {
        try {
            const { data, error } = await dbManager.getSenior(id);
            if (error) throw error;
            
            app.showModal('Edit Senior Citizen', this.renderEditForm(data));
            
            // Setup form submission
            setTimeout(() => {
                const form = document.getElementById('edit-senior-form');
                if (form) {
                    form.addEventListener('submit', (e) => this.handleEditSenior(e, id));
                }
            }, 100);
        } catch (error) {
            Utils.showNotification('Error loading senior for editing: ' + error.message, 'error');
        }
    }

    async deleteSenior(id) {
        if (!confirm('Are you sure you want to delete this senior citizen? This action cannot be undone.')) {
            return;
        }
        
        try {
            const { error } = await dbManager.deleteSenior(id);
            if (error) throw error;
            
            Utils.showNotification('Senior citizen deleted successfully', 'success');
            this.loadSeniors().then(() => {
                app.refreshCurrentPage();
            });
        } catch (error) {
            Utils.showNotification('Error deleting senior: ' + error.message, 'error');
        }
    }

    async generateSeniorID(id = null) {
        if (id) {
            // Generate ID for specific senior
            try {
                const { data, error } = await dbManager.getSenior(id);
                if (error) throw error;
                
                this.showSeniorIDModal(data);
            } catch (error) {
                Utils.showNotification('Error loading senior for ID generation: ' + error.message, 'error');
            }
        } else {
            // Show senior selection modal
            app.showModal('Select Senior for ID Generation', this.renderSeniorSelectionForm());
        }
    }

    renderSeniorSelectionForm() {
        return `
            <div class="senior-selection">
                <div class="form-group">
                    <label for="select-senior">Select Senior Citizen</label>
                    <select id="select-senior" class="form-control">
                        <option value="">Choose a senior...</option>
                        ${this.seniors.map(senior => `
                            <option value="${senior.id}">
                                ${senior.first_name} ${senior.middle_name || ''} ${senior.last_name} - ${senior.barangay}
                            </option>
                        `).join('')}
                    </select>
                </div>
                
                <div class="form-actions">
                    <button type="button" class="btn btn-secondary" onclick="app.hideModal()">Cancel</button>
                    <button type="button" class="btn btn-primary" onclick="seniorsManager.generateSelectedSeniorID()">
                        <i class="fas fa-id-card"></i> Generate ID
                    </button>
                </div>
            </div>
        `;
    }

    async generateSelectedSeniorID() {
        const selectElement = document.getElementById('select-senior');
        const selectedId = selectElement ? selectElement.value : null;
        
        if (!selectedId) {
            Utils.showNotification('Please select a senior citizen', 'warning');
            return;
        }
        
        await this.generateSeniorID(selectedId);
    }

    showSeniorIDModal(senior) {
        const fullName = `${senior.first_name} ${senior.middle_name || ''} ${senior.last_name}`.trim();
        const age = Utils.getAge(senior.birthdate);
        
        const idContent = `
            <div class="senior-id-preview" id="senior-id-card">
                <div class="senior-id-header">
                    <h2>REPUBLIC OF THE PHILIPPINES</h2>
                    <h3>OFFICE OF SENIOR CITIZEN AFFAIRS</h3>
                    <h4>MANOLO FORTICH, BUKIDNON</h4>
                </div>
                
                <div class="senior-id-photo">
                    <i class="fas fa-user"></i>
                </div>
                
                <div class="senior-id-info">
                    <h3>${fullName}</h3>
                    <p><strong>Age:</strong> ${age} years old</p>
                    <p><strong>Address:</strong> ${senior.address || 'Not provided'}</p>
                    <p><strong>Barangay:</strong> ${senior.barangay}</p>
                    <p><strong>Classification:</strong> ${Utils.capitalizeFirst(senior.classification)}</p>
                    <p><strong>ID No:</strong> ${senior.id.substring(0, 8).toUpperCase()}</p>
                </div>
                
                <div class="senior-id-footer">
                    <p>This ID is valid for senior citizen benefits and services.</p>
                    <p>Issued on: ${Utils.formatDate(new Date())}</p>
                </div>
            </div>
            
            <div class="form-actions">
                <button type="button" class="btn btn-secondary" onclick="app.hideModal()">Close</button>
                <button type="button" class="btn btn-primary" onclick="seniorsManager.printSeniorID()">
                    <i class="fas fa-print"></i> Print ID
                </button>
            </div>
        `;
        
        app.showModal('Senior Citizen ID', idContent);
    }

    printSeniorID() {
        const idCard = document.getElementById('senior-id-card');
        if (idCard) {
            Utils.printElement(idCard);
        }
    }

    // Form handlers
    async handleAddSenior(e) {
        e.preventDefault();
        
        const formData = Utils.serializeForm(e.target);
        
        // Validate required fields
        if (!Utils.validateRequired(formData.first_name) || 
            !Utils.validateRequired(formData.last_name) ||
            !Utils.validateRequired(formData.birthdate) ||
            !Utils.validateRequired(formData.barangay)) {
            Utils.showNotification('Please fill in all required fields', 'warning');
            return;
        }
        
        // Validate age
        if (!Utils.validateAge(formData.birthdate)) {
            Utils.showNotification('Senior must be at least 60 years old', 'warning');
            return;
        }
        
        // Validate email if provided
        if (formData.email && !Utils.validateEmail(formData.email)) {
            Utils.showNotification('Please enter a valid email address', 'warning');
            return;
        }
        
        // Validate phone if provided
        if (formData.phone && !Utils.validatePhone(formData.phone)) {
            Utils.showNotification('Please enter a valid phone number', 'warning');
            return;
        }
        
        try {
            const { data, error } = await dbManager.createSenior(formData);
            if (error) throw error;
            
            Utils.showNotification('Senior citizen added successfully', 'success');
            app.hideModal();
            this.loadSeniors().then(() => {
                app.refreshCurrentPage();
            });
        } catch (error) {
            Utils.showNotification('Error adding senior: ' + error.message, 'error');
        }
    }

    async handleEditSenior(e, id) {
        e.preventDefault();
        
        const formData = Utils.serializeForm(e.target);
        
        // Validate required fields
        if (!Utils.validateRequired(formData.first_name) || 
            !Utils.validateRequired(formData.last_name) ||
            !Utils.validateRequired(formData.birthdate) ||
            !Utils.validateRequired(formData.barangay)) {
            Utils.showNotification('Please fill in all required fields', 'warning');
            return;
        }
        
        // Validate age
        if (!Utils.validateAge(formData.birthdate)) {
            Utils.showNotification('Senior must be at least 60 years old', 'warning');
            return;
        }
        
        // Validate email if provided
        if (formData.email && !Utils.validateEmail(formData.email)) {
            Utils.showNotification('Please enter a valid email address', 'warning');
            return;
        }
        
        // Validate phone if provided
        if (formData.phone && !Utils.validatePhone(formData.phone)) {
            Utils.showNotification('Please enter a valid phone number', 'warning');
            return;
        }
        
        try {
            const { data, error } = await dbManager.updateSenior(id, formData);
            if (error) throw error;
            
            Utils.showNotification('Senior citizen updated successfully', 'success');
            app.hideModal();
            this.loadSeniors().then(() => {
                app.refreshCurrentPage();
            });
        } catch (error) {
            Utils.showNotification('Error updating senior: ' + error.message, 'error');
        }
    }
}

// Initialize seniors manager
const seniorsManager = new SeniorsManager();

// Setup form handlers when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    // Add senior form handler
    document.addEventListener('submit', (e) => {
        if (e.target.id === 'add-senior-form') {
            seniorsManager.handleAddSenior(e);
        }
    });
});

// Export for use in other modules
window.seniorsManager = seniorsManager;
