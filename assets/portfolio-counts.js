(() => {
  "use strict";
  if (location.origin !== "https://woojunepark.com" || navigator.globalPrivacyControl ||
      navigator.doNotTrack === "1" || window !== window.top) return;

  const endpoint = document.currentScript.dataset.endpoint;
  function count(event) {
    fetch(endpoint + event, {
      method: "POST", keepalive: true, credentials: "omit", referrerPolicy: "no-referrer",
      redirect: "error"
    }).catch(() => {});
  }
  function channel() {
    if (!document.referrer) return "direct";
    const host = new URL(document.referrer).hostname;
    if (host === location.hostname) return "internal";
    if (["chatgpt.com", "www.chatgpt.com", "chat.openai.com"].includes(host)) return "chatgpt";
    if (["claude.ai", "www.claude.ai"].includes(host)) return "claude";
    if (["perplexity.ai", "www.perplexity.ai"].includes(host)) return "perplexity";
    for (const name of ["linkedin", "google", "github", "naver"]) {
      if (host === name + ".com" || host.endsWith("." + name + ".com")) return name;
    }
    if (host === "www.google.co.kr") return "google";
    return "other";
  }

  document.addEventListener("click", event => {
    const a = event.target.closest?.("a[download]");
    if (!event.isTrusted || !a || a.origin !== location.origin) return;
    const file = decodeURIComponent(a.pathname);
    if (file === "/files/Woojune_Park_CV.pdf") count("click/en");
    if (file === "/files/박우준_이력서.pdf") count("click/ko");
  }, true);
  const project = location.pathname.match(/^\/portfolio\/(nexa|asset-optimization-agent|physical-ai-data)\/$/);
  count("view/" + (project ? project[1] : "general") + "/" + channel());
})();
