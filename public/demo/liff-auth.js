(function () {
  "use strict";

  var LIFF_ID = "2010937893-FcSjXQbs";

  function addStatus(message, kind) {
    var old = document.getElementById("line-auth-status");
    if (old) old.remove();
    var item = document.createElement("div");
    item.id = "line-auth-status";
    item.textContent = message;
    item.style.cssText = "position:fixed;right:18px;bottom:18px;z-index:30;padding:10px 13px;border-radius:10px;background:" + (kind === "ok" ? "#e6f7f2" : "#fff8e5") + ";color:" + (kind === "ok" ? "#08775f" : "#805d08") + ";font-size:12px;box-shadow:0 8px 20px rgba(25,48,79,.12)";
    document.body.appendChild(item);
  }

  function verifyToken() {
    var token = window.liff.getIDToken && window.liff.getIDToken();
    if (!token) return Promise.reject(new Error("id_token_missing"));
    return fetch("/api/line/liff/verify", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ idToken: token }),
    }).then(function (response) {
      if (!response.ok) throw new Error("line_id_token_rejected");
      return response.json();
    });
  }

  function start() {
    if (!window.liff || !window.liff.init) return;
    window.liff.init({ liffId: LIFF_ID }).then(function () {
      if (!window.liff.isLoggedIn()) {
        addStatus("LINEから開くとLIFF認証を確認できます", "info");
        return;
      }
      return verifyToken().then(function (result) {
        window.lineLiffUser = result.user;
        window.dispatchEvent(new CustomEvent("line-liff-authenticated", { detail: result.user }));
        addStatus("LINE認証済み：" + result.user.displayName, "ok");
      });
    }).catch(function () {
      // ローカル確認版ではLINE SDK未接続でも既存のデモ機能を止めない。
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
}());
