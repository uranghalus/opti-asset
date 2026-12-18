import sqlite3, json, datetime, io

con = sqlite3.connect(r'C:\Users\IT5\.local\share\opencode\opencode.db')
con.row_factory = sqlite3.Row
cur = con.cursor()
sid = 'ses_d7e7bdafeffeE3FUDH9UV2U0DK'
out = io.open(r'D:\Laravel Project\opti-asset\.scratch\_dbq5.txt', 'w', encoding='utf-8')

cur.execute("select id, type, seq, time_created from session_message where session_id=? order by seq", (sid,))
msgs = cur.fetchall()
out.write('total messages %d\n' % len(msgs))
for m in msgs[-25:]:
    out.write('\n########## %s seq=%s type=%s %s\n' % (m['id'], m['seq'], m['type'], datetime.datetime.fromtimestamp(m['time_created']/1000)))
    cur.execute("select ordinal, type, call_id, data from session_part where message_id=? order by ordinal", (m['id'],))
    for p in cur.fetchall():
        out.write('  -- part %s %s: %s\n' % (p['ordinal'], p['type'], (p['data'] or '')[:4000].replace('\n',' \\n ')))
out.close()
print('ok')
