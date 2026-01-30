# Quick Setup Guide

## Step 1: Extract and Navigate
Extract the auto-repair-shop folder and navigate to it in your terminal:
```bash
cd auto-repair-shop
```

## Step 2: Install Dependencies
```bash
npm install
```

## Step 3: Ensure Backend is Running
Make sure your backend API server (server.js) is running on http://localhost:3001

## Step 4: Start the Application
```bash
npm run dev
```

## Step 5: Login
Open http://localhost:5173 in your browser and login with your database credentials.

Example credentials (from SQL file):
- Username: admin
- Password: HASHEDPASS123 (or the actual password you set)

## Important Features:

### Complete Order Button
- Located in the Orders page
- Only visible for orders that are not completed (StatusID ≠ 3)
- Calls the `/api/orders/:id/complete` endpoint
- Automatically updates order status and decrements spare parts inventory

### Authentication
- Username and password are stored in browser's localStorage
- All API requests automatically include these credentials
- Logout button clears credentials and returns to login page

### Reports
- Navigate to Reports page
- Click "Generate PDF Report" button
- Credentials are automatically sent with the request
- PDF will download automatically

## Troubleshooting:

### Can't login?
- Ensure backend server is running
- Check that database credentials are correct
- Verify the API is accessible at http://localhost:3001

### Network errors?
- Check vite.config.js proxy settings
- Ensure ports 5173 (frontend) and 3001 (backend) are not blocked

### Complete order not working?
- Check user role permissions in backend
- Verify the stored credentials in localStorage
- Check browser console for error messages

## Default Test Users (from SQL):
1. admin / HASHEDPASS123 (Role: Administrator)
2. manager1 / HASHEDPASS456 (Role: Manager)
3. mech1 / HASHEDPASS789 (Role: Mechanic)
4. mech2 / HASHEDPASS000 (Role: Mechanic)

Note: These are hashed passwords. You'll need to use bcrypt to hash actual passwords or create new users.
