import sqlite3, json, datetime

con = sqlite3.connect(r'C:\Users\IT5\.local\share\opencode\opencode.db')
con.row_factory = sqlite3.Row
cur = con.cursor()
cur.execute("select id, title, directory, time_created, time_updated from session_v2 order by time_updated desc limit 30")
for r in cur.fetchall():
    print(r['id'], '|', r['title'], '|', r['directory'], '|', datetime.datetime.fromtimestamp(r['time_updated']/1000 if r['time_updated']>10**12 else r['time_updated']))
