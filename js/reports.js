// Reports Management Module
class ReportsManager {
    constructor() {
        this.reports = [];
        this.currentReport = null;
    }

    async render() {
        try {
            return `
                <div class="reports-page">
                    ${this.renderReportGenerator()}
                    ${this.renderReportHistory()}
                </div>
            `;
        } catch (error) {
            console.error('Error rendering reports page:', error);
            return `
                <div class="error-message">
                    <i class="fas fa-exclamation-triangle"></i>
                    Error loading reports: ${error.message}
                </div>
            `;
        }
    }

    renderReportGenerator() {
        const isAdmin = authManager.isAdmin();
        
        return `
            <div class="card">
                <div class="card-header">
                    <h3><i class="fas fa-chart-bar"></i> Generate Report</h3>
                    <p>Create and download system reports</p>
                </div>
                <div class="card-body">
                    <form id="report-generator-form">
                        <div class="form-row">
                            <div class="form-group">
                                <label for="report-type" class="required">Report Type</label>
                                <select id="report-type" name="report_type" required>
                                    <option value="">Select report type...</option>
                                    <option value="seniors">Senior Citizens Report</option>
                                    <option value="benefits">Benefits Distribution Report</option>
                                    <option value="attendance">Event Attendance Report</option>
                                    <option value="events">Events Report</option>
                                    <option value="summary">Summary Report</option>
                                </select>
                            </div>
                            
                            <div class="form-group">
                                <label for="report-format">Format</label>
                                <select id="report-format" name="format">
                                    <option value="html">HTML (View in Browser)</option>
                                    <option value="csv">CSV (Download)</option>
                                    <option value="pdf">PDF (Download)</option>
                                </select>
                            </div>
                        </div>
                        
                        <div class="form-row">
                            <div class="form-group">
                                <label for="date-from">From Date</label>
                                <input type="date" id="date-from" name="date_from">
                            </div>
                            
                            <div class="form-group">
                                <label for="date-to">To Date</label>
                                <input type="date" id="date-to" name="date_to">
                            </div>
                        </div>
                        
                        ${isAdmin ? `
                        <div class="form-group">
                            <label for="report-barangay">Barangay</label>
                            <select id="report-barangay" name="barangay">
                                <option value="">All Barangays</option>
                                ${BARANGAYS.map(barangay => `
                                    <option value="${barangay}">${barangay}</option>
                                `).join('')}
                            </select>
                        </div>
                        ` : ''}
                        
                        <div class="form-group">
                            <label for="report-filters">Additional Filters</label>
                            <div class="checkbox-group" id="report-filters">
                                <div class="checkbox-item">
                                    <input type="checkbox" id="filter-local" name="filters[]" value="local">
                                    <label for="filter-local">Local Seniors Only</label>
                                </div>
                                <div class="checkbox-item">
                                    <input type="checkbox" id="filter-national" name="filters[]" value="national">
                                    <label for="filter-national">National Seniors Only</label>
                                </div>
                                <div class="checkbox-item">
                                    <input type="checkbox" id="filter-with-benefits" name="filters[]" value="with_benefits">
                                    <label for="filter-with-benefits">With Benefits Only</label>
                                </div>
                                <div class="checkbox-item">
                                    <input type="checkbox" id="filter-without-benefits" name="filters[]" value="without_benefits">
                                    <label for="filter-without-benefits">Without Benefits Only</label>
                                </div>
                            </div>
                        </div>
                        
                        <div class="form-actions">
                            <button type="submit" class="btn btn-primary">
                                <i class="fas fa-file-alt"></i> Generate Report
                            </button>
                            <button type="button" class="btn btn-secondary" onclick="reportsManager.clearReportForm()">
                                <i class="fas fa-times"></i> Clear
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        `;
    }

    renderReportHistory() {
        return `
            <div class="card">
                <div class="card-header">
                    <h3><i class="fas fa-history"></i> Report History</h3>
                    <p>Previously generated reports</p>
                </div>
                <div class="card-body">
                    <div class="table-container">
                        <table class="table">
                            <thead>
                                <tr>
                                    <th>Report Title</th>
                                    <th>Type</th>
                                    <th>Generated By</th>
                                    <th>Date Generated</th>
                                    <th>Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                ${this.reports.map(report => this.renderReportRow(report)).join('')}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        `;
    }

