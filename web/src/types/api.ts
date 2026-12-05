export type UserRole = 'farmer' | 'advisor' | 'seller' | 'worker' | 'admin';

export interface User {
  id: number;
  full_name: string;
  email: string;
  phone_number: string;
  role: UserRole;
  is_active?: number;
  created_at?: string;
}

export interface FarmerProfile {
  id: number;
  user_id: number;
  location?: string | null;
  preferred_language?: string;
  bio?: string | null;
}

export interface Farm {
  id: number;
  farmer_id: number;
  name: string;
  farm_type?: string | null;
  location?: string | null;
  latitude?: number | string | null;
  longitude?: number | string | null;
  size_hectares?: number | string | null;
  notes?: string | null;
  created_at?: string;
}

export interface Animal {
  id: number;
  farm_id: number;
  farmer_id: number;
  farm_name?: string;
  name?: string | null;
  tag_id?: string | null;
  species: string;
  breed?: string | null;
  sex?: string | null;
  birth_date?: string | null;
  weight_kg?: number | string | null;
  status: string;
  notes?: string | null;
  created_at?: string;
}

export interface HealthRecord {
  id: number;
  animal_id: number;
  record_type: string;
  description: string;
  diagnosis?: string | null;
  treatment?: string | null;
  medication?: string | null;
  dosage?: string | null;
  administered_by?: string | null;
  record_date: string;
  next_due_date?: string | null;
  notes?: string | null;
}

export interface FeedRecord {
  id: number;
  animal_id: number;
  feed_type: string;
  quantity_kg?: number | string | null;
  frequency?: string | null;
  feed_date: string;
  notes?: string | null;
}

export interface BreedingRecord {
  id: number;
  animal_id: number;
  sire_id?: number | null;
  breeding_date: string;
  method?: string | null;
  expected_birth?: string | null;
  actual_birth?: string | null;
  offspring_count?: number | null;
  outcome?: string | null;
  notes?: string | null;
}

