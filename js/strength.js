(() => {
  const get = id => document.getElementById(id);
  const routine = get('routine'), load = get('load'), form = get('weights');
  const result = document.querySelector('.output');
  const heights = get('inches'), fat = get('percent');
  const programs = {
    bench: ['Bench press max', 'Six weeks of bench work. Leave two or three days between the two sessions each week.'],
    smolov: ['Bench or squat max', 'Twelve workouts across three cycles. Choose one lift and train it two to four times a week.'],
    coan: ['Deadlift max', 'Ten weeks of deadlifts. Each heavy session is followed by lighter speed sets.'],
    ffmi: ['Body weight', 'Estimate how much lean mass you carry relative to your height.'],
    bmi: ['Body weight', 'BMI compares weight with height. It doesn’t distinguish muscle from body fat.']
  };
  function preview(){
    const type = routine.value;
    const body = ['ffmi','bmi'].includes(type);
    get('lift').textContent = programs[type][0] + ' (lb)';
    get('explain').textContent = programs[type][1];
    heights.disabled = heights.parentElement.hidden = !body;
    fat.disabled = fat.parentElement.hidden = type !== 'ffmi';
    load.placeholder = body ? '180' : '225';
    result.innerHTML = '<div class="kicker">'+(body?'Body composition':'Training schedule')+'</div><h2>'+(body?'Your '+type.toUpperCase():'Your working weights')+'</h2><p>Enter your '+programs[type][0].toLowerCase()+(body?' and measurements':'')+' to see your results here.</p>';
  }
  routine.addEventListener('change', () => { load.value = ''; preview(); });
  form.addEventListener('input',preview);
  preview();
  form.addEventListener('submit', event => {
    event.preventDefault();
    const max = load.valueAsNumber, type = routine.value;
    const weight = (pct,add=0) => Math.floor(max * pct / 100 + add);
    const row = cells => '<tr>'+cells.map(cell=>'<td>'+cell+'</td>').join('')+'</tr>';
    let headers, rows = '';
    if(type==='ffmi'||type==='bmi'){
      const height = heights.valueAsNumber;
      const value = type==='bmi' ? 703*max/height**2 : max/2.20462*(1-fat.valueAsNumber/100)/(height*.0254)**2;
      result.innerHTML = '<div class="kicker">'+programs[type][0]+' · '+max+' lb</div><h2>'+type.toUpperCase()+'</h2><strong class="measure">'+value.toFixed(1)+'</strong><p>'+programs[type][1]+'</p>';
    } else {
      if(type==='bench'){
        headers=['Week','Day 1','Day 2'];
        for(let i=0;i<6;i++){
          const set = (pct,reps) => '<b>'+weight(pct,i*5)+'</b> · '+reps;
          rows+=row([i+1,set(75,'5×5'),[set(90,'5×1'),set(80,'3×3'),set(70,'3×7')].join('<br>')]);
        }
      } else if(type==='smolov'){
        headers=['Cycle','Day','Weight','Sets × reps'];
        for(let i=0;i<12;i++){
          const cycle=Math.floor(i/4), day=i%4;
          rows+=row([cycle+1,day+1,weight(70+day*5,cycle*10),['6×6','7×5','8×4','10×3'][day]]);
        }
      } else {
        headers=['Week','Heavy','Speed','Rest'];
        [75,80,85,90,80,85,90,95,100,105].forEach((pct,i)=>{
          const heavy=i===4?'3×3':i>7?'1×1':'1×2';
          const speed=weight([60,65,70,75,65,70,75,70,70,60][i]);
          rows+=row([i+1,weight(pct)+' · '+heavy,speed+' · '+[8,8,6,5,3,3,3,3,2,2][i]+'×3',i<2?'90s':i<4?'90–120s':i<8?'2m':'3m']);
        });
      }
      result.innerHTML = '<div class="kicker">'+max+' lb max</div><h2>'+routine.selectedOptions[0].text.split(' · ')[0]+'</h2><p>Weight in lb · sets × reps</p><div class="scroll"><table><thead><tr>'+headers.map(t=>'<th>'+t+'</th>').join('')+'</tr></thead><tbody>'+rows+'</tbody></table></div>';
    }
    if (matchMedia('(max-width: 780px)').matches) result.scrollIntoView({block:'start'});
  });
})();
