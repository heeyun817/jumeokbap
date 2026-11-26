const params=new URLSearchParams(location.search);
const goal=scoring.GOALS.find(g=>g.name===params.get('goal')) || scoring.GOALS[0];
const categories=['식사','간식','음료'];
const category=categories.includes(params.get('category')) ? params.get('category') : '식사';
params.set('goal',goal.name);
params.set('category',category);
document.getElementById('rank-link').search=params.toString();

function options(id,key,values,selected) {
  const nav=document.getElementById(id);
  for (const value of values) {
    const next=new URLSearchParams(params);
    next.set(key,value);
    const link=document.createElement('a');
    link.href='?'+next;
    link.textContent=value;
    if(value===selected) link.setAttribute('aria-current','true');
    nav.append(link);
  }
}
options('goal-links','goal',scoring.GOALS.map(g=>g.name),goal.name);
options('category-links','category',categories,category);
document.getElementById('allocation-title').textContent=goal.name+' 배점';
const parts=scoring.GOAL_COMPONENTS[goal.id];
for(const {metric,weight} of parts) {
  const {name,unit,curve}=scoring.METRICS[metric];
  const points=curve[category];
  const weightRow=document.createElement('div');
  weightRow.className='weight-row';
  weightRow.innerHTML='<div class="between"><strong>'+name+'</strong><b>'+weight+'점</b></div><meter min="0" max="100" value="'+weight+'" aria-label="'+name+' 배점"></meter>';
  document.getElementById('weights').append(weightRow);
  const x=points.map(p=>p[0].toLocaleString('ko-KR')+unit);
  const up=points[0][1]===0;
  let full=up?x[1]+' 이상':x[0]+' 이하';
  let zero=up?x[0]+' 이하':x[1]+' 이상';
  if(points.length===4) {
    full=x[1]+' ~ '+x[2];
    zero=x[0]+' 이하 또는 '+x[3]+' 이상';
  }
  const row=document.getElementById('ranges').insertRow();
  row.innerHTML='<th scope="row">'+name+'</th><td>'+full+'</td><td>'+zero+'</td>';
}
const notes=[];
if(parts.some(p=>p.metric==='proteinDensity')) notes.push('단백질 밀도는 100kcal당 단백질(g)이에요. 100kcal 미만은 100kcal로 계산해요.');
if(parts.some(p=>p.metric==='kcalForGain')) notes.push('열량 충분은 가운데 구간에서 만점이에요. 그보다 적거나 많으면 양쪽의 0점 기준을 향해 점수가 낮아져요.');
document.getElementById('special').textContent=notes.join(' ');

// 승인 문서의 예시. 열 순서는 scoring.GOALS와 같다.
const samples=[
  ['식사','빅맥','맥도날드 · 223g',[54,73,74,56,57]],
  ['식사','저당고단백서울도시락','CU · 355g',[74,99,94,62,86]],
  ['음료','제주 까망 라떼','스타벅스 · ICED Grande · 473g',[3,45,8,26,31]],
  ['간식','유어스 프로틴칩 피자맛','GS25 · 50g',[51,61,92,12,18]],
  ['음료','아메리카노','가상 값 · 1잔',[70,37,100,100,3]],
  ['음료','프로틴 음료','가상 값 · 250mL',[87,94,93,58,100]]
];
document.getElementById('example-title').textContent=category+' · '+goal.name+' 점수 예시';
for (const [group,name,variant,scores] of samples) {
  if(group!==category) continue;
  const row=document.getElementById('examples').insertRow();
  row.innerHTML='<th scope="row">'+name+'<small class="bio">'+variant+'</small></th><td>'+scores[scoring.GOALS.indexOf(goal)]+'점</td>';
}
