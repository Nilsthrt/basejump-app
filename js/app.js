// Mise à jour : proposée, jamais imposée pendant l'utilisation.
if ("serviceWorker" in navigator) {
  const button = document.getElementById("update");
  const hadController = Boolean(navigator.serviceWorker.controller);
  navigator.serviceWorker.addEventListener("controllerchange", () => {
    if (hadController) location.reload();
  });
  navigator.serviceWorker.register("./sw.js").then(reg => {
    const offer = worker => {
      if (!navigator.serviceWorker.controller) return;
      button.hidden = false;
      button.onclick = () => worker.postMessage("activer");
    };
    if (reg.waiting) offer(reg.waiting);
    reg.addEventListener("updatefound", () => {
      const worker = reg.installing;
      worker.addEventListener("statechange", () => worker.state === "installed" && offer(worker));
    });
    document.addEventListener("visibilitychange", () => {
      if (!document.hidden) reg.update().catch(() => {});
    });
  }).catch(error => console.warn("Mode hors ligne indisponible", error));
}
