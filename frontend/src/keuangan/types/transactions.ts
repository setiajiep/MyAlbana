export type FoodLogItem = {
  id?: number;
  foodItemId?: string;
  qty: number | string;
  unit: string;
  cost: number | string;
  note?: string;
  foodItem?: {
    id: string;
    name: string;
    category: 'LAUK' | 'SAYUR' | 'BUMBU' | 'LAINNYA';
    unit: string;
  };
};

export type Transaction = {
  id: number;
  date: string;
  amount: number;
  note: string;
  source?: string;
  createdBy?: string;
  receiptKey?: string;
  category: {
    id: string;
    name: string;
    type: 'INCOME' | 'EXPENSE';
    isInventory: boolean;
  };
  wallet?: {
    id: string;
    name: string;
  };
  foodLogs?: FoodLogItem[];
};

export type Category = {
  id: string;
  name: string;
  type: 'INCOME' | 'EXPENSE';
  isInventory: boolean;
};

export type Wallet = {
  id: string;
  name: string;
};

export type ItemInput = {
  foodItemId: string;
  name: string;
  category: 'LAUK' | 'SAYUR' | 'BUMBU' | 'LAINNYA';
  qty: string;
  unit: string;
  cost: string;
};
