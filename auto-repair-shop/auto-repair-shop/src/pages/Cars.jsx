import { useState, useEffect } from 'react';
import { carsAPI, clientsAPI } from '../services/api';
import '../styles/DataTable.css';

function Cars() {
  const [cars, setCars] = useState([]);
  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editingCar, setEditingCar] = useState(null);
  const [formData, setFormData] = useState({
    clientId: '',
    brand: '',
    model: '',
    manufactureYear: '',
    licensePlate: '',
  });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [carsData, clientsData] = await Promise.all([
        carsAPI.getAll(),
        clientsAPI.getAll(),
      ]);
      setCars(carsData);
      setClients(clientsData);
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
      if (editingCar) {
        await carsAPI.update(editingCar.CarID, formData);
      } else {
        await carsAPI.create(formData);
      }
      await loadData();
      resetForm();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDelete = async (id) => {
    if (window.confirm('Are you sure you want to delete this car?')) {
      try {
        await carsAPI.delete(id);
        await loadData();
      } catch (err) {
        setError(err.message);
      }
    }
  };

  const handleEdit = (car) => {
    setEditingCar(car);
    setFormData({
      clientId: car.ClientID,
      brand: car.Brand,
      model: car.Model,
      manufactureYear: car.ManufactureYear,
      licensePlate: car.LicensePlate,
    });
    setShowForm(true);
  };

  const resetForm = () => {
    setShowForm(false);
    setEditingCar(null);
    setFormData({
      clientId: '',
      brand: '',
      model: '',
      manufactureYear: '',
      licensePlate: '',
    });
  };

  const getClientName = (clientId) => {
    const client = clients.find(c => c.ClientID === clientId);
    return client ? client.FullName : 'Unknown';
  };

  if (loading) return <div className="loading">Loading...</div>;

  return (
    <div className="data-table-container">
      <div className="header">
        <h1>Cars</h1>
        <button className="btn btn-primary" onClick={() => setShowForm(!showForm)}>
          {showForm ? 'Cancel' : 'New Car'}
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
              <label>Brand</label>
              <input
                type="text"
                value={formData.brand}
                onChange={(e) => setFormData({ ...formData, brand: e.target.value })}
                required
              />
            </div>
          </div>
          <div className="form-row">
            <div className="form-group">
              <label>Model</label>
              <input
                type="text"
                value={formData.model}
                onChange={(e) => setFormData({ ...formData, model: e.target.value })}
                required
              />
            </div>
            <div className="form-group">
              <label>Manufacture Year</label>
              <input
                type="number"
                value={formData.manufactureYear}
                onChange={(e) => setFormData({ ...formData, manufactureYear: e.target.value })}
                required
              />
            </div>
          </div>
          <div className="form-group">
            <label>License Plate</label>
            <input
              type="text"
              value={formData.licensePlate}
              onChange={(e) => setFormData({ ...formData, licensePlate: e.target.value })}
              required
            />
          </div>
          <div className="form-actions">
            <button type="submit" className="btn btn-primary">
              {editingCar ? 'Update' : 'Create'}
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
            <th>Brand</th>
            <th>Model</th>
            <th>Year</th>
            <th>License Plate</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {cars.map((car) => (
            <tr key={car.CarID}>
              <td>{car.CarID}</td>
              <td>{getClientName(car.ClientID)}</td>
              <td>{car.Brand}</td>
              <td>{car.Model}</td>
              <td>{car.ManufactureYear}</td>
              <td>{car.LicensePlate}</td>
              <td>
                <div className="action-buttons">
                  <button
                    className="btn btn-small btn-info"
                    onClick={() => handleEdit(car)}
                  >
                    Edit
                  </button>
                  <button
                    className="btn btn-small btn-danger"
                    onClick={() => handleDelete(car.CarID)}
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

export default Cars;
