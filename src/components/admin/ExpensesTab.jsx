import React, { useMemo, useState } from 'react';
import { Edit3, Plus, Trash2, X } from 'lucide-react';
import { useRestaurant } from '../../context/RestaurantContext.jsx';
import { formatDateShort, formatINR } from '../../utils/format.js';

const EXPENSE_CATEGORIES = ['Ingredients', 'Utilities', 'Staff', 'Rent & Maintenance', 'Packaging', 'Other'];

function ExpenseModal({ expense, onClose }) {
  const { createExpense, updateExpense, pushToast } = useRestaurant();
  const isEdit = Boolean(expense);

  const [title, setTitle] = useState(expense?.title || '');
  const [category, setCategory] = useState(expense?.category || 'Ingredients');
  const [amount, setAmount] = useState(expense?.amount || '');
  const [date, setDate] = useState(expense?.date || new Date().toISOString().slice(0, 10));
  const [notes, setNotes] = useState(expense?.notes || '');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = { title, category, amount: Number(amount), date, notes };
      if (isEdit) {
        await updateExpense(expense.id, payload);
        pushToast('Expense updated');
      } else {
        await createExpense(payload);
        pushToast('Expense added');
      }
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-panel" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 440 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
          <h3 className="font-serif" style={{ margin: 0, fontSize: 22, color: 'var(--maroon)' }}>
            {isEdit ? 'Edit Expense' : 'Record New Expense'}
          </h3>
          <button
            type="button"
            onClick={onClose}
            style={{
              border: 'none',
              background: '#f7ead7',
              borderRadius: 999,
              width: 32,
              height: 32,
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <X size={16} />
          </button>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div>
            <label style={{ display: 'block', fontSize: 12, fontWeight: 700, marginBottom: 4 }}>Title *</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Fresh Vegetables & Paneer"
              style={{ width: '100%', padding: '10px 12px', borderRadius: 10, border: '1px solid var(--border)' }}
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
            <div>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 700, marginBottom: 4 }}>Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                style={{ width: '100%', padding: '10px', borderRadius: 10, border: '1px solid var(--border)' }}
              >
                {EXPENSE_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 700, marginBottom: 4 }}>Amount (₹) *</label>
              <input
                type="number"
                required
                min={1}
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="1500"
                style={{ width: '100%', padding: '10px 12px', borderRadius: 10, border: '1px solid var(--border)' }}
              />
            </div>
          </div>

          <div>
            <label style={{ display: 'block', fontSize: 12, fontWeight: 700, marginBottom: 4 }}>Date *</label>
            <input
              type="date"
              required
              value={date}
              onChange={(e) => setDate(e.target.value)}
              style={{ width: '100%', padding: '10px 12px', borderRadius: 10, border: '1px solid var(--border)' }}
            />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: 12, fontWeight: 700, marginBottom: 4 }}>Notes</label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Supplier or invoice ref..."
              style={{ width: '100%', padding: '10px 12px', borderRadius: 10, border: '1px solid var(--border)' }}
            />
          </div>

          <button
            type="submit"
            disabled={saving}
            style={{
              marginTop: 6,
              background: 'var(--maroon)',
              color: '#fff',
              border: 'none',
              borderRadius: 12,
              padding: '13px',
              fontWeight: 700,
              fontSize: 14.5,
            }}
          >
            {saving ? 'Saving...' : isEdit ? 'Save Changes' : 'Add Expense'}
          </button>
        </form>
      </div>
    </div>
  );
}

export function ExpensesTab() {
  const { expenses, deleteExpense, pushToast } = useRestaurant();
  const [modalExp, setModalExp] = useState(null);

  const totalAll = useMemo(() => expenses.reduce((s, e) => s + (e.amount || 0), 0), [expenses]);
  const todayYmd = new Date().toISOString().slice(0, 10);
  const totalToday = useMemo(
    () => expenses.filter((e) => e.date === todayYmd).reduce((s, e) => s + (e.amount || 0), 0),
    [expenses, todayYmd]
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
        <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap' }}>
          <div className="warm-card" style={{ padding: '12px 18px' }}>
            <div style={{ fontSize: 12, color: 'var(--ink-muted)' }}>Today&apos;s Expenses</div>
            <div style={{ fontSize: 22, fontWeight: 800, color: 'var(--maroon)' }}>{formatINR(totalToday)}</div>
          </div>
          <div className="warm-card" style={{ padding: '12px 18px' }}>
            <div style={{ fontSize: 12, color: 'var(--ink-muted)' }}>All Recorded ({expenses.length})</div>
            <div style={{ fontSize: 22, fontWeight: 800 }}>{formatINR(totalAll)}</div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setModalExp('new')}
          style={{
            background: 'var(--maroon)',
            color: '#fff',
            border: 'none',
            borderRadius: 12,
            padding: '11px 16px',
            fontWeight: 700,
            fontSize: 13.5,
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6,
          }}
        >
          <Plus size={16} /> Add Expense
        </button>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {expenses.length === 0 ? (
          <div className="warm-card" style={{ padding: 28, textAlign: 'center', color: 'var(--ink-muted)' }}>
            No expenses recorded yet.
          </div>
        ) : (
          expenses.map((exp) => (
            <div
              key={exp.id}
              className="warm-card"
              style={{
                padding: '14px 16px',
                display: 'flex',
                flexWrap: 'wrap',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: 10,
              }}
            >
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                  <span style={{ fontWeight: 700, fontSize: 15.5 }}>{exp.title}</span>
                  <span
                    style={{
                      fontSize: 11,
                      fontWeight: 700,
                      padding: '2px 9px',
                      borderRadius: 999,
                      background: '#f7ead7',
                      color: 'var(--maroon)',
                    }}
                  >
                    {exp.category}
                  </span>
                </div>
                <div style={{ fontSize: 12.5, color: 'var(--ink-muted)', marginTop: 3 }}>
                  {formatDateShort(exp.date)} {exp.notes ? `· ${exp.notes}` : ''}
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <span style={{ fontSize: 18, fontWeight: 800, color: '#b82924' }}>{formatINR(exp.amount)}</span>
                <button
                  type="button"
                  onClick={() => setModalExp(exp)}
                  style={{
                    border: '1px solid var(--border)',
                    background: '#fff',
                    borderRadius: 8,
                    padding: '6px 9px',
                    display: 'inline-flex',
                    alignItems: 'center',
                  }}
                >
                  <Edit3 size={13} />
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    await deleteExpense(exp.id);
                    pushToast('Deleted expense entry');
                  }}
                  style={{
                    border: 'none',
                    background: '#fdeceb',
                    color: '#b82924',
                    borderRadius: 8,
                    padding: '6px 9px',
                    display: 'inline-flex',
                    alignItems: 'center',
                  }}
                >
                  <Trash2 size={13} />
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {modalExp && (
        <ExpenseModal
          expense={modalExp === 'new' ? null : modalExp}
          onClose={() => setModalExp(null)}
        />
      )}
    </div>
  );
}
