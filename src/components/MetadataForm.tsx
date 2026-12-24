import React, { useState } from 'react';
import type { QuotationMeta } from '../types/quotation';
import { User, Phone, Calendar, FileText, UserCheck, Mail, Building, ChevronDown, ChevronUp } from 'lucide-react';
import { getActiveUser, isAdminUser, loadErpState } from '../lib/erpStore';

interface MetadataFormProps {
  meta: QuotationMeta;
  onChange: (updated: QuotationMeta) => void;
  onClose?: () => void;
}

export const MetadataForm: React.FC<MetadataFormProps> = ({ meta, onChange, onClose }) => {
  const [isExpanded, setIsExpanded] = useState(true);

  const handleInputChange = (field: keyof QuotationMeta, value: string) => {
    onChange({ ...meta, [field]: value });
  };

  return (
    <div className="no-print glass-card rounded-2xl p-4 sm:p-6 mb-6 shadow-xl border border-slate-800/80">
      <div 
        className="flex items-center justify-between select-none pb-2"
      >
        <div className="flex items-center gap-3 cursor-pointer" onClick={() => setIsExpanded(!isExpanded)}>
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-500/10 text-indigo-400 ring-1 ring-indigo-500/20">
            <FileText className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-white m-0 flex items-center gap-2">
              Quotation & Client Details
              <span className="font-mono text-xs px-2 py-0.5 rounded bg-slate-800 text-indigo-400 border border-slate-700">
                {meta.estimationNo}
              </span>
            </h2>
            <p className="text-xs text-slate-400">
              Client info, estimation reference, location and validity dates
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button 
            type="button"
            onClick={() => setIsExpanded(!isExpanded)}
            className="text-slate-400 hover:text-white p-1.5 rounded-md bg-slate-800/50"
            title={isExpanded ? "Collapse Details" : "Expand Details"}
          >
            {isExpanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
          </button>

          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="text-slate-400 hover:text-rose-400 p-1.5 rounded-md bg-slate-800/50 border border-slate-700 text-xs font-semibold flex items-center gap-1"
              title="Remove Quotation & Client Details Card"
            >
              <span>✕</span>
              <span className="hidden sm:inline">Remove</span>
            </button>
          )}
        </div>
      </div>

      {isExpanded && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-4 pt-4 border-t border-slate-800/80 text-left">
          {/* Estimation Number */}
          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1.5 flex items-center gap-1.5">
              <FileText className="h-3.5 w-3.5 text-slate-500" /> Estimation No.
            </label>
            <input
              type="text"
              value={meta.estimationNo}
              onChange={(e) => handleInputChange('estimationNo', e.target.value)}
              className="w-full rounded-lg bg-slate-900/90 border border-slate-700 px-3 py-2 text-xs font-mono text-cyan-300 focus:border-cyan-500 focus:outline-none focus:ring-1 focus:ring-cyan-500"
              placeholder="EST-2026-001"
            />
          </div>

          {/* Client Name */}
          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1.5 flex items-center gap-1.5">
              <User className="h-3.5 w-3.5 text-slate-500" /> Client Name *
            </label>
            <input
              type="text"
              value={meta.clientName}
              onChange={(e) => handleInputChange('clientName', e.target.value)}
              className="w-full rounded-lg bg-slate-900/90 border border-slate-700 px-3 py-2 text-xs text-slate-100 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              placeholder="e.g. Apex Enterprises / Mr. Rajesh Kumar"
            />
          </div>

          {/* Phone */}
          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1.5 flex items-center gap-1.5">
              <Phone className="h-3.5 w-3.5 text-slate-500" /> Phone Number
            </label>
            <input
              type="text"
              value={meta.clientPhone}
              onChange={(e) => handleInputChange('clientPhone', e.target.value)}
              className="w-full rounded-lg bg-slate-900/90 border border-slate-700 px-3 py-2 text-xs text-slate-100 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              placeholder="+91 98765 43210"
            />
          </div>

          {/* Email */}
          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1.5 flex items-center gap-1.5">
              <Mail className="h-3.5 w-3.5 text-slate-500" /> Email Address
            </label>
            <input
              type="email"
              value={meta.clientEmail}
              onChange={(e) => handleInputChange('clientEmail', e.target.value)}
              className="w-full rounded-lg bg-slate-900/90 border border-slate-700 px-3 py-2 text-xs text-slate-100 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              placeholder="client@example.com"
            />
          </div>

          {/* Date */}
          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1.5 flex items-center gap-1.5">
              <Calendar className="h-3.5 w-3.5 text-slate-500" /> Quotation Date
            </label>
            <input
              type="date"
              value={meta.date}
              onChange={(e) => handleInputChange('date', e.target.value)}
              className="w-full rounded-lg bg-slate-900/90 border border-slate-700 px-3 py-2 text-xs text-slate-100 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            />
          </div>

          {/* Valid Until */}
          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1.5 flex items-center gap-1.5">
              <Calendar className="h-3.5 w-3.5 text-slate-500" /> Valid Until
            </label>
            <input
              type="date"
              value={meta.validUntil}
              onChange={(e) => handleInputChange('validUntil', e.target.value)}
              className="w-full rounded-lg bg-slate-900/90 border border-slate-700 px-3 py-2 text-xs text-slate-100 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            />
          </div>

          {/* Project Location */}
          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1.5 flex items-center gap-1.5">
              <Building className="h-3.5 w-3.5 text-slate-500" /> Project / Site Location
            </label>
            <input
              type="text"
              value={meta.projectLocation}
              onChange={(e) => handleInputChange('projectLocation', e.target.value)}
              className="w-full rounded-lg bg-slate-900/90 border border-slate-700 px-3 py-2 text-xs text-slate-100 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              placeholder="e.g. Villa 14, Green Valley Enclave"
            />
          </div>

          {/* Sales Representative */}
          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1.5 flex items-center gap-1.5">
              <UserCheck className="h-3.5 w-3.5 text-slate-500" /> Sales Representative
            </label>
            {(() => {
              const canEditSalesRep = isAdminUser(getActiveUser(loadErpState()));
              return (
                <input
                  type="text"
                  value={meta.salesPerson}
                  readOnly={!canEditSalesRep}
                  disabled={!canEditSalesRep}
                  title={canEditSalesRep ? undefined : 'Only Admin can change Sales Representative'}
                  onChange={(e) => {
                    if (!canEditSalesRep) return;
                    handleInputChange('salesPerson', e.target.value);
                  }}
                  className={`w-full rounded-lg border px-3 py-2 text-xs focus:outline-none ${
                    canEditSalesRep
                      ? 'bg-slate-900/90 border-slate-700 text-slate-100 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500'
                      : 'bg-slate-900/40 border-slate-800 text-slate-400 cursor-not-allowed'
                  }`}
                  placeholder="Sales Manager Name"
                />
              );
            })()}
          </div>
        </div>
      )}
    </div>
  );
};
