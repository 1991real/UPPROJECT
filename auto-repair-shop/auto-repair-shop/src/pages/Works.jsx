import { useState, useEffect } from 'react';
import { worksAPI } from '../services/api';
import '../styles/DataTable.css';

function Works() {
  const [works, setWorks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editingWork, setEditingWork] = useState(null);
  const [formData, setFormData] = useState({
    workName: '',
    price: '',
  });

  useEffect(() => {
    loadWorks();
  }, []);

  const loadWorks = async () => {
    try {
      const data = await worksAPI.getAll();
      setWorks(data);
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
      if (editingWork) {
        await worksAPI.update(editingWork.WorkID, formData);
      } else {
        await worksAPI.create(formData);
      }
      await loadWorks();
      resetForm();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDelete = async (id) => {
    if (window.confirm('Are you sure you want to delete this work?')) {
      try {
        await worksAPI.delete(id);
        await loadWorks();
      } catch (err) {
        setError(err.message);
      }
    }
  };

  const handleEdit = (work) => {
    setEditingWork(work);
    setFormData({
      workName: work.WorkName,
      price: work.Price,
    });
    setShowForm(true);
  };

  const resetForm = () => {
    setShowForm(false);
    setEditingWork(null);
    setFormData({
      workName: '',
      price: '',
    });
  };

  if (loading) return <div className="loading">Loading...</div>;

  return (
    <div className="data-table-container">
      <div className="header">
        <h1>Works</h1>
        <button className="btn btn-primary" onClick={() => setShowForm(!showForm)}>
          {showForm ? 'Cancel' : 'New Work'}
        </button>
      </div>

      {error && <div className="error">{error}</div>}

      {showForm && (
        <form className="form" onSubmit={handleSubmit}>
          <div className="form-row">
            <div className="form-group">
              <label>Work Name</label>
              <input
                type="text"
                value={formData.workName}
                onChange={(e) => setFormData({ ...formData, workName: e.target.value })}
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
          <div className="form-actions">
            <button type="submit" className="btn btn-primary">
              {editingWork ? 'Update' : 'Create'}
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
            <th>Work Name</th>
            <th>Price</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {works.map((work) => (
            <tr key={work.WorkID}>
              <td>{work.WorkID}</td>
              <td>{work.WorkName}</td>
              <td>${work.Price?.toFixed(2)}</td>
              <td>
                <div className="action-buttons">
                  <button
                    className="btn btn-small btn-info"
                    onClick={() => handleEdit(work)}
                  >
                    Edit
                  </button>
                  <button
                    className="btn btn-small btn-danger"
                    onClick={() => handleDelete(work.WorkID)}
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

export default Works;
