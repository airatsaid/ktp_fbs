export const state = {
      unit: 'mm',
      ktpLengthMm: 4150,
      ktpWidthMm: 2100,
      jointGapMm: 0,
      groundLeadM: 2.5,
      showGrounding: true,
      addCenterSupport: false,
      // Синхронизируем состояние JS с темой, установленной ранним скриптом в <head>.
      theme: document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light',
      zoom: 1,
      panX: 0,
      panY: 0,
      isDragging: false,
      dragStartX: 0,
      dragStartY: 0,
      variants: [],
      selectedVariantIdx: 0,
      currentSolution: null
    };
