export function getLocale(search = '') {
  return new URLSearchParams(search).get('lang') === 'zh-CN' ? 'zh-CN' : 'en';
}

export const locale = getLocale(globalThis.location?.search);
export const t = (english, chinese) => locale === 'zh-CN' ? chinese : english;

export function localeUrl(href, target) {
  const url = new URL(href);
  if (target === 'zh-CN') url.searchParams.set('lang', 'zh-CN');
  else url.searchParams.delete('lang');
  return url.pathname + url.search + url.hash;
}

export function mountLocale(currentDocument = document, currentWindow = window) {
  currentDocument.documentElement.lang = locale;
  if (locale === 'zh-CN') {
    for (const element of currentDocument.querySelectorAll('[data-zh]')) {
      element.textContent = element.dataset.zh;
    }
    for (const attribute of ['aria-label', 'title', 'content']) {
      for (const element of currentDocument.querySelectorAll(`[data-zh-${attribute}]`)) {
        element.setAttribute(attribute, element.getAttribute(`data-zh-${attribute}`));
      }
    }
  }

  const links = currentDocument.querySelectorAll('[data-ui-language]');
  const update = () => {
    for (const link of links) {
      link.href = localeUrl(currentWindow.location.href, link.dataset.uiLanguage);
      if (link.dataset.uiLanguage === locale) link.setAttribute('aria-current', 'true');
      else link.removeAttribute('aria-current');
    }
  };
  update();
  currentWindow.addEventListener('hashchange', update);
}
