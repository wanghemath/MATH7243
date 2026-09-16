function send(type, values = {}) {
  window.parent.postMessage({ source: 'ml1-reader', type, ...values }, '*');
}

document.addEventListener('click', (event) => {
  const link = event.target.closest('a[data-chapter]');
  if (!link || window.parent === window) return;
  event.preventDefault();
  send('chapter', { number: Number(link.dataset.chapter), section: link.dataset.section });
});

window.addEventListener('message', (event) => {
  if (event.source !== window.parent || event.data?.source !== 'ml1-platform') return;
  if (event.data.type === 'section' && typeof event.data.id === 'string') {
    document.getElementById(event.data.id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
});

const observer = new IntersectionObserver((entries) => {
  for (const entry of entries) if (entry.isIntersecting) send('section', { id: entry.target.id });
}, { rootMargin: '-5% 0px -75% 0px' });
document.querySelectorAll('h2[id]').forEach((heading) => observer.observe(heading));
send('ready');
