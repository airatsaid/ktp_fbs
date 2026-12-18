let toastTimer = null;

export function showToast(message) {
      let el = document.getElementById('app-toast');
      if (!el) {
        el = document.createElement('div');
        el.id = 'app-toast';
        el.className = 'fixed bottom-5 right-5 z-50 px-4 py-3 rounded-xl bg-slate-900 text-white border-2 border-blue-500/60 shadow-xl text-xs font-bold transition-opacity duration-200 pointer-events-none';
        document.body.appendChild(el);
      }
      el.textContent = message;
      el.style.opacity = '1';
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => {
        el.style.opacity = '0';
      }, 3400);
    }