export interface AiConversation {
  id: number;
  farmer_id: number;
  title?: string | null;
  animal_id?: number | null;
  animal_species?: string | null;
  animal_name?: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface AiMessage {
  id?: number;
  conversation_id?: number;
  role: 'user' | 'assistant';
  content: string;
  risk_level?: 'low' | 'medium' | 'high' | string | null;
  sources?: string[] | string | null;
  recommend_advisor?: boolean | number;
  created_at?: string;
}

export interface Advisor {
  id: number;
  user_id: number;
  full_name: string;
  email?: string;
  phone_number?: string;
  specialization?: string | null;
  experience_years?: number | null;
  location?: string | null;
  service_area?: string | null;
  languages?: string[] | string | null;
  in_person_fee?: number | string | null;
  online_fee?: number | string | null;
  rating: number | string;
  review_count: number;
  is_verified: number | boolean;
  availability?: Record<string, unknown> | string | null;
  bio?: string | null;
}

export interface AdvisorReview {
  id: number;
  booking_id: number;
  farmer_id: number;
  advisor_id: number;
  farmer_name?: string;
  rating: number;
  review_text?: string | null;
  created_at?: string;
}

export interface AdvisorBooking {
  id: number;
  farmer_id: number;
  advisor_id: number;
  advisor_name?: string;
  farmer_name?: string;
  booking_type: 'online' | 'in_person' | string;
  status: string;
  animal_id?: number | null;
  animal_access_status?: 'none' | 'requested' | 'granted' | string;
  animal_name?: string | null;
  animal_tag_id?: string | null;
  animal_species?: string | null;
  animal_breed?: string | null;
  animal_status?: string | null;
  animal_weight_kg?: number | string | null;
  latest_message?: string | null;
  latest_message_role?: 'advisor' | 'farmer' | string | null;
  message_count?: number;
  issue_description?: string | null;
  farm_location?: string | null;
  preferred_date?: string | null;
  preferred_time?: string | null;
  confirmed_datetime?: string | null;
  fee?: number | string | null;
  notes?: string | null;
  created_at?: string;
}

export interface BookingMessage {
  id: number;
  booking_id: number;
  sender_id: number;
  sender_name?: string;
  sender_role: 'advisor' | 'farmer' | string;
  message: string;
  animal_status?: string | null;
  created_at: string;
}

export interface SellerProfile {
  id: number;
  user_id: number;
  full_name?: string;
  email?: string;
  business_name?: string | null;
  location?: string | null;
  description?: string | null;
  rating?: number | string;
  review_count?: number;
  is_verified?: number;
}

export interface Product {
  id: number;
  seller_id: number;
  seller_name?: string | null;
  seller_location?: string | null;
  seller_rating?: number | string | null;
  seller_phone?: string | null;
  name: string;
  description?: string | null;
  category: string;
  price: number | string;
  quantity: number;
  unit?: string | null;
  location?: string | null;
  images?: string[] | string | null;
  is_active?: number;
  created_at?: string;
}

export interface Order {
  id: number;
  buyer_id: number;
  seller_id: number;
  buyer_name?: string;
  seller_name?: string;
  status: string;
  total_amount: number | string;
  delivery_address?: string | null;
  notes?: string | null;
  created_at?: string;
}

export interface OrderItem {
  id: number;
  order_id: number;
  product_id: number;
  product_name?: string;
  quantity: number;
  unit_price: number | string;
  subtotal: number | string;
}

export interface FarmJob {
  id: number;
  posted_by: number;
  poster_name?: string;
  farm_id?: number | null;
  farm_name?: string | null;
  farm_location?: string | null;
  title: string;
  description: string;
  location?: string | null;
  job_type: string;
  required_skills?: string[] | string | null;
  duration?: string | null;
  compensation?: string | null;
  schedule?: string | null;
  status: string;
  application_deadline?: string | null;
  created_at?: string;
}

export interface JobApplication {
  id: number;
  job_id: number;
  applicant_id: number;
  full_name?: string;
  email?: string;
  phone_number?: string;
  job_title?: string;
  job_location?: string;
  job_type?: string;
  job_status?: string;
  cover_message?: string | null;
  experience?: string | null;
  skills?: string[] | string | null;
  availability?: string | null;
  status: string;
  created_at?: string;
}

export interface LearningMaterial {
  id: number;
  title: string;
  description?: string | null;
  content_type: string;
  category: string;
  content_url?: string | null;
  content_body?: string | null;
  thumbnail_url?: string | null;
  duration_minutes?: number | null;
  author_id?: number | null;
  author_name?: string | null;
  language?: string;
  is_published?: number;
  is_free?: number;
  matches_my_animals?: boolean;
  created_at?: string;
}

export interface LearningProgress {
  id: number;
  user_id: number;
  material_id: number;
  title?: string;
  content_type?: string;
  category?: string;
  status: string;
  progress_percent: number;
  completed_at?: string | null;
  updated_at?: string;
}

export interface AppNotification {
  id: number;
  user_id: number;
  type: string;
  title: string;
  body: string;
  is_read: number | boolean;
  created_at: string;
}

export interface AdminStats {
  total_users: number;
  total_farmers: number;
  verified_advisors: number;
  active_animals: number;
  total_bookings: number;
  total_orders: number;
  open_jobs: number;
  published_materials: number;
}

export interface KnowledgeDoc {
  id: number;
  title: string;
  source?: string | null;
  category?: string | null;
  animal_type?: string | null;
  language: string;
  is_active: number;
  chunk_count?: number;
  created_at?: string;
}

export interface AuditLog {
  id: number;
  user_id?: number | null;
  full_name?: string | null;
  email?: string | null;
  action: string;
  entity_type?: string | null;
  entity_id?: number | null;
  ip_address?: string | null;
  created_at: string;
}
