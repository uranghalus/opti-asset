import sqlite3, json, datetime, io

con = sqlite3.connect(r'C:\Users\IT5\.local\share\opencode\opencode.db')
con.row_factory = sqlite3.Row
cur = con.cursor()
sid = 'ses_d7e7bdafeffeE3FUDH9UV2U0DK'
out = io.open(r'D:\Laravel Project\opti-asset\.scratch\_dbq11.txt', 'w', encoding='utf-8')

cur.execute("select id, seq, time_created from session_message where session_id=? and seq>=624 order by seq", (sid,))
msgs = cur.fetchall()
out.write('msgs after 624: %d\n' % len(msgs))
for m in msgs:
    cur.execute("select ordinal, type, data from session_part where message_id=? order by ordinal", (m['id'],))
    for p in cur.fetchall():
        if p['type'] == 'tool':
            try:
                j = json.loads(p['data'])
                nm = j.get('name')
                inp = j.get('state',{}).get('input',{})
                if nm in ('write', 'edit'):
                    out.write('%s %s %s -> %s\n' % (m['seq'], nm, inp.get('path') or inp.get('filePath'), str(inp.get('content',''))[:120].replace('\n',' ')))
            except Exception:
                pass
out.close()
print('ok')
