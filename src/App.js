import React,{ useState, useEffect } from "react";

const MONTHS = ["January","February","March","April","May","June","July","August","September","October","November","December"];
const today = new Date();
function getDaysInMonth(y,m){return new Date(y,m+1,0).getDate();}
function getDayName(y,m,d){return["Sun","Mon","Tue","Wed","Thu","Fri","Sat"][new Date(y,m,d).getDay()];}

const STORAGE_KEY = "milklog_v1";
function load(){try{const r=localStorage.getItem(STORAGE_KEY);return r?JSON.parse(r):null;}catch{return null;}}
function persist(d){try{localStorage.setItem(STORAGE_KEY,JSON.stringify(d));}catch{}}

const DEFAULT_DATA = {
  profile:{name:"",vendorName:"",phone:""},
  settings:{defaultQty:"1",pricePerLiter:"120"},
  months:{}
};

const SC = {
  cash:   {bg:"#f0fdf4",border:"#86efac",text:"#15803d"},
  credit: {bg:"#fffbeb",border:"#fcd34d",text:"#92400e"},
  none:   {bg:"#fff1f2",border:"#fda4af",text:"#be123c"},
  absent: {bg:"#faf5ff",border:"#d8b4fe",text:"#6b21a8"},
  "":     {bg:"#ffffff",border:"#e5e7eb",text:"#9ca3af"},
};

const fonts = `
@import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=DM+Mono:wght@400;500&display=swap');
*{box-sizing:border-box;margin:0;padding:0;-webkit-tap-highlight-color:transparent;}
body{background:#f9fafb;}
input[type=number]::-webkit-inner-spin-button{opacity:0.5;}
select{-webkit-appearance:none;-moz-appearance:none;appearance:none;}
`;

