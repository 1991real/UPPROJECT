import { useState, useEffect } from 'react';
import { ordersAPI, clientsAPI, carsAPI, stoAPI, orderStatusAPI } from '../services/api';
import '../styles/DataTable.css';

function Orders() {
  const [orders, setOrders] = useState([]);
  const [clients, setClients] = useState([]);
  const [cars, setCars] = useState([]);
  const [stos, setStos] = useState([]);
  const [statuses, setStatuses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editingOrder, setEditingOrder] = useState(null);
  const [formData, setFormData] = useState({
    clientId: '',
    carId: '',
    stoId: '',
    statusId: '',
    totalAmount: 0,
  });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [ordersData, clientsData, carsData, stosData, statusesData] = await Promise.all([
        ordersAPI.getAll(),
        clientsAPI.getAll(),
        carsAPI.getAll(),
        stoAPI.getAll(),
        orderStatusAPI.getAll(),
      ]);
      setOrders(ordersData);
      setClients(clientsData);
      setCars(carsData);
      setStos(stosData);
      setStatuses(statusesData);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    try {
      if (editingOrder) {
        await ordersAPI.update(editingOrder.OrderID, formData);
      } else {
        await ordersAPI.create(formData);
      }
      await loadData();
      resetForm();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDelete = async (id) => {
    if (window.confirm('Are you sure you want to delete this order?')) {
      try {
        await ordersAPI.delete(id);
        await loadData();
      } catch (err) {
        setError(err.message);
      }
    }
  };

  const handleComplete = async (id) => {
    if (window.confirm('Are you sure you want to complete this order?')) {
      try {
        await ordersAPI.complete(id);
        await loadData();
      } catch (err) {
        setError(err.message);
      }
    }
  };

  const handleEdit = (order) => {
    setEditingOrder(order);
    setFormData({
      clientId: order.ClientID,
      carId: order.CarID,
      stoId: order.STOID,
      statusId: order.StatusID,
      totalAmount: order.TotalAmount,
    });
    setShowForm(true);
  };

  const resetForm = () => {
    setShowForm(false);
    setEditingOrder(null);
    setFormData({
      clientId: '',
      carId: '',
      stoId: '',
      statusId: '',
      totalAmount: 0,
    });
  };

  const getClientName = (clientId) => {
    const client = clients.find(c => c.ClientID === clientId);
    return client ? client.FullName : 'Unknown';
  };

  const getCarInfo = (carId) => {
    const car = cars.find(c => c.CarID === carId);
    return car ? `${car.Brand} ${car.Model} (${car.LicensePlate})` : 'Unknown';
  };

  const getSTOName = (stoId) => {
    const sto = stos.find(s => s.STOID === stoId);
    return sto ? sto.Name : 'Unknown';
  };

  const getStatusName = (statusId) => {
    const status = statuses.find(s => s.StatusID === statusId);
    return status ? status.StatusName : 'Unknown';
  };

  if (loading) return <div className="loading">Loading...</div>;

  return (
    <div className="data-table-container">
      <div className="header">
        <h1>Orders</h1>
        <button className="btn btn-primary" onClick={() => setShowForm(!showForm)}>
          {showForm ? 'Cancel' : 'New Order'}
        </button>
      </div>

      {error && <div className="error">{error}</div>}

      {showForm && (
        <form className="form" onSubmit={handleSubmit}>
          <div className="form-row">
            <div className="form-group">
              <label>Client</label>
              <select
                value={formData.clientId}
                onChange={(e) => setFormData({ ...formData, clientId: e.target.value })}
                required
              >
                <option value="">Select Client</option>
                {clients.map((client) => (
                  <option key={client.ClientID} value={client.ClientID}>
                    {client.FullName}
                  </option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label>Car</label>
              <select
                value={formData.carId}
                onChange={(e) => setFormData({ ...formData, carId: e.target.value })}
                required
              >
                <option value="">Select Car</option>
                {cars.map((car) => (
                  <option key={car.CarID} value={car.CarID}>
                    {car.Brand} {car.Model} ({car.LicensePlate})
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="form-row">
            <div className="form-group">
              <label>STO</label>
              <select
                value={formData.stoId}
                onChange={(e) => setFormData({ ...formData, stoId: e.target.value })}
                required
              >
                <option value="">Select STO</option>
                {stos.map((sto) => (
                  <option key={sto.STOID} value={sto.STOID}>
                    {sto.Name}
                  </option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label>Status</label>
              <select
                value={formData.statusId}
                onChange={(e) => setFormData({ ...formData, statusId: e.target.value })}
                required
              >
                <option value="">Select Status</option>
                {statuses.map((status) => (
                  <option key={status.StatusID} value={status.StatusID}>
                    {status.StatusName}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="form-actions">
            <button type="submit" className="btn btn-primary">
              {editingOrder ? 'Update' : 'Create'}
            </button>
            <button type="button" className="btn btn-secondary" onClick={resetForm}>
              Cancel
            </button>
          </div>
        </form>
      )}

      <table className="data-table">
        <thead>
          <tr>
            <th>ID</th>
            <th>Client</th>
            <th>Car</th>
            <th>STO</th>
            <th>Status</th>
            <th>Total Amount</th>
            <th>Created Date</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {orders.map((order) => (
            <tr key={order.OrderID}>
              <td>{order.OrderID}</td>
              <td>{getClientName(order.ClientID)}</td>
              <td>{getCarInfo(order.CarID)}</td>
              <td>{getSTOName(order.STOID)}</td>
              <td>
                <span className={`status-badge status-${order.StatusID}`}>
                  {getStatusName(order.StatusID)}
                </span>
              </td>
              <td>${order.TotalAmount?.toFixed(2) || '0.00'}</td>
              <td>{new Date(order.CreatedDate).toLocaleDateString()}</td>
              <td>
                <div className="action-buttons">
                  <button
                    className="btn btn-small btn-info"
                    onClick={() => handleEdit(order)}
                  >
                    Edit
                  </button>
                  {order.StatusID !== 3 && (
                    <button
                      className="btn btn-small btn-success"
                      onClick={() => handleComplete(order.OrderID)}
                    >
                      Complete
                    </button>
                  )}
                  <button
                    className="btn btn-small btn-danger"
                    onClick={() => handleDelete(order.OrderID)}
                  >
                    Delete
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default Orders;
