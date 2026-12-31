import { sqliteTable, text, integer, real, index } from 'drizzle-orm/sqlite-core';
import { relations } from 'drizzle-orm';

export const roles = sqliteTable('roles', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  description: text('description'),
  createdAt: text('created_at').$defaultFn(() => new Date().toISOString()),
});

export const permissions = sqliteTable('permissions', {
  id: text('id').primaryKey(),
  name: text('name').notNull(), // e.g. "VIEW_TRANSACTIONS", "EDIT_CATEGORIES"
  module: text('module').notNull(), // e.g. "transactions", "inventory", "users"
  description: text('description'),
});

export const rolePermissions = sqliteTable('role_permissions', {
  roleId: text('role_id').notNull().references(() => roles.id),
  permissionId: text('permission_id').notNull().references(() => permissions.id),
}, (table) => ({
  pk: index('role_perm_pk').on(table.roleId, table.permissionId),
}));

export const users = sqliteTable('users', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  email: text('email').unique().notNull(),
  password: text('password'),
  roleId: text('role_id').references(() => roles.id),
  createdAt: text('created_at').$defaultFn(() => new Date().toISOString()),
});

export const rolesRelations = relations(roles, ({ many }) => ({
  users: many(users),
  permissions: many(rolePermissions),
}));

export const usersRelations = relations(users, ({ one }) => ({
  role: one(roles, {
    fields: [users.roleId],
    references: [roles.id],
  }),
}));

export const permissionsRelations = relations(permissions, ({ many }) => ({
  roles: many(rolePermissions),
}));

export const rolePermissionsRelations = relations(rolePermissions, ({ one }) => ({
  role: one(roles, {
    fields: [rolePermissions.roleId],
    references: [roles.id],
  }),
  permission: one(permissions, {
    fields: [rolePermissions.permissionId],
    references: [permissions.id],
  }),
}));

export const wallets = sqliteTable('wallets', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  holderName: text('holder_name'), // Penanggung Jawab (Dapukan)
  balance: integer('balance').default(0),
  isActive: integer('is_active', { mode: 'boolean' }).default(true),
  createdAt: text('created_at').$defaultFn(() => new Date().toISOString()),
});

export const walletsRelations = relations(wallets, ({ many }) => ({
  transactions: many(transactions),
  budgets: many(walletBudgets),
}));

export const walletBudgets = sqliteTable('wallet_budgets', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  walletId: text('wallet_id').notNull().references(() => wallets.id),
  month: text('month').notNull(), // format YYYY-MM
  categoryId: text('category_id').notNull().references(() => categories.id),
  uraian: text('uraian'), // specific line item name (e.g. "BEDCOVER", "HANDUK")
  amount: integer('amount').notNull(),
  satuan: text('satuan'),
  qty: real('qty'),
  unitPrice: integer('unit_price'),
  note: text('note'),
  attachmentKey: text('attachment_key'),
  isRecurring: integer('is_recurring', { mode: 'boolean' }).default(true),
  updatedBy: text('updated_by'),
  createdAt: text('created_at').$defaultFn(() => new Date().toISOString()),
  updatedAt: text('updated_at').$defaultFn(() => new Date().toISOString()),
}, (table) => ({
  walletMonthIdx: index('wallet_budgets_wm_idx').on(table.walletId, table.month),
}));

export const walletBudgetsRelations = relations(walletBudgets, ({ one }) => ({
  wallet: one(wallets, {
    fields: [walletBudgets.walletId],
    references: [wallets.id],
  }),
  category: one(categories, {
    fields: [walletBudgets.categoryId],
    references: [categories.id],
  }),
}));

export const categories = sqliteTable('categories', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  type: text('type', { enum: ['INCOME', 'EXPENSE'] }).notNull(),
  group: text('group'),
  unit: text('unit').default('Rupiah'),
  isInventory: integer('is_inventory', { mode: 'boolean' }).default(false),
  isActive: integer('is_active', { mode: 'boolean' }).default(true),
  deletedAt: text('deleted_at'),
});

export const categoriesRelations = relations(categories, ({ many }) => ({
  transactions: many(transactions),
}));

