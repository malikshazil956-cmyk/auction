import React, { useState, useEffect } from 'react';
import { Globe } from 'lucide-react';

export const JstClock: React.FC = () => {
  const [jstTime, setJstTime] = useState<string>('');
  const [localTime, setLocalTime] = useState<string>('');
  const [localZone, setLocalZone] = useState<string>('');

  useEffect(() => {
    try {
      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
      setLocalZone(tz);
    } catch {
      setLocalZone('Local');
    }

    const update = () => {
      const now = new Date();

      // Tokyo JST format
      const jstString = now.toLocaleTimeString('en-US', {
        timeZone: 'Asia/Tokyo',
        hour12: false,
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit'
      });
      setJstTime(jstString);

      // Local format
      const localString = now.toLocaleTimeString('en-US', {
        hour12: false,
        hour: '2-digit',
        minute: '2-digit'
      });
      setLocalTime(localString);
    };

    update();
    const interval = setInterval(update, 1000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="hidden lg:flex items-center gap-3 px-3 py-1.5 rounded-lg bg-slate-900/80 border border-slate-800 text-xs font-mono">
      <div className="flex items-center gap-1.5 text-amber-400">
        <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
        <span className="text-slate-400 font-sans font-medium text-[11px]">TOKYO (JST):</span>
        <span className="font-semibold tracking-wider">{jstTime || '--:--:--'}</span>
      </div>
      <div className="h-3 w-[1px] bg-slate-700"></div>
      <div className="flex items-center gap-1.5 text-slate-400">
        <Globe className="w-3 h-3 text-slate-500" />
        <span className="truncate max-w-[90px] text-[11px] font-sans" title={localZone}>{localZone}:</span>
        <span className="text-slate-200">{localTime || '--:--'}</span>
      </div>
    </div>
  );
};
