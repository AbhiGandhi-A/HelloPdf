CREATE TABLE docsy(id INTEGER PRIMARY KEY CHECK(id=1),name TEXT NOT NULL,description TEXT,android TEXT,ios TEXT,visible INTEGER NOT NULL DEFAULT 0);
INSERT INTO docsy(id,name) VALUES(1,'Docsy');
