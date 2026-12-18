import sqlite3, json, datetime, io

con = sqlite3.connect(r'C:\Users\IT5\.local\share\opencode\opencode.db')
con.row_factory = sqlite3.Row
cur = con.cursor()
sid = 'ses_d7e7bdafeffeE3FUDH9UV2U0DK'
out = io.open(r'D:\Laravel Project\opti-asset\.scratch\_texts_after.txt', 'w', encoding='utf-8')

cur.execute("select id, seq, time_created from session_message where session_id=? and seq>=624 order by seq", (sid,))
for m in cur.fetchall():
    cur.execute("select ordinal, type, data from session_part where message_id=? order by ordinal", (m['id'],))
    for p in cur.fetchall():
        if p['type'] == 'text':
            try:
                j = json.loads(p['data'])
                out.write('SEQ %s TEXT: %s\n' % (m['seq'], (j.get('text') or '')[:2000].replace('\n', ' ')))
            except Exception:
                pass
out.close()
print('ok')
