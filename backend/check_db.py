import sqlite3
conn = sqlite3.connect('app.db')
c = conn.cursor()
c.execute("SELECT name FROM sqlite_master WHERE type='table'")
print('Tables:', c.fetchall())
c.execute("SELECT COUNT(*) FROM detection")
print('Total records:', c.fetchone()[0])
c.execute("SELECT id, plate, confidence FROM detection LIMIT 5")
for row in c.fetchall():
    print(row)
conn.close()
