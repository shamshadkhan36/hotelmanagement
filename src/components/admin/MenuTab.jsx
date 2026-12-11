import React, { useMemo, useState } from 'react';
import { Edit3, Plus, Search, Trash2, X } from 'lucide-react';
import { useRestaurant } from '../../context/RestaurantContext.jsx';
import { formatINR } from '../../utils/format.js';

const CATEGORIES = ['Starters', 'Main Course', 'Breads & Rice', 'Beverages', 'Desserts'];

function DishFormModal({ dish, onClose }) {
  const { createMenuItem, updateMenuItem, pushToast } = useRestaurant();
  const isEdit = Boolean(dish);

  const [name, setName] = useState(dish?.name || '');
  const [description, setDescription] = useState(dish?.description || '');
  const [category, setCategory] = useState(dish?.category || 'Main Course');
  const [course, setCourse] = useState(dish?.course || 'main');
  const [price, setPrice] = useState(dish?.price || 250);
  const [isVeg, setIsVeg] = useState(dish?.isVeg ?? true);
  const [popular, setPopular] = useState(dish?.popular ?? false);
  const [available, setAvailable] = useState(dish?.available ?? true);
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        name,
        description,
        category,
        course,
        price: Number(price),
        isVeg,
        popular,
        available,
      };
      if (isEdit) {
        await updateMenuItem(dish.id, payload);
        pushToast(`Updated "${name}"`);
      } else {
        await createMenuItem(payload);
        pushToast(`Added "${name}" to menu`);
      }
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-panel" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 480 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
          <h3 className="font-serif" style={{ margin: 0, fontSize: 22, color: 'var(--maroon)' }}>
            {isEdit ? 'Edit Menu Dish' : 'Add New Dish'}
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
            <label style={{ display: 'block', fontSize: 12, fontWeight: 700, marginBottom: 4 }}>Dish Name *</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Chicken Tikka Masala"
              style={{ width: '100%', padding: '10px 12px', borderRadius: 10, border: '1px solid var(--border)' }}
            />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: 12, fontWeight: 700, marginBottom: 4 }}>Description</label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Short appetising description..."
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
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 700, marginBottom: 4 }}>
                Kitchen Course (KDS)
              </label>
              <select
                value={course}
                onChange={(e) => setCourse(e.target.value)}
                style={{ width: '100%', padding: '10px', borderRadius: 10, border: '1px solid var(--border)' }}
              >
                <option value="starters">1. Starters</option>
                <option value="main">2. Main Course</option>
                <option value="beverages">3. Beverages &amp; Desserts</option>
              </select>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, alignItems: 'center' }}>
            <div>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 700, marginBottom: 4 }}>Price (₹) *</label>
              <input
                type="number"
                required
                min={1}
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                style={{ width: '100%', padding: '10px 12px', borderRadius: 10, border: '1px solid var(--border)' }}
              />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 700, marginBottom: 4 }}>Dietary Type</label>
              <select
                value={isVeg ? 'veg' : 'nonveg'}
                onChange={(e) => setIsVeg(e.target.value === 'veg')}
                style={{ width: '100%', padding: '10px', borderRadius: 10, border: '1px solid var(--border)' }}
              >
                <option value="veg">Veg</option>
                <option value="nonveg">Non-Veg</option>
              </select>
            </div>
          </div>

          <div style={{ display: 'flex', gap: 18, paddingTop: 4 }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, fontWeight: 600 }}>
              <input type="checkbox" checked={available} onChange={(e) => setAvailable(e.target.checked)} />
              In Stock (Available)
            </label>
            <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, fontWeight: 600 }}>
              <input type="checkbox" checked={popular} onChange={(e) => setPopular(e.target.checked)} />
              Mark Bestseller
            </label>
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
            {saving ? 'Saving...' : isEdit ? 'Update Dish' : 'Add Dish to Menu'}
          </button>
        </form>
      </div>
    </div>
  );
}

