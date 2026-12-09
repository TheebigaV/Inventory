'use client';

import { useState, useEffect } from 'react';
import api from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import { HiOutlinePlus, HiOutlinePencil, HiOutlineTrash, HiOutlineTruck, HiOutlineMail, HiOutlinePhone } from 'react-icons/hi';
import toast from 'react-hot-toast';

interface Supplier {
  id: number;
  name: string;
  contact_person: string | null;
  email: string | null;
  phone: string | null;
  address: string | null;
  items_count?: number;
}

export default function SuppliersPage() {
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [loading, setLoading] = useState(true);
  const { isAdmin } = useAuth();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    contact_person: '',
    email: '',
    phone: '',
    address: '',
  });

  useEffect(() => {
    fetchSuppliers();
  }, []);

  const fetchSuppliers = async () => {
    try {
      const res = await api.get('/suppliers');
      setSuppliers(res.data);
    } catch {
      toast.error('Failed to load suppliers');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingId) {
        await api.put(`/suppliers/${editingId}`, formData);
        toast.success('Supplier updated successfully');
      } else {
        await api.post('/suppliers', formData);
        toast.success('Supplier created successfully');
      }
      setIsModalOpen(false);
      fetchSuppliers();
    } catch {
      toast.error('Error saving supplier');
    }
  };

  const openCreate = () => {
    setEditingId(null);
    setFormData({ name: '', contact_person: '', email: '', phone: '', address: '' });
    setIsModalOpen(true);
  };

  const openEdit = (s: Supplier) => {
    setEditingId(s.id);
    setFormData({
      name: s.name,
      contact_person: s.contact_person || '',
      email: s.email || '',
      phone: s.phone || '',
      address: s.address || '',
    });
    setIsModalOpen(true);
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Are you sure you want to delete this supplier?')) return;
    try {
      await api.delete(`/suppliers/${id}`);
      toast.success('Supplier deleted');
      fetchSuppliers();
    } catch {
      toast.error('Failed to delete supplier');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[var(--text-primary)] flex items-center gap-2">
            <HiOutlineTruck className="text-emerald-500" /> Suppliers Directory
          </h1>
          <p className="text-sm text-[var(--text-secondary)]">Manage vendor and supplier contact information</p>
        </div>
        {isAdmin && (
          <button
            onClick={openCreate}
            className="flex items-center gap-2 px-4 py-2 bg-emerald-500 hover:bg-emerald-600 text-white rounded-lg font-medium transition shadow-lg shadow-emerald-500/20"
          >
            <HiOutlinePlus className="w-5 h-5" /> Add Supplier
          </button>
        )}
      </div>

      {loading ? (
        <div className="text-[var(--text-secondary)]">Loading suppliers...</div>
      ) : suppliers.length === 0 ? (
        <div className="glass-card p-8 text-center text-[var(--text-secondary)]">
          No suppliers recorded. Click &quot;Add Supplier&quot; to register your first supplier.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {suppliers.map((s) => (
            <div key={s.id} className="glass-card p-5 flex flex-col justify-between space-y-4">
              <div>
                <h3 className="font-semibold text-lg text-[var(--text-primary)] mb-1">{s.name}</h3>
                {s.contact_person && (
                  <p className="text-xs text-emerald-500 font-medium mb-3">Contact: {s.contact_person}</p>
                )}
                <div className="space-y-1 text-sm text-[var(--text-secondary)]">
                  {s.email && (
                    <div className="flex items-center gap-2">
                      <HiOutlineMail className="w-4 h-4 text-[var(--text-secondary)]" />
                      <span>{s.email}</span>
                    </div>
                  )}
                  {s.phone && (
                    <div className="flex items-center gap-2">
                      <HiOutlinePhone className="w-4 h-4 text-[var(--text-secondary)]" />
                      <span>{s.phone}</span>
                    </div>
                  )}
                  {s.address && <p className="text-xs text-[var(--text-secondary)] pt-1">{s.address}</p>}
                </div>
              </div>
              <div className="flex items-center justify-between pt-4 border-t border-[var(--border-color)]">
                <span className="text-xs text-[var(--text-secondary)]">{s.items_count ?? 0} Supplied Products</span>
                {isAdmin && (
                  <div className="flex gap-2">
                    <button onClick={() => openEdit(s)} className="btn btn-secondary btn-sm p-1.5">
                      <HiOutlinePencil className="w-4 h-4" />
                    </button>
                    <button onClick={() => handleDelete(s.id)} className="btn btn-danger btn-sm p-1.5">
                      <HiOutlineTrash className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {isModalOpen && (
        <div className="modal-overlay p-4">
          <div className="modal w-full max-w-md">
            <h2 className="text-xl font-bold text-[var(--text-primary)] mb-4">
              {editingId ? 'Edit Supplier' : 'Register Supplier'}
            </h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="form-label">Company / Supplier Name</label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="form-input"
                  placeholder="e.g. Apex Tech Corp"
                />
              </div>
              <div>
                <label className="form-label">Contact Person</label>
                <input
                  type="text"
                  value={formData.contact_person}
                  onChange={(e) => setFormData({ ...formData, contact_person: e.target.value })}
                  className="form-input"
                  placeholder="e.g. John Doe"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="form-label">Email</label>
                  <input
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="form-input"
                    placeholder="sales@supplier.com"
                  />
                </div>
                <div>
                  <label className="form-label">Phone</label>
                  <input
                    type="text"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    className="form-input"
                    placeholder="+1 555-0192"
                  />
                </div>
              </div>
              <div>
                <label className="form-label">Address</label>
                <textarea
                  value={formData.address}
                  onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                  rows={2}
                  className="form-textarea"
                  placeholder="Supplier business address..."
                />
              </div>
              <div className="modal-actions">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="btn btn-secondary"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-primary"
                >
                  {editingId ? 'Save Changes' : 'Register Supplier'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
