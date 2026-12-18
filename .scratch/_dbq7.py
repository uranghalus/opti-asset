import sqlite3, json, datetime, io

con = sqlite3.connect(r'C:\Users\IT5\.local\share\opencode\opencode.db')
con.row_factory = sqlite3.Row
cur = con.cursor()
sid = 'ses_d7e7bdafeffeE3FUDH9UV2U0DK'
out = io.open(r'D:\Laravel Project\opti-asset\.scratch\_dbq7.txt', 'w', encoding='utf-8')

cur.execute("select id, type, seq, time_created, data from session_message where session_id=? and type='user' order by seq", (sid,))
for m in cur.fetchall():
    out.write('\n########## %s seq=%s %s\n' % (m['id'], m['seq'], datetime.datetime.fromtimestamp(m['time_created']/1000)))
    out.write((m['data'] or '')[:8000] + '\n')
out.close()
print('ok')
