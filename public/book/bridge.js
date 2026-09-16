(() => {
  const main = document.querySelector('main');
  let lastHeight = 0;
  let lastWidth = innerWidth;
  const report = () => {
    const height = Math.max(380, Math.ceil(main.getBoundingClientRect().height));
    if (height === lastHeight) return;
    lastHeight = height;
    parent.postMessage({ source: 'ml1-section-book', id: document.body.dataset.example, height }, '*');
  };
  window.addEventListener('load', () => { report(); setTimeout(report, 500); });
  new ResizeObserver(report).observe(main);
  window.addEventListener('resize', () => {
    if (innerWidth !== lastWidth) {
      lastWidth = innerWidth;
      document.querySelectorAll('.js-plotly-plot').forEach(plot => window.Plotly?.Plots.resize(plot));
    }
    report();
  });
})();