export default function App() {
  const [appData, setAppData] = useState(()=>load()||DEFAULT_DATA);
  const [screen, setScreen] = useState("main");
  const [year, setYear] = useState(today.getFullYear());
  const [month, setMonth] = useState(today.getMonth());
  const [editPrice, setEditPrice] = useState(false);
  const [priceInput, setPriceInput] = useState("");
  const [pd, setPd] = useState(null);
  const [sd, setSd] = useState(null);
  const [savedOk, setSavedOk] = useState(false);
  const [lockedDays, setLockedDays] = useState({});

  useEffect(()=>{persist(appData);},[appData]);

  function toggleLock(key){setLockedDays(prev=>({...prev,[key]:!prev[key]}));}

  const mk = `${year}-${month}`;
  const mr = appData.months?.[mk]||{priceOverride:null,days:{}};
  const price = mr.priceOverride!=null?parseFloat(mr.priceOverride):(parseFloat(appData.settings?.pricePerLiter)||120);
  const defQty = appData.settings?.defaultQty||"1";

  function updMr(newMr){
    const newData={...appData,months:{...appData.months,[mk]:newMr}};
    setAppData(newData);
  }

  function setDF(day, field, value) {
    const days = { ...mr.days };
    const ex = days[day] || { qty: defQty, status: "" };
    let updated = { ...ex, [field]: value };
    if(field==="status"&&(value==="none"||value==="absent")) updated.qty="0";
    if(field==="status"&&(value==="cash"||value==="credit")&&(!ex.qty||ex.qty==="0")) updated.qty=defQty;
    days[day] = updated;
    updMr({ ...mr, days });
  
    // Auto-lock as soon as any status is selected
    if(field==="status" && value !== "") {
      const lockKey = `${mk}-${day}`;
      setLockedDays(prev => ({ ...prev, [lockKey]: true }));
    }
    // Auto-unlock if status is cleared
    if(field==="status" && value === "") {
      const lockKey = `${mk}-${day}`;
      setLockedDays(prev => ({ ...prev, [lockKey]: false }));
    }
  }

  function savePrice(){
    const p=parseFloat(priceInput);
    if(!isNaN(p)&&p>0)updMr({...mr,priceOverride:p});
    setEditPrice(false);
  }

  function prevM(){if(month===0){setYear(y=>y-1);setMonth(11);}else setMonth(m=>m-1);}
  function nextM(){if(month===11){setYear(y=>y+1);setMonth(0);}else setMonth(m=>m+1);}

  function openProfile(){setPd({...appData.profile});setSd({...appData.settings});setScreen("profile");}
  function saveProfile(){
    setAppData(prev=>({...prev,profile:pd,settings:sd}));
    setSavedOk(true);
    setTimeout(()=>{setSavedOk(false);setScreen("main");},900);
  }

  let totalL=0,cashL=0,creditL=0,purDays=0,absDays=0,noBuyDays=0;
  Object.values(mr.days||{}).forEach(d=>{
    const q=parseFloat(d.qty)||0;
    if(d.status==="cash"||d.status==="credit"){totalL+=q;purDays++;}
    if(d.status==="cash")cashL+=q;
    if(d.status==="credit")creditL+=q;
    if(d.status==="absent")absDays++;
    if(d.status==="none")noBuyDays++;
  });

  const hasProfile=appData.profile?.name||appData.profile?.vendorName;
  const daysInMonth=getDaysInMonth(year,month);

  // ── PROFILE SCREEN ──
  if(screen==="profile") return(
    <div style={{fontFamily:"'Plus Jakarta Sans',sans-serif",background:"#f9fafb",minHeight:"100vh",paddingBottom:40}}>
      <style>{fonts}</style>
      <div style={{background:"#111827",padding:"20px 16px 18px"}}>
        <div style={{maxWidth:540,margin:"0 auto",display:"flex",alignItems:"center",gap:12}}>
          <button onClick={()=>setScreen("main")} style={{background:"rgba(255,255,255,0.1)",border:"none",color:"#fff",width:36,height:36,borderRadius:10,fontSize:18,cursor:"pointer",fontWeight:700}}>←</button>
          <div style={{flex:1,display:"flex",alignItems:"center",gap:10}}>
            <img src="/logo-192.png" alt="logo" style={{height:32,width:32,borderRadius:8}} />
            <div>
              <div style={{fontSize:10,letterSpacing:4,color:"rgba(255,255,255,0.4)",textTransform:"uppercase"}}>Settings</div>
              <div style={{fontSize:19,fontWeight:800,color:"#fff"}}>Profile & Defaults</div>
            </div>
          </div>
        </div>
      </div>
      <div style={{maxWidth:540,margin:"0 auto",padding:"16px 14px"}}>
        <PSection title="Your Profile">
          <PField label="Your Name" value={pd?.name||""} onChange={v=>setPd(p=>({...p,name:v}))} placeholder="e.g. Ahmed Khan"/>
          <PField label="Vendor / Dairy Name" value={pd?.vendorName||""} onChange={v=>setPd(p=>({...p,vendorName:v}))} placeholder="e.g. Al-Madina Dairy"/>
          <PField label="Vendor Phone" value={pd?.phone||""} onChange={v=>setPd(p=>({...p,phone:v}))} placeholder="e.g. 0300-1234567" type="tel"/>
        </PSection>
        <PSection title="Default Settings">
          <PField label="Default Quantity per Delivery (Liters)" value={sd?.defaultQty||""} onChange={v=>setSd(p=>({...p,defaultQty:v}))} placeholder="e.g. 1" type="number"/>
          <PField label="Default Price per Liter (PKR)" value={sd?.pricePerLiter||""} onChange={v=>setSd(p=>({...p,pricePerLiter:v}))} placeholder="e.g. 120" type="number"/>
          <div style={{fontSize:11,color:"#9ca3af"}}>Price can be overridden per month from the main screen.</div>
        </PSection>

        {/* Data backup notice */}
        <div style={{background:"#fffbeb",borderRadius:14,border:"1px solid #fcd34d",padding:"13px 16px",marginBottom:14}}>
          <div style={{fontSize:12,fontWeight:700,color:"#92400e",marginBottom:4}}>⚠ Data stored on this device only</div>
          <div style={{fontSize:11,color:"#92400e",lineHeight:1.5}}>Your data is saved in this browser. To back up, use the Export button below. To restore on a new device, use Import.</div>
        </div>

        {/* Export / Import */}
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10,marginBottom:14}}>
          <button onClick={()=>{
            const blob=new Blob([JSON.stringify(appData,null,2)],{type:"application/json"});
            const url=URL.createObjectURL(blob);
            const a=document.createElement("a");
            a.href=url;a.download=`milklog-backup-${Date.now()}.json`;a.click();
          }} style={{padding:"11px 0",borderRadius:11,border:"1px solid #e5e7eb",background:"#fff",fontSize:13,fontWeight:700,color:"#374151",cursor:"pointer"}}>
            ⬇ Export Backup
          </button>
          <label style={{padding:"11px 0",borderRadius:11,border:"1px solid #e5e7eb",background:"#fff",fontSize:13,fontWeight:700,color:"#374151",cursor:"pointer",textAlign:"center",display:"flex",alignItems:"center",justifyContent:"center"}}>
            ⬆ Import Backup
            <input type="file" accept=".json" style={{display:"none"}} onChange={e=>{
              const file=e.target.files[0];
              if(!file)return;
              const reader=new FileReader();
              reader.onload=ev=>{
                try{
                  const parsed=JSON.parse(ev.target.result);
                  setAppData(parsed);
                  alert("✓ Data imported successfully!");
                }catch{alert("Invalid backup file.");}
              };
              reader.readAsText(file);
            }}/>
          </label>
        </div>

        <button onClick={saveProfile} style={{width:"100%",padding:14,borderRadius:12,border:"none",background:savedOk?"#16a34a":"#111827",color:"#fff",fontSize:15,fontWeight:700,cursor:"pointer",transition:"background 0.2s"}}>
          {savedOk?"✓  Saved!":"Save Profile"}
        </button>
      </div>
    </div>
  );

  // ── MAIN SCREEN ──
  return(
    <div style={{fontFamily:"'Plus Jakarta Sans',sans-serif",background:"#f9fafb",minHeight:"100vh",paddingBottom:40}}>
      <style>{fonts}</style>

      {/* Header */}
      <div style={{background:"#111827",padding:"20px 16px 18px"}}>
        <div style={{maxWidth:540,margin:"0 auto"}}>
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start"}}>
            <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:4}}>
              <img src="/logo-192.png" alt="logo" style={{height:36,width:36,borderRadius:8}} />
              <div>
                <div style={{fontSize:10,letterSpacing:4,color:"rgba(255,255,255,0.4)",textTransform:"uppercase"}}>Daily Tracker</div>
                <div style={{fontSize:20,fontWeight:800,color:"#fff",letterSpacing:-0.3}}>Milk Purchase Log</div>
                {hasProfile&&<div style={{fontSize:12,color:"rgba(255,255,255,0.5)",marginTop:2}}>{appData.profile?.name&&`${appData.profile.name} · `}{appData.profile?.vendorName}</div>}
              </div>
            </div>
            <button onClick={openProfile} style={{background:"rgba(255,255,255,0.08)",border:"1px solid rgba(255,255,255,0.12)",color:"#fff",borderRadius:12,padding:"7px 13px",cursor:"pointer",fontSize:15,display:"flex",flexDirection:"column",alignItems:"center",gap:1,minWidth:52}}>
              👤
              <span style={{fontSize:9,color:"rgba(255,255,255,0.55)"}}>{hasProfile?(appData.profile?.name?.split(" ")[0]||"Profile"):"Setup"}</span>
            </button>
          </div>
          <div style={{display:"flex",alignItems:"center",gap:10,marginTop:14}}>
            <button onClick={prevM} style={{background:"rgba(255,255,255,0.1)",border:"none",color:"#fff",width:34,height:34,borderRadius:10,fontSize:20,cursor:"pointer",fontWeight:700}}>‹</button>
            <div style={{flex:1,textAlign:"center",fontSize:15,fontWeight:700,color:"#fff"}}>{MONTHS[month]} {year}</div>
            <button onClick={nextM} style={{background:"rgba(255,255,255,0.1)",border:"none",color:"#fff",width:34,height:34,borderRadius:10,fontSize:20,cursor:"pointer",fontWeight:700}}>›</button>
          </div>
        </div>
      </div>

      <div style={{maxWidth:540,margin:"0 auto",padding:"0 12px"}}>

        {/* Summary Cards */}
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10,marginTop:16,marginBottom:14}}>
          <SCard label="Total Liters" val={`${totalL.toFixed(1)} L`} sub={`PKR ${(totalL*price).toLocaleString()}`} color="#111827"/>
          <SCard label="Cash Purchase" val={`PKR ${(cashL*price).toLocaleString()}`} sub={`${cashL.toFixed(1)} L`} color="#15803d"/>
          <SCard label="Credit Purchase" val={`PKR ${(creditL*price).toLocaleString()}`} sub={`${creditL.toFixed(1)} L`} color="#b45309"/>
          <div style={{background:"#fff",borderRadius:14,padding:"14px 16px",border:"1px solid #e5e7eb"}}>
            <div style={{fontSize:10,fontWeight:700,letterSpacing:1.5,color:"#9ca3af",textTransform:"uppercase"}}>Price / Liter</div>
            {editPrice?(
              <div style={{display:"flex",gap:6,alignItems:"center",marginTop:6}}>
                <input type="number" value={priceInput} onChange={e=>setPriceInput(e.target.value)} autoFocus
                  style={{width:78,padding:"5px 8px",borderRadius:8,border:"1.5px solid #d1d5db",fontSize:15,fontWeight:700,color:"#111827",outline:"none",fontFamily:"'DM Mono',monospace"}}/>
                <button onClick={savePrice} style={{background:"#15803d",color:"#fff",border:"none",borderRadius:8,padding:"5px 11px",cursor:"pointer",fontWeight:700}}>✓</button>
                <button onClick={()=>setEditPrice(false)} style={{background:"#f3f4f6",border:"none",borderRadius:8,padding:"5px 10px",cursor:"pointer"}}>✕</button>
              </div>
            ):(
              <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginTop:6}}>
                <div style={{fontSize:21,fontWeight:800,color:"#111827",fontFamily:"'DM Mono',monospace"}}>
                  ₨{price}
                  {mr.priceOverride!=null&&<span style={{fontSize:9,color:"#f59e0b",marginLeft:5}}>custom</span>}
                </div>
                <button onClick={()=>{setPriceInput(String(price));setEditPrice(true);}} style={{background:"#f3f4f6",border:"1px solid #e5e7eb",borderRadius:8,padding:"4px 12px",cursor:"pointer",fontSize:11,fontWeight:700,color:"#374151"}}>Edit</button>
              </div>
            )}
            <div style={{fontSize:10,color:"#9ca3af",marginTop:4}}>this month only</div>
          </div>
        </div>

        {/* Legend */}
        <div style={{background:"#fff",borderRadius:14,padding:"13px 16px",marginBottom:12,border:"1px solid #e5e7eb"}}>
          <div style={{fontSize:10,fontWeight:700,letterSpacing:2,color:"#9ca3af",textTransform:"uppercase",marginBottom:10}}>Legend</div>
          <div style={{display:"flex",flexWrap:"wrap",gap:8}}>
            {[["cash","Purchased (Cash)"],["credit","Purchased (Credit)"],["none","Not Purchased"],["absent","Vendor Absent"],["","Not marked"]].map(([k,lbl])=>{
              const c=SC[k]||SC[""];
              return(
                <div key={k} style={{display:"flex",alignItems:"center",gap:6}}>
                  <div style={{width:13,height:13,borderRadius:4,background:c.bg,border:`2px solid ${c.border}`,flexShrink:0}}/>
                  <span style={{fontSize:11,color:"#4b5563"}}>{lbl}</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Stats Strip */}
        <div style={{background:"#fff",borderRadius:14,padding:"13px 16px",marginBottom:12,border:"1px solid #e5e7eb",display:"flex",justifyContent:"space-around"}}>
          {[["Purchased",purDays],["Not Bought",noBuyDays],["Absent",absDays],["Unmarked",daysInMonth-purDays-noBuyDays-absDays]].map(([lbl,val])=>(
            <div key={lbl} style={{textAlign:"center"}}>
              <div style={{fontSize:18,fontWeight:800,color:"#111827",fontFamily:"'DM Mono',monospace"}}>{val}</div>
              <div style={{fontSize:10,color:"#9ca3af",marginTop:1}}>{lbl}</div>
            </div>
          ))}
        </div>

        {/* Day Rows */}
        <div style={{background:"#fff",borderRadius:16,border:"1px solid #e5e7eb",overflow:"hidden",marginBottom:14}}>
          <div style={{display:"grid",gridTemplateColumns:"44px 1fr 74px 68px 36px",padding:"10px 14px",background:"#f9fafb",borderBottom:"1.5px solid #e5e7eb"}}>
            {[["Day","left"],["Status","left"],["Qty","center"],["Amount","right"],["","center"]].map(([h,a])=>(
              <div key={h} style={{fontSize:9,fontWeight:800,letterSpacing:1.5,color:"#9ca3af",textTransform:"uppercase",textAlign:a}}>{h}</div>
            ))}
          </div>

          {Array.from({length:daysInMonth},(_,i)=>i+1).map(day=>{
            const d=mr.days?.[day]||{qty:defQty,status:""};
            const status=d.status||"";
            const c=SC[status]||SC[""];
            const qty=parseFloat(d.qty)||0;
            const isToday=day===today.getDate()&&month===today.getMonth()&&year===today.getFullYear();
            const amt=(status==="cash"||status==="credit")?qty*price:0;
            const qtyLocked=status==="none"||status==="absent";
            const lockKey=`${mk}-${day}`;
            const isLocked=!!lockedDays[lockKey];

            return(
              <div key={day} style={{display:"grid",gridTemplateColumns:"44px 1fr 74px 68px 36px",alignItems:"center",padding:"8px 14px",background:status?c.bg:"#fff",
              borderBottom:"1px solid #f3f4f6",borderLeft:isToday?"3px solid #111827":"3px solid transparent",transition:"background 0.15s",opacity:1}}>

                {/* Day */}
                <div>
                  <div style={{fontSize:14,fontWeight:isToday?900:600,color:isToday?"#111827":"#374151",fontFamily:"'DM Mono',monospace"}}>{String(day).padStart(2,"0")}</div>
                  <div style={{fontSize:9,color:"#d1d5db",fontWeight:600}}>{getDayName(year,month,day)}</div>
                </div>

                {/* Dropdown */}
                <div style={{position:"relative"}}>
                  <select value={status} disabled={isLocked} onChange={e=>setDF(day,"status",e.target.value)}
                    style={{width:"100%",padding:"6px 28px 6px 10px",borderRadius:8,border:`1.5px solid ${isLocked?"#e5e7eb":status?c.border:"#e5e7eb"}`,background:isLocked?"#f3f4f6":status?c.bg:"#f9fafb",color:isLocked?"#9ca3af":status?c.text:"#9ca3af",fontSize:12,fontWeight:status&&!isLocked?700:400,cursor:isLocked?"not-allowed":"pointer",outline:"none",fontFamily:"'Plus Jakarta Sans',sans-serif"}}>
                    <option value="">— Select —</option>
                    <option value="cash">Cash</option>
                    <option value="credit">Credit</option>
                    <option value="none">Not Purchased</option>
                    <option value="absent">Vendor Absent</option>
                  </select>
                  <div style={{position:"absolute",right:8,top:"50%",transform:"translateY(-50%)",pointerEvents:"none",fontSize:10,color:isLocked?"#d1d5db":status?c.text:"#9ca3af"}}>▾</div>
                </div>

                {/* Qty */}
                <div style={{textAlign:"center"}}>
                  <input type="number" min="0" step="0.5"
                    value={d.qty!==undefined?d.qty:defQty}
                    disabled={qtyLocked||isLocked}
                    onChange={e=>setDF(day,"qty",e.target.value)}
                    style={{width:58,padding:"5px 4px",borderRadius:8,border:`1.5px solid ${isLocked?"#e5e7eb":status?c.border:"#e5e7eb"}`,background:qtyLocked||isLocked?"#f3f4f6":status?"rgba(255,255,255,0.8)":"#f9fafb",fontSize:14,fontWeight:700,color:qtyLocked||isLocked?"#9ca3af":"#111827",textAlign:"center",outline:"none",fontFamily:"'DM Mono',monospace",cursor:qtyLocked||isLocked?"not-allowed":"text"}}/>
                </div>

                {/* Amount */}
                <div style={{textAlign:"right"}}>
                  <span style={{fontSize:13,fontWeight:700,color:amt>0?"#111827":"#e5e7eb",fontFamily:"'DM Mono',monospace"}}>
                    {amt>0?`₨${amt.toLocaleString()}`:"—"}
                  </span>
                </div>

                {/* Lock */}
                <div style={{textAlign:"center"}}>
                  <button onClick={()=>toggleLock(lockKey)} title={isLocked?"Unlock":"Lock"}
                    style={{width:28,height:28,borderRadius:7,border:`1.5px solid ${isLocked?"#111827":"#e5e7eb"}`,background:isLocked?"#111827":"#f9fafb",fontSize:13,cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center",transition:"all 0.15s"}}>
                    {isLocked?"🔒":"🔓"}
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Footer Total */}
        <div style={{background:"#111827",borderRadius:14,padding:"18px 20px",display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:14}}>
          <div>
            <div style={{fontSize:10,color:"rgba(255,255,255,0.4)",letterSpacing:2,textTransform:"uppercase"}}>Monthly Total</div>
            <div style={{fontSize:22,fontWeight:900,color:"#fff",fontFamily:"'DM Mono',monospace"}}>PKR {(totalL*price).toLocaleString()}</div>
            <div style={{fontSize:10,color:"rgba(255,255,255,0.35)",marginTop:2}}>Cash PKR {(cashL*price).toLocaleString()} · Credit PKR {(creditL*price).toLocaleString()}</div>
          </div>
          <div style={{textAlign:"right"}}>
            <div style={{fontSize:10,color:"rgba(255,255,255,0.4)",letterSpacing:2,textTransform:"uppercase"}}>Total Liters</div>
            <div style={{fontSize:22,fontWeight:900,color:"#fff",fontFamily:"'DM Mono',monospace"}}>{totalL.toFixed(1)} L</div>
            <div style={{fontSize:10,color:"rgba(255,255,255,0.35)",marginTop:2}}>@ PKR {price}/L</div>
          </div>
        </div>

        {!hasProfile&&(
          <div onClick={openProfile} style={{background:"#fff",borderRadius:14,padding:"14px 16px",border:"1.5px dashed #d1d5db",cursor:"pointer",display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:14}}>
            <span style={{fontSize:13,color:"#374151",fontWeight:600}}>⚙ Set up your profile & default quantity</span>
            <span style={{fontSize:12,color:"#9ca3af"}}>Tap →</span>
          </div>
        )}
      </div>
    </div>
  );
}

function SCard({label,val,sub,color}){
  return(
    <div style={{background:"#fff",borderRadius:14,padding:"14px 16px",border:"1px solid #e5e7eb"}}>
      <div style={{fontSize:10,fontWeight:700,letterSpacing:1.5,color:"#9ca3af",textTransform:"uppercase"}}>{label}</div>
      <div style={{fontSize:20,fontWeight:800,color,fontFamily:"'DM Mono',monospace",marginTop:4}}>{val}</div>
      <div style={{fontSize:11,color:"#9ca3af",marginTop:2}}>{sub}</div>
    </div>
  );
}

function PSection({title,children}){
  return(
    <div style={{background:"#fff",borderRadius:14,border:"1px solid #e5e7eb",padding:16,marginBottom:14}}>
      <div style={{fontSize:10,fontWeight:700,letterSpacing:2,color:"#9ca3af",textTransform:"uppercase",marginBottom:14}}>{title}</div>
      <div style={{display:"flex",flexDirection:"column",gap:12}}>{children}</div>
    </div>
  );
}

function PField({label,value,onChange,placeholder,type="text"}){
  return(
    <div>
      <div style={{fontSize:12,fontWeight:600,color:"#374151",marginBottom:5}}>{label}</div>
      <input type={type} value={value} onChange={e=>onChange(e.target.value)} placeholder={placeholder}
        style={{width:"100%",padding:"10px 12px",borderRadius:10,border:"1.5px solid #e5e7eb",fontSize:14,color:"#111827",outline:"none",background:"#f9fafb",boxSizing:"border-box",fontFamily:"inherit"}}/>
    </div>
  );
}