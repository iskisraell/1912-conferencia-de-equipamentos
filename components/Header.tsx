
import React from 'react';
import Logo from './Logo';

const Header: React.FC = () => {
  return (
    <header className="relative w-full bg-white shadow-[0_4px_12px_rgba(0,0,0,0.03)] z-40 px-4 md:px-8 py-4 flex items-center justify-between border-b border-black/5">
      <div className="flex items-center gap-6">
        <Logo size="medium" />
        <div className="h-10 w-px bg-black/10 hidden md:block"></div>
        <div>
          <h1 className="text-xl font-bold tracking-tight uppercase leading-none mb-1">
            Conferência <span className="text-eletro-orange">Equipamentos</span>
          </h1>
          <p className="text-xs font-semibold text-black/40 uppercase tracking-widest">Painel de Auditoria Institucional</p>
        </div>
      </div>
      
      <div className="hidden sm:flex items-center gap-4">
        <div className="bg-[#FECC14] text-black px-4 py-1.5 rounded-full text-[10px] font-extrabold uppercase tracking-widest">
          Sistema Estável
        </div>
      </div>
    </header>
  );
};

export default Header;
