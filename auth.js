// Sign-in (Firebase Authentication) and consent-based visit tracking.
// 1) Paste your Firebase web app config here.
const firebaseConfig={apiKey:'PASTE_HERE',authDomain:'PASTE_HERE',projectId:'PASTE_HERE',appId:'PASTE_HERE'};
// 2) Your own account's User UID (Firebase console > Authentication > Users). It gets number 1.
const DEVELOPER_UID='PASTE_YOUR_UID';
const V='https://www.gstatic.com/firebasejs/10.12.2/';
const $=id=>document.getElementById(id);
const note=t=>$('authMsg').textContent=t;

// Secret entry without an account. It is visible to anyone who reads this file.
let guest=false;
function secret(){
  if($('email').value.trim()!=='0000'||$('password').value!=='1111')return false;
  guest=true;$('gate').hidden=true;return true;
}

async function start(){
  if(firebaseConfig.apiKey==='PASTE_HERE'){
    note('Sign-in is not set up yet: add your Firebase config in auth.js.');
    $('signin').onclick=()=>secret()||note('Wrong ID or password.');
    return;
  }
  const {initializeApp}=await import(V+'firebase-app.js');
  const A=await import(V+'firebase-auth.js');
  const F=await import(V+'firebase-firestore.js');
  const app=initializeApp(firebaseConfig),auth=A.getAuth(app),db=F.getFirestore(app);
  await A.setPersistence(auth,A.browserLocalPersistence); // stay signed in after closing
  const run=p=>p.catch(e=>note(e.code?.replace('auth/','').replaceAll('-',' ')||e.message));
  const creds=()=>[$('email').value.trim(),$('password').value];
  $('google').onclick=()=>run(A.signInWithPopup(auth,new A.GoogleAuthProvider()));
  $('signin').onclick=()=>secret()||run(A.signInWithEmailAndPassword(auth,...creds()));
  $('signup').onclick=()=>run(A.createUserWithEmailAndPassword(auth,...creds()));
  $('forgot').onclick=()=>run(A.sendPasswordResetEmail(auth,$('email').value.trim()).then(()=>note('If that account exists, a reset email is on its way.')));
  $('signout').onclick=e=>{if(e.isTrusted)run(A.signOut(auth).then(()=>location.reload()))};
  A.onAuthStateChanged(auth,user=>{
    $('gate').hidden=guest||!!user;
    window.userId=user?.uid;
    if(user){askConsent(user,F,db);memberNumber(user,F,db).catch(e=>{$('who').textContent='Member number unavailable';console.warn(e)})}
  });
}

// Permanent numbers: developer is 1, everyone else gets 2, 3, 4… in order of first sign-in.
async function memberNumber(user,F,db){
  const dev=user.uid===DEVELOPER_UID, mine=F.doc(db,'members',user.uid), counter=F.doc(db,'counters','users');
  const number=await F.runTransaction(db,async t=>{
    const have=await t.get(mine);
    if(dev){if(have.data()?.number!==1)t.set(mine,{number:1});return 1}
    if(have.exists())return have.data().number;
    const c=await t.get(counter), next=c.exists()?c.data().last+1:2;
    t.set(counter,{last:next});t.set(mine,{number:next});
    return next;
  });
  const name=dev?'YADU':user.displayName||user.email.split('@')[0];
  window.userLabel=`member number ${number}, ${name}${dev?', the developer of this app':''}`;
  $('who').textContent=`#${number} · ${name}${dev?' · Developer':''}`;
}

// Nothing is tracked unless the user agrees.
function askConsent(user,F,db){
  const saved=document.cookie.match(/(?:^|; )consent=(yes|no)/)?.[1];
  const track=()=>{
    const visits=+(document.cookie.match(/(?:^|; )visits=(\d+)/)?.[1]||0)+1;
    document.cookie=`visits=${visits}; max-age=31536000; path=/; SameSite=Lax; Secure`;
    F.setDoc(F.doc(db,'users',user.uid),{email:user.email,lastSeen:F.serverTimestamp(),visits:F.increment(1),device:navigator.userAgent},{merge:true}).catch(console.warn);
  };
  if(saved==='yes')return track();
  if(saved==='no')return;
  $('consent').hidden=false;
  const choose=v=>{document.cookie=`consent=${v}; max-age=31536000; path=/; SameSite=Lax; Secure`;$('consent').hidden=true;if(v==='yes')track()};
  $('yes').onclick=()=>choose('yes');$('no').onclick=()=>choose('no');
}
start().catch(e=>note('Sign-in could not load: '+e.message));
