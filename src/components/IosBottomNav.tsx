import React from 'react';
import { Sliders, Layers, DollarSign, Printer, Share2, Settings, Bot } from 'lucide-react';

interface IosBottomNavProps {
  itemCount: number;
  grandTotal: number;
  onPrint: () => void;
  onOpenSettings?: () => void;
  onOpenChatGptPlugin?: () => void;
}

export const IosBottomNav: React.FC<IosBottomNavProps> = ({
  itemCount,
  grandTotal,
  onPrint,
  onOpenSettings,
  onOpenChatGptPlugin,
}) => {
  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'National Steel Doors & Windows Quote',
          text: `Commercial Quotation: ${itemCount} items | Grand Total: ₹${grandTotal.toLocaleString('en-IN')}`,
          url: window.location.href,
        });
      } catch {
        // User cancelled or share not supported
      }
    } else {
      alert(`Quotation Summary:\n${itemCount} Items Configured\nGrand Total: ₹${grandTotal.toLocaleString('en-IN')}`);
    }
  };

  return (
    <div className="no-print fixed bottom-0 left-0 right-0 z-50 block md:hidden bg-slate-950/90 backdrop-blur-xl border-t border-slate-800/80 px-2 py-1.5 pb-safe">
      <div className="flex items-center justify-around">
        <button
          type="button"
          onClick={() => scrollToSection('config-form-section')}
          className="flex flex-col items-center justify-center py-1 px-3 text-slate-400 hover:text-cyan-400 active:scale-95 transition-all"
        >
          <Sliders className="h-5 w-5 mb-0.5" />
          <span className="text-[10px] font-medium tracking-tight">Configure</span>
        </button>

        <button
          type="button"
          onClick={() => scrollToSection('quotation-table-section')}
          className="flex flex-col items-center justify-center py-1 px-3 text-slate-400 hover:text-cyan-400 active:scale-95 transition-all relative"
        >
          <Layers className="h-5 w-5 mb-0.5" />
          <span className="text-[10px] font-medium tracking-tight">Items</span>
          {itemCount > 0 && (
            <span className="absolute -top-0.5 right-2 flex h-4 w-4 items-center justify-center rounded-full bg-cyan-500 text-[9px] font-bold text-slate-950">
              {itemCount}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => scrollToSection('commercials-summary-section')}
          className="flex flex-col items-center justify-center py-1 px-3 text-slate-400 hover:text-cyan-400 active:scale-95 transition-all"
        >
          <DollarSign className="h-5 w-5 mb-0.5" />
          <span className="text-[10px] font-medium tracking-tight">Terms</span>
        </button>

        <button
          type="button"
          onClick={onPrint}
          className="flex flex-col items-center justify-center py-1 px-3 text-slate-400 hover:text-indigo-400 active:scale-95 transition-all"
        >
          <Printer className="h-5 w-5 mb-0.5 text-indigo-400" />
          <span className="text-[10px] font-medium tracking-tight text-indigo-300">PDF</span>
        </button>

        {onOpenChatGptPlugin && (
          <button
            type="button"
            onClick={onOpenChatGptPlugin}
            className="flex flex-col items-center justify-center py-1 px-2.5 text-emerald-400 hover:text-emerald-300 active:scale-95 transition-all"
          >
            <Bot className="h-5 w-5 mb-0.5 text-emerald-400" />
            <span className="text-[10px] font-medium tracking-tight text-emerald-300">ChatGPT</span>
          </button>
        )}

        {onOpenSettings && (
          <button
            type="button"
            onClick={onOpenSettings}
            className="flex flex-col items-center justify-center py-1 px-3 text-slate-400 hover:text-cyan-400 active:scale-95 transition-all"
          >
            <Settings className="h-5 w-5 mb-0.5 text-cyan-400" />
            <span className="text-[10px] font-medium tracking-tight text-cyan-300">Settings</span>
          </button>
        )}

        <button
          type="button"
          onClick={handleShare}
          className="flex flex-col items-center justify-center py-1 px-3 text-slate-400 hover:text-emerald-400 active:scale-95 transition-all"
        >
          <Share2 className="h-5 w-5 mb-0.5 text-emerald-400" />
          <span className="text-[10px] font-medium tracking-tight text-emerald-300">Share</span>
        </button>
      </div>
    </div>
  );
};
