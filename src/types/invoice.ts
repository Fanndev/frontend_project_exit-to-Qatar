import type { Money, StoredCurrency } from "./currency";
import type { PaymentHistory } from "./payment";

export interface Invoice {
  id: number;
  invoice_number: string;
  currency: StoredCurrency;
  total_amount: Money;
  dp_amount: Money | null;
  remaining_amount: Money;
  status: "pending" | "dp_paid" | "fully_paid" | "cancelled" | "refunded";
  due_date: string;
  jamaah_id?: number;
  payment_histories?: PaymentHistory[];
}

export type { PaymentHistory } from "./payment";
