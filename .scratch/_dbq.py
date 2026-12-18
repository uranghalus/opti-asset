import sqlite3

con = sqlite3.connect(r'C:\Users\IT5\.local\share\opencode\opencode.db')
cur = con.cursor()
cur.execute("select name, sql from sqlite_master where type='table'")
for row in cur.fetchall():
    print(row[0])
    print((row[1] or '')[:2000])
    print('---')
