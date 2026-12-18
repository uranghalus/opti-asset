import io
t = io.open(r'D:\Laravel Project\opti-asset\.scratch\_critique_ref.txt', encoding='utf-8').read()
for key in ['Design Health Score', 'Design Specificity Verdict', 'Overall Impression', 'What\'s Working', 'Priority Issues', 'Persona Red Flags', 'Minor Observations', 'Questions to Consider', 'Run Notes', 'Persist the Snapshot', 'Ask the User', 'Recommended Actions']:
    i = t.find(key)
    print('\n\n======== ' + key + ' @ ' + str(i))
    print(t[i:i+1800] if i >= 0 else 'NOT FOUND')
