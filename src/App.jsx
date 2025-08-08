
import React, { useEffect, useMemo, useState } from 'react'

const PRESETS = {
  HighCarb: { label: 'High-Carb (Strength)', caloriesMin: 1750, caloriesMax: 1800, p: 135, c: 180, f: 55 },
  LowCarb: { label: 'Low-Carb (Walk/Rest)', caloriesMin: 1700, caloriesMax: 1750, p: 135, c: 100, f: 75 },
  Balanced: { label: 'Balanced/Flex', caloriesMin: 1700, caloriesMax: 1800, p: 130, c: 140, f: 60 },
};

const MEAL_TYPES = ['Breakfast','Lunch','Dinner','Snack'];

const LS_KEY = 'macro-tracker-v1';
const uid = () => Math.random().toString(36).slice(2,9);
const kcal = ({p,c,f}) => (Number(p||0)*4 + Number(c||0)*4 + Number(f||0)*9);

const loadState = (dateKey) => {
  try { return (JSON.parse(localStorage.getItem(LS_KEY))||{})[dateKey] || {}; } catch { return {}; }
}
const saveState = (dateKey, data) => {
  let all = {}; try { all = JSON.parse(localStorage.getItem(LS_KEY))||{} } catch { all = {}; }
  all[dateKey] = data; localStorage.setItem(LS_KEY, JSON.stringify(all));
}

