export interface EventEntry {
  qrId: string;
  name: string;
  eventName: string;
  timestamp: string;
}

export interface EventCategory {
  id: string;
  label: string;
  icon: string;
  color: string;
}

export const EVENT_LIST: EventCategory[] = [
  { id: 'Pot Creation', label: 'Pot Creation', icon: 'emoji_nature', color: '#E67E22' },
  { id: 'Music',        label: 'Music',        icon: 'music_note',   color: '#8E44AD' },
  { id: 'Dance',        label: 'Dance',        icon: 'celebration',  color: '#E91E63' }
];
