const sections = [...document.querySelectorAll('main section')];
const nav = document.querySelector('nav');
for (const section of sections) {
  const a = document.createElement('a');
  a.href = '#' + section.id;
  a.textContent = section.querySelector('h2').textContent;
  nav.append(a);
}
document.querySelector('#q').addEventListener('input', event => {
  const terms = event.target.value.toLowerCase().trim().split(/\s+/).filter(Boolean);
  let n = 0;
  sections.forEach((section, i) => {
    const hay = section.textContent.toLowerCase();
    const match = terms.every(term => hay.includes(term));
    section.hidden = nav.children[i].hidden = !match;
    if (match) n++;
  });
  document.querySelector('#count').textContent = terms.length ? n + (n === 1 ? ' section' : ' sections') + ' found' : '';
});
