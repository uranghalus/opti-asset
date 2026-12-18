import sqlite3, json, datetime, io

con = sqlite3.connect(r'C:\Users\IT5\.local\share\opencode\opencode.db')
con.row_factory = sqlite3.Row
cur = con.cursor()
sid = 'ses_d7e7bdafeffeE3FUDH9UV2U0DK'
out = io.open(r'D:\Laravel Project\opti-asset\.scratch\_dbq8.txt', 'w', encoding='utf-8')

cur.execute("select id, type, seq, time_created from session_message where session_id=? order by seq", (sid,))
msgs = cur.fetchall()
out.write('total %d\n' % len(msgs))
for i, m in enumerate(msgs):
    out.write('%d seq=%s %s %s\n' % (i, m['seq'], m['type'], datetime.datetime.fromtimestamp(m['time_created']/1000)))
    cur.execute("select ordinal, type, call_id, data from session_part where message_id=? order by ordinal", (m['id'],))
    for p in cur.fetchall():
        d = p['data'] or ''
        if p['type'] == 'tool':
            try:
                j = json.loads(d)
                out.write('   TOOL %s %s\n' % (j.get('name'), str(j.get('state',{}).get('input',''))[:300]))
            except Exception:
                out.write('   TOOL ' + d[:300] + '\n')
        elif p['type'] == 'text':
            try:
                j = json.loads(d)
                out.write('   TEXT: ' + (j.get('text') or '')[:800].replace('\n',' ') + '\n')
            except Exception:
                out.write('   TEXT ' + d[:300] + '\n')
        elif p['type'] == 'reasoning':
            out.write('   reasoning (%d chars)\n' % len(d))
        else:
            out.write('   %s %s\n' % (p['type'], d[:200]))
out.close()
print('ok')
