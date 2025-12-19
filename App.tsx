import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { Equipment, EquipmentState, ConferenceStatus } from './types';
import EquipmentCard from './components/EquipmentCard';
import Header from './components/Header';
import ImageModal from './components/ImageModal';
import { Download, Loader2, Search, CheckCircle2, AlertCircle, Wrench, RefreshCw } from 'lucide-react';
import ExcelJS from 'exceljs';
import { saveAs } from 'file-saver';
import { StorageManager } from './utils/storage';
import { STORAGE_KEYS } from './constants';

const API_ENDPOINT = 'https://script.google.com/macros/s/AKfycbx80yZ75oHHNtC0CdklwEb03dmMo3ztqtx-tUEOR5UfLMi8Zp5DvJUMQSHTijmvUA7a/exec';

const App: React.FC = () => {
  const [data, setData] = useState<EquipmentState[]>([]);
  const [loading, setLoading] = useState(true);
  const [isSyncing, setIsSyncing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [visibleCount, setVisibleCount] = useState(24);
  const sentinelRef = useRef<HTMLDivElement>(null);

  const ITEMS_PER_BATCH = 24;

  // Load Initial Data (Cache first, then API)
  useEffect(() => {
    const initializeData = async () => {
      try {
        setLoading(true);
        
        // 1. Try to load from cache immediately
        const cachedData = StorageManager.load<Equipment[]>(STORAGE_KEYS.API_CACHE);
        const savedProgress = StorageManager.loadProgress();

        if (cachedData) {
          const initialData: EquipmentState[] = cachedData.map(item => ({
            ...item,
            status: (savedProgress[item.numero_eletro] as ConferenceStatus) || 'PENDENTE'
          }));
          setData(initialData);
          setLoading(false); // Show cached data immediately
        }

        // 2. Fetch fresh data from API
        setIsSyncing(true);
        const response = await fetch(API_ENDPOINT);
        if (!response.ok) throw new Error('Falha ao carregar dados da API');
        const json: Equipment[] = await response.json();
        
        // 3. Save to cache
        StorageManager.save(STORAGE_KEYS.API_CACHE, json);

        // 4. Update state with fresh data + preserved progress
        const currentProgress = StorageManager.loadProgress(); // Reload to be sure
        const freshData: EquipmentState[] = json.map(item => ({
          ...item,
          status: (currentProgress[item.numero_eletro] as ConferenceStatus) || 'PENDENTE'
        }));
        
        setData(freshData);
        setError(null);
      } catch (err) {
        if (data.length === 0) {
          setError(err instanceof Error ? err.message : 'Erro desconhecido');
        }
        console.error('Sync error:', err);
      } finally {
        setLoading(false);
        setIsSyncing(false);
      }
    };

    initializeData();
  }, []);

  const handleStatusChange = useCallback((numeroEletro: string, status: ConferenceStatus) => {
    setData(prev => {
      const newData = prev.map(item => 
        item.numero_eletro === numeroEletro ? { ...item, status } : item
      );
      
      // Persist the status change
      const currentProgress = StorageManager.loadProgress();
      currentProgress[numeroEletro] = status;
      StorageManager.saveProgress(currentProgress);
      
      return newData;
    });
  }, []);

  const handleExport = async () => {
    const completedItems = data.filter(item => item.status !== 'PENDENTE');
    if (completedItems.length === 0) {
      alert('Selecione o status de pelo menos um equipamento antes de exportar.');
      return;
    }

    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('Relatório Eletromidia');

    // 1. Column Configuration (Widths and Keys only, NO automatic headers)
    // Automatic headers from worksheet.columns often overwrite row 1 if defined after.
    worksheet.columns = [
      { key: 'id', width: 22 },
      { key: 'name', width: 65 },
      { key: 'status', width: 20 },
      { key: 'url', width: 40 },
      { key: 'date', width: 28 },
    ];

    // 2. BRAND TITLE (Row 1-2)
    worksheet.mergeCells('A1:E2');
    const titleCell = worksheet.getCell('A1');
    titleCell.value = 'RELATÓRIO DE CONFERÊNCIA DE EQUIPAMENTOS';
    titleCell.font = { name: 'Rethink Sans', size: 20, bold: true, color: { argb: 'FFFFFFFF' } };
    titleCell.alignment = { vertical: 'middle', horizontal: 'center' };
    titleCell.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FFFF4F00' } // Brand Orange
    };

    // 3. METADATA SECTION (Rows 3-5)
    worksheet.getCell('A3').value = 'Empresa:';
    worksheet.getCell('B3').value = 'Eletromidia S.A.';
    worksheet.getCell('A4').value = 'Data do Relatório:';
    worksheet.getCell('B4').value = new Date().toLocaleString('pt-BR');
    worksheet.getCell('A5').value = 'Total Conferido:';
    worksheet.getCell('B5').value = completedItems.length;

    // Style Metadata Labels
    ['A3', 'A4', 'A5', 'A6'].forEach(cellId => {
      const cell = worksheet.getCell(cellId);
      cell.font = { name: 'Rethink Sans', bold: true, color: { argb: 'FF4F00' } };
    });

    // 4. COLUMN HEADERS (Row 7 - Manually styled)
    const headerRow = worksheet.getRow(7);
    headerRow.values = ['Nº ELETRO', 'EQUIPAMENTO', 'SITUAÇÃO', 'URL FOTO (EVIDÊNCIA)', 'DATA CONFERÊNCIA'];
    headerRow.height = 30;
    headerRow.eachCell((cell) => {
      cell.font = { name: 'Rethink Sans', bold: true, color: { argb: 'FFFFFFFF' }, size: 12 };
      cell.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FF000000' } // Black
      };
      cell.alignment = { vertical: 'middle', horizontal: 'center' };
      cell.border = {
        top: { style: 'medium', color: { argb: 'FFFF4F00' } },
        bottom: { style: 'medium', color: { argb: 'FFFF4F00' } },
        left: { style: 'thin', color: { argb: 'FFFFFFFF' } },
        right: { style: 'thin', color: { argb: 'FFFFFFFF' } }
      };
    });

    // 5. DATA ROWS
    completedItems.forEach((item, index) => {
      const rowData = {
        id: item.numero_eletro,
        name: item.nome,
        status: item.status,
        url: { text: '🔗 Ver Evidência no Navegador', hyperlink: item.link_foto },
        date: new Date().toLocaleString('pt-BR')
      };
      
      const row = worksheet.addRow(rowData);
      row.height = 25;

      // Alternating row colors (using LIGHT_GRAY: #f3f6f4)
      const bgColor = index % 2 !== 0 ? 'FFF3F6F4' : 'FFFFFFFF';
      
      row.eachCell((cell, colNumber) => {
        cell.font = { name: 'Rethink Sans', size: 10 };
        cell.fill = {
          type: 'pattern',
          pattern: 'solid',
          fgColor: { argb: bgColor }
        };
        cell.border = {
          bottom: { style: 'thin', color: { argb: 'FFE0E0E0' } }
        };
        cell.alignment = { vertical: 'middle' };

        // Center specific columns for better readability
        if ([1, 3, 5].includes(colNumber)) {
          cell.alignment = { horizontal: 'center', vertical: 'middle' };
        }

        // Status Colors & Formatting
        if (colNumber === 3) {
          let color = 'FF000000';
          if (item.status === 'OK') color = 'FF3D7700'; // Green
          if (item.status === 'LOCALIZACAO') color = 'FFFECC14'; // Yellow
          if (item.status === 'MANUTENCAO') color = 'FFFF0000'; // Red
          cell.font = { name: 'Rethink Sans', bold: true, color: { argb: color } };
        }

        // Link Styling
        if (colNumber === 4) {
          cell.font = { name: 'Rethink Sans', color: { argb: 'FF4E18FF' }, underline: true };
          cell.alignment = { horizontal: 'center', vertical: 'middle' };
        }
      });
    });

    // 6. FINAL TOUCHES/ENHANCEMENTS
    worksheet.autoFilter = 'A7:E7';
    worksheet.views = [{ 
      state: 'frozen', 
      xSplit: 0, 
      ySplit: 7, 
      activePane: 'bottomLeft' 
    }];

    // Add a simple institutional footer
    const lastRowIndex = completedItems.length + 9;
    worksheet.mergeCells(`A${lastRowIndex}:E${lastRowIndex}`);
    const footerCell = worksheet.getCell(`A${lastRowIndex}`);
    footerCell.value = 'Eletromidia S.A. | Departamento de Tecnologia e Operações';
    footerCell.font = { name: 'Rethink Sans', italic: true, size: 9, color: { argb: 'FF999999' } };
    footerCell.alignment = { horizontal: 'center' };

    // Generate Excel File
    const buffer = await workbook.xlsx.writeBuffer();
    const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    saveAs(blob, `Eletromidia_Conferencia_${new Date().toISOString().split('T')[0]}.xlsx`);
  };

  const filteredData = useMemo(() => {
    return data.filter(item => 
      item.numero_eletro.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.nome.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [data, searchTerm]);

  const visibleData = useMemo(() => {
    return filteredData.slice(0, visibleCount);
  }, [filteredData, visibleCount]);

  const hasMore = visibleCount < filteredData.length;

  // Reset visible items when search filter changes
  useEffect(() => {
    setVisibleCount(ITEMS_PER_BATCH);
  }, [searchTerm]);

  // Infinite scroll observer
  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && visibleCount < filteredData.length) {
          setVisibleCount(prev => Math.min(prev + ITEMS_PER_BATCH, filteredData.length));
        }
      },
      { rootMargin: '400px', threshold: 0.1 }
    );

    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [visibleCount, filteredData.length]);

  const stats = useMemo(() => {
    const total = data.length;
    const ok = data.filter(item => item.status === 'OK').length;
    const loc = data.filter(item => item.status === 'LOCALIZACAO').length;
    const man = data.filter(item => item.status === 'MANUTENCAO').length;
    const completed = ok + loc + man;
    const percentage = total > 0 ? Math.round((completed / total) * 100) : 0;
    
    return { total, completed, ok, loc, man, percentage };
  }, [data]);

  return (
    <div className="min-h-screen flex flex-col selection:bg-[#FF4F00] selection:text-white">
      <Header />

      <main className="flex-1 container mx-auto px-4 md:px-8 py-8 max-w-[1600px]">
        {/* Stats Dashboard */}
        {!loading && !error && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
            <div className="bg-white p-4 rounded-2xl shadow-[0_8px_16px_-4px_rgba(0,0,0,0.05)] border border-black/5">
              <p className="text-[10px] font-bold uppercase tracking-widest text-black/40 mb-1">Total Analisar</p>
              <p className="text-2xl font-black">{stats.total}</p>
            </div>
            <div className="bg-white p-4 rounded-2xl shadow-[0_8px_16px_-4px_rgba(0,0,0,0.05)] border border-black/5">
              <p className="text-[10px] font-bold uppercase tracking-widest text-[#31b11c] mb-1">Status OK</p>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-[#31b11c]" />
                <p className="text-2xl font-black text-[#31b11c]">{stats.ok}</p>
              </div>
            </div>
            <div className="bg-white p-4 rounded-2xl shadow-[0_8px_16px_-4px_rgba(0,0,0,0.05)] border border-black/5">
              <p className="text-[10px] font-bold uppercase tracking-widest text-[#ffc400] mb-1">Localização</p>
              <div className="flex items-center gap-2">
                <AlertCircle className="w-5 h-5 text-[#ffc400]" />
                <p className="text-2xl font-black text-[#ffc400]">{stats.loc}</p>
              </div>
            </div>
            <div className="bg-white p-4 rounded-2xl shadow-[0_8px_16px_-4px_rgba(0,0,0,0.05)] border border-black/5">
              <p className="text-[10px] font-bold uppercase tracking-widest text-[#dc3545] mb-1">Manutenção</p>
              <div className="flex items-center gap-2">
                <Wrench className="w-5 h-5 text-[#dc3545]" />
                <p className="text-2xl font-black text-[#dc3545]">{stats.man}</p>
              </div>
            </div>
          </div>
        )}

        {/* Search and Action Bar */}
        <div className="flex flex-col lg:flex-row justify-between items-center mb-10 gap-6">
          <div className="relative w-full lg:w-[500px]">
            <Search className="absolute left-5 top-1/2 -translate-y-1/2 text-black/30 w-5 h-5" />
            <input 
              type="text"
              placeholder="Digite o Nº Eletro ou parte do nome..."
              className="w-full pl-14 pr-14 py-5 rounded-2xl border-none ring-1 ring-black/5 focus:ring-4 focus:ring-[#FF4F00]/10 outline-none transition-all shadow-[0_24px_48px_-12px_rgba(0,0,0,0.08)] bg-white text-lg font-medium"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
            {isSyncing && (
              <div className="absolute right-5 top-1/2 -translate-y-1/2 flex items-center gap-2">
                <RefreshCw className="w-5 h-5 text-eletro-orange animate-spin" />
                <span className="hidden sm:inline text-[9px] font-black uppercase tracking-widest text-[#FF4F00]">Sincronizando</span>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-center gap-6 w-full lg:w-auto">
            <div className="flex flex-col items-end">
              <div className="flex items-center gap-3 mb-1">
                <span className="text-[10px] font-black uppercase tracking-widest text-black/40">Progresso Geral</span>
                <span className="text-sm font-black text-eletro-orange">{stats.percentage}%</span>
              </div>
              <div className="w-48 h-2.5 bg-black/10 rounded-full overflow-hidden">
                <div 
                  className="h-full bg-eletro-orange transition-all duration-700 ease-out" 
                  style={{ width: `${stats.percentage}%` }}
                ></div>
              </div>
              <div className="flex justify-between items-center w-48 mt-1">
                <span className="text-[10px] font-bold text-black/30">{stats.completed} de {stats.total} concluídos</span>
                <span className="text-[9px] font-black text-black/20 uppercase tracking-tighter">Vista: {visibleData.length}</span>
              </div>
            </div>

            <button 
              onClick={handleExport}
              disabled={stats.completed === 0}
              className={`group flex items-center justify-center gap-3 px-10 py-5 rounded-2xl font-black uppercase tracking-widest text-sm transition-all
                ${stats.completed > 0 
                  ? 'bg-eletro-orange text-black hover:bg-orange-600 hover:scale-[1.02] active:scale-95 shadow-[0_24px_48px_-12px_rgba(255,79,0,0.25)]' 
                  : 'bg-black/5 text-black/20 cursor-not-allowed border border-black/5'}`}
            >
              <Download className={`w-5 h-5 transition-transform ${stats.completed > 0 ? 'group-hover:-translate-y-1' : ''}`} />
              Exportar XLSX
            </button>
          </div>
        </div>

        {/* Loading State */}
        {loading && (
          <div className="flex flex-col items-center justify-center py-32 gap-6 bg-white/50 rounded-[40px] border-2 border-dashed border-black/5">
            <div className="relative">
               <div className="w-16 h-16 border-4 border-eletro-orange/20 border-t-eletro-orange rounded-full animate-spin"></div>
               <div className="absolute inset-0 flex items-center justify-center">
                 <div className="w-2 h-2 bg-eletro-orange rounded-full animate-ping"></div>
               </div>
            </div>
            <div className="text-center">
              <p className="text-xl font-black uppercase tracking-tight">Sincronizando Dados</p>
              <p className="text-sm text-black/40 font-bold uppercase tracking-widest mt-1">Aguarde um momento...</p>
            </div>
          </div>
        )}

        {/* Error State */}
        {error && (
          <div className="bg-red-50 border-2 border-red-100 p-12 rounded-[32px] text-center max-w-2xl mx-auto shadow-[0_48px_96px_-24px_rgba(0,0,0,0.15)]">
            <div className="w-20 h-20 bg-red-100 text-red-600 rounded-full flex items-center justify-center mx-auto mb-6">
              <AlertCircle className="w-10 h-10" />
            </div>
            <h2 className="text-3xl font-black text-red-900 mb-3 tracking-tight">Conexão Interrompida</h2>
            <p className="text-red-700/70 font-medium mb-8 text-lg">{error}</p>
            <button 
              onClick={() => {
                StorageManager.clearAll();
                window.location.reload();
              }}
              className="bg-red-600 text-white px-10 py-4 rounded-2xl font-black uppercase tracking-widest text-sm hover:bg-red-700 transition-colors shadow-[0_20px_40px_-10px_rgba(220,53,69,0.3)]"
            >
              Tentar Reconectar
            </button>
          </div>
        )}

        {/* Grid of Cards */}
        {!loading && !error && (
          <>
            {filteredData.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8">
                {visibleData.map((item) => (
                  <EquipmentCard 
                    key={item.numero_eletro}
                    equipment={item}
                    onStatusChange={handleStatusChange}
                    onImageClick={(url) => setSelectedImage(url)}
                  />
                ))}
                
                {/* Scroll Sentinel */}
                <div ref={sentinelRef} className="col-span-full py-12 flex flex-col items-center justify-center gap-4">
                  {hasMore ? (
                    <>
                      <div className="flex items-center gap-3 text-black/40">
                        <Loader2 className="w-6 h-6 animate-spin text-eletro-orange" />
                        <p className="text-sm font-black uppercase tracking-[0.2em]">Carregando mais Equipamentos</p>
                      </div>
                      <p className="text-[10px] text-black/20 font-bold uppercase tracking-widest">
                        Exibindo {visibleData.length} de {filteredData.length} resultados encontrados
                      </p>
                    </>
                  ) : filteredData.length > 0 && (
                    <div className="w-full flex flex-col items-center">
                      <div className="w-12 h-1 bg-black/5 rounded-full mb-4"></div>
                      <p className="text-[10px] text-black/20 font-black uppercase tracking-[0.3em]">
                        Fim da listagem • {filteredData.length} itens encontrados
                      </p>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="text-center py-32 bg-white/40 rounded-[40px] border-4 border-dotted border-black/5">
                <Search className="w-16 h-16 text-black/10 mx-auto mb-6" />
                <p className="text-2xl text-black/40 font-black tracking-tight mb-2">Sem resultados para "{searchTerm}"</p>
                <p className="text-sm text-black/30 font-bold uppercase tracking-widest">Tente outro número ou nome de equipamento</p>
                <button 
                  onClick={() => setSearchTerm('')}
                  className="mt-8 text-eletro-orange font-black uppercase tracking-widest text-xs hover:underline"
                >
                  Limpar Busca
                </button>
              </div>
            )}
          </>
        )}
      </main>

      {/* Footer Branding */}
      <footer className="mt-20 py-12 bg-black text-white relative overflow-hidden">
        <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-eletro-orange via-purple-600 to-pink-500 opacity-50"></div>
        <div className="container mx-auto px-8 flex flex-col md:flex-row justify-between items-center gap-8">
          <div className="opacity-40 grayscale brightness-200 scale-75 origin-left">
            <Header /> {/* Reusing visual parts if needed, or simple text logo */}
          </div>
          <div className="text-center md:text-right">
            <p className="text-[10px] tracking-[0.3em] uppercase font-black text-white/40 mb-2">
              Departamento de Tecnologia e Operações
            </p>
            <p className="text-xs font-bold text-white/60">
              Eletromidia S.A. &copy; {new Date().getFullYear()} — Todos os direitos reservados.
            </p>
          </div>
        </div>
      </footer>

      {/* Image Modal */}
      {selectedImage && (
        <ImageModal 
          imageUrl={selectedImage} 
          onClose={() => setSelectedImage(null)} 
        />
      )}
    </div>
  );
};

export default App;
