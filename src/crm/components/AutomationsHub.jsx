import React, { useState } from 'react';
import { 
  Zap, Plus, CheckCircle, Clock, Play, Trash2, 
  Settings, AlertCircle, ArrowRight, Activity, ShieldCheck, ToggleLeft, ToggleRight
} from 'lucide-react';

export default function AutomationsHub({
  automations = [],
  onToggleAutomation,
  onRunAutomation,
  onSaveAutomation,
  onDeleteAutomation,
  isModalOpen,
  setIsModalOpen
}) {
  const [editingAuto, setEditingAuto] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    trigger: 'lead_score_high',
    action: 'create_urgent_task',
    isActive: true
  });

  const openNewModal = () => {
    setEditingAuto(null);
    setFormData({
      name: '',
      description: '',
      trigger: 'lead_score_high',
      action: 'create_urgent_task',
      isActive: true
    });
    setIsModalOpen(true);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!formData.name) return;

    const payload = {
      id: editingAuto ? editingAuto.id : `auto-${Date.now()}`,
      name: formData.name,
      description: formData.description,
      trigger: formData.trigger,
      action: formData.action,
      isActive: formData.isActive,
      executionCount: editingAuto ? editingAuto.executionCount : 0,
      lastRun: editingAuto ? editingAuto.lastRun : 'Never'
    };

    onSaveAutomation(payload);
    setIsModalOpen(false);
  };

  const triggerLabels = {
    lead_score_high: 'When Lead Score reaches >= 70 (Hot Lead)',
    lead_status_closed: 'When Lead status changes to "Closed"',
    deal_won: 'When Deal is moved to "Closed Won"',
    quote_expiring_soon: 'When Quote is within 3 days of expiration',
    task_overdue: 'When a Task becomes overdue',
    high_value_deal: 'When Deal Value exceeds ₹1,00,000'
  };

  const actionLabels = {
    create_urgent_task: 'Automatically create an Urgent follow-up task',
    mark_deal_won: 'Convert or sync Deal to "Closed Won"',
    notify_sales_rep: 'Send priority alert & WhatsApp notification to Rep',
    tag_vip_account: 'Tag Account with #VIP and #KeyAccount',
    generate_draft_quote: 'Generate draft quotation template'
  };

  return (
    <div className="crm-hub automations-hub">
      {/* Top Banner */}
      <div style={{ background: 'linear-gradient(135deg, rgba(99, 102, 241, 0.15), rgba(168, 85, 247, 0.15))', border: '1px solid rgba(139, 92, 246, 0.3)', borderRadius: '16px', padding: '1.5rem', marginBottom: '1.75rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
            <Zap size={22} style={{ color: '#fbbf24' }} />
            <h2 style={{ fontSize: '1.25rem', fontWeight: 700, color: '#fff', margin: 0 }}>CRM Automation Playbooks & Workflows</h2>
          </div>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem', margin: 0 }}>
            Automate routine CRM tasks, follow-up scheduling, and stage transitions without manual input.
          </p>
        </div>

        <button 
          className="btn btn-primary"
          onClick={openNewModal}
          style={{ display: 'flex', alignItems: 'center', gap: '6px', height: '42px', padding: '0 1.25rem', borderRadius: '10px', fontWeight: 600 }}
        >
          <Plus size={18} /> New Workflow Rule
        </button>
      </div>

      {/* Rules List */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        {automations.map(rule => (
          <div 
            key={rule.id}
            style={{
              background: 'rgba(16, 23, 42, 0.7)',
              backdropFilter: 'blur(12px)',
              border: rule.isActive ? '1px solid rgba(99, 102, 241, 0.3)' : '1px solid var(--border)',
              borderRadius: '16px',
              padding: '1.5rem',
              display: 'flex',
              flexDirection: 'column',
              gap: '1rem',
              boxShadow: '0 4px 20px rgba(0,0,0,0.2)'
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <div style={{ 
                  width: '38px', 
                  height: '38px', 
                  borderRadius: '10px', 
                  background: rule.isActive ? 'rgba(99, 102, 241, 0.2)' : 'rgba(148, 163, 184, 0.1)', 
                  color: rule.isActive ? '#818cf8' : '#94a3b8',
                  display: 'flex', 
                  alignItems: 'center', 
                  justifyContent: 'center' 
                }}>
                  <Zap size={20} />
                </div>
                <div>
                  <h3 style={{ fontSize: '1.05rem', fontWeight: 700, color: '#fff', margin: 0 }}>{rule.name}</h3>
                  <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', margin: 0 }}>{rule.description}</p>
                </div>
              </div>

              {/* Status and Action Buttons */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <button 
                  onClick={() => onRunAutomation(rule.id)}
                  style={{ 
                    background: 'rgba(59, 130, 246, 0.15)', 
                    border: '1px solid rgba(59, 130, 246, 0.3)', 
                    color: '#60a5fa', 
                    padding: '6px 12px', 
                    borderRadius: '8px', 
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '5px',
                    fontSize: '0.8rem',
                    fontWeight: 600
                  }}
                  title="Run Workflow Rule Now"
                >
                  <Play size={13} /> Test Run
                </button>

                <button 
                  onClick={() => onToggleAutomation(rule.id)}
                  style={{ 
                    background: rule.isActive ? 'rgba(16, 185, 129, 0.2)' : 'rgba(239, 68, 68, 0.1)', 
                    border: `1px solid ${rule.isActive ? 'rgba(16, 185, 129, 0.4)' : 'rgba(239, 68, 68, 0.3)'}`,
                    color: rule.isActive ? '#34d399' : '#f87171',
                    padding: '6px 12px', 
                    borderRadius: '8px', 
                    cursor: 'pointer',
                    fontSize: '0.8rem',
                    fontWeight: 600
                  }}
                >
                  {rule.isActive ? 'Active' : 'Paused'}
                </button>

                <button 
                  onClick={() => onDeleteAutomation(rule.id)}
                  style={{ background: 'transparent', border: 'none', color: '#ef4444', cursor: 'pointer', padding: '6px' }}
                  title="Delete Automation"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            </div>

            {/* Trigger -> Action Visual Flow */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap', background: 'rgba(15, 23, 42, 0.5)', padding: '0.85rem 1.25rem', borderRadius: '12px', border: '1px solid var(--border)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span style={{ fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.5px', color: '#94a3b8', fontWeight: 700 }}>Trigger:</span>
                <span style={{ background: 'rgba(59, 130, 246, 0.2)', color: '#93c5fd', padding: '3px 10px', borderRadius: '8px', fontSize: '0.82rem', fontWeight: 500 }}>
                  {triggerLabels[rule.trigger] || rule.trigger}
                </span>
              </div>

              <ArrowRight size={16} style={{ color: 'var(--text-muted)' }} />

              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span style={{ fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.5px', color: '#94a3b8', fontWeight: 700 }}>Action:</span>
                <span style={{ background: 'rgba(168, 85, 247, 0.2)', color: '#d8b4fe', padding: '3px 10px', borderRadius: '8px', fontSize: '0.82rem', fontWeight: 500 }}>
                  {actionLabels[rule.action] || rule.action}
                </span>
              </div>
            </div>

            {/* Execution History Stats */}
            <div style={{ display: 'flex', gap: '1.5rem', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
              <span>Executed: <strong style={{ color: '#fff' }}>{rule.executionCount || 0} times</strong></span>
              <span>Last Run: <strong style={{ color: '#cbd5e1' }}>{rule.lastRun ? (rule.lastRun.includes('T') ? rule.lastRun.slice(0, 16).replace('T', ' ') : rule.lastRun) : 'Never'}</strong></span>
            </div>
          </div>
        ))}
      </div>

      {/* New Automation Modal */}
      {isModalOpen && (
        <div className="modal-overlay" style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(8px)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
          <div className="modal-card" style={{ background: '#0b1329', border: '1px solid var(--border)', borderRadius: '20px', width: '100%', maxWidth: '540px', padding: '2rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', borderBottom: '1px solid var(--border)', paddingBottom: '1rem' }}>
              <h2 style={{ fontSize: '1.25rem', fontWeight: 700, color: '#fff', margin: 0 }}>Create Automation Playbook</h2>
              <button onClick={() => setIsModalOpen(false)} style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', fontSize: '1.25rem' }}>✕</button>
            </div>

            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.2rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '6px' }}>Rule Name *</label>
                <input 
                  type="text"
                  required
                  placeholder="e.g. VIP High Value Alert"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  style={{ width: '100%', padding: '0.75rem 1rem', background: 'rgba(15, 23, 42, 0.8)', border: '1px solid var(--border)', borderRadius: '10px', color: '#fff' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '6px' }}>Description</label>
                <input 
                  type="text"
                  placeholder="Explain when and why this workflow fires..."
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  style={{ width: '100%', padding: '0.75rem 1rem', background: 'rgba(15, 23, 42, 0.8)', border: '1px solid var(--border)', borderRadius: '10px', color: '#fff' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '6px' }}>Event Trigger</label>
                <select 
                  value={formData.trigger}
                  onChange={(e) => setFormData({ ...formData, trigger: e.target.value })}
                  style={{ width: '100%', padding: '0.75rem 1rem', background: 'rgba(15, 23, 42, 0.8)', border: '1px solid var(--border)', borderRadius: '10px', color: '#fff' }}
                >
                  <option value="lead_score_high">When Lead Score reaches &gt;= 70 (Hot Lead)</option>
                  <option value="lead_status_closed">When Lead status changes to "Closed"</option>
                  <option value="deal_won">When Deal is moved to "Closed Won"</option>
                  <option value="quote_expiring_soon">When Quote is within 3 days of expiration</option>
                  <option value="task_overdue">When a Task becomes overdue</option>
                  <option value="high_value_deal">When Deal Value exceeds ₹1,00,000</option>
                </select>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '6px' }}>Automatic Action</label>
                <select 
                  value={formData.action}
                  onChange={(e) => setFormData({ ...formData, action: e.target.value })}
                  style={{ width: '100%', padding: '0.75rem 1rem', background: 'rgba(15, 23, 42, 0.8)', border: '1px solid var(--border)', borderRadius: '10px', color: '#fff' }}
                >
                  <option value="create_urgent_task">Automatically create an Urgent follow-up task</option>
                  <option value="mark_deal_won">Convert or sync Deal to "Closed Won"</option>
                  <option value="notify_sales_rep">Send priority alert & WhatsApp notification to Rep</option>
                  <option value="tag_vip_account">Tag Account with #VIP and #KeyAccount</option>
                  <option value="generate_draft_quote">Generate draft quotation template</option>
                </select>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '1rem', marginTop: '1rem', borderTop: '1px solid var(--border)', paddingTop: '1.25rem' }}>
                <button type="button" onClick={() => setIsModalOpen(false)} className="btn btn-secondary" style={{ padding: '0.75rem 1.5rem', borderRadius: '10px' }}>Cancel</button>
                <button type="submit" className="btn btn-primary" style={{ padding: '0.75rem 1.75rem', borderRadius: '10px', fontWeight: 600 }}>Create Playbook</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
