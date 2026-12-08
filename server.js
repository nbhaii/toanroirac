require("dotenv").config();
const express=require("express"), path=require("path"), fs=require("fs"), crypto=require("crypto");
const multer=require("multer"), Database=require("better-sqlite3"), pdfParse=require("pdf-parse"), mammoth=require("mammoth"), AdmZip=require("adm-zip");
const app=express(),PORT=process.env.PORT||3000,MAX=(Number(process.env.MAX_UPLOAD_MB)||25)*1024*1024;
const root=__dirname,dataDir=path.join(root,"data"),uploadDir=path.join(dataDir,"uploads");
fs.mkdirSync(uploadDir,{recursive:true});fs.mkdirSync(dataDir,{recursive:true});
const db=new Database(path.join(dataDir,"tutor.sqlite"));db.pragma("journal_mode = WAL");
db.exec(`CREATE TABLE IF NOT EXISTS documents(id TEXT PRIMARY KEY,name TEXT NOT NULL,mime TEXT,size INTEGER,subject TEXT,extracted_text TEXT,status TEXT,created_at TEXT);
CREATE TABLE IF NOT EXISTS activities(id INTEGER PRIMARY KEY AUTOINCREMENT,kind TEXT,detail TEXT,created_at TEXT);
CREATE TABLE IF NOT EXISTS settings(key TEXT PRIMARY KEY,value TEXT);`);
app.use(express.json({limit:"1mb"}));
app.use((req,res,next)=>{if(process.env.NODE_ENV==="production"){const pass=process.env.APP_PASSWORD;if(!pass)return res.status(503).send("APP_PASSWORD chưa được cấu hình.");const h=req.headers.authorization||"";const supplied=h.startsWith("Basic ")?Buffer.from(h.slice(6),"base64").toString().split(":").slice(1).join(":"):"";if(supplied!==pass){res.set("WWW-Authenticate","Basic realm=MY_AI_TUTOR");return res.sendStatus(401)}}next()});
app.use((req,res,next)=>{const p=req.path;if(p.startsWith("/data/")||["/server.js","/package.json","/README.md","/render.yaml","/.env"].includes(p))return res.sendStatus(404);next()});
app.use(express.static(root,{index:"index.html",dotfiles:"deny"}));
const storage=multer.diskStorage({destination:uploadDir,filename:(req,file,cb)=>cb(null,crypto.randomUUID()+path.extname(file.originalname).toLowerCase())});
const upload=multer({storage,limits:{fileSize:MAX,files:12},fileFilter:(req,file,cb)=>{const ext=path.extname(file.originalname).toLowerCase();cb(null,[".pdf",".docx",".pptx",".txt",".png",".jpg",".jpeg",".webp"].includes(ext))}});
function log(kind,detail){db.prepare("INSERT INTO activities(kind,detail,created_at) VALUES(?,?,?)").run(kind,detail,new Date().toISOString())}
function cleanName(n){return path.basename(n).replace(/[\\/]/g,"_").slice(0,180)}
async function extract(file,ext){
 if(ext===".pdf"){const b=fs.readFileSync(file);const d=await pdfParse(b);return d.text||""}
 if(ext===".docx"){const d=await mammoth.extractRawText({path:file});return d.value||""}
 if(ext===".txt")return fs.readFileSync(file,"utf8");
 if(ext===".pptx"){const zip=new AdmZip(file),entries=zip.getEntries().filter(e=>/^ppt\/slides\/slide\d+\.xml$/.test(e.entryName)).sort((a,b)=>a.entryName.localeCompare(b.entryName,undefined,{numeric:true}));return entries.map(e=>e.getData().toString("utf8").replace(/<a:br\/>/g,"\n").replace(/<\/a:p>/g,"\n").replace(/<[^>]+>/g," ").replace(/&amp;/g,"&").replace(/&lt;/g,"<").replace(/&gt;/g,">").replace(/&quot;/g,'"')).join("\n")}
 if([".png",".jpg",".jpeg",".webp"].includes(ext))return "";
 return "";
}
app.get("/api/health",(req,res)=>res.json({ok:true,aiReady:!!process.env.OPENAI_API_KEY,model:process.env.OPENAI_MODEL||"gpt-4.1-mini"}));
app.get("/api/documents",(req,res)=>{const rows=db.prepare("SELECT id,name,mime,size,subject,status,created_at,LENGTH(extracted_text) AS characters FROM documents ORDER BY created_at DESC").all();res.json({documents:rows})});
app.post("/api/documents",upload.array("files",12),async(req,res)=>{
 const files=req.files||[];if(!files.length)return res.status(400).json({error:"Không nhận được file hợp lệ."});
 const subject=String(req.body.subject||"Toán rời rạc").slice(0,100),out=[];
 try{for(const f of files){const ext=path.extname(f.originalname).toLowerCase();let text="",status="Đã xử lý";try{text=await extract(f.path,ext);if([".png",".jpg",".jpeg",".webp"].includes(ext))status="Đã lưu · OCR chưa cấu hình";else if(!text.trim())status="Đã lưu · Chưa trích xuất được văn bản"}catch(e){status="Đã lưu · Lỗi trích xuất"}const id=crypto.randomUUID();db.prepare("INSERT INTO documents(id,name,mime,size,subject,extracted_text,status,created_at) VALUES(?,?,?,?,?,?,?,?)").run(id,cleanName(f.originalname),f.mimetype,f.size,subject,text,status,new Date().toISOString());out.push({id,name:cleanName(f.originalname),size:f.size,subject,status,characters:text.length})}log("upload","Tải lên "+files.length+" tài liệu cho "+subject);res.json({documents:out})}catch(e){res.status(500).json({error:"Không thể lưu tài liệu."})}
});

