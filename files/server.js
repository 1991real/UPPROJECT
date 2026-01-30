const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const sql = require('mssql');
const bcrypt = require('bcrypt');
const PDFDocument = require('pdfkit');

async function generateFinancialReportPDF(res) {
    try {
        let pool = await sql.connect(config);

        const incomeResult = await pool.request()
            .query('SELECT SUM(TotalAmount) AS TotalIncome FROM Orders');
        const totalIncome = incomeResult.recordset[0].TotalIncome || 0;


        const expensesResult = await pool.request()
            .query('SELECT SUM(Price * Quantity) AS TotalExpenses FROM OrderSpareParts');
        const totalExpenses = expensesResult.recordset[0].TotalExpenses || 0;


        const profit = totalIncome - totalExpenses;

        const popularWorkResult = await pool.request()
            .query(`
                SELECT TOP 1 w.WorkName, COUNT(*) AS UsageCount
                FROM OrderWorks ow
                JOIN Works w ON ow.WorkID = w.WorkID
                GROUP BY w.WorkName
                ORDER BY COUNT(*) DESC
            `);
        const popularWork = popularWorkResult.recordset[0]?.WorkName || 'N/A';
        const popularWorkCount = popularWorkResult.recordset[0]?.UsageCount || 0;


        const doc = new PDFDocument({ margin: 40 });
        res.setHeader('Content-Type', 'application/pdf');
        res.setHeader('Content-Disposition', 'attachment; filename="financial_report.pdf"');
        doc.pipe(res);
        doc.font('./fonts/TIMES.TTF')
        doc.fontSize(18).text('СТО Финансовый отчёт', { align: 'center' }).moveDown();

        doc.fontSize(12).text(`Общий доход: ₽${totalIncome.toFixed(2)}`);
        doc.text(`Общие затраты: ₽${totalExpenses.toFixed(2)}`);
        doc.text(`Профит: ₽${profit.toFixed(2)}`).moveDown();

        doc.text(`Самая популярная работа: ${popularWork} (количество: ${popularWorkCount} раз)`);

        doc.moveDown().fontSize(9)
            .text(`Создано: ${new Date().toLocaleString()}`, { align: 'right' });

        doc.end();

    } catch (err) {
        console.error('Error generating financial report:', err);
        res.status(500).json({ message: 'Failed to generate financial report' });
    }
}


dotenv.config();

const config = {
  user: process.env.DB_USER,
  password: process.env.DB_PASS,
  server: process.env.DB_SERVER || "localhost",
  port: parseInt(process.env.DB_PORT, 10),
  database: process.env.DB_NAME,
  options: {
    encrypt: false,
    trustServerCertificate: true
  }
};

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ==========================================
// AUTHENTICATION MIDDLEWARE
// ==========================================
function RequireRole(user, RoleIDs){
  try{
    if (RoleIDs.includes(user.RoleID)){
      return true
    }
    else return false
  }
  catch{
    return false
  }
}
async function authenticateUser(username, password) {
  try {
    let pool = await sql.connect(config);
    const result = await pool.request()
      .input('username', sql.VarChar, username)
      .query('SELECT EmployeeID, FullName, Position, Qualification, STOID, RoleID, HashedPassword FROM Employees WHERE Username = @username');

    if (result.recordset.length === 0) {
      return null;
    }

    const user = result.recordset[0];
    const isValid = await bcrypt.compare(password, user.HashedPassword);

    if (!isValid) {
      return null;
    }

    return user;
  } catch (err) {
    console.error('Authentication error:', err);
    return null;
  }
}

// ==========================================
// AUTH ENDPOINTS
// ==========================================

