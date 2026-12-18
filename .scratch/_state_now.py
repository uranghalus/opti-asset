import sqlite3, json, datetime, io

con = sqlite3.connect(r'C:\Users\IT5\.local\share\opencode\opencode.db')
con.row_factory = sqlite3.Row
cur = con.cursor()
sid = 'ses_d7e7bdafeffeE3FUDH9UV2U0DK'
out = io.open(r'D:\Laravel Project\opti-asset\.scratch\_state_now.txt', 'w', encoding='utf-8')

cur.execute("select count(*) c, max(seq) m from session_message where session_id=?", (sid,))
r = cur.fetchone()
out.write('count %s maxseq %s\n' % (r['c'], r['m']))

cur.execute("select id, type, seq, time_created from session_message where session_id=? order by seq desc limit 20", (sid,))
rows = list(cur.fetchall())[::-1]
for m in rows:
    out.write('\n===== seq=%s type=%s %s\n' % (m['seq'], m['type'], datetime.datetime.fromtimestamp(m['time_created']/1000)))
    cur.execute("select ordinal, type, substr(data,1,500) d from session_part where message_id=? order by ordinal", (m['id'],))
    for p in cur.fetchall():
        out.write('  %s %s: %s\n' % (p['ordinal'], p['type'], (p['d'] or '').replace('\n',' ')[:500]))
out.close()
print('ok')
