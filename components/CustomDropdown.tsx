
import React, { useState, useRef, useEffect } from 'react';
import { ConferenceStatus, STATUS_COLORS } from '../types';
import { ChevronDown, CheckCircle2, AlertCircle, Wrench, Clock, Check } from 'lucide-react';

interface CustomDropdownProps {
  currentStatus: ConferenceStatus;
  onStatusChange: (status: ConferenceStatus) => void;
  isPendente: boolean;
}

const CustomDropdown: React.FC<CustomDropdownProps> = ({ currentStatus, onStatusChange, isPendente }) => {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const options: { value: ConferenceStatus; icon: React.ReactNode; label: string }[] = [
    { value: 'PENDENTE', icon: <Clock className="w-4 h-4" />, label: 'Pendente de Análise' },
    { value: 'OK', icon: <CheckCircle2 className="w-4 h-4" />, label: 'OK' },
    { value: 'LOCALIZACAO', icon: <AlertCircle className="w-4 h-4" />, label: 'Localização' },
    { value: 'MANUTENCAO', icon: <Wrench className="w-4 h-4" />, label: 'Manutenção' },
  ];

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSelect = (status: ConferenceStatus) => {
    onStatusChange(status);
    setIsOpen(false);
  };

  const selectedOption = options.find(opt => opt.value === currentStatus);

  return (
    <div className="relative w-full" ref={dropdownRef}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        style={{
          backgroundColor: STATUS_COLORS[currentStatus],
          color: currentStatus === 'LOCALIZACAO' ? '#000' : (currentStatus === 'PENDENTE' ? 'rgba(0,0,0,0.4)' : '#fff'),
          boxShadow: isPendente ? 'none' : `0 20px 40px -10px ${STATUS_COLORS[currentStatus]}44`
        }}
        className={`w-full flex items-center justify-between px-5 py-4 rounded-2xl font-black text-[11px] tracking-widest uppercase cursor-pointer transition-all duration-300 border-none outline-none group/btn
          ${isPendente ? 'hover:bg-black/5 ring-1 ring-black/5' : 'hover:brightness-110 active:scale-[0.98]'}
          ${isOpen ? 'ring-2 ring-black/20' : ''}`}
      >
        <div className="flex items-center gap-3">
          <span className="opacity-70 group-hover/btn:scale-110 transition-transform">
            {selectedOption?.icon}
          </span>
          <span>{selectedOption?.label}</span>
        </div>
        <ChevronDown className={`w-5 h-5 transition-transform duration-500 ${isOpen ? 'rotate-180' : ''} ${currentStatus === 'LOCALIZACAO' || currentStatus === 'PENDENTE' ? 'text-black/30' : 'text-white/40'}`} />
      </button>

      {/* Options Dropdown with Slide Animations */}
      <div 
        className={`absolute z-50 bottom-full left-0 w-full mb-3 bg-white/95 backdrop-blur-xl rounded-[24px] shadow-[0_48px_96px_-24px_rgba(0,0,0,0.2)] border border-black/5 overflow-hidden transition-all duration-500 ease-[cubic-bezier(0.23,1,0.32,1)]
          ${isOpen 
            ? 'opacity-100 translate-y-0 pointer-events-auto visible' 
            : 'opacity-0 translate-y-4 pointer-events-none invisible'}`}
      >
        <div className="p-2 space-y-1">
          {options.map((option) => (
            <button
              key={option.value}
              onClick={() => handleSelect(option.value)}
              className={`w-full flex items-center justify-between px-4 py-4 rounded-xl transition-all duration-200 group/item
                ${currentStatus === option.value 
                  ? 'bg-black/5 text-black' 
                  : 'text-black/60 hover:bg-black/5 hover:text-black'}`}
            >
              <div className="flex items-center gap-4">
                <div 
                  className="w-10 h-10 rounded-full flex items-center justify-center transition-transform group-hover/item:scale-110"
                  style={{ 
                    backgroundColor: `${STATUS_COLORS[option.value]}20`,
                    color: STATUS_COLORS[option.value]
                  }}
                >
                  {option.icon}
                </div>
                <span className="text-sm font-black uppercase tracking-tight">{option.label}</span>
              </div>
              {currentStatus === option.value && (
                <div className="bg-black text-white p-1 rounded-full scale-75">
                  <Check className="w-3 h-3" />
                </div>
              )}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

export default CustomDropdown;
