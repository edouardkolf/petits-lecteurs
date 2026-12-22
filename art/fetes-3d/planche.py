from PIL import Image
s=Image.new('RGB',(2000,1300))
for i,b in enumerate([(240,840),(140,800)]): s.paste(Image.open(f'/tmp/g-0{i}.png').convert('RGB').crop((b[0],b[1],b[0]+1000,b[1]+1300)),(i*1000,0))
s.save('/tmp/v.png')