export const transactions = sqliteTable('transactions', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  date: text('date').notNull(),
  categoryId: text('category_id').references(() => categories.id),
  walletId: text('wallet_id').references(() => wallets.id),
  amount: integer('amount').notNull(),
  receiptKey: text('receipt_key'),
  note: text('note'),
  source: text('source'),
  createdBy: text('created_by').notNull(),
  createdAt: text('created_at').$defaultFn(() => new Date().toISOString()),
  deletedAt: text('deleted_at'),
}, (table) => ({
  dateIdx: index('date_idx').on(table.date),
  catIdx: index('cat_idx').on(table.categoryId),
  walletIdx: index('wallet_idx').on(table.walletId),
}));

// ... (rest of schema unchanged)

export const transactionsRelations = relations(transactions, ({ one, many }) => ({
  category: one(categories, {
    fields: [transactions.categoryId],
    references: [categories.id],
  }),
  wallet: one(wallets, {
    fields: [transactions.walletId],
    references: [wallets.id],
  }),
  foodLogs: many(foodLogs),
}));

export const dailyConsumptions = sqliteTable('daily_consumptions', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  date: text('date').notNull(),
  transactionId: integer('transaction_id').references(() => transactions.id),
  itemName: text('item_name').notNull(),
  allocatedAmount: integer('allocated_amount').notNull(),
  note: text('note'),
  createdBy: text('created_by').notNull(),
  createdAt: text('created_at').$defaultFn(() => new Date().toISOString()),
});

export const dailyConsumptionsRelations = relations(dailyConsumptions, ({ one }) => ({
  transaction: one(transactions, {
    fields: [dailyConsumptions.transactionId],
    references: [transactions.id],
  }),
}));

export const auditLogs = sqliteTable('audit_logs', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  userId: text('user_id').notNull(),
  action: text('action').notNull(), // CREATE, UPDATE, DELETE, LOGIN
  entity: text('entity').notNull(), // transactions, categories, etc.
  entityId: text('entity_id'),
  details: text('details'), // JSON string of changes
  ipAddress: text('ip_address'),
  createdAt: text('created_at').$defaultFn(() => new Date().toISOString()),
});

export const monthlyStudentLogs = sqliteTable('monthly_student_logs', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  month: text('month').unique().notNull(), // format YYYY-MM
  studentCount: integer('student_count').notNull(),
  createdAt: text('created_at').$defaultFn(() => new Date().toISOString()),
  updatedAt: text('updated_at').$defaultFn(() => new Date().toISOString()),
});

export const dailyStudentLogs = sqliteTable('daily_student_logs', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  date: text('date').unique().notNull(), // format YYYY-MM-DD
  studentCount: integer('student_count').notNull(),
  note: text('note'),
  createdBy: text('created_by'),
  createdAt: text('created_at').$defaultFn(() => new Date().toISOString()),
  updatedAt: text('updated_at').$defaultFn(() => new Date().toISOString()),
});

export const foodItems = sqliteTable('food_items', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  category: text('category', { enum: ['LAUK', 'SAYUR', 'BUMBU', 'LAINNYA'] }).notNull().default('LAUK'),
  unit: text('unit').notNull().default('kg'),
  isActive: integer('is_active', { mode: 'boolean' }).default(true),
  createdAt: text('created_at').$defaultFn(() => new Date().toISOString()),
});

export const foodLogs = sqliteTable('food_logs', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  date: text('date').notNull(),
  foodItemId: text('food_item_id').notNull().references(() => foodItems.id),
  qty: real('qty').notNull(),
  unit: text('unit').notNull(),
  cost: integer('cost').default(0),
  transactionId: integer('transaction_id').references(() => transactions.id),
  note: text('note'),
  createdBy: text('created_by').notNull(),
  createdAt: text('created_at').$defaultFn(() => new Date().toISOString()),
}, (table) => ({
  dateIdx: index('food_log_date_idx').on(table.date),
  foodItemIdx: index('food_log_item_idx').on(table.foodItemId),
}));

export const foodUnits = sqliteTable('food_units', {
  id: text('id').primaryKey(),
  name: text('name').notNull().unique(),
  description: text('description'),
  createdAt: text('created_at').$defaultFn(() => new Date().toISOString()),
});

export const foodItemsRelations = relations(foodItems, ({ many }) => ({
  logs: many(foodLogs),
}));

export const foodLogsRelations = relations(foodLogs, ({ one }) => ({
  foodItem: one(foodItems, {
    fields: [foodLogs.foodItemId],
    references: [foodItems.id],
  }),
  transaction: one(transactions, {
    fields: [foodLogs.transactionId],
    references: [transactions.id],
  }),
}));



