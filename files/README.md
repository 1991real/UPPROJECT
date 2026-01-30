# Auto Service Station (STO) API

A comprehensive REST API for managing auto service station operations, including authentication, employees, clients, cars, orders, spare parts, and works.

## Features

- **Secure Authentication**: Password hashing with bcrypt
- **Complete CRUD Operations**: For all database tables
- **Authentication Required**: All operations (except login/register) require username and password
- **RESTful Design**: Standard HTTP methods and status codes
- **SQL Server Integration**: Using mssql package

## Installation

1. Clone the repository
2. Install dependencies:
```bash
npm install
```

3. Create a `.env` file based on `.env.example`:
```bash
cp .env.example .env
```

4. Update `.env` with your database credentials:
```
DB_USER=your_database_username
DB_PASS=your_database_password
DB_SERVER=localhost
DB_PORT=1433
DB_NAME=UCHPRACTICA
PORT=3001
```

5. Run the SQL script to create the database and tables (UPSQL.sql)

6. Start the server:
```bash
npm start
```

Or for development with auto-reload:
```bash
npm run dev
```

## Authentication

### Register
Create a new employee account.

**Endpoint:** `POST /api/auth/register`

**Body:**
```json
{
  "username": "John Doe",
  "password": "securepassword123",
  "position": "Mechanic",
  "qualification": "Senior",
  "stoid": 1,
  "roleid": 2
}
```

**Response:**
```json
{
  "message": "Registration successful",
  "employeeId": 1
}
```

### Login
Authenticate an existing employee.

**Endpoint:** `POST /api/auth/login`

**Body:**
```json
{
  "username": "John Doe",
  "password": "securepassword123"
}
```

**Response:**
```json
{
  "message": "Login successful",
  "user": {
    "EmployeeID": 1,
    "FullName": "John Doe",
    "Position": "Mechanic",
    "Qualification": "Senior",
    "STOID": 1,
    "RoleID": 2
  }
}
```

## API Endpoints

All endpoints below (except login/register) require authentication via `username` and `password`:
- **GET requests**: Pass in query parameters
- **POST/PUT/DELETE requests**: Pass in request body

### Roles

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/roles` | Get all roles |
| GET | `/api/roles/:id` | Get role by ID |
| POST | `/api/roles` | Create new role |
| PUT | `/api/roles/:id` | Update role |
| DELETE | `/api/roles/:id` | Delete role |

**Example - Get all roles:**
```bash
GET /api/roles?username=John%20Doe&password=securepassword123
```

**Example - Create role:**
```json
POST /api/roles
{
  "username": "John Doe",
  "password": "securepassword123",
  "roleName": "Manager"
}
```

### STO (Service Stations)

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/sto` | Get all service stations |
| GET | `/api/sto/:id` | Get station by ID |
| POST | `/api/sto` | Create new station |
| PUT | `/api/sto/:id` | Update station |
| DELETE | `/api/sto/:id` | Delete station |

**Example - Create STO:**
```json
POST /api/sto
{
  "username": "John Doe",
  "password": "securepassword123",
  "name": "Main Service Center",
  "address": "123 Main St",
  "phone": "+1234567890",
  "workPlacesCount": 5
}
```

### Employees

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/employees` | Get all employees |
| GET | `/api/employees/:id` | Get employee by ID |
| PUT | `/api/employees/:id` | Update employee |
| DELETE | `/api/employees/:id` | Delete employee |

**Note:** To change employee password, include `newPassword` in the update request.

**Example - Update employee:**
```json
PUT /api/employees/1
{
  "username": "John Doe",
  "password": "securepassword123",
  "fullName": "John Smith",
  "position": "Senior Mechanic",
  "qualification": "Expert",
  "stoid": 1,
  "roleid": 2,
  "newPassword": "newpassword123"
}
```

### Employee Status

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/employee-status` | Get all statuses |
| POST | `/api/employee-status` | Create new status |
| PUT | `/api/employee-status/:id` | Update status |
| DELETE | `/api/employee-status/:id` | Delete status |

### Employee Schedule

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/schedules` | Get all schedules |
| GET | `/api/schedules/:id` | Get schedule by ID |
| POST | `/api/schedules` | Create new schedule |
| PUT | `/api/schedules/:id` | Update schedule |
| DELETE | `/api/schedules/:id` | Delete schedule |

**Example - Create schedule:**
```json
POST /api/schedules
{
  "username": "John Doe",
  "password": "securepassword123",
  "employeeId": 1,
  "workDate": "2026-02-01",
  "timeStart": "09:00:00",
  "timeEnd": "17:00:00",
  "statusId": 1
}
```

### Clients

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/clients` | Get all clients |
| GET | `/api/clients/:id` | Get client by ID |
| POST | `/api/clients` | Create new client |
| PUT | `/api/clients/:id` | Update client |
| DELETE | `/api/clients/:id` | Delete client |

**Example - Create client:**
```json
POST /api/clients
{
  "username": "John Doe",
  "password": "securepassword123",
  "fullName": "Jane Smith",
  "phone": "+1234567890"
}
```