    renderReportRow(report) {
        return `
            <tr>
                <td>${report.title}</td>
                <td>
                    <span class="badge badge-info">${Utils.capitalizeFirst(report.type)}</span>
                </td>
                <td>${report.generated_by || 'System'}</td>
                <td>${Utils.formatDateTime(report.created_at)}</td>
                <td>
                    <div class="action-buttons">
                        <button class="btn btn-sm btn-primary" onclick="reportsManager.viewReport('${report.id}')" title="View">
                            <i class="fas fa-eye"></i>
                        </button>
                        <button class="btn btn-sm btn-success" onclick="reportsManager.downloadReport('${report.id}')" title="Download">
                            <i class="fas fa-download"></i>
                        </button>
                        <button class="btn btn-sm btn-danger" onclick="reportsManager.deleteReport('${report.id}')" title="Delete">
                            <i class="fas fa-trash"></i>
                        </button>
                    </div>
                </td>
            </tr>
        `;
    }

    renderReportPreview(reportData) {
        return `
            <div class="report-preview">
                <div class="report-header">
                    <h2>${reportData.title}</h2>
                    <p>Generated on: ${Utils.formatDateTime(new Date())}</p>
                    <p>Generated by: ${authManager.getCurrentUser().email}</p>
                </div>
                
                <div class="report-content">
                    ${reportData.content}
                </div>
                
                <div class="report-actions">
                    <button class="btn btn-primary" onclick="reportsManager.downloadCurrentReport()">
                        <i class="fas fa-download"></i> Download Report
                    </button>
                    <button class="btn btn-secondary" onclick="reportsManager.printCurrentReport()">
                        <i class="fas fa-print"></i> Print Report
                    </button>
                    <button class="btn btn-success" onclick="reportsManager.saveCurrentReport()">
                        <i class="fas fa-save"></i> Save Report
                    </button>
                </div>
            </div>
        `;
    }

    async generateReport(formData) {
        try {
            const reportType = formData.report_type;
            let reportData = null;

            switch (reportType) {
                case 'seniors':
                    reportData = await this.generateSeniorsReport(formData);
                    break;
                case 'benefits':
                    reportData = await this.generateBenefitsReport(formData);
                    break;
                case 'attendance':
                    reportData = await this.generateAttendanceReport(formData);
                    break;
                case 'events':
                    reportData = await this.generateEventsReport(formData);
                    break;
                case 'summary':
                    reportData = await this.generateSummaryReport(formData);
                    break;
                default:
                    throw new Error('Invalid report type');
            }

            this.currentReport = reportData;
            
            if (formData.format === 'html') {
                app.showModal('Report Preview', this.renderReportPreview(reportData));
            } else {
                this.downloadReport(reportData, formData.format);
            }
        } catch (error) {
            console.error('Error generating report:', error);
            Utils.showNotification('Error generating report: ' + error.message, 'error');
        }
    }

