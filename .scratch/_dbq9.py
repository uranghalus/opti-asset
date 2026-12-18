import sqlite3, json, datetime, io

con = sqlite3.connect(r'C:\Users\IT5\.local\share\opencode\opencode.db')
con.row_factory = sqlite3.Row
cur = con.cursor()
sid = 'ses_d7e7bdafeffeE3FUDH9UV2U0DK'
out = io.open(r'D:\Laravel Project\opti-asset\.scratch\_dbq9.txt', 'w', encoding='utf-8')

cur.execute("select id, type, seq, time_created, data from session_message where session_id=? order by seq", (sid,))
msgs = cur.fetchall()
out.write('total %d\n' % len(msgs))
for i, m in enumerate(msgs[-14:]):
    out.write('\n########## %d %s seq=%s type=%s %s\n' % (len(msgs)-14+i, m['id'], m['seq'], m['type'], datetime.datetime.fromtimestamp(m['time_created']/1000)))
    out.write((m['data'] or '')[:1500] + '\n')
    cur.execute("select ordinal, type, call_id, substr(data,1,3000) as d from session_part where message_id=? order by ordinal", (m['id'],))
    for p in cur.fetchall():
        out.write('   part %s %s: %s\n' % (p['ordinal'], p['type'], (p['d'] or '').replace('\n',' ')[:1500]))
out.close()
print('ok')
