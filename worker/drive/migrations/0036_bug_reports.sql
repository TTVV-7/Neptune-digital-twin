-- Build's "Report bug" button (src/bug-report.js, worker/drive/build.js POST bug-reports). Applied
-- by the deploy.
--
-- A row a report: who sent it (the signed-in account; gone with it), the page it came from, what
-- they wrote, the editor's state and its recent console errors as JSON (bug-report.js's
-- reportState), and a JPEG of the 3D view (bytes, or NULL without one). Read by the admin
-- (GET bug-reports) or straight from D1.
CREATE TABLE bug_reports (
	id INTEGER PRIMARY KEY,
	account_id INTEGER NOT NULL REFERENCES accounts ( id ) ON DELETE CASCADE,
	page TEXT NOT NULL,
	note TEXT NOT NULL,
	state TEXT NOT NULL,
	screenshot BLOB,
	created_at INTEGER NOT NULL
);
CREATE INDEX bug_reports_account ON bug_reports ( account_id, created_at );
