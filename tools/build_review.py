"""Make a password-protected copy of the individual tour. Run from a clean classroom revision.
Requires cryptography. The password is generated for this copy only and printed once.
The reviewed commit supplies public media on demand. No classroom server is involved.
"""
import base64, hashlib, re, secrets, subprocess, zipfile
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from build_tour import LAB, read, encode, classroom, assets

def build():
    revision=subprocess.check_output(['git','rev-parse','HEAD'],cwd=LAB,text=True).strip()
    base='https://raw.githubusercontent.com/ejalilva/Satellite-lab/'+revision+'/'
    scene=classroom()
    # GitHub media are CORS-enabled. Anonymous requests keep canvases readable.
    scene=re.sub(r'%%offline@([^%]+)%%',lambda m:base+m[1],scene)
    scene=scene.replace('new Image()', 'Object.assign(new Image(),{crossOrigin:"anonymous"})')
    scene=scene.replace('<img ', '<img crossorigin="anonymous" ')
    scene=scene.replace('Local preview</strong>', 'Host preview</strong>').replace('Online access needed for external videos, town search and supplemental data.', 'Online imagery hosted on GitHub.')
    assert '/api/login' not in scene and '/class?scene=' not in scene and 'qrcode(' not in scene and '%%offline@' not in scene
    alphabet='23456789ABCDEFGHJKLMNPQRSTUVWXYZ'
    key='-'.join(''.join(secrets.choice(alphabet) for _ in range(5)) for part in range(3))
    salt,iv=secrets.token_bytes(16),secrets.token_bytes(12)
    secret=hashlib.pbkdf2_hmac('sha256',key.encode(),salt,600000,dklen=32)
    payload=base64.b64encode(salt+iv+AESGCM(secret).encrypt(iv,scene.encode(),None)).decode()
    page=read('login.html').replace('method="post"','novalidate').replace(' name="password"','').replace(' name="username"','')
    page=page.replace('>Satellite Lab · Sign in<','>Host preview · Satellite Lab<')
    page=re.sub('<p class="notice">.*?</p>','<p class="notice">Individual preview · Images load from GitHub.</p>',page)
    page=re.sub(r'<div id="privacyNote" hidden>.*?</div>','<div id="privacyNote" hidden><p>This copy checks the review password locally. It has no access to students, live votes, labels or classroom activity. Imagery loads from the public GitHub repository. Keep the password separate from this file.</p></div>',page,flags=re.S)
    page=page.replace('</head>','<style>#back{display:none!important}</style></head>')
    page=page[:page.index('  form.onsubmit = async event')] + '''
  switchMode(true,false)
  submit.disabled = password.disabled = false
  password.autocomplete = "off"
  document.querySelector(".invite").hidden = true
  password.placeholder='Review password'
  $('#passwordLabel').textContent='Review password'
  $('#intro').textContent='Host preview · Enter your review password.'
  submit.querySelector('span').textContent='Explore the lab'
  form.onsubmit=async event=>{
    event.preventDefault()
    if(submit.disabled)return
    if(!window.crypto?.subtle){
      error.textContent='Download the HTML and open it in a recent desktop browser.'
      return
    }
    submit.disabled=true
    try{
      const data=Uint8Array.from(atob($('#reviewPayload').textContent.trim()),c=>c.charCodeAt(0))
      const input=new TextEncoder().encode(password.value.trim().toUpperCase())
      const seed=await crypto.subtle.importKey('raw',input,'PBKDF2',false,['deriveKey'])
      const key=await crypto.subtle.deriveKey({name:'PBKDF2',salt:data.slice(0,16),iterations:600000,hash:'SHA-256'},seed,{name:'AES-GCM',length:256},false,['decrypt'])
      const bytes=await crypto.subtle.decrypt({name:'AES-GCM',iv:data.slice(16,28)},key,data.slice(28))
      password.value=''
      film.pause()
      document.open()
      document.write(new TextDecoder().decode(bytes))
      document.close()
    }catch{
      error.textContent='Check the review password and try again.'
      submit.disabled=false
      password.select()
    }
  }
''' + page[page.index("  for (const surface of document.querySelectorAll('dialog'))"):]
    page=page.replace('media/orbit.jpg',encode('media/orbit.jpg')).replace('media/',base+'media/')
    page=page.replace('</body>', '<script id="reviewPayload" type="application/octet-stream">'+payload+'</script></body>')
    assert key not in page and '/api/login' not in page
    with zipfile.ZipFile(LAB/'docs/Satellite-Lab-Review.zip','w',zipfile.ZIP_DEFLATED) as bundle:
        bundle.writestr('Satellite-Lab-Review.html',page.encode())
    print(key)
if __name__=='__main__':build()
