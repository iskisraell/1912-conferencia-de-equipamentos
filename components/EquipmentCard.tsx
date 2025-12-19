
import React from 'react';
import { EquipmentState, ConferenceStatus, STATUS_COLORS } from '../types';
import { Maximize2, CheckCircle2, AlertCircle, Wrench, Clock } from 'lucide-react';
import CustomDropdown from './CustomDropdown';

interface EquipmentCardProps {
  equipment: EquipmentState;
  onStatusChange: (numeroEletro: string, status: ConferenceStatus) => void;
  onImageClick: (url: string) => void;
}

const EquipmentCard: React.FC<EquipmentCardProps> = ({ equipment, onStatusChange, onImageClick }) => {
  const isPendente = equipment.status === 'PENDENTE';

  const getStatusIcon = () => {
    switch (equipment.status) {
      case 'OK': return <CheckCircle2 className="w-4 h-4" />;
      case 'LOCALIZACAO': return <AlertCircle className="w-4 h-4" />;
      case 'MANUTENCAO': return <Wrench className="w-4 h-4" />;
      default: return <Clock className="w-4 h-4" />;
    }
  };

  return (
    <div 
      className={`group bg-white rounded-[28px] overflow-hidden transition-all duration-700 flex flex-col border border-black/5
        ${isPendente 
          ? 'opacity-70 grayscale-[0.8] scale-[0.98] blur-[0.2px]' 
          : 'opacity-100 shadow-[0_48px_96px_-24px_rgba(0,0,0,0.08)] scale-100 ring-2 ring-black/5'}`}
    >
      {/* Image Section */}
      <div className="relative h-64 overflow-hidden bg-black/5 group/img">
        <img 
          src={equipment.link_foto} 
          alt={equipment.nome}
          className="w-full h-full object-cover transition-transform duration-1000 group-hover/img:scale-110 cursor-pointer"
          onClick={() => onImageClick(equipment.link_foto)}
          loading="lazy"
        />
        <div className="absolute inset-0 bg-black/30 opacity-0 group-hover/img:opacity-100 transition-opacity flex items-center justify-center pointer-events-none">
           <div className="bg-white p-4 rounded-full shadow-[0_20px_40px_-10px_rgba(0,0,0,0.15)] scale-75 group-hover/img:scale-100 transition-transform duration-500">
             <Maximize2 className="w-6 h-6 text-black" />
           </div>
        </div>
        
        {/* Status Badge Over Image */}
        {!isPendente && (
          <div 
            className="absolute top-4 right-4 flex items-center gap-2 px-3 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest shadow-[0_12px_24px_-6px_rgba(0,0,0,0.15)] backdrop-blur-md"
            style={{ backgroundColor: `${STATUS_COLORS[equipment.status]}CC`, color: equipment.status === 'LOCALIZACAO' ? '#000' : '#fff' }}
          >
            {getStatusIcon()}
            {equipment.status}
          </div>
        )}

        {/* Number Badge */}
        <div className="absolute bottom-4 left-4 bg-black/80 backdrop-blur-md text-white px-4 py-2 rounded-xl text-xs font-black tracking-widest shadow-[0_20px_40px_-10px_rgba(0,0,0,0.3)] border border-white/10">
          {equipment.numero_eletro}
        </div>
      </div>

      {/* Info Section */}
      <div className="p-8 flex-1 flex flex-col relative">
        <div className="mb-8">
           <h3 className="font-black text-xl leading-tight mb-2 line-clamp-2 h-14 tracking-tight text-black/80 group-hover:text-black transition-colors">
            {equipment.nome}
          </h3>
          <div className="w-full h-px bg-black/5 rounded-full mt-4"></div>
        </div>

        {/* Dropdown Container */}
        <div className="mt-auto">
          <label className="text-[10px] font-black uppercase tracking-widest text-black/30 block mb-3 ml-1">
            Definir Situação
          </label>
          <CustomDropdown 
            currentStatus={equipment.status}
            onStatusChange={(status) => onStatusChange(equipment.numero_eletro, status)}
            isPendente={isPendente}
          />
        </div>
      </div>

      {/* Interactive Bottom Glow */}
      {!isPendente && (
        <div 
          className="h-2 w-full animate-pulse opacity-50" 
          style={{ backgroundColor: STATUS_COLORS[equipment.status] }}
        />
      )}
    </div>
  );
};

export default EquipmentCard;
