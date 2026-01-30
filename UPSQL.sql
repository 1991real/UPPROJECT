CREATE DATABASE UCHPRACTICA
GO
USE UCHPRACTICA
GO
/* =========================
   Роли пользователей
   ========================= */

CREATE PROCEDURE CompleteOrder
    @OrderID INT
AS
BEGIN
    SET NOCOUNT ON;

    BEGIN TRY
        BEGIN TRANSACTION;

        -- 1. Закрываем заказ
        UPDATE Orders
        SET 
            StatusID = 3,
            ClosedDate = GETDATE()
        WHERE OrderID = @OrderID;

        -- 2. Списываем запчасти со склада
        UPDATE sp
        SET sp.StockQuantity = sp.StockQuantity - osp.Quantity
        FROM SpareParts sp
        INNER JOIN OrderSpareParts osp ON osp.PartID = sp.PartID
        WHERE osp.OrderID = @OrderID;

        COMMIT TRANSACTION;
    END TRY
    BEGIN CATCH
        ROLLBACK TRANSACTION;
        THROW;
    END CATCH
END;
GO

CREATE TABLE Roles (
    RoleID INT PRIMARY KEY,
    RoleName VARCHAR(50) NOT NULL UNIQUE
);
GO


/* =========================
   Станции технического обслуживания (СТО)
   ========================= */

CREATE TABLE STO (
    STOID INT IDENTITY PRIMARY KEY,
    Name VARCHAR(100) NOT NULL,
    Address VARCHAR(200),
    Phone VARCHAR(30),
    WorkPlacesCount INT NOT NULL
);
GO


/* =========================
   Сотрудники
   ========================= */

CREATE TABLE Employees (
    EmployeeID INT IDENTITY PRIMARY KEY,
	Username VARCHAR(30) UNIQUE NOT NULL,
    FullName VARCHAR(150) NOT NULL,
    Position VARCHAR(100),
    Qualification VARCHAR(100),
    STOID INT,
    RoleID INT NOT NULL,
	HashedPassword varchar(64) NOT  NULL,
    CONSTRAINT FK_Employees_STO
        FOREIGN KEY (STOID) REFERENCES STO(STOID),

    CONSTRAINT FK_Employees_Roles
        FOREIGN KEY (RoleID) REFERENCES Roles(RoleID)
);
GO


/* =========================
   Расписание сотрудников
   ========================= */
CREATE TABLE EmployeeStatus(
	StatusID INT PRIMARY KEY,
	StatusName VARCHAR(20) NOT NULL UNIQUE,
);
GO

CREATE TABLE EmployeeSchedule (
    ScheduleID INT IDENTITY PRIMARY KEY,
    EmployeeID INT NOT NULL,
    WorkDate DATE NOT NULL,
    TimeStart TIME,
    TimeEnd TIME,
    StatusID INT NOT NULL,

    CONSTRAINT FK_EmployeeSchedule_Employees
        FOREIGN KEY (EmployeeID) REFERENCES Employees(EmployeeID),

	CONSTRAINT FK_EmployeeSchedule_Status
        FOREIGN KEY (StatusID) REFERENCES EmployeeStatus(StatusID)
);
GO


/* =========================
   Клиенты
   ========================= */

CREATE TABLE Clients (
    ClientID INT IDENTITY PRIMARY KEY,
    FullName VARCHAR(150) NOT NULL,
    Phone VARCHAR(30) NOT NULL
);
GO


/* =========================
   Автомобили клиентов
   ========================= */

CREATE TABLE Cars (
    CarID INT IDENTITY PRIMARY KEY,
    ClientID INT NOT NULL,
    Brand VARCHAR(50),
    Model VARCHAR(50),
    ManufactureYear INT,
    LicensePlate VARCHAR(20) NOT NULL UNIQUE,

    CONSTRAINT FK_Cars_Clients
        FOREIGN KEY (ClientID) REFERENCES Clients(ClientID)
);
GO


/* =========================
   Заказы на ремонт
   ========================= */

CREATE TABLE OrderStatus(
	StatusID INT PRIMARY KEY,
	StatusName VARCHAR(20)
)
CREATE TABLE Orders (
    OrderID INT IDENTITY PRIMARY KEY,
    ClientID INT NOT NULL,
    CarID INT NOT NULL,
    STOID INT NOT NULL,
    CreatedDate DATETIME NOT NULL DEFAULT GETDATE(),
    ClosedDate DATETIME NULL,
    StatusID INT NOT NULL,
    TotalAmount DECIMAL(12,2),

    CONSTRAINT FK_Orders_Clients
        FOREIGN KEY (ClientID) REFERENCES Clients(ClientID),
	CONSTRAINT FK_Orders_Statuses
        FOREIGN KEY (StatusID) REFERENCES OrderStatus(StatusID),
    CONSTRAINT FK_Orders_Cars
        FOREIGN KEY (CarID) REFERENCES Cars(CarID),

    CONSTRAINT FK_Orders_STO
        FOREIGN KEY (STOID) REFERENCES STO(STOID)
);
GO

/* =========================
   Справочник работ
   ========================= */

