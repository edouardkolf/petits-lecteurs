from PIL import Image
s=Image.new('RGB',(2400,1200)); a=[Image.open(f'/tmp/g-0{i}.png').convert('RGB') for i in(0,1)]
s.paste(a[0].crop((140,300,940,1500)),(0,0)); s.paste(a[1].crop((240,700,1040,1900)),(800,0)); s.paste(a[1].resize((412*2,860*2)).crop((12,200,812,1400)),(1600,0)); s.save('/tmp/v.png')
