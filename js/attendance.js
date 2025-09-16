// Attendance Management Module
class AttendanceManager {
    constructor() {
        this.attendance = [];
        this.currentEvent = null;
    }

    async render() {
        try {
            return `
                <div class="attendance-page">
                    ${this.renderEventSelector()}
                    ${this.renderAttendanceContent()}
                </div>
            `;
        } catch (error) {
            console.error('Error rendering attendance page:', error);
            return `
                <div class="error-message">
                    <i class="fas fa-exclamation-triangle"></i>
                    Error loading attendance: ${error.message}
                </div>
            `;
        }
    }

    renderEventSelector() {
        return `
            <div class="card">
                <div class="card-header">
                    <h3><i class="fas fa-calendar-alt"></i> Select Event</h3>
                    <p>Choose an event to manage attendance</p>
                </div>
                <div class="card-body">
                    <div class="form-group">
                        <label for="event-selector">Event</label>
                        <select id="event-selector" onchange="attendanceManager.loadEventAttendance(this.value)">
                            <option value="">Select an event...</option>
                        </select>
                    </div>
                </div>
            </div>
        `;
    }

    renderAttendanceContent() {
        if (!this.currentEvent) {
            return `
                <div class="card">
                    <div class="card-body">
                        <div class="empty-state">
                            <i class="fas fa-clipboard-check"></i>
                            <h3>Select an Event</h3>
                            <p>Choose an event from the dropdown above to manage attendance.</p>
                        </div>
                    </div>
                </div>
            `;
        }

        return `
            <div class="attendance-content">
                ${this.renderEventInfo()}
                ${this.renderAttendanceForm()}
                ${this.renderAttendanceList()}
            </div>
        `;
    }

    renderEventInfo() {
        if (!this.currentEvent) return '';

        const eventDate = Utils.formatDate(this.currentEvent.event_date);
        const eventTime = this.currentEvent.event_time || 'All Day';
        const scopeClass = this.currentEvent.scope === 'municipality' ? 'municipality' : 'barangay';

        return `
            <div class="card">
                <div class="card-header">
                    <h3><i class="fas fa-info-circle"></i> Event Information</h3>
                </div>
                <div class="card-body">
                    <div class="event-info">
                        <h4>${this.currentEvent.title}</h4>
                        <div class="event-details">
                            <div class="event-detail">
                                <i class="fas fa-calendar"></i>
                                <span>${eventDate}</span>
                            </div>
                            <div class="event-detail">
                                <i class="fas fa-clock"></i>
                                <span>${eventTime}</span>
                            </div>
                            ${this.currentEvent.location ? `
                            <div class="event-detail">
                                <i class="fas fa-map-marker-alt"></i>
                                <span>${this.currentEvent.location}</span>
                            </div>
                            ` : ''}
                            <div class="event-detail">
                                <i class="fas fa-tag"></i>
                                <span class="badge badge-${scopeClass}">${Utils.capitalizeFirst(this.currentEvent.scope)}</span>
                            </div>
                        </div>
                        ${this.currentEvent.description ? `
                        <p class="event-description">${this.currentEvent.description}</p>
                        ` : ''}
                    </div>
                </div>
            </div>
        `;
    }

    renderAttendanceForm() {
        if (!this.currentEvent) return '';

        return `
            <div class="card">
                <div class="card-header">
                    <h3><i class="fas fa-clipboard-check"></i> Mark Attendance</h3>
                    <p>Select seniors who attended this event</p>
                </div>
                <div class="card-body">
                    <form id="attendance-form">
                        <div class="attendance-controls">
                            <button type="button" class="btn btn-success" onclick="attendanceManager.selectAll()">
                                <i class="fas fa-check-double"></i> Select All
                            </button>
                            <button type="button" class="btn btn-warning" onclick="attendanceManager.selectNone()">
                                <i class="fas fa-times"></i> Select None
                            </button>
                            <button type="button" class="btn btn-info" onclick="attendanceManager.toggleSelection()">
                                <i class="fas fa-exchange-alt"></i> Toggle Selection
                            </button>
                        </div>
                        
                        <div class="attendance-list" id="attendance-list">
                            <!-- Attendance items will be loaded here -->
                        </div>
                        
                        <div class="form-actions">
                            <button type="submit" class="btn btn-primary">
                                <i class="fas fa-save"></i> Save Attendance
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        `;
    }

