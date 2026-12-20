import React from 'react';
import { X, ArrowLeft } from 'lucide-react';
import LeadProApp from '../crm/LeadProApp.jsx';
import '../crm/index.css';
import '../crm/zoho-theme.css';
import type { ErpUser } from '../lib/erpStore';
import type { SavedEstimationRecord } from '../types/priceMaster';

interface CrmModuleProps {
  activeUser: ErpUser;
  allUsers?: ErpUser[];
  savedEstimations?: SavedEstimationRecord[];
  onOpenEstimationByPhone?: (phone: string, clientName?: string) => void;
  onClose?: () => void;
}

export const CrmModule: React.FC<CrmModuleProps> = ({
  activeUser,
  allUsers = [],
  savedEstimations = [],
  onOpenEstimationByPhone,
  onClose,
}) => {
  const crmUser = {
    id: activeUser.id,
    name: activeUser.name,
    email: activeUser.email || `${activeUser.username || 'user'}@nationalsteel.local`,
    role: activeUser.role === 'Admin' ? 'admin' : activeUser.role.toLowerCase(),
    erpRole: activeUser.role,
  };
  const crmUsers = allUsers.map((u) => ({
    id: u.id,
    name: u.name,
    role: u.role,
  }));

  return (
    <div className="crm-pro-root relative min-h-screen w-full overflow-x-hidden bg-[#f3f6fc]">
      {onClose && (
        <button
          type="button"
          onClick={onClose}
          title="Close CRM & Return to ERP"
          className="fixed bottom-5 left-4 z-[9999] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900/95 hover:bg-rose-600 text-white text-xs font-extrabold shadow-xl border border-white/15 transition-colors cursor-pointer"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to ERP</span>
          <X className="h-3.5 w-3.5 ml-0.5 opacity-80" />
        </button>
      )}
      <LeadProApp
        currentUser={crmUser}
        allUsers={crmUsers}
        savedEstimations={savedEstimations}
        onOpenEstimationByPhone={onOpenEstimationByPhone}
      />
    </div>
  );
};
