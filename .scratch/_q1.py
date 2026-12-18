import sqlite3, datetime

con = sqlite3.connect(r'C:\Users\IT5\.local\share\opencode\opencode.db')
con.row_factory = sqlite3.Row
cur = con.cursor()
cur.execute("select name from sqlite_master where type='table'")
print([r[0] for r in cur.fetchall()])
