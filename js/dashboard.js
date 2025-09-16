// Dashboard Module
class DashboardManager {
    constructor() {
        this.stats = null;
        this.subscriptions = [];
    }

    async render() {
        try {
            // Load dashboard statistics
            this.stats = await dbManager.getDashboardStats();
            
            return `
                <div class="dashboard">
                    ${this.renderStatsCards()}
                    ${this.renderQuickActions()}
                    <div class="dashboard-grid">
                        <div class="dashboard-left">
                            ${this.renderRecentActivities()}
                            ${this.renderUpcomingEvents()}
                        </div>
                        <div class="dashboard-right">
                            ${this.renderBenefitsDistribution()}
                            ${this.renderCharts()}
                        </div>
                    </div>
                </div>
            `;
        } catch (error) {
            console.error('Error rendering dashboard:', error);
            return `
                <div class="error-message">
                    <i class="fas fa-exclamation-triangle"></i>
                    Error loading dashboard: ${error.message}
                </div>
            `;
        }
    }

    renderStatsCards() {
        const stats = this.stats;
        if (!stats) return '';

        return `
            <div class="stats-grid">
                <div class="stat-card">
                    <div class="stat-header">
                        <div class="stat-title">Total Seniors</div>
                        <div class="stat-icon">
                            <i class="fas fa-users"></i>
                        </div>
                    </div>
                    <div class="stat-value">${stats.totalSeniors}</div>
                    <div class="stat-change positive">
                        <i class="fas fa-arrow-up"></i>
                        All registered seniors
                    </div>
                </div>
                
                <div class="stat-card success">
                    <div class="stat-header">
                        <div class="stat-title">With Benefits</div>
                        <div class="stat-icon">
                            <i class="fas fa-gift"></i>
                        </div>
                    </div>
                    <div class="stat-value">${stats.seniorsWithBenefits}</div>
                    <div class="stat-change positive">
                        <i class="fas fa-check"></i>
                        ${stats.totalSeniors > 0 ? Math.round((stats.seniorsWithBenefits / stats.totalSeniors) * 100) : 0}% coverage
                    </div>
                </div>
                
                <div class="stat-card warning">
                    <div class="stat-header">
                        <div class="stat-title">Without Benefits</div>
                        <div class="stat-icon">
                            <i class="fas fa-exclamation-triangle"></i>
                        </div>
                    </div>
                    <div class="stat-value">${stats.seniorsWithoutBenefits}</div>
                    <div class="stat-change ${stats.seniorsWithoutBenefits > 0 ? 'negative' : 'positive'}">
                        <i class="fas fa-${stats.seniorsWithoutBenefits > 0 ? 'exclamation' : 'check'}"></i>
                        ${stats.totalSeniors > 0 ? Math.round((stats.seniorsWithoutBenefits / stats.totalSeniors) * 100) : 0}% pending
                    </div>
                </div>
                
                <div class="stat-card info">
                    <div class="stat-header">
                        <div class="stat-title">Upcoming Events</div>
                        <div class="stat-icon">
                            <i class="fas fa-calendar-alt"></i>
                        </div>
                    </div>
                    <div class="stat-value">${stats.upcomingEvents.length}</div>
                    <div class="stat-change positive">
                        <i class="fas fa-calendar"></i>
                        Next 5 events
                    </div>
                </div>
            </div>
        `;
    }

    renderQuickActions() {
        const isAdmin = authManager.isAdmin();
        
        return `
            <div class="quick-actions">
                <div class="quick-action" onclick="app.showModal('Add Senior Citizen', seniorsManager.renderAddForm())">
                    <i class="fas fa-user-plus"></i>
                    <h4>Add Senior</h4>
                    <p>Register new senior citizen</p>
                </div>
                
                <div class="quick-action" onclick="app.showModal('Create Event', eventsManager.renderAddForm())">
                    <i class="fas fa-calendar-plus"></i>
                    <h4>Create Event</h4>
                    <p>${isAdmin ? 'Municipality-wide' : 'Barangay'} event</p>
                </div>
                
                <div class="quick-action" onclick="app.navigateToPage('benefits')">
                    <i class="fas fa-gift"></i>
                    <h4>Distribute Benefits</h4>
                    <p>Record benefit distribution</p>
                </div>
                
                <div class="quick-action" onclick="seniorsManager.generateSeniorID()">
                    <i class="fas fa-id-card"></i>
                    <h4>Generate ID</h4>
                    <p>Print senior citizen ID</p>
                </div>
                
                ${isAdmin ? `
                <div class="quick-action" onclick="app.navigateToPage('users')">
                    <i class="fas fa-user-cog"></i>
                    <h4>Manage Users</h4>
                    <p>Add/edit staff accounts</p>
                </div>
                
                <div class="quick-action" onclick="app.navigateToPage('reports')">
                    <i class="fas fa-chart-bar"></i>
                    <h4>Generate Report</h4>
                    <p>Create system reports</p>
                </div>
                ` : ''}
            </div>
        `;
    }

    renderRecentActivities() {
        const activities = this.stats?.recentActivities || [];
        
        if (activities.length === 0) {
            return `
                <div class="card">
                    <div class="card-header">
                        <h3><i class="fas fa-history"></i> Recent Activities</h3>
                        <p>Latest system activities</p>
                    </div>
                    <div class="card-body">
                        <div class="empty-state">
                            <i class="fas fa-history"></i>
                            <h3>No Recent Activities</h3>
                            <p>Activities will appear here as they happen.</p>
                        </div>
                    </div>
                </div>
            `;
        }

        return `
            <div class="card">
                <div class="card-header">
                    <h3><i class="fas fa-history"></i> Recent Activities</h3>
                    <p>Latest system activities</p>
                </div>
                <div class="card-body">
                    <div class="activity-list">
                        ${activities.map(activity => this.renderActivityItem(activity)).join('')}
                    </div>
                </div>
            </div>
        `;
    }

