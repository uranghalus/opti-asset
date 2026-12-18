import sqlite3, json, datetime, io

con = sqlite3.connect(r'C:\Users\IT5\.local\share\opencode\opencode.db')
con.row_factory = sqlite3.Row
cur = con.cursor()
sid = 'ses_d7e7bdafeffeE3FUDH9UV2U0DK'
out = io.open(r'D:\Laravel Project\opti-asset\.scratch\_part_types.txt', 'w', encoding='utf-8')
cur.execute("select type, count(*) c from session_part where session_id=? group by type", (sid,))
for r in cur.fetchall():
    out.write('%s %s\n' % (r['type'], r['c']))
out.write('---texts---\n')
cur.execute("select message_id, ordinal, data from session_part where session_id=? and type='text' order by message_id", (sid,))
for r in cur.fetchall():
    out.write('%s %s %s\n' % (r['message_id'], r['ordinal'], (r['data'] or '')[:500].replace('\n',' ')))
out.close()
print('ok')