    renderAttendanceList() {
        if (!this.currentEvent || this.attendance.length === 0) return '';

        const presentCount = this.attendance.filter(a => a.status === 'present').length;
        const absentCount = this.attendance.filter(a => a.status === 'absent').length;

        return `
            <div class="card">
                <div class="card-header">
                    <h3><i class="fas fa-list"></i> Attendance Summary</h3>
                    <p>${presentCount} present, ${absentCount} absent</p>
                </div>
                <div class="card-body">
                    <div class="table-container">
                        <table class="table">
                            <thead>
                                <tr>
                                    <th>Senior Name</th>
                                    <th>Barangay</th>
                                    <th>Status</th>
                                    <th>Notes</th>
                                    <th>Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                ${this.attendance.map(record => this.renderAttendanceRow(record)).join('')}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        `;
    }

    renderAttendanceRow(record) {
        const senior = record.seniors;
        const fullName = `${senior.first_name} ${senior.middle_name || ''} ${senior.last_name}`.trim();
        const statusClass = record.status === 'present' ? 'success' : 'danger';
        
        return `
            <tr>
                <td>
                    <div class="senior-info">
                        <strong>${fullName}</strong>
                    </div>
                </td>
                <td>${senior.barangay}</td>
                <td>
                    <span class="badge badge-${statusClass}">
                        ${Utils.capitalizeFirst(record.status)}
                    </span>
                </td>
                <td>${record.notes || '-'}</td>
                <td>
                    <div class="action-buttons">
                        <button class="btn btn-sm btn-warning" onclick="attendanceManager.editAttendance('${record.id}')" title="Edit">
                            <i class="fas fa-edit"></i>
                        </button>
                        <button class="btn btn-sm btn-danger" onclick="attendanceManager.deleteAttendance('${record.id}')" title="Delete">
                            <i class="fas fa-trash"></i>
                        </button>
                    </div>
                </td>
            </tr>
        `;
    }

    async loadEventSelector() {
        try {
            const { data: events, error } = await dbManager.getEvents();
            if (error) throw error;

            const selector = document.getElementById('event-selector');
            if (selector) {
                selector.innerHTML = '<option value="">Select an event...</option>' +
                    events.map(event => `
                        <option value="${event.id}">
                            ${event.title} - ${Utils.formatDate(event.event_date)}
                        </option>
                    `).join('');
            }
        } catch (error) {
            console.error('Error loading events:', error);
            Utils.showNotification('Error loading events: ' + error.message, 'error');
        }
    }

    async loadEventAttendance(eventId) {
        if (!eventId) {
            this.currentEvent = null;
            this.attendance = [];
            app.refreshCurrentPage();
            return;
        }

        try {
            // Get event details
            const { data: events, error: eventsError } = await dbManager.getEvents();
            if (eventsError) throw eventsError;
            
            this.currentEvent = events.find(e => e.id === eventId);
            if (!this.currentEvent) {
                Utils.showNotification('Event not found', 'error');
                return;
            }

            // Get attendance records
            const { data: attendance, error: attendanceError } = await dbManager.getAttendance(eventId);
            if (attendanceError) throw attendanceError;

            this.attendance = attendance || [];
            
            // Load seniors for this event's scope
            await this.loadSeniorsForEvent();
            
            app.refreshCurrentPage();
        } catch (error) {
            console.error('Error loading event attendance:', error);
            Utils.showNotification('Error loading attendance: ' + error.message, 'error');
        }
    }