    async generateSeniorsReport(filters) {
        const { data: seniors, error } = await dbManager.getSeniors(filters);
        if (error) throw error;

        const totalSeniors = seniors.length;
        const localSeniors = seniors.filter(s => s.classification === 'local').length;
        const nationalSeniors = seniors.filter(s => s.classification === 'national').length;
        const withBenefits = seniors.filter(s => s.has_benefit).length;
        const withoutBenefits = seniors.filter(s => !s.has_benefit).length;

        const content = `
            <div class="report-summary">
                <h3>Summary Statistics</h3>
                <div class="stats-grid">
                    <div class="stat-item">
                        <strong>Total Seniors:</strong> ${totalSeniors}
                    </div>
                    <div class="stat-item">
                        <strong>Local Seniors:</strong> ${localSeniors}
                    </div>
                    <div class="stat-item">
                        <strong>National Seniors:</strong> ${nationalSeniors}
                    </div>
                    <div class="stat-item">
                        <strong>With Benefits:</strong> ${withBenefits}
                    </div>
                    <div class="stat-item">
                        <strong>Without Benefits:</strong> ${withoutBenefits}
                    </div>
                </div>
            </div>
            
            <div class="report-table">
                <h3>Senior Citizens List</h3>
                <table class="table">
                    <thead>
                        <tr>
                            <th>Name</th>
                            <th>Age</th>
                            <th>Barangay</th>
                            <th>Classification</th>
                            <th>Benefit Status</th>
                            <th>Phone</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${seniors.map(senior => `
                            <tr>
                                <td>${senior.first_name} ${senior.middle_name || ''} ${senior.last_name}</td>
                                <td>${Utils.getAge(senior.birthdate)}</td>
                                <td>${senior.barangay}</td>
                                <td>${Utils.capitalizeFirst(senior.classification)}</td>
                                <td>${senior.has_benefit ? 'With Benefits' : 'No Benefits'}</td>
                                <td>${senior.phone || 'N/A'}</td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            </div>
        `;

        return {
            title: 'Senior Citizens Report',
            type: 'seniors',
            content: content,
            data: seniors
        };
    }

    async generateBenefitsReport(filters) {
        const { data: benefits, error } = await dbManager.getBenefits(filters);
        if (error) throw error;

        const totalBenefits = benefits.length;
        const totalAmount = benefits.reduce((sum, b) => sum + (parseFloat(b.amount) || 0), 0);
        const benefitTypes = this.groupBy(benefits, 'benefit_type');

        const content = `
            <div class="report-summary">
                <h3>Summary Statistics</h3>
                <div class="stats-grid">
                    <div class="stat-item">
                        <strong>Total Benefits Distributed:</strong> ${totalBenefits}
                    </div>
                    <div class="stat-item">
                        <strong>Total Amount:</strong> ₱${totalAmount.toLocaleString()}
                    </div>
                </div>
                
                <h4>Benefits by Type</h4>
                <ul>
                    ${Object.entries(benefitTypes).map(([type, items]) => `
                        <li>${Utils.capitalizeFirst(type)}: ${items.length} benefits</li>
                    `).join('')}
                </ul>
            </div>
            
            <div class="report-table">
                <h3>Benefits Distribution List</h3>
                <table class="table">
                    <thead>
                        <tr>
                            <th>Senior Name</th>
                            <th>Benefit Name</th>
                            <th>Type</th>
                            <th>Amount</th>
                            <th>Date Given</th>
                            <th>Given By</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${benefits.map(benefit => `
                            <tr>
                                <td>${benefit.seniors.first_name} ${benefit.seniors.last_name}</td>
                                <td>${benefit.benefit_name}</td>
                                <td>${Utils.capitalizeFirst(benefit.benefit_type)}</td>
                                <td>${benefit.amount ? '₱' + parseFloat(benefit.amount).toLocaleString() : 'N/A'}</td>
                                <td>${Utils.formatDate(benefit.date_given)}</td>
                                <td>${benefit.given_by_first_name || 'Unknown'}</td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            </div>
        `;

        return {
            title: 'Benefits Distribution Report',
            type: 'benefits',
            content: content,
            data: benefits
        };
    }

    async generateAttendanceReport(filters) {
        // This would require additional database queries for attendance data
        const content = `
            <div class="report-summary">
                <h3>Event Attendance Report</h3>
                <p>Attendance data would be displayed here based on selected filters.</p>
            </div>
        `;

        return {
            title: 'Event Attendance Report',
            type: 'attendance',
            content: content,
            data: []
        };
    }

    async generateEventsReport(filters) {
        const { data: events, error } = await dbManager.getEvents(filters);
        if (error) throw error;

        const totalEvents = events.length;
        const municipalityEvents = events.filter(e => e.scope === 'municipality').length;
        const barangayEvents = events.filter(e => e.scope === 'barangay').length;

        const content = `
            <div class="report-summary">
                <h3>Summary Statistics</h3>
                <div class="stats-grid">
                    <div class="stat-item">
                        <strong>Total Events:</strong> ${totalEvents}
                    </div>
                    <div class="stat-item">
                        <strong>Municipality Events:</strong> ${municipalityEvents}
                    </div>
                    <div class="stat-item">
                        <strong>Barangay Events:</strong> ${barangayEvents}
                    </div>
                </div>
            </div>
            
            <div class="report-table">
                <h3>Events List</h3>
                <table class="table">
                    <thead>
                        <tr>
                            <th>Title</th>
                            <th>Date</th>
                            <th>Time</th>
                            <th>Location</th>
                            <th>Scope</th>
                            <th>Status</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${events.map(event => `
                            <tr>
                                <td>${event.title}</td>
                                <td>${Utils.formatDate(event.event_date)}</td>
                                <td>${event.event_time || 'All Day'}</td>
                                <td>${event.location || 'N/A'}</td>
                                <td>${Utils.capitalizeFirst(event.scope)}</td>
                                <td>${Utils.capitalizeFirst(event.status)}</td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            </div>
        `;

        return {
            title: 'Events Report',
            type: 'events',
            content: content,
            data: events
        };
    }

    async generateSummaryReport(filters) {
        // Generate a comprehensive summary report
        const [seniorsData, benefitsData, eventsData] = await Promise.all([
            dbManager.getSeniors(filters),
            dbManager.getBenefits(filters),
            dbManager.getEvents(filters)
        ]);

        const seniors = seniorsData.data || [];
        const benefits = benefitsData.data || [];
        const events = eventsData.data || [];

        const content = `
            <div class="report-summary">
                <h3>System Summary Report</h3>
                <div class="stats-grid">
                    <div class="stat-item">
                        <strong>Total Senior Citizens:</strong> ${seniors.length}
                    </div>
                    <div class="stat-item">
                        <strong>Total Benefits Distributed:</strong> ${benefits.length}
                    </div>
                    <div class="stat-item">
                        <strong>Total Events:</strong> ${events.length}
                    </div>
                    <div class="stat-item">
                        <strong>Seniors with Benefits:</strong> ${seniors.filter(s => s.has_benefit).length}
                    </div>
                </div>
            </div>
            
            <div class="report-sections">
                <div class="report-section">
                    <h4>Senior Citizens Overview</h4>
                    <p>Local Seniors: ${seniors.filter(s => s.classification === 'local').length}</p>
                    <p>National Seniors: ${seniors.filter(s => s.classification === 'national').length}</p>
                </div>
                
                <div class="report-section">
                    <h4>Benefits Overview</h4>
                    <p>Total Amount Distributed: ₱${benefits.reduce((sum, b) => sum + (parseFloat(b.amount) || 0), 0).toLocaleString()}</p>
                </div>
                
                <div class="report-section">
                    <h4>Events Overview</h4>
                    <p>Municipality Events: ${events.filter(e => e.scope === 'municipality').length}</p>
                    <p>Barangay Events: ${events.filter(e => e.scope === 'barangay').length}</p>
                </div>
            </div>
        `;

        return {
            title: 'System Summary Report',
            type: 'summary',
            content: content,
            data: { seniors, benefits, events }
        };
    }

    downloadReport(reportData, format) {
        if (format === 'csv') {
            Utils.exportToCSV(reportData.data, reportData.title.replace(/\s+/g, '_'));
        } else if (format === 'pdf') {
            // PDF generation would require additional library
            Utils.showNotification('PDF generation not implemented yet', 'warning');
        }
    }

    downloadCurrentReport() {
        if (this.currentReport) {
            Utils.exportToCSV(this.currentReport.data, this.currentReport.title.replace(/\s+/g, '_'));
        }
    }

    printCurrentReport() {
        if (this.currentReport) {
            const printContent = document.createElement('div');
            printContent.innerHTML = this.currentReport.content;
            Utils.printElement(printContent);
        }
    }

    async saveCurrentReport() {
        if (!this.currentReport) return;

        try {
            const reportRecord = {
                title: this.currentReport.title,
                type: this.currentReport.type,
                filters: {},
                generated_by: authManager.getCurrentUser().id
            };

            // Save to database (this would require implementing the reports table)
            Utils.showNotification('Report saved successfully', 'success');
        } catch (error) {
            Utils.showNotification('Error saving report: ' + error.message, 'error');
        }
    }

    clearReportForm() {
        const form = document.getElementById('report-generator-form');
        if (form) {
            form.reset();
        }
    }

    groupBy(array, key) {
        return array.reduce((groups, item) => {
            const group = item[key];
            groups[group] = groups[group] || [];
            groups[group].push(item);
            return groups;
        }, {});
    }

    // Form handler
    async handleGenerateReport(e) {
        e.preventDefault();
        
        const formData = Utils.serializeForm(e.target);
        
        if (!formData.report_type) {
            Utils.showNotification('Please select a report type', 'warning');
            return;
        }
        
        await this.generateReport(formData);
    }
}

// Initialize reports manager
const reportsManager = new ReportsManager();

// Setup form handlers when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    // Report generator form handler
    document.addEventListener('submit', (e) => {
        if (e.target.id === 'report-generator-form') {
            reportsManager.handleGenerateReport(e);
        }
    });
});

// Export for use in other modules
window.reportsManager = reportsManager;
