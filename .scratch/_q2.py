import sqlite3, datetime

con = sqlite3.connect(r'C:\Users\IT5\.local\share\opencode\opencode.db')
con.row_factory = sqlite3.Row
cur = con.cursor()
cur.execute("select sql from sqlite_master where name in ('session_v2','session_message','session_part')")
for r in cur.fetchall():
    print(r[0])
print('---')
cur.execute("select * from session_v2 order by time_updated desc limit 10")
for r in cur.fetchall():
    d = dict(r)
    print({k: (str(v)[:200] if v is not None else None) for k, v in d.items()})
