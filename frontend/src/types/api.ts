// ─────────────────────────────────────────────────────────────────────────────
// TypeScript interfaces matching the FreshFlow API response contracts.
// Keep in sync with backend DTOs (Controllers/*.cs).
// ─────────────────────────────────────────────────────────────────────────────

// ── Auth ─────────────────────────────────────────────────────────────────────

export interface LoginResponse {
  token: string;
  userId: string;
  email: string;
  firstName: string;
  lastName: string;
  roles: string[];
  organizationId: string | null;
}

export interface UserProfile {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  roles: string[];
  organizationId: string | null;
}

export interface UserDto {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: string;
  isActive: boolean;
  createdAt: string;
}

// ── Batches (Module A) ────────────────────────────────────────────────────────

export type BatchStatus = 'Active' | 'FlashSale' | 'Closed' | 'Spoiled';

export interface BatchDto {
  batchId: string;
  batchNumber: string;
  productName: string;
  supplierName: string;
  harvestOrPackDate: string; // ISO 8601
  expiryDate: string;
  quantityOnHand: number;
  status: BatchStatus;
  flashSalePrice: number | null;
  storageTempMin: number;
  storageTempMax: number;
  daysUntilExpiry: number;
}

export interface PaginatedResponse<T> {
  total: number;
  page: number;
  pageSize: number;
  data: T[];
}

// ── Catalog (Module B) ────────────────────────────────────────────────────────

export interface CatalogItemDto {
  productId: string;
  name: string;
  description: string;
  category: string;
  unit: string;
  baselinePrice: number;
  effectivePrice: number;
  discountPercent: number;
  isFlashSale: boolean;
  batchId: string | null;
  quantityAvailable: number;
  expiryDate: string | null;
  daysUntilExpiry: number;
}

export interface CatalogResponse {
  organizationId: string;
  count: number;
  items: CatalogItemDto[];
}

// ── Orders ────────────────────────────────────────────────────────────────────

export type OrderStatus = 'Pending' | 'Confirmed' | 'Dispatched' | 'Delivered' | 'Cancelled';
export type OrderType = 'B2B' | 'POS';

export interface OrderLineDto {
  orderLineId: string;
  productId: string;
  product: { name: string; unit: string };
  quantityOrdered: number;
  unitPrice: number;
  lineTotal: number;
}

export interface OrderDto {
  orderId: string;
  orderNumber: string;
  organizationId: string;
  status: OrderStatus;
  orderType: OrderType;
  totalAmount: number;
  notes: string | null;
  createdAt: string;
  confirmedAt: string | null;
  deliveredAt: string | null;
  orderLines: OrderLineDto[];
}

export interface CreateOrderRequest {
  organizationId: string;
  orderType: OrderType;
  lines: { productId: string; quantity: number }[];
  notes?: string;
}

// ── Wastage (Module C) ────────────────────────────────────────────────────────

export type WastageReasonCode =
  | 'Spoilage'
  | 'TemperatureBreak'
  | 'PackagingDamage'
  | 'QualityRejection'
  | 'Expired'
  | 'Other';

export interface WastageLogDto {
  wastageLogId: string;
  batchId: string;
  batch: {
    batchNumber: string;
    product: { name: string };
    supplier: { name: string };
  };
  quantityLost: number;
  estimatedCostBasisValue: number;
  reasonCode: WastageReasonCode;
  notes: string | null;
  timestamp: string;
}

// ── Analytics (Module D) ──────────────────────────────────────────────────────

export interface VendorSpoilageDto {
  supplierId: string;
  supplierName: string;
  totalSupplied: number;
  totalSpoiled: number;
  spoilageRatePercent: number;
}

export interface MonthlyDemandDto {
  yearMonth: string;       // "2024-07"
  productCategory: string;
  totalVolume: number;
}

export interface AnalyticsSummaryDto {
  vendorSpoilage: VendorSpoilageDto[];
  monthlyDemand: MonthlyDemandDto[];
  overallSpoilageRatePercent: number;
}

// ── Organizations & Pricing ───────────────────────────────────────────────────

export type PricingTierName = 'Bronze' | 'Silver' | 'Gold' | 'Platinum';

export interface PricingTierDto {
  pricingTierId: string;
  tierName: PricingTierName;
  minVolumeThreshold: number;
  discountPercentage: number;
  sortOrder: number;
}

export interface OrganizationDto {
  organizationId: string;
  name: string;
  contactEmail: string;
  rollingPurchaseVolume: number;
  currentTier: PricingTierDto | null;
}
