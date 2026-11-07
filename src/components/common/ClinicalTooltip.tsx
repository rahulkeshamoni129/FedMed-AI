import React, { useState } from 'react';
import { HelpCircle } from 'lucide-react';

interface TooltipProps {
  content: string | React.ReactNode;
  children: React.ReactNode;
  title?: string;
  position?: 'top' | 'bottom' | 'left' | 'right';
}

export const ClinicalTooltip: React.FC<TooltipProps> = ({ 
  content, 
  children, 
  title,
  position = 'top' 
}) => {
  const [isVisible, setIsVisible] = useState(false);

  const getPositionClasses = () => {
    switch (position) {
      case 'bottom':
        return 'top-full left-1/2 -translate-x-1/2 mt-2';
      case 'left':
        return 'right-full top-1/2 -translate-y-1/2 mr-2';
      case 'right':
        return 'left-full top-1/2 -translate-y-1/2 ml-2';
      case 'top':
      default:
        return 'bottom-full left-1/2 -translate-x-1/2 mb-2';
    }
  };

  return (
    <span 
      className="relative inline-flex items-center"
      onMouseEnter={() => setIsVisible(true)}
      onMouseLeave={() => setIsVisible(false)}
    >
      {children}
      {isVisible && (
        <span 
          role="tooltip"
          className={`absolute z-50 w-72 p-3 text-xs rounded-lg shadow-2xl pointer-events-none transition-all duration-150 animate-in fade-in zoom-in-95 
            bg-slate-900/95 border border-cyan-500/30 text-slate-200 backdrop-blur-md ${getPositionClasses()}`}
        >
          {title && (
            <div className="font-semibold text-cyan-400 mb-1 flex items-center gap-1.5 border-b border-slate-700/60 pb-1">
              <HelpCircle className="w-3.5 h-3.5 text-cyan-400" />
              {title}
            </div>
          )}
          <div className="leading-relaxed font-sans text-slate-300 font-normal">
            {content}
          </div>
        </span>
      )}
    </span>
  );
};

