import io
p = r'D:\Laravel Project\opti-asset\resources\js\pages\assets\LabelsBatch.tsx'
data = open(p, 'rb').read()
print(len(data))
print(data[:200])
text = data.decode('utf-8-sig')
out = io.open(r'D:\Laravel Project\opti-asset\.scratch\_labelsbatch_py.txt', 'w', encoding='utf-8')
out.write(text)
out.close()
print(len(text))
print(text[:1500])