    renderActivityItem(activity) {
        const seniorName = activity.seniors ? 
            `${activity.seniors.first_name} ${activity.seniors.last_name}` : 
            'Unknown Senior';
        
        const timeAgo = Utils.formatDateTime(activity.created_at);
        
        return `
            <div class="activity-item">
                <div class="activity-icon benefit">
                    <i class="fas fa-gift"></i>
                </div>
                <div class="activity-content">
                    <div class="activity-title">Benefit Distributed</div>
                    <div class="activity-description">
                        ${activity.benefit_name} given to ${seniorName}
                    </div>
                </div>
                <div class="activity-time">${timeAgo}</div>
            </div>
        `;
    }

    renderUpcomingEvents() {
        const events = this.stats?.upcomingEvents || [];
        
        if (events.length === 0) {
            return `
                <div class="card">
                    <div class="card-header">
                        <h3><i class="fas fa-calendar-alt"></i> Upcoming Events</h3>
                        <p>Next scheduled events</p>
                    </div>
                    <div class="card-body">
                        <div class="empty-state">
                            <i class="fas fa-calendar-alt"></i>
                            <h3>No Upcoming Events</h3>
                            <p>Create events to see them here.</p>
                        </div>
                    </div>
                </div>
            `;
        }

        return `
            <div class="card">
                <div class="card-header">
                    <h3><i class="fas fa-calendar-alt"></i> Upcoming Events</h3>
                    <p>Next scheduled events</p>
                </div>
                <div class="card-body">
                    <div class="events-list">
                        ${events.map(event => this.renderEventItem(event)).join('')}
                    </div>
                </div>
            </div>
        `;
    }

    renderEventItem(event) {
        const eventDate = Utils.formatDate(event.event_date);
        const eventTime = event.event_time || 'All Day';
        const scope = event.scope === 'municipality' ? 'Municipality' : 'Barangay';
        
        return `
            <div class="event-item">
                <div class="event-date">
                    <i class="fas fa-calendar"></i>
                    <span>${eventDate} at ${eventTime}</span>
                </div>
                <div class="event-title">${event.title}</div>
                <div class="event-description">${event.description || 'No description'}</div>
                <div class="event-meta">
                    <span class="event-scope ${event.scope}">${scope}</span>
                    ${event.location ? `<span><i class="fas fa-map-marker-alt"></i> ${event.location}</span>` : ''}
                </div>
            </div>
        `;
    }

    renderBenefitsDistribution() {
        const stats = this.stats;
        if (!stats) return '';

        const benefits = [
            { name: 'Social Pension', count: Math.floor(stats.seniorsWithBenefits * 0.8) },
            { name: 'Health Benefits', count: Math.floor(stats.seniorsWithBenefits * 0.6) },
            { name: 'Food Assistance', count: Math.floor(stats.seniorsWithBenefits * 0.4) },
            { name: 'Transportation', count: Math.floor(stats.seniorsWithBenefits * 0.3) }
        ];

        return `
            <div class="card">
                <div class="card-header">
                    <h3><i class="fas fa-chart-pie"></i> Benefits Distribution</h3>
                    <p>Current benefit types</p>
                </div>
                <div class="card-body">
                    <ul class="benefits-list">
                        ${benefits.map(benefit => `
                            <li class="benefit-item">
                                <span class="benefit-name">${benefit.name}</span>
                                <span class="benefit-count">${benefit.count}</span>
                            </li>
                        `).join('')}
                    </ul>
                </div>
            </div>
        `;
    }

    renderCharts() {
        return `
            <div class="card">
                <div class="card-header">
                    <h3><i class="fas fa-chart-line"></i> Senior Demographics</h3>
                    <p>Age distribution and trends</p>
                </div>
                <div class="card-body">
                    <div class="chart-container">
                        <i class="fas fa-chart-bar"></i>
                        <p>Chart visualization would go here</p>
                        <small>Integration with Chart.js or similar library</small>
                    </div>
                </div>
            </div>
        `;
    }

    // Setup real-time subscriptions
    setupSubscriptions() {
        // Subscribe to seniors changes
        const seniorsSubscription = dbManager.subscribeToSeniors((payload) => {
            console.log('Seniors changed:', payload);
            this.refreshStats();
        });

        // Subscribe to events changes
        const eventsSubscription = dbManager.subscribeToEvents((payload) => {
            console.log('Events changed:', payload);
            this.refreshStats();
        });

        // Subscribe to benefits changes
        const benefitsSubscription = dbManager.subscribeToBenefits((payload) => {
            console.log('Benefits changed:', payload);
            this.refreshStats();
        });

        this.subscriptions = [seniorsSubscription, eventsSubscription, benefitsSubscription];
    }

    // Cleanup subscriptions
    cleanup() {
        this.subscriptions.forEach(subscription => {
            if (subscription && subscription.unsubscribe) {
                subscription.unsubscribe();
            }
        });
        this.subscriptions = [];
    }

    // Refresh dashboard statistics
    async refreshStats() {
        try {
            this.stats = await dbManager.getDashboardStats();
            // Re-render the dashboard
            app.refreshCurrentPage();
        } catch (error) {
            console.error('Error refreshing stats:', error);
        }
    }
}

// Initialize dashboard manager
const dashboardManager = new DashboardManager();

// Export for use in other modules
window.dashboardManager = dashboardManager;
