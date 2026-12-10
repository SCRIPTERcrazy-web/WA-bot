import os from "node:os";
import {db,setting,setSetting,log} from "./db.js";
import {sendText} from "./whatsapp.js";
import {askAI} from "./ai.js";
import {renderCommandList, findReferenceCommand} from "./commandCatalog.js";

const prefix=()=>setting("prefix",process.env.BOT_PREFIX||"!");
const owners=()=>String(process.env.OWNER_NUMBERS||"").split(",").map(x=>x.trim()).filter(Boolean);
const isAdmin=id=>{const n=String(id||"").split("@")[0].split(":")[0].replace(/\D/g,"");return owners().some(x=>x.replace(/\D/g,"")===n);};
const help=`╭─〔 ULTIMATE BOT 〕
│ Selamat datang! Pilih fitur di bawah.
│
├─ AI & Assistant
├─ Kreatif & Media
├─ Anime, Game & Hiburan
├─ Informasi & Pencarian
├─ Tools & Utilitas
├─ Akun & Ekonomi Bot
└─ Pengaturan Komunitas

Gunakan !commands untuk daftar command lengkap.
Gunakan !commands nama-kategori untuk melihat kategori tertentu.
Gunakan !help untuk bantuan.
╰────────────────────`;

function calc(expr){
 if(!/^[0-9+\-*/().%\s]+$/.test(expr)||!expr.trim()) return null;
 try{
  // Deliberately allow only arithmetic characters; no identifiers or function calls.
  const result=Function(`"use strict"; return (${expr})`)();
  return Number.isFinite(result)?String(result):null;
 }catch{return null;}
}
const recentByChat=new Map();
export async function handleMessage({from,name,text,isGroup=false}){
 const id=from, body=(text||"").trim();
 if(isGroup && setting("group","true")!=="true") return;
 if(setting("antispam","false")==="true"){
  const now=Date.now(),last=recentByChat.get(id)||0;
  if(now-last<3000) return;
  recentByChat.set(id,now);
 }
 db.prepare("INSERT INTO contacts(wa_id,name,last_seen) VALUES(?,?,CURRENT_TIMESTAMP) ON CONFLICT(wa_id) DO UPDATE SET name=excluded.name,last_seen=CURRENT_TIMESTAMP").run(id,name||"");
 db.prepare("INSERT INTO messages(wa_id,direction,body) VALUES(?,?,?)").run(id,"in",body);
 const contact=db.prepare("SELECT * FROM contacts WHERE wa_id=?").get(id);
 if(contact.blocked) return;
 const maintenance=setting("maintenance","off")==="on";
 if(maintenance&&!isAdmin(id)){await sendText(id,"🛠️ Bot sedang dalam pemeliharaan. Silakan coba lagi nanti.");return;}
 const p=prefix();
 if(!body.startsWith(p)){
  if(setting("auto","true")==="true" && setting("ai","true")==="true" && contact.ai_enabled){
   const history=db.prepare("SELECT direction,body FROM messages WHERE wa_id=? ORDER BY id DESC LIMIT 10").all(id).reverse();
   try{await sendText(id,await askAI(body,history));}catch(e){log("error",e.message);await sendText(id,"Maaf, AI sedang mengalami gangguan. Coba lagi nanti.");}
  }
  return;
 }
 const [cmd,...parts]=body.slice(p.length).split(/\s+/); const arg=parts.join(" ");
 const reply=async s=>sendText(id,s);
 switch((cmd||"").toLowerCase()){
 case "menu": case "help": return reply(help);
 case "commands": return reply(renderCommandList(arg));
 case "ping": return reply("🏓 *Pong!*\nBot aktif dan siap menerima pesan.\n🟢 Status: Online");
 case "info": return reply(`🤖 *${process.env.BOT_NAME||"Ultimate Bot"}*\nPlatform: WhatsApp Web (Baileys)\nRuntime: Node.js\nStatus: Online`);
 case "owner": return reply("👨‍💻 Administrator:\n"+(owners().map(x=>" wa.me/"+x).join("\n")||"Kontak admin belum diatur."));
 case "time": return reply("🕒 "+new Intl.DateTimeFormat("id-ID",{dateStyle:"full",timeStyle:"long",timeZone:"Asia/Jakarta"}).format(new Date()));
 case "date": return reply("📅 "+new Intl.DateTimeFormat("id-ID",{dateStyle:"full",timeZone:"Asia/Jakarta"}).format(new Date()));
 case "calc": {const n=calc(arg);return reply(n===null?"Format kalkulator tidak valid. Contoh: !calc 12*5":"🧮 Hasil: "+n);}
 case "ask": if(!arg)return reply("Tulis pertanyaan setelah command. Contoh: !ask Apa itu API?"); return reply(await askAI(arg));
 case "ai": if(!["on","off"].includes(arg))return reply("Gunakan !ai on atau !ai off."); db.prepare("UPDATE contacts SET ai_enabled=? WHERE wa_id=?").run(arg==="on"?1:0,id); return reply("🧠 AI otomatis "+(arg==="on"?"diaktifkan.":"dinonaktifkan."));
 case "translate": {if(!arg)return reply("Contoh: !translate en Selamat pagi");return reply(await askAI("Terjemahkan teks berikut ke bahasa/kode bahasa yang diminta. Format: kode bahasa lalu teks.\n"+arg));}
 case "summarize": if(!arg)return reply("Masukkan teks setelah !summarize."); return reply(await askAI("Ringkas teks berikut dalam poin-poin singkat:\n"+arg));
 case "privacy": return reply("🔐 *Privasi*\nBot menyimpan nomor WhatsApp, nama profil yang tersedia, preferensi, serta riwayat pesan untuk menjalankan layanan. Jangan kirim kata sandi atau data rahasia. Hubungi admin untuk permintaan penghapusan data.");
 case "profile": return reply(`👤 *Profil*\nNomor: ${id}\nNama: ${contact.name||"-"}\nAI: ${contact.ai_enabled?"Aktif":"Nonaktif"}\nBahasa: ${contact.language}`);
 case "language": if(!["id","en"].includes(arg))return reply("Gunakan !language id atau !language en."); db.prepare("UPDATE contacts SET language=? WHERE wa_id=?").run(arg,id); return reply("🌐 Bahasa preferensi diatur ke "+arg+".");
 case "feedback": case "report": if(!arg)return reply(`Tuliskan pesan setelah !${cmd}.`); db.prepare("INSERT INTO feedback(wa_id,kind,body) VALUES(?,?,?)").run(id,cmd,arg); return reply("✅ Terima kasih. Pesan kamu sudah diteruskan ke tim administrator.");
 case "admin": if(!isAdmin(id))return reply("🔒 *ACCESS DENIED*\nCommand ini hanya untuk administrator."); return reply("🛡️ *ADMIN PANEL*\n!stats\n!users\n!block nomor\n!unblock nomor\n!maintenance on|off\n!setwelcome teks\n!setaway teks\n!setprefix simbol\n!setai instruksi\n!logs\n!broadcast template:nama");
 case "stats": if(!isAdmin(id))return reply("🔒 Akses ditolak."); return reply(`📊 *STATISTIK*\nKontak: ${db.prepare("SELECT COUNT(*) n FROM contacts").get().n}\nPesan: ${db.prepare("SELECT COUNT(*) n FROM messages").get().n}\nFeedback: ${db.prepare("SELECT COUNT(*) n FROM feedback").get().n}\nUptime: ${Math.floor(process.uptime())} detik\nRAM: ${Math.round(process.memoryUsage().rss/1024/1024)} MB`);
 case "users": if(!isAdmin(id))return reply("🔒 Akses ditolak."); return reply("👥 Total pelanggan: "+db.prepare("SELECT COUNT(*) n FROM contacts").get().n);
 case "block": case "unblock": if(!isAdmin(id))return reply("🔒 Akses ditolak."); {const target=arg.replace(/\D/g,"");if(!target)return reply("Contoh: !block 628123456789");db.prepare("UPDATE contacts SET blocked=? WHERE wa_id=?").run(cmd==="block"?1:0,target);return reply((cmd==="block"?"🚫 Nomor diblokir: ":"✅ Blokir dibuka: ")+target);}
 case "maintenance": if(!isAdmin(id))return reply("🔒 Akses ditolak."); if(!["on","off"].includes(arg))return reply("Gunakan !maintenance on atau !maintenance off.");setSetting("maintenance",arg);return reply("🛠️ Maintenance: "+arg);
 case "setwelcome": case "setaway": if(!isAdmin(id))return reply("🔒 Akses ditolak.");if(!arg)return reply("Masukkan teks pengaturan.");setSetting(cmd,arg);return reply("✅ Pengaturan "+cmd+" berhasil disimpan.");
 case "setprefix": if(!isAdmin(id))return reply("🔒 Akses ditolak.");if(!arg||arg.length>3)return reply("Prefix harus 1–3 karakter.");setSetting("prefix",arg);return reply("✅ Prefix baru: "+arg);
 case "setai": if(!isAdmin(id))return reply("🔒 Akses ditolak.");if(!arg)return reply("Masukkan instruksi AI.");setSetting("ai_prompt",arg);process.env.AI_SYSTEM_PROMPT=arg;return reply("✅ Instruksi AI diperbarui.");
 case "logs": if(!isAdmin(id))return reply("🔒 Akses ditolak."); return reply(db.prepare("SELECT level,message,created_at FROM logs ORDER BY id DESC LIMIT 8").all().map(x=>`[${x.level}] ${x.message}`).join("\n")||"Belum ada log.");
 case "broadcast": return reply("📣 Broadcast massal tidak diaktifkan untuk menghindari spam dan pembatasan akun. Gunakan pesan hanya kepada kontak yang menyetujui komunikasi.");
 default: { const item=findReferenceCommand(cmd); if(item) return reply(`🧩 *${item.name}* tercantum dalam katalog (${item.category}), tetapi handler fitur ini belum diimplementasikan. Katalog tidak berarti command sudah aktif.`); return reply(`❓ Command *${p}${cmd}* tidak dikenal.\nKetik ${p}help untuk melihat daftar command.`); }
 }
}
