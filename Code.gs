// 在 Google 試算表的 Apps Script 中貼上。設定 SPREADSHEET_ID 和 ADMIN_KEY 後部署。
const SHEET = 'ExhibitEvents';
const HEAD = ['eventId','time','type','recordId','payload'];
function output_(obj, callback) {
  const json = JSON.stringify(obj);
  if (callback && /^[A-Za-z_$][\w$]{0,60}$/.test(callback))
    return ContentService.createTextOutput(callback + '(' + json + ');').setMimeType(ContentService.MimeType.JAVASCRIPT);
  return ContentService.createTextOutput(json).setMimeType(ContentService.MimeType.JSON);
}
function sheet_() {
  const id = PropertiesService.getScriptProperties().getProperty('SPREADSHEET_ID');
  if (!id) throw Error('未設定試算表');
  const book = SpreadsheetApp.openById(id);
  let sheet = book.getSheetByName(SHEET);
  if (!sheet) { sheet = book.insertSheet(SHEET); sheet.appendRow(HEAD); }
  return sheet;
}
function rows_(sheet) {
  if (sheet.getLastRow() < 2) return [];
  return sheet.getRange(2,1,sheet.getLastRow()-1,5).getValues().map(r => {
    try { return {eventId:String(r[0]),time:String(r[1]),type:String(r[2]),recordId:String(r[3]),data:JSON.parse(r[4])}; }
    catch (_) { return null; }
  }).filter(Boolean);
}
function clean_(s,n) { return String(s || '').replace(/[\u0000-\u001f]/g,' ').trim().slice(0,n); }
function validId_(s) { return typeof s === 'string' && /^[a-zA-Z0-9_-]{8,100}$/.test(s); }
function publicBoard_(rows) {
  const votes = {}, wishes = {}, likes = {};
  rows.forEach(r => {
    const d = r.data;
    if (r.type === 'vote') votes[d.foodId] = (votes[d.foodId] || 0) + 1;
    if (r.type === 'wish') wishes[r.recordId] = {id:r.recordId,name:d.name,author:d.author,desc:d.desc,likes:1,time:r.time};
    if (r.type === 'like') likes[d.wishId] = (likes[d.wishId] || 0) + 1;
  });
  return {votes, wishes:Object.values(wishes).map(w => ({...w,likes:w.likes+(likes[w.id]||0)})).reverse()};
}
function doGet(e) {
  try {
    const p = e.parameter || {};
    if (p.action !== 'board') return output_({ok:false,error:'unknown action'},p.callback);
    // 此端點僅提供公開留言與票數。
    const lock = LockService.getScriptLock(); lock.waitLock(20000);
    try { return output_({ok:true,...publicBoard_(rows_(sheet_()))},p.callback); }
    finally { lock.releaseLock(); }
  } catch (_) { return output_({ok:false,error:'讀取失敗'},e.parameter && e.parameter.callback); }
}
function doPost(e) {
  try {
    const p = JSON.parse(e.postData.contents);
    if (p.action === 'admin') {
      const expected = PropertiesService.getScriptProperties().getProperty('ADMIN_KEY');
      if (!expected || p.key !== expected) return output_({ok:false,error:'管理碼錯誤'});
      const lock = LockService.getScriptLock(); lock.waitLock(20000);
      try { return output_({ok:true,rows:rows_(sheet_())}); } finally { lock.releaseLock(); }
    }
    if (p.action !== 'append' || !validId_(p.eventId) || !validId_(p.recordId)) throw Error('資料格式錯誤');
    const d = p.data || {}; let data;
    if (p.type === 'vote') {
      if (!['seaweed','peas','curry','broccoli','leafy-greens'].includes(d.foodId)) throw Error('菜色錯誤');
      data = {foodId:d.foodId};
    } else if (p.type === 'wish') {
      data = {name:clean_(d.name,40),author:clean_(d.author,20)||'熱心觀眾',desc:clean_(d.desc,300)};
      if (!data.name) throw Error('缺少菜名');
    } else if (p.type === 'like') {
      if (!validId_(d.wishId)) throw Error('留言編號錯誤');
      data = {wishId:d.wishId};
    } else if (p.type === 'passport') {
      data = {name:clean_(d.name,12),stamps:Array.isArray(d.stamps)?d.stamps.slice(0,5).map(Boolean):[],quiz:Math.max(0,Math.min(3,Number(d.quiz)||0)),npc:!!d.npc,padlet:!!d.padlet,changedAt:Number(d.changedAt)||0};
      if (!data.name || data.stamps.length !== 5) throw Error('護照資料錯誤');
    } else throw Error('類型錯誤');
    const lock = LockService.getScriptLock(); lock.waitLock(20000);
    try {
      const sheet = sheet_(), rows = rows_(sheet);
      if (rows.some(r => r.eventId === p.eventId)) return output_({ok:true,duplicate:true});
      if (p.type === 'like' && !rows.some(r => r.type === 'wish' && r.recordId === data.wishId)) throw Error('留言不存在');
      sheet.appendRow([p.eventId,new Date().toISOString(),p.type,p.recordId,JSON.stringify(data)]);
      SpreadsheetApp.flush();
      return output_({ok:true});
    } finally { lock.releaseLock(); }
  } catch (err) { return output_({ok:false,error:clean_(err.message,120)}); }
}
