export interface Customer {
  id: number;
  status_id: number;
  status_code: string | null;
  status_name: string | null;
  first_name: string;
  last_name: string;
  full_name: string | null;
  document_number: string;
  email: string | null;
  phone: string | null;
  address: string | null;
  is_active: boolean;
}

export interface CustomerCreateRequest {
  first_name: string;
  last_name: string;
  document_number: string;
  email?: string | null;
  phone?: string | null;
  address?: string | null;
}
