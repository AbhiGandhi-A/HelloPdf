CREATE TABLE checkout_locks(user_id TEXT PRIMARY KEY REFERENCES users(id),created INTEGER NOT NULL);
ALTER TABLE subscriptions ADD COLUMN checkout_url TEXT;
ALTER TABLE subscriptions ADD COLUMN cancel_requested INTEGER DEFAULT 0;
CREATE INDEX payment_subscription ON payment_transactions(subscription);
CREATE INDEX invoice_transaction ON invoices(transaction_id);
