/* Optional GitHub Pages transport. No SDK, external scripts or saved passwords. */
(() => {
  'use strict';
  const {url = '', publishableKey = ''} = window.FORMA_SUPABASE || {};
  const endpoint = url.trim().replace(/\/$/, '');
  const key = publishableKey.trim();
  const configured = /^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(endpoint)
    && /^sb_publishable_[a-zA-Z0-9_-]+$/.test(key) && location.protocol === 'https:';
  const ns = 'forma.auth.' + location.pathname.replace(/index\.html$/, '');
  const ownerKey = ns + ':owner';
  const sessionKey = ns + ':session';
  const stored = k => {try {return localStorage.getItem(k)} catch {return null}};
  function session() {
    try {
      const s = JSON.parse(stored(sessionKey));
      if (s && s.url === endpoint && endpoint + '/' + s.uid === stored(ownerKey)) return s;
    } catch {}
    return null;
  }

  async function post(path, params, token) {
    const abort = new AbortController();
    const timer = setTimeout(() => abort.abort(), 20000);
    try {
      const headers = {apikey:key,'Content-Type':'application/json'};
      if (token) headers.Authorization = 'Bearer ' + token;
      const res = await fetch(endpoint + path, {
        method:'POST', headers, body:JSON.stringify(params), credentials:'omit',
        referrerPolicy:'no-referrer', signal:abort.signal, cache:'no-store', redirect:'error'
      });
      if (!res.ok) throw Object.assign(new Error('Request failed'), {status:res.status});
      return res.status === 204 ? null : await res.json();
    } finally {clearTimeout(timer)}
  }

  function saveSession(result) {
    const uid = result.user?.id;
    if (!uid || !result.access_token || !result.refresh_token) throw Error('invalid');
    const owner = endpoint + '/' + uid;
    if (stored(ownerKey) && stored(ownerKey) !== owner) throw Error('owner');
    const s = {uid, url:endpoint, access:result.access_token, refresh:result.refresh_token,
      expires: Date.now() + (Number(result.expires_in) || 3600) * 1000};
    localStorage.setItem(ownerKey,owner);
    localStorage.setItem(sessionKey,JSON.stringify(s));
    return s;
  }

  window.syncNow = () => {};
  window.startSync = ({read,merge,status}) => {
    if (!configured) {status('local');return}
    let timer, busy=false, again=false, synced=false, delay=2000, state, generation=0;
    const known = Object.create(null);
    const report = s => {if (state !== s) {state=s;status(s)}};
    function schedule(ms) {
      clearTimeout(timer);
      timer=setTimeout(run,ms);
    }
    function forget() {
      generation++;
      clearTimeout(timer);
      localStorage.removeItem(sessionKey);
      report('signin');
    }
    async function refresh() {
      const before = session();
      if (!before) return null;
      if (before.expires > Date.now()+60000) return before;
      const update = async () => {
        if (session()?.refresh !== before.refresh) return session();
        try {
          const fresh = await post('/auth/v1/token?grant_type=refresh_token',{refresh_token:before.refresh});
          if (session()?.refresh !== before.refresh) return session();
          return saveSession(fresh);
        } catch (e) {
          if (session()?.refresh !== before.refresh) return session();
          if ([400,401,403].includes(e.status)) {forget();return null}
          throw e;
        }
      };
      return navigator.locks ? navigator.locks.request(ns,update) : update();
    }

    async function run() {
      clearTimeout(timer);
      if (!session()) {report('signin');return}
      if (!navigator.onLine) {report('offline');return}
      if (busy) {again=true;return}
      busy=true;
      again=false;
      const g=generation;
      try {
        const s=await refresh();
        if (!s || generation!==g) return;
        let more=false;
        do {
          const edits=[];
          if (synced && !more) {
            for(const [id,row] of Object.entries(read())) {
              if (row.ts > (known[id]||0)) edits.push({key:id,ts:row.ts,value:row.value});
              if(edits.length===16) break;
            }
          }
          if (!synced || edits.length) report('syncing');
          const delta=await post('/rest/v1/rpc/forma_sync',{known,edits},s.access);
          if (generation!==g || !session()) return;
          const incoming=Object.create(null);
          const current=read();
          for(const [id,row] of Object.entries(delta)) {
            if (id in Object.prototype || !Number.isSafeInteger(row.ts)) throw Error('invalid record');
            if (row.ts > (current[id]?.ts||0)) incoming[id]=row;
          }
          if(Object.keys(incoming).length) await merge(incoming);
          for(const [id,row] of Object.entries(delta)) known[id]=row.ts;
          more=Object.keys(delta).length>=32;
          synced=true;
          if(!more && edits.some(row=>(known[row.key]||0)<row.ts)) throw Error('missing update');
        } while (more || Object.entries(read()).some(([id,row])=>row.ts>(known[id]||0)));
        delay=2000;
        report('synced');
      } catch(e) {
        if (g !== generation) return;
        if(e.status===401) {forget();return}
        report(navigator.onLine?'error':'offline');
        schedule(delay);
        delay=Math.min(60000,delay*2);
      } finally {
        busy=false;
        if(again) schedule(200);
      }
    }

    window.formaSignIn = () => {
      if (session()) {run();return}
      const d=document.createElement('dialog');
      d.style.cssText='width:min(90vw,390px);border:1px solid #45474c;border-radius:20px;color:white;background:#17191c;padding:24px;margin:auto;box-sizing:border-box';
      d.innerHTML='<form style="display:grid;gap:16px"><h2>Sign in to Forma</h2><input type="email" autocomplete="username" placeholder="Email" aria-label="Email" required><input type="password" autocomplete="current-password" placeholder="Password" aria-label="Password" required><p role="status" style="color:#c7cacc;font-size:14px;line-height:1.5">Your local workouts will sync to this account. Use your own device.</p><button type="submit" class="primary full">Sign in</button><button type="button" style="color:white;padding:10px">Cancel</button></form>';
      const [email,pw]=d.querySelectorAll('input');
      for(const field of [email,pw]) field.style.cssText='background:#282a2f;color:white;border:1px solid #54565b;padding:12px;border-radius:10px;width:100%;box-sizing:border-box;font-size:16px';
      const [submit,cancel]=d.querySelectorAll('button');
      cancel.onclick=()=>d.close();
      d.onclose=()=>d.remove();
      d.querySelector('form').onsubmit=async e=>{
        e.preventDefault();
        submit.disabled=true;
        try {
          const result=await post('/auth/v1/token?grant_type=password',{email:email.value.trim(),password:pw.value});
          if(!d.open) return;
          saveSession(result);
          d.close();
          generation++;
          synced=false;
          run();
        } catch (err) {
          d.querySelector('p').textContent=err.message==='owner'?
            'This device is linked to another account. Sign in with its original account.':
            'Could not sign in. Check your email, password, connection and project settings.';
        } finally {pw.value='';submit.disabled=false}
      };
      document.body.append(d);
      d.showModal();
    };
    window.formaSignOut = () => {
      if (!confirm('Sign out on this device? Your workouts stay on this device. Only the same account can sync again.')) return;
      const s=session();
      forget();
      if(s) post('/auth/v1/logout?scope=local',{},s.access).catch(()=>{});
    };
    window.syncNow=()=>{
      if (!session()) {report('signin');return}
      report(navigator.onLine?'syncing':'offline');
      schedule(350);
    };
    window.addEventListener('online',run);
    window.addEventListener('offline',()=>{if(session()) report('offline')});
    window.addEventListener('storage',event=>{if(event.key===sessionKey){generation++;run()}});
    document.addEventListener('visibilitychange',()=>{if(!document.hidden || state==='syncing') run()});
    setInterval(()=>{if(!document.hidden && !busy && state==='synced')run()},60000);
    run();
  };
})();
