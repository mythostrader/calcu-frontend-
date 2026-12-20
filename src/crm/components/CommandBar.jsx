import React, { useState, useEffect, useMemo } from 'react';
import { 
  Search, Users, DollarSign, CheckSquare, FileText, 
  Settings, ArrowRight, Zap, Building, Phone
} from 'lucide-react';

export default function CommandBar({
  isOpen,
  onClose,
  leads = [],
  deals = [],
  contacts = [],
  tasks = [],
  quotes = [],
  onSelectLead,
  onNavigateTab
}) {
  const [query, setQuery] = useState('');

  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        if (isOpen) onClose();
        else {
          setQuery('');
        }
      }
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const searchResults = useMemo(() => {
    if (!query.trim()) return [];
    const q = query.toLowerCase();

    const matchedLeads = leads
      .filter(l => (l.name || '').toLowerCase().includes(q) || (l.phone || '').includes(q) || (l.company || '').toLowerCase().includes(q))
      .slice(0, 4)
      .map(l => ({ type: 'lead', title: l.name, sub: `${l.phone || ''} • ${l.company || ''} • ${l.category || 'Lead'}`, raw: l }));

    const matchedDeals = deals
      .filter(d => (d.title || '').toLowerCase().includes(q) || (d.company || '').toLowerCase().includes(q))
      .slice(0, 4)
      .map(d => ({ type: 'deal', title: d.title, sub: `₹${d.value?.toLocaleString('en-IN') || 0} • ${d.company} (${d.stage})`, raw: d }));

    const matchedContacts = contacts
      .filter(c => (c.name || '').toLowerCase().includes(q) || (c.company || '').toLowerCase().includes(q))
      .slice(0, 4)
      .map(c => ({ type: 'contact', title: c.name, sub: `${c.position || ''} @ ${c.company || ''}`, raw: c }));

    const matchedTasks = tasks
      .filter(t => (t.title || '').toLowerCase().includes(q) || (t.relatedTo || '').toLowerCase().includes(q))
      .slice(0, 4)
      .map(t => ({ type: 'task', title: t.title, sub: `Due: ${t.dueDate || 'N/A'} • ${t.priority} priority`, raw: t }));

    const matchedQuotes = quotes
      .filter(qt => (qt.quoteNumber || '').toLowerCase().includes(q) || (qt.clientCompany || '').toLowerCase().includes(q))
      .slice(0, 4)
      .map(qt => ({ type: 'quote', title: qt.quoteNumber, sub: `${qt.clientCompany} • ₹${qt.grandTotal?.toLocaleString('en-IN') || 0}`, raw: qt }));

    return [...matchedLeads, ...matchedDeals, ...matchedContacts, ...matchedTasks, ...matchedQuotes];
  }, [query, leads, deals, contacts, tasks, quotes]);

  if (!isOpen) return null;

  const handleSelect = (item) => {
    if (item.type === 'lead') {
      onSelectLead(item.raw.id);
      onNavigateTab('lead-details');
    } else if (item.type === 'deal') {
      onNavigateTab('deals');
    } else if (item.type === 'contact') {
      onNavigateTab('contacts');
    } else if (item.type === 'task') {
      onNavigateTab('tasks');
    } else if (item.type === 'quote') {
      onNavigateTab('quotations');
    }
    onClose();
  };

  const getItemIcon = (type) => {
    switch (type) {
      case 'lead': return <Users size={16} style={{ color: '#60a5fa' }} />;
      case 'deal': return <DollarSign size={16} style={{ color: '#34d399' }} />;
      case 'contact': return <Building size={16} style={{ color: '#c084fc' }} />;
      case 'task': return <CheckSquare size={16} style={{ color: '#fbbf24' }} />;
      case 'quote': return <FileText size={16} style={{ color: '#f472b6' }} />;
      default: return <Search size={16} />;
    }
  };

  return (
    <div 
      className="modal-overlay" 
      onClick={onClose}
      style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.75)', backdropFilter: 'blur(10px)', zIndex: 2000, display: 'flex', alignItems: 'flex-start', justifyContent: 'center', paddingTop: '15vh' }}
    >
      <div 
        onClick={(e) => e.stopPropagation()}
        style={{ background: '#0b1329', border: '1px solid var(--border-focus)', borderRadius: '20px', width: '100%', maxWidth: '640px', boxShadow: '0 25px 60px -15px rgba(0, 0, 0, 0.9)', overflow: 'hidden' }}
      >
        {/* Search Bar Input */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '1.25rem 1.5rem', borderBottom: '1px solid var(--border)' }}>
          <Search size={22} style={{ color: 'var(--primary)' }} />
          <input 
            type="text"
            autoFocus
            placeholder="Type a command or search leads, deals, contacts, tasks, quotes..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            style={{ width: '100%', background: 'transparent', border: 'none', outline: 'none', color: '#fff', fontSize: '1.1rem' }}
          />
          <kbd style={{ background: 'rgba(255,255,255,0.08)', padding: '3px 8px', borderRadius: '6px', fontSize: '0.75rem', color: '#94a3b8' }}>ESC</kbd>
        </div>

        {/* Results / Navigation Suggestions */}
        <div style={{ maxHeight: '420px', overflowY: 'auto', padding: '0.75rem' }}>
          {query.trim() === '' ? (
            <div>
              <div style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: '#64748b', fontWeight: 700, padding: '0.5rem 0.75rem' }}>
                Quick Navigation
              </div>
              <div 
                onClick={() => { onNavigateTab('leads'); onClose(); }}
                style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '0.75rem', borderRadius: '10px', cursor: 'pointer', color: '#cbd5e1' }}
                onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(255,255,255,0.05)'}
                onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
              >
                <Users size={18} style={{ color: '#60a5fa' }} />
                <span>Jump to <strong>Leads Management</strong></span>
              </div>
              <div 
                onClick={() => { onNavigateTab('deals'); onClose(); }}
                style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '0.75rem', borderRadius: '10px', cursor: 'pointer', color: '#cbd5e1' }}
                onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(255,255,255,0.05)'}
                onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
              >
                <DollarSign size={18} style={{ color: '#34d399' }} />
                <span>Jump to <strong>Deals & Sales Pipeline</strong></span>
              </div>
              <div 
                onClick={() => { onNavigateTab('contacts'); onClose(); }}
                style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '0.75rem', borderRadius: '10px', cursor: 'pointer', color: '#cbd5e1' }}
                onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(255,255,255,0.05)'}
                onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
              >
                <Building size={18} style={{ color: '#c084fc' }} />
                <span>Jump to <strong>Contacts & Accounts</strong></span>
              </div>
              <div 
                onClick={() => { onNavigateTab('tasks'); onClose(); }}
                style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '0.75rem', borderRadius: '10px', cursor: 'pointer', color: '#cbd5e1' }}
                onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(255,255,255,0.05)'}
                onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
              >
                <CheckSquare size={18} style={{ color: '#fbbf24' }} />
                <span>Jump to <strong>Tasks & Activity Calendar</strong></span>
              </div>
              <div 
                onClick={() => { onNavigateTab('quotations'); onClose(); }}
                style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '0.75rem', borderRadius: '10px', cursor: 'pointer', color: '#cbd5e1' }}
                onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(255,255,255,0.05)'}
                onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
              >
                <FileText size={18} style={{ color: '#f472b6' }} />
                <span>Jump to <strong>Quotations & Invoicing</strong></span>
              </div>
            </div>
          ) : searchResults.length === 0 ? (
            <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)' }}>
              No matches found for "{query}"
            </div>
          ) : (
            searchResults.map((item, idx) => (
              <div 
                key={idx}
                onClick={() => handleSelect(item)}
                style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0.75rem 1rem', borderRadius: '10px', cursor: 'pointer', transition: 'background 0.15s' }}
                onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(255,255,255,0.06)'}
                onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <div style={{ background: 'rgba(255,255,255,0.05)', padding: '6px', borderRadius: '8px' }}>
                    {getItemIcon(item.type)}
                  </div>
                  <div>
                    <div style={{ color: '#fff', fontWeight: 600, fontSize: '0.95rem' }}>{item.title}</div>
                    <div style={{ color: 'var(--text-muted)', fontSize: '0.78rem' }}>{item.sub}</div>
                  </div>
                </div>
                <ArrowRight size={16} style={{ color: 'var(--text-muted)' }} />
              </div>
            ))
          )}
        </div>

        {/* Footer info */}
        <div style={{ padding: '0.75rem 1.5rem', background: 'rgba(15, 23, 42, 0.9)', borderTop: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', color: '#64748b' }}>
          <span>Search CRM records instantly</span>
          <span>Press <strong>Cmd+K</strong> or <strong>Ctrl+K</strong> to toggle</span>
        </div>
      </div>
    </div>
  );
}
