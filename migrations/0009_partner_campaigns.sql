ALTER TABLE sponsorship_campaigns ADD COLUMN provider TEXT REFERENCES ad_providers(name);
UPDATE sponsorship_campaigns SET provider='Custom direct sponsorship provider' WHERE provider IS NULL;
CREATE INDEX campaign_provider_dates ON sponsorship_campaigns(provider,enabled,start,end);
