import React, { useState, useEffect } from 'react';
import { api } from '../utils/api';

// HistoryView displays past screening and interview kit records
export default function HistoryView() {
  // Show cached localStorage items immediately while fetching from backend
  const [historyList, setHistoryList] = useState(() => {
    try {
      const saved = localStorage.getItem('smarthr_history');
      const parsed = saved ? JSON.parse(saved) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });
  const [selectedItem, setSelectedItem] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [dateFilter, setDateFilter] = useState('');

  // Sync history from backend API on mount
  useEffect(() => {
    let mounted = true;
    async function loadHistory() {
      const items = await api.history.getAll();
      if (mounted) {
        setHistoryList(items);
      }
    }
    loadHistory();
    return () => { mounted = false; };
  }, []);

  // Filter history rows by job title and date
  const filteredHistory = historyList.filter((item) => {
    const query = searchQuery.trim().toLowerCase();
    const matchesSearch =
      !query ||
      (item.jobTitle || '').toLowerCase().includes(query) ||
      (item.details || '').toLowerCase().includes(query);
    const matchesDate = !dateFilter || item.date === dateFilter;
    return matchesSearch && matchesDate;
  });

  // Remove one history row safely even when filtered
  const handleDeleteItem = async (targetItem) => {
    const updated = historyList.filter((item) => item !== targetItem);
    setHistoryList(updated);
    localStorage.setItem('smarthr_history', JSON.stringify(updated));
    if (selectedItem === targetItem) {
      setSelectedItem(null);
    }
    if (targetItem?.id) {
      await api.history.delete(targetItem.id);
    }
  };

  // Clear all saved history items
  const handleClearAll = async () => {
    setHistoryList([]);
    setSelectedItem(null);
    await api.history.clear();
  };

  // Page and card dark theme styles
  const pageStyle = {
    backgroundColor: '#0b1120',
    minHeight: '100%',
    padding: '24px',
    color: '#cbd5e1',
  };

  const cardStyle = {
    backgroundColor: '#111a2e',
    borderRadius: '10px',
    padding: '20px',
    border: '1px solid #1e293b',
  };

  const tableStyle = {
    width: '100%',
    borderCollapse: 'collapse',
    marginTop: '12px',
  };

  const thStyle = {
    textAlign: 'left',
    padding: '12px',
    borderBottom: '1px solid #1e293b',
    color: '#94a3b8',
    fontSize: '13px',
    fontWeight: 600,
  };

  const tdStyle = {
    padding: '12px',
    borderBottom: '1px solid #1e293b',
    color: '#e2e8f0',
    fontSize: '14px',
  };

  const viewButtonStyle = {
    backgroundColor: '#2563eb',
    color: '#ffffff',
    border: 'none',
    borderRadius: '6px',
    padding: '6px 12px',
    cursor: 'pointer',
    fontSize: '13px',
  };

  const deleteButtonStyle = {
    backgroundColor: '#0b1120',
    color: '#f87171',
    border: '1px solid rgba(248, 113, 113, 0.35)',
    borderRadius: '6px',
    padding: '6px 12px',
    cursor: 'pointer',
    fontSize: '13px',
  };

  const filterInputStyle = {
    backgroundColor: '#0b1120',
    color: '#ffffff',
    border: '1px solid #334155',
    borderRadius: '8px',
    padding: '8px 12px',
    fontSize: '13px',
    outline: 'none',
  };

  return (
    <div style={pageStyle}>
      {/* Page title, subtitle, and Clear All button */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', gap: '12px', flexWrap: 'wrap' }}>
        <div>
          <h1 style={{ color: '#ffffff', fontSize: '24px', margin: '0 0 6px 0' }}>
            History
          </h1>
          <p style={{ color: '#94a3b8', fontSize: '14px', margin: 0 }}>
            View your past analyses, rankings and interview questions
          </p>
        </div>
        {historyList.length > 0 && (
          <button type="button" style={deleteButtonStyle} onClick={handleClearAll}>
            Clear All
          </button>
        )}
      </div>

      {/* Main history card */}
      <div style={cardStyle}>
        {/* Search and date filters */}
        {historyList.length > 0 && (
          <div style={{ display: 'flex', gap: '10px', marginBottom: '14px', flexWrap: 'wrap', alignItems: 'center' }}>
            <input
              type="text"
              placeholder="Search by job title..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{ ...filterInputStyle, flex: '1 1 220px' }}
            />
            <input
              type="date"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              style={filterInputStyle}
            />
            {(searchQuery || dateFilter) && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setDateFilter('');
                }}
                style={{
                  ...filterInputStyle,
                  cursor: 'pointer',
                  color: '#cbd5e1',
                }}
              >
                Reset
              </button>
            )}
          </div>
        )}

        {historyList.length === 0 ? (
          <p style={{ color: '#cbd5e1', margin: 0 }}>No history yet.</p>
        ) : filteredHistory.length === 0 ? (
          <p style={{ color: '#cbd5e1', margin: 0 }}>No matching history found.</p>
        ) : (
          <table style={tableStyle}>
            <thead>
              <tr>
                <th style={thStyle}>Date</th>
                <th style={thStyle}>Job Title</th>
                <th style={thStyle}>Files</th>
                <th style={thStyle}>Action</th>
              </tr>
            </thead>
            <tbody>
              {filteredHistory.map((item, index) => (
                <tr key={item.id || index}>
                  <td style={tdStyle}>{item.date || '-'}</td>
                  <td style={tdStyle}>{item.jobTitle || '-'}</td>
                  <td style={tdStyle}>{item.files ?? 0}</td>
                  <td style={tdStyle}>
                    <div style={{ display: 'flex', gap: '8px' }}>
                      <button
                        type="button"
                        style={viewButtonStyle}
                        onClick={() =>
                          setSelectedItem(selectedItem === item ? null : item)
                        }
                      >
                        View
                      </button>
                      <button
                        type="button"
                        style={deleteButtonStyle}
                        onClick={() => handleDeleteItem(item)}
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Details box shown below the table when a row is selected */}
      {selectedItem && (
        <div style={{ ...cardStyle, marginTop: '16px' }}>
          <h3 style={{ color: '#ffffff', margin: '0 0 10px 0', fontSize: '16px' }}>
            Saved Details
          </h3>
          <p style={{ margin: '4px 0', color: '#cbd5e1' }}>
            <strong style={{ color: '#ffffff' }}>Date:</strong> {selectedItem.date || '-'}
          </p>
          <p style={{ margin: '4px 0', color: '#cbd5e1' }}>
            <strong style={{ color: '#ffffff' }}>Job Title:</strong> {selectedItem.jobTitle || '-'}
          </p>
          <p style={{ margin: '4px 0', color: '#cbd5e1' }}>
            <strong style={{ color: '#ffffff' }}>Files:</strong> {selectedItem.files ?? 0}
          </p>
          {selectedItem.details && (
            <p style={{ margin: '8px 0 0 0', color: '#cbd5e1' }}>
              <strong style={{ color: '#ffffff' }}>Summary:</strong> {selectedItem.details}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
