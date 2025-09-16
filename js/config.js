// Supabase Configuration
const SUPABASE_URL = 'YOUR_SUPABASE_URL';
const SUPABASE_ANON_KEY = 'YOUR_SUPABASE_ANON_KEY';

// Initialize Supabase client
const supabase = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// App Configuration
const APP_CONFIG = {
    name: 'LoLaKo',
    version: '1.0.0',
    municipality: 'Manolo Fortich, Bukidnon',
    roles: {
        admin: 'admin',
        staff: 'staff'
    },
    seniorClassifications: {
        local: 'local',
        national: 'national'
    },
    eventScopes: {
        municipality: 'municipality',
        barangay: 'barangay'
    },
    attendanceStatus: {
        present: 'present',
        absent: 'absent'
    },
    benefitStatus: {
        done: true,
        none: false
    }
};

// Barangay List for Manolo Fortich, Bukidnon
const BARANGAYS = [
    'Agusan Canyon',
    'Alae',
    'Dahilayan',
    'Dalirig',
    'Damilag',
    'Impalambong',
    'Indalaza',
    'Kalugmanan',
    'Lingion',
    'Lunocan',
    'Maluko',
    'Manolo Fortich',
    'Minsuro',
    'Mintapod',
    'Pangantucan',
    'Patpat',
    'Poblacion',
    'San Miguel',
    'Sankanan',
    'Tankulan',
    'Ticala'
];

// Export for use in other modules
window.supabase = supabase;
window.APP_CONFIG = APP_CONFIG;
window.BARANGAYS = BARANGAYS;
