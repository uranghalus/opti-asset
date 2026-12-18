import io
data = open(r'D:\Laravel Project\opti-asset\resources\js\pages\assets\LabelsBatch.tsx', 'rb').read()
text = data.decode('utf-8-sig')
io.open(r'D:\Laravel Project\opti-asset\.scratch\_lb.txt', 'w', encoding='utf-8').write(text)
print(len(text.splitlines()))
