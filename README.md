# Smart Resource Booking System

A modern, fully functional web application for managing resource bookings with role-based access, OTP authentication, and admin priority system.

## 🎯 Features

### 1. **OTP-Based Authentication**
- Secure login with 6-digit OTP verification
- Email/Phone input validation
- Demo OTP displayed in alert (for testing)
- Resend OTP functionality
- Session management with localStorage

### 2. **Role-Based Access**
- **User Role**: Can book meeting rooms and view only their bookings
- **Admin Role**: Full access to all resources, can override user bookings, view all bookings system-wide

### 3. **Smart Booking System**
- **Double Booking Prevention**: System prevents booking the same room at the same time
- **Admin Priority**: Admin can override user bookings with a confirmation modal
- **Availability Display**: Green (available) and Red (booked) time slots
- **Flexible Time Slots**: 8 time slots per day (9 AM - 4 PM)

### 4. **Modern Dashboard**
- Responsive sidebar navigation
- Dashboard with statistics cards:
  - Total Rooms
  - Available Slots
  - Active Bookings
  - Total Users
- Recent bookings display
- User profile section with avatar

### 5. **User Features**
- **Book Room**: Calendar picker, room selection, time slot selection
- **My Bookings**: View personal bookings with filter options
- **Cancel Booking**: Cancel active bookings anytime

### 6. **Admin Features**
- **All Bookings**: View system-wide bookings
- **Manage Resources**: View and manage all resources
- **Override Bookings**: Admin can override user bookings with priority
- **Delete Bookings**: Permanently delete any booking
- **Admin Tabs**: Organized interface with multiple admin panels

### 7. **Data Persistence**
- All data stored in browser's localStorage
- No backend required
- Persistent across browser sessions
- Easy data reset

### 8. **User Experience**
- Smooth animations and transitions
- Toast notifications for actions
- Modal confirmations for critical actions
- Responsive design (mobile-friendly)
- Modern gradient UI with premium styling

---

## 📁 Project Structure

```
booking-app/
├── index.html          # Login page with OTP flow
├── dashboard.html      # Main application dashboard
├── style.css          # All styling (responsive, modern UI)
├── script.js          # All JavaScript logic
└── README.md          # This file
```

---

## 🚀 Getting Started

### 1. Open the Application
- Simply open `index.html` in a modern web browser
- No server or installation required!

### 2. Login Flow

#### Step 1: Send OTP
- Enter any email or phone number
- Click "Send OTP"
- An alert will show the generated OTP

#### Step 2: Verify OTP
- Copy the OTP from the alert
- Paste it in the verification field
- Click "Verify OTP"

#### Step 3: Select Role
- Choose your role: **User** or **Admin**
- You'll be redirected to the dashboard

### 3. Using the Dashboard

**For Regular Users:**
- **Dashboard**: View statistics and recent bookings
- **Book Room**: Select room, date, and time slot
- **My Bookings**: View and manage your personal bookings
- **Logout**: End your session

**For Admins:**
- All user features PLUS:
- **Admin Panel**: 
  - View all system bookings
  - Manage resources
  - Override user bookings
  - Delete bookings

---

## 📖 How to Use Features

### Booking a Room (User)

1. Click **"Book Room"** in the sidebar
2. Form is auto-filled with your name and email
3. Select a room from the dropdown:
   - Room A (Classroom)
   - Room B (Meeting Room)
   - Lab 1 (Computer Lab)
4. Select a date (today or future dates only)
5. Select a time slot (9 AM - 4 PM)
6. The **Availability Calendar** shows:
   - 🟢 Green slots = Available
   - 🔴 Red slots = Already booked
7. Click **"Confirm Booking"**
8. Success message appears, and booking is saved

### Viewing My Bookings (User)

1. Click **"My Bookings"** in the sidebar
2. See all your active bookings in a table
3. Filter by room name if needed
4. Click **"Cancel"** button to cancel a booking
5. Confirm the cancellation in the modal

### Admin Override (Admin Only)

1. Go to **"Book Room"**
2. Try to book a slot that's already booked
3. A confirmation modal appears showing the current booking
4. Click **"Override Booking"** to replace the user's booking
5. User's booking status changes to "Overridden"
6. Admin's new booking is created

### Admin Panel (Admin Only)

**All Bookings Tab:**
- View every booking in the system
- See user, room, date, time, and status
- Cancel or delete any booking
- User bookings show "Active", Admin bookings show creator

**Manage Resources Tab:**
- View all available rooms
- Edit room information (placeholder interface)

---

## 🎨 Design & Styling