// Login
app.post('/api/auth/login', async (req, res) => {
  const { username, password } = req.body;

  if (!username || !password) {
    return res.status(400).json({ error: 'Username and password required' });
  }
  
  try {
    const user = await authenticateUser(username, password);

    if (!user) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const { HashedPassword, ...userWithoutPassword } = user;
    res.json({
      message: 'Login successful',
      user: userWithoutPassword
    });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

// Register
app.post('/api/auth/register', async (req, res) => {
  const { usernameAdmin, username,passwordAdmin, password, fullName, position, qualification, stoid, roleid } = req.body;
  if (!usernameAdmin || !passwordAdmin) {
    return res.status(400).json({ error: 'Username and password required' });
  }
  try {
    const user = await authenticateUser(usernameAdmin, passwordAdmin);
    if (!RequireRole(user, [1])){
    return res.status(403).json({error: 'User role doesnt have rights for that'})
    }
  }
  catch(err){
    console.error('Login error:', err);
    return res.status(500).json({ error: 'Server error' });
  }
  
  try {
    let pool = await sql.connect(config);

    // Check if user already exists
    const existing = await pool.request()
      .input('username', sql.VarChar, username)
      .query('SELECT EmployeeID FROM Employees WHERE Username = @username');

    if (existing.recordset.length > 0) {
      return res.status(400).json({ error: 'User already exists' });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Insert new employee
    const result = await pool.request()
      .input('username', sql.VarChar, username)
      .input('fullname', sql.VarChar, fullName)
      .input('position', sql.VarChar, position || null)
      .input('qualification', sql.VarChar, qualification || null)
      .input('stoid', sql.Int, stoid || null)
      .input('roleid', sql.Int, roleid || 1)
      .input('hashedpassword', sql.VarChar, hashedPassword)
      .query(`
        INSERT INTO Employees (FullName,Username, Position, Qualification, STOID, RoleID, HashedPassword)
        OUTPUT INSERTED.EmployeeID
        VALUES (@fullname, @username, @position, @qualification, @stoid, @roleid, @hashedpassword)
      `);

    res.json({
      message: 'Registration successful',
      employeeId: result.recordset[0].EmployeeID
    });
  } catch (err) {
    console.error('Registration error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

// ==========================================
// ROLES CRUD
// ==========================================

// Get all roles
app.get('/api/roles', async (req, res) => {
  const { username, password } = req.query;

  if (!username || !password) {
    return res.status(400).json({ error: 'Authentication required' });
  }

  const user = await authenticateUser(username, password);
  if (!user) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }
  if (!RequireRole(user, [1])){
    return res.status(403).json({error: 'User role doesnt have rights for that'})
  }
  try {
    let pool = await sql.connect(config);
    const result = await pool.request().query('SELECT * FROM Roles');
    res.json(result.recordset);
  } catch (err) {
    console.error('Error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

// Get role by ID
app.get('/api/roles/:id', async (req, res) => {
  const { username, password } = req.query;
  const { id } = req.params;

  if (!username || !password) {
    return res.status(400).json({ error: 'Authentication required' });
  }

  const user = await authenticateUser(username, password);
  if (!user) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }
  if (!RequireRole(user, [1])){
    return res.status(403).json({error: 'User role doesnt have rights for that'})
  }
  try {
    let pool = await sql.connect(config);
    const result = await pool.request()
      .input('id', sql.Int, id)
      .query('SELECT * FROM Roles WHERE RoleID = @id');
    
    if (result.recordset.length === 0) {
      return res.status(404).json({ error: 'Role not found' });
    }
    
    res.json(result.recordset[0]);
  } catch (err) {
    console.error('Error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

// Create role
app.post('/api/roles', async (req, res) => {
  const { roleName } = req.body;
  const { username, password } = req.body;
  if (!username || !password) {
    return res.status(400).json({ error: 'Authentication required' });
  }

  const user = await authenticateUser(username, password);
  if (!user) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }
  if (!RequireRole(user, [1])){
    return res.status(403).json({error: 'User role doesnt have rights for that'})
  }
  if (!roleName) {
    return res.status(400).json({ error: 'Role name required' });
  }

  try {
    let pool = await sql.connect(config);
    const result = await pool.request()
      .input('roleName', sql.VarChar, roleName)
      .query(`
        INSERT INTO Roles (RoleName)
        OUTPUT INSERTED.RoleID
        VALUES (@roleName)
      `);
    
    res.json({
      message: 'Role created',
      roleId: result.recordset[0].RoleID
    });
  } catch (err) {
    console.error('Error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

// Update role
app.put('/api/roles/:id', async (req, res) => {
  const {roleName } = req.body;
  const { username, password } = req.body;
  const { id } = req.params;

  if (!username || !password) {
    return res.status(400).json({ error: 'Authentication required' });
  }

  const user = await authenticateUser(username, password);
  if (!user) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }
  if (!RequireRole(user, [1])){
    return res.status(403).json({error: 'User role doesnt have rights for that'})
  }
  try {
    let pool = await sql.connect(config);
    await pool.request()
      .input('id', sql.Int, id)
      .input('roleName', sql.VarChar, roleName)
      .query('UPDATE Roles SET RoleName = @roleName WHERE RoleID = @id');
    
    res.json({ message: 'Role updated' });
  } catch (err) {
    console.error('Error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

// Delete role
app.delete('/api/roles/:id', async (req, res) => {
  const { username, password } = req.body;
  const { id } = req.params;

  if (!username || !password) {
    return res.status(400).json({ error: 'Authentication required' });
  }

  const user = await authenticateUser(username, password);
  if (!user) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }
  if (!RequireRole(user, [1])){
    return res.status(403).json({error: 'User role doesnt have rights for that'})
  }
  try {
    let pool = await sql.connect(config);
    await pool.request()
      .input('id', sql.Int, id)
      .query('DELETE FROM Roles WHERE RoleID = @id');
    
    res.json({ message: 'Role deleted' });
  } catch (err) {
    console.error('Error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

// ==========================================
// STO (Service Stations) CRUD
// ==========================================

// Get all STOs
app.get('/api/sto', async (req, res) => {
  const { username, password } = req.query;

  if (!username || !password) {
    return res.status(400).json({ error: 'Authentication required' });
  }

  const user = await authenticateUser(username, password);
  if (!user) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }
  if (!RequireRole(user, [1,2])){
    return res.status(403).json({error: 'User role doesnt have rights for that'})
  }
  try {
    let pool = await sql.connect(config);
    const result = await pool.request().query('SELECT * FROM STO');
    res.json(result.recordset);
  } catch (err) {
    console.error('Error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

// Get STO by ID
app.get('/api/sto/:id', async (req, res) => {
  const { username, password } = req.query;
  const { id } = req.params;

  if (!username || !password) {
    return res.status(400).json({ error: 'Authentication required' });
  }

  const user = await authenticateUser(username, password);
  if (!user) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }
  if (!RequireRole(user, [1,2])){
    return res.status(403).json({error: 'User role doesnt have rights for that'})
  }
  try {
    let pool = await sql.connect(config);
    const result = await pool.request()
      .input('id', sql.Int, id)
      .query('SELECT * FROM STO WHERE STOID = @id');
    
    if (result.recordset.length === 0) {
      return res.status(404).json({ error: 'STO not found' });
    }
    
    res.json(result.recordset[0]);
  } catch (err) {
    console.error('Error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

// Create STO
app.post('/api/sto', async (req, res) => {
  const {name, address, phone, workPlacesCount } = req.body;
  const { username, password } = req.body;

  if (!username || !password) {
    return res.status(400).json({ error: 'Authentication required' });
  }

  const user = await authenticateUser(username, password);
  if (!user) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }
  if (!RequireRole(user, [1])){
    return res.status(403).json({error: 'User role doesnt have rights for that'})
  }
  if (!name || !workPlacesCount) {
    return res.status(400).json({ error: 'Name and workPlacesCount required' });
  }

  try {
    let pool = await sql.connect(config);
    const result = await pool.request()
      .input('name', sql.VarChar, name)
      .input('address', sql.VarChar, address || null)
      .input('phone', sql.VarChar, phone || null)
      .input('workPlacesCount', sql.Int, workPlacesCount)
      .query(`
        INSERT INTO STO (Name, Address, Phone, WorkPlacesCount)
        OUTPUT INSERTED.STOID
        VALUES (@name, @address, @phone, @workPlacesCount)
      `);
    
    res.json({
      message: 'STO created',
      stoId: result.recordset[0].STOID
    });
  } catch (err) {
    console.error('Error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

// Update STO
app.put('/api/sto/:id', async (req, res) => {
  const {name, address, phone, workPlacesCount } = req.body;
  const { id } = req.params;
  const { username, password } = req.body;
  if (!username || !password) {
    return res.status(400).json({ error: 'Authentication required' });
  }

  const user = await authenticateUser(username, password);
  if (!user) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }
  if (!RequireRole(user, [1])){
    return res.status(403).json({error: 'User role doesnt have rights for that'})
  }
  try {
    let pool = await sql.connect(config);
    await pool.request()
      .input('id', sql.Int, id)
      .input('name', sql.VarChar, name)
      .input('address', sql.VarChar, address)
      .input('phone', sql.VarChar, phone)
      .input('workPlacesCount', sql.Int, workPlacesCount)
      .query(`
        UPDATE STO 
        SET Name = @name, Address = @address, Phone = @phone, WorkPlacesCount = @workPlacesCount
        WHERE STOID = @id
      `);
    
    res.json({ message: 'STO updated' });
  } catch (err) {
    console.error('Error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

// Delete STO
app.delete('/api/sto/:id', async (req, res) => {
  const { username, password } = req.body;
  const { id } = req.params;

  if (!username || !password) {
    return res.status(400).json({ error: 'Authentication required' });
  }

  const user = await authenticateUser(username, password);
  if (!user) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }
  if (!RequireRole(user, [1])){
    return res.status(403).json({error: 'User role doesnt have rights for that'})
  }
  try {
    let pool = await sql.connect(config);
    await pool.request()
      .input('id', sql.Int, id)
      .query('DELETE FROM STO WHERE STOID = @id');
    
    res.json({ message: 'STO deleted' });
  } catch (err) {
    console.error('Error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

// ==========================================
// EMPLOYEES CRUD
// ==========================================

// Get all employees
app.get('/api/employees', async (req, res) => {
  const { username, password } = req.query;

  if (!username || !password) {
    return res.status(400).json({ error: 'Authentication required' });
  }

  const user = await authenticateUser(username, password);
  if (!user) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }
  if (!RequireRole(user, [1])){
    return res.status(403).json({error: 'User role doesnt have rights for that'})
  }
  try {
    let pool = await sql.connect(config);
    const result = await pool.request().query(`
      SELECT EmployeeID, Username, FullName, Position, Qualification, STOID, RoleID
      FROM Employees
    `);
    res.json(result.recordset);
  } catch (err) {
    console.error('Error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

// Get employee by ID
app.get('/api/employees/:id', async (req, res) => {
  const { username, password } = req.query;
  const { id } = req.params;

  if (!username || !password) {
    return res.status(400).json({ error: 'Authentication required' });
  }

  const user = await authenticateUser(username, password);
  if (!user) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }
  if (!RequireRole(user, [1])){
    return res.status(403).json({error: 'User role doesnt have rights for that'})
  }
  try {
    let pool = await sql.connect(config);
    const result = await pool.request()
      .input('id', sql.Int, id)
      .query(`
        SELECT EmployeeID, FullName, Username, Position, Qualification, STOID, RoleID
        FROM Employees 
        WHERE EmployeeID = @id
      `);
    
    if (result.recordset.length === 0) {
      return res.status(404).json({ error: 'Employee not found' });
    }
    
    res.json(result.recordset[0]);
  } catch (err) {
    console.error('Error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

// Update employee
app.put('/api/employees/:id', async (req, res) => {
  const {fullName, position, qualification, stoid, roleid, newPassword } = req.body;
  const { id } = req.params;
  const { username, password } = req.body;
  if (!username || !password) {
    return res.status(400).json({ error: 'Authentication required' });
  }

  const user = await authenticateUser(username, password);
  if (!user) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }
  if (!RequireRole(user, [1])){
    return res.status(403).json({error: 'User role doesnt have rights for that'})
  }
  try {
    let pool = await sql.connect(config);
    
    if (newPassword) {
      const hashedPassword = await bcrypt.hash(newPassword, 10);
      await pool.request()
        .input('id', sql.Int, id)
        .input('fullName', sql.VarChar, fullName)
        .input('position', sql.VarChar, position)
        .input('qualification', sql.VarChar, qualification)
        .input('stoid', sql.Int, stoid)
        .input('roleid', sql.Int, roleid)
        .input('hashedPassword', sql.VarChar, hashedPassword)
        .query(`
          UPDATE Employees 
          SET FullName = @fullName, Position = @position, Qualification = @qualification,
              STOID = @stoid, RoleID = @roleid, HashedPassword = @hashedPassword
          WHERE EmployeeID = @id
        `);
    } else {
      await pool.request()
        .input('id', sql.Int, id)
        .input('fullName', sql.VarChar, fullName)
        .input('position', sql.VarChar, position)
        .input('qualification', sql.VarChar, qualification)
        .input('stoid', sql.Int, stoid)
        .input('roleid', sql.Int, roleid)
        .query(`
          UPDATE Employees 
          SET FullName = @fullName, Position = @position, Qualification = @qualification,
              STOID = @stoid, RoleID = @roleid
          WHERE EmployeeID = @id
        `);
    }
    
    res.json({ message: 'Employee updated' });
  } catch (err) {
    console.error('Error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

// Delete employee
app.delete('/api/employees/:id', async (req, res) => {
  const { username, password } = req.body;
  const { id } = req.params;

  if (!username || !password) {
    return res.status(400).json({ error: 'Authentication required' });
  }

  const user = await authenticateUser(username, password);
  if (!user) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }
  if (!RequireRole(user, [1])){
    return res.status(403).json({error: 'User role doesnt have rights for that'})
  }
  try {
    let pool = await sql.connect(config);
    await pool.request()
      .input('id', sql.Int, id)
      .query('DELETE FROM Employees WHERE EmployeeID = @id');
    
    res.json({ message: 'Employee deleted' });
  } catch (err) {
    console.error('Error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

// ==========================================
// EMPLOYEE STATUS CRUD
// ==========================================

// Get all employee statuses
app.get('/api/employee-status', async (req, res) => {
  const { username, password } = req.query;

  if (!username || !password) {
    return res.status(400).json({ error: 'Authentication required' });
  }

  const user = await authenticateUser(username, password);
  if (!user) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }
  if (!RequireRole(user, [1,2])){
    return res.status(403).json({error: 'User role doesnt have rights for that'})
  }
  try {
    let pool = await sql.connect(config);
    const result = await pool.request().query('SELECT * FROM EmployeeStatus');
    res.json(result.recordset);
  } catch (err) {
    console.error('Error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

// Create employee status
app.post('/api/employee-status', async (req, res) => {
  const {statusName } = req.body;
  const { username, password } = req.body;
  if (!username || !password) {
    return res.status(400).json({ error: 'Authentication required' });
  }

  const user = await authenticateUser(username, password);
  if (!user) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }

  if (!statusName) {
    return res.status(400).json({ error: 'Status name required' });
  }
  if (!RequireRole(user, [1])){
    return res.status(403).json({error: 'User role doesnt have rights for that'})
  }
  try {
    let pool = await sql.connect(config);
    const result = await pool.request()
      .input('statusName', sql.VarChar, statusName)
      .query(`
        INSERT INTO EmployeeStatus (StatusName)
        OUTPUT INSERTED.StatusID
        VALUES (@statusName)
      `);
    
    res.json({
      message: 'Employee status created',
      statusId: result.recordset[0].StatusID
    });
  } catch (err) {
    console.error('Error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

// Update employee status
app.put('/api/employee-status/:id', async (req, res) => {
  const { statusName } = req.body;
  const { id } = req.params;
  const { username, password } = req.body;
  if (!username || !password) {
    return res.status(400).json({ error: 'Authentication required' });
  }

  const user = await authenticateUser(username, password);
  if (!user) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }
  if (!RequireRole(user, [1])){
    return res.status(403).json({error: 'User role doesnt have rights for that'})
  }
  try {
    let pool = await sql.connect(config);
    await pool.request()
      .input('id', sql.Int, id)
      .input('statusName', sql.VarChar, statusName)
      .query('UPDATE EmployeeStatus SET StatusName = @statusName WHERE StatusID = @id');
    
    res.json({ message: 'Employee status updated' });
  } catch (err) {
    console.error('Error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

// Delete employee status
app.delete('/api/employee-status/:id', async (req, res) => {
  const { username, password } = req.body;
  const { id } = req.params;

  if (!username || !password) {
    return res.status(400).json({ error: 'Authentication required' });
  }

  const user = await authenticateUser(username, password);
  if (!user) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }
  if (!RequireRole(user, [1])){
    return res.status(403).json({error: 'User role doesnt have rights for that'})
  }
  try {
    let pool = await sql.connect(config);
    await pool.request()
      .input('id', sql.Int, id)
      .query('DELETE FROM EmployeeStatus WHERE StatusID = @id');
    
    res.json({ message: 'Employee status deleted' });
  } catch (err) {
    console.error('Error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

// ==========================================
// EMPLOYEE SCHEDULE CRUD
// ==========================================

// Get all schedules
app.get('/api/schedules', async (req, res) => {
  const { username, password } = req.query;

  if (!username || !password) {
    return res.status(400).json({ error: 'Authentication required' });
  }

  const user = await authenticateUser(username, password);
  if (!user) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }
  if (!RequireRole(user, [1,2])){
    return res.status(403).json({error: 'User role doesnt have rights for that'})
  }
  try {
    let pool = await sql.connect(config);
    const result = await pool.request().query('SELECT * FROM EmployeeSchedule');
    res.json(result.recordset);
  } catch (err) {
    console.error('Error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

// Get schedule by ID
app.get('/api/schedules/:id', async (req, res) => {
  const { username, password } = req.query;
  const { id } = req.params;

  if (!username || !password) {
    return res.status(400).json({ error: 'Authentication required' });
  }

  const user = await authenticateUser(username, password);
  if (!user) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }
  if (!RequireRole(user, [1,2])){
    return res.status(403).json({error: 'User role doesnt have rights for that'})
  }
  try {
    let pool = await sql.connect(config);
    const result = await pool.request()
      .input('id', sql.Int, id)
      .query('SELECT * FROM EmployeeSchedule WHERE ScheduleID = @id');
    
    if (result.recordset.length === 0) {
      return res.status(404).json({ error: 'Schedule not found' });
    }
    
    res.json(result.recordset[0]);
  } catch (err) {
    console.error('Error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

// Create schedule
app.post('/api/schedules', async (req, res) => {
  const {employeeId, workDate, timeStart, timeEnd, statusId } = req.body;
  const { username, password } = req.body;
  if (!username || !password) {
    return res.status(400).json({ error: 'Authentication required' });
  }

  const user = await authenticateUser(username, password);
  if (!user) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }

  if (!employeeId || !workDate) {
    return res.status(400).json({ error: 'EmployeeId and workDate required' });
  }
  if (!RequireRole(user, [1,2])){
    return res.status(403).json({error: 'User role doesnt have rights for that'})
  }
  try {
    let pool = await sql.connect(config);
    const result = await pool.request()
      .input('employeeId', sql.Int, employeeId)
      .input('workDate', sql.Date, workDate)
      .input('timeStart', sql.Time, timeStart || null)
      .input('timeEnd', sql.Time, timeEnd || null)
      .input('statusId', sql.Int, statusId || null)
      .query(`
        INSERT INTO EmployeeSchedule (EmployeeID, WorkDate, TimeStart, TimeEnd, StatusID)
        OUTPUT INSERTED.ScheduleID
        VALUES (@employeeId, @workDate, @timeStart, @timeEnd, @statusId)
      `);
    
    res.json({
      message: 'Schedule created',
      scheduleId: result.recordset[0].ScheduleID
    });
  } catch (err) {
    console.error('Error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

// Update schedule
app.put('/api/schedules/:id', async (req, res) => {
  const { employeeId, workDate, timeStart, timeEnd, statusId } = req.body;
  const { id } = req.params;
  const { username, password } = req.body;
  if (!username || !password) {
    return res.status(400).json({ error: 'Authentication required' });
  }

  const user = await authenticateUser(username, password);
  if (!user) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }
  if (!RequireRole(user, [1,2])){
    return res.status(403).json({error: 'User role doesnt have rights for that'})
  }
  try {
    let pool = await sql.connect(config);
    await pool.request()
      .input('id', sql.Int, id)
      .input('employeeId', sql.Int, employeeId)
      .input('workDate', sql.Date, workDate)
      .input('timeStart', sql.Time, timeStart)
      .input('timeEnd', sql.Time, timeEnd)
      .input('statusId', sql.Int, statusId)
      .query(`
        UPDATE EmployeeSchedule 
        SET EmployeeID = @employeeId, WorkDate = @workDate, TimeStart = @timeStart,
            TimeEnd = @timeEnd, StatusID = @statusId
        WHERE ScheduleID = @id
      `);
    
    res.json({ message: 'Schedule updated' });
  } catch (err) {
    console.error('Error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

// Delete schedule
app.delete('/api/schedules/:id', async (req, res) => {
  const { username, password } = req.body;
  const { id } = req.params;

  if (!username || !password) {
    return res.status(400).json({ error: 'Authentication required' });
  }

  const user = await authenticateUser(username, password);
  if (!user) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }
  if (!RequireRole(user, [1])){
    return res.status(403).json({error: 'User role doesnt have rights for that'})
  }
  try {
    let pool = await sql.connect(config);
    await pool.request()
      .input('id', sql.Int, id)
      .query('DELETE FROM EmployeeSchedule WHERE ScheduleID = @id');
    
    res.json({ message: 'Schedule deleted' });
  } catch (err) {
    console.error('Error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

// ==========================================
// CLIENTS CRUD
// ==========================================

// Get all clients
app.get('/api/clients', async (req, res) => {
  const { username, password } = req.query;

  if (!username || !password) {
    return res.status(400).json({ error: 'Authentication required' });
  }

  const user = await authenticateUser(username, password);
  if (!user) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }
  if (!RequireRole(user, [1,2])){
    return res.status(403).json({error: 'User role doesnt have rights for that'})
  }
  try {
    let pool = await sql.connect(config);
    const result = await pool.request().query('SELECT * FROM Clients');
    res.json(result.recordset);
  } catch (err) {
    console.error('Error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

// Get client by ID
app.get('/api/clients/:id', async (req, res) => {
  const { username, password } = req.query;
  const { id } = req.params;

  if (!username || !password) {
    return res.status(400).json({ error: 'Authentication required' });
  }

  const user = await authenticateUser(username, password);
  if (!user) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }
  if (!RequireRole(user, [1,2])){
    return res.status(403).json({error: 'User role doesnt have rights for that'})
  }
  try {
    let pool = await sql.connect(config);
    const result = await pool.request()
      .input('id', sql.Int, id)
      .query('SELECT * FROM Clients WHERE ClientID = @id');
    
    if (result.recordset.length === 0) {
      return res.status(404).json({ error: 'Client not found' });
    }
    
    res.json(result.recordset[0]);
  } catch (err) {
    console.error('Error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

// Create client
app.post('/api/clients', async (req, res) => {
  const { fullName, phone } = req.body;
  const { username, password } = req.body;
  if (!username || !password) {
    return res.status(400).json({ error: 'Authentication required' });
  }

  const user = await authenticateUser(username, password);
  if (!user) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }
  if (!RequireRole(user, [1])){
    return res.status(403).json({error: 'User role doesnt have rights for that'})
  }
  if (!fullName || !phone) {
    return res.status(400).json({ error: 'FullName and phone required' });
  }

  try {
    let pool = await sql.connect(config);
    const result = await pool.request()
      .input('fullName', sql.VarChar, fullName)
      .input('phone', sql.VarChar, phone)
      .query(`
        INSERT INTO Clients (FullName, Phone)
        OUTPUT INSERTED.ClientID
        VALUES (@fullName, @phone)
      `);
    
    res.json({
      message: 'Client created',
      clientId: result.recordset[0].ClientID
    });
  } catch (err) {
    console.error('Error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

// Update client
app.put('/api/clients/:id', async (req, res) => {
  const {fullName, phone } = req.body;
  const { id } = req.params;
  const { username, password } = req.body;
  if (!username || !password) {
    return res.status(400).json({ error: 'Authentication required' });
  }

  const user = await authenticateUser(username, password);
  if (!user) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }
  if (!RequireRole(user, [1])){
    return res.status(403).json({error: 'User role doesnt have rights for that'})
  }
  try {
    let pool = await sql.connect(config);
    await pool.request()
      .input('id', sql.Int, id)
      .input('fullName', sql.VarChar, fullName)
      .input('phone', sql.VarChar, phone)
      .query('UPDATE Clients SET FullName = @fullName, Phone = @phone WHERE ClientID = @id');
    
    res.json({ message: 'Client updated' });
  } catch (err) {
    console.error('Error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

// Delete client
app.delete('/api/clients/:id', async (req, res) => {
  const { username, password } = req.body;
  const { id } = req.params;

  if (!username || !password) {
    return res.status(400).json({ error: 'Authentication required' });
  }

  const user = await authenticateUser(username, password);
  if (!user) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }
  if (!RequireRole(user, [1])){
    return res.status(403).json({error: 'User role doesnt have rights for that'})
  }
  try {
    let pool = await sql.connect(config);
    await pool.request()
      .input('id', sql.Int, id)
      .query('DELETE FROM Clients WHERE ClientID = @id');
    
    res.json({ message: 'Client deleted' });
  } catch (err) {
    console.error('Error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

// ==========================================
// CARS CRUD
// ==========================================

// Get all cars
app.get('/api/cars', async (req, res) => {
  const { username, password } = req.query;

  if (!username || !password) {
    return res.status(400).json({ error: 'Authentication required' });
  }

  const user = await authenticateUser(username, password);
  if (!user) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }
  if (!RequireRole(user, [1,2])){
    return res.status(403).json({error: 'User role doesnt have rights for that'})
  }
  try {
    let pool = await sql.connect(config);
    const result = await pool.request().query('SELECT * FROM Cars');
    res.json(result.recordset);
  } catch (err) {
    console.error('Error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

// Get car by ID
app.get('/api/cars/:id', async (req, res) => {
  const { username, password } = req.query;
  const { id } = req.params;

  if (!username || !password) {
    return res.status(400).json({ error: 'Authentication required' });
  }

  const user = await authenticateUser(username, password);
  if (!user) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }
  if (!RequireRole(user, [1,2])){
    return res.status(403).json({error: 'User role doesnt have rights for that'})
  }
  try {
    let pool = await sql.connect(config);
    const result = await pool.request()
      .input('id', sql.Int, id)
      .query('SELECT * FROM Cars WHERE CarID = @id');
    
    if (result.recordset.length === 0) {
      return res.status(404).json({ error: 'Car not found' });
    }
    
    res.json(result.recordset[0]);
  } catch (err) {
    console.error('Error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

// Create car
app.post('/api/cars', async (req, res) => {
  const {clientId, brand, model, manufactureYear, licensePlate } = req.body;
  const { username, password } = req.body;
  if (!username || !password) {
    return res.status(400).json({ error: 'Authentication required' });
  }

  const user = await authenticateUser(username, password);
  if (!user) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }
  if (!RequireRole(user, [1])){
    return res.status(403).json({error: 'User role doesnt have rights for that'})
  }
  if (!clientId || !licensePlate) {
    return res.status(400).json({ error: 'ClientId and licensePlate required' });
  }

  try {
    let pool = await sql.connect(config);
    const result = await pool.request()
      .input('clientId', sql.Int, clientId)
      .input('brand', sql.VarChar, brand || null)
      .input('model', sql.VarChar, model || null)
      .input('manufactureYear', sql.Int, manufactureYear || null)
      .input('licensePlate', sql.VarChar, licensePlate)
      .query(`
        INSERT INTO Cars (ClientID, Brand, Model, ManufactureYear, LicensePlate)
        OUTPUT INSERTED.CarID
        VALUES (@clientId, @brand, @model, @manufactureYear, @licensePlate)
      `);
    
    res.json({
      message: 'Car created',
      carId: result.recordset[0].CarID
    });
  } catch (err) {
    console.error('Error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

// Update car
app.put('/api/cars/:id', async (req, res) => {
  const { clientId, brand, model, manufactureYear, licensePlate } = req.body;
  const { id } = req.params;
  const { username, password } = req.body;
  if (!username || !password) {
    return res.status(400).json({ error: 'Authentication required' });
  }
  if (!RequireRole(user, [1])){
    return res.status(403).json({error: 'User role doesnt have rights for that'})
  }
  const user = await authenticateUser(username, password);
  if (!user) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }
  if (!RequireRole(user, [1])){
    return res.status(403).json({error: 'User role doesnt have rights for that'})
  }
  try {
    let pool = await sql.connect(config);
    await pool.request()
      .input('id', sql.Int, id)
      .input('clientId', sql.Int, clientId)
      .input('brand', sql.VarChar, brand)
      .input('model', sql.VarChar, model)
      .input('manufactureYear', sql.Int, manufactureYear)
      .input('licensePlate', sql.VarChar, licensePlate)
      .query(`
        UPDATE Cars 
        SET ClientID = @clientId, Brand = @brand, Model = @model,
            ManufactureYear = @manufactureYear, LicensePlate = @licensePlate
        WHERE CarID = @id
      `);
    
    res.json({ message: 'Car updated' });
  } catch (err) {
    console.error('Error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

// Delete car
app.delete('/api/cars/:id', async (req, res) => {
  const { username, password } = req.body;
  const { id } = req.params;

  if (!username || !password) {
    return res.status(400).json({ error: 'Authentication required' });
  }

  const user = await authenticateUser(username, password);
  if (!user) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }
  if (!RequireRole(user, [1])){
    return res.status(403).json({error: 'User role doesnt have rights for that'})
  }
  try {
    let pool = await sql.connect(config);
    await pool.request()
      .input('id', sql.Int, id)
      .query('DELETE FROM Cars WHERE CarID = @id');
    
    res.json({ message: 'Car deleted' });
  } catch (err) {
    console.error('Error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

// ==========================================
// ORDER STATUS CRUD
// ==========================================

// Get all order statuses
app.get('/api/order-status', async (req, res) => {
  const { username, password } = req.query;

  if (!username || !password) {
    return res.status(400).json({ error: 'Authentication required' });
  }

  const user = await authenticateUser(username, password);
  if (!user) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }
  if (!RequireRole(user, [1,2])){
    return res.status(403).json({error: 'User role doesnt have rights for that'})
  }
  try {
    let pool = await sql.connect(config);
    const result = await pool.request().query('SELECT * FROM OrderStatus');
    res.json(result.recordset);
  } catch (err) {
    console.error('Error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

// Create order status
app.post('/api/order-status', async (req, res) => {
  const {statusName } = req.body;
  const { username, password } = req.body;
  if (!username || !password) {
    return res.status(400).json({ error: 'Authentication required' });
  }

  const user = await authenticateUser(username, password);
  if (!user) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }
  if (!RequireRole(user, [1])){
    return res.status(403).json({error: 'User role doesnt have rights for that'})
  }
  if (!statusName) {
    return res.status(400).json({ error: 'Status name required' });
  }

  try {
    let pool = await sql.connect(config);
    const result = await pool.request()
      .input('statusName', sql.VarChar, statusName)
      .query(`
        INSERT INTO OrderStatus (StatusName)
        OUTPUT INSERTED.StatusID
        VALUES (@statusName)
      `);
    
    res.json({
      message: 'Order status created',
      statusId: result.recordset[0].StatusID
    });
  } catch (err) {
    console.error('Error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

// Update order status
app.put('/api/order-status/:id', async (req, res) => {
  const { statusName } = req.body;
  const { id } = req.params;
  const { username, password } = req.body;
  if (!username || !password) {
    return res.status(400).json({ error: 'Authentication required' });
  }

  const user = await authenticateUser(username, password);
  if (!user) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }
  if (!RequireRole(user, [1])){
    return res.status(403).json({error: 'User role doesnt have rights for that'})
  }
  try {
    let pool = await sql.connect(config);
    await pool.request()
      .input('id', sql.Int, id)
      .input('statusName', sql.VarChar, statusName)
      .query('UPDATE OrderStatus SET StatusName = @statusName WHERE StatusID = @id');
    
    res.json({ message: 'Order status updated' });
  } catch (err) {
    console.error('Error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

// Delete order status
app.delete('/api/order-status/:id', async (req, res) => {
  const { username, password } = req.body;
  const { id } = req.params;

  if (!username || !password) {
    return res.status(400).json({ error: 'Authentication required' });
  }

  const user = await authenticateUser(username, password);
  if (!user) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }
  if (!RequireRole(user, [1])){
    return res.status(403).json({error: 'User role doesnt have rights for that'})
  }
  try {
    let pool = await sql.connect(config);
    await pool.request()
      .input('id', sql.Int, id)
      .query('DELETE FROM OrderStatus WHERE StatusID = @id');
    
    res.json({ message: 'Order status deleted' });
  } catch (err) {
    console.error('Error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

// ==========================================
// ORDERS CRUD
// ==========================================

// Get all orders
app.get('/api/orders', async (req, res) => {
  const { username, password } = req.query;

  if (!username || !password) {
    return res.status(400).json({ error: 'Authentication required' });
  }

  const user = await authenticateUser(username, password);
  if (!user) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }
  if (!RequireRole(user, [1,2,3])){
    return res.status(403).json({error: 'User role doesnt have rights for that'})
  }
  try {
    let pool = await sql.connect(config);
    const result = await pool.request().query('SELECT * FROM Orders');
    res.json(result.recordset);
  } catch (err) {
    console.error('Error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

// Get order by ID
app.get('/api/orders/:id', async (req, res) => {
  const { username, password } = req.query;
  const { id } = req.params;

  if (!username || !password) {
    return res.status(400).json({ error: 'Authentication required' });
  }

  const user = await authenticateUser(username, password);
  if (!user) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }
  if (!RequireRole(user, [1,2,3])){
    return res.status(403).json({error: 'User role doesnt have rights for that'})
  }
  try {
    let pool = await sql.connect(config);
    const result = await pool.request()
      .input('id', sql.Int, id)
      .query('SELECT * FROM Orders WHERE OrderID = @id');
    
    if (result.recordset.length === 0) {
      return res.status(404).json({ error: 'Order not found' });
    }
    
    res.json(result.recordset[0]);
  } catch (err) {
    console.error('Error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});
app.post('/api/orders/complete/:id', async (req, res) => {
  const { username, password } = req.body;
  const { id } = req.params;

  if (!username || !password) {
    return res.status(400).json({ error: 'Authentication required' });
  }

  const user = await authenticateUser(username, password);
  if (!user) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }
  if (!RequireRole(user, [1,2])){
    return res.status(403).json({error: 'User role doesnt have rights for that'})
  }
  try {
    let pool = await sql.connect(config);
    const result = await pool.request()
      .input('id', sql.Int, id)
      .query('EXEC CompleteOrder @OrderID = @id');

      res.json({ message: 'Order updated' });
  } catch (err) {
    console.error('Error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});
// Create order
app.post('/api/orders', async (req, res) => {
  const { clientId, carId, stoId, statusId, totalAmount } = req.body;
  const { username, password } = req.body;
  if (!username || !password) {
    return res.status(400).json({ error: 'Authentication required' });
  }

  const user = await authenticateUser(username, password);
  if (!user) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }
  if (!RequireRole(user, [1])){
    return res.status(403).json({error: 'User role doesnt have rights for that'})
  }
  if (!clientId || !carId || !stoId) {
    return res.status(400).json({ error: 'ClientId, carId, and stoId required' });
  }

  try {
    let pool = await sql.connect(config);
    const result = await pool.request()
      .input('clientId', sql.Int, clientId)
      .input('carId', sql.Int, carId)
      .input('stoId', sql.Int, stoId)
      .input('statusId', sql.Int, statusId || null)
      .input('totalAmount', sql.Decimal(12, 2), totalAmount || null)
      .query(`
        INSERT INTO Orders (ClientID, CarID, STOID, StatusID, TotalAmount)
        OUTPUT INSERTED.OrderID
        VALUES (@clientId, @carId, @stoId, @statusId, @totalAmount)
      `);
    
    res.json({
      message: 'Order created',
      orderId: result.recordset[0].OrderID
    });
  } catch (err) {
    console.error('Error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

// Update order
app.put('/api/orders/:id', async (req, res) => {
  const { clientId, carId, stoId, closedDate, statusId, totalAmount } = req.body;
  const { id } = req.params;
  const { username, password } = req.body;
  if (!username || !password) {
    return res.status(400).json({ error: 'Authentication required' });
  }

  const user = await authenticateUser(username, password);
  if (!user) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }
  if (!RequireRole(user, [1,2])){
    return res.status(403).json({error: 'User role doesnt have rights for that'})
  }
  try {
    let pool = await sql.connect(config);
    await pool.request()
      .input('id', sql.Int, id)
      .input('clientId', sql.Int, clientId)
      .input('carId', sql.Int, carId)
      .input('stoId', sql.Int, stoId)
      .input('closedDate', sql.DateTime, closedDate || null)
      .input('statusId', sql.Int, statusId)
      .input('totalAmount', sql.Decimal(12, 2), totalAmount)
      .query(`
        UPDATE Orders 
        SET ClientID = @clientId, CarID = @carId, STOID = @stoId,
            ClosedDate = @closedDate, StatusID = @statusId, TotalAmount = @totalAmount
        WHERE OrderID = @id
      `);
    
    res.json({ message: 'Order updated' });
  } catch (err) {
    console.error('Error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

// Delete order
app.delete('/api/orders/:id', async (req, res) => {
  const { username, password } = req.body;
  const { id } = req.params;

  if (!username || !password) {
    return res.status(400).json({ error: 'Authentication required' });
  }

  const user = await authenticateUser(username, password);
  if (!user) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }
  if (!RequireRole(user, [1])){
    return res.status(403).json({error: 'User role doesnt have rights for that'})
  }
  try {
    let pool = await sql.connect(config);
    await pool.request()
      .input('id', sql.Int, id)
      .query('DELETE FROM Orders WHERE OrderID = @id');
    
    res.json({ message: 'Order deleted' });
  } catch (err) {
    console.error('Error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

// ==========================================
// WORKS CRUD
// ==========================================

// Get all works
app.get('/api/works', async (req, res) => {
  const { username, password } = req.query;

  if (!username || !password) {
    return res.status(400).json({ error: 'Authentication required' });
  }

  const user = await authenticateUser(username, password);
  if (!user) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }
  if (!RequireRole(user, [1,2])){
    return res.status(403).json({error: 'User role doesnt have rights for that'})
  }
  try {
    let pool = await sql.connect(config);
    const result = await pool.request().query('SELECT * FROM Works');
    res.json(result.recordset);
  } catch (err) {
    console.error('Error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

// Get work by ID
app.get('/api/works/:id', async (req, res) => {
  const { username, password } = req.query;
  const { id } = req.params;

  if (!username || !password) {
    return res.status(400).json({ error: 'Authentication required' });
  }

  const user = await authenticateUser(username, password);
  if (!user) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }
  if (!RequireRole(user, [1,2,3])){
    return res.status(403).json({error: 'User role doesnt have rights for that'})
  }
  try {
    let pool = await sql.connect(config);
    const result = await pool.request()
      .input('id', sql.Int, id)
      .query('SELECT * FROM Works WHERE WorkID = @id');
    
    if (result.recordset.length === 0) {
      return res.status(404).json({ error: 'Work not found' });
    }
    
    res.json(result.recordset[0]);
  } catch (err) {
    console.error('Error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

// Create work
app.post('/api/works', async (req, res) => {
  const { workName, price } = req.body;
  const { username, password } = req.body;
  if (!username || !password) {
    return res.status(400).json({ error: 'Authentication required' });
  }

  const user = await authenticateUser(username, password);
  if (!user) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }
  if (!RequireRole(user, [1,2])){
    return res.status(403).json({error: 'User role doesnt have rights for that'})
  }
  if (!workName || price === undefined) {
    return res.status(400).json({ error: 'WorkName and price required' });
  }

  try {
    let pool = await sql.connect(config);
    const result = await pool.request()
      .input('workName', sql.VarChar, workName)
      .input('price', sql.Decimal(10, 2), price)
      .query(`
        INSERT INTO Works (WorkName, Price)
        OUTPUT INSERTED.WorkID
        VALUES (@workName, @price)
      `);
    
    res.json({
      message: 'Work created',
      workId: result.recordset[0].WorkID
    });
  } catch (err) {
    console.error('Error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

// Update work
app.put('/api/works/:id', async (req, res) => {
  const { workName, price } = req.body;
  const { id } = req.params;
  const { username, password } = req.body;
  if (!username || !password) {
    return res.status(400).json({ error: 'Authentication required' });
  }

  const user = await authenticateUser(username, password);
  if (!user) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }
  if (!RequireRole(user, [1,2])){
    return res.status(403).json({error: 'User role doesnt have rights for that'})
  }
  try {
    let pool = await sql.connect(config);
    await pool.request()
      .input('id', sql.Int, id)
      .input('workName', sql.VarChar, workName)
      .input('price', sql.Decimal(10, 2), price)
      .query('UPDATE Works SET WorkName = @workName, Price = @price WHERE WorkID = @id');
    
    res.json({ message: 'Work updated' });
  } catch (err) {
    console.error('Error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

// Delete work
app.delete('/api/works/:id', async (req, res) => {
  const { username, password } = req.body;
  const { id } = req.params;

  if (!username || !password) {
    return res.status(400).json({ error: 'Authentication required' });
  }

  const user = await authenticateUser(username, password);
  if (!user) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }
  if (!RequireRole(user, [1])){
    return res.status(403).json({error: 'User role doesnt have rights for that'})
  }
  try {
    let pool = await sql.connect(config);
    await pool.request()
      .input('id', sql.Int, id)
      .query('DELETE FROM Works WHERE WorkID = @id');
    
    res.json({ message: 'Work deleted' });
  } catch (err) {
    console.error('Error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

// ==========================================
// ORDER WORKS CRUD
// ==========================================

// Get all order works
app.get('/api/order-works', async (req, res) => {
  const { username, password } = req.query;

  if (!username || !password) {
    return res.status(400).json({ error: 'Authentication required' });
  }

  const user = await authenticateUser(username, password);
  if (!user) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }
  if (!RequireRole(user, [1,2])){
    return res.status(403).json({error: 'User role doesnt have rights for that'})
  }
  try {
    let pool = await sql.connect(config);
    const result = await pool.request().query('SELECT * FROM OrderWorks');
    res.json(result.recordset);
  } catch (err) {
    console.error('Error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

// Get order works by order ID
app.get('/api/orders/:orderId/works', async (req, res) => {
  const { username, password } = req.query;
  const { orderId } = req.params;

  if (!username || !password) {
    return res.status(400).json({ error: 'Authentication required' });
  }

  const user = await authenticateUser(username, password);
  if (!user) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }
  if (!RequireRole(user, [1,2,3])){
    return res.status(403).json({error: 'User role doesnt have rights for that'})
  }
  try {
    let pool = await sql.connect(config);
    const result = await pool.request()
      .input('orderId', sql.Int, orderId)
      .query('SELECT * FROM OrderWorks WHERE OrderID = @orderId');
    
    res.json(result.recordset);
  } catch (err) {
    console.error('Error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

// Create order work
app.post('/api/order-works', async (req, res) => {
  const { orderId, workId, price } = req.body;
  const { username, password } = req.body;
  if (!username || !password) {
    return res.status(400).json({ error: 'Authentication required' });
  }

  const user = await authenticateUser(username, password);
  if (!user) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }
  if (!RequireRole(user, [1,2])){
    return res.status(403).json({error: 'User role doesnt have rights for that'})
  }
  if (!orderId || !workId || price === undefined) {
    return res.status(400).json({ error: 'OrderId, workId, and price required' });
  }

  try {
    let pool = await sql.connect(config);
    const result = await pool.request()
      .input('orderId', sql.Int, orderId)
      .input('workId', sql.Int, workId)
      .input('price', sql.Decimal(10, 2), price)
      .query(`
        INSERT INTO OrderWorks (OrderID, WorkID, Price)
        OUTPUT INSERTED.OrderWorkID
        VALUES (@orderId, @workId, @price)
      `);
    
    res.json({
      message: 'Order work created',
      orderWorkId: result.recordset[0].OrderWorkID
    });
  } catch (err) {
    console.error('Error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

// Update order work
app.put('/api/order-works/:id', async (req, res) => {
  const { orderId, workId, price } = req.body;
  const { id } = req.params;
  const { username, password } = req.body;
  if (!username || !password) {
    return res.status(400).json({ error: 'Authentication required' });
  }

  const user = await authenticateUser(username, password);
  if (!user) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }
  if (!RequireRole(user, [1,2])){
    return res.status(403).json({error: 'User role doesnt have rights for that'})
  }
  try {
    let pool = await sql.connect(config);
    await pool.request()
      .input('id', sql.Int, id)
      .input('orderId', sql.Int, orderId)
      .input('workId', sql.Int, workId)
      .input('price', sql.Decimal(10, 2), price)
      .query(`
        UPDATE OrderWorks 
        SET OrderID = @orderId, WorkID = @workId, Price = @price
        WHERE OrderWorkID = @id
      `);
    
    res.json({ message: 'Order work updated' });
  } catch (err) {
    console.error('Error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

// Delete order work
app.delete('/api/order-works/:id', async (req, res) => {
  const { username, password } = req.body;
  const { id } = req.params;

  if (!username || !password) {
    return res.status(400).json({ error: 'Authentication required' });
  }

  const user = await authenticateUser(username, password);
  if (!user) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }
  if (!RequireRole(user, [1])){
    return res.status(403).json({error: 'User role doesnt have rights for that'})
  }
  try {
    let pool = await sql.connect(config);
    await pool.request()
      .input('id', sql.Int, id)
      .query('DELETE FROM OrderWorks WHERE OrderWorkID = @id');
    
    res.json({ message: 'Order work deleted' });
  } catch (err) {
    console.error('Error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

// ==========================================
// SPARE PARTS CRUD
// ==========================================

// Get all spare parts
app.get('/api/spare-parts', async (req, res) => {
  const { username, password } = req.query;

  if (!username || !password) {
    return res.status(400).json({ error: 'Authentication required' });
  }

  const user = await authenticateUser(username, password);
  if (!user) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }
  if (!RequireRole(user, [1,2,3])){
    return res.status(403).json({error: 'User role doesnt have rights for that'})
  }
  try {
    let pool = await sql.connect(config);
    const result = await pool.request().query('SELECT * FROM SpareParts');
    res.json(result.recordset);
  } catch (err) {
    console.error('Error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

// Get spare part by ID
app.get('/api/spare-parts/:id', async (req, res) => {
  const { username, password } = req.query;
  const { id } = req.params;

  if (!username || !password) {
    return res.status(400).json({ error: 'Authentication required' });
  }

  const user = await authenticateUser(username, password);
  if (!user) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }
  if (!RequireRole(user, [1,2,3])){
    return res.status(403).json({error: 'User role doesnt have rights for that'})
  }
  try {
    let pool = await sql.connect(config);
    const result = await pool.request()
      .input('id', sql.Int, id)
      .query('SELECT * FROM SpareParts WHERE PartID = @id');
    
    if (result.recordset.length === 0) {
      return res.status(404).json({ error: 'Spare part not found' });
    }
    
    res.json(result.recordset[0]);
  } catch (err) {
    console.error('Error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

// Create spare part
app.post('/api/spare-parts', async (req, res) => {
  const { partName, article, price, stockQuantity, minQuantity } = req.body;
  const { username, password } = req.body;
  if (!username || !password) {
    return res.status(400).json({ error: 'Authentication required' });
  }

  const user = await authenticateUser(username, password);
  if (!user) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }
  if (!RequireRole(user, [1])){
    return res.status(403).json({error: 'User role doesnt have rights for that'})
  }
  if (!partName || !article || price === undefined || stockQuantity === undefined || minQuantity === undefined) {
    return res.status(400).json({ error: 'All fields required' });
  }

  try {
    let pool = await sql.connect(config);
    const result = await pool.request()
      .input('partName', sql.VarChar, partName)
      .input('article', sql.VarChar, article)
      .input('price', sql.Decimal(10, 2), price)
      .input('stockQuantity', sql.Int, stockQuantity)
      .input('minQuantity', sql.Int, minQuantity)
      .query(`
        INSERT INTO SpareParts (PartName, Article, Price, StockQuantity, MinQuantity)
        OUTPUT INSERTED.PartID
        VALUES (@partName, @article, @price, @stockQuantity, @minQuantity)
      `);
    
    res.json({
      message: 'Spare part created',
      partId: result.recordset[0].PartID
    });
  } catch (err) {
    console.error('Error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

// Update spare part
app.put('/api/spare-parts/:id', async (req, res) => {
  const { partName, article, price, stockQuantity, minQuantity } = req.body;
  const { id } = req.params;
  const { username, password } = req.body;
  if (!username || !password) {
    return res.status(400).json({ error: 'Authentication required' });
  }

  const user = await authenticateUser(username, password);
  if (!user) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }
  if (!RequireRole(user, [1])){
    return res.status(403).json({error: 'User role doesnt have rights for that'})
  }
  try {
    let pool = await sql.connect(config);
    await pool.request()
      .input('id', sql.Int, id)
      .input('partName', sql.VarChar, partName)
      .input('article', sql.VarChar, article)
      .input('price', sql.Decimal(10, 2), price)
      .input('stockQuantity', sql.Int, stockQuantity)
      .input('minQuantity', sql.Int, minQuantity)
      .query(`
        UPDATE SpareParts 
        SET PartName = @partName, Article = @article, Price = @price,
            StockQuantity = @stockQuantity, MinQuantity = @minQuantity
        WHERE PartID = @id
      `);
    
    res.json({ message: 'Spare part updated' });
  } catch (err) {
    console.error('Error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

// Delete spare part
app.delete('/api/spare-parts/:id', async (req, res) => {
  const { username, password } = req.body;
  const { id } = req.params;

  if (!username || !password) {
    return res.status(400).json({ error: 'Authentication required' });
  }

  const user = await authenticateUser(username, password);
  if (!user) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }
  if (!RequireRole(user, [1])){
    return res.status(403).json({error: 'User role doesnt have rights for that'})
  }
  try {
    let pool = await sql.connect(config);
    await pool.request()
      .input('id', sql.Int, id)
      .query('DELETE FROM SpareParts WHERE PartID = @id');
    
    res.json({ message: 'Spare part deleted' });
  } catch (err) {
    console.error('Error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

// ==========================================
// ORDER SPARE PARTS CRUD
// ==========================================

// Get all order spare parts
app.get('/api/order-spare-parts', async (req, res) => {
  const { username, password } = req.query;

  if (!username || !password) {
    return res.status(400).json({ error: 'Authentication required' });
  }

  const user = await authenticateUser(username, password);
  if (!user) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }
  if (!RequireRole(user, [1,2])){
    return res.status(403).json({error: 'User role doesnt have rights for that'})
  }
  try {
    let pool = await sql.connect(config);
    const result = await pool.request().query('SELECT * FROM OrderSpareParts');
    res.json(result.recordset);
  } catch (err) {
    console.error('Error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

// Get order spare parts by order ID
app.get('/api/orders/:orderId/spare-parts', async (req, res) => {
  const { username, password } = req.query;
  const { orderId } = req.params;

  if (!username || !password) {
    return res.status(400).json({ error: 'Authentication required' });
  }

  const user = await authenticateUser(username, password);
  if (!user) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }
  if (!RequireRole(user, [1,2])){
    return res.status(403).json({error: 'User role doesnt have rights for that'})
  }
  try {
    let pool = await sql.connect(config);
    const result = await pool.request()
      .input('orderId', sql.Int, orderId)
      .query('SELECT * FROM OrderSpareParts WHERE OrderID = @orderId');
    
    res.json(result.recordset);
  } catch (err) {
    console.error('Error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

// Create order spare part
app.post('/api/order-spare-parts', async (req, res) => {
  const { orderId, partId, quantity, price } = req.body;
  const { username, password } = req.body;
  if (!username || !password) {
    return res.status(400).json({ error: 'Authentication required' });
  }

  const user = await authenticateUser(username, password);
  if (!user) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }
  if (!RequireRole(user, [1,2])){
    return res.status(403).json({error: 'User role doesnt have rights for that'})
  }
  if (!orderId || !partId || !quantity || price === undefined) {
    return res.status(400).json({ error: 'OrderId, partId, quantity, and price required' });
  }

  try {
    let pool = await sql.connect(config);
    const result = await pool.request()
      .input('orderId', sql.Int, orderId)
      .input('partId', sql.Int, partId)
      .input('quantity', sql.Int, quantity)
      .input('price', sql.Decimal(10, 2), price)
      .query(`
        INSERT INTO OrderSpareParts (OrderID, PartID, Quantity, Price)
        OUTPUT INSERTED.OrderPartID
        VALUES (@orderId, @partId, @quantity, @price)
      `);
    
    res.json({
      message: 'Order spare part created',
      orderPartId: result.recordset[0].OrderPartID
    });
  } catch (err) {
    console.error('Error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

// Update order spare part
app.put('/api/order-spare-parts/:id', async (req, res) => {
  const { orderId, partId, quantity, price } = req.body;
  const { id } = req.params;
  const { username, password } = req.body;
  if (!username || !password) {
    return res.status(400).json({ error: 'Authentication required' });
  }

  const user = await authenticateUser(username, password);
  if (!user) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }
  if (!RequireRole(user, [1,2])){
    return res.status(403).json({error: 'User role doesnt have rights for that'})
  }
  try {
    let pool = await sql.connect(config);
    await pool.request()
      .input('id', sql.Int, id)
      .input('orderId', sql.Int, orderId)
      .input('partId', sql.Int, partId)
      .input('quantity', sql.Int, quantity)
      .input('price', sql.Decimal(10, 2), price)
      .query(`
        UPDATE OrderSpareParts 
        SET OrderID = @orderId, PartID = @partId, Quantity = @quantity, Price = @price
        WHERE OrderPartID = @id
      `);
    
    res.json({ message: 'Order spare part updated' });
  } catch (err) {
    console.error('Error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

// Delete order spare part
app.delete('/api/order-spare-parts/:id', async (req, res) => {
  const { username, password } = req.body;
  const { id } = req.params;

  if (!username || !password) {
    return res.status(400).json({ error: 'Authentication required' });
  }

  const user = await authenticateUser(username, password);
  if (!user) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }
  if (!RequireRole(user, [1])){
    return res.status(403).json({error: 'User role doesnt have rights for that'})
  }
  try {
    let pool = await sql.connect(config);
    await pool.request()
      .input('id', sql.Int, id)
      .query('DELETE FROM OrderSpareParts WHERE OrderPartID = @id');
    
    res.json({ message: 'Order spare part deleted' });
  } catch (err) {
    console.error('Error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});
app.get('/api/reports/orders/pdf', async (req, res) => {
    try {
      const { username, password } = req.query;
      const user = await authenticateUser(username, password);
      if (!user) {
        return res.status(401).json({ error: 'Invalid credentials' });
      }
      if (!RequireRole(user, [1])){
        return res.status(403).json({error: 'User role doesnt have rights for that'})
      }
      await generateFinancialReportPDF(res);
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Failed to generate report' });
    }
});

// ==========================================
// SERVER START
// ==========================================

app.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
  console.log(config.database)
  console.log(`📋 API Documentation:
  Authentication:
    POST   /api/auth/login
    POST   /api/auth/register

  Roles:
    GET    /api/roles
    GET    /api/roles/:id
    POST   /api/roles
    PUT    /api/roles/:id
    DELETE /api/roles/:id

  STO (Service Stations):
    GET    /api/sto
    GET    /api/sto/:id
    POST   /api/sto
    PUT    /api/sto/:id
    DELETE /api/sto/:id

  Employees:
    GET    /api/employees
    GET    /api/employees/:id
    PUT    /api/employees/:id
    DELETE /api/employees/:id

  Employee Status:
    GET    /api/employee-status
    POST   /api/employee-status
    PUT    /api/employee-status/:id
    DELETE /api/employee-status/:id

  Employee Schedule:
    GET    /api/schedules
    GET    /api/schedules/:id
    POST   /api/schedules
    PUT    /api/schedules/:id
    DELETE /api/schedules/:id

  Clients:
    GET    /api/clients
    GET    /api/clients/:id
    POST   /api/clients
    PUT    /api/clients/:id
    DELETE /api/clients/:id

  Cars:
    GET    /api/cars
    GET    /api/cars/:id
    POST   /api/cars
    PUT    /api/cars/:id
    DELETE /api/cars/:id

  Order Status:
    GET    /api/order-status
    POST   /api/order-status
    PUT    /api/order-status/:id
    DELETE /api/order-status/:id

  Orders:
    GET    /api/orders
    GET    /api/orders/:id
    POST   /api/orders
    PUT    /api/orders/:id
    DELETE /api/orders/:id

  Works:
    GET    /api/works
    GET    /api/works/:id
    POST   /api/works
    PUT    /api/works/:id
    DELETE /api/works/:id

  Order Works:
    GET    /api/order-works
    GET    /api/orders/:orderId/works
    POST   /api/order-works
    PUT    /api/order-works/:id
    DELETE /api/order-works/:id

  Spare Parts:
    GET    /api/spare-parts
    GET    /api/spare-parts/:id
    POST   /api/spare-parts
    PUT    /api/spare-parts/:id
    DELETE /api/spare-parts/:id

  Order Spare Parts:
    GET    /api/order-spare-parts
    GET    /api/orders/:orderId/spare-parts
    POST   /api/order-spare-parts
    PUT    /api/order-spare-parts/:id
    DELETE /api/order-spare-parts/:id

  Note: All endpoints (except login/register) require username and password
  - GET requests: Pass in query parameters
  - POST/PUT/DELETE requests: Pass in request body
  `);
});
