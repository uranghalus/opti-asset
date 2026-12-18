import sqlite3, json

con = sqlite3.connect(r'C:\Users\IT5\.local\share\opencode\opencode.db')
con.row_factory = sqlite3.Row
cur = con.cursor()
cur.execute("select name, sql from sqlite_master where type='table' and name in ('session','session_v2','session_message','session_part')")
for row in cur.fetchall():
    print(row['name'])
    print(row['sql'][:3000])
    print('---')
