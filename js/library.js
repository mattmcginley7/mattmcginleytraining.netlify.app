(() => {
  const library = document.getElementById('library');
  const search = library.querySelector('input');
  const reset = document.getElementById('reset');
  const filters = [...library.querySelectorAll('.topics button')];
  const stories = [...library.querySelectorAll('[data-topic]')];
  const articles = [...document.querySelectorAll('.reader article')];
  const normalize = s => s.toLowerCase().replace(/[’']/g,'');
  const index = stories.map(link => normalize(link.dataset.topic+' '+link.querySelector('h2').textContent+' '+[...document.getElementById(link.hash.slice(1)).querySelectorAll('p,h3,li')].map(el=>el.textContent).join(' ')));
  let topic = 'All', position=0;
  function filter(){
    const query = normalize(search.value.trim()).split(/\s+/);
    let matches = 0;
    stories.forEach((link,i)=>{
      link.hidden = (topic !== 'All' && link.dataset.topic !== topic) || !query.every(word => index[i].includes(word));
      if(!link.hidden)matches++;
    });
    filters.forEach(button => button.setAttribute('aria-pressed', String(button.textContent===topic)));
    document.getElementById('count').textContent = matches ? matches+' article'+(matches===1?'':'s') : 'No articles found. Try another topic or search term.';
    reset.hidden = matches !== 0;
  }
  search.addEventListener('input',filter);
  filters.forEach(btn=>btn.addEventListener('click',()=>{topic=btn.textContent;filter();}));
  reset.addEventListener('click',()=>{search.value='';topic='All';filter();search.focus();});
  filter();
  library.addEventListener('click',event=>{if(event.target.closest('a[data-topic]'))position=scrollY;});
  const title = document.title;
  function route(){
    const article = articles.find(el=>el.id===location.hash.slice(1));
    const wasReading=library.hidden;
    library.hidden = !!article;
    articles.forEach(el=>el.hidden=el!==article);
    document.title = article ? article.querySelector('h2').textContent+' | Matt McGinley' : title;
    if(article){
      article.focus({preventScroll:true});
      window.scrollTo(0,0);
    } else if(wasReading){
      library.tabIndex=-1;
      library.focus({preventScroll:true});
      window.scrollTo(0,position);
    }
  }
  window.addEventListener('hashchange',route);
  route();
})();
