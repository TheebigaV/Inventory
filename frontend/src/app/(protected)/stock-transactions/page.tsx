'use client';

import { useState, useEffect } from 'react';
import api from '@/lib/api';
import {
  HiOutlineRefresh,
  HiOutlinePlusCircle,
  HiOutlineMinusCircle,
  HiOutlineAdjustments,
  HiOutlinePencil,
  HiOutlineSearch,
} from 'react-icons/hi';
import toast from 'react-hot-toast';

interface Item {
  id: number;
  name: string;
  quantity: number;
}

interface StockTransaction {
  id: number;
  item_id: number;
  type: 'in' | 'out' | 'adjustment';
  quantity: number;
  reason: string | null;
  created_at: string;
  item?: Item;
  user?: { name: string };
}

export default function StockTransactionsPage() {
  const [items, setItems] = useState<Item[]>([]);
  const [transactions, setTransactions] = useState<StockTransaction[]>([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | 'in' | 'out' | 'adjustment'>('all');

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState({
    item_id: '',
    type: 'in',
    quantity: 1,
    reason: '',
  });

  // Edit Note modal state
  const [editingTx, setEditingTx] = useState<StockTransaction | null>(null);
  const [editReason, setEditReason] = useState('');

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [itemsRes, transRes] = await Promise.all([
        api.get('/items'),
        api.get('/stock-transactions'),
      ]);
      setItems(itemsRes.data);
      setTransactions(transRes.data);
    } catch {
      toast.error('Failed to load transaction data');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.item_id) {
      toast.error('Please select an item');
      return;
    }

    try {
      await api.post('/stock-transactions', {
        item_id: Number(formData.item_id),
        type: formData.type,
        quantity: Number(formData.quantity),
        reason: formData.reason,
      });
      toast.success('Stock transaction recorded and database updated!');
      setIsModalOpen(false);
      setFormData({ item_id: '', type: 'in', quantity: 1, reason: '' });
      fetchData();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Error recording stock transaction');
    }
  };

  const openEditNote = (tx: StockTransaction) => {
    setEditingTx(tx);
    setEditReason(tx.reason || '');
  };

  const handleUpdateNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTx) return;
    try {
      await api.patch(`/stock-transactions/${editingTx.id}`, { reason: editReason });
      toast.success('Transaction note updated');
      setEditingTx(null);
      fetchData();
    } catch {
      toast.error('Failed to update note');
    }
  };

  const getTypeBadge = (type: string) => {
    switch (type) {
      case 'in':
        return (
          <span className="badge in-store gap-1">
            <HiOutlinePlusCircle className="w-3.5 h-3.5" /> Stock In
          </span>
        );
      case 'out':
        return (
          <span className="badge damaged gap-1">
            <HiOutlineMinusCircle className="w-3.5 h-3.5" /> Stock Out
          </span>
        );
      default:
        return (
          <span className="badge borrowed gap-1">
            <HiOutlineAdjustments className="w-3.5 h-3.5" /> Adjustment
          </span>
        );
    }
  };

  const filteredTransactions = transactions.filter((t) => {
    if (typeFilter !== 'all' && t.type !== typeFilter) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      const matchItem = t.item?.name?.toLowerCase().includes(q);
      const matchReason = t.reason?.toLowerCase().includes(q);
      const matchUser = t.user?.name?.toLowerCase().includes(q);
      return Boolean(matchItem || matchReason || matchUser);
    }
    return true;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[var(--text-primary)] flex items-center gap-2">
            <HiOutlineRefresh className="text-emerald-500" /> Stock Movements &amp; Transactions
          </h1>
          <p className="text-sm text-[var(--text-secondary)]">Record inventory restocks, sales deductions, and stock count adjustments</p>
        </div>
        <button
          onClick={() => setIsModalOpen(true)}
          className="flex items-center gap-2 px-4 py-2 bg-emerald-500 hover:bg-emerald-600 text-white rounded-lg font-medium transition shadow-lg shadow-emerald-500/20"
        >
          <HiOutlinePlusCircle className="w-5 h-5" /> Record Stock Movement
        </button>
      </div>

      {/* Filters Toolbar */}
      <div className="toolbar !mb-0">
        <div className="toolbar-left">
          <div className="search-wrapper">
            <HiOutlineSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-secondary)]" />
            <input
              type="text"
              className="search-input"
              placeholder="Search item, user, or note..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <select
            className="form-select !w-auto !py-2.5 text-sm"
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value as 'all' | 'in' | 'out' | 'adjustment')}
          >
            <option value="all">All Movement Types</option>
            <option value="in">Stock In</option>
            <option value="out">Stock Out</option>
            <option value="adjustment">Adjustment</option>
          </select>
        </div>
      </div>

      {loading ? (
        <div className="text-[var(--text-secondary)]">Loading stock movements...</div>
      ) : (
        <div className="glass-card overflow-hidden">
          <div className="p-4 border-b border-[var(--border-color)] flex justify-between items-center">
            <h3 className="font-semibold text-[var(--text-primary)]">Audit History Log</h3>
            <span className="text-xs text-[var(--text-secondary)]">{filteredTransactions.length} Records</span>
          </div>
          {filteredTransactions.length === 0 ? (
            <div className="p-8 text-center text-[var(--text-secondary)]">
              No matching stock movements found.
            </div>
          ) : (
            <div className="table-container">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Timestamp</th>
                    <th>Item</th>
                    <th>Movement Type</th>
                    <th>Quantity</th>
                    <th>User</th>
                    <th>Reason / Note</th>
                    <th className="text-right">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredTransactions.map((t) => (
                    <tr key={t.id}>
                      <td className="whitespace-nowrap text-xs text-[var(--text-secondary)]">
                        {new Date(t.created_at).toLocaleString()}
                      </td>
                      <td className="font-medium text-[var(--text-primary)]">{t.item?.name || `Item #${t.item_id}`}</td>
                      <td>{getTypeBadge(t.type)}</td>
                      <td className="font-mono font-bold text-[var(--text-primary)]">
                        {t.type === 'in' ? `+${t.quantity}` : t.type === 'out' ? `-${t.quantity}` : `${t.quantity}`}
                      </td>
                      <td className="text-xs text-[var(--text-secondary)]">{t.user?.name || 'System Admin'}</td>
                      <td className="text-xs text-[var(--text-secondary)]">{t.reason || '—'}</td>
                      <td className="text-right">
                        <button
                          onClick={() => openEditNote(t)}
                          className="btn btn-secondary btn-sm p-2"
                          title="Edit Reason / Note"
                        >
                          <HiOutlinePencil />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Record Stock Movement Modal */}
      {isModalOpen && (
        <div className="modal-overlay p-4">
          <div className="modal w-full max-w-md">
            <h2 className="text-xl font-bold text-[var(--text-primary)] mb-4">Record Stock Movement</h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="form-label">Select Inventory Item</label>
                <select
                  required
                  value={formData.item_id}
                  onChange={(e) => setFormData({ ...formData, item_id: e.target.value })}
                  className="form-select"
                >
                  <option value="">-- Choose Item --</option>
                  {items.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name} (Current Stock: {item.quantity})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="form-label">Transaction Type</label>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => setFormData({ ...formData, type: 'in' })}
                    className={`py-2 text-xs font-semibold rounded-lg border transition ${
                      formData.type === 'in'
                        ? 'bg-emerald-500/20 border-emerald-500 text-emerald-600 dark:text-emerald-400'
                        : 'border-[var(--border-color)] text-[var(--text-secondary)]'
                    }`}
                  >
                    + Stock In
                  </button>
                  <button
                    type="button"
                    onClick={() => setFormData({ ...formData, type: 'out' })}
                    className={`py-2 text-xs font-semibold rounded-lg border transition ${
                      formData.type === 'out'
                        ? 'bg-red-500/20 border-red-500 text-red-600 dark:text-red-400'
                        : 'border-[var(--border-color)] text-[var(--text-secondary)]'
                    }`}
                  >
                    - Stock Out
                  </button>
                  <button
                    type="button"
                    onClick={() => setFormData({ ...formData, type: 'adjustment' })}
                    className={`py-2 text-xs font-semibold rounded-lg border transition ${
                      formData.type === 'adjustment'
                        ? 'bg-amber-500/20 border-amber-500 text-amber-600 dark:text-amber-400'
                        : 'border-[var(--border-color)] text-[var(--text-secondary)]'
                    }`}
                  >
                    Adjustment
                  </button>
                </div>
              </div>

              <div>
                <label className="form-label">Quantity</label>
                <input
                  type="number"
                  min="1"
                  required
                  value={formData.quantity}
                  onChange={(e) => setFormData({ ...formData, quantity: parseInt(e.target.value) || 1 })}
                  className="form-input"
                />
              </div>

              <div>
                <label className="form-label">Reason / Notes</label>
                <input
                  type="text"
                  value={formData.reason}
                  onChange={(e) => setFormData({ ...formData, reason: e.target.value })}
                  className="form-input"
                  placeholder="e.g. Restocked from Apex Tech, Customer Return, Stock count correction"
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
                  Submit &amp; Save to DB
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Note Modal */}
      {editingTx && (
        <div className="modal-overlay p-4">
          <div className="modal w-full max-w-md">
            <h2 className="text-xl font-bold text-[var(--text-primary)] mb-2">Edit Transaction Note</h2>
            <p className="text-xs text-[var(--text-secondary)] mb-4">
              Updating note for <strong>{editingTx.item?.name || `Item #${editingTx.item_id}`}</strong> ({editingTx.type.toUpperCase()} {editingTx.quantity})
            </p>
            <form onSubmit={handleUpdateNote} className="space-y-4">
              <div>
                <label className="form-label">Reason / Note</label>
                <input
                  type="text"
                  className="form-input"
                  value={editReason}
                  onChange={(e) => setEditReason(e.target.value)}
                  placeholder="Enter updated reason or note..."
                />
              </div>
              <div className="modal-actions">
                <button type="button" onClick={() => setEditingTx(null)} className="btn btn-secondary">
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Save Note
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
