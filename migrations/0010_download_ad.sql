INSERT INTO ad_placements(id,dimensions,enabled) VALUES('download','728x90',1)
ON CONFLICT(id) DO UPDATE SET dimensions=excluded.dimensions,enabled=1;
INSERT INTO ad_placement_rules(placement,provider,device,included,excluded,priority,allocation)
VALUES('download',NULL,'all','','',0,100)
ON CONFLICT(placement) DO NOTHING;
