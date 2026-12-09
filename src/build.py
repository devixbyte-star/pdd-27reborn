import shutil,os,re,subprocess,zipfile
src=os.path.dirname(os.path.abspath(__file__));here=os.path.dirname(os.path.abspath(__file__));out=here+'/dist'
ES=here+'/npm/node_modules/.bin/esbuild'
def mini(code,loader):
    return subprocess.run([ES,'--minify','--loader='+loader,'--target=es2020','--legal-comments=none'],input=code,capture_output=True,text=True,check=True).stdout.strip()
shutil.rmtree(out,ignore_errors=True);shutil.copytree(src,out,ignore=shutil.ignore_patterns('app.js','*.gs','PANDUAN.md'))
def kecilkan(f):
    s=open(src+'/'+f,encoding='utf-8').read()
    s=re.sub(r'<style>(.*?)</style>',lambda m:'<style>'+mini(m.group(1),'css')+'</style>',s,flags=re.S)
    s=re.sub(r'<!--.*?-->','',s,flags=re.S)
    s=re.sub(r'\n\s*\n','\n',s)
    return s
h=kecilkan('index.html');tag='<script src="app.js"></script>';assert tag in h
h=h.replace(tag,'<script>'+mini(open(src+'/app.js',encoding='utf-8').read(),'js')+'</script>')
open(out+'/index.html','w',encoding='utf-8').write(h)
p=kecilkan('pasang.html')
p=re.sub(r'<script>(.*?)</script>',lambda m:'<script>'+mini(m.group(1),'js')+'</script>',p,flags=re.S)
open(out+'/pasang.html','w',encoding='utf-8').write(p)
open(out+'/sw.js','w',encoding='utf-8').write(mini(open(src+'/sw.js',encoding='utf-8').read(),'js'))
z='/mnt/user-data/outputs/DOKU27_Reborn_Paket.zip'
if os.path.exists(z):os.remove(z)
with zipfile.ZipFile(z,'w',zipfile.ZIP_DEFLATED) as Z:
    for r,_,fs in os.walk(out):
        for f in fs:Z.write(os.path.join(r,f),os.path.relpath(os.path.join(r,f),out))
