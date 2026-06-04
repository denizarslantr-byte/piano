// ─────────────────────────────────────────────────────────────
//  Marka Yapılandırması — branding.js
//  Tüm sayfalar bu dosyayı <head>'in başında yükler.
//  Ayarlar önce localStorage'dan (anında), sonra Firebase'den güncellenir.
// ─────────────────────────────────────────────────────────────

(function () {
  var STORAGE_KEY = "app_branding";

  var DEFAULT_BRAND = {
    name:       "SİSTEM ADI",
    shortName:  "SİSTEM",
    subtitle:   "YÖNETİM PANELİ",
    logo:       "",          // URL veya base64
    primaryColor:  "#d6a63f",
    bgColor:       "#07080f",
    textOnPrimary: "#1a0f00"
  };

  // localStorage'dan oku (sayfa yüklenirken flash olmasın)
  function loadLocal() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      return raw ? Object.assign({}, DEFAULT_BRAND, JSON.parse(raw)) : Object.assign({}, DEFAULT_BRAND);
    } catch (e) {
      return Object.assign({}, DEFAULT_BRAND);
    }
  }

  // Mevcut sayfaya markayı uygula
  function applyBrand(brand) {
    window.BRAND = brand;

    // ── 1. <title> ──
    var titleEl = document.querySelector("title");
    if (titleEl) {
      var current = titleEl.textContent || "";
      // "Piano Deri" veya varsayılan sistem adını gerçek adla değiştir
      titleEl.textContent = current
        .replace(/Piano Deri[^—\-]*/gi, brand.name + " ")
        .replace(/SİSTEM ADI[^—\-]*/gi, brand.name + " ")
        || brand.name;
    }

    // ── 2. CSS değişkenleri (renk) ──
    var root = document.documentElement;
    root.style.setProperty("--brand-primary",     brand.primaryColor);
    root.style.setProperty("--brand-bg",          brand.bgColor);
    root.style.setProperty("--brand-text-on-primary", brand.textOnPrimary);
    // Mevcut tema ile uyumlu olması için --gold da güncelle
    root.style.setProperty("--gold",  brand.primaryColor);
    root.style.setProperty("--gold2", brand.primaryColor);

    // ── 3. .app-brand blokları ──
    document.addEventListener("DOMContentLoaded", function () {
      _applyBrandDOM(brand);
    });
    // Zaten yüklendiyse hemen uygula
    if (document.readyState !== "loading") {
      _applyBrandDOM(brand);
    }
  }

  function _applyBrandDOM(brand) {
    // Firma adı metinleri
    var nameEls = document.querySelectorAll(".brand-name, .app-brand .name");
    nameEls.forEach(function (el) { el.textContent = brand.name; });

    var subEls = document.querySelectorAll(".brand-sub, .app-brand .sub");
    subEls.forEach(function (el) {
      var txt = el.textContent || "";
      // Sadece "PIANO DERİ" olan kısmı değiştir, alt başlığı koru
      if (txt.toUpperCase().indexOf("PIANO") !== -1 || txt.toUpperCase().indexOf("SİSTEM ADI") !== -1) {
        el.textContent = brand.name + " — " + (brand.subtitle || "YÖNETİM PANELİ");
      }
    });

    // Logo veya harf balonu
    var pEls = document.querySelectorAll(".app-brand .p, .brand-logo-wrap");
    pEls.forEach(function (el) {
      if (brand.logo) {
        el.innerHTML = '<img src="' + brand.logo + '" alt="logo" style="width:100%;height:100%;object-fit:contain;border-radius:inherit;">';
        el.style.background = "transparent";
        el.style.border = "none";
        el.style.padding = "2px";
      } else {
        // Logo yoksa ismin ilk harfini göster
        el.innerHTML = "";
        el.textContent = (brand.shortName || brand.name || "S").charAt(0).toUpperCase();
        el.style.background = "";
        el.style.border = "";
      }
    });

    // apple-mobile-web-app-title meta
    var appleTitleMeta = document.querySelector('meta[name="apple-mobile-web-app-title"]');
    if (appleTitleMeta) appleTitleMeta.setAttribute("content", brand.shortName || brand.name);

    // theme-color meta
    var themeColorMeta = document.querySelector('meta[name="theme-color"]');
    if (themeColorMeta) themeColorMeta.setAttribute("content", brand.primaryColor);
  }

  // Firebase'den güncel marka bilgisini çek (sayfa yüklendikten sonra)
  function syncFromFirebase(brand) {
    document.addEventListener("DOMContentLoaded", function () {
      // firebase-api.js yüklendikten sonra dene
      var tries = 0;
      var interval = setInterval(function () {
        tries++;
        if (typeof fbGet === "function") {
          clearInterval(interval);
          fbGet("ayarlar/marka").then(function (data) {
            if (data) {
              var updated = Object.assign({}, brand, data);
              try { localStorage.setItem(STORAGE_KEY, JSON.stringify(updated)); } catch (e) {}
              applyBrand(updated);
            }
          }).catch(function () {});
        }
        if (tries > 20) clearInterval(interval); // 10 sn sonra vazgeç
      }, 500);
    });
  }

  // ── Kaydetme yardımcısı (admin sayfasından çağrılır) ──
  window.saveBrand = function (brandData, callback) {
    var merged = Object.assign({}, DEFAULT_BRAND, brandData);
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(merged)); } catch (e) {}
    applyBrand(merged);

    if (typeof fbSet === "function") {
      fbSet("ayarlar/marka", merged)
        .then(function () { if (callback) callback(null); })
        .catch(function (err) { if (callback) callback(err); });
    } else {
      if (callback) callback(null);
    }
  };

  window.getBrand = function () {
    return window.BRAND || loadLocal();
  };

  // ── İlk uygulama ──
  var brand = loadLocal();
  applyBrand(brand);
  syncFromFirebase(brand);

})();
