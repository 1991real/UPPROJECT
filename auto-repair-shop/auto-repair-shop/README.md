# Auto Repair Shop Management System

A comprehensive React-based management system for auto repair shops.

## Features

- **Authentication**: Secure login with credentials stored in localStorage
- **Dashboard**: Overview of orders, clients, cars, and employees
- **Orders Management**: Create, update, complete, and delete orders
- **Client Management**: Manage client information
- **Car Management**: Track vehicles and their details
- **Employee Management**: View employee information
- **Spare Parts**: Inventory management with low stock indicators
- **Works/Services**: Manage service types and pricing
- **Schedules**: View employee work schedules
- **Reports**: Generate financial PDF reports

## Prerequisites

- Node.js (v16 or higher)
- npm or yarn
- Backend API server running on http://localhost:3001

## Installation

1. Install dependencies:
```bash
npm install
```

2. Start the development server:
```bash
npm run dev
```

3. Open your browser and navigate to:
```
http://localhost:5173
```

## Login Credentials

Use the credentials from your backend database. Example:
- Username: `admin`
- Password: (as set in your database)

## Authentication

The application stores username and password in localStorage upon successful login. All API requests include these credentials for authentication. Logging out clears the stored credentials.

## API Integration

The application is configured to proxy API requests to `http://localhost:3001`. Make sure your backend server is running before using the application.

### Key API Endpoints Used:

- `POST /api/auth/login` - User authentication
- `GET /api/orders` - Fetch all orders
- `POST /api/orders/:id/complete` - Complete an order
- `GET /api/reports/orders/pdf` - Generate financial report
- And many more CRUD operations for all entities

## Project Structure

```
src/
├── components/       # Reusable components (Layout)
├── pages/           # Page components (Dashboard, Orders, etc.)
├── services/        # API service layer
├── styles/          # CSS files
├── App.jsx          # Main application component
└── main.jsx         # Application entry point
```

## Available Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run preview` - Preview production build

## Features by Role

### Administrator (RoleID: 1)
- Full access to all features
- Can create, update, and delete all entities
- Access to financial reports

### Master Consultant (RoleID: 2)
- Manage orders and services
- View and update spare parts
- Limited administrative functions

### Mechanic (RoleID: 3)
- View assigned orders
- Update order status
- View work schedules

## Technologies Used

- React 18
- React Router v6
- Vite
- CSS3 (Custom styling)
- Fetch API for HTTP requests

## Notes

- All data is fetched from the backend API
- Authentication is required for all operations
- The application uses localStorage for session persistence
- Low stock items are highlighted in the Spare Parts section
- Orders can be marked as complete with a single click
