import sqlite3, json, datetime, io

con = sqlite3.connect(r'C:\Users\IT5\.local\share\opencode\opencode.db')
con.row_factory = sqlite3.Row
cur = con.cursor()
sid = 'ses_d7e7bdafeffeE3FUDH9UV2U0DK'
out = io.open(r'D:\Laravel Project\opti-asset\.scratch\_dbq4.txt', 'w', encoding='utf-8')

cur.execute("select id, title, directory, time_created, time_updated from session_v2 where id=?", (sid,))
for r in cur.fetchall():
    out.write(str(dict(r)) + '\n')

cur.execute("select id, type, seq, time_created, substr(data,1,3000) as d from session_message where session_id=? order by seq", (sid,))
rows = cur.fetchall()
out.write('messages: %d\n' % len(rows))
for r in rows:
    out.write('=== %s %s %s\n' % (r['seq'], r['type'], datetime.datetime.fromtimestamp(r['time_created']/1000)))
    out.write(r['d'][:3000] + '\n')
out.close()
print('ok')
