export type ItemType = 'lost' | 'found';
export type ItemStatus = 'open' | 'returned' | 'hidden';
export type HoldingType = 'with_me' | 'submitted' | '';

export const CATEGORIES = [
  'Electronics',
  'ID Card',
  'Keys',
  'Wallet',
  'Books',
  'Clothing',
  'Bag',
  'Other',
] as const;

export type Category = (typeof CATEGORIES)[number];

export const LOCATIONS = [
  'Main Library',
  'Canteen',
  'Academic Block',
  'Auditorium',
  'Parking Area',
  'Main Gate',
  'Hostel',
  'Sports Ground',
  'Other',
] as const;

export type CampusLocation = (typeof LOCATIONS)[number];

export interface ItemComment {
  id: string;
  name: string;
  text: string;
  createdAt: string;
  studentId?: string;
}

export interface Item {
  id: string;
  type: ItemType;
  title: string;
  category: string;
  description: string;
  location: string;
  date: string;
  name: string;
  email: string;
  phone: string;
  holding: HoldingType;
  place: string;
  department: string;
  photo: string;
  status: ItemStatus;
  createdAt: string;
  likes: number;
  liked: boolean;
  comments: ItemComment[];
  studentId?: string;
  flags?: number;
}

export interface ApiResponse {
  ok: boolean;
  error?: string;
  items?: unknown[];
  isAdmin?: boolean;
}

export interface CreateItemPayload {
  code: string;
  type: ItemType;
  title: string;
  category: string;
  description: string;
  location: string;
  date: string;
  name: string;
  email: string;
  phone: string;
  pin: string;
  image: string;
  holding?: 'with_me' | 'submitted';
  place?: string;
  department?: string;
}

export interface FeedFilters {
  query: string;
  type: 'all' | ItemType;
  category: string;
  date: string;
  location: string;
  status: 'all' | 'open' | 'returned';
}

export type ToastTone = 'info' | 'success' | 'error';

export interface ToastMessage {
  id: string;
  message: string;
  tone: ToastTone;
}

export interface MatchResult {
  item: Item;
  score: number;
}