CREATE TABLE Works (
    WorkID INT IDENTITY PRIMARY KEY,
    WorkName VARCHAR(150) NOT NULL,
    Price DECIMAL(10,2) NOT NULL
);
GO


/* =========================
   Работы в заказах
   ========================= */

CREATE TABLE OrderWorks (
    OrderWorkID INT IDENTITY PRIMARY KEY,
    OrderID INT NOT NULL,
    WorkID INT NOT NULL,
    Price DECIMAL(10,2) NOT NULL,

    CONSTRAINT FK_OrderWorks_Orders
        FOREIGN KEY (OrderID) REFERENCES Orders(OrderID),

    CONSTRAINT FK_OrderWorks_Works
        FOREIGN KEY (WorkID) REFERENCES Works(WorkID)
);
GO


/* =========================
   Запчасти
   ========================= */

CREATE TABLE SpareParts (
    PartID INT IDENTITY PRIMARY KEY,
    PartName VARCHAR(150) NOT NULL,
	STOID INT NOT NULL,
    Article VARCHAR(50) NOT NULL UNIQUE,
    Price DECIMAL(10,2) NOT NULL,
    StockQuantity INT NOT NULL,
    MinQuantity INT NOT NULL,
	CONSTRAINT AK_STO_NAME UNIQUE (STOID,PartName),
	CONSTRAINT FK_SpareParts_STO
        FOREIGN KEY (STOID) REFERENCES STO(STOID)
);
GO


/* =========================
   Запчасти в заказах
   ========================= */

CREATE TABLE OrderSpareParts (
    OrderPartID INT IDENTITY PRIMARY KEY,
    OrderID INT NOT NULL,
    PartID INT NOT NULL,
    Quantity INT NOT NULL,
    Price DECIMAL(10,2) NOT NULL,

    CONSTRAINT FK_OrderSpareParts_Orders
        FOREIGN KEY (OrderID) REFERENCES Orders(OrderID),
	CONSTRAINT FK_OrderSpareParts_SpareParts
        FOREIGN KEY (PartID) REFERENCES SpareParts(PartID)
);
GO
DELETE FROM Roles WHERE RoleID = 4 or RoleID = 5 or RoleID = 3 
INSERT INTO Roles(RoleID, RoleName) VALUES
(1,'Администратор'),
(2,'Мастер-консультант'),
(3,'Автослесарь'),
(4,'Бухгалтер')
GO
INSERT INTO OrderStatus(StatusID,StatusName) VALUES
(1,'В очереди'),
(2,'В работе'),
(3,'Выполнен')
INSERT INTO EmployeeStatus(StatusID,StatusName) VALUES
(1,'Свободен'),
(2,'В работе'),
(3,'Выходной\Перерыв')
/* =========================
   ROLES
   ========================= */

INSERT INTO STO (Name, Address, Phone, WorkPlacesCount) VALUES
('STO Center One', 'Main street 10', '+123456789', 5),
('STO Center Two', 'Industrial zone 3', '+987654321', 8);


/* =========================
   EMPLOYEES
   ========================= */
INSERT INTO Employees
(Username, FullName, Position, Qualification, STOID, RoleID, HashedPassword)
VALUES
('admin', 'Ivan Petrov', 'Administrator', 'High', 1, 1, '$2b$10$zsqu5848.ZwFJdyoN.eMWuSV41KZN92xWH0PC96FK8dyGl5dZbdtq'),
('manager1', 'Olga Ivanova', 'Manager', 'Medium', 1, 2, '$2b$10$zsqu5848.ZwFJdyoN.eMWuSV41KZN92xWH0PC96FK8dyGl5dZbdtq'),
('mech1', 'Sergey Smirnov', 'Mechanic', 'Senior', 1, 3, '$2b$10$zsqu5848.ZwFJdyoN.eMWuSV41KZN92xWH0PC96FK8dyGl5dZbdtq'),
('mech2', 'Alexey Kuznetsov', 'Mechanic', 'Junior', 2, 3, '$2b$10$zsqu5848.ZwFJdyoN.eMWuSV41KZN92xWH0PC96FK8dyGl5dZbdtq');


/* =========================
   EMPLOYEE SCHEDULE
   ========================= */
INSERT INTO EmployeeSchedule
(EmployeeID, WorkDate, TimeStart, TimeEnd, StatusID)
VALUES
(1, '2026-02-01', '09:00', '18:00', 1),
(2, '2026-02-01', '09:00', '18:00', 1),
(3, '2026-02-01', '10:00', '19:00', 1),
(4, '2026-02-01', NULL, NULL, 2);


/* =========================
   CLIENTS
   ========================= */
INSERT INTO Clients (FullName, Phone) VALUES
('Andrey Volkov', '+451111111'),
('Maria Petrova', '+452222222');


/* =========================
   CARS
   ========================= */
INSERT INTO Cars
(ClientID, Brand, Model, ManufactureYear, LicensePlate)
VALUES
(1, 'Toyota', 'Corolla', 2018, 'AB1234CD'),
(2, 'BMW', 'X5', 2020, 'XY9876ZZ');


