'use client';

import { useState, useEffect } from 'react';
import api from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import { HiOutlinePlus, HiOutlinePencil, HiOutlineTrash, HiOutlineSearch } from 'react-icons/hi';
import toast from 'react-hot-toast';

interface Category {
  id: number;
  name: string;
}

interface Supplier {
  id: number;
  name: string;
}

interface Item {
  id: number;
  name: string;
  code: string;
  quantity: number;
  status: string;
  serial_number?: string | null;
  description?: string | null;
  category_id?: number | null;
  supplier_id?: number | null;
  category?: Category | null;
  supplier?: Supplier | null;
  place?: {
    id: number;
    name: string;
    cupboard?: {
      id: number;
      name: string;
    };
  };
}

interface Place {
  id: number;
  name: string;
  cupboard?: {
    name: string;
  };
}

export default function ItemsPage() {
  const [items, setItems] = useState<Item[]>([]);
  const [places, setPlaces] = useState<Place[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [filterCategory, setFilterCategory] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const { isAdmin } = useAuth();

  // Modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    code: '',
    quantity: 1,
    place_id: '',
    category_id: '',
    supplier_id: '',
    status: 'in-store',
    serial_number: '',
    description: '',
  });

  useEffect(() => {
    fetchFilterOptions();
  }, []);

  useEffect(() => {
    fetchItems();
  }, [search, filterCategory, filterStatus]);

  const fetchFilterOptions = async () => {
    try {
      const [placesRes, catsRes, supsRes] = await Promise.all([
        api.get('/places'),
        api.get('/categories'),
        api.get('/suppliers'),
      ]);
      setPlaces(placesRes.data);
      setCategories(catsRes.data);
      setSuppliers(supsRes.data);
    } catch {
      console.error('Failed to load filter options');
    }
  };

  const fetchItems = async () => {
    try {
      const params = new URLSearchParams();
      if (search) params.set('search', search);
      if (filterCategory) params.set('category_id', filterCategory);
      if (filterStatus) params.set('status', filterStatus);
      const query = params.toString() ? `?${params.toString()}` : '';
      const res = await api.get(`/items${query}`);
      setItems(res.data);
    } catch {
      toast.error('Failed to fetch items');
    } finally {
      setLoading(false);
    }
  };

  const deleteItem = async (id: number) => {
    if (!confirm('Are you sure you want to delete this item?')) return;
    try {
      await api.delete(`/items/${id}`);
      toast.success('Item deleted');
      fetchItems();
    } catch {
      toast.error('Failed to delete item');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (!formData.place_id) return toast.error('Please select a storage place');
      const payload = {
        ...formData,
        category_id: formData.category_id ? Number(formData.category_id) : null,
        supplier_id: formData.supplier_id ? Number(formData.supplier_id) : null,
        place_id: Number(formData.place_id),
      };
      if (editingId) {
        await api.put(`/items/${editingId}`, payload);
        toast.success('Item updated successfully');
      } else {
        await api.post('/items', payload);
        toast.success('Item added successfully');
      }
      setIsModalOpen(false);
      fetchItems();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to save item');
    }
  };

  const openAddModal = () => {
    setEditingId(null);
    setFormData({
      name: '',
      code: '',
      quantity: 1,
      place_id: '',
      category_id: '',
      supplier_id: '',
      status: 'in-store',
      serial_number: '',
      description: '',
    });
    setIsModalOpen(true);
  };

  const openEditModal = (item: Item) => {
    setEditingId(item.id);
    setFormData({
      name: item.name,
      code: item.code,
      quantity: item.quantity,
      place_id: item.place?.id ? item.place.id.toString() : '',
      category_id: item.category?.id ? item.category.id.toString() : item.category_id?.toString() || '',
      supplier_id: item.supplier?.id ? item.supplier.id.toString() : item.supplier_id?.toString() || '',
      status: item.status || 'in-store',
      serial_number: item.serial_number || '',
      description: item.description || '',
    });
    setIsModalOpen(true);
  };

  return (
    <div>
      <div className="page-header flex justify-between items-center">
        <div>
          <h2>Inventory Items</h2>
          <p>Manage all tools and components</p>
        </div>
        {isAdmin && (
          <button onClick={openAddModal} className="btn btn-primary">
            <HiOutlinePlus /> Add Item
          </button>
        )}
      </div>

      <div className="toolbar">
        <div className="toolbar-left">
          <div className="search-wrapper">
            <HiOutlineSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-secondary)]" />
            <input
              type="text"
              className="search-input"
              placeholder="Search items by name, code, or serial..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <select
            className="form-select !w-auto !py-2.5 text-sm"
            value={filterCategory}
            onChange={(e) => setFilterCategory(e.target.value)}
          >
            <option value="">All Categories</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.name}
              </option>
            ))}
          </select>
          <select
            className="form-select !w-auto !py-2.5 text-sm"
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
          >
            <option value="">All Statuses</option>
            <option value="in-store">In Store</option>
            <option value="borrowed">Borrowed</option>
            <option value="damaged">Damaged</option>
            <option value="missing">Missing</option>
          </select>
        </div>
      </div>

      <div className="glass-card table-container">
        {loading ? (
          <div className="loading-container"><div className="spinner"></div></div>
        ) : items.length > 0 ? (
          <table className="data-table">
            <thead>
              <tr>
                <th>Code</th>
                <th>Name</th>
                <th>Category &amp; Supplier</th>
                <th>Location</th>
                <th>Quantity</th>
                <th>Status</th>
                {isAdmin && <th className="text-right">Actions</th>}
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr key={item.id}>
                  <td className="font-mono text-sm text-[var(--text-secondary)]">
                    <div>{item.code}</div>
                    {item.serial_number && (
                      <div className="text-[11px] opacity-75">SN: {item.serial_number}</div>
                    )}
                  </td>
                  <td>
                    <div className="font-semibold text-[var(--text-primary)]">{item.name}</div>
                    {item.description && (
                      <div className="text-xs text-[var(--text-secondary)] truncate max-w-xs">{item.description}</div>
                    )}
                  </td>
                  <td className="text-sm">
                    <div className="text-[var(--text-primary)]">{item.category?.name || 'Uncategorized'}</div>
                    <div className="text-xs text-[var(--text-secondary)]">{item.supplier?.name || 'No supplier'}</div>
                  </td>
                  <td className="text-[var(--text-secondary)] text-sm">
                    {item.place?.cupboard?.name} → {item.place?.name}
                  </td>
                  <td>
                    <span className="badge in-store">
                      {item.quantity}
                    </span>
                  </td>
                  <td>
                    <span className={`badge ${item.status}`}>{item.status.replace('-', ' ')}</span>
                  </td>
                  {isAdmin && (
                    <td className="text-right">
                      <div className="flex justify-end gap-2">
                        <button onClick={() => openEditModal(item)} className="btn btn-secondary btn-sm p-2" title="Edit Item"><HiOutlinePencil /></button>
                        <button onClick={() => deleteItem(item.id)} className="btn btn-danger btn-sm p-2" title="Delete Item"><HiOutlineTrash /></button>
                      </div>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <div className="empty-state">
            <p>No items found</p>
          </div>
        )}
      </div>

      {/* Add / Edit Item Modal */}
      {isModalOpen && (
        <div className="modal-overlay p-4">
          <div className="modal">
            <div className="modal-title">
              {editingId ? 'Edit Item' : 'Add New Item'}
              <button onClick={() => setIsModalOpen(false)} className="text-[var(--text-secondary)] hover:text-[var(--text-primary)]">✕</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label className="form-label">Item Name</label>
                <input
                  type="text"
                  className="form-input"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="e.g. MacBook Pro"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="form-group">
                  <label className="form-label">Item Code (SKU)</label>
                  <input
                    type="text"
                    className="form-input"
                    required
                    value={formData.code}
                    onChange={(e) => setFormData({ ...formData, code: e.target.value })}
                    placeholder="e.g. MAC-001"
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Serial Number (Optional)</label>
                  <input
                    type="text"
                    className="form-input"
                    value={formData.serial_number}
                    onChange={(e) => setFormData({ ...formData, serial_number: e.target.value })}
                    placeholder="e.g. SN-99812"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="form-group">
                  <label className="form-label">Quantity</label>
                  <input
                    type="number"
                    className="form-input"
                    required
                    min="0"
                    value={formData.quantity}
                    onChange={(e) => setFormData({ ...formData, quantity: parseInt(e.target.value) || 0 })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select
                    className="form-select"
                    value={formData.status}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                  >
                    <option value="in-store">In Store</option>
                    <option value="borrowed">Borrowed</option>
                    <option value="damaged">Damaged</option>
                    <option value="missing">Missing</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="form-group">
                  <label className="form-label">Category</label>
                  <select
                    className="form-select"
                    value={formData.category_id}
                    onChange={(e) => setFormData({ ...formData, category_id: e.target.value })}
                  >
                    <option value="">-- Uncategorized --</option>
                    {categories.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Supplier</label>
                  <select
                    className="form-select"
                    value={formData.supplier_id}
                    onChange={(e) => setFormData({ ...formData, supplier_id: e.target.value })}
                  >
                    <option value="">-- No Supplier --</option>
                    {suppliers.map((sup) => (
                      <option key={sup.id} value={sup.id}>
                        {sup.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Storage Location</label>
                <select
                  className="form-select"
                  required
                  value={formData.place_id}
                  onChange={(e) => setFormData({ ...formData, place_id: e.target.value })}
                >
                  <option value="">-- Select a Storage Place --</option>
                  {places.map((place) => (
                    <option key={place.id} value={place.id}>
                      {place.cupboard?.name} → {place.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Description (Optional)</label>
                <textarea
                  className="form-textarea"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Notes or specifications..."
                />
              </div>

              <div className="modal-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setIsModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">{editingId ? 'Save Changes' : 'Save Item'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
