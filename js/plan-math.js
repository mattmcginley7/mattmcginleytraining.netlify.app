function physiquePlan(input) {
  const {unit,mode,sex,level} = input;
  const factor = unit === 'lb' ? 0.45359237 : 1;
  const kg = +input.weight * factor;
  const cm = +input.height * (unit === 'lb' ? 2.54 : 1);
  const bf = +input.bf;
  const losing = mode === 'loss', gaining = mode === 'gain';
  const direction = losing ? -1 : gaining ? 1 : 0;
  const square = (cm / 100) ** 2;
  const target = direction && input.target ? input.target * factor : null;
  const lean = bf ? kg * (1 - bf / 100) : null;
  const floor = sex === 'm' ? 10 : 18;
  const bmi = kg / square;
  const age = +input.age;
  if (!(age >= 18 && age <= 99 && cm >= 120 && cm <= 230 && kg >= 35 && kg <= 275 && bmi >= 18.5 && bmi <= 60))
    throw Error('Check your age, units, weight and height. This adult planner can’t model these measurements. Ask a clinician for an individual plan.');
  if (target && (direction * (target - kg) <= 0 || target / square < 18.5 || target / square > 60 || target > 275 || target < 35))
    throw Error('Check that your goal matches the direction you chose and stays within the planner’s range. You can also leave it blank.');
  if (losing && ((bf && bf <= floor) || bmi < 20))
    throw Error('This planner doesn’t estimate further weight loss at this starting point. Choose maintenance or get individual guidance.');
  const resting = Math.round(lean ? 370 + 21.6 * lean : 10 * kg + 6.25 * cm - 5 * age + (sex === 'm' ? 5 : -161));
  const maintenance = +input.known || Math.round(resting * +input.activity);
  const minEnergy = Math.max(resting, sex === 'm' ? 1500 : 1200);
  if (maintenance < minEnergy || maintenance > 8000)
    throw Error('The maintenance estimate is outside this planner’s limits. Check your measurements or clear the maintenance override.');
  const maxRate = losing ? Math.min(.004 * kg, .7) : gaining ? kg * ({Beginner:.0025,Intermediate:.0018,Advanced:.0012}[level]) : 0;
  // A short-range energy equivalent for illustrating a pace, never a dynamic prediction.
  const budget = losing ? Math.min(maintenance*.15, maintenance-minEnergy, 500) : gaining ? Math.min(maintenance*.1,300) : 0;
  const rate = Math.min(maxRate, budget / 1100);
  if (direction && rate < .01) throw Error('There’s too little room for this adjustment. Choose maintenance or check your inputs.');
  const end = target ?? kg + direction * rate * 12;
  if (end/square < 18.5 || end/square > 60 || end > 275 || (losing && lean && (1 - lean/end)*100 < floor))
    throw Error('That projection falls outside this planner’s limits. Choose a smaller change or maintenance.');
  const duration = direction ? Math.ceil(Math.abs(end-kg)/rate - 1e-7) : 12;
  const at = week => (kg + direction * Math.min(rate * week,Math.abs(end-kg))) / factor;
  const energy = Math.round(maintenance + direction * rate * 1100);
  const protein = Math.round(+input.protein * kg), fat = Math.round(+input.fat * kg);
  const carbs = Math.round((energy - protein*4 - fat*9)/4);
  if (!(carbs >= 0 && Number.isFinite(energy))) throw Error('These macros exceed your calorie estimate. Review the advanced settings or get individualized nutrition guidance.');
  return {kg,lean,factor,end,energy,maintenance,resting,protein,fat,carbs,at,duration,rate:rate/factor,direction};
}
if (typeof module !== 'undefined') module.exports = physiquePlan;
