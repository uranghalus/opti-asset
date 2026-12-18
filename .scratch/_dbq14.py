import sqlite3, json, datetime, io

con = sqlite3.connect(r'C:\Users\IT5\.local\share\opencode\opencode.db')
con.row_factory = sqlite3.Row
cur = con.cursor()
out = io.open(r'D:\Laravel Project\opti-asset\.scratch\_sess_scan.txt', 'w', encoding='utf-8')

for sid in ['ses_d7e45d23cffecnOAgn0hiCZNIY', 'ses_d7e402a40ffefPqfLUcSD8nmnz', 'ses_d7e402a3effeVhncUb4jXIZ7Md', 'ses_d981948b5ffeKjTHJOF1Of8v0M']:
    cur.execute("select id,title,time_created,time_updated from session_v2 where id=?", (sid,))
    r = cur.fetchone()
    if not r: continue
    out.write('\n\n========== %s %s\n' % (r['id'], r['title']))
    cur.execute("select id,type,seq,time_created,data from session_message where session_id=? and type='user' order by seq", (sid,))
    for m in cur.fetchall():
        out.write('USER %s: %s\n' % (m['seq'], (m['data'] or '')[:1500]))
    cur.execute("select count(*) c from session_message where session_id=?", (sid,))
    out.write('msgs: %d\n' % cur.fetchone()['c'])
out.close()
print('ok')