/* =========================
   WORKS
   ========================= */
INSERT INTO Works (WorkName, Price) VALUES
('Oil Change', 50.00),
('Brake Replacement', 200.00),
('Engine Diagnostics', 120.00);


/* =========================
   ORDERS
   ========================= */
INSERT INTO Orders
(ClientID, CarID, STOID, StatusID, TotalAmount)
VALUES
(1, 1, 1, 2, 370.00),
(2, 2, 2, 1, 0.00);


/* =========================
   ORDER WORKS
   ========================= */
INSERT INTO OrderWorks
(OrderID, WorkID, Price)
VALUES
(1, 1, 50.00),
(1, 2, 200.00),
(1, 3, 120.00);
GO

/* =========================
   SPARE PARTS
   ========================= */
INSERT INTO SpareParts
(PartName, STOID, Article, Price, StockQuantity, MinQuantity)
VALUES
('Oil Filter', 1, 'OF-001', 15.00, 50, 10),
('Brake Pads', 1, 'BP-002', 80.00, 30, 5),
('Air Filter', 2, 'AF-003', 20.00, 40, 10);
GO

/* =========================
   ORDER SPARE PARTS
   ========================= */
INSERT INTO OrderSpareParts
(OrderID, PartID, Quantity, Price)
VALUES
(1, 1, 1, 15.00),
(1, 2, 1, 80.00);
GO
INSERT INTO OrderSpareParts
(OrderID, PartID, Quantity, Price)
VALUES
(1, 2, 1, 80.00);
GO
SELECT * FROM Orders 
SELECT * FROM OrderSpareParts
SELECT * FROM SpareParts
SELECT * FROM OrderWorks
SELECT * FROM Works
SELECT * FROM Roles
SELECT * FROM Employees
EXEC CompleteOrder @OrderID = 1;
SELECT * FROM Orders
SELECT * FROM OrderSpareParts
SELECT * FROM SpareParts
SELECT * FROM OrderWorks
SELECT * FROM Works
SELECT * FROM Roles
SELECT * FROM Employees
GO
CREATE TRIGGER TR_OrderWorks_RecalcTotal
ON OrderWorks
AFTER INSERT, UPDATE, DELETE
AS
BEGIN
    SET NOCOUNT ON;

    ;WITH ChangedOrders AS (
        SELECT OrderID FROM inserted
        UNION
        SELECT OrderID FROM deleted
    )
    UPDATE o
    SET TotalAmount =
        ISNULL((
            SELECT SUM(ow.Price)
            FROM OrderWorks ow
            WHERE ow.OrderID = o.OrderID
        ), 0)
        +
        ISNULL((
            SELECT SUM(osp.Price * osp.Quantity)
            FROM OrderSpareParts osp
            WHERE osp.OrderID = o.OrderID
        ), 0)
    FROM Orders o
    INNER JOIN ChangedOrders co ON o.OrderID = co.OrderID;
END
GO

GO
CREATE TRIGGER TR_OrderSpareParts_RecalcTotal
ON OrderSpareParts
AFTER INSERT, UPDATE, DELETE
AS
BEGIN
    SET NOCOUNT ON;

    ;WITH ChangedOrders AS (
        SELECT OrderID FROM inserted
        UNION
        SELECT OrderID FROM deleted
    )
    UPDATE o
    SET TotalAmount =
        ISNULL((
            SELECT SUM(ow.Price)
            FROM OrderWorks ow
            WHERE ow.OrderID = o.OrderID
        ), 0)
        +
        ISNULL((
            SELECT SUM(osp.Price * osp.Quantity)
            FROM OrderSpareParts osp
            WHERE osp.OrderID = o.OrderID
        ), 0)
    FROM Orders o
    INNER JOIN ChangedOrders co ON o.OrderID = co.OrderID;
END
GO
GO
CREATE TRIGGER TR_SpareParts_UpdateOrderPrices
ON SpareParts
AFTER UPDATE
AS
BEGIN
    SET NOCOUNT ON;

    -- Update only when price was changed
    IF UPDATE(Price)
    BEGIN
        UPDATE osp
        SET osp.Price = i.Price
        FROM OrderSpareParts osp
        INNER JOIN inserted i ON osp.PartID = i.PartID;
    END
END
GO
/* =========================
   Удаление таблиц и базы данных
   ========================= */

--DROP TABLE IF EXISTS OrderSpareParts;


--DROP TABLE IF EXISTS OrderWorks;


--DROP TABLE IF EXISTS Orders;


--DROP TABLE IF EXISTS EmployeeSchedule;


--DROP TABLE IF EXISTS SpareParts;


--DROP TABLE IF EXISTS Works;


--DROP TABLE IF EXISTS Cars;


--DROP TABLE IF EXISTS Employees;


--DROP TABLE IF EXISTS Clients;


--DROP TABLE IF EXISTS STO;


--DROP TABLE IF EXISTS Roles;

--DROP TABLE IF EXISTS EmployeeStatus;

--DROP TABLE IF EXISTS OrderStatus;
--GO
--USE master
--GO
--DROP DATABASE UCHPRACTICA
--GO