export default function App(){
  const today = new Date().toISOString().slice(0,10);
  const [date, setDate] = useState(today);
  const [targets, setTargets] = useState(PRESETS.Balanced);
  const [entries, setEntries] = useState([]);

  useEffect(()=>{
    const s = loadState(date);
    setEntries(s.entries || []);
    setTargets(s.targets || PRESETS.Balanced);
  },[date]);

  useEffect(()=>{ saveState(date,{entries,targets}); },[date,entries,targets]);

  const totals = useMemo(()=> entries.reduce((a,e)=>{
    const p = Number(e.p)||0, c = Number(e.c)||0, f = Number(e.f)||0;
    const cal = e.caloriesManual? Number(e.caloriesManual): kcal({p,c,f});
    a.p+=p; a.c+=c; a.f+=f; a.kcal+=cal; return a;
  },{p:0,c:0,f:0,kcal:0}),[entries]);

  const remain = {
    p: Math.max(0, targets.p - totals.p),
    c: Math.max(0, targets.c - totals.c),
    f: Math.max(0, targets.f - totals.f),
    kcalMin: Math.max(0, targets.caloriesMin - totals.kcal),
    kcalMax: Math.max(0, targets.caloriesMax - totals.kcal),
  };

  const grouped = useMemo(()=>{
    const g = { Breakfast:[], Lunch:[], Dinner:[], Snack:[] };
    for(const e of entries) g[e.meal]?.push(e);
    return g;
  },[entries]);

  const addEntry = (meal='Snack') => setEntries(e=>[...e,{id:uid(), meal, name:'', p:'', c:'', f:'', caloriesManual:''}]);
  const updateEntry = (id, patch) => setEntries(e=> e.map(x=> x.id===id? {...x,...patch}: x));
  const removeEntry = (id) => setEntries(e=> e.filter(x=> x.id!==id));
  const setFromPreset = (key) => setTargets(PRESETS[key]);

  const duplicateFrom = (dateStr) => {
    const s = loadState(dateStr); if(s?.entries){ setEntries(s.entries); setTargets(s.targets||targets); }
  }

  return (
    <div className="min-h-screen bg-emerald-50/60 px-4 py-6">
      <div className="mx-auto max-w-5xl">
        <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-3xl font-semibold tracking-tight">Macro Tracker</h1>
            <p className="text-sm text-gray-600">Beautiful daily macro tracking — with unlimited snacks.</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <input className="rounded-xl border px-3 py-2" type="date" value={date} onChange={(e)=>setDate(e.target.value)} />
            <details className="group rounded-xl border bg-white p-3 shadow-sm">
              <summary className="cursor-pointer font-medium">Targets</summary>
              <div className="mt-3 grid grid-cols-2 gap-3 text-sm">
                <div className="col-span-2 flex gap-2">
                  {Object.entries(PRESETS).map(([k,p])=>(
                    <button key={k} onClick={()=>setFromPreset(k)} className="rounded-lg border px-2 py-1 hover:bg-gray-50">{p.label}</button>
                  ))}
                </div>
                <NumberField label="Calories Min" value={targets.caloriesMin} onChange={v=>setTargets({...targets, caloriesMin:v})} />
                <NumberField label="Calories Max" value={targets.caloriesMax} onChange={v=>setTargets({...targets, caloriesMax:v})} />
                <NumberField label="Protein (g)" value={targets.p} onChange={v=>setTargets({...targets, p:v})} />
                <NumberField label="Carbs (g)" value={targets.c} onChange={v=>setTargets({...targets, c:v})} />
                <NumberField label="Fat (g)" value={targets.f} onChange={v=>setTargets({...targets, f:v})} />
              </div>
            </details>
            <button onClick={()=> setEntries([])} className="rounded-xl border bg-white px-3 py-2 shadow-sm hover:bg-gray-50">Clear</button>
          </div>
        </header>

        {/* Summary */}
        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-4">
          <SummaryCard label="Calories" value={Math.round(totals.kcal)} sub={`Min ${targets.caloriesMin} – Max ${targets.caloriesMax}`} remain={`To Min ${remain.kcalMin} | To Max ${remain.kcalMax}`} progress={Math.min(100, Math.round((totals.kcal/targets.caloriesMax)*100))} />
          <SummaryCard label="Protein" value={`${totals.p.toFixed(0)}g`} sub={`Target ${targets.p}g`} remain={`${remain.p.toFixed(0)}g left`} progress={Math.min(100, Math.round((totals.p/targets.p)*100))} />
          <SummaryCard label="Carbs" value={`${totals.c.toFixed(0)}g`} sub={`Target ${targets.c}g`} remain={`${remain.c.toFixed(0)}g left`} progress={Math.min(100, Math.round((totals.c/targets.c)*100))} />
          <SummaryCard label="Fat" value={`${totals.f.toFixed(0)}g`} sub={`Target ${targets.f}g`} remain={`${remain.f.toFixed(0)}g left`} progress={Math.min(100, Math.round((totals.f/targets.f)*100))} />
        </div>

        {/* Meals */}
        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
          {(['Breakfast','Lunch','Dinner']).map(meal => (
            <MealCard key={meal} title={meal} entries={grouped[meal]} onAdd={()=>addEntry(meal)} onChange={updateEntry} onDelete={removeEntry} />
          ))}
          <MealCard title="Snacks" entries={grouped.Snack} onAdd={()=>addEntry('Snack')} onChange={updateEntry} onDelete={removeEntry} />
        </div>

        {/* Quick Add */}
        <QuickAdd onAdd={(payload)=> setEntries(e=>[...e,{ id:uid(), ...payload }])} />

        {/* Footer */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-sm text-gray-600">
          <ImportExport entries={entries} date={date} onImport={(list)=> setEntries(list)} />
          <CopyPrevious onPickDate={duplicateFrom} />
        </div>
      </div>
    </div>
  )
}

function SummaryCard({ label, value, sub, remain, progress }){
  return (
    <div className="rounded-2xl bg-white p-4 shadow-sm">
      <div className="text-xs uppercase tracking-wide text-gray-500">{label}</div>
      <div className="mt-1 text-2xl font-semibold">{value}</div>
      <div className="text-xs text-gray-500">{sub}</div>
      <div className="mt-2 h-2 w-full rounded-full bg-gray-200">
        <div className="h-2 rounded-full bg-emerald-500" style={{width:`${progress}%`}} />
      </div>
      <div className="mt-1 text-xs text-gray-500">{remain}</div>
    </div>
  )
}

function MealCard({ title, entries, onAdd, onChange, onDelete }){
  const subtotal = entries.reduce((a,e)=>{
    const p = Number(e.p)||0, c = Number(e.c)||0, f = Number(e.f)||0;
    const cal = e.caloriesManual? Number(e.caloriesManual): kcal({p,c,f});
    a.p+=p; a.c+=c; a.f+=f; a.kcal+=cal; return a;
  },{p:0,c:0,f:0,kcal:0});

  return (
    <div className="rounded-2xl bg-white p-4 shadow-sm">
      <div className="mb-2 flex items-center justify-between">
        <h3 className="text-lg font-semibold">{title}</h3>
        <button onClick={onAdd} className="rounded-lg border px-3 py-1 text-sm hover:bg-gray-50">Add</button>
      </div>
      <div className="space-y-3">
        {entries.length===0 && <div className="rounded-xl border border-dashed p-4 text-sm text-gray-500">No items yet. Add one!</div>}
        {entries.map(e=>(
          <div key={e.id} className="grid grid-cols-12 items-end gap-2 rounded-xl bg-gray-50 p-3">
            <div className="col-span-5">
              <Label>Item</Label>
              <input className="w-full rounded-lg border px-2 py-1" value={e.name} onChange={(ev)=>onChange(e.id,{name:ev.target.value})} placeholder="e.g., Chicken salad" />
            </div>
            <MacroField span={2} label="Protein (g)" value={e.p} onChange={(v)=>onChange(e.id,{p:v})} />
            <MacroField span={2} label="Carbs (g)" value={e.c} onChange={(v)=>onChange(e.id,{c:v})} />
            <MacroField span={2} label="Fat (g)" value={e.f} onChange={(v)=>onChange(e.id,{f:v})} />
            <MacroField span={1} label="Kcal?" value={e.caloriesManual} onChange={(v)=>onChange(e.id,{caloriesManual:v})} />
            <div className="col-span-12 flex items-center justify-between text-xs text-gray-500">
              <div>Auto kcal: {kcal({p:Number(e.p||0),c:Number(e.c||0),f:Number(e.f||0)})}</div>
              <button onClick={()=>onDelete(e.id)} className="rounded-md px-2 py-1 hover:bg-gray-200">Delete</button>
            </div>
          </div>
        ))}
        {entries.length>0 && (
          <div className="flex items-center justify-between rounded-xl bg-emerald-50 px-3 py-2 text-sm">
            <div className="font-medium">Subtotal</div>
            <div className="text-right text-gray-600">{`P ${subtotal.p.toFixed(0)}g · C ${subtotal.c.toFixed(0)}g · F ${subtotal.f.toFixed(0)}g · ${Math.round(subtotal.kcal)} kcal`}</div>
          </div>
        )}
      </div>
    </div>
  )
}

function MacroField({ span=2, label, value, onChange }){
  return (
    <div className={`col-span-${span}`}>
      <Label>{label}</Label>
      <input inputMode="decimal" className="w-full rounded-lg border px-2 py-1" value={value} onChange={(e)=> onChange(e.target.value.replace(/[^0-9.]/g,''))} placeholder="0" />
    </div>
  )
}

function NumberField({ label, value, onChange }){
  return (
    <div className="flex flex-col gap-1">
      <Label>{label}</Label>
      <input inputMode="decimal" className="w-full rounded-lg border px-2 py-1" value={value} onChange={(e)=>onChange(Number(e.target.value.replace(/[^0-9.]/g,''))||0)} />
    </div>
  )
}

function QuickAdd({ onAdd }){
  const [meal, setMeal] = useState('Snack');
  const [name, setName] = useState('');
  const [p, setP] = useState('');
  const [c, setC] = useState('');
  const [f, setF] = useState('');
  function submit(){ onAdd({ meal, name, p, c, f, caloriesManual:'' }); setName(''); setP(''); setC(''); setF(''); }
  return (
    <div className="mt-6 rounded-2xl bg-white p-4 shadow-sm">
      <div className="mb-2 text-sm font-medium">Quick Add</div>
      <div className="grid grid-cols-12 items-end gap-2">
        <div className="col-span-3">
          <Label>Meal</Label>
          <select className="w-full rounded-lg border px-2 py-1" value={meal} onChange={e=>setMeal(e.target.value)}>
            {MEAL_TYPES.map(m=> <option key={m} value={m}>{m}</option>)}
          </select>
        </div>
        <div className="col-span-3">
          <Label>Item</Label>
          <input className="w-full rounded-lg border px-2 py-1" value={name} onChange={(e)=>setName(e.target.value)} placeholder="e.g., Apple & PB" />
        </div>
        <MacroField span={2} label="Protein (g)" value={p} onChange={setP} />
        <MacroField span={2} label="Carbs (g)" value={c} onChange={setC} />
        <MacroField span={2} label="Fat (g)" value={f} onChange={setF} />
        <div className="col-span-12 flex justify-end">
          <button onClick={submit} className="rounded-lg bg-emerald-500 px-4 py-2 text-white hover:bg-emerald-600">Add Item</button>
        </div>
      </div>
    </div>
  )
}

function ImportExport({ entries, date, onImport }){
  function toCSV(){
    const header = ['meal','name','protein','carbs','fat','calories'].join(',');
    const rows = entries.map(e=> [e.meal,e.name,e.p,e.c,e.f,e.caloriesManual || kcal({p:Number(e.p||0),c:Number(e.c||0),f:Number(e.f||0)})].join(','));
    const csv = [header,...rows].join('\n');
    const blob = new Blob([csv],{type:'text/csv'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href=url; a.download=`macros-${date}.csv`; a.click(); URL.revokeObjectURL(url);
  }
  function fromCSV(file){
    const reader = new FileReader();
    reader.onload = () => {
      try{
        const lines = String(reader.result||'').trim().split(/\r?\n/).slice(1);
        const list = lines.map(line=>{ const [meal,name,p,c,f,caloriesManual] = line.split(','); return { id:uid(), meal, name, p, c, f, caloriesManual }; });
        onImport(list);
      }catch{ alert('Could not import file.'); }
    };
    reader.readAsText(file);
  }
  return (
    <div className="flex items-center gap-2">
      <button onClick={toCSV} className="rounded-lg border px-3 py-2 hover:bg-gray-50">Export CSV</button>
      <label className="rounded-lg border px-3 py-2 hover:bg-gray-50 cursor-pointer">Import CSV
        <input type="file" accept=".csv" className="hidden" onChange={(e)=> e.target.files?.[0] && fromCSV(e.target.files[0])} />
      </label>
    </div>
  )
}

function CopyPrevious({ onPickDate }){
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState('');
  return (
    <div>
      {!open && <button className="text-gray-600 hover:underline" onClick={()=>setOpen(true)}>Copy from another day…</button>}
      {open && (
        <div className="flex items-end gap-2">
          <div>
            <Label>Date</Label>
            <input className="rounded-lg border px-2 py-1" type="date" value={value} onChange={(e)=>setValue(e.target.value)} />
          </div>
          <button className="rounded-lg bg-emerald-500 px-3 py-2 text-white" onClick={()=>{ onPickDate(value); setOpen(false); }}>Copy</button>
        </div>
      )}
    </div>
  )
}

function Label({children}){ return <div className="mb-1 text-xs text-gray-600">{children}</div>; }
