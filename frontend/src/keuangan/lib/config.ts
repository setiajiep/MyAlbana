export const API_URL = (() => {
  if (typeof window !== 'undefined') {
    const hostname = window.location.hostname;
    if (hostname === 'ponpesburhanalbana.web.id' || hostname.endsWith('.pages.dev')) {
      return 'https://api-myalbana.setiajiekaputra00.workers.dev';
    }
  }
  return import.meta.env.VITE_API_URL || 'https://api-myalbana.setiajiekaputra00.workers.dev';
})();
