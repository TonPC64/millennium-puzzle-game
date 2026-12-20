function showError(error) {
  const box = document.querySelector('#loadError')
  box.style.display = 'block'
  box.textContent = '3D scene error: ' + (error?.message ?? error)
  document.querySelector('#loading').classList.remove('hidden')
}

if (new URLSearchParams(location.search).has('flat')) {
  location.replace('./flat.html')
} else {
  window.addEventListener('unhandledrejection', event => showError(event.reason))
  import('./puzzle.jsx').catch(showError)
}
