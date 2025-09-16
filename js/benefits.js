// Benefits Management Module
class BenefitsManager {
    constructor() {
        this.benefits = [];
        this.filters = {
            benefit_name: '',
            benefit_type: '',
            barangay: '',
            search: ''
        };
    }

    async render() {
        try {
            await this.loadBenefits();
            
            return `
                <div class="benefits-page">
                    ${this.renderFilters()}
                    ${this.renderBenefitsTable()}
                </div>
            `;
        } catch (error) {
            console.error('Error rendering benefits page:', error);
            return `
                <div class="error-message">
                    <i class="fas fa-exclamation-triangle"></i>
                    Error loading benefits: ${error.message}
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
                        <label for="search-benefits">Search</label>
                        <input type="text" id="search-benefits" placeholder="Search by senior name, benefit name..." 
                               value="${this.filters.search}">
                    </div>
                    
                    <div class="form-group">
                        <label for="filter-benefit-name">Benefit Name</label>
                        <select id="filter-benefit-name">
                            <option value="">All Benefits</option>
                            <option value="Social Pension" ${this.filters.benefit_name === 'Social Pension' ? 'selected' : ''}>Social Pension</option>
                            <option value="Health Benefits" ${this.filters.benefit_name === 'Health Benefits' ? 'selected' : ''}>Health Benefits</option>
                            <option value="Food Assistance" ${this.filters.benefit_name === 'Food Assistance' ? 'selected' : ''}>Food Assistance</option>
                            <option value="Transportation" ${this.filters.benefit_name === 'Transportation' ? 'selected' : ''}>Transportation</option>
                            <option value="Other" ${this.filters.benefit_name === 'Other' ? 'selected' : ''}>Other</option>
                        </select>
                    </div>
                    
                    <div class="form-group">
                        <label for="filter-benefit-type">Benefit Type</label>
                        <select id="filter-benefit-type">
                            <option value="">All Types</option>
                            <option value="cash" ${this.filters.benefit_type === 'cash' ? 'selected' : ''}>Cash</option>
                            <option value="goods" ${this.filters.benefit_type === 'goods' ? 'selected' : ''}>Goods</option>
                            <option value="services" ${this.filters.benefit_type === 'services' ? 'selected' : ''}>Services</option>
                            <option value="other" ${this.filters.benefit_type === 'other' ? 'selected' : ''}>Other</option>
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
                    <button class="btn btn-primary" onclick="benefitsManager.applyFilters()">
                        <i class="fas fa-filter"></i> Apply Filters
                    </button>
                    <button class="btn btn-secondary" onclick="benefitsManager.clearFilters()">
                        <i class="fas fa-times"></i> Clear
                    </button>
                    <button class="btn btn-success" onclick="app.showModal('Distribute Benefit', benefitsManager.renderAddForm())">
                        <i class="fas fa-plus"></i> Distribute Benefit
                    </button>
                </div>
            </div>
        `;
    }

    renderBenefitsTable() {
        if (this.benefits.length === 0) {
            return `
                <div class="card">
                    <div class="card-body">
                        <div class="empty-state">
                            <i class="fas fa-gift"></i>
                            <h3>No Benefits Found</h3>
                            <p>No benefits match your current filters, or no benefits have been distributed yet.</p>
                            <button class="btn btn-primary" onclick="app.showModal('Distribute Benefit', benefitsManager.renderAddForm())">
                                <i class="fas fa-plus"></i> Distribute First Benefit
                            </button>
                        </div>
                    </div>
                </div>
            `;
        }

        return `
            <div class="card">
                <div class="card-header">
                    <h3><i class="fas fa-gift"></i> Benefits Distribution</h3>
                    <p>${this.benefits.length} benefit(s) found</p>
                </div>
                <div class="card-body">
                    <div class="table-container">
                        <table class="table">
                            <thead>
                                <tr>
                                    <th>Senior Name</th>
                                    <th>Benefit Name</th>
                                    <th>Type</th>
                                    <th>Amount</th>
                                    <th>Date Given</th>
                                    <th>Given By</th>
                                    <th>Barangay</th>
                                    <th>Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                ${this.benefits.map(benefit => this.renderBenefitRow(benefit)).join('')}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        `;
    }

    renderBenefitRow(benefit) {
        const senior = benefit.seniors;
        const fullName = `${senior.first_name} ${senior.middle_name || ''} ${senior.last_name}`.trim();
        const givenBy = benefit.given_by_first_name ? 
            `${benefit.given_by_first_name} ${benefit.given_by_last_name}` : 
            'Unknown';
        const amount = benefit.amount ? `₱${parseFloat(benefit.amount).toLocaleString()}` : '-';
        const typeClass = this.getBenefitTypeClass(benefit.benefit_type);
        
        return `
            <tr>
                <td>
                    <div class="senior-info">
                        <strong>${fullName}</strong>
                        <small class="text-muted">${senior.barangay}</small>
                    </div>
                </td>
                <td>${benefit.benefit_name}</td>
                <td>
                    <span class="badge badge-${typeClass}">
                        ${Utils.capitalizeFirst(benefit.benefit_type)}
                    </span>
                </td>
                <td>${amount}</td>
                <td>${Utils.formatDate(benefit.date_given)}</td>
                <td>${givenBy}</td>
                <td>${senior.barangay}</td>
                <td>
                    <div class="action-buttons">
                        <button class="btn btn-sm btn-primary" onclick="benefitsManager.viewBenefit('${benefit.id}')" title="View Details">
                            <i class="fas fa-eye"></i>
                        </button>
                        <button class="btn btn-sm btn-warning" onclick="benefitsManager.editBenefit('${benefit.id}')" title="Edit">
                            <i class="fas fa-edit"></i>
                        </button>
                        <button class="btn btn-sm btn-danger" onclick="benefitsManager.deleteBenefit('${benefit.id}')" title="Delete">
                            <i class="fas fa-trash"></i>
                        </button>
                    </div>
                </td>
            </tr>
        `;
    }

    renderAddForm() {
        return `
            <form id="add-benefit-form" class="benefit-form">
                <div class="form-group">
                    <label for="senior_id" class="required">Senior Citizen</label>
                    <select id="senior_id" name="senior_id" required>
                        <option value="">Select a senior citizen...</option>
                    </select>
                </div>
                
                <div class="form-row">
                    <div class="form-group">
                        <label for="benefit_name" class="required">Benefit Name</label>
                        <select id="benefit_name" name="benefit_name" required>
                            <option value="">Select benefit...</option>
                            <option value="Social Pension">Social Pension</option>
                            <option value="Health Benefits">Health Benefits</option>
                            <option value="Food Assistance">Food Assistance</option>
                            <option value="Transportation">Transportation</option>
                            <option value="Other">Other</option>
                        </select>
                    </div>
                    
                    <div class="form-group">
                        <label for="benefit_type" class="required">Benefit Type</label>
                        <select id="benefit_type" name="benefit_type" required>
                            <option value="">Select type...</option>
                            <option value="cash">Cash</option>
                            <option value="goods">Goods</option>
                            <option value="services">Services</option>
                            <option value="other">Other</option>
                        </select>
                    </div>
                </div>
                
                <div class="form-group">
                    <label for="amount">Amount (for cash benefits)</label>
                    <input type="number" id="amount" name="amount" step="0.01" min="0">
                </div>
                
                <div class="form-group">
                    <label for="date_given" class="required">Date Given</label>
                    <input type="date" id="date_given" name="date_given" value="${Utils.formatDateForInput(new Date())}" required>
                </div>
                
                <div class="form-group">
                    <label for="notes">Notes</label>
                    <textarea id="notes" name="notes" rows="3"></textarea>
                </div>
                
                <div class="form-actions">
                    <button type="button" class="btn btn-secondary" onclick="app.hideModal()">Cancel</button>
                    <button type="submit" class="btn btn-primary">
                        <i class="fas fa-save"></i> Distribute Benefit
                    </button>
                </div>
            </form>
        `;
    }

    renderEditForm(benefit) {
        return `
            <form id="edit-benefit-form" class="benefit-form">
                <input type="hidden" id="benefit_id" name="id" value="${benefit.id}">
                
                <div class="form-group">
                    <label>Senior Citizen</label>
                    <input type="text" value="${benefit.seniors.first_name} ${benefit.seniors.last_name}" readonly class="form-control">
                </div>
                
                <div class="form-row">
                    <div class="form-group">
                        <label for="edit_benefit_name" class="required">Benefit Name</label>
                        <select id="edit_benefit_name" name="benefit_name" required>
                            <option value="Social Pension" ${benefit.benefit_name === 'Social Pension' ? 'selected' : ''}>Social Pension</option>
                            <option value="Health Benefits" ${benefit.benefit_name === 'Health Benefits' ? 'selected' : ''}>Health Benefits</option>
                            <option value="Food Assistance" ${benefit.benefit_name === 'Food Assistance' ? 'selected' : ''}>Food Assistance</option>
                            <option value="Transportation" ${benefit.benefit_name === 'Transportation' ? 'selected' : ''}>Transportation</option>
                            <option value="Other" ${benefit.benefit_name === 'Other' ? 'selected' : ''}>Other</option>
                        </select>
                    </div>
                    
                    <div class="form-group">
                        <label for="edit_benefit_type" class="required">Benefit Type</label>
                        <select id="edit_benefit_type" name="benefit_type" required>
                            <option value="cash" ${benefit.benefit_type === 'cash' ? 'selected' : ''}>Cash</option>
                            <option value="goods" ${benefit.benefit_type === 'goods' ? 'selected' : ''}>Goods</option>
                            <option value="services" ${benefit.benefit_type === 'services' ? 'selected' : ''}>Services</option>
                            <option value="other" ${benefit.benefit_type === 'other' ? 'selected' : ''}>Other</option>
                        </select>
                    </div>
                </div>
                
                <div class="form-group">
                    <label for="edit_amount">Amount (for cash benefits)</label>
                    <input type="number" id="edit_amount" name="amount" step="0.01" min="0" value="${benefit.amount || ''}">
                </div>
                
                <div class="form-group">
                    <label for="edit_date_given" class="required">Date Given</label>
                    <input type="date" id="edit_date_given" name="date_given" value="${Utils.formatDateForInput(benefit.date_given)}" required>
                </div>
                
                <div class="form-group">
                    <label for="edit_notes">Notes</label>
                    <textarea id="edit_notes" name="notes" rows="3">${benefit.notes || ''}</textarea>
                </div>
                
                <div class="form-actions">
                    <button type="button" class="btn btn-secondary" onclick="app.hideModal()">Cancel</button>
                    <button type="submit" class="btn btn-primary">
                        <i class="fas fa-save"></i> Update Benefit
                    </button>
                </div>
            </form>
        `;
    }

    renderBenefitDetails(benefit) {
        const senior = benefit.seniors;
        const fullName = `${senior.first_name} ${senior.middle_name || ''} ${senior.last_name}`.trim();
        const givenBy = benefit.given_by_first_name ? 
            `${benefit.given_by_first_name} ${benefit.given_by_last_name}` : 
            'Unknown';
        const amount = benefit.amount ? `₱${parseFloat(benefit.amount).toLocaleString()}` : 'Not specified';
        const typeClass = this.getBenefitTypeClass(benefit.benefit_type);
        
        return `
            <div class="benefit-details">
                <div class="benefit-header">
                    <h3>${benefit.benefit_name}</h3>
                    <div class="benefit-badges">
                        <span class="badge badge-${typeClass}">${Utils.capitalizeFirst(benefit.benefit_type)}</span>
                    </div>
                </div>
                
                <div class="benefit-info-grid">
                    <div class="info-section">
                        <h4><i class="fas fa-user"></i> Senior Information</h4>
                        <div class="info-item">
                            <label>Name:</label>
                            <span>${fullName}</span>
                        </div>
                        <div class="info-item">
                            <label>Barangay:</label>
                            <span>${senior.barangay}</span>
                        </div>
                    </div>
                    
                    <div class="info-section">
                        <h4><i class="fas fa-gift"></i> Benefit Information</h4>
                        <div class="info-item">
                            <label>Benefit Name:</label>
                            <span>${benefit.benefit_name}</span>
                        </div>
                        <div class="info-item">
                            <label>Type:</label>
                            <span class="badge badge-${typeClass}">${Utils.capitalizeFirst(benefit.benefit_type)}</span>
                        </div>
                        <div class="info-item">
                            <label>Amount:</label>
                            <span>${amount}</span>
                        </div>
                        <div class="info-item">
                            <label>Date Given:</label>
                            <span>${Utils.formatDate(benefit.date_given)}</span>
                        </div>
                    </div>
                    
                    <div class="info-section">
                        <h4><i class="fas fa-info-circle"></i> Additional Information</h4>
                        <div class="info-item">
                            <label>Given By:</label>
                            <span>${givenBy}</span>
                        </div>
                        <div class="info-item">
                            <label>Notes:</label>
                            <span>${benefit.notes || 'No notes provided'}</span>
                        </div>
                    </div>
                </div>
                
                <div class="benefit-actions">
                    <button class="btn btn-warning" onclick="benefitsManager.editBenefit('${benefit.id}')">
                        <i class="fas fa-edit"></i> Edit Benefit
                    </button>
                    <button class="btn btn-danger" onclick="benefitsManager.deleteBenefit('${benefit.id}')">
                        <i class="fas fa-trash"></i> Delete Benefit
                    </button>
                </div>
            </div>
        `;
    }

    getBenefitTypeClass(type) {
        const typeClasses = {
            cash: 'success',
            goods: 'info',
            services: 'warning',
            other: 'secondary'
        };
        return typeClasses[type] || 'secondary';
    }

    async loadBenefits() {
        try {
            const { data, error } = await dbManager.getBenefits(this.filters);
            if (error) throw error;
            
            this.benefits = data || [];
            
            // Apply client-side search filter
            if (this.filters.search) {
                const searchTerm = this.filters.search.toLowerCase();
                this.benefits = this.benefits.filter(benefit => {
                    const senior = benefit.seniors;
                    const fullName = `${senior.first_name} ${senior.middle_name || ''} ${senior.last_name}`.toLowerCase();
                    return fullName.includes(searchTerm) ||
                           benefit.benefit_name.toLowerCase().includes(searchTerm);
                });
            }
        } catch (error) {
            console.error('Error loading benefits:', error);
            Utils.showNotification('Error loading benefits: ' + error.message, 'error');
        }
    }

    async loadSeniorsForBenefit() {
        try {
            const { data: seniors, error } = await dbManager.getSeniors();
            if (error) throw error;

            const selectElement = document.getElementById('senior_id');
            if (selectElement) {
                selectElement.innerHTML = '<option value="">Select a senior citizen...</option>' +
                    seniors.map(senior => `
                        <option value="${senior.id}">
                            ${senior.first_name} ${senior.middle_name || ''} ${senior.last_name} - ${senior.barangay}
                        </option>
                    `).join('');
            }
        } catch (error) {
            console.error('Error loading seniors:', error);
            Utils.showNotification('Error loading seniors: ' + error.message, 'error');
        }
    }

    applyFilters() {
        const searchInput = document.getElementById('search-benefits');
        const benefitNameSelect = document.getElementById('filter-benefit-name');
        const benefitTypeSelect = document.getElementById('filter-benefit-type');
        const barangaySelect = document.getElementById('filter-barangay');
        
        this.filters.search = searchInput ? searchInput.value : '';
        this.filters.benefit_name = benefitNameSelect ? benefitNameSelect.value : '';
        this.filters.benefit_type = benefitTypeSelect ? benefitTypeSelect.value : '';
        this.filters.barangay = barangaySelect ? barangaySelect.value : '';
        
        this.loadBenefits().then(() => {
            app.refreshCurrentPage();
        });
    }

    clearFilters() {
        this.filters = {
            benefit_name: '',
            benefit_type: '',
            barangay: '',
            search: ''
        };
        
        // Reset form inputs
        const searchInput = document.getElementById('search-benefits');
        const benefitNameSelect = document.getElementById('filter-benefit-name');
        const benefitTypeSelect = document.getElementById('filter-benefit-type');
        const barangaySelect = document.getElementById('filter-barangay');
        
        if (searchInput) searchInput.value = '';
        if (benefitNameSelect) benefitNameSelect.value = '';
        if (benefitTypeSelect) benefitTypeSelect.value = '';
        if (barangaySelect) barangaySelect.value = '';
        
        this.loadBenefits().then(() => {
            app.refreshCurrentPage();
        });
    }

    async viewBenefit(id) {
        try {
            const benefit = this.benefits.find(b => b.id === id);
            if (!benefit) {
                Utils.showNotification('Benefit not found', 'error');
                return;
            }
            
            app.showModal('Benefit Details', this.renderBenefitDetails(benefit));
        } catch (error) {
            Utils.showNotification('Error loading benefit details: ' + error.message, 'error');
        }
    }

    async editBenefit(id) {
        try {
            const benefit = this.benefits.find(b => b.id === id);
            if (!benefit) {
                Utils.showNotification('Benefit not found', 'error');
                return;
            }
            
            app.showModal('Edit Benefit', this.renderEditForm(benefit));
            
            // Setup form submission
            setTimeout(() => {
                const form = document.getElementById('edit-benefit-form');
                if (form) {
                    form.addEventListener('submit', (e) => this.handleEditBenefit(e, id));
                }
            }, 100);
        } catch (error) {
            Utils.showNotification('Error loading benefit for editing: ' + error.message, 'error');
        }
    }

    async deleteBenefit(id) {
        if (!confirm('Are you sure you want to delete this benefit record? This action cannot be undone.')) {
            return;
        }
        
        try {
            const { error } = await dbManager.deleteBenefit(id);
            if (error) throw error;
            
            Utils.showNotification('Benefit deleted successfully', 'success');
            this.loadBenefits().then(() => {
                app.refreshCurrentPage();
            });
        } catch (error) {
            Utils.showNotification('Error deleting benefit: ' + error.message, 'error');
        }
    }

    async showAddBenefitForm(seniorId = null) {
        app.showModal('Distribute Benefit', this.renderAddForm());
        
        // Load seniors for selection
        await this.loadSeniorsForBenefit();
        
        // Pre-select senior if provided
        if (seniorId) {
            setTimeout(() => {
                const selectElement = document.getElementById('senior_id');
                if (selectElement) {
                    selectElement.value = seniorId;
                }
            }, 100);
        }
        
        // Setup form submission
        setTimeout(() => {
            const form = document.getElementById('add-benefit-form');
            if (form) {
                form.addEventListener('submit', (e) => this.handleAddBenefit(e));
            }
        }, 100);
    }

    // Form handlers
    async handleAddBenefit(e) {
        e.preventDefault();
        
        const formData = Utils.serializeForm(e.target);
        
        // Validate required fields
        if (!Utils.validateRequired(formData.senior_id) || 
            !Utils.validateRequired(formData.benefit_name) ||
            !Utils.validateRequired(formData.benefit_type) ||
            !Utils.validateRequired(formData.date_given)) {
            Utils.showNotification('Please fill in all required fields', 'warning');
            return;
        }
        
        // Validate amount for cash benefits
        if (formData.benefit_type === 'cash' && (!formData.amount || parseFloat(formData.amount) <= 0)) {
            Utils.showNotification('Please enter a valid amount for cash benefits', 'warning');
            return;
        }
        
        // Set given_by
        formData.given_by = authManager.getCurrentUser().id;
        
        try {
            const { data, error } = await dbManager.createBenefit(formData);
            if (error) throw error;
            
            Utils.showNotification('Benefit distributed successfully', 'success');
            app.hideModal();
            this.loadBenefits().then(() => {
                app.refreshCurrentPage();
            });
        } catch (error) {
            Utils.showNotification('Error distributing benefit: ' + error.message, 'error');
        }
    }

    async handleEditBenefit(e, id) {
        e.preventDefault();
        
        const formData = Utils.serializeForm(e.target);
        
        // Validate required fields
        if (!Utils.validateRequired(formData.benefit_name) ||
            !Utils.validateRequired(formData.benefit_type) ||
            !Utils.validateRequired(formData.date_given)) {
            Utils.showNotification('Please fill in all required fields', 'warning');
            return;
        }
        
        // Validate amount for cash benefits
        if (formData.benefit_type === 'cash' && (!formData.amount || parseFloat(formData.amount) <= 0)) {
            Utils.showNotification('Please enter a valid amount for cash benefits', 'warning');
            return;
        }
        
        try {
            const { data, error } = await dbManager.updateBenefit(id, formData);
            if (error) throw error;
            
            Utils.showNotification('Benefit updated successfully', 'success');
            app.hideModal();
            this.loadBenefits().then(() => {
                app.refreshCurrentPage();
            });
        } catch (error) {
            Utils.showNotification('Error updating benefit: ' + error.message, 'error');
        }
    }
}

// Initialize benefits manager
const benefitsManager = new BenefitsManager();

// Setup form handlers when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    // Add benefit form handler
    document.addEventListener('submit', (e) => {
        if (e.target.id === 'add-benefit-form') {
            benefitsManager.handleAddBenefit(e);
        }
    });
});

// Export for use in other modules
window.benefitsManager = benefitsManager;
