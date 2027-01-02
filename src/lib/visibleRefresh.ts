// Only the provider inbox opts into slower polling in a hidden tab.
export function visibleRefresh(load: () => Promise<unknown>, interval: number, background=false) {
  let stopped = false;
  let running = false;
  let timer: ReturnType<typeof setTimeout>;
  async function refresh() {
    clearTimeout(timer);
    if (stopped || running || (document.hidden&&!background)) return;
    running = true;
    try { await load(); }
    finally {
      running = false;
      if (!stopped && (!document.hidden||background)) timer = setTimeout(refresh, document.hidden?10000:interval);
    }
  }
  document.addEventListener("visibilitychange", refresh);
  window.addEventListener("online", refresh);
  void refresh();
  return () => {
    stopped = true;
    clearTimeout(timer);
    document.removeEventListener("visibilitychange", refresh);
    window.removeEventListener("online", refresh);
  };
}