    async loadSeniorsForEvent() {
        try {
            let filters = {};
            
            // If it's a barangay event, only show seniors from that barangay
            if (this.currentEvent.scope === 'barangay' && this.currentEvent.barangay) {
                filters.barangay = this.currentEvent.barangay;
            }
            
            const { data: seniors, error } = await dbManager.getSeniors(filters);
            if (error) throw error;

            const attendanceList = document.getElementById('attendance-list');
            if (attendanceList) {
                attendanceList.innerHTML = seniors.map(senior => this.renderAttendanceItem(senior)).join('');
            }
        } catch (error) {
            console.error('Error loading seniors:', error);
            Utils.showNotification('Error loading seniors: ' + error.message, 'error');
        }
    }

    renderAttendanceItem(senior) {
        const fullName = `${senior.first_name} ${senior.middle_name || ''} ${senior.last_name}`.trim();
        const existingRecord = this.attendance.find(a => a.senior_id === senior.id);
        const isPresent = existingRecord ? existingRecord.status === 'present' : false;
        
        return `
            <div class="attendance-item">
                <div class="attendance-checkbox">
                    <input type="checkbox" id="senior-${senior.id}" 
                           ${isPresent ? 'checked' : ''} 
                           onchange="attendanceManager.updateAttendanceStatus('${senior.id}', this.checked)">
                </div>
                <div class="attendance-info">
                    <label for="senior-${senior.id}">
                        <strong>${fullName}</strong>
                        <small class="text-muted">${senior.barangay} - ${Utils.getAge(senior.birthdate)} years old</small>
                    </label>
                </div>
                <div class="attendance-status">
                    <span class="badge badge-${isPresent ? 'success' : 'secondary'}">
                        ${isPresent ? 'Present' : 'Absent'}
                    </span>
                </div>
            </div>
        `;
    }

    updateAttendanceStatus(seniorId, isPresent) {
        const status = isPresent ? 'present' : 'absent';
        
        // Update the attendance array
        const existingIndex = this.attendance.findIndex(a => a.senior_id === seniorId);
        if (existingIndex >= 0) {
            this.attendance[existingIndex].status = status;
        } else {
            this.attendance.push({
                senior_id: seniorId,
                status: status,
                event_id: this.currentEvent.id
            });
        }
        
        // Update the UI
        const statusElement = document.querySelector(`#senior-${seniorId}`).closest('.attendance-item').querySelector('.attendance-status .badge');
        statusElement.className = `badge badge-${isPresent ? 'success' : 'secondary'}`;
        statusElement.textContent = isPresent ? 'Present' : 'Absent';
    }

    selectAll() {
        const checkboxes = document.querySelectorAll('#attendance-list input[type="checkbox"]');
        checkboxes.forEach(checkbox => {
            checkbox.checked = true;
            this.updateAttendanceStatus(checkbox.id.replace('senior-', ''), true);
        });
    }

    selectNone() {
        const checkboxes = document.querySelectorAll('#attendance-list input[type="checkbox"]');
        checkboxes.forEach(checkbox => {
            checkbox.checked = false;
            this.updateAttendanceStatus(checkbox.id.replace('senior-', ''), false);
        });
    }

    toggleSelection() {
        const checkboxes = document.querySelectorAll('#attendance-list input[type="checkbox"]');
        checkboxes.forEach(checkbox => {
            checkbox.checked = !checkbox.checked;
            this.updateAttendanceStatus(checkbox.id.replace('senior-', ''), checkbox.checked);
        });
    }

    async saveAttendance() {
        if (!this.currentEvent) {
            Utils.showNotification('No event selected', 'warning');
            return;
        }

        try {
            const attendanceData = this.attendance.map(record => ({
                senior_id: record.senior_id,
                status: record.status
            }));

            const { data, error } = await dbManager.bulkMarkAttendance(this.currentEvent.id, attendanceData);
            if (error) throw error;

            Utils.showNotification('Attendance saved successfully', 'success');
            
            // Reload attendance data
            await this.loadEventAttendance(this.currentEvent.id);
        } catch (error) {
            console.error('Error saving attendance:', error);
            Utils.showNotification('Error saving attendance: ' + error.message, 'error');
        }
    }

