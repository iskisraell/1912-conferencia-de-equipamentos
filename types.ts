
export interface Equipment {
  numero_eletro: string;
  nome: string;
  link_foto: string;
}

export type ConferenceStatus = 'PENDENTE' | 'OK' | 'LOCALIZACAO' | 'MANUTENCAO';

export interface EquipmentState extends Equipment {
  status: ConferenceStatus;
}

// Colors as specified in the prompt
export const STATUS_COLORS = {
  PENDENTE: '#e2e8f0', // Neutral Slate/Gray for inactive
  OK: '#31b11c',         // Green
  LOCALIZACAO: '#ffc400', // Yellow
  MANUTENCAO: '#dc3545',  // Red
};

export const STATUS_LABELS: Record<ConferenceStatus, string> = {
  PENDENTE: 'Pendente',
  OK: 'OK',
  LOCALIZACAO: 'Localização',
  MANUTENCAO: 'Manutenção',
};
