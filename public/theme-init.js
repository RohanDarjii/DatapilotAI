try {
  const savedTheme = localStorage.getItem('datapilot.theme');
  if (savedTheme === 'light' || savedTheme === 'dark') {
    document.documentElement.dataset.theme = savedTheme;
  }
} catch {
  // Theme falls back to the device preference when storage is unavailable.
}
