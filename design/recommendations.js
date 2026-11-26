// Fictional preview records, kept separate from the personal collection.
const endorsers = [
  {id:'kimdead', name:'김데드', platform:'instagram', url:'https://www.instagram.com/kimdead__/', description:'다이어트 제품 큐레이션'},
  {id:'grain', name:'쌀알노트', platform:'youtube', url:'https://example.com/channels/grain', description:'편의점 식품을 살펴보는 가상 채널'},
  {id:'cup', name:'잔잔식탁', platform:'blog', url:'https://example.com/channels/cup', description:'음료를 기록하는 가상 블로그'}
];
const endorsements = [
  {productId:'0', endorserId:'kimdead', date:'2026-11-20', url:'https://example.com/posts/citrus', note:'한 잔의 당류를 다른 티 메뉴와 비교한 예시.'},
  {productId:'0', endorserId:'grain', date:'2026-11-12', url:'https://example.com/videos/tea', note:'아이스 Tall 기준으로 고른 음료.'},
  {productId:'0', endorserId:'cup', date:'2026-11-04', url:'https://example.com/articles/tea', note:'사이즈에 따라 달라지는 영양값을 함께 기록.'},
  {productId:'1', endorserId:'cup', date:'2026-10-18', url:'https://example.com/articles/oat', note:'기본 레시피의 한 잔 기준 기록.'},
  {productId:'4', endorserId:'grain', url:'https://example.com/videos/bento'}
];
function recordsFor(id) {
  return endorsements.filter(r=>r.productId===String(id))
    .map(r=>({...r, endorser:endorsers.find(e=>e.id===r.endorserId)}))
    .filter(r=>r.endorser)
    .sort((a,b)=>(b.date||'').localeCompare(a.date||''));
}
function badge(id) {
  const people=[...new Map(recordsFor(id).map(({endorser:e})=>[e.id,e.name])).values()];
  if (!people.length) return '';
  const others=people.length>1 ? ' 외 '+(people.length-1)+'명' : '';
  return '<span class="endorsement-badge">'+people[0]+others+' 추천</span>';
}
function showRecords(id) {
  const section=document.getElementById('recommendations');
  const records=recordsFor(id);
  section.hidden=!records.length;
  const platforms={instagram:'인스타그램',youtube:'유튜브',blog:'블로그',other:'기타'};
  for(const {endorser:e,date,note,url} of records) {
    const article=document.createElement('article');
    article.className='record';
    article.innerHTML='<span aria-hidden="true" class="initial">'+e.name[0]+'</span><div><a target="_blank" rel="noopener noreferrer" href="'+e.url+'">'+e.name+'</a> <small>'+platforms[e.platform]+(date?' · '+date:'')+'</small>'+
      (e.description?'<small class="bio">'+e.description+'</small>':'')+(note?'<p>'+note+'</p>':'')+
      '<a class="source-link" target="_blank" rel="noopener noreferrer" href="'+url+'">원본 보기 ↗ <small>(새 탭)</small></a></div>';
    section.querySelector('#records').append(article);
  }
}
