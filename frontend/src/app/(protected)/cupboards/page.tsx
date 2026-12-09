'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import api from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import {
  HiOutlinePlus,
  HiOutlinePencil,
  HiOutlineTrash,
  HiOutlineCube,
  HiOutlineViewGrid,
  HiOutlineMap,
  HiOutlineLocationMarker,
  HiArrowRight,
} from 'react-icons/hi';
import toast from 'react-hot-toast';

interface SlotItem {
  id: number;
  name: string;
  code: string;
  quantity: number;
  status: string;
}

interface PlaceSlot {
  id: number;
  name: string;
  description: string | null;
  items?: SlotItem[];
}

interface Cupboard {
  id: number;
  name: string;
  description: string | null;
  places_count: number;
  places?: PlaceSlot[];
}

export default function CupboardsPage() {
  const [cupboards, setCupboards] = useState<Cupboard[]>([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState<'map' | 'cards'>('map');
  const [selectedSlot, setSelectedSlot] = useState<{ cupboardName: string; place: PlaceSlot } | null>(null);
  const { isAdmin } = useAuth();

  // Modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [formData, setFormData] = useState({ name: '', description: '' });

  useEffect(() => {
    fetchCupboards();
  }, []);

  const fetchCupboards = async () => {
    try {
      const res = await api.get('/cupboards');
      setCupboards(res.data);
    } catch {
      toast.error('Failed to load cupboards');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingId) {
        await api.put(`/cupboards/${editingId}`, formData);
        toast.success('Cupboard updated');
      } else {
        await api.post('/cupboards', formData);
        toast.success('Cupboard created');
      }
      setIsModalOpen(false);
      fetchCupboards();
    } catch {
      toast.error('Error saving cupboard');
    }
  };

  const openEdit = (c: Cupboard) => {
    setEditingId(c.id);
    setFormData({ name: c.name, description: c.description || '' });
    setIsModalOpen(true);
  };

  const openCreate = () => {
    setEditingId(null);
    setFormData({ name: '', description: '' });
    setIsModalOpen(true);
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Are you sure? This deletes all places and items inside it!')) return;
    try {
      await api.delete(`/cupboards/${id}`);
      toast.success('Cupboard deleted');
      fetchCupboards();
    } catch {
      toast.error('Failed to delete');
    }
  };

  const getSlotHealth = (items: SlotItem[] = []) => {
    if (items.length === 0) {
      return {
        label: 'Empty Slot',
        border: 'border-slate-300 dark:border-slate-700 border-dashed',
        bg: 'bg-slate-50/80 dark:bg-slate-900/30',
        dot: 'bg-slate-400',
      };
    }
    const hasOutOrDamaged = items.some((i) => i.quantity === 0 || i.status === 'damaged' || i.status === 'missing');
    const hasLow = items.some((i) => i.quantity > 0 && i.quantity <= 5);
    if (hasOutOrDamaged) {
      return {
        label: 'Attention Needed',
        border: 'border-red-500/40',
        bg: 'bg-red-500/5',
        dot: 'bg-red-500',
      };
    }
    if (hasLow) {
      return {
        label: 'Low Stock Inside',
        border: 'border-amber-500/40',
        bg: 'bg-amber-500/5',
        dot: 'bg-amber-500',
      };
    }
    return {
      label: 'Healthy Stock',
      border: 'border-emerald-500/35',
      bg: 'bg-emerald-500/5',
      dot: 'bg-emerald-500',
    };
  };

  const getItemChipClass = (item: SlotItem) => {
    if (item.quantity === 0 || item.status === 'damaged' || item.status === 'missing') {
      return 'bg-red-500/15 text-red-700 dark:text-red-300 border-red-500/30';
    }
    if (item.quantity <= 5) {
      return 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30';
    }
    return 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30';
  };

  return (
    <div className="space-y-6">
      <div className="page-header !mb-0 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2>Warehouse &amp; Cupboards</h2>
          <p>Visual storage slot map and cupboard capacity overview</p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* View Mode Toggle */}
          <div className="inline-flex rounded-xl p-1 bg-slate-100 dark:bg-slate-800/80 border border-[var(--border-color)]">
            <button
              type="button"
              onClick={() => setViewMode('map')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                viewMode === 'map'
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <HiOutlineMap className="w-4 h-4" /> Slot Map
            </button>
            <button
              type="button"
              onClick={() => setViewMode('cards')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                viewMode === 'cards'
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <HiOutlineViewGrid className="w-4 h-4" /> Card Grid
            </button>
          </div>

          {isAdmin && (
            <button onClick={openCreate} className="btn btn-primary btn-sm">
              <HiOutlinePlus /> Add Cupboard
            </button>
          )}
        </div>
      </div>

      {/* Legend Bar in Map View */}
      {viewMode === 'map' && !loading && cupboards.length > 0 && (
        <div className="glass-card px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex flex-wrap items-center gap-4">
            <span className="font-semibold text-[var(--text-primary)]">Slot Health Legend:</span>
            <span className="flex items-center gap-1.5 text-[var(--text-secondary)]">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" /> Healthy (&gt; 5 units)
            </span>
            <span className="flex items-center gap-1.5 text-[var(--text-secondary)]">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-500" /> Low Stock (1–5 units)
            </span>
            <span className="flex items-center gap-1.5 text-[var(--text-secondary)]">
              <span className="w-2.5 h-2.5 rounded-full bg-red-500" /> Empty / Damaged
            </span>
            <span className="flex items-center gap-1.5 text-[var(--text-secondary)]">
              <span className="w-2.5 h-2.5 rounded-full bg-slate-400" /> Unassigned Shelf
            </span>
          </div>
          <span className="text-[var(--text-secondary)]">Click any shelf slot to inspect items</span>
        </div>
      )}

      {loading ? (
        <div className="loading-container"><div className="spinner"></div></div>
      ) : cupboards.length === 0 ? (
        <div className="glass-card empty-state">
          <HiOutlineCube className="mx-auto" />
          <h3>No Cupboards Found</h3>
          <p>Add a cupboard to start organizing your inventory.</p>
        </div>
      ) : viewMode === 'map' ? (
        /* Visual Warehouse Slot Map */
        <div className="space-y-6">
          {cupboards.map((c) => {
            const places = c.places || [];
            const totalUnits = places.reduce(
              (sum, p) => sum + (p.items?.reduce((s, i) => s + (i.quantity || 0), 0) || 0),
              0
            );
            const totalSkus = places.reduce((sum, p) => sum + (p.items?.length || 0), 0);

            return (
              <div key={c.id} className="glass-card dash-fade-up p-6 space-y-5">
                {/* Cupboard Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[var(--border-color)]">
                  <div className="flex items-center gap-3.5">
                    <div className="w-12 h-12 rounded-xl bg-indigo-500/10 flex items-center justify-center text-indigo-500 text-2xl shrink-0">
                      <HiOutlineCube />
                    </div>
                    <div>
                      <h3 className="text-lg font-bold text-[var(--text-primary)]">{c.name}</h3>
                      <p className="text-xs text-[var(--text-secondary)]">
                        {c.description || 'Warehouse storage unit'} • {places.length} shelf slot(s) • {totalSkus} SKU(s) • {totalUnits} total units
                      </p>
                    </div>
                  </div>

                  {isAdmin && (
                    <div className="flex items-center gap-2">
                      <button onClick={() => openEdit(c)} className="btn btn-secondary btn-sm p-2" title="Edit Cupboard">
                        <HiOutlinePencil />
                      </button>
                      <button onClick={() => handleDelete(c.id)} className="btn btn-danger btn-sm p-2" title="Delete Cupboard">
                        <HiOutlineTrash />
                      </button>
                    </div>
                  )}
                </div>

                {/* Shelf / Rack Slot Grid */}
                {places.length > 0 ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {places.map((place) => {
                      const slotItems = place.items || [];
                      const health = getSlotHealth(slotItems);
                      const slotUnits = slotItems.reduce((sum, i) => sum + (i.quantity || 0), 0);

                      return (
                        <button
                          key={place.id}
                          type="button"
                          onClick={() => setSelectedSlot({ cupboardName: c.name, place })}
                          className={`text-left rounded-2xl border p-4 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md ${health.border} ${health.bg}`}
                        >
                          <div className="flex items-center justify-between gap-2 mb-3">
                            <div className="flex items-center gap-2 min-w-0">
                              <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${health.dot}`} />
                              <span className="font-bold text-sm text-[var(--text-primary)] truncate">
                                {place.name}
                              </span>
                            </div>
                            <span className="text-[11px] font-semibold text-[var(--text-secondary)] shrink-0">
                              {slotUnits} units
                            </span>
                          </div>

                          {slotItems.length > 0 ? (
                            <div className="flex flex-wrap gap-1.5">
                              {slotItems.slice(0, 6).map((item) => (
                                <span
                                  key={item.id}
                                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[11px] font-medium ${getItemChipClass(item)}`}
                                >
                                  <span className="truncate max-w-[110px]">{item.name}</span>
                                  <span className="font-bold">×{item.quantity}</span>
                                </span>
                              ))}
                              {slotItems.length > 6 && (
                                <span className="px-2 py-0.5 rounded-md text-[11px] font-semibold text-[var(--text-secondary)] bg-slate-500/10">
                                  +{slotItems.length - 6} more
                                </span>
                              )}
                            </div>
                          ) : (
                            <p className="text-xs text-[var(--text-secondary)] italic">No items stored in this slot</p>
                          )}
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <div className="p-4 rounded-xl border border-dashed border-[var(--border-color)] text-center text-xs text-[var(--text-secondary)]">
                    No shelves/places created inside this cupboard yet.{' '}
                    <Link href="/places" className="text-emerald-600 dark:text-emerald-400 font-semibold hover:underline">
                      Add Storage Place →
                    </Link>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        /* Classic Card Grid */
        <div className="grid-3">
          {cupboards.map((c) => (
            <div key={c.id} className="glass-card relative group" style={{ padding: '24px' }}>
              <div className="flex items-start justify-between mb-4">
                <div className="w-12 h-12 rounded-xl bg-indigo-500/10 flex items-center justify-center text-indigo-400 text-2xl">
                  <HiOutlineCube />
                </div>
                {isAdmin && (
                  <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button onClick={() => openEdit(c)} className="btn btn-secondary btn-sm p-2"><HiOutlinePencil /></button>
                    <button onClick={() => handleDelete(c.id)} className="btn btn-danger btn-sm p-2"><HiOutlineTrash /></button>
                  </div>
                )}
              </div>
              <h3 className="text-lg font-bold text-[var(--text-primary)] mb-1">{c.name}</h3>
              <p className="text-sm text-[var(--text-secondary)] mb-4 h-10 overflow-hidden">{c.description || 'No description provided.'}</p>

              <div className="pt-4 border-t border-[var(--border-color)] flex justify-between items-center text-sm">
                <span className="text-[var(--text-secondary)]">Storage Places:</span>
                <span className="badge admin">{c.places_count}</span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Slot Inspector Modal */}
      {selectedSlot && (
        <div className="modal-overlay p-4">
          <div className="modal">
            <div className="modal-title">
              <div className="flex items-center gap-2">
                <HiOutlineLocationMarker className="text-emerald-500" />
                <span>{selectedSlot.cupboardName} → {selectedSlot.place.name}</span>
              </div>
              <button
                onClick={() => setSelectedSlot(null)}
                className="text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              >
                ✕
              </button>
            </div>

            {selectedSlot.place.description && (
              <p className="text-xs text-[var(--text-secondary)] mb-4">{selectedSlot.place.description}</p>
            )}

            {selectedSlot.place.items && selectedSlot.place.items.length > 0 ? (
              <div className="table-container border border-[var(--border-color)] rounded-xl overflow-hidden">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Item</th>
                      <th>Code</th>
                      <th className="text-right">Qty</th>
                      <th className="text-right">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {selectedSlot.place.items.map((item) => (
                      <tr key={item.id}>
                        <td className="font-semibold text-[var(--text-primary)]">{item.name}</td>
                        <td className="font-mono text-xs text-[var(--text-secondary)]">{item.code}</td>
                        <td className="text-right font-bold">{item.quantity}</td>
                        <td className="text-right">
                          <span className={`badge ${item.quantity <= 5 && item.quantity > 0 ? 'borrowed' : item.status}`}>
                            {item.status.replace('-', ' ')}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="p-6 text-center text-sm text-[var(--text-secondary)]">
                This shelf slot is currently empty.
              </div>
            )}

            <div className="modal-actions">
              <Link href="/items" className="btn btn-primary btn-sm">
                Manage in Items <HiArrowRight className="w-4 h-4" />
              </Link>
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => setSelectedSlot(null)}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Create / Edit Cupboard Modal */}
      {isModalOpen && (
        <div className="modal-overlay p-4">
          <div className="modal">
            <div className="modal-title">
              {editingId ? 'Edit Cupboard' : 'New Cupboard'}
              <button onClick={() => setIsModalOpen(false)} className="text-[var(--text-secondary)] hover:text-[var(--text-primary)]">✕</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label className="form-label">Cupboard Name</label>
                <input
                  type="text"
                  className="form-input"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Description (Optional)</label>
                <textarea
                  className="form-textarea"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                ></textarea>
              </div>
              <div className="modal-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setIsModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Save Cupboard</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
