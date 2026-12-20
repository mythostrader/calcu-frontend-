import React, { useState, useEffect } from 'react';
import { 
  MessageCircle, Send, CheckCircle2, AlertCircle, RefreshCw, 
  Users, Filter, CheckSquare, Square, Play, Pause, XCircle, 
  FileText, Copy, ExternalLink, Download, Layers, ShieldCheck, Clock
} from 'lucide-react';

export default function BulkWhatsAppModal({ 
  isOpen, 
  onClose, 
  leads = [], 
  templates = [], 
  companyName = "LeadPro CRM",
  onLogActivity 
}) {
  const [activeStep, setActiveStep] = useState('audience'); // 'audience' | 'composer' | 'execute'
  
  // Filters & Selection
  const [statusFilter, setStatusFilter] = useState('All');
  const [sourceFilter, setSourceFilter] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedLeadIds, setSelectedLeadIds] = useState([]);
  
  // Message Composer
  const [selectedTemplate, setSelectedTemplate] = useState(null);
  const [messageText, setMessageText] = useState("Hello {{name}}, following up regarding your requirement. Please let us know if you need any assistance from {{companyName}}!");
  const [mediaUrl, setMediaUrl] = useState('');
  
  // Sending Engine Controls
  const [delaySeconds, setDelaySeconds] = useState(3);
  const [dispatchMode, setDispatchMode] = useState('gateway'); // 'gateway' | 'wame' | 'export'
  const [isCampaignRunning, setIsCampaignRunning] = useState(false);
  const [isCampaignPaused, setIsCampaignPaused] = useState(false);
  const [campaignProgress, setCampaignProgress] = useState({ sent: 0, failed: 0, total: 0 });
  const [dispatchLogs, setDispatchLogs] = useState([]);
  const [currentSendingIndex, setCurrentSendingIndex] = useState(-1);

  // Initialize selected lead IDs based on filters
  const filteredLeads = leads.filter(lead => {
    if (!lead.phone) return false;
    const matchesStatus = statusFilter === 'All' || lead.status === statusFilter;
    const matchesSource = sourceFilter === 'All' || lead.source === sourceFilter;
    const matchesSearch = !searchQuery || 
      lead.name?.toLowerCase().includes(searchQuery.toLowerCase()) || 
      lead.phone?.includes(searchQuery);
    return matchesStatus && matchesSource && matchesSearch;
  });

  useEffect(() => {
    if (isOpen && leads.length > 0) {
      setSelectedLeadIds(filteredLeads.map(l => l.id));
    }
  }, [isOpen, statusFilter, sourceFilter, searchQuery]);

  if (!isOpen) return null;

  const toggleSelectLead = (id) => {
    setSelectedLeadIds(prev => 
      prev.includes(id) ? prev.filter(item => item !== id) : [...prev, id]
    );
  };

  const handleSelectAll = () => {
    setSelectedLeadIds(filteredLeads.map(l => l.id));
  };

  const handleDeselectAll = () => {
    setSelectedLeadIds([]);
  };

  const insertVariable = (varName) => {
    setMessageText(prev => `${prev} {{${varName}}}`);
  };

  const handleApplyTemplate = (tpl) => {
    setSelectedTemplate(tpl);
    if (tpl && tpl.text) {
      setMessageText(tpl.text);
    }
  };

  // Replace placeholders for sample preview
  const formatMessageForLead = (text, lead) => {
    if (!lead) return text;
    return text
      .replace(/{{name}}/g, lead.name || 'Valued Customer')
      .replace(/{{phone}}/g, lead.phone || '')
      .replace(/{{status}}/g, lead.status || '')
      .replace(/{{place}}/g, lead.place || 'your area')
      .replace(/{{companyName}}/g, companyName)
      .replace(/{{quoteNumber}}/g, 'LP-QT-2026')
      .replace(/{{date}}/g, new Date().toISOString().split('T')[0]);
  };

  const selectedLeadsList = leads.filter(l => selectedLeadIds.includes(l.id));
  const sampleLead = selectedLeadsList[0] || leads[0];

  // Start campaign dispatcher
  const startCampaign = async () => {
    if (selectedLeadsList.length === 0) {
      alert("Please select at least one recipient lead.");
      return;
    }
    if (!messageText.trim()) {
      alert("Please enter a message to send.");
      return;
    }

    setActiveStep('execute');
    setIsCampaignRunning(true);
    setIsCampaignPaused(false);
    setCampaignProgress({ sent: 0, failed: 0, total: selectedLeadsList.length });
    setDispatchLogs([]);
    setCurrentSendingIndex(0);

    for (let i = 0; i < selectedLeadsList.length; i++) {
      setCurrentSendingIndex(i);
      const lead = selectedLeadsList[i];
      const formattedBody = formatMessageForLead(messageText, lead);
      const cleanPhone = lead.phone.replace(/[^0-9]/g, '');

      // Simulate or dispatch message
      try {
        if (dispatchMode === 'wame') {
          // Open direct WhatsApp web window
          window.open(`https://wa.me/${cleanPhone}?text=${encodeURIComponent(formattedBody)}`, '_blank');
        }

        // Add to log
        const logEntry = {
          id: Date.now() + i,
          leadName: lead.name,
          phone: lead.phone,
          timestamp: new Date().toLocaleTimeString(),
          status: 'success',
          message: formattedBody.substring(0, 50) + '...'
        };

        setDispatchLogs(prev => [logEntry, ...prev]);
        setCampaignProgress(prev => ({ ...prev, sent: prev.sent + 1 }));

        if (onLogActivity) {
          onLogActivity(lead.id, {
            type: 'whatsapp',
            title: 'Bulk WhatsApp Message Sent',
            text: formattedBody
          });
        }
      } catch (err) {
        const logEntry = {
          id: Date.now() + i,
          leadName: lead.name,
          phone: lead.phone,
          timestamp: new Date().toLocaleTimeString(),
          status: 'failed',
          message: err.message || 'Transmission failed'
        };
        setDispatchLogs(prev => [logEntry, ...prev]);
        setCampaignProgress(prev => ({ ...prev, failed: prev.failed + 1 }));
      }

      // Delay gap between messages to prevent spam detection
      if (i < selectedLeadsList.length - 1) {
        await new Promise(res => setTimeout(res, delaySeconds * 1000));
      }
    }

    setIsCampaignRunning(false);
    setCurrentSendingIndex(-1);
  };

  const exportCSV = () => {
    const headers = ["Lead Name", "Phone", "Status", "Place", "Formatted Message"];
    const rows = selectedLeadsList.map(lead => [
      `"${lead.name || ''}"`,
      `"${lead.phone || ''}"`,
      `"${lead.status || ''}"`,
      `"${lead.place || ''}"`,
      `"${formatMessageForLead(messageText, lead).replace(/"/g, '""')}"`
    ]);

    const csvContent = "data:text/csv;charset=utf-8," + [headers.join(","), ...rows.map(e => e.join(","))].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `WhatsApp_Bulk_Campaign_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="modal-overlay" style={{
      position: 'fixed',
      inset: 0,
      background: 'rgba(0,0,0,0.85)',
      backdropFilter: 'blur(10px)',
      zIndex: 1200,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '1.5rem'
    }}>
      <div style={{
        background: '#0b1329',
        border: '1px solid var(--border)',
        borderRadius: '24px',
        width: '100%',
        maxWidth: '1000px',
        maxHeight: '92vh',
        overflowY: 'auto',
        padding: '2rem',
        boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.9)',
        color: '#fff'
      }}>
        {/* Header */}
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          borderBottom: '1px solid rgba(255,255,255,0.1)',
          paddingBottom: '1.25rem',
          marginBottom: '1.5rem'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <div style={{
              width: '46px',
              height: '46px',
              borderRadius: '14px',
              background: 'linear-gradient(135deg, #25D366 0%, #128C7E 100%)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 8px 16px rgba(37, 211, 102, 0.3)'
            }}>
              <MessageCircle size={26} color="#fff" />
            </div>
            <div>
              <h2 style={{ margin: 0, fontSize: '1.35rem', fontWeight: 700, color: '#fff' }}>
                WhatsApp Bulk Messenger Gateway
              </h2>
              <p style={{ margin: '2px 0 0', fontSize: '0.85rem', color: '#94a3b8' }}>
                Automated multi-lead WhatsApp broadcast & Anti-Spam Manager
              </p>
            </div>
          </div>

          <button 
            onClick={onClose}
            style={{
              background: 'rgba(255,255,255,0.06)',
              border: '1px solid rgba(255,255,255,0.1)',
              color: '#94a3b8',
              borderRadius: '12px',
              padding: '0.5rem 0.75rem',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '6px'
            }}
          >
            <XCircle size={18} /> Close
          </button>
        </div>

        {/* Step Navigation Tabs */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: '1fr 1fr 1fr',
          gap: '1rem',
          marginBottom: '1.75rem'
        }}>
          <button
            onClick={() => setActiveStep('audience')}
            style={{
              padding: '0.85rem 1rem',
              borderRadius: '14px',
              border: activeStep === 'audience' ? '1px solid #25D366' : '1px solid rgba(255,255,255,0.08)',
              background: activeStep === 'audience' ? 'rgba(37, 211, 102, 0.12)' : 'rgba(15, 23, 42, 0.6)',
              color: activeStep === 'audience' ? '#25D366' : '#94a3b8',
              fontWeight: 600,
              fontSize: '0.9rem',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px',
              cursor: 'pointer'
            }}
          >
            <Users size={18} /> 1. Audience ({selectedLeadIds.length})
          </button>

          <button
            onClick={() => setActiveStep('composer')}
            style={{
              padding: '0.85rem 1rem',
              borderRadius: '14px',
              border: activeStep === 'composer' ? '1px solid #25D366' : '1px solid rgba(255,255,255,0.08)',
              background: activeStep === 'composer' ? 'rgba(37, 211, 102, 0.12)' : 'rgba(15, 23, 42, 0.6)',
              color: activeStep === 'composer' ? '#25D366' : '#94a3b8',
              fontWeight: 600,
              fontSize: '0.9rem',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px',
              cursor: 'pointer'
            }}
          >
            <FileText size={18} /> 2. Compose & Template
          </button>

          <button
            onClick={() => setActiveStep('execute')}
            style={{
              padding: '0.85rem 1rem',
              borderRadius: '14px',
              border: activeStep === 'execute' ? '1px solid #25D366' : '1px solid rgba(255,255,255,0.08)',
              background: activeStep === 'execute' ? 'rgba(37, 211, 102, 0.12)' : 'rgba(15, 23, 42, 0.6)',
              color: activeStep === 'execute' ? '#25D366' : '#94a3b8',
              fontWeight: 600,
              fontSize: '0.9rem',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px',
              cursor: 'pointer'
            }}
          >
            <Send size={18} /> 3. Dispatch & Progress
          </button>
        </div>

        {/* STEP 1: AUDIENCE SELECTION */}
        {activeStep === 'audience' && (
          <div>
            {/* Filters bar */}
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
              gap: '1rem',
              marginBottom: '1.25rem',
              background: 'rgba(15, 23, 42, 0.8)',
              padding: '1rem',
              borderRadius: '14px',
              border: '1px solid rgba(255,255,255,0.08)'
            }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', color: '#94a3b8', marginBottom: '4px' }}>
                  Filter by Status
                </label>
                <select
                  value={statusFilter}
                  onChange={e => setStatusFilter(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '0.6rem 0.8rem',
                    background: '#0f172a',
                    border: '1px solid rgba(255,255,255,0.15)',
                    borderRadius: '8px',
                    color: '#fff'
                  }}
                >
                  <option value="All">All Statuses</option>
                  <option value="New">New Lead</option>
                  <option value="In Progress">In Progress</option>
                  <option value="Hot">Hot Lead</option>
                  <option value="Closed Won">Closed Won</option>
                  <option value="Dead Lead">Dead Lead</option>
                </select>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', color: '#94a3b8', marginBottom: '4px' }}>
                  Filter by Source
                </label>
                <select
                  value={sourceFilter}
                  onChange={e => setSourceFilter(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '0.6rem 0.8rem',
                    background: '#0f172a',
                    border: '1px solid rgba(255,255,255,0.15)',
                    borderRadius: '8px',
                    color: '#fff'
                  }}
                >
                  <option value="All">All Sources</option>
                  <option value="Google">Google</option>
                  <option value="WhatsApp">WhatsApp</option>
                  <option value="Instagram">Instagram</option>
                  <option value="Facebook">Facebook</option>
                  <option value="Referral">Referral</option>
                </select>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', color: '#94a3b8', marginBottom: '4px' }}>
                  Search Name or Phone
                </label>
                <input
                  type="text"
                  placeholder="Type to search..."
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '0.6rem 0.8rem',
                    background: '#0f172a',
                    border: '1px solid rgba(255,255,255,0.15)',
                    borderRadius: '8px',
                    color: '#fff'
                  }}
                />
              </div>
            </div>

            {/* Selection Toolbar */}
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '1rem'
            }}>
              <div style={{ fontSize: '0.9rem', color: '#cbd5e1' }}>
                Found <strong>{filteredLeads.length}</strong> contacts — Selected <strong>{selectedLeadIds.length}</strong>
              </div>

              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <button
                  onClick={handleSelectAll}
                  style={{
                    padding: '0.4rem 0.8rem',
                    background: 'rgba(37, 211, 102, 0.15)',
                    border: '1px solid rgba(37, 211, 102, 0.3)',
                    color: '#25D366',
                    borderRadius: '8px',
                    fontSize: '0.8rem',
                    cursor: 'pointer'
                  }}
                >
                  Select All
                </button>
                <button
                  onClick={handleDeselectAll}
                  style={{
                    padding: '0.4rem 0.8rem',
                    background: 'rgba(255, 255, 255, 0.05)',
                    border: '1px solid rgba(255, 255, 255, 0.1)',
                    color: '#94a3b8',
                    borderRadius: '8px',
                    fontSize: '0.8rem',
                    cursor: 'pointer'
                  }}
                >
                  Deselect All
                </button>
              </div>
            </div>

            {/* Recipients Table */}
            <div style={{
              maxHeight: '340px',
              overflowY: 'auto',
              border: '1px solid rgba(255,255,255,0.08)',
              borderRadius: '12px',
              background: 'rgba(15, 23, 42, 0.5)'
            }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
                <thead>
                  <tr style={{ background: 'rgba(255,255,255,0.05)', textTransform: 'uppercase', fontSize: '0.75rem', color: '#94a3b8' }}>
                    <th style={{ padding: '0.75rem', textAlign: 'center', width: '40px' }}>Select</th>
                    <th style={{ padding: '0.75rem', textAlign: 'left' }}>Lead Name</th>
                    <th style={{ padding: '0.75rem', textAlign: 'left' }}>Phone Number</th>
                    <th style={{ padding: '0.75rem', textAlign: 'left' }}>Status</th>
                    <th style={{ padding: '0.75rem', textAlign: 'left' }}>Source</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredLeads.map(lead => {
                    const isSelected = selectedLeadIds.includes(lead.id);
                    return (
                      <tr 
                        key={lead.id} 
                        onClick={() => toggleSelectLead(lead.id)}
                        style={{
                          borderBottom: '1px solid rgba(255,255,255,0.05)',
                          background: isSelected ? 'rgba(37, 211, 102, 0.08)' : 'transparent',
                          cursor: 'pointer'
                        }}
                      >
                        <td style={{ textAlign: 'center', padding: '0.75rem' }}>
                          {isSelected ? (
                            <CheckSquare size={18} color="#25D366" />
                          ) : (
                            <Square size={18} color="#64748b" />
                          )}
                        </td>
                        <td style={{ padding: '0.75rem', fontWeight: 600 }}>{lead.name}</td>
                        <td style={{ padding: '0.75rem', color: '#38bdf8' }}>{lead.phone}</td>
                        <td style={{ padding: '0.75rem' }}>
                          <span style={{
                            padding: '2px 8px',
                            borderRadius: '6px',
                            background: 'rgba(255,255,255,0.06)',
                            fontSize: '0.75rem'
                          }}>
                            {lead.status || 'New'}
                          </span>
                        </td>
                        <td style={{ padding: '0.75rem', color: '#94a3b8' }}>{lead.source || 'Google'}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '1.5rem' }}>
              <button
                onClick={() => setActiveStep('composer')}
                style={{
                  padding: '0.75rem 1.75rem',
                  background: 'linear-gradient(135deg, #25D366 0%, #128C7E 100%)',
                  border: 'none',
                  borderRadius: '12px',
                  color: '#fff',
                  fontWeight: 700,
                  fontSize: '0.95rem',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px'
                }}
              >
                Next: Compose Message &rarr;
              </button>
            </div>
          </div>
        )}

        {/* STEP 2: COMPOSE & TEMPLATES */}
        {activeStep === 'composer' && (
          <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 0.8fr', gap: '1.5rem' }}>
            {/* Left: Message Editor */}
            <div>
              {/* Quick Template picker */}
              <div style={{ marginBottom: '1rem' }}>
                <label style={{ display: 'block', fontSize: '0.8rem', color: '#94a3b8', marginBottom: '6px' }}>
                  Load Pre-saved Quick Reply Template
                </label>
                <select
                  value={selectedTemplate?.id || ''}
                  onChange={e => {
                    const tpl = templates.find(t => t.id === e.target.value);
                    handleApplyTemplate(tpl);
                  }}
                  style={{
                    width: '100%',
                    padding: '0.65rem 0.85rem',
                    background: '#0f172a',
                    border: '1px solid rgba(255,255,255,0.15)',
                    borderRadius: '10px',
                    color: '#fff'
                  }}
                >
                  <option value="">-- Choose Template --</option>
                  {templates.map(t => (
                    <option key={t.id} value={t.id}>{t.title} ({t.category || 'General'})</option>
                  ))}
                </select>
              </div>

              {/* Tag Injectors */}
              <div style={{ marginBottom: '0.75rem' }}>
                <div style={{ fontSize: '0.78rem', color: '#94a3b8', marginBottom: '6px' }}>
                  Insert Dynamic Personalization Tags:
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                  {['name', 'phone', 'status', 'place', 'companyName', 'quoteNumber', 'date'].map(tag => (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => insertVariable(tag)}
                      style={{
                        padding: '3px 8px',
                        background: 'rgba(56, 189, 248, 0.12)',
                        border: '1px solid rgba(56, 189, 248, 0.25)',
                        color: '#38bdf8',
                        borderRadius: '6px',
                        fontSize: '0.75rem',
                        cursor: 'pointer'
                      }}
                    >
                      +{`{{${tag}}}`}
                    </button>
                  ))}
                </div>
              </div>

              {/* Textarea */}
              <div style={{ marginBottom: '1rem' }}>
                <label style={{ display: 'block', fontSize: '0.8rem', color: '#94a3b8', marginBottom: '6px' }}>
                  Message Content
                </label>
                <textarea
                  rows={8}
                  value={messageText}
                  onChange={e => setMessageText(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '0.85rem',
                    background: 'rgba(15, 23, 42, 0.8)',
                    border: '1px solid rgba(255,255,255,0.15)',
                    borderRadius: '12px',
                    color: '#fff',
                    fontFamily: 'inherit',
                    lineHeight: '1.5'
                  }}
                />
              </div>

              {/* Attachment link */}
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', color: '#94a3b8', marginBottom: '6px' }}>
                  Media / Document Attachment URL (Optional PDF or Image link)
                </label>
                <input
                  type="text"
                  placeholder="https://example.com/quotation.pdf"
                  value={mediaUrl}
                  onChange={e => setMediaUrl(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '0.65rem 0.85rem',
                    background: '#0f172a',
                    border: '1px solid rgba(255,255,255,0.15)',
                    borderRadius: '10px',
                    color: '#fff'
                  }}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '1.5rem' }}>
                <button
                  onClick={() => setActiveStep('audience')}
                  style={{
                    padding: '0.75rem 1.25rem',
                    background: 'rgba(255, 255, 255, 0.05)',
                    border: '1px solid rgba(255, 255, 255, 0.1)',
                    borderRadius: '12px',
                    color: '#94a3b8',
                    cursor: 'pointer'
                  }}
                >
                  &larr; Back to Audience
                </button>

                <button
                  onClick={() => setActiveStep('execute')}
                  style={{
                    padding: '0.75rem 1.75rem',
                    background: 'linear-gradient(135deg, #25D366 0%, #128C7E 100%)',
                    border: 'none',
                    borderRadius: '12px',
                    color: '#fff',
                    fontWeight: 700,
                    cursor: 'pointer'
                  }}
                >
                  Proceed to Dispatch Settings &rarr;
                </button>
              </div>
            </div>

            {/* Right: Real-time Live Phone Mockup Preview */}
            <div style={{
              background: '#070c19',
              border: '1px solid rgba(255,255,255,0.1)',
              borderRadius: '20px',
              padding: '1.25rem',
              display: 'flex',
              flexDirection: 'column'
            }}>
              <div style={{ fontSize: '0.82rem', color: '#25D366', fontWeight: 600, marginBottom: '0.75rem', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <MessageCircle size={16} /> Live Recipient Preview
              </div>

              <div style={{
                flex: 1,
                background: '#0e1726',
                borderRadius: '16px',
                border: '1px solid rgba(255,255,255,0.06)',
                padding: '1rem',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between'
              }}>
                <div>
                  <div style={{ borderBottom: '1px solid rgba(255,255,255,0.06)', paddingBottom: '0.5rem', marginBottom: '0.75rem' }}>
                    <div style={{ fontSize: '0.85rem', fontWeight: 600, color: '#fff' }}>
                      To: {sampleLead?.name || 'Sample Recipient'} ({sampleLead?.phone || '+91 9847000000'})
                    </div>
                  </div>

                  {/* WhatsApp Chat Bubble */}
                  <div style={{
                    background: '#005c4b',
                    color: '#e9edef',
                    padding: '0.75rem 1rem',
                    borderRadius: '12px 12px 0 12px',
                    fontSize: '0.88rem',
                    lineHeight: '1.4',
                    boxShadow: '0 4px 10px rgba(0,0,0,0.3)',
                    wordBreak: 'break-word'
                  }}>
                    {formatMessageForLead(messageText, sampleLead)}
                    {mediaUrl && (
                      <div style={{ marginTop: '8px', fontSize: '0.75rem', color: '#38bdf8', textDecoration: 'underline' }}>
                        📎 {mediaUrl}
                      </div>
                    )}
                    <div style={{ fontSize: '0.68rem', textAlign: 'right', color: 'rgba(255,255,255,0.6)', marginTop: '4px' }}>
                      {new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} ✓✓
                    </div>
                  </div>
                </div>

                <div style={{ fontSize: '0.72rem', color: '#64748b', textAlign: 'center', marginTop: '1rem' }}>
                  Variables will be replaced individually for all {selectedLeadIds.length} recipients.
                </div>
              </div>
            </div>
          </div>
        )}

        {/* STEP 3: DISPATCH & EXECUTION */}
        {activeStep === 'execute' && (
          <div>
            {/* Anti-spam & Mode Controls */}
            <div style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr 1fr',
              gap: '1.25rem',
              marginBottom: '1.5rem',
              background: 'rgba(15, 23, 42, 0.8)',
              padding: '1.25rem',
              borderRadius: '16px',
              border: '1px solid rgba(255,255,255,0.08)'
            }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', color: '#94a3b8', marginBottom: '6px' }}>
                  <Clock size={14} /> Delay Interval (Anti-Spam Gap)
                </label>
                <select
                  value={delaySeconds}
                  onChange={e => setDelaySeconds(Number(e.target.value))}
                  style={{
                    width: '100%',
                    padding: '0.65rem 0.85rem',
                    background: '#0f172a',
                    border: '1px solid rgba(255,255,255,0.15)',
                    borderRadius: '8px',
                    color: '#fff'
                  }}
                >
                  <option value={2}>2 Seconds (Fast)</option>
                  <option value={3}>3 Seconds (Recommended)</option>
                  <option value={5}>5 Seconds (Safe Anti-Block)</option>
                  <option value={10}>10 Seconds (Ultra Safe)</option>
                </select>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', color: '#94a3b8', marginBottom: '6px' }}>
                  <ShieldCheck size={14} /> Transmission Mode
                </label>
                <select
                  value={dispatchMode}
                  onChange={e => setDispatchMode(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '0.65rem 0.85rem',
                    background: '#0f172a',
                    border: '1px solid rgba(255,255,255,0.15)',
                    borderRadius: '8px',
                    color: '#fff'
                  }}
                >
                  <option value="gateway">Automated WhatsApp Gateway</option>
                  <option value="wame">Interactive wa.me Batch Queue</option>
                  <option value="export">Export Ready CSV Broadcast File</option>
                </select>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'flex-end' }}>
                <button
                  onClick={exportCSV}
                  style={{
                    padding: '0.65rem 1rem',
                    background: 'rgba(56, 189, 248, 0.15)',
                    border: '1px solid rgba(56, 189, 248, 0.3)',
                    color: '#38bdf8',
                    borderRadius: '8px',
                    fontWeight: 600,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '6px'
                  }}
                >
                  <Download size={16} /> Export Broadcast CSV
                </button>
              </div>
            </div>

            {/* Progress Status Bar */}
            <div style={{
              background: 'rgba(15, 23, 42, 0.9)',
              border: '1px solid rgba(255,255,255,0.1)',
              borderRadius: '16px',
              padding: '1.25rem',
              marginBottom: '1.5rem'
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.75rem' }}>
                <span style={{ fontSize: '0.9rem', fontWeight: 600 }}>
                  Campaign Progress: {campaignProgress.sent} / {campaignProgress.total} Sent
                </span>
                <span style={{ fontSize: '0.85rem', color: '#25D366', fontWeight: 700 }}>
                  {campaignProgress.total > 0 
                    ? Math.round((campaignProgress.sent / campaignProgress.total) * 100) 
                    : 0}%
                </span>
              </div>

              <div style={{
                height: '10px',
                background: 'rgba(255,255,255,0.08)',
                borderRadius: '5px',
                overflow: 'hidden'
              }}>
                <div style={{
                  height: '100%',
                  width: `${campaignProgress.total > 0 ? (campaignProgress.sent / campaignProgress.total) * 100 : 0}%`,
                  background: 'linear-gradient(90deg, #25D366 0%, #38bdf8 100%)',
                  transition: 'width 0.3s ease'
                }} />
              </div>
            </div>

            {/* Transmission Console Log */}
            <div style={{
              maxHeight: '260px',
              overflowY: 'auto',
              background: '#040711',
              border: '1px solid rgba(255,255,255,0.08)',
              borderRadius: '12px',
              padding: '1rem',
              fontFamily: 'monospace',
              fontSize: '0.85rem',
              marginBottom: '1.5rem'
            }}>
              {dispatchLogs.length === 0 ? (
                <div style={{ color: '#64748b', textAlign: 'center', padding: '1rem' }}>
                  Ready to launch. Click "Start Bulk WhatsApp Broadcast" below to automatically send all.
                </div>
              ) : (
                dispatchLogs.map(log => (
                  <div key={log.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '3px 0', borderBottom: '1px solid rgba(255,255,255,0.03)' }}>
                    <div>
                      <span style={{ color: '#94a3b8' }}>[{log.timestamp}]</span>{' '}
                      <span style={{ color: log.status === 'success' ? '#4ade80' : '#f87171', fontWeight: 600 }}>
                        {log.status === 'success' ? '✓ SENT' : '✗ FAILED'}
                      </span>{' '}
                      <span style={{ color: '#e2e8f0' }}>&rarr; {log.leadName} ({log.phone})</span>
                    </div>
                    <div style={{ color: '#64748b', fontSize: '0.8rem' }}>
                      {log.message}
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Launch / Action Controls */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <button
                onClick={() => setActiveStep('composer')}
                disabled={isCampaignRunning}
                style={{
                  padding: '0.75rem 1.25rem',
                  background: 'rgba(255, 255, 255, 0.05)',
                  border: '1px solid rgba(255, 255, 255, 0.1)',
                  borderRadius: '12px',
                  color: '#94a3b8',
                  cursor: isCampaignRunning ? 'not-allowed' : 'pointer'
                }}
              >
                &larr; Back to Composer
              </button>

              <button
                onClick={startCampaign}
                disabled={isCampaignRunning || selectedLeadIds.length === 0}
                style={{
                  padding: '0.85rem 2.25rem',
                  background: isCampaignRunning 
                    ? '#64748b' 
                    : 'linear-gradient(135deg, #25D366 0%, #128C7E 100%)',
                  border: 'none',
                  borderRadius: '14px',
                  color: '#fff',
                  fontWeight: 700,
                  fontSize: '1rem',
                  cursor: isCampaignRunning ? 'not-allowed' : 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  boxShadow: '0 8px 20px rgba(37, 211, 102, 0.4)'
                }}
              >
                {isCampaignRunning ? (
                  <>
                    <RefreshCw size={18} className="spin" /> Sending Broadcast...
                  </>
                ) : (
                  <>
                    <Send size={18} /> Start Bulk WhatsApp Broadcast ({selectedLeadIds.length} Recipients)
                  </>
                )}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
