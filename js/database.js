// Database Operations Module
class DatabaseManager {
    constructor() {
        this.supabase = supabase;
    }

    // Seniors Management
    async getSeniors(filters = {}) {
        let query = this.supabase.from('seniors').select('*');
        
        // Apply filters based on user role
        if (authManager.isStaff()) {
            query = query.eq('barangay', authManager.getBarangay());
        }
        
        if (filters.classification) {
            query = query.eq('classification', filters.classification);
        }
        
        if (filters.has_benefit !== undefined) {
            query = query.eq('has_benefit', filters.has_benefit);
        }
        
        if (filters.barangay && authManager.isAdmin()) {
            query = query.eq('barangay', filters.barangay);
        }

        const { data, error } = await query.order('created_at', { ascending: false });
        return { data, error };
    }

    async getSenior(id) {
        const { data, error } = await this.supabase
            .from('seniors')
            .select('*')
            .eq('id', id)
            .single();
        return { data, error };
    }

    async createSenior(seniorData) {
        const { data, error } = await this.supabase
            .from('seniors')
            .insert([seniorData])
            .select()
            .single();
        return { data, error };
    }

    async updateSenior(id, updates) {
        const { data, error } = await this.supabase
            .from('seniors')
            .update(updates)
            .eq('id', id)
            .select()
            .single();
        return { data, error };
    }

    async deleteSenior(id) {
        const { error } = await this.supabase
            .from('seniors')
            .delete()
            .eq('id', id);
        return { error };
    }

    // Events Management
    async getEvents(filters = {}) {
        let query = this.supabase.from('events').select('*');
        
        // Apply filters based on user role
        if (authManager.isStaff()) {
            query = query.or(`scope.eq.municipality,barangay.eq.${authManager.getBarangay()}`);
        }
        
        if (filters.scope) {
            query = query.eq('scope', filters.scope);
        }
        
        if (filters.barangay && authManager.isAdmin()) {
            query = query.eq('barangay', filters.barangay);
        }

        const { data, error } = await query.order('event_date', { ascending: true });
        return { data, error };
    }

    async createEvent(eventData) {
        const { data, error } = await this.supabase
            .from('events')
            .insert([eventData])
            .select()
            .single();
        return { data, error };
    }

    async updateEvent(id, updates) {
        const { data, error } = await this.supabase
            .from('events')
            .update(updates)
            .eq('id', id)
            .select()
            .single();
        return { data, error };
    }

    async deleteEvent(id) {
        const { error } = await this.supabase
            .from('events')
            .delete()
            .eq('id', id);
        return { error };
    }

    // Attendance Management
    async getAttendance(eventId) {
        const { data, error } = await this.supabase
            .from('attendance')
            .select(`
                *,
                seniors (
                    id,
                    first_name,
                    last_name,
                    barangay
                )
            `)
            .eq('event_id', eventId);
        return { data, error };
    }

    async markAttendance(eventId, seniorId, status) {
        const { data, error } = await this.supabase
            .from('attendance')
            .upsert([{
                event_id: eventId,
                senior_id: seniorId,
                status: status
            }])
            .select()
            .single();
        return { data, error };
    }

    async bulkMarkAttendance(eventId, attendanceData) {
        const attendanceRecords = attendanceData.map(item => ({
            event_id: eventId,
            senior_id: item.senior_id,
            status: item.status
        }));

        const { data, error } = await this.supabase
            .from('attendance')
            .upsert(attendanceRecords)
            .select();
        return { data, error };
    }

    // Benefits Management
    async getBenefits(filters = {}) {
        let query = this.supabase
            .from('benefits')
            .select(`
                *,
                seniors (
                    id,
                    first_name,
                    last_name,
                    barangay
                )
            `);
        
        if (filters.senior_id) {
            query = query.eq('senior_id', filters.senior_id);
        }
        
        if (filters.benefit_name) {
            query = query.eq('benefit_name', filters.benefit_name);
        }

        const { data, error } = await query.order('date_given', { ascending: false });
        return { data, error };
    }

