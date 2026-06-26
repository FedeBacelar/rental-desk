import { RentalCopy } from '../inventory/inventory.models';

export interface RentalCreateRequest {
  customer_id: number;
  expected_return_date: string;
  rental_copy_ids: number[];
}

export type ReturnCopyStatusCode = 'AVAILABLE' | 'DAMAGED' | 'LOST';

export interface ReturnRentalItemRequest {
  copy_status_code: ReturnCopyStatusCode;
  actual_return_date?: string | null;
  notes?: string | null;
}

export interface RentalCustomerSummary {
  id: number;
  full_name: string;
  document_number: string;
}

export interface RentalResponse {
  id: number;
  customer_id: number;
  customer: RentalCustomerSummary | null;
  status_id: number;
  status_code: string;
  status_name: string | null;
  rental_date: string;
  expected_return_date: string;
  actual_return_date: string | null;
  total_amount: number;
  late_fee_amount: number;
  final_amount: number | null;
  items_count: number | null;
  pending_items_count: number | null;
}

export interface RentalDetailCopySummary {
  id: number;
  copy_number: number;
  inventory_code: string;
  status_code: string | null;
}

export interface RentalDetailItemSummary {
  id: number;
  type_code: string;
  title: string;
}

export interface RentalDetail {
  id: number;
  rental_id: number;
  rental_copy_id: number;
  rental_copy: RentalDetailCopySummary | null;
  item: RentalDetailItemSummary | null;
  status_id: number;
  status_code: string;
  status_name: string | null;
  price_per_day: number;
  late_fee_per_day: number;
  replacement_cost: number;
  rental_days: number;
  late_days: number;
  subtotal: number;
  late_fee_amount: number;
  replacement_fee_amount: number;
  final_amount: number;
  resolved_at: string | null;
  notes: string | null;
}

export type AvailableRentalCopy = RentalCopy;
