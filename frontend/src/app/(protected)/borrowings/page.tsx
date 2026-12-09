'use client';

import { useState, useEffect } from 'react';
import api from '@/lib/api';
import {
  HiOutlineSwitchHorizontal,
  HiOutlineCheckCircle,
  HiOutlinePencil,
  HiOutlineTrash,
  HiOutlineSearch,
} from 'react-icons/hi';
import toast from 'react-hot-toast';

interface BorrowingLog {
  id: number;
  borrower_name: string;
  borrower_contact: string | null;
  quantity_borrowed: number;
  borrow_date: string;
  expected_return_date: string | null;
  returned_at: string | null;
  status: string;
  notes: string | null;
  item: {
    name: string;
    code: string;
    place: {
      name: string;
      cupboard: { name: string };
    };
  };
  user: {
    name: string;
  };
}

interface Item {
  id: number;
  name: string;
  quantity: number;
}

export default function BorrowingsPage() {
  const [logs, setLogs] = useState<BorrowingLog[]>([]);
  const [items, setItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'borrowed' | 'overdue' | 'returned'>('all');

  // Modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingLog, setEditingLog] = useState<BorrowingLog | null>(null);
  const [formData, setFormData] = useState({
    item_id: '',
    borrower_name: '',
    borrower_contact: '',
    quantity_borrowed: 1,
    expected_return_date: '',
    notes: '',
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [logsRes, itemsRes] = await Promise.all([
        api.get('/borrowings'),
        api.get('/items'),
      ]);
      setLogs(logsRes.data);
      setItems(itemsRes.data);
    } catch {
      toast.error('Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  const isOverdue = (log: BorrowingLog) => {
    if (log.status !== 'borrowed' || !log.expected_return_date) return false;
    const due = new Date(log.expected_return_date);
    due.setHours(23, 59, 59, 999);
    return due < new Date();
  };

  const openCreateModal = () => {
    setEditingLog(null);
    setFormData({
      item_id: '',
      borrower_name: '',
      borrower_contact: '',
      quantity_borrowed: 1,
      expected_return_date: '',
      notes: '',
    });
    setIsModalOpen(true);
  };

  const openEditModal = (log: BorrowingLog) => {
    setEditingLog(log);
    setFormData({
      item_id: '',
      borrower_name: log.borrower_name,
      borrower_contact: log.borrower_contact || '',
      quantity_borrowed: log.quantity_borrowed,
      expected_return_date: log.expected_return_date ? log.expected_return_date.slice(0, 10) : '',
      notes: log.notes || '',
    });
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingLog) {
        await api.put(`/borrowings/${editingLog.id}`, {
          borrower_name: formData.borrower_name,
          borrower_contact: formData.borrower_contact || null,
          expected_return_date: formData.expected_return_date || null,
          notes: formData.notes || null,
        });
        toast.success('Borrowing record updated');
      } else {
        await api.post('/borrowings', formData);
        toast.success('Item borrowed successfully');
      }
      setIsModalOpen(false);
      fetchData();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Error processing borrowing');
    }
  };

  const handleReturn = async (id: number) => {
    if (!confirm('Mark this item as returned?')) return;
    try {
      await api.patch(`/borrowings/${id}/return`);
      toast.success('Item returned successfully');
      fetchData();
    } catch {
      toast.error('Failed to return item');
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Delete this borrowing record? If not returned yet, stock will be restored.')) return;
    try {
      await api.delete(`/borrowings/${id}`);
      toast.success('Borrowing record deleted');
      fetchData();
    } catch {
      toast.error('Failed to delete borrowing record');
    }
  };

  const filteredLogs = logs.filter((log) => {
    const overdue = isOverdue(log);
    if (statusFilter === 'overdue' && !overdue) return false;
    if (statusFilter === 'borrowed' && log.status !== 'borrowed') return false;
    if (statusFilter === 'returned' && log.status !== 'returned') return false;

    if (search.trim()) {
      const q = search.toLowerCase();
      const matchItem = log.item?.name?.toLowerCase().includes(q) || log.item?.code?.toLowerCase().includes(q);
      const matchBorrower = log.borrower_name?.toLowerCase().includes(q) || log.borrower_contact?.toLowerCase().includes(q);
      const matchNotes = log.notes?.toLowerCase().includes(q);
      return Boolean(matchItem || matchBorrower || matchNotes);
    }
    return true;
  });

  return (
    <div>
      <div className="page-header flex justify-between items-center">
        <div>
          <h2>Borrowing System</h2>
          <p>Track tools given to third parties</p>
        </div>
        <button onClick={openCreateModal} className="btn btn-primary">
          <HiOutlineSwitchHorizontal /> New Borrowing
        </button>
      </div>

      <div className="toolbar">
        <div className="toolbar-left">
          <div className="search-wrapper">
            <HiOutlineSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-secondary)]" />
            <input
              type="text"
              className="search-input"
              placeholder="Search item, borrower, or notes..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <select
            className="form-select !w-auto !py-2.5 text-sm"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'all' | 'borrowed' | 'overdue' | 'returned')}
          >
            <option value="all">All Statuses</option>
            <option value="borrowed">Borrowed</option>
            <option value="overdue">Overdue</option>
            <option value="returned">Returned</option>
          </select>
        </div>
      </div>

      <div className="glass-card table-container">
        {loading ? (
          <div className="loading-container"><div className="spinner"></div></div>
        ) : filteredLogs.length > 0 ? (
          <table className="data-table">
            <thead>
              <tr>
                <th>Item Details</th>
                <th>Borrower Info</th>
                <th>Dates</th>
                <th>Status</th>
                <th className="text-right">Action</th>
              </tr>
            </thead>
            <tbody>
              {filteredLogs.map((log) => {
                const overdue = isOverdue(log);
                const badgeClass = overdue ? 'overdue' : log.status;
                const badgeLabel = overdue ? 'overdue' : log.status;
                return (
                  <tr key={log.id}>
                    <td>
                      <div className="font-semibold text-[var(--text-primary)]">{log.quantity_borrowed}x {log.item?.name}</div>
                      <div className="text-sm text-[var(--text-secondary)] font-mono">{log.item?.code}</div>
                      {log.notes && (
                        <div className="text-xs text-[var(--text-secondary)] mt-0.5 italic">{log.notes}</div>
                      )}
                    </td>
                    <td>
                      <div className="font-semibold text-[var(--text-primary)]">{log.borrower_name}</div>
                      <div className="text-sm text-[var(--text-secondary)]">{log.borrower_contact || 'No contact'}</div>
                    </td>
                    <td className="text-sm text-[var(--text-secondary)]">
                      <div>Out: {new Date(log.borrow_date).toLocaleDateString()}</div>
                      {log.expected_return_date && (
                        <div className={overdue ? 'text-red-500 font-semibold' : 'text-indigo-500'}>
                          Due: {new Date(log.expected_return_date).toLocaleDateString()}
                        </div>
                      )}
                      {log.returned_at && (
                        <div className="text-emerald-600 dark:text-emerald-400">
                          Returned: {new Date(log.returned_at).toLocaleDateString()}
                        </div>
                      )}
                    </td>
                    <td>
                      <span className={`badge ${badgeClass}`}>
                        {badgeLabel}
                      </span>
                    </td>
                    <td className="text-right">
                      <div className="flex justify-end items-center gap-2">
                        {log.status === 'borrowed' && (
                          <button
                            onClick={() => handleReturn(log.id)}
                            className="btn btn-success btn-sm"
                          >
                            <HiOutlineCheckCircle /> Mark Returned
                          </button>
                        )}
                        <button
                          onClick={() => openEditModal(log)}
                          className="btn btn-secondary btn-sm p-2"
                          title="Edit Borrowing"
                        >
                          <HiOutlinePencil />
                        </button>
                        <button
                          onClick={() => handleDelete(log.id)}
                          className="btn btn-danger btn-sm p-2"
                          title="Delete Borrowing"
                        >
                          <HiOutlineTrash />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        ) : (
          <div className="empty-state">
            <HiOutlineSwitchHorizontal className="mx-auto" />
            <h3>No Matching Borrowings</h3>
            <p>Try adjusting your search or filter criteria.</p>
          </div>
        )}
      </div>

      {/* Modal */}
      {isModalOpen && (
        <div className="modal-overlay p-4">
          <div className="modal">
            <div className="modal-title">
              {editingLog ? 'Edit Borrowing Record' : 'New Borrowing Record'}
              <button onClick={() => setIsModalOpen(false)} className="text-[var(--text-secondary)] hover:text-[var(--text-primary)]">✕</button>
            </div>
            <form onSubmit={handleSubmit}>
              {!editingLog && (
                <div className="form-group">
                  <label className="form-label">Select Item</label>
                  <select
                    className="form-select"
                    required
                    value={formData.item_id}
                    onChange={(e) => setFormData({ ...formData, item_id: e.target.value })}
                  >
                    <option value="" disabled>Choose an item to borrow...</option>
                    {items.map((item) => (
                      <option key={item.id} value={item.id} disabled={item.quantity === 0}>
                        {item.name} ({item.quantity} available)
                      </option>
                    ))}
                  </select>
                </div>
              )}
              <div className="grid grid-cols-2 gap-4">
                <div className="form-group">
                  <label className="form-label">Borrower Name</label>
                  <input
                    type="text"
                    className="form-input"
                    required
                    value={formData.borrower_name}
                    onChange={(e) => setFormData({ ...formData, borrower_name: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Contact Details</label>
                  <input
                    type="text"
                    className="form-input"
                    value={formData.borrower_contact}
                    onChange={(e) => setFormData({ ...formData, borrower_contact: e.target.value })}
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                {!editingLog && (
                  <div className="form-group">
                    <label className="form-label">Quantity</label>
                    <input
                      type="number"
                      min="1"
                      className="form-input"
                      required
                      value={formData.quantity_borrowed}
                      onChange={(e) => setFormData({ ...formData, quantity_borrowed: parseInt(e.target.value) || 1 })}
                    />
                  </div>
                )}
                <div className={`form-group ${editingLog ? 'col-span-2' : ''}`}>
                  <label className="form-label">Expected Return Date</label>
                  <input
                    type="date"
                    className="form-input"
                    value={formData.expected_return_date}
                    onChange={(e) => setFormData({ ...formData, expected_return_date: e.target.value })}
                  />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Notes (Optional)</label>
                <textarea
                  className="form-textarea"
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  placeholder="Condition notes, project reference, etc."
                />
              </div>

              <div className="modal-actions mt-6">
                <button type="button" className="btn btn-secondary" onClick={() => setIsModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">
                  {editingLog ? 'Save Changes' : 'Process Borrowing'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
