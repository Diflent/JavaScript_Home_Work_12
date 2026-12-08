(() => {
  const coursesUrl = 'https://students.netoservices.ru/nestjs-backend/slow-get-courses';
  const cacheKey = 'homework12.currency-rates';
  const items = document.getElementById('items');
  const loader = document.getElementById('loader');
  const status = document.getElementById('status');
  const retry = document.getElementById('retry');
  const template = document.getElementById('rate-template');

  function validateRates(rates) {
    return Array.isArray(rates) && rates.length > 0 && rates.every((rate) => (
      typeof rate?.CharCode === 'string' && /^[A-Z]{3}$/.test(rate.CharCode)
      && Number.isFinite(rate.Value)
    ));
  }

  function renderRates(rates) {
    const rows = document.createDocumentFragment();

    for (const rate of rates) {
      const row = template.content.cloneNode(true);
      row.querySelector('.item__code').textContent = rate.CharCode;
      row.querySelector('.item__value').textContent = rate.Value;
      rows.append(row);
    }

    items.replaceChildren(rows);
  }

  function readCachedRates() {
    try {
      const rates = JSON.parse(localStorage.getItem(cacheKey));
      return validateRates(rates) ? rates : null;
    } catch {
      return null;
    }
  }

  function cacheRates(rates) {
    try {
      localStorage.setItem(cacheKey, JSON.stringify(rates));
    } catch {
      // Курсы уже отображаются, даже если хранилище недоступно.
    }
  }

  function showStatus(message) {
    status.textContent = message;
    status.hidden = message === '';
  }

  async function loadRates() {
    retry.hidden = true;
    showStatus(items.childElementCount ? 'Показаны сохранённые курсы.' : '');
    loader.classList.add('loader_active');

    try {
      const response = await fetch(coursesUrl, {
        method: 'GET',
        cache: 'no-store',
        signal: AbortSignal.timeout(20000),
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      const data = await response.json();
      const rates = Object.values(data?.response?.Valute ?? {});
      if (!validateRates(rates)) {
        throw new Error('Неверный формат курсов');
      }

      renderRates(rates);
      cacheRates(rates);
      showStatus('');
    } catch {
      showStatus(items.childElementCount
        ? 'Не удалось обновить курсы. Показаны сохранённые данные.'
        : 'Не удалось загрузить курсы валют.');
      retry.hidden = false;
    } finally {
      loader.classList.remove('loader_active');
    }
  }

  const cachedRates = readCachedRates();
  if (cachedRates) {
    renderRates(cachedRates);
  }

  retry.addEventListener('click', loadRates);
  loadRates();
})();
