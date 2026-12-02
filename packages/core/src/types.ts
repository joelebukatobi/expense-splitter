export type Cents = number;

export interface Member { id: string; name: string }

export type SplitSpec =
  | { kind: 'equal'; members: string[] }
  | { kind: 'exact'; amounts: Record<string, number> }
  | { kind: 'percent'; percents: Record<string, number> }
  | { kind: 'shares'; shares: Record<string, number> };

export interface Expense {
  id: string;
  description: string;
  amountCents: Cents;
  paidBy: string;
  split: SplitSpec;
  category?: string;
  date?: string;
}

export interface Balance { memberId: string; netCents: Cents }
export interface Transfer { from: string; to: string; amountCents: Cents }
export interface Ledger { group: string; currency: string; members: Member[]; expenses: Expense[] }