    async createBenefit(benefitData) {
        const { data, error } = await this.supabase
            .from('benefits')
            .insert([benefitData])
            .select()
            .single();
        return { data, error };
    }

    async updateBenefit(id, updates) {
        const { data, error } = await this.supabase
            .from('benefits')
            .update(updates)
            .eq('id', id)
            .select()
            .single();
        return { data, error };
    }

    async deleteBenefit(id) {
        const { error } = await this.supabase
            .from('benefits')
            .delete()
            .eq('id', id);
        return { error };
    }

    // Users Management (Admin only)
    async getUsers() {
        if (!authManager.isAdmin()) {
            return { data: null, error: 'Unauthorized' };
        }

        const { data, error } = await this.supabase
            .from('users')
            .select('*')
            .order('created_at', { ascending: false });
        return { data, error };
    }

    async createUser(userData) {
        if (!authManager.isAdmin()) {
            return { data: null, error: 'Unauthorized' };
        }

        const { data, error } = await this.supabase
            .from('users')
            .insert([userData])
            .select()
            .single();
        return { data, error };
    }

    async updateUser(id, updates) {
        if (!authManager.isAdmin()) {
            return { data: null, error: 'Unauthorized' };
        }

        const { data, error } = await this.supabase
            .from('users')
            .update(updates)
            .eq('id', id)
            .select()
            .single();
        return { data, error };
    }

    async deleteUser(id) {
        if (!authManager.isAdmin()) {
            return { data: null, error: 'Unauthorized' };
        }

        const { error } = await this.supabase
            .from('users')
            .delete()
            .eq('id', id);
        return { error };
    }

    // Statistics and Reports
    async getDashboardStats() {
        const stats = {};

        // Get seniors count
        const { data: seniorsData } = await this.getSeniors();
        stats.totalSeniors = seniorsData?.length || 0;

        // Get seniors with benefits
        const { data: seniorsWithBenefits } = await this.getSeniors({ has_benefit: true });
        stats.seniorsWithBenefits = seniorsWithBenefits?.length || 0;

        // Get seniors without benefits
        const { data: seniorsWithoutBenefits } = await this.getSeniors({ has_benefit: false });
        stats.seniorsWithoutBenefits = seniorsWithoutBenefits?.length || 0;

        // Get upcoming events
        const today = new Date().toISOString().split('T')[0];
        const { data: upcomingEvents } = await this.supabase
            .from('events')
            .select('*')
            .gte('event_date', today)
            .order('event_date', { ascending: true })
            .limit(5);
        stats.upcomingEvents = upcomingEvents || [];

        // Get recent activities (last 10)
        const { data: recentActivities } = await this.supabase
            .from('benefits')
            .select(`
                *,
                seniors (
                    first_name,
                    last_name
                )
            `)
            .order('created_at', { ascending: false })
            .limit(10);
        stats.recentActivities = recentActivities || [];

        return stats;
    }

    // Real-time subscriptions
    subscribeToSeniors(callback) {
        return this.supabase
            .channel('seniors-changes')
            .on('postgres_changes', 
                { event: '*', schema: 'public', table: 'seniors' }, 
                callback
            )
            .subscribe();
    }

    subscribeToEvents(callback) {
        return this.supabase
            .channel('events-changes')
            .on('postgres_changes', 
                { event: '*', schema: 'public', table: 'events' }, 
                callback
            )
            .subscribe();
    }

    subscribeToBenefits(callback) {
        return this.supabase
            .channel('benefits-changes')
            .on('postgres_changes', 
                { event: '*', schema: 'public', table: 'benefits' }, 
                callback
            )
            .subscribe();
    }
}

// Initialize database manager
const dbManager = new DatabaseManager();

// Export for use in other modules
window.dbManager = dbManager;