### Color Scheme
- **Primary**: Purple (#5b21b6) - Main brand color
- **Secondary**: Violet (#7c3aed) - Accents
- **Success**: Green (#10b981) - Available, active states
- **Danger**: Red (#ef4444) - Booked, error states
- **Warning**: Amber (#f59e0b) - Override, warnings

### Design Elements
- Soft gradients (blue/purple theme)
- Rounded corners (10-15px radius)
- Subtle shadows for depth
- Smooth animations (0.3s transitions)
- Flexible/Grid layout for responsiveness
- Modern SaaS aesthetic

### Responsive Breakpoints
- **Desktop**: Full sidebar, multi-column layouts
- **Tablet (≤768px)**: Collapsed sidebar, grid adjustments
- **Mobile (≤480px)**: Single column, touch-friendly buttons

---

## 💾 Data Structure

### Booking Object
```javascript
{
  id: 1234567890,                    // Unique booking ID
  user: "john",                      // User's name
  email: "john@example.com",         // User's email
  room: "Room A",                    // Selected room
  date: "2024-12-25",                // Booking date
  time: "09:00",                     // Time slot
  role: "User",                      // User or Admin
  status: "active",                  // active, cancelled, overridden
  bookedAt: "2024-01-15T10:30:00",   // Booking creation time
  overriddenBy: "admin@example.com"  // If overridden, who did it
}
```

### User Object
```javascript
{
  id: 1234567890,              // Unique user ID
  email: "john@example.com",   // Email/Phone used for login
  name: "john",                // User's name (from email)
  role: "User"                 // User or Admin
}
```

### Available Rooms
1. **Room A** - Classroom (capacity: 50+)
2. **Room B** - Meeting Room (capacity: 20+)
3. **Lab 1** - Computer Lab (capacity: 30+)

### Available Time Slots
- 09:00 AM
- 10:00 AM
- 11:00 AM
- 12:00 PM
- 01:00 PM
- 02:00 PM
- 03:00 PM
- 04:00 PM

---

## 🔐 Security Notes

### Current Implementation
- localStorage for demo purposes only
- OTP is randomly generated per session
- No actual backend or database
- Session clears on logout

### For Production
- Implement proper backend authentication
- Use secure OTP delivery (SMS/Email)
- Hash and validate OTP server-side
- Implement database for persistent storage
- Add HTTPS encryption
- Implement proper session management

---

## 🧪 Testing Scenarios

### Scenario 1: Basic Booking
1. Login as User
2. Book Room A for tomorrow at 10 AM
3. Check "My Bookings" - booking appears
4. Check "Dashboard" - stats updated

### Scenario 2: Double Booking Prevention
1. User books Room A for tomorrow at 10 AM
2. Try to book same slot again
3. Error message appears
4. Booking not created

### Scenario 3: Admin Override
1. User books Room A at 10 AM
2. Login as Admin
3. Try to book Room A at same time
4. Override modal appears
5. Click "Override Booking"
6. User's booking status changes to "Overridden"
7. Admin's booking is created

### Scenario 4: Booking Cancellation
1. User books a room
2. Go to "My Bookings"
3. Click "Cancel"
4. Confirm cancellation
5. Booking status changes to "Cancelled"

---

## 🎓 Code Organization

### index.html (Login Page)
- Step 1: Send OTP
- Step 2: Verify OTP
- Step 3: Select Role

### dashboard.html (Main App)
- Sidebar navigation
- Header with user profile
- 4 main views:
  - Dashboard (statistics)
  - Book Room (booking form)
  - My Bookings (user bookings table)
  - Admin Panel (admin-only section)
- Modals for override and cancellation
- Toast notifications

### style.css (All Styling)
- CSS variables for colors and spacing
- Responsive grid layouts
- Modern animations and transitions
- Mobile-first responsive design
- Custom scrollbar styling

### script.js (All Logic)
- OTP generation and verification
- Authentication and session management
- Navigation and view switching
- Booking CRUD operations
- Double booking prevention
- Admin override logic
- Data persistence with localStorage
- Utility functions (formatting, notifications)

---

## 🐛 Known Limitations

1. **No Backend**: All data is stored in localStorage (browser-specific)
2. **No Real OTP**: Demo OTP shown in alert (for testing only)
3. **No Email/SMS**: OTP not sent to actual email/phone
4. **Single Browser**: Each browser has separate data
5. **No User Management**: Limited user profile features
6. **No Notifications**: No email/SMS notifications for bookings

---

## 🚀 Future Enhancements

1. **Backend Integration**
   - Node.js/Express server
   - MongoDB for data persistence
   - Real OTP via Email/SMS

2. **Features**
   - Multi-day bookings
   - Recurring bookings
   - Booking notes/descriptions
   - Room images and details
   - Booking history and analytics

3. **User Experience**
   - User profile customization
   - Booking reminders
   - Email confirmations
   - Calendar synchronization
   - Export booking reports

4. **Admin Features**
   - Resource management dashboard
   - Usage analytics
   - User activity logs
   - Booking approval workflow
   - Resource availability settings

---

## 📱 Browser Compatibility

- ✅ Chrome (latest)
- ✅ Firefox (latest)
- ✅ Safari (latest)
- ✅ Edge (latest)
- ✅ Mobile browsers

---

## 📝 License

This project is free to use and modify for educational and commercial purposes.

---

## 🤝 Support

For issues or questions:
1. Check the feature descriptions above
2. Review the code comments in script.js
3. Test with demo scenarios provided

---

## 📞 Demo Credentials

Since this is a demo application with no backend:
- **Email**: Any email address (e.g., user@example.com, admin@example.com)
- **OTP**: Check the alert after clicking "Send OTP"
- **Roles**: Choose "User" or "Admin" after OTP verification

---

**Enjoy your Smart Resource Booking System! 🎉**
