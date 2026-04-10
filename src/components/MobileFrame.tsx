import React from 'react';

interface MobileFrameProps {
  children: React.ReactNode;
}

export const MobileFrame: React.FC<MobileFrameProps> = ({ children }) => {
  return (
    <div className="min-h-screen bg-zinc-950 flex items-center justify-center p-4 font-sans">
      <div className="relative w-full max-w-[400px] aspect-[9/19.5] bg-zinc-900 rounded-[3rem] border-[8px] border-zinc-800 shadow-2xl overflow-hidden flex flex-col">
        {/* Notch */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-32 h-6 bg-zinc-800 rounded-b-2xl z-50"></div>
        
        {/* Content */}
        <div className="flex-1 overflow-y-auto scrollbar-hide pt-8">
          {children}
        </div>
        
        {/* Home Indicator */}
        <div className="h-8 flex items-center justify-center bg-zinc-900">
          <div className="w-32 h-1.5 bg-zinc-700 rounded-full"></div>
        </div>
      </div>
    </div>
  );
};