    async editAttendance(attendanceId) {
        const record = this.attendance.find(a => a.id === attendanceId);
        if (!record) {
            Utils.showNotification('Attendance record not found', 'error');
            return;
        }

        const senior = record.seniors;
        const fullName = `${senior.first_name} ${senior.middle_name || ''} ${senior.last_name}`.trim();

        const formContent = `
            <form id="edit-attendance-form">
                <div class="form-group">
                    <label>Senior Name</label>
                    <input type="text" value="${fullName}" readonly class="form-control">
                </div>
                
                <div class="form-group">
                    <label for="edit-attendance-status">Status</label>
                    <select id="edit-attendance-status" name="status">
                        <option value="present" ${record.status === 'present' ? 'selected' : ''}>Present</option>
                        <option value="absent" ${record.status === 'absent' ? 'selected' : ''}>Absent</option>
                    </select>
                </div>
                
                <div class="form-group">
                    <label for="edit-attendance-notes">Notes</label>
                    <textarea id="edit-attendance-notes" name="notes" rows="3">${record.notes || ''}</textarea>
                </div>
                
                <div class="form-actions">
                    <button type="button" class="btn btn-secondary" onclick="app.hideModal()">Cancel</button>
                    <button type="submit" class="btn btn-primary">
                        <i class="fas fa-save"></i> Update Attendance
                    </button>
                </div>
            </form>
        `;

        app.showModal('Edit Attendance', formContent);

        // Setup form submission
        setTimeout(() => {
            const form = document.getElementById('edit-attendance-form');
            if (form) {
                form.addEventListener('submit', (e) => this.handleEditAttendance(e, attendanceId));
            }
        }, 100);
    }

    async handleEditAttendance(e, attendanceId) {
        e.preventDefault();
        
        const formData = Utils.serializeForm(e.target);
        
        try {
            const { data, error } = await dbManager.updateAttendance(attendanceId, formData);
            if (error) throw error;

            Utils.showNotification('Attendance updated successfully', 'success');
            app.hideModal();
            
            // Reload attendance data
            await this.loadEventAttendance(this.currentEvent.id);
        } catch (error) {
            console.error('Error updating attendance:', error);
            Utils.showNotification('Error updating attendance: ' + error.message, 'error');
        }
    }

    async deleteAttendance(attendanceId) {
        if (!confirm('Are you sure you want to delete this attendance record?')) {
            return;
        }

        try {
            const { error } = await dbManager.deleteAttendance(attendanceId);
            if (error) throw error;

            Utils.showNotification('Attendance record deleted successfully', 'success');
            
            // Reload attendance data
            await this.loadEventAttendance(this.currentEvent.id);
        } catch (error) {
            console.error('Error deleting attendance:', error);
            Utils.showNotification('Error deleting attendance: ' + error.message, 'error');
        }
    }

    async showAttendanceForm(eventId) {
        // Navigate to attendance page and select the event
        app.navigateToPage('attendance');
        
        // Wait for the page to load, then select the event
        setTimeout(() => {
            const selector = document.getElementById('event-selector');
            if (selector) {
                selector.value = eventId;
                this.loadEventAttendance(eventId);
            }
        }, 100);
    }

    async viewAttendance(eventId) {
        // Navigate to attendance page and select the event
        app.navigateToPage('attendance');
        
        // Wait for the page to load, then select the event
        setTimeout(() => {
            const selector = document.getElementById('event-selector');
            if (selector) {
                selector.value = eventId;
                this.loadEventAttendance(eventId);
            }
        }, 100);
    }
}

// Initialize attendance manager
const attendanceManager = new AttendanceManager();

// Setup form handlers when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    // Attendance form handler
    document.addEventListener('submit', (e) => {
        if (e.target.id === 'attendance-form') {
            e.preventDefault();
            attendanceManager.saveAttendance();
        }
    });
});

// Export for use in other modules
window.attendanceManager = attendanceManager;
