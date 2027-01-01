CREATE TABLE provider_history(id INTEGER PRIMARY KEY,provider TEXT NOT NULL REFERENCES ad_providers(name),actor TEXT NOT NULL,created TEXT DEFAULT CURRENT_TIMESTAMP,action TEXT NOT NULL);
CREATE TABLE deployment_checks(id INTEGER PRIMARY KEY,created TEXT DEFAULT CURRENT_TIMESTAMP,topic TEXT NOT NULL,notes TEXT);
CREATE INDEX pending_refunds ON refund_requests(status,created);
CREATE INDEX open_contact ON contact_messages(status,created);
CREATE INDEX revenue_status ON ad_revenue_reports(status,currency,day);
