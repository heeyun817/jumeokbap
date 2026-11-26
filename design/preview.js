// 예시 데이터의 영양값은 모두 총중량 기준이다.
const brands = {
  전체: [], 편의점: ['GS25','CU','세븐일레븐','이마트24'],
  카페: ['스타벅스','이디야','투썸','메가커피','컴포즈','빽다방','할리스'],
  버거: ['맥도날드','버거킹','롯데리아','맘스터치','KFC']
};
const fields = ['열량','단백질','당류','포화지방','나트륨','탄수화물','지방'];
const units = ['kcal','g','g','g','mg','g','g'];
const products = [
  ['시트러스 티','스타벅스','음료','Tall · ICED',300,[12,0,1,0,5]],
  ['오트 라테','스타벅스','음료','Tall · ICED',320,[110,4,4,1,75]],
  ['시트러스 티','스타벅스','음료','Grande · HOT',400,[26,0,4,0,10]],
  ['바닐라 밀크','스타벅스','음료','Tall · HOT',310,[190,6,15,3,100]],
  ['보리 닭구이 도시락','GS25','식사','1팩',350,[410,26,5,2,780,55,10]],
  ['구운 달걀 두 알','CU','간식','1팩',100,[145,13,1,3,130,1,10]],
  ['그릴 치킨 버거','버거킹','식사','단품',215,[380,24,6,4,690]],
  ['콜드브루','이디야','음료','Regular · ICED',310,[8,0,0,0,6]]
];
const art = ['citrus','oat','tea','milk','bento','eggs','burger','coffee'];
function artwork(id) {
  return 'art/' + art[id] + '.png';
}
const rules = {
  '저당': ['100 − 당류(g) × 2', v => 100 - v[2]*2, 2],
  '저나트륨': ['100 − 나트륨(mg) ÷ 10', v => 100 - v[4]/10, 4],
  '고단백': ['단백질(g) × 4', v => v[1]*4, 1],
  '근육 증량': ['단백질(g) × 3 + 열량(kcal) ÷ 20', v => v[1]*3 + v[0]/20, 1],
  '체중 감량': ['100 − 열량(kcal) ÷ 10 + 단백질(g)', v => 100 - v[0]/10 + v[1], 0]
};
const params = new URLSearchParams(location.search);
const get = id => document.getElementById(id);
const defaults = {category:'음료',store:'카페',brand:'스타벅스',goal:'저당'};
const state = {...defaults};
for (const key of Object.keys(state)) state[key] = params.get(key) || defaults[key];
if (!Object.hasOwn(rules,state.goal)) state.goal = '저당';
if (!params.has('store') && params.has('brand')) {
  state.store = Object.keys(brands).find(store => brands[store].includes(state.brand)) || '전체';
}
if (!Object.hasOwn(brands,state.store)) state.store = '전체';
const query = new URLSearchParams(state);
const [formula,calculate,metric] = rules[state.goal];
const score = values => Math.min(100,Math.max(0,Math.round(calculate(values))));
const form = document.querySelector('form');
const brandIcons = {
  '스타벅스':'starbucks', '이디야':'ediya', '투썸':'twosome', '메가커피':'mega',
  '컴포즈':'compose', '빽다방':'paik', '할리스':'hollys', 'CU':'cu',
  '세븐일레븐':'seven', '버거킹':'bk', '맥도날드':'mcd', 'KFC':'kfc',
  '이마트24':'emart','맘스터치':'moms','GS25':'gs','롯데리아':'lotte'
};
function choice(group, value, selected, icon) {
  const label = document.createElement('label');
  const input = document.createElement('input');
  input.type = 'radio';
  input.name = group;
  input.value = value;
  input.checked = value === selected;
  const caption = document.createElement('span');
  caption.textContent = value;
  label.append(input);
  if (group === 'brand') {
    const mark = document.createElement('i');
    if (icon) {
      const img = document.createElement('img');
      img.alt = '';
      img.src = 'brands/' + icon + '.png';
      mark.append(img);
    } else {
      mark.textContent = value === '전체' ? '✳' : value;
    }
    label.append(mark);
  }
  label.append(caption);
  return label;
}
function filtered(selection) {
  const calc = rules[selection.goal][1];
  return products.map((p,id)=>({p,id,value:Math.min(100,Math.max(0,Math.round(calc(p[5]))))}))
    .filter(({p})=>p[2]===selection.category &&
      (selection.store==='전체'||brands[selection.store].includes(p[1])) &&
      (selection.brand==='전체'||p[1]===selection.brand))
    .sort((a,b)=>b.value-a.value);
}
if (form) {
  if (!params.has('brand')) state.brand='전체';
  let categoryChosen = params.has('category');
  function renderBrands() {
    get('brands').replaceChildren(...['전체',...brands[state.store]].map(name=>choice('brand',name,state.brand,brandIcons[name])));
  }
  const compact = matchMedia('(max-width:760px)');
  const setFilterLayout = () => { get('filter-options').open = !compact.matches; };
  setFilterLayout();
  compact.addEventListener('change',setFilterLayout);
  function renderResults() {
    document.querySelector('nav a[href^="ranking.html"]').href = 'ranking.html?' + new URLSearchParams(state);
    get('filter-summary').textContent=state.category+' · '+state.goal;
    const matches=filtered(state);
    get('result-title').textContent=(state.brand==='전체' ? state.store : state.brand)+' '+state.category+' · '+state.goal;
    get('total').textContent='상품 '+matches.length+'개';
    const cards=matches.map(({p,id,value})=>{
      const a=document.createElement('a');
      a.className='product';
      a.href='detail.html?'+new URLSearchParams({...state,id});
      const m=rules[state.goal][2];
      a.innerHTML='<div class="picture tint-'+(id%4)+'"><img src="'+artwork(id)+'" alt=""></div><small>'+p[1]+' · '+p[3]+'</small><h3>'+p[0]+'</h3><div class="card-foot"><span>'+fields[m]+' '+p[5][m]+units[m]+'</span><b>'+value+'점</b></div>';
      return a;
    });
    get('picks').replaceChildren(...cards);
    if (!cards.length) get('picks').textContent='이 조건에 등록된 상품이 없어요. 다른 브랜드나 카테고리를 선택해 주세요.';
  }
  get('stores').append(...['전체','카페','편의점','버거'].map(x=>choice('store',x,state.store)));
  get('categories').append(...['식사','간식','음료'].map(x=>choice('category',x,state.category)));
  get('goals').append(...Object.keys(rules).map(x=>choice('goal',x,state.goal)));
  renderBrands();
  renderResults();
  form.onchange = event => {
    const {name,value}=event.target;
    state[name]=value;
    if (name==='category') categoryChosen=true;
    if (name==='store') {
      state.brand='전체';
      const category={카페:'음료',버거:'식사',편의점:'식사'}[value];
      if(category && !categoryChosen){state.category=category;form.elements.category.value=category;}
      renderBrands();
    }
    try { history.replaceState(null,'','?'+new URLSearchParams(state)); } catch {}
    renderResults();
  };
}
if (!form) {
  for (const link of document.querySelectorAll('nav a')) link.search = query.toString();
}
if (get('formula')) get('formula').textContent = '시안용 계산식 · ' + formula + '. 한 개 기준으로 계산하고 정수로 반올림해 0~100점으로 표시해요.';
const amount = p => p[2]==='음료' ? '1잔' : p[3]==='1팩' ? '1팩' : '1개';
if (get('rows')) {
  get('heading').textContent = state.category + ' 랭킹';
  get('scope').textContent = [state.store,state.brand].filter(x=>x!=='전체').join(' / ') || '전체 매장';
  get('goal').textContent = state.goal;
  get('edit').href = 'home.html?' + query;
  const matches = filtered(state);
  get('count').textContent = '상품 ' + matches.length + '개';
  get('feature-art').src = matches.length ? artwork(matches[0].id) : 'art/riceball.png';
  let rank = 0;
  matches.forEach(({p,id,value},i)=>{
    if (!i || matches[i-1].value!==value) rank=i+1;
    const tied = matches[i-1]?.value===value || matches[i+1]?.value===value;
    const row = document.createElement('a');
    row.href = 'detail.html?' + query + '&id=' + id;
    row.className='row';
    row.innerHTML = '<span class="rank">'+rank+'<em>'+(tied?'공동 ':'')+'위</em></span><img class="thumb" src="'+artwork(id)+'" alt=""><span><small>'+p[1]+'</small><strong>'+p[0]+'</strong><small>'+p[3]+' · '+amount(p)+' '+fields[metric]+' '+p[5][metric]+units[metric]+'</small></span><b>'+value+'<span class="unit">점</span></b>';
    get('rows').append(row);
  });
  if (!matches.length) get('rows').textContent='이 조건에 맞는 시안 상품이 없어요. ‘조건 바꾸기’에서 브랜드나 카테고리를 바꿔 보세요.';
}
if (get('nutrients')) {
  const p = products[Number(params.get('id'))] || products[0];
  get('feature-art').src=artwork(products.indexOf(p));
  get('heading').textContent=p[0];
  get('scope').textContent=p[1]+' / '+p[2];
  get('variant').textContent=p[3]+' · '+amount(p)+' '+p[4]+'g';
  get('back').href='ranking.html?'+query;
  get('goal').textContent=state.goal+' 점수';
  get('score').textContent=score(p[5]);
  get('reason').textContent=amount(p)+'에 '+fields[metric]+' '+p[5][metric]+units[metric]+'이 들어 있어요.';
  get('basis').textContent=amount(p)+' 기준';
  p[5].forEach((n,i)=>{
    const row=get('nutrients').insertRow();
    const th=document.createElement('th');
    th.scope='row'; th.textContent=fields[i]; row.append(th);
    row.insertCell().textContent=n+' '+units[i];
  });
  const missing=fields.slice(p[5].length);
  if(missing.length) get('missing').textContent=missing.join('·')+'은 원자료에서 제공하지 않아요.';
  get('conversion').textContent='100g당 영양값을 총중량 '+p[4]+'g으로 환산했어요.';
}
