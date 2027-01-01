import zlib,json,hashlib,sys
o=open(sys.argv[1],'rb').read();r=zlib.decompress(open(sys.argv[2],'rb').read());k=int.from_bytes(r[:4],'big');h=json.loads(r[4:4+k]);at=4+k;out=bytearray()
for p,l in h['ops']:
  if p<0: out+=r[at:at+l];at+=l
  else: out+=o[p:p+l]
assert hashlib.sha256(out).hexdigest()==h['sha'],'exe farkli'
open(sys.argv[3],'wb').write(out);print('LoungedUp.exe birebir')
