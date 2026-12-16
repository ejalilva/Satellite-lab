"""Build the encrypted single-user GitHub Pages demo. Run locally with cryptography.
Only commit index.html, never the generated access code or a build log.
"""
import base64, hashlib, re, secrets, io, contextlib
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
import build_tour as tour

def demo():
    # Same-origin assets already live alongside the page.
    prior = tour.add
    try:
        tour.add = lambda path: path
        with contextlib.redirect_stdout(io.StringIO()):
            scene = tour.classroom()
    finally:
        tour.add = prior
    assert '/api/login' not in scene and '%%offline@' not in scene and 'qrcode(' not in scene
    return scene.replace('Local preview</strong>', 'Individual demo</strong>').replace(
        'No sharing or logging.', 'Your work stays in this tab.').replace(
        'Online access needed for external videos, town search and archive data.', 'Reload to reset.')

def build():
    code = ''.join(secrets.choice('23456789ABCDEFGHJKLMNPQRSTUVWXYZ') for _ in range(12))
    salt,iv = secrets.token_bytes(16),secrets.token_bytes(12)
    key = hashlib.pbkdf2_hmac('sha256',code.encode(),salt,600000,dklen=32)
    data = AESGCM(key).encrypt(iv,demo().encode(),None)
    payload = base64.b64encode(salt+iv+data).decode()
    page = tour.read('login.html').replace(' name="password"','').replace(' name="username"','')
    page = page.replace('Request a temporary password','Request a demo password').replace('temporary%20password','demo%20password')
    page = page.replace('Use the password you received.', 'Enter the shared demo password.')
    page = page.replace('placeholder="Enter password"','placeholder="Demo password"')
    page = re.sub(r'<button id="back">.*?</button>','<button id="back" hidden>Staff sign-in</button>',page)
    page = re.sub(r'<div id="privacyNote" hidden>.*?</div>', '''<div id="privacyNote" hidden>
      <p>This individual demo checks the password in your browser. Your votes and map labels stay in this tab and reset when you reload. The demo does not connect to a shared classroom.</p>
      <p>GitHub serves this site. Online features such as place search and satellite imagery contact external providers. The project source and sample data are public.</p></div>''',page,flags=re.S)
    page = page.replace('<script>\nconst lettering=', '<script>\n;(() => {\nconst lettering=')
    page = page.replace('</script>\n<script>\n','\n').replace('</script>\n</body>', '})();\n</script>\n</body>')
    page = page.replace('new ResizeObserver(layout).observe(section);','const layoutWatch=new ResizeObserver(layout);layoutWatch.observe(section);')
    page = page[:page.index('  form.onsubmit = async event')] + r'''
  switchMode(true,false);
  password.disabled=submit.disabled=false;
  password.autocomplete='off';
  form.onsubmit=async event=>{
    event.preventDefault();
    if(submit.disabled)return;
    if(!window.crypto?.subtle){error.textContent='Open the secure HTTPS link in a current browser.';return}
    error.textContent='';
    submit.disabled=true;
    submit.querySelector('span').textContent='Opening…';
    let html;
    try{
      const bytes=Uint8Array.from(atob($('#demoData').textContent.trim()),x=>x.charCodeAt(0));
      const normalized=password.value.toUpperCase().replace(/[\s-]/g,'');
      const material=await crypto.subtle.importKey('raw',new TextEncoder().encode(normalized),'PBKDF2',false,['deriveKey']);
      const key=await crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',salt:bytes.slice(0,16),iterations:600000},material,{name:'AES-GCM',length:256},false,['decrypt']);
      html=new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:bytes.slice(16,28)},key,bytes.slice(28)));
    }catch{
      error.textContent='Check the demo password and try again.';
      submit.disabled=false;
      submit.querySelector('span').textContent='Sign in';
      password.select();layout();return;
    }
    password.value='';run=false;sync();layoutWatch.disconnect();
    document.open();document.write(html);document.close();
    window.scrollTo(0,0);
  };
''' + page[page.index("  for (const surface of document.querySelectorAll('dialog'))"):]
    page = page.replace('</body>','<script type="application/octet-stream" id="demoData">'+payload+'</script></body>')
    assert code not in page and '/api/login' not in page and '})();\n</script>' in page
    (tour.LAB/'index.html').write_text(page, encoding='utf8')
    print('-'.join(code[i:i+4] for i in range(0,len(code),4)))

if __name__=='__main__':
    build()
