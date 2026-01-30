import { useState, useEffect } from 'react';
import { sparePartsAPI, stoAPI } from '../services/api';
import '../styles/DataTable.css';

function SpareParts() {
  const [parts, setParts] = useState([]);
  const [stos, setStos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editingPart, setEditingPart] = useState(null);
  const [formData, setFormData] = useState({
    partName: '',
    stoId: '',
    article: '',
    price: '',
    stockQuantity: '',
    minQuantity: '',
  });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [partsData, stosData] = await Promise.all([
        sparePartsAPI.getAll(),
        stoAPI.getAll(),
      ]);
      setParts(partsData);
      setStos(stosData);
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
      if (editingPart) {
        await sparePartsAPI.update(editingPart.PartID, formData);
      } else {
        await sparePartsAPI.create(formData);
      }
      await loadData();
      resetForm();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDelete = async (id) => {
    if (window.confirm('Are you sure you want to delete this spare part?')) {
      try {
        await sparePartsAPI.delete(id);
        await loadData();
      } catch (err) {
        setError(err.message);
      }
    }
  };

  const handleEdit = (part) => {
    setEditingPart(part);
    setFormData({
      partName: part.PartName,
      stoId: part.STOID,
      article: part.Article,
      price: part.Price,
      stockQuantity: part.StockQuantity,
      minQuantity: part.MinQuantity,
    });
    setShowForm(true);
  };

  const resetForm = () => {
    setShowForm(false);
    setEditingPart(null);
    setFormData({
      partName: '',
      stoId: '',
      article: '',
      price: '',
      stockQuantity: '',
      minQuantity: '',
    });
  };

  const getSTOName = (stoId) => {
    const sto = stos.find(s => s.STOID === stoId);
    return sto ? sto.Name : 'Unknown';
  };

  if (loading) return <div className="loading">Loading...</div>;

  return (
    <div className="data-table-container">
      <div className="header">
        <h1>Spare Parts</h1>
        <button className="btn btn-primary" onClick={() => setShowForm(!showForm)}>
          {showForm ? 'Cancel' : 'New Spare Part'}
        </button>
      </div>

      {error && <div className="error">{error}</div>}

      {showForm && (
        <form className="form" onSubmit={handleSubmit}>
          <div className="form-row">
            <div className="form-group">
              <label>Part Name</label>
              <input
                type="text"
                value={formData.partName}
                onChange={(e) => setFormData({ ...formData, partName: e.target.value })}
                required
              />
            </div>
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
          </div>
          <div className="form-row">
            <div className="form-group">
              <label>Article</label>
              <input
                type="text"
                value={formData.article}
                onChange={(e) => setFormData({ ...formData, article: e.target.value })}
                required
              />
            </div>
            <div className="form-group">
              <label>Price</label>
              <input
                type="number"
                step="0.01"
                value={formData.price}
                onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                required
              />
            </div>
          </div>
          <div className="form-row">
            <div className="form-group">
              <label>Stock Quantity</label>
              <input
                type="number"
                value={formData.stockQuantity}
                onChange={(e) => setFormData({ ...formData, stockQuantity: e.target.value })}
                required
              />
            </div>
            <div className="form-group">
              <label>Min Quantity</label>
              <input
                type="number"
                value={formData.minQuantity}
                onChange={(e) => setFormData({ ...formData, minQuantity: e.target.value })}
                required
              />
            </div>
          </div>
          <div className="form-actions">
            <button type="submit" className="btn btn-primary">
              {editingPart ? 'Update' : 'Create'}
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
            <th>Part Name</th>
            <th>STO</th>
            <th>Article</th>
            <th>Price</th>
            <th>Stock</th>
            <th>Min Qty</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {parts.map((part) => (
            <tr key={part.PartID} className={part.StockQuantity <= part.MinQuantity ? 'low-stock' : ''}>
              <td>{part.PartID}</td>
              <td>{part.PartName}</td>
              <td>{getSTOName(part.STOID)}</td>
              <td>{part.Article}</td>
              <td>${part.Price?.toFixed(2)}</td>
              <td>{part.StockQuantity}</td>
              <td>{part.MinQuantity}</td>
              <td>
                <div className="action-buttons">
                  <button
                    className="btn btn-small btn-info"
                    onClick={() => handleEdit(part)}
                  >
                    Edit
                  </button>
                  <button
                    className="btn btn-small btn-danger"
                    onClick={() => handleDelete(part.PartID)}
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

export default SpareParts;
