export interface User {
  id: string;
  phone: string;
  email?: string;
  fullName: string;
  avatarUrl?: string;
  role: 'OWNER' | 'SITTER' | 'BOTH' | 'ADMIN';
  isVerified: boolean;
  isActive: boolean;
  sitterProfile?: SitterProfile;
  createdAt?: string;
}

export interface SitterProfile {
  id: string;
  userId: string;
  bioFr?: string;
  bioAr?: string;
  yearsExperience: number;
  hasOwnPets: boolean;
  homeType?: 'APARTMENT' | 'HOUSE' | 'VILLA';
  hasEnclosedGarden: boolean;
  maxPetsSimultaneous: number;
  district: string;
  city: string;
  latitude?: number;
  longitude?: number;
  verificationStatus: 'UNVERIFIED' | 'PENDING' | 'VERIFIED' | 'REJECTED';
  avgRating?: number;
  totalReviews: number;
  responseRate?: number;
  responseTimeHours?: number;
  instantBookEnabled: boolean;
  isActive: boolean;
  galleryUrls: string[];
  services: SitterService[];
  user?: User;
}

export interface SitterService {
  id: string;
  sitterId: string;
  serviceType: 'BOARDING' | 'HOME_VISIT' | 'DOG_WALKING' | 'DAYCARE' | 'OVERNIGHT';
  pricePerUnit: number;
  unit: 'NIGHT' | 'VISIT' | 'WALK' | 'DAY';
  additionalPetPrice: number;
  descriptionFr?: string;
  isActive: boolean;
}

export interface Pet {
  id: string;
  ownerId: string;
  name: string;
  species: 'DOG' | 'CAT' | 'RABBIT' | 'BIRD' | 'OTHER';
  breed?: string;
  ageYears?: number;
  weightKg?: number;
  isVaccinated: boolean;
  isNeutered: boolean;
  medicalNotes?: string;
  feedingSchedule?: string;
  behaviorNotes?: string;
  photos: string[];
}

export interface Booking {
  id: string;
  ownerId: string;
  sitterId: string;
  serviceId: string;
  status: BookingStatus;
  startDate: string;
  endDate: string;
  totalPrice: number;
  platformFee: number;
  sitterPayout: number;
  ownerMessage?: string;
  cancelReason?: string;
  createdAt: string;
  confirmedAt?: string;
  startedAt?: string;
  completedAt?: string;
  owner?: User;
  sitter?: SitterProfile;
  service?: SitterService;
  pets?: Pet[];
  messages?: Message[];
  payment?: Payment;
  review?: Review;
  photos?: BookingPhoto[];
}

export type BookingStatus =
  | 'DRAFT'
  | 'PENDING'
  | 'CONFIRMED'
  | 'IN_PROGRESS'
  | 'COMPLETED'
  | 'CANCELLED'
  | 'DISPUTED'
  | 'REFUNDED';

export interface Message {
  id: string;
  bookingId: string;
  senderId: string;
  content: string;
  messageType: 'TEXT' | 'IMAGE' | 'SYSTEM';
  isRead: boolean;
  createdAt: string;
  sender?: Pick<User, 'id' | 'fullName' | 'avatarUrl'>;
}

export interface Review {
  id: string;
  bookingId: string;
  reviewerId: string;
  revieweeId: string;
  reviewerRole: string;
  overallRating: number;
  communicationRating?: number;
  reliabilityRating?: number;
  careRating?: number;
  valueRating?: number;
  textReview?: string;
  isVisible: boolean;
  createdAt: string;
  reviewer?: Pick<User, 'id' | 'fullName' | 'avatarUrl'>;
}

export interface Payment {
  id: string;
  bookingId: string;
  amount: number;
  currency: string;
  method: string;
  status: 'PENDING' | 'PROCESSING' | 'CAPTURED' | 'FAILED' | 'REFUNDED';
  createdAt: string;
}

export interface BookingPhoto {
  id: string;
  bookingId: string;
  url: string;
  caption?: string;
  uploadedAt: string;
}

export interface Notification {
  id: string;
  userId: string;
  type: string;
  title: string;
  body: string;
  data?: Record<string, any>;
  isRead: boolean;
  createdAt: string;
}

export interface SearchParams {
  city?: string;
  serviceType?: string;
  startDate?: string;
  endDate?: string;
  petSpecies?: string;
  minPrice?: number;
  maxPrice?: number;
  page?: number;
  limit?: number;
}

export interface PaginatedResponse<T> {
  data: T[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}
