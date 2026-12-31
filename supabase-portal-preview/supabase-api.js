/* Final integration candidate; no legacy fallback or privileged key. */
window.PortalAPI = (() => {
 const client = supabase.createClient('https://dzpzkefhyxbsifqqhrun.supabase.co','sb_publishable_i-xaep-01dbn3bNIM8bCfQ_bSmkvDBJ',{auth:{persistSession:false,autoRefreshToken:true,detectSessionInUrl:false}});
 const keys=['deeni12','mutalia','madaniPhool','hazri','qafila','test','takhrij','tahqeeq','fatwe','photo'];
 const labels=['12 دینی کام','مطالعہ','مدنی پھول','حاضری','مدنی قافلہ','ماہانہ ٹیسٹ رزلٹ','تخریج حدیث','تحقیق حدیث','فتاویٰ','طالب علم کی تصویر'];
 let profile=null, cache=null;
 async function rpc(name,args={}){const {data,error}=await client.rpc(name,args);if(error)throw Error(error.message);return data;}
 async function login(u,p){const email=u.includes('@')?u:'u'+Array.from(new TextEncoder().encode(u)).map(x=>x.toString(16).padStart(2,'0')).join('')+'@portal.invalid';const {error}=await client.auth.signInWithPassword({email,password:p});if(error)throw Error('Incorrect username or password');try{profile=await rpc('portal_get_my_profile');const prior=device();if(prior&&prior.username!==profile.username){try{await disableNotifications();}catch(e){console.warn('Previous device cleanup incomplete');}}}catch(e){await logout();throw e;}}
 async function logout(){try{await disableNotifications();}catch(e){console.warn('Device cleanup incomplete');}finally{profile=null;cache=null;await client.auth.signOut({scope:'local'});}}
 function marks(rows,day){return Object.fromEntries(rows.filter(r=>r.date===day).map(r=>[r.username,r.status]));}
 function totals(rows){const g={};for(const r of rows){const month=r.date.slice(0,7),k=r.username+'|'+month,o=g[k]|| (g[k]={username:r.username,month,p:0,l:0,a:0});if(['P','L','A'].includes(r.status))o[r.status.toLowerCase()]++;}return Object.values(g);}
 async function list(){const [students0,entries0,att0,time0,cfg,pubs,photos,alumni,users,lockMap,studentPrecautions]=await Promise.all([rpc('portal_get_students'),rpc('portal_get_performance'),rpc('portal_get_attendance'),rpc('portal_get_time_attendance'),rpc('portal_get_configuration'),rpc('portal_get_salary_publications'),rpc('portal_get_photos'),profile.role==='admin'?rpc('portal_get_alumni'):[],profile.role==='admin'?rpc('portal_final_admin_users'):null,rpc('portal_get_time_locks').catch(()=>null),profile.role==='student'?rpc('portal_get_my_student_precautions').catch(()=>null):null]);const students=students0.filter(s=>s.status==='active');const ids=new Set(students.map(s=>s.username));const filter=rows=>rows.filter(r=>ids.has(r.username));const att=filter(att0);const time=filter(time0);const last=att.map(r=>r.date).sort().pop();for(const s of students){const l=lockMap?.[String(s.username).trim()];s.timeLock=typeof l?.locked==='boolean'?l:null;}const classes=cfg.classes.map(c=>({class:c['جماعت'],f:Object.fromEntries(keys.flatMap((k,i)=>{const v=c[labels[i]];return v==null||v===''||v==='نہیں'?[]:[[k,Number(v)||0]];}))}));cache={ok:true,ver:'SB-staff-sign-7',me:profile,students,users,entries:filter(entries0),classes,custom:cfg.custom,keys:keys.concat(cfg.custom.map(c=>c.key)),labels,targets:cfg.targets,photos,attlast:last?{date:last,marks:marks(att,last)}:null,attsum:totals(att),attendanceRaw:time,studentPrecautions,publishedSalaries:pubs.map(p=>({...p,month:String(p.month).slice(0,7)})),showSalary:true,alumni,regular:att};return cache;}
 function attendanceToday(){const p=Object.fromEntries(new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Kolkata',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date()).map(x=>[x.type,x.value]));return p.year+'-'+p.month+'-'+p.day;}
 function summary(u,m){const rows=cache.attendanceRaw.filter(r=>r.username===u&&r.date.slice(0,7)===m&&String(r.date).slice(0,10)<=attendanceToday());const summary={};let totalLate=0,totalLateIn=0,totalEarlyOut=0;const mins=t=>t?Number(t.slice(0,2))*60+Number(t.slice(3,5)):null;for(const r of rows){const i=mins(r.inTime),o=mins(r.outTime),active=['Present','Half Day'].includes(r.status),lateIn=active&&i!==null?Math.max(0,i-480):0,earlyOut=active&&o!==null?Math.max(0,960-o):0;totalLateIn+=lateIn;totalEarlyOut+=earlyOut;totalLate+=lateIn+earlyOut;(summary[r.status]??=[]).push({...r,inTime:r.inTime||'--',outTime:r.outTime||'--',inTimeRaw:r.inTime||'',outTimeRaw:r.outTime||'',lateMins:lateIn+earlyOut,lateIn,earlyOut,hours:r.totalHours||0,approved:r.approved||'Pending'});}return {ok:true,summary,totalLate,totalLateIn,totalEarlyOut,appStatus:rows.length&&rows.every(r=>r.approved==='Approved')?'Approved':rows.some(r=>r.approved==='Rejected')?'Rejected':'Pending',keys:[]};}
 async function write(name,args){const r=await rpc(name,args);if(r?.ok===false||r?.success===false)throw Error(r.msg||r.message||'Write failed');return r;}
 function askReason(){const r=window.prompt('Enter correction/deletion reason (minimum 3 characters)');if(!r||r.trim().length<3)throw Error('Cancelled: valid reason required');return r.trim();}
 function numbers(v){return Object.fromEntries(Object.entries(v||{}).map(([k,x])=>{if(x===''||x==null||!Number.isFinite(Number(x))||Number(x)<0||(k==='test'&&Number(x)>50)||(k==='qafila'&&Number(x)>3))throw Error('Invalid value: '+k);return [k,Number(x)];}));}
 async function call(o,u,p){try{if(o.action==='list'&&!profile){if(!u||!p)throw Error('Sign in required');await login(u,p);try{return await list();}catch(e){profile=null;cache=null;await client.auth.signOut({scope:'local'});throw e;}}if(!profile)throw Error('Sign in required');if(o.action==='list')return await list();if(!cache)throw Error('Refresh portal first');switch(o.action){case 'getTimeLocks':return {ok:true,locks:await rpc('portal_get_time_locks')};case 'loadPhotos':return {ok:true,photos:await rpc('portal_get_photos')};case 'attDay':case 'getAtt':return {ok:true,attday:marks(cache.regular.filter(r=>!o.cls||r.class===o.cls),o.date),keys:[]};case 'attMonth':return {ok:true,days:Object.fromEntries(cache.regular.filter(r=>r.username===o.student&&r.date.slice(0,7)===o.month).map(r=>[r.date,r.status])),keys:[]};case 'getTimeSummary':await list();return summary(o.username,o.month);case 'alumniData':return await rpc('portal_get_alumni_data',{p_username:o.username,p_month:o.month||new Date().toISOString().slice(0,7)});case 'add': await write('portal_add_performance',{p_username:o.student,p_month:o.date.slice(0,7),p_data:numbers(o.vals),p_note:o.note||''});return list();
case 'photo': await write('portal_save_photo',{p_username:o.student,p_img:o.img});return list();
case 'editEntry':case 'delEntry':{const e=cache.entries.find(e=>String(e.id)===String(o.id));if(!e?.migration_id)throw Error('Record ID unavailable; install backend patch and refresh');if(o.action==='editEntry'&&o.date.slice(0,7)!==e.date.slice(0,7))throw Error('Changing entry month is not supported');const reason=askReason();if(o.action==='editEntry')await write('portal_edit_performance',{p_record_id:e.migration_id,p_data:numbers(o.vals),p_note:o.note||'',p_reason:reason});else await write('portal_delete_record',{p_table:'Entries',p_record_id:e.migration_id,p_reason:reason});return list();}
case 'setTarget':{const data=Object.fromEntries((o.fields||[]).filter(k=>k!=='photo').map(k=>[k,Number(o.tj?.[k]||0)]));await write('portal_set_target',{p_class:o.cls,p_month:o.month,p_data:data});return list();}
case 'saveAtt':{const jobs=Object.entries(o.marks||{}).filter(([u,s])=>cache.regular.find(r=>r.username===u&&r.date===o.date)?.status!==s);const reason=jobs.some(([u])=>cache.regular.some(r=>r.username===u&&r.date===o.date))?askReason():null;let saved=0;try{for(const [u,s] of jobs){const old=cache.regular.find(r=>r.username===u&&r.date===o.date);if(old)await write('portal_edit_attendance',{p_record_id:old.migration_id,p_status:s,p_reason:reason});else await write('portal_mark_attendance',{p_username:u,p_date:o.date,p_status:s});saved++;}}catch(e){await list();throw Error(saved+' changes saved before error: '+e.message+'; refresh before retry');}const fresh=await list();return {...fresh,saved};}
case 'submitTimeAtt':case 'editTimeAttendance':{const u=o.student||o.username;if(!/^\d{4}-\d{2}-\d{2}$/.test(String(o.date||''))||o.date>attendanceToday())throw Error('Aane wali date ki hazri nahi lag sakti.');await write('portal_save_time_attendance',{p_username:u,p_date:o.date,p_status:o.status,p_in_time:o.inTime||null,p_out_time:o.outTime||null,p_precaution:profile.role==='student'&&o.precaution!=null?String(o.precaution):null});const fresh=await list();return {...fresh,attendance:fresh.attendanceRaw.find(r=>r.username===u&&r.date===o.date),timeLock:await rpc('portal_get_time_lock',{p_username:u})};}
case 'toggleAttendanceApproval':{const dates=o.all?cache.attendanceRaw.filter(r=>r.username===o.username&&r.date.slice(0,7)===o.month).map(r=>r.date):o.dates||[o.date];await write('portal_final_approval',{p_username:o.username,p_dates:[...new Set(dates.filter(d=>typeof d==='string'&&d.slice(0,10)<=attendanceToday()))],p_status:o.status});return list();}
case 'getSalaryPreview':case 'downloadSalaryPDF':case 'downloadSalaryExcel':{const staff=['admin','teacher'].includes(profile.role),signed=o.action!=='getSalaryPreview'&&staff;const r=await rpc(signed?'portal_staff_salary_export':'portal_get_salary_preview',{p_username:o.username,p_month:o.month});if(!r?.ok)return r||{ok:false,msg:'Salary unavailable'};if(!signed)delete r.managerSignature;if(o.action==='getSalaryPreview')return {ok:true,html:PortalSalary.html(r,staff)};if(signed&&!r.managerSignature)throw Error('Staff salary export signature unavailable');return await PortalSalary.download(r,o.action==='downloadSalaryPDF'?'pdf':'xlsx',staff);}
case 'toggleSalaryPublish':await write('portal_set_salary_publish',{p_username:o.username,p_month:o.month,p_publish:o.publish});return list();
case 'delTarget':await write('portal_final_delete_target',{p_class:o.cls,p_month:o.month});return list();
case 'addCustom':case 'delCustom':await write('portal_final_custom',{p_action:o.action==='addCustom'?'add':'delete',p_key:o.key||null,p_en:o.en||'',p_ur:o.ur||'',p_mode:o.mode||'sum'});return list();
case 'passOut':await write('portal_passout_students',{p_usernames:o.usernames||[o.username],p_date:o.date,p_note:o.note||''});return list();
case 'restoreUser':await write('portal_restore_student',{p_username:o.username});return list();
case 'addUser':case 'editUser':{
  if(o.role!=='student')throw Error('Teacher and admin accounts are managed securely in Supabase Auth.');
  if(o.action==='editUser'){
    if(o.np)throw Error('Passwords are managed in Supabase Auth. Clear the password field to save profile.');
    await write('portal_final_save_student',{p_username:o.nu,p_name:o.name,p_class:o.cls,p_name_en:o.nameEn||'',p_class_en:o.classEn||'',p_father_name:o.fatherName||'',p_father_name_en:o.fatherNameEn||'',p_basic_salary:Number(o.basicSalary||0),p_account:o.account||'',p_ifsc:o.ifsc||'',p_bank:o.bank||'',p_aadhar:o.aadhar||'',p_create:false});
    return list();
  }
  if(profile.role!=='admin')throw Error('Only an active portal admin may create student logins.');
  const password=String(o.np??'');
  if(!password.trim())throw Error('Password was not received by the save request. Refresh the portal and enter it again.');
  if(Array.from(password).length<8)throw Error('Save request received fewer than 8 password characters.');
  if(new TextEncoder().encode(password).length>72)throw Error('Save request received a password longer than 72 UTF-8 bytes.');
  const {data,error}=await client.functions.invoke('portal-create-student',{body:{
    username:o.nu,password,name:o.name,cls:o.cls,nameEn:o.nameEn||'',classEn:o.classEn||'',
    fatherName:o.fatherName||'',fatherNameEn:o.fatherNameEn||'',basicSalary:Number(o.basicSalary||0),
    account:o.account||'',ifsc:o.ifsc||'',bank:o.bank||'',aadhar:o.aadhar||''
  }});
  if(error){
    let msg='Account creation could not be confirmed. Check Users before retrying.';
    try {
      const status=error.context?.status;
      const response=await error.context?.json();
      if(response?.ok===false&&typeof response.msg==='string'){
        msg=response.msg;
        // A confirmed rejection means the Edge function says no new login was
        // saved, or the request was rejected before any account was created.
        const confirmedRejection=(status===400||status===409)&&(
          response.retryable===true ||
          msg==='Student details were rejected. No new login was saved.' ||
          msg==='This username is already in use.' ||
          msg==='This username already has an Auth account. No existing password was changed.' ||
          msg==='Username or password does not meet Supabase Auth requirements.' ||
          msg==='Name and class are required.' ||
          msg==='Invalid basic salary.' ||
          msg==='Invalid student details.' ||
          msg==='Username must contain letters, numbers, underscore or hyphen.'
        );
        if(confirmedRejection)return {ok:false,msg,retryable:true};
      }
    }catch{}
    throw Error(msg);
  }
  if(data?.ok!==true)throw Error('Account creation could not be confirmed. Check Users before retrying.');
  try{return await list();}catch{throw Error('Student and login created. Refresh the portal; do not create the same student again.');}
}
case 'delUser':{
  if(profile.role!=='admin')throw Error('Only an active portal admin may delete a student.');
  const username=String(o.username??'');
  if(!username||String(o.confirmUsername??'')!==username)throw Error('Confirm the exact student username.');
  const target=cache.users?.find(x=>String(x.username)===username);
  if(!target||target.role!=='student'||username===String(profile.username))throw Error('Only student accounts may be deleted.');
  const reason=String(o.reason??'').trim();
  if(reason.length<3||reason.length>250)throw Error('A deletion reason is required (3–250 characters).');
  const args={p_username:username,p_confirm_username:username,p_reason:reason,p_expected_name:String(o.expectedName??''),p_expected_class:String(o.expectedClass??'')};
  const uncertain={ok:false,uncertain:true,msg:'Deletion could not be confirmed. Refresh Users before retrying.'};
  let response;
  try{response=await client.rpc('portal_delete_empty_student',args);}catch{return uncertain;}
  if(response.error){
    const code=String(response.error.code||'');
    // PostgreSQL SQLSTATE indicates transaction rollback. Transport and gateway
    // errors are uncertain, so never retry a destructive request automatically.
    if(code==='22023'||code==='42501')return {ok:false,msg:response.error.message||'Deletion rejected.'};
    if(code==='23503')return {ok:false,msg:'Student has linked data. Use Pass Out instead.'};
    if(code==='55P03'||code==='40P01')return {ok:false,msg:'Database is busy. Refresh Users and try again.'};
    if(/^[0-9A-Z]{5}$/.test(code))return {ok:false,msg:'Deletion rejected (database code '+code+'). No changes saved.'};
    if(code==='PGRST202')return {ok:false,msg:'Delete function not installed. Run the supplied Supabase SQL first.'};
    return uncertain;
  }
  if(response.data?.ok!==true)return uncertain;
  try{return await list();}catch{return {ok:false,uncertain:true,msg:'Student deleted. Refresh Users before making another request.'};}
}
case 'unlockTimeAttendance':await write('portal_unlock_time_attendance',{p_username:o.username});return list();
default:return {ok:false,msg:'This action is not yet integrated; no data changed.'};}}catch(e){return {ok:false,msg:e.message||'Supabase request failed'};}}
 const deviceKey='portal-final-push:'+new URL('./',location.href).pathname;
 let pushBusy=false;
 function device(){try{return JSON.parse(localStorage.getItem(deviceKey)||'null')}catch{return null}}
 function pushBytes(s){return Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')+'='.repeat((4-s.length%4)%4)),c=>c.charCodeAt(0));}
 async function pushReg(){if(!('serviceWorker'in navigator)||!('PushManager'in window)||!('Notification'in window))throw Error('Install portal on Home Screen and open it to enable notifications.');const r=await navigator.serviceWorker.register('./sw.js',{scope:'./'});await navigator.serviceWorker.ready;return r;}
 async function enableNotifications(){
  if(!profile)throw Error('Sign in required');if(pushBusy)throw Error('Please wait');pushBusy=true;
  try{if(!('Notification'in window))throw Error('Install the app on Home Screen first.');if(await Notification.requestPermission()!=='granted')throw Error('Notification permission not granted.');
   const reg=await pushReg();let sub=await reg.pushManager.getSubscription();const old=device();
   if(sub&&(!old||old.username!==profile.username)){await sub.unsubscribe();sub=null;localStorage.removeItem(deviceKey);}
   if(!sub)sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:pushBytes('BCzzKWvkKf7XCxvyOgYnjXGUn7Tt_ge1Rvxl0rl460JxMo3e65GLZtxXjB-OAbTFiq2fKsD4z9xIOLQ5GCiK0xE')});
   const j=sub.toJSON();try{const r=await write('portal_register_push_device',{p_endpoint:j.endpoint,p_p256dh:j.keys.p256dh,p_auth_key:j.keys.auth,p_device_name:'Talaba Portal',p_user_agent:navigator.userAgent});if(!r.subscriptionId)throw Error('Registration response missing subscription ID');localStorage.setItem(deviceKey,JSON.stringify({username:profile.username,id:r.subscriptionId}));return 'Salam! Notifications enabled.';}catch(e){await sub.unsubscribe();localStorage.removeItem(deviceKey);throw e;}
  }finally{pushBusy=false;}
 }
 async function disableNotifications(){if(pushBusy)throw Error('Please wait');pushBusy=true;const old=device();let error=null;
  try{if(old&&profile?.username===old.username){try{await write('portal_remove_push_device',{p_subscription_id:old.id});}catch(e){error=e;}}
   if('serviceWorker'in navigator){const r=await navigator.serviceWorker.getRegistration(new URL('./',location.href).href);const sub=await r?.pushManager?.getSubscription();if(sub)await sub.unsubscribe();}
   localStorage.removeItem(deviceKey);if(error)throw error;return 'Notifications disabled on this device.';
  }finally{pushBusy=false;}
 }
 return {call,logout,enableNotifications,disableNotifications};
})();