### Cars

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/cars` | Get all cars |
| GET | `/api/cars/:id` | Get car by ID |
| POST | `/api/cars` | Create new car |
| PUT | `/api/cars/:id` | Update car |
| DELETE | `/api/cars/:id` | Delete car |

**Example - Create car:**
```json
POST /api/cars
{
  "username": "John Doe",
  "password": "securepassword123",
  "clientId": 1,
  "brand": "Toyota",
  "model": "Camry",
  "manufactureYear": 2020,
  "licensePlate": "ABC123"
}
```

### Order Status

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/order-status` | Get all order statuses |
| POST | `/api/order-status` | Create new status |
| PUT | `/api/order-status/:id` | Update status |
| DELETE | `/api/order-status/:id` | Delete status |

### Orders

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/orders` | Get all orders |
| GET | `/api/orders/:id` | Get order by ID |
| POST | `/api/orders` | Create new order |
| PUT | `/api/orders/:id` | Update order |
| DELETE | `/api/orders/:id` | Delete order |

**Example - Create order:**
```json
POST /api/orders
{
  "username": "John Doe",
  "password": "securepassword123",
  "clientId": 1,
  "carId": 1,
  "stoId": 1,
  "statusId": 1,
  "totalAmount": 500.00
}
```

### Works

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/works` | Get all works |
| GET | `/api/works/:id` | Get work by ID |
| POST | `/api/works` | Create new work |
| PUT | `/api/works/:id` | Update work |
| DELETE | `/api/works/:id` | Delete work |

**Example - Create work:**
```json
POST /api/works
{
  "username": "John Doe",
  "password": "securepassword123",
  "workName": "Oil Change",
  "price": 50.00
}
```

### Order Works

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/order-works` | Get all order works |
| GET | `/api/orders/:orderId/works` | Get works for specific order |
| POST | `/api/order-works` | Add work to order |
| PUT | `/api/order-works/:id` | Update order work |
| DELETE | `/api/order-works/:id` | Remove work from order |

**Example - Add work to order:**
```json
POST /api/order-works
{
  "username": "John Doe",
  "password": "securepassword123",
  "orderId": 1,
  "workId": 1,
  "price": 50.00
}
```

### Spare Parts

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/spare-parts` | Get all spare parts |
| GET | `/api/spare-parts/:id` | Get spare part by ID |
| POST | `/api/spare-parts` | Create new spare part |
| PUT | `/api/spare-parts/:id` | Update spare part |
| DELETE | `/api/spare-parts/:id` | Delete spare part |

**Example - Create spare part:**
```json
POST /api/spare-parts
{
  "username": "John Doe",
  "password": "securepassword123",
  "partName": "Oil Filter",
  "article": "OF-12345",
  "price": 15.00,
  "stockQuantity": 50,
  "minQuantity": 10
}
```

### Order Spare Parts

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/order-spare-parts` | Get all order spare parts |
| GET | `/api/orders/:orderId/spare-parts` | Get spare parts for specific order |
| POST | `/api/order-spare-parts` | Add spare part to order |
| PUT | `/api/order-spare-parts/:id` | Update order spare part |
| DELETE | `/api/order-spare-parts/:id` | Remove spare part from order |

**Example - Add spare part to order:**
```json
POST /api/order-spare-parts
{
  "username": "John Doe",
  "password": "securepassword123",
  "orderId": 1,
  "partId": 1,
  "quantity": 2,
  "price": 15.00
}
```

## Error Responses

The API returns appropriate HTTP status codes:

- `200 OK` - Successful GET/PUT/DELETE
- `201 Created` - Successful POST
- `400 Bad Request` - Missing required fields or invalid data
- `401 Unauthorized` - Invalid credentials
- `404 Not Found` - Resource not found
- `500 Internal Server Error` - Server error

**Example error response:**
```json
{
  "error": "Authentication required"
}
```

## Security Notes

1. **Password Hashing**: All passwords are hashed using bcrypt with 10 salt rounds
2. **Authentication**: Username and password must be provided for all operations (except register/login)
3. **SQL Injection Protection**: All queries use parameterized inputs
4. **Environment Variables**: Sensitive data stored in .env file (not committed to version control)

## Database Schema

The API works with the following tables:
- `Roles` - User roles
- `STO` - Service stations
- `Employees` - Employee accounts with hashed passwords
- `EmployeeStatus` - Employee status types
- `EmployeeSchedule` - Work schedules
- `Clients` - Customer information
- `Cars` - Customer vehicles
- `OrderStatus` - Order status types
- `Orders` - Repair orders
- `Works` - Available services/works
- `OrderWorks` - Works assigned to orders
- `SpareParts` - Inventory of spare parts
- `OrderSpareParts` - Parts used in orders

## Testing the API

You can test the API using tools like:
- **Postman**: Import the endpoints and create requests
- **curl**: Command-line testing
- **Thunder Client** (VS Code extension)

**Example curl request:**
```bash
# Login
curl -X POST http://localhost:3001/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"John Doe","password":"securepassword123"}'

# Get all roles
curl "http://localhost:3001/api/roles?username=John%20Doe&password=securepassword123"
```

## Development

To run the server in development mode with auto-reload:
```bash
npm run dev
```

## License

ISC
