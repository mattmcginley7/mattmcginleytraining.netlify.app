(() => {
  const by = id => document.getElementById(id);
  const setup = by('setup'), log = by('log'), builder = by('workoutGeneratorForm');
  const fields = setup.elements, steps = [...setup.querySelectorAll('fieldset')];
  const key = 'mcginley-physique-v1';
  const read = name => {try {return JSON.parse(localStorage.getItem(name));} catch {return null;}};
  const display = n => (+n.toFixed(1)).toLocaleString('en-US');
  const goals = {loss:'Lose fat',gain:'Build muscle',hold:'Maintain weight'};
  const workouts = {loss:'Lose fat while keeping muscle',gain:'Build muscle',hold:'Get stronger'};
  const splits = {
    2:['Mon · Full body A','Thu · Full body B'],
    3:['Mon · Full body A','Wed · Full body B','Fri · Full body C'],
    4:['Mon · Upper body','Tue · Lower body','Thu · Upper body','Fri · Lower body'],
    5:['Mon · Push','Tue · Pull','Wed · Legs','Fri · Upper body','Sat · Lower body']
  };
  let step=0, plan=null, data=null, saved=false, editing=false, previousUnit='lb';
  const round = x => Math.round(x*10)/10;
  function labels(){
    const unit=fields.unit.value;
    document.querySelectorAll('[data-unit]').forEach(el=>el.textContent=unit);
    by('heightUnit').textContent=unit==='lb'?'in':'cm';
    fields.height.placeholder=unit==='lb'?'Total inches':'Centimeters';
    by('goalWeight').hidden=fields.target.disabled=fields.mode.value==='hold';
    previousUnit=unit;
  }
  fields.unit.onchange=()=>{
    if(previousUnit!==fields.unit.value){
      for(const name of ['weight','height','target']){
        const field=fields[name], scale=name==='height'?2.54:.45359237;
        if(field.value)field.value=round(+field.value*(previousUnit==='lb'?scale:1/scale));
      }
    }
    labels();
  };
  setup.onchange=labels;
  function fill(input){
    for(const [name,value] of Object.entries(input))if(fields.namedItem(name))fields.namedItem(name).value=value;
    labels();
  }
  function show(i,scroll=true){
    step=i;
    steps.forEach((el,n)=>el.hidden=n!==i);
    by('step').textContent='Step '+(i+1)+' of 3';
    setup.querySelector('progress').value=i+1;
    by('prev').hidden=i===0;
    by('cancel').hidden=!editing;
    by('error').textContent='';
    by('forward').textContent=i===2?(editing?'Update plan →':'Build my plan →'):'Continue →';
    by('create').classList.toggle('later',i>0);
    if(scroll)setup.scrollIntoView({block:'start'});
  }
  by('prev').onclick=()=>show(step-1);
  function store(){
    try{localStorage.setItem(key,JSON.stringify(data));saved=true;by('message').textContent='Saved in this browser. Return here on this device to resume.';}
    catch {saved=false;by('message').textContent='Storage unavailable. Print a copy before closing this tab.';}
    by('savePlan').hidden=saved;
  }
  function route(){
    const training=location.hash==='#workouts';
    by('create').hidden=training||!!plan&&!editing;
    by('dashboard').hidden=training||!plan||editing;
    by('workouts').hidden=!training;
    if(training && plan){
      const controls=builder.elements;
      controls.goal.value=workouts[data.input.mode];
      controls.frequency.value=data.input.days;
      controls.experience.value=data.input.level;
      builder.dispatchEvent(new Event('planner-open'));
    }
    window.scrollTo(0,0);
  }
  window.addEventListener('hashchange',route);
  setup.onsubmit=e=>{
    e.preventDefault();
    const bad=[...steps[step].querySelectorAll('select,input')].find(el=>!el.checkValidity());
    if(bad){
      if(bad.closest('details'))bad.closest('details').open=true;
      bad.reportValidity();return;
    }
    if(step<2){show(step+1);return;}
    const input=Object.fromEntries(new FormData(setup));
    let next;
    try {next=physiquePlan(input);}catch(err){by('error').textContent=err.message;return;}
    const changed=data && (data.input.mode!==input.mode || Math.abs(next.kg-plan.kg)>.1);
    if(changed && Object.keys(data.logs).length && !confirm('Changing your goal type or starting weight starts a new timeline and clears your check-ins. Continue?'))return;
    const logs=changed||!data?{}:data.logs;
    if(!changed && plan && plan.factor!==next.factor) for(const k of Object.keys(logs))logs[k]=round(logs[k]*plan.factor/next.factor);
    data={input,logs,start:changed||!data?Date.now():data.start};
    plan=next;editing=false;
    history.replaceState(null,'',location.pathname+'#plan');
    by('workoutResults').hidden=true;
    if(saved)store();
    render();route();
  };
  by('edit').onclick=()=>{editing=true;fill(data.input);show(0,false);route();};
  by('cancel').onclick=()=>{editing=false;fill(data.input);route();};
  by('savePlan').onclick=store;
  by('print').onclick=()=>window.print();
  by('reset').onclick=()=>{
    if(!confirm('Remove this plan and all its check-ins from this browser?'))return;
    try{localStorage.removeItem(key);} catch {if(saved){by('message').textContent='Unable to clear local storage.';return;}}
    history.replaceState(null,'',location.pathname);location.reload();
  };
  function date(week){
    const d=new Date(data.start);d.setDate(d.getDate()+week*7);
    return d.toLocaleDateString('en-US',{month:'short',day:'numeric'});
  }
  function chart(){
    const unit=data.input.unit, logs=Object.entries(data.logs).map(([i,v])=>[+i,+v]);
    const points=[[0,plan.at(0)],...logs], line=Array.from({length:13},(_,i)=>[i,plan.at(i)]);
    const vals=[...points,...line].map(p=>p[1]);
    const lo=Math.min(...vals)-.6,hi=Math.max(...vals)+.6;
    const x=i=>48+27*i, y=v=>18+136*(hi-v)/(hi-lo);
    const coords=series=>series.map(([i,v])=>x(i)+','+y(v)).join(' ');
    const grid=[0,.5,1].map(f=>'<path d="M48 '+y(lo+(hi-lo)*f)+'h324" stroke="#ffffff30"/><text x="0" y="'+(y(lo+(hi-lo)*f)+4)+'">'+display(lo+(hi-lo)*f)+'</text>').join('');
    const ticks=[0,4,8,12].map(i=>'<text text-anchor="middle" x="'+x(i)+'" y="181">'+(i?'W'+i:'Start')+'</text>').join('');
    by('chart').innerHTML='<svg viewBox="0 0 393 192" role="img" aria-label="Weight projection and logged weights by week in '+unit+'">'+grid+ticks+
    '<polyline class="path" points="'+coords(line)+'" fill="none" stroke="#ff733f" stroke-width="4" stroke-dasharray="8 4"/>'+
    '<polyline class="path" points="'+coords(points)+'" fill="none" stroke="#d2e679" stroke-width="3"/>'+
    points.map(([i,v])=>'<circle cx="'+x(i)+'" cy="'+y(v)+'" r="5" fill="#d2e679" stroke="#111"><title>Week '+i+' · '+display(v)+' '+unit+'</title></circle>').join('')+'</svg>';
    by('history').innerHTML=logs.map(([i,v])=>'<button type="button" data-remove="'+i+'" aria-label="Remove week '+i+'">W'+i+' · '+display(v)+' '+unit+' ×</button>').join('');
    const last=logs.at(-1);
    by('update').textContent=last?'Week '+last[0]+' · '+display(Math.abs(last[1]-plan.at(0)))+' '+unit+(last[1]===plan.at(0)?' change':last[1]>plan.at(0)?' above start':' below start')+'. Review the trend across several weeks before making changes.':'Your first check-in is due '+date(1)+'.';
    log.elements.week.value=Array.from({length:12},(_,i)=>i+1).find(i=>!(i in data.logs))||12;
    log.elements.average.value=data.logs[log.elements.week.value]||'';
  }
  log.elements.week.onchange=()=>{log.elements.average.value=data.logs[log.elements.week.value]||'';};
  log.onsubmit=e=>{
    e.preventDefault();
    const week=log.elements.week.value, value=log.elements.average.valueAsNumber;
    if(value*plan.factor<35||value*plan.factor>275){by('update').textContent='Check your weight and units.';return;}
    data.logs[week]=round(value);
    if(saved)store();
    chart();by('update').textContent='Logged week '+week+'. '+(saved?'Saved on device.':'Save your plan to keep this entry.')+' '+by('update').textContent;
    by('chart').scrollIntoView({block:'center'});
  };
  by('history').onclick=e=>{
    const week=e.target.dataset.remove;
    if(week && confirm('Remove the week '+week+' check-in?')){delete data.logs[week];if(saved)store();chart();}
  };
  function render(){
    const p=plan, a=data.input, unit=a.unit, weight=n=>display(n)+' '+unit;
    by('title').textContent=goals[a.mode]+' · '+a.level;
    by('dateRange').textContent=date(0)+' – '+date(12);
    by('savePlan').hidden=saved;
    if(!by('message').textContent)by('message').textContent=saved?'Saved in this browser. Check-ins save automatically.':'Only in this tab. Save on this device to pick up where you left off.';
    by('summary').innerHTML='<span>Starting weight<b>'+weight(p.at(0))+'</b></span><span>Week 12 estimate<b>'+weight(p.at(12))+'</b></span>';
    by('forecast').textContent=p.direction?'About '+weight(p.rate)+' per week. '+(p.duration>52?'Your goal is beyond a year at this pace. Reassess at week 12.':'Roughly '+p.duration+' week'+(p.duration===1?'':'s')+' to '+weight(p.end/p.factor)+'.')+(p.duration<12?' Switch to maintenance when you reach it.':''):'Aim for a steady average and track improvements in your lifts.';
    by('composition').textContent=p.lean?'Estimated now · '+weight(p.lean/p.factor)+' lean mass and '+weight((p.kg-p.lean)/p.factor)+' fat. '+(a.mode==='loss'?'If lean mass holds steady, week 12 would be about '+display(100*(1-p.lean/(p.at(12)*p.factor)))+'% body fat.':'Scale weight alone can’t predict changes in muscle or fat.'):'Add a body fat estimate in Edit plan to see your current body composition.';
    const macros=[['Protein',p.protein,4],['Carbs',p.carbs,4],['Fat',p.fat,9]];
    by('food').innerHTML='<strong>'+p.energy.toLocaleString('en-US')+' <small>kcal</small></strong><p>Maintenance ≈ '+p.maintenance.toLocaleString('en-US')+' kcal</p>'+macros.map(([name,g,v])=>'<div class="line"><b>'+name+'</b>'+g+' g</div><div class="bar"><i style="width:'+Math.min(100,100*g*v/p.energy)+'%"></i></div>').join('');
    by('method').textContent=(a.known?'You provided maintenance.':(p.lean?'Katch-McArdle':'Mifflin-St Jeor')+' estimates '+p.resting+' kcal at rest, multiplied by '+a.activity+' for activity.')+' The plan uses '+(p.energy===p.maintenance?'maintenance':Math.abs(p.energy-p.maintenance)+' kcal '+(p.direction<0?'below':'above')+' maintenance')+'. The trend uses a rough 7,700 kcal/kg equivalent. It can’t predict metabolic changes. Protein and fat use '+a.protein+' and '+a.fat+' g/kg, respectively.';
    by('milestones').innerHTML=[4,8,12].map((i,k)=>'<div class="milestone"><b>W'+i+'</b><div><strong>'+date(i)+' · '+weight(p.at(i))+'</strong><p>'+[a.level==='Beginner'?'Repeat your schedule and practice each lift.':'Compare your weekly averages and gym performance.',a.mode==='gain'?'Compare reps at the same weight and review your waist trend.':a.mode==='loss'?'Review strength, energy and your weight trend.':'Compare your best sets with week one.','Review the full trend and decide on your next training block.'][k]+'</p></div></div>').join('');
    by('split').textContent=a.days+' days a week';
    by('schedule').innerHTML=splits[a.days].map(d=>'<div>'+d+'</div>').join('');
    by('pitch').textContent='I can review your '+a.days+'-day routine and help you '+goals[a.mode].toLowerCase()+' while adjusting for real life.';
    log.elements.week.innerHTML=Array.from({length:12},(_,i)=>'<option>'+(i+1)+'</option>').join('');
    chart();
  }
  const params=new URLSearchParams(location.search);
  const old=read(key);
  if(old && old.input && old.logs && Number.isFinite(old.start)){
    try{fill(old.input);plan=physiquePlan(old.input);data=old;saved=true;render();}catch{plan=null;data=null;saved=false;}
  }
  if(!plan && location.hash==='#nutrition'){
    const prior=params.has('u')?{unit:params.get('u'),weightKg:+params.get('w'),bodyFat:+params.get('bf'),activity:+params.get('act'),goal:+params.get('g'),proteinPerKg:+params.get('p'),fatPerKg:+params.get('f')}:read('matt-katch-nutrition-calc');
    if(prior)fill({mode:prior.goal>0?'gain':prior.goal<0?'loss':'hold',unit:prior.unit==='metric'?'kg':'lb',weight:round(prior.weightKg/(prior.unit==='metric'?1:.45359237)),bf:prior.bodyFat,activity:prior.activity,protein:prior.proteinPerKg,fat:prior.fatPerKg});
    history.replaceState(null,'',location.pathname);
  }
  if(location.hash==='#gain' && (!data || data.input.mode!=='gain')){fields.mode.value='gain';editing=!!data;}
  labels();show(0,false);route();
})();
