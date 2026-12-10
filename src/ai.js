export async function askAI(question, history=[]){
 if(!process.env.OPENAI_API_KEY) return "Fitur AI belum dikonfigurasi oleh administrator.";
 const base=(process.env.OPENAI_BASE_URL||"https://api.openai.com/v1").replace(/\/$/,"");
 const messages=[
  {role:"system",content:process.env.AI_SYSTEM_PROMPT||"You are a helpful assistant."},
  ...history.slice(-10).map(x=>({role:x.direction==="in"?"user":"assistant",content:x.body})),
  {role:"user",content:question}
 ];
 const r=await fetch(`${base}/chat/completions`,{
  method:"POST",headers:{Authorization:`Bearer ${process.env.OPENAI_API_KEY}`,"Content-Type":"application/json"},
  body:JSON.stringify({model:process.env.OPENAI_MODEL||"gpt-4.1-mini",messages,temperature:0.5})
 });
 const data=await r.json();
 if(!r.ok) throw new Error(data.error?.message||"AI request failed");
 return data.choices?.[0]?.message?.content?.trim()||"Maaf, AI belum bisa memberikan jawaban.";
}
