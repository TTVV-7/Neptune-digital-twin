-- The MCP server's export_ifc download links (worker/drive/build-exports.js). Applied by the deploy.
--
-- A row a link: the SHA-256 of its token (never the token), the project it downloads, the format and
-- the phase asked for (its id, or NULL for everything), and when it stops working. No file is kept: it's
-- written from the project as it's saved when the link is opened. Gone with the project, and swept
-- once expired as new ones are made.
CREATE TABLE build_exports (
	token_hash TEXT PRIMARY KEY,
	layout_id TEXT NOT NULL REFERENCES build_layouts ( id ) ON DELETE CASCADE,
	format TEXT NOT NULL,
	phase TEXT,
	expires_at INTEGER NOT NULL
);
CREATE INDEX build_exports_by_expiry ON build_exports ( expires_at );
CREATE INDEX build_exports_by_layout ON build_exports ( layout_id );
