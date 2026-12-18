import io
t = io.open(r'D:\Laravel Project\opti-asset\.scratch\_critique_ref.txt', encoding='utf-8').read()
i = t.find('Generate Combined Critique Report')
print(t[i:i+9000])
