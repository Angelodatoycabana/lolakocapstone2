// Events Management Module
class EventsManager {
    constructor() {
        this.events = [];
        this.filters = {
            scope: '',
            barangay: '',
            status: '',
            search: ''
        };
    }

    async render() {
        try {
            await this.loadEvents();
            
            return `
                <div class="events-page">
                    ${this.renderFilters()}
                    ${this.renderEventsList()}
                </div>
            `;
        } catch (error) {
            console.error('Error rendering events page:', error);
            return `
                <div class="error-message">
                    <i class="fas fa-exclamation-triangle"></i>
                    Error loading events: ${error.message}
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
                        <label for="search-events">Search</label>
                        <input type="text" id="search-events" placeholder="Search by title, description, or location..." 
                               value="${this.filters.search}">
                    </div>
                    
                    <div class="form-group">
                        <label for="filter-scope">Scope</label>
                        <select id="filter-scope">
                            <option value="">All Scopes</option>
                            <option value="municipality" ${this.filters.scope === 'municipality' ? 'selected' : ''}>Municipality</option>
                            <option value="barangay" ${this.filters.scope === 'barangay' ? 'selected' : ''}>Barangay</option>
                        </select>
                    </div>
                    
                    <div class="form-group">
                        <label for="filter-status">Status</label>
                        <select id="filter-status">
                            <option value="">All Status</option>
                            <option value="upcoming" ${this.filters.status === 'upcoming' ? 'selected' : ''}>Upcoming</option>
                            <option value="ongoing" ${this.filters.status === 'ongoing' ? 'selected' : ''}>Ongoing</option>
                            <option value="completed" ${this.filters.status === 'completed' ? 'selected' : ''}>Completed</option>
                            <option value="cancelled" ${this.filters.status === 'cancelled' ? 'selected' : ''}>Cancelled</option>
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
                    <button class="btn btn-primary" onclick="eventsManager.applyFilters()">
                        <i class="fas fa-filter"></i> Apply Filters
                    </button>
                    <button class="btn btn-secondary" onclick="eventsManager.clearFilters()">
                        <i class="fas fa-times"></i> Clear
                    </button>
                    <button class="btn btn-success" onclick="app.showModal('Create Event', eventsManager.renderAddForm())">
                        <i class="fas fa-plus"></i> Create Event
                    </button>
                </div>
            </div>
        `;
    }

    renderEventsList() {
        if (this.events.length === 0) {
            return `
                <div class="card">
                    <div class="card-body">
                        <div class="empty-state">
                            <i class="fas fa-calendar-alt"></i>
                            <h3>No Events Found</h3>
                            <p>No events match your current filters, or no events have been created yet.</p>
                            <button class="btn btn-primary" onclick="app.showModal('Create Event', eventsManager.renderAddForm())">
                                <i class="fas fa-plus"></i> Create First Event
                            </button>
                        </div>
                    </div>
                </div>
            `;
        }

        return `
            <div class="events-grid">
                ${this.events.map(event => this.renderEventCard(event)).join('')}
            </div>
        `;
    }

    renderEventCard(event) {
        const eventDate = Utils.formatDate(event.event_date);
        const eventTime = event.event_time || 'All Day';
        const statusClass = this.getStatusClass(event.status);
        const scopeClass = event.scope === 'municipality' ? 'municipality' : 'barangay';
        
        return `
            <div class="card event-card">
                <div class="card-header">
                    <div class="event-header">
                        <h3>${event.title}</h3>
                        <div class="event-badges">
                            <span class="badge badge-${statusClass}">${Utils.capitalizeFirst(event.status)}</span>
                            <span class="badge badge-${scopeClass}">${Utils.capitalizeFirst(event.scope)}</span>
                        </div>
                    </div>
                </div>
                
                <div class="card-body">
                    <div class="event-details">
                        <div class="event-detail">
                            <i class="fas fa-calendar"></i>
                            <span>${eventDate}</span>
                        </div>
                        
                        <div class="event-detail">
                            <i class="fas fa-clock"></i>
                            <span>${eventTime}</span>
                        </div>
                        
                        ${event.location ? `
                        <div class="event-detail">
                            <i class="fas fa-map-marker-alt"></i>
                            <span>${event.location}</span>
                        </div>
                        ` : ''}
                        
                        ${event.barangay ? `
                        <div class="event-detail">
                            <i class="fas fa-building"></i>
                            <span>${event.barangay} Barangay</span>
                        </div>
                        ` : ''}
                    </div>
                    
                    ${event.description ? `
                    <div class="event-description">
                        <p>${Utils.truncateText(event.description, 150)}</p>
                    </div>
                    ` : ''}
                </div>
                
                <div class="card-footer">
                    <div class="event-actions">
                        <button class="btn btn-sm btn-primary" onclick="eventsManager.viewEvent('${event.id}')" title="View Details">
                            <i class="fas fa-eye"></i>
                        </button>
                        <button class="btn btn-sm btn-warning" onclick="eventsManager.editEvent('${event.id}')" title="Edit">
                            <i class="fas fa-edit"></i>
                        </button>
                        <button class="btn btn-sm btn-info" onclick="attendanceManager.showAttendanceForm('${event.id}')" title="Mark Attendance">
                            <i class="fas fa-clipboard-check"></i>
                        </button>
                        <button class="btn btn-sm btn-danger" onclick="eventsManager.deleteEvent('${event.id}')" title="Delete">
                            <i class="fas fa-trash"></i>
                        </button>
                    </div>
                </div>
            </div>
        `;
    }

    renderAddForm() {
        const isAdmin = authManager.isAdmin();
        const userBarangay = authManager.getBarangay();
        
        return `
            <form id="add-event-form" class="event-form">
                <div class="form-group">
                    <label for="title" class="required">Event Title</label>
                    <input type="text" id="title" name="title" required>
                </div>
                
                <div class="form-group">
                    <label for="description">Description</label>
                    <textarea id="description" name="description" rows="3"></textarea>
                </div>
                
                <div class="form-row">
                    <div class="form-group">
                        <label for="event_date" class="required">Event Date</label>
                        <input type="date" id="event_date" name="event_date" required>
                    </div>
                    
                    <div class="form-group">
                        <label for="event_time">Event Time</label>
                        <input type="time" id="event_time" name="event_time">
                    </div>
                </div>
                
                <div class="form-group">
                    <label for="location">Location</label>
                    <input type="text" id="location" name="location">
                </div>
                
                <div class="form-row">
                    <div class="form-group">
                        <label for="scope" class="required">Scope</label>
                        <select id="scope" name="scope" required>
                            <option value="municipality" ${isAdmin ? '' : 'disabled'}>Municipality-wide</option>
                            <option value="barangay" selected>Barangay</option>
                        </select>
                    </div>
                    
                    <div class="form-group" id="barangay-group" style="display: none;">
                        <label for="barangay">Barangay</label>
                        <select id="barangay" name="barangay">
                            ${BARANGAYS.map(barangay => `
                                <option value="${barangay}" ${!isAdmin && barangay === userBarangay ? 'selected' : ''}>
                                    ${barangay}
                                </option>
                            `).join('')}
                        </select>
                    </div>
                </div>
                
                <div class="form-actions">
                    <button type="button" class="btn btn-secondary" onclick="app.hideModal()">Cancel</button>
                    <button type="submit" class="btn btn-primary">
                        <i class="fas fa-save"></i> Create Event
                    </button>
                </div>
            </form>
        `;
    }

    renderEditForm(event) {
        return `
            <form id="edit-event-form" class="event-form">
                <input type="hidden" id="event_id" name="id" value="${event.id}">
                
                <div class="form-group">
                    <label for="edit_title" class="required">Event Title</label>
                    <input type="text" id="edit_title" name="title" value="${event.title}" required>
                </div>
                
                <div class="form-group">
                    <label for="edit_description">Description</label>
                    <textarea id="edit_description" name="description" rows="3">${event.description || ''}</textarea>
                </div>
                
                <div class="form-row">
                    <div class="form-group">
                        <label for="edit_event_date" class="required">Event Date</label>
                        <input type="date" id="edit_event_date" name="event_date" value="${Utils.formatDateForInput(event.event_date)}" required>
                    </div>
                    
                    <div class="form-group">
                        <label for="edit_event_time">Event Time</label>
                        <input type="time" id="edit_event_time" name="event_time" value="${event.event_time || ''}">
                    </div>
                </div>
                
                <div class="form-group">
                    <label for="edit_location">Location</label>
                    <input type="text" id="edit_location" name="location" value="${event.location || ''}">
                </div>
                
                <div class="form-row">
                    <div class="form-group">
                        <label for="edit_scope" class="required">Scope</label>
                        <select id="edit_scope" name="scope" required>
                            <option value="municipality" ${event.scope === 'municipality' ? 'selected' : ''}>Municipality-wide</option>
                            <option value="barangay" ${event.scope === 'barangay' ? 'selected' : ''}>Barangay</option>
                        </select>
                    </div>
                    
                    <div class="form-group" id="edit-barangay-group" style="${event.scope === 'barangay' ? 'display: block;' : 'display: none;'}">
                        <label for="edit_barangay">Barangay</label>
                        <select id="edit_barangay" name="barangay">
                            ${BARANGAYS.map(barangay => `
                                <option value="${barangay}" ${barangay === event.barangay ? 'selected' : ''}>
                                    ${barangay}
                                </option>
                            `).join('')}
                        </select>
                    </div>
                </div>
                
                <div class="form-group">
                    <label for="edit_status">Status</label>
                    <select id="edit_status" name="status">
                        <option value="upcoming" ${event.status === 'upcoming' ? 'selected' : ''}>Upcoming</option>
                        <option value="ongoing" ${event.status === 'ongoing' ? 'selected' : ''}>Ongoing</option>
                        <option value="completed" ${event.status === 'completed' ? 'selected' : ''}>Completed</option>
                        <option value="cancelled" ${event.status === 'cancelled' ? 'selected' : ''}>Cancelled</option>
                    </select>
                </div>
                
                <div class="form-actions">
                    <button type="button" class="btn btn-secondary" onclick="app.hideModal()">Cancel</button>
                    <button type="submit" class="btn btn-primary">
                        <i class="fas fa-save"></i> Update Event
                    </button>
                </div>
            </form>
        `;
    }

    renderEventDetails(event) {
        const eventDate = Utils.formatDate(event.event_date);
        const eventTime = event.event_time || 'All Day';
        const statusClass = this.getStatusClass(event.status);
        const scopeClass = event.scope === 'municipality' ? 'municipality' : 'barangay';
        
        return `
            <div class="event-details">
                <div class="event-header">
                    <h3>${event.title}</h3>
                    <div class="event-badges">
                        <span class="badge badge-${statusClass}">${Utils.capitalizeFirst(event.status)}</span>
                        <span class="badge badge-${scopeClass}">${Utils.capitalizeFirst(event.scope)}</span>
                    </div>
                </div>
                
                <div class="event-info-grid">
                    <div class="info-section">
                        <h4><i class="fas fa-calendar"></i> Event Details</h4>
                        <div class="info-item">
                            <label>Date:</label>
                            <span>${eventDate}</span>
                        </div>
                        <div class="info-item">
                            <label>Time:</label>
                            <span>${eventTime}</span>
                        </div>
                        <div class="info-item">
                            <label>Location:</label>
                            <span>${event.location || 'Not specified'}</span>
                        </div>
                        <div class="info-item">
                            <label>Scope:</label>
                            <span class="badge badge-${scopeClass}">${Utils.capitalizeFirst(event.scope)}</span>
                        </div>
                        ${event.barangay ? `
                        <div class="info-item">
                            <label>Barangay:</label>
                            <span>${event.barangay}</span>
                        </div>
                        ` : ''}
                    </div>
                    
                    <div class="info-section">
                        <h4><i class="fas fa-info-circle"></i> Additional Information</h4>
                        <div class="info-item">
                            <label>Status:</label>
                            <span class="badge badge-${statusClass}">${Utils.capitalizeFirst(event.status)}</span>
                        </div>
                        <div class="info-item">
                            <label>Created:</label>
                            <span>${Utils.formatDateTime(event.created_at)}</span>
                        </div>
                        <div class="info-item">
                            <label>Description:</label>
                            <span>${event.description || 'No description provided'}</span>
                        </div>
                    </div>
                </div>
                
                <div class="event-actions">
                    <button class="btn btn-warning" onclick="eventsManager.editEvent('${event.id}')">
                        <i class="fas fa-edit"></i> Edit Event
                    </button>
                    <button class="btn btn-info" onclick="attendanceManager.showAttendanceForm('${event.id}')">
                        <i class="fas fa-clipboard-check"></i> Mark Attendance
                    </button>
                    <button class="btn btn-success" onclick="attendanceManager.viewAttendance('${event.id}')">
                        <i class="fas fa-list"></i> View Attendance
                    </button>
                </div>
            </div>
        `;
    }

    getStatusClass(status) {
        const statusClasses = {
            upcoming: 'info',
            ongoing: 'warning',
            completed: 'success',
            cancelled: 'danger'
        };
        return statusClasses[status] || 'info';
    }

    async loadEvents() {
        try {
            const { data, error } = await dbManager.getEvents(this.filters);
            if (error) throw error;
            
            this.events = data || [];
            
            // Apply client-side search filter
            if (this.filters.search) {
                const searchTerm = this.filters.search.toLowerCase();
                this.events = this.events.filter(event => {
                    return event.title.toLowerCase().includes(searchTerm) ||
                           (event.description && event.description.toLowerCase().includes(searchTerm)) ||
                           (event.location && event.location.toLowerCase().includes(searchTerm));
                });
            }
        } catch (error) {
            console.error('Error loading events:', error);
            Utils.showNotification('Error loading events: ' + error.message, 'error');
        }
    }

    applyFilters() {
        const searchInput = document.getElementById('search-events');
        const scopeSelect = document.getElementById('filter-scope');
        const statusSelect = document.getElementById('filter-status');
        const barangaySelect = document.getElementById('filter-barangay');
        
        this.filters.search = searchInput ? searchInput.value : '';
        this.filters.scope = scopeSelect ? scopeSelect.value : '';
        this.filters.status = statusSelect ? statusSelect.value : '';
        this.filters.barangay = barangaySelect ? barangaySelect.value : '';
        
        this.loadEvents().then(() => {
            app.refreshCurrentPage();
        });
    }

    clearFilters() {
        this.filters = {
            scope: '',
            barangay: '',
            status: '',
            search: ''
        };
        
        // Reset form inputs
        const searchInput = document.getElementById('search-events');
        const scopeSelect = document.getElementById('filter-scope');
        const statusSelect = document.getElementById('filter-status');
        const barangaySelect = document.getElementById('filter-barangay');
        
        if (searchInput) searchInput.value = '';
        if (scopeSelect) scopeSelect.value = '';
        if (statusSelect) statusSelect.value = '';
        if (barangaySelect) barangaySelect.value = '';
        
        this.loadEvents().then(() => {
            app.refreshCurrentPage();
        });
    }

    async viewEvent(id) {
        try {
            const event = this.events.find(e => e.id === id);
            if (!event) {
                Utils.showNotification('Event not found', 'error');
                return;
            }
            
            app.showModal('Event Details', this.renderEventDetails(event));
        } catch (error) {
            Utils.showNotification('Error loading event details: ' + error.message, 'error');
        }
    }

    async editEvent(id) {
        try {
            const event = this.events.find(e => e.id === id);
            if (!event) {
                Utils.showNotification('Event not found', 'error');
                return;
            }
            
            app.showModal('Edit Event', this.renderEditForm(event));
            
            // Setup form submission and scope change handler
            setTimeout(() => {
                const form = document.getElementById('edit-event-form');
                const scopeSelect = document.getElementById('edit_scope');
                const barangayGroup = document.getElementById('edit-barangay-group');
                
                if (form) {
                    form.addEventListener('submit', (e) => this.handleEditEvent(e, id));
                }
                
                if (scopeSelect && barangayGroup) {
                    scopeSelect.addEventListener('change', (e) => {
                        barangayGroup.style.display = e.target.value === 'barangay' ? 'block' : 'none';
                    });
                }
            }, 100);
        } catch (error) {
            Utils.showNotification('Error loading event for editing: ' + error.message, 'error');
        }
    }

    async deleteEvent(id) {
        if (!confirm('Are you sure you want to delete this event? This action cannot be undone.')) {
            return;
        }
        
        try {
            const { error } = await dbManager.deleteEvent(id);
            if (error) throw error;
            
            Utils.showNotification('Event deleted successfully', 'success');
            this.loadEvents().then(() => {
                app.refreshCurrentPage();
            });
        } catch (error) {
            Utils.showNotification('Error deleting event: ' + error.message, 'error');
        }
    }

    // Form handlers
    async handleAddEvent(e) {
        e.preventDefault();
        
        const formData = Utils.serializeForm(e.target);
        
        // Validate required fields
        if (!Utils.validateRequired(formData.title) || 
            !Utils.validateRequired(formData.event_date) ||
            !Utils.validateRequired(formData.scope)) {
            Utils.showNotification('Please fill in all required fields', 'warning');
            return;
        }
        
        // Validate date
        const eventDate = new Date(formData.event_date);
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        
        if (eventDate < today) {
            Utils.showNotification('Event date cannot be in the past', 'warning');
            return;
        }
        
        // Set barangay for barangay events
        if (formData.scope === 'barangay') {
            if (!formData.barangay) {
                Utils.showNotification('Please select a barangay for barangay events', 'warning');
                return;
            }
        } else {
            formData.barangay = null;
        }
        
        // Set created_by
        formData.created_by = authManager.getCurrentUser().id;
        
        try {
            const { data, error } = await dbManager.createEvent(formData);
            if (error) throw error;
            
            Utils.showNotification('Event created successfully', 'success');
            app.hideModal();
            this.loadEvents().then(() => {
                app.refreshCurrentPage();
            });
        } catch (error) {
            Utils.showNotification('Error creating event: ' + error.message, 'error');
        }
    }

    async handleEditEvent(e, id) {
        e.preventDefault();
        
        const formData = Utils.serializeForm(e.target);
        
        // Validate required fields
        if (!Utils.validateRequired(formData.title) || 
            !Utils.validateRequired(formData.event_date) ||
            !Utils.validateRequired(formData.scope)) {
            Utils.showNotification('Please fill in all required fields', 'warning');
            return;
        }
        
        // Validate date
        const eventDate = new Date(formData.event_date);
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        
        if (eventDate < today) {
            Utils.showNotification('Event date cannot be in the past', 'warning');
            return;
        }
        
        // Set barangay for barangay events
        if (formData.scope === 'barangay') {
            if (!formData.barangay) {
                Utils.showNotification('Please select a barangay for barangay events', 'warning');
                return;
            }
        } else {
            formData.barangay = null;
        }
        
        try {
            const { data, error } = await dbManager.updateEvent(id, formData);
            if (error) throw error;
            
            Utils.showNotification('Event updated successfully', 'success');
            app.hideModal();
            this.loadEvents().then(() => {
                app.refreshCurrentPage();
            });
        } catch (error) {
            Utils.showNotification('Error updating event: ' + error.message, 'error');
        }
    }
}

// Initialize events manager
const eventsManager = new EventsManager();

// Setup form handlers when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    // Add event form handler
    document.addEventListener('submit', (e) => {
        if (e.target.id === 'add-event-form') {
            eventsManager.handleAddEvent(e);
        }
    });
    
    // Handle scope change for barangay selection
    document.addEventListener('change', (e) => {
        if (e.target.id === 'scope') {
            const barangayGroup = document.getElementById('barangay-group');
            if (barangayGroup) {
                barangayGroup.style.display = e.target.value === 'barangay' ? 'block' : 'none';
            }
        }
    });
});

// Export for use in other modules
window.eventsManager = eventsManager;
