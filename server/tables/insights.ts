export const createTable = `
  CREATE TABLE IF NOT EXISTS insights (
    id INTEGER PRIMARY KEY ASC NOT NULL,
    brand INTEGER NOT NULL,
    createdAt TEXT NOT NULL,
    text TEXT NOT NULL
  )
`;

export type Row = {
  id: number;
  brand: number;
  createdAt: string;
  text: string;
};

export type Insert = {
  brand: number;
  createdAt: string;
  text: string;
};

export const insertStatement = (item: Insert) =>
  `INSERT INTO insights (brand, createdAt, text) VALUES (${item.brand}, '${item.createdAt}', '${item.text}')`;

// Idempotent seed data - array of SQL statements that only insert if insights don't exist
export const seedData = [
  `INSERT INTO insights (brand, createdAt, text)
   SELECT 1, datetime('now'), 'Brand 1 is seeing increased popularity in urban markets'
   WHERE NOT EXISTS (SELECT 1 FROM insights WHERE text = 'Brand 1 is seeing increased popularity in urban markets')`,
  `INSERT INTO insights (brand, createdAt, text)
   SELECT 2, datetime('now'), 'Customers are loving the new seasonal collection from Brand 2'
   WHERE NOT EXISTS (SELECT 1 FROM insights WHERE text = 'Customers are loving the new seasonal collection from Brand 2')`,
  `INSERT INTO insights (brand, createdAt, text)
   SELECT 3, datetime('now'), 'Brand 3 has strong presence in winter clothing categories'
   WHERE NOT EXISTS (SELECT 1 FROM insights WHERE text = 'Brand 3 has strong presence in winter clothing categories')`,
];