export function MenuTab() {
  const { menu, updateMenuItem, deleteMenuItem, pushToast } = useRestaurant();
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [modalDish, setModalDish] = useState(null); // null | 'new' | dishObj

  const filtered = useMemo(() => {
    return menu.filter((m) => {
      if (category !== 'All' && m.category !== category) return false;
      if (search.trim()) {
        return m.name.toLowerCase().includes(search.toLowerCase());
      }
      return true;
    });
  }, [menu, category, search]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          {['All', ...CATEGORIES].map((cat) => {
            const active = category === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                style={{
                  padding: '8px 13px',
                  borderRadius: 999,
                  border: active ? '1px solid var(--maroon)' : '1px solid var(--border)',
                  background: active ? 'var(--maroon)' : '#fff',
                  color: active ? '#fff' : 'var(--ink)',
                  fontSize: 12.5,
                  fontWeight: 700,
                }}
              >
                {cat}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => setModalDish('new')}
          style={{
            background: 'var(--maroon)',
            color: '#fff',
            border: 'none',
            borderRadius: 12,
            padding: '10px 16px',
            fontWeight: 700,
            fontSize: 13.5,
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6,
          }}
        >
          <Plus size={16} /> Add Dish
        </button>
      </div>

      <div style={{ position: 'relative' }}>
        <Search
          size={16}
          color="var(--ink-muted)"
          style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)' }}
        />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search menu dishes..."
          style={{
            width: '100%',
            padding: '11px 14px 11px 40px',
            borderRadius: 14,
            border: '1px solid var(--border)',
            background: '#fff',
            fontSize: 13.5,
          }}
        />
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
          gap: 12,
        }}
      >
        {filtered.map((item) => (
          <div key={item.id} className="warm-card" style={{ padding: 15, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 10 }}>
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span className={`food-mark ${item.isVeg ? 'veg' : 'nonveg'}`} />
                  <span style={{ fontWeight: 700, fontSize: 15.5 }}>{item.name}</span>
                </div>
                <span style={{ fontWeight: 800, fontSize: 15, color: 'var(--maroon)' }}>
                  {formatINR(item.price)}
                </span>
              </div>
              <p style={{ margin: '6px 0 8px', fontSize: 12.5, color: 'var(--ink-muted)', lineHeight: 1.45 }}>
                {item.description}
              </p>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                <span style={{ fontSize: 11, background: '#f7ead7', padding: '2px 8px', borderRadius: 999, fontWeight: 600 }}>
                  {item.category}
                </span>
                <span style={{ fontSize: 11, background: '#f3ebe2', padding: '2px 8px', borderRadius: 999, color: 'var(--ink-muted)' }}>
                  KDS: {item.course}
                </span>
              </div>
            </div>

            <div
              style={{
                borderTop: '1px solid var(--border)',
                paddingTop: 10,
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}
            >
              <button
                type="button"
                onClick={async () => {
                  await updateMenuItem(item.id, { available: !item.available });
                  pushToast(`${item.name} marked ${!item.available ? 'In Stock' : 'Sold Out'}`);
                }}
                style={{
                  border: 'none',
                  borderRadius: 999,
                  padding: '5px 11px',
                  fontSize: 12,
                  fontWeight: 700,
                  background: item.available ? '#e3f7ed' : '#fdeceb',
                  color: item.available ? '#1b7b4c' : '#b82924',
                }}
              >
                {item.available ? '● In Stock' : '○ Sold Out'}
              </button>

              <div style={{ display: 'flex', gap: 6 }}>
                <button
                  type="button"
                  onClick={() => setModalDish(item)}
                  aria-label={`Edit ${item.name}`}
                  style={{
                    border: '1px solid var(--border)',
                    background: '#fff',
                    borderRadius: 8,
                    padding: '6px 9px',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 4,
                    fontSize: 12,
                    fontWeight: 600,
                  }}
                >
                  <Edit3 size={13} /> Edit
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    await deleteMenuItem(item.id);
                    pushToast(`Removed "${item.name}"`);
                  }}
                  aria-label={`Delete ${item.name}`}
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
          </div>
        ))}
      </div>

      {modalDish && (
        <DishFormModal
          dish={modalDish === 'new' ? null : modalDish}
          onClose={() => setModalDish(null)}
        />
      )}
    </div>
  );
}
