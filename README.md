# LoLaKo - OSCA Management System

A comprehensive web-based application for managing the Office of Senior Citizen Affairs (OSCA) in Manolo Fortich, Bukidnon. This system provides role-based access for administrators and barangay staff to manage senior citizen records, events, attendance, and benefits distribution.

## Features

### 👥 User Management
- **Admin (OSCA Head)**: Full system control, municipality-wide management
- **Staff (Barangay Staff)**: Manage seniors within their assigned barangay only

### 🧓 Senior Citizen Management
- Digital registration and profile management
- Local and National senior classification
- Senior ID generation (printable)
- Benefits status tracking
- Emergency contact information

### 📅 Event Management
- Municipality-wide events (Admin only)
- Barangay-specific events (Staff)
- Event calendar system
- Event status tracking (upcoming, ongoing, completed, cancelled)

### ✅ Attendance Tracking
- Event attendance monitoring
- Bulk attendance marking
- Attendance reports
- Senior participation tracking

### 🎁 Benefits Distribution
- Track benefit distribution
- Multiple benefit types (cash, goods, services)
- Benefits history
- Senior benefit status management

### 📊 Reports & Analytics
- Senior citizens reports
- Benefits distribution reports
- Event attendance reports
- System summary reports
- Export to CSV/PDF

## Technology Stack

- **Frontend**: HTML5, CSS3, JavaScript (Vanilla)
- **Backend**: Supabase (PostgreSQL, Authentication, Real-time)
- **Styling**: Custom CSS with responsive design
- **Icons**: Font Awesome
- **Hosting**: Compatible with Netlify, Vercel, or any static hosting

## Setup Instructions

### 1. Supabase Setup

1. Create a new project at [supabase.com](https://supabase.com)
2. Go to the SQL Editor in your Supabase dashboard
3. Run the SQL script from `database/schema.sql` to create all tables and policies
4. Go to Settings > API to get your project URL and anon key

### 2. Configuration

1. Open `js/config.js`
2. Replace the placeholder values:
   ```javascript
   const SUPABASE_URL = 'YOUR_SUPABASE_URL';
   const SUPABASE_ANON_KEY = 'YOUR_SUPABASE_ANON_KEY';
   ```

### 3. Initial Data Setup

The database schema includes sample data, but you can add your own:

1. **Create Admin User**: Use Supabase Auth to create an admin user
2. **Add User Record**: Insert a record in the `users` table with role 'admin'
3. **Create Staff Users**: Add barangay staff users as needed

### 4. Deployment

#### Option 1: Netlify
1. Connect your GitHub repository to Netlify
2. Set build command: (leave empty for static site)
3. Set publish directory: `/` (root)
4. Deploy

#### Option 2: Vercel
1. Connect your GitHub repository to Vercel
2. Set framework preset: Other
3. Deploy

#### Option 3: Traditional Web Hosting
1. Upload all files to your web server
2. Ensure HTTPS is enabled for Supabase compatibility

## File Structure

```
lolakocapstone2/
├── index.html              # Main application file
├── styles/
│   ├── main.css           # Core styles
│   ├── dashboard.css      # Dashboard-specific styles
│   ├── forms.css          # Form styles
│   └── responsive.css     # Responsive design
├── js/
│   ├── config.js          # Supabase configuration
│   ├── auth.js            # Authentication management
│   ├── database.js        # Database operations
│   ├── utils.js           # Utility functions
│   ├── app.js             # Main application controller
│   ├── dashboard.js       # Dashboard module
│   ├── seniors.js         # Senior management
│   ├── events.js          # Event management
│   ├── attendance.js      # Attendance tracking
│   ├── benefits.js        # Benefits management
│   ├── reports.js         # Reports generation
│   └── users.js           # User management (admin)
├── database/
│   └── schema.sql         # Database schema and sample data
└── README.md              # This file
```

## Usage Guide

### For Administrators

1. **Login** with admin credentials
2. **Manage Users**: Add/edit barangay staff accounts
3. **Senior Management**: View all seniors, create/edit records
4. **Events**: Create municipality-wide events
5. **Reports**: Generate comprehensive system reports
6. **Benefits**: Track all benefit distributions

### For Barangay Staff

1. **Login** with staff credentials
2. **Senior Management**: Manage seniors in assigned barangay only
3. **Events**: Create barangay-specific events, view municipality events
4. **Attendance**: Mark attendance for barangay events
5. **Benefits**: Record benefit distributions for barangay seniors

## Security Features

- **Row Level Security (RLS)**: Database-level access control
- **Role-based Access**: Admin vs Staff permissions
- **Barangay Isolation**: Staff can only access their assigned barangay data
- **Input Validation**: Client and server-side validation
- **Secure Authentication**: Supabase Auth integration

## Browser Compatibility

- Chrome 80+
- Firefox 75+
- Safari 13+
- Edge 80+

## Support

For technical support or feature requests, please contact the development team.

## License

This project is developed for the Office of Senior Citizen Affairs, Manolo Fortich, Bukidnon.

---

**Note**: Remember to update the Supabase configuration with your actual project credentials before deployment.
