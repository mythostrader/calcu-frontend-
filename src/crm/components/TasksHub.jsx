import React, { useState, useMemo } from 'react';
import { 
  CheckSquare, Square, Plus, Search, Filter, Calendar, 
  Clock, AlertCircle, Phone, Video, FileText, CheckCircle2,
  Trash2, Edit2, User, ChevronRight, AlertTriangle
} from 'lucide-react';

export default function TasksHub({
  tasks = [],
  onSaveTask,
  onDeleteTask,
  onToggleTask,
  isModalOpen,
  setIsModalOpen
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all'); // all, Pending, In Progress, Completed
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [editingTask, setEditingTask] = useState(null);

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    relatedTo: '',
    relatedType: 'Deal',
    dueDate: '',
    priority: 'High',
    status: 'Pending',
    assignedTo: 'Sales Rep',
    type: 'Follow-up'
  });

  const openNewTaskModal = () => {
    setEditingTask(null);
    setFormData({
      title: '',
      description: '',
      relatedTo: '',
      relatedType: 'Deal',
      dueDate: new Date().toISOString().slice(0, 10),
      priority: 'High',
      status: 'Pending',
      assignedTo: 'Sales Rep',
      type: 'Follow-up'
    });
    setIsModalOpen(true);
  };

  const openEditModal = (task) => {
    setEditingTask(task);
    setFormData({
      title: task.title || '',
      description: task.description || '',
      relatedTo: task.relatedTo || '',
      relatedType: task.relatedType || 'Deal',
      dueDate: task.dueDate || '',
      priority: task.priority || 'High',
      status: task.status || 'Pending',
      assignedTo: task.assignedTo || 'Sales Rep',
      type: task.type || 'Follow-up'
    });
    setIsModalOpen(true);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!formData.title) {
      alert('Task Title is required.');
      return;
    }

    const taskPayload = {
      id: editingTask ? editingTask.id : `task-${Date.now()}`,
      title: formData.title,
      description: formData.description,
      relatedTo: formData.relatedTo,
      relatedType: formData.relatedType,
      dueDate: formData.dueDate,
      priority: formData.priority,
      status: formData.status,
      assignedTo: formData.assignedTo,
      type: formData.type,
      completedAt: formData.status === 'Completed' ? (editingTask?.completedAt || new Date().toISOString()) : null
    };

    onSaveTask(taskPayload);
    setIsModalOpen(false);
  };

  const filteredTasks = useMemo(() => {
    return tasks.filter(task => {
      const matchesSearch = 
        (task.title || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
        (task.description || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
        (task.relatedTo || '').toLowerCase().includes(searchQuery.toLowerCase());
      const matchesStatus = statusFilter === 'all' || task.status === statusFilter;
      const matchesPriority = priorityFilter === 'all' || task.priority === priorityFilter;
      return matchesSearch && matchesStatus && matchesPriority;
    });
  }, [tasks, searchQuery, statusFilter, priorityFilter]);

  const stats = useMemo(() => {
    const total = tasks.length;
    const pending = tasks.filter(t => t.status === 'Pending').length;
    const urgent = tasks.filter(t => t.priority === 'Urgent' && t.status !== 'Completed').length;
    const completed = tasks.filter(t => t.status === 'Completed').length;
    return { total, pending, urgent, completed };
  }, [tasks]);

  const getTypeIcon = (type) => {
    switch ((type || '').toLowerCase()) {
      case 'call': return <Phone size={15} style={{ color: '#60a5fa' }} />;
      case 'meeting': return <Video size={15} style={{ color: '#a78bfa' }} />;
      case 'proposal': return <FileText size={15} style={{ color: '#fbbf24' }} />;
      default: return <Clock size={15} style={{ color: '#34d399' }} />;
    }
  };

  return (
    <div className="crm-hub tasks-hub">
      {/* Metrics Header */}
      <div className="stats-grid" style={{ marginBottom: '1.75rem' }}>
        <div className="stat-card">
          <div className="stat-header">
            <span className="stat-title">Pending Tasks</span>
            <div className="stat-icon" style={{ background: 'rgba(59, 130, 246, 0.15)', color: '#60a5fa' }}>
              <Clock size={20} />
            </div>
          </div>
          <div className="stat-value">{stats.pending}</div>
          <div className="stat-footer">
            <span style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>Awaiting Execution</span>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-header">
            <span className="stat-title">Urgent Actions</span>
            <div className="stat-icon" style={{ background: 'rgba(239, 68, 68, 0.15)', color: '#f87171' }}>
              <AlertTriangle size={20} />
            </div>
          </div>
          <div className="stat-value" style={{ color: '#f87171' }}>{stats.urgent}</div>
          <div className="stat-footer">
            <span className="stat-trend negative">High Priority Deals</span>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-header">
            <span className="stat-title">Completed Today/This Week</span>
            <div className="stat-icon" style={{ background: 'rgba(16, 185, 129, 0.15)', color: '#34d399' }}>
              <CheckCircle2 size={20} />
            </div>
          </div>
          <div className="stat-value" style={{ color: '#34d399' }}>{stats.completed}</div>
          <div className="stat-footer">
            <span className="stat-trend positive">Closed Loop Activities</span>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-header">
            <span className="stat-title">Total CRM Tasks</span>
            <div className="stat-icon" style={{ background: 'rgba(168, 85, 247, 0.15)', color: '#c084fc' }}>
              <CheckSquare size={20} />
            </div>
          </div>
          <div className="stat-value">{stats.total}</div>
          <div className="stat-footer">
            <span style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>Schedule & Calendar</span>
          </div>
        </div>
      </div>

      {/* Action and Filter Controls */}
      <div className="action-bar" style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.5rem' }}>
        <div style={{ display: 'flex', gap: '0.75rem', flex: 1, minWidth: '300px' }}>
          <div className="search-box" style={{ flex: 1, position: 'relative' }}>
            <Search size={18} style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
            <input 
              type="text" 
              placeholder="Search tasks, descriptions, or linked companies..." 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="search-input"
              style={{ width: '100%', paddingLeft: '2.75rem', height: '44px', background: 'rgba(15, 23, 42, 0.6)', border: '1px solid var(--border)', borderRadius: '12px', color: '#fff' }}
            />
          </div>

          <select 
            value={statusFilter} 
            onChange={(e) => setStatusFilter(e.target.value)}
            style={{ padding: '0 1rem', height: '44px', background: 'rgba(15, 23, 42, 0.6)', border: '1px solid var(--border)', borderRadius: '12px', color: '#fff', cursor: 'pointer' }}
          >
            <option value="all">All Statuses</option>
            <option value="Pending">Pending</option>
            <option value="In Progress">In Progress</option>
            <option value="Completed">Completed</option>
          </select>

          <select 
            value={priorityFilter} 
            onChange={(e) => setPriorityFilter(e.target.value)}
            style={{ padding: '0 1rem', height: '44px', background: 'rgba(15, 23, 42, 0.6)', border: '1px solid var(--border)', borderRadius: '12px', color: '#fff', cursor: 'pointer' }}
          >
            <option value="all">All Priorities</option>
            <option value="Urgent">Urgent</option>
            <option value="High">High</option>
            <option value="Medium">Medium</option>
            <option value="Low">Low</option>
          </select>
        </div>

        <button 
          className="btn btn-primary" 
          onClick={openNewTaskModal}
          style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', height: '44px', padding: '0 1.25rem', borderRadius: '12px', fontWeight: 600 }}
        >
          <Plus size={18} /> Add Task
        </button>
      </div>

      {/* Task List Container */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
        {filteredTasks.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '3.5rem', background: 'var(--bg-card)', borderRadius: '16px', border: '1px solid var(--border)', color: 'var(--text-muted)' }}>
            No tasks found. Keep up the good work!
          </div>
        ) : (
          filteredTasks.map(task => {
            const isDone = task.status === 'Completed';
            return (
              <div 
                key={task.id}
                className="task-row-card"
                style={{
                  background: isDone ? 'rgba(15, 23, 42, 0.4)' : 'rgba(16, 23, 42, 0.7)',
                  backdropFilter: 'blur(12px)',
                  border: isDone ? '1px solid rgba(255,255,255,0.04)' : '1px solid var(--border)',
                  borderRadius: '14px',
                  padding: '1rem 1.25rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '1rem',
                  boxShadow: '0 4px 15px rgba(0,0,0,0.15)',
                  transition: 'all 0.2s ease',
                  opacity: isDone ? 0.75 : 1
                }}
              >
                {/* Checkbox */}
                <button 
                  onClick={() => onToggleTask(task.id)}
                  style={{ 
                    background: 'transparent', 
                    border: 'none', 
                    cursor: 'pointer', 
                    color: isDone ? '#10b981' : 'var(--text-muted)',
                    display: 'flex',
                    alignItems: 'center',
                    padding: 0
                  }}
                  title={isDone ? 'Mark as Pending' : 'Mark as Completed'}
                >
                  {isDone ? <CheckCircle2 size={24} /> : <Square size={24} />}
                </button>

                {/* Task Details */}
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', marginBottom: '4px' }}>
                    <span style={{ 
                      fontSize: '0.72rem', 
                      padding: '2px 8px', 
                      borderRadius: '6px', 
                      fontWeight: 600,
                      background: task.priority === 'Urgent' ? 'rgba(239, 68, 68, 0.2)' : task.priority === 'High' ? 'rgba(245, 158, 11, 0.2)' : 'rgba(59, 130, 246, 0.2)',
                      color: task.priority === 'Urgent' ? '#ef4444' : task.priority === 'High' ? '#f59e0b' : '#60a5fa'
                    }}>
                      {task.priority}
                    </span>

                    <span style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '0.75rem', color: 'var(--text-muted)', background: 'rgba(255,255,255,0.04)', padding: '2px 8px', borderRadius: '6px' }}>
                      {getTypeIcon(task.type)} {task.type}
                    </span>

                    {task.relatedTo && (
                      <span style={{ fontSize: '0.78rem', color: '#93c5fd', fontWeight: 500 }}>
                        🔗 {task.relatedTo} ({task.relatedType})
                      </span>
                    )}
                  </div>

                  <h4 style={{ 
                    fontSize: '0.98rem', 
                    fontWeight: 600, 
                    color: isDone ? '#94a3b8' : '#fff',
                    textDecoration: isDone ? 'line-through' : 'none',
                    margin: '0 0 4px 0'
                  }}>
                    {task.title}
                  </h4>

                  {task.description && (
                    <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', margin: 0 }}>
                      {task.description}
                    </p>
                  )}
                </div>

                {/* Due Date & Assignment */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '1.25rem' }}>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '5px', fontSize: '0.82rem', color: isDone ? 'var(--text-muted)' : '#cbd5e1', fontWeight: 500 }}>
                      <Calendar size={13} /> {task.dueDate || 'No Due Date'}
                    </div>
                    <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                      Assigned: {task.assignedTo || 'Unassigned'}
                    </span>
                  </div>

                  {/* Actions */}
                  <div style={{ display: 'flex', gap: '6px' }}>
                    <button 
                      onClick={() => openEditModal(task)}
                      style={{ background: 'rgba(255,255,255,0.06)', border: '1px solid var(--border)', borderRadius: '8px', color: 'var(--text-muted)', cursor: 'pointer', padding: '6px 8px' }}
                      title="Edit Task"
                    >
                      <Edit2 size={14} />
                    </button>
                    <button 
                      onClick={() => onDeleteTask(task.id)}
                      style={{ background: 'rgba(239, 68, 68, 0.1)', border: '1px solid rgba(239, 68, 68, 0.3)', borderRadius: '8px', color: '#ef4444', cursor: 'pointer', padding: '6px 8px' }}
                      title="Delete Task"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Add / Edit Task Modal */}
      {isModalOpen && (
        <div className="modal-overlay" style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(8px)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
          <div className="modal-card" style={{ background: '#0b1329', border: '1px solid var(--border)', borderRadius: '20px', width: '100%', maxWidth: '540px', maxHeight: '90vh', overflowY: 'auto', padding: '2rem', boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.7)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', borderBottom: '1px solid var(--border)', paddingBottom: '1rem' }}>
              <h2 style={{ fontSize: '1.25rem', fontWeight: 700, color: '#fff' }}>
                {editingTask ? 'Edit Task' : 'Schedule CRM Activity'}
              </h2>
              <button 
                onClick={() => setIsModalOpen(false)}
                style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', fontSize: '1.25rem' }}
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.2rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '6px' }}>Task Title *</label>
                <input 
                  type="text"
                  required
                  placeholder="e.g. Follow-up demo call with Client"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  style={{ width: '100%', padding: '0.75rem 1rem', background: 'rgba(15, 23, 42, 0.8)', border: '1px solid var(--border)', borderRadius: '10px', color: '#fff' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '6px' }}>Description / Agenda</label>
                <textarea 
                  rows="2"
                  placeholder="Discussion points, preparation, or action requirements..."
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  style={{ width: '100%', padding: '0.75rem 1rem', background: 'rgba(15, 23, 42, 0.8)', border: '1px solid var(--border)', borderRadius: '10px', color: '#fff' }}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '6px' }}>Related Contact / Company</label>
                  <input 
                    type="text"
                    placeholder="e.g. Apex Logistics"
                    value={formData.relatedTo}
                    onChange={(e) => setFormData({ ...formData, relatedTo: e.target.value })}
                    style={{ width: '100%', padding: '0.75rem 1rem', background: 'rgba(15, 23, 42, 0.8)', border: '1px solid var(--border)', borderRadius: '10px', color: '#fff' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '6px' }}>Related Entity Type</label>
                  <select 
                    value={formData.relatedType}
                    onChange={(e) => setFormData({ ...formData, relatedType: e.target.value })}
                    style={{ width: '100%', padding: '0.75rem 1rem', background: 'rgba(15, 23, 42, 0.8)', border: '1px solid var(--border)', borderRadius: '10px', color: '#fff' }}
                  >
                    <option value="Deal">Deal</option>
                    <option value="Lead">Lead</option>
                    <option value="Contact">Contact</option>
                    <option value="General">General</option>
                  </select>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '6px' }}>Activity Type</label>
                  <select 
                    value={formData.type}
                    onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                    style={{ width: '100%', padding: '0.75rem 1rem', background: 'rgba(15, 23, 42, 0.8)', border: '1px solid var(--border)', borderRadius: '10px', color: '#fff' }}
                  >
                    <option value="Follow-up">Follow-up</option>
                    <option value="Call">Call</option>
                    <option value="Meeting">Meeting</option>
                    <option value="Proposal">Proposal</option>
                    <option value="Email">Email</option>
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '6px' }}>Priority Level</label>
                  <select 
                    value={formData.priority}
                    onChange={(e) => setFormData({ ...formData, priority: e.target.value })}
                    style={{ width: '100%', padding: '0.75rem 1rem', background: 'rgba(15, 23, 42, 0.8)', border: '1px solid var(--border)', borderRadius: '10px', color: '#fff' }}
                  >
                    <option value="Urgent">Urgent</option>
                    <option value="High">High</option>
                    <option value="Medium">Medium</option>
                    <option value="Low">Low</option>
                  </select>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '6px' }}>Due Date</label>
                  <input 
                    type="date"
                    value={formData.dueDate}
                    onChange={(e) => setFormData({ ...formData, dueDate: e.target.value })}
                    style={{ width: '100%', padding: '0.75rem 1rem', background: 'rgba(15, 23, 42, 0.8)', border: '1px solid var(--border)', borderRadius: '10px', color: '#fff' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '6px' }}>Status</label>
                  <select 
                    value={formData.status}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                    style={{ width: '100%', padding: '0.75rem 1rem', background: 'rgba(15, 23, 42, 0.8)', border: '1px solid var(--border)', borderRadius: '10px', color: '#fff' }}
                  >
                    <option value="Pending">Pending</option>
                    <option value="In Progress">In Progress</option>
                    <option value="Completed">Completed</option>
                  </select>
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '1rem', marginTop: '1rem', borderTop: '1px solid var(--border)', paddingTop: '1.25rem' }}>
                <button 
                  type="button" 
                  onClick={() => setIsModalOpen(false)}
                  className="btn btn-secondary"
                  style={{ padding: '0.75rem 1.5rem', borderRadius: '10px' }}
                >
                  Cancel
                </button>
                <button 
                  type="submit" 
                  className="btn btn-primary"
                  style={{ padding: '0.75rem 1.75rem', borderRadius: '10px', fontWeight: 600 }}
                >
                  {editingTask ? 'Save Changes' : 'Schedule Task'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
