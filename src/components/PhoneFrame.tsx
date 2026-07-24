import React, { useState, useEffect } from 'react';
import { Wifi, Battery, Signal } from 'lucide-react';

interface PhoneFrameProps {
  children: React.ReactNode;
}

export default function PhoneFrame({ children }: PhoneFrameProps) {
  const [time, setTime] = useState('09:41');

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      let hours = now.getHours();
      const minutes = String(now.getMinutes()).padStart(2, '0');
      const ampm = hours >= 12 ? 'PM' : 'AM';
      hours = hours % 12;
      hours = hours ? hours : 12; // 0시 -> 12시
      setTime(`${hours}:${minutes} ${ampm}`);
    };

    updateTime();
    const interval = setInterval(updateTime, 60000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="min-h-screen bg-slate-900 flex items-center justify-center p-0 md:p-6 select-none font-sans overflow-hidden">
      {/* Outer Phone Mockup for Desktop */}
      <div 
        className="relative w-full max-w-[430px] h-screen md:h-[900px] bg-[#F8FAFC] md:rounded-[48px] overflow-hidden md:border-[12px] md:border-slate-800 md:shadow-[0_25px_60px_-15px_rgba(0,0,0,0.6)] flex flex-col transition-all duration-300"
        style={{
          boxShadow: '0 0 0 1px rgba(255, 255, 255, 0.05), 0 25px 60px -15px rgba(0, 0, 0, 0.6)'
        }}
      >
        {/* Dynamic Status Bar */}
        <div className="sticky top-0 z-50 h-11 bg-[#F8FAFC]/85 backdrop-blur-md px-6 flex items-center justify-between text-slate-800 text-[13px] font-semibold">
          <div className="flex items-center tracking-tight">
            <span>{time}</span>
          </div>

          {/* Dynamic Island/Notch Mockup */}
          <div className="absolute left-1/2 -translate-x-1/2 top-2 w-[110px] h-[28px] bg-black rounded-full hidden md:block" />

          <div className="flex items-center gap-1.5">
            <Signal className="w-3.5 h-3.5 stroke-[2.2]" />
            <Wifi className="w-3.5 h-3.5 stroke-[2.2]" />
            <div className="relative flex items-center">
              <Battery className="w-[19px] h-[19px] stroke-[2.2] text-slate-800" />
            </div>
          </div>
        </div>

        {/* Real App Container */}
        <div className="flex-1 overflow-y-auto flex flex-col relative" id="app-viewport">
          {children}
        </div>

        {/* Home Indicator Bar for iOS feel on Desktop */}
        <div className="h-6 bg-white shrink-0 hidden md:flex items-center justify-center pb-2">
          <div className="w-[130px] h-[5px] bg-slate-300 rounded-full" />
        </div>
      </div>
    </div>
  );
}