app.get("/api/documents/:id/content",(req,res)=>{
 const d=db.prepare("SELECT id,name,mime,size,subject,status,extracted_text,created_at FROM documents WHERE id=?").get(req.params.id);
 if(!d)return res.status(404).json({error:"Không tìm thấy tài liệu."});
 const content=d.extracted_text||"";
 const lines=content.split(String.fromCharCode(10)).map(x=>x.trim()).filter(Boolean);
 const headings=lines.filter(x=>x.startsWith("CHƯƠNG")||x.startsWith("Chương")||x.startsWith("PHẦN")||x.startsWith("Phần")||x.startsWith("Bài")||x.startsWith("Câu")).slice(0,100);
 const formulas=lines.filter(x=>(x.includes("=")||x.includes("→")||x.includes("↔")||x.includes("∑"))&&x.length<220).slice(0,80);
 const questions=lines.filter(x=>x.startsWith("Câu ")||x.startsWith("Bài ")).slice(0,120);
 res.json({id:d.id,name:d.name,mime:d.mime,size:d.size,subject:d.subject,status:d.status,created_at:d.created_at,characters:content.length,headings,formulas,questions,text:content});
});
app.delete("/api/documents/:id",(req,res)=>{const row=db.prepare("SELECT id FROM documents WHERE id=?").get(req.params.id);if(!row)return res.status(404).json({error:"Không tìm thấy tài liệu"});db.prepare("DELETE FROM documents WHERE id=?").run(req.params.id);res.json({ok:true})});
app.post("/api/chat",async(req,res)=>{
 const message=String(req.body.message||"").trim().slice(0,6000),subject=String(req.body.subject||"Toán rời rạc").slice(0,100),topic=String(req.body.topic||"Tổng hợp").slice(0,100);
 if(!message)return res.status(400).json({error:"Bạn chưa nhập câu hỏi."});
 if(!process.env.OPENAI_API_KEY)return res.status(503).json({error:"Máy chủ chưa cấu hình OPENAI_API_KEY."});
 const docs=db.prepare("SELECT name,extracted_text FROM documents WHERE subject=? AND extracted_text<>'' ORDER BY created_at DESC LIMIT 12").all(subject);
 const context=docs.map(d=>"TÀI LIỆU: "+d.name+"\n"+d.extracted_text).join("\n\n").slice(0,42000);
 const system="Bạn là gia sư cá nhân MY AI TUTOR, dạy bằng tiếng Việt cho người học đang xây nền tảng. Mục tiêu là giúp người học tự trình bày bài thi tự luận. Chủ đề hiện tại: "+topic+". Môn học: "+subject+". ƯU TIÊN NGUỒN: nếu có nội dung tài liệu bên dưới, bám sát thuật ngữ, cách chia mục và dữ kiện của tài liệu; không tự bịa nội dung được cho là trích từ file. Nếu tài liệu không đề cập, nói rõ rồi mới bổ sung kiến thức nền và đánh dấu đó là kiến thức bổ sung. Cách dạy: giải thích khái niệm đơn giản; nêu dấu hiệu nhận dạng dạng bài; hướng dẫn từng bước; làm một ví dụ nhỏ; kết thúc bằng cách trình bày vào bài thi. Không nhảy bước. Nếu người học gửi bài làm, nhận xét điểm đúng, lỗi và cách sửa; không tự khẳng định điểm số chính xác nếu không có rubric.\n\nNỘI DUNG TÀI LIỆU ĐÃ TRÍCH XUẤT:\n"+(context||"Chưa có tài liệu nào được trích xuất.");
 try{const response=await fetch("https://api.openai.com/v1/chat/completions",{method:"POST",headers:{"Authorization":"Bearer "+process.env.OPENAI_API_KEY,"Content-Type":"application/json"},body:JSON.stringify({model:process.env.OPENAI_MODEL||"gpt-4.1-mini",messages:[{role:"system",content:system},{role:"user",content:message}],temperature:.35})});const data=await response.json();if(!response.ok)return res.status(response.status).json({error:data.error?.message||"Lỗi từ dịch vụ AI"});const answer=data.choices?.[0]?.message?.content||"AI chưa trả về nội dung.";log("chat",message.slice(0,300));res.json({answer})}catch(e){res.status(502).json({error:"Không thể kết nối dịch vụ AI."})}
});
app.get("/api/progress",(req,res)=>res.json({activities:db.prepare("SELECT kind,detail,created_at FROM activities ORDER BY id DESC LIMIT 100").all(),documents:db.prepare("SELECT COUNT(*) n FROM documents").get().n}));
app.get("*",(req,res)=>res.sendFile(path.join(root,"index.html")));
app.listen(PORT,()=>console.log("MY AI TUTOR running at http://localhost:"+PORT));
