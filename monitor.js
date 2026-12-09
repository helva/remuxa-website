const turkish = {
  skip: 'İçeriğe geç',
  nav: 'Bölümler',
  language: 'Dil',
  range: 'Zaman aralığı',
  scope: 'Ürün kapsamı',
  collector: 'Mimari',
  demo: 'Demo',
  status: 'Erken erişim önizlemesi',
  lead: 'Cihazları ve arayüz trafiğini izleyin, zaman içindeki değişimleri görün ve eşik aşımlarını alarma dönüştürün. REMUXA Monitor geliştirme aşamasında.',
  openDemo: 'Demoyu incele',
  openScope: 'MVP kapsamını gör',
  sample: 'Demo · Örnek veriler',
  overview: 'Ağ görünümü',
  hours: '24 sa.',
  days: '7 gün',
  devices: 'Cihazlar',
  interfaces: 'Arayüzler',
  active: 'Aktif alarmlar',
  traffic: 'Arayüz trafiği',
  inbound: 'Gelen',
  outbound: 'Giden',
  warning: 'Uyarı',
  alarmExample: 'Uplink kullanımı %85 eşiğini aştı',
  scopeTitle: 'Cihaz ölçümünden alarma.',
  scopeLead: 'Bu erken erişim önizlemesi planlanan işlevleri gösterir. Aşağıdaki MVP ve yol haritası geliştirme hedefleridir.',
  mvp: 'Planlanan MVP',
  mvpTitle: 'Temel izleme',
  poll: 'SNMP v1, v2c ve v3 ile düzenli sorgulama',
  discover: 'Onaylı IP aralıklarında cihaz keşfi',
  series: 'Arayüz trafiği, durumu ve zaman serisi geçmişi',
  rules: 'Alarm ve normale dönüş durumlarıyla eşik kuralları',
  notify: 'E-posta ve webhook bildirimleri',
  roadmap: 'Yol haritası',
  roadTitle: 'Entegrasyonlar ve ağ görünürlüğü',
  integrations: 'Telegram ve Microsoft Teams bildirimleri',
  logs: 'SNMP trap ve syslog toplama',
  topology: 'Otomatik ağ topolojisi',
  reports: 'Erişilebilirlik, SLA ve performans raporları',
  tenants: 'Çok müşterili yönetim (multi-tenant)',
  collectorTitle: 'Ağınızda çalışan bir toplayıcı.',
  collectorLead: 'Önerilen self-hosted collector, cihazlara yakın çalışır. SNMP sorgularını yerel ağda yapar ve ölçümleri dışarı yönlü şifreli bağlantı üzerinden izleme platformuna iletir.',
  node1: 'Ağ cihazları',
  node1Body: 'Yönlendiriciler, anahtarlar ve diğer SNMP cihazları yerel ağdan yanıt verir.',
  node2: 'Self-hosted collector',
  node2Body: 'Onaylı hedefleri sorgular. Bağlantı kesilirse ölçümleri kuyrukta tutar.',
  node3: 'İzleme platformu',
  node3Body: 'Zaman serilerini saklar, kuralları değerlendirir ve bildirimleri kuyruğa alır.',
  siteDomain: 'Ürün bilgisi ve demo',
  appDomain: 'İzleme uygulaması için önerilen adres',
  footer: 'Erken erişim önizlemesi · Ürün geliştirme aşamasında',
  otherServices: 'REMUXA araçları ve hizmetleri',
};

const copy = [...document.querySelectorAll('[data-t]')].map(element => [element, element.textContent]);
const labels = [...document.querySelectorAll('[data-a]')].map(element => [element, element.getAttribute('aria-label')]);
const languages = [...document.querySelectorAll('[data-lang]')];
const periods = [...document.querySelectorAll('[data-period]')];
const canvas = document.querySelector('#traffic-chart');
const chartLabels = ['start', 'mid', 'end'].map(position => document.querySelector('#chart-' + position));
const ranges = {
  24: {
    inbound: [22, 29, 24, 42, 34, 55, 46, 73, 58, 65, 48, 78, 67, 89, 71, 74],
    outbound: [11, 19, 15, 24, 19, 30, 25, 35, 29, 38, 33, 45, 34, 49, 39, 46],
    en: ['00:00', '12:00', '24:00'],
    tr: ['00:00', '12:00', '24:00'],
  },
  7: {
    inbound: [29, 42, 32, 58, 49, 77, 55, 64, 83, 70, 54, 60, 40, 58, 66, 79],
    outbound: [16, 23, 16, 33, 26, 45, 28, 38, 49, 35, 25, 31, 20, 29, 40, 43],
    en: ['Mon', 'Thu', 'Sun'],
    tr: ['Pzt', 'Per', 'Paz'],
  },
};
let language = 'en';
let period = '24';

function renderChart() {
  const range = ranges[period];
  chartLabels.forEach((element, index) => { element.textContent = range[language][index]; });
  const duration = language === 'tr'
    ? (period === '24' ? '24 saat' : '7 gün')
    : (period === '24' ? '24 hours' : '7 days');
  const maxInbound = Math.max(...range.inbound);
  const maxOutbound = Math.max(...range.outbound);
  canvas.setAttribute('aria-label', language === 'tr'
    ? `${duration} için örnek trafik. En yüksek gelen ${maxInbound} Mb/s, giden ${maxOutbound} Mb/s.`
    : `Sample traffic over ${duration}. Peak inbound ${maxInbound} Mb/s, outbound ${maxOutbound} Mb/s.`);

  const context = canvas.getContext('2d');
  if (!context) return;
  const {width, height} = canvas.getBoundingClientRect();
  const density = window.devicePixelRatio || 1;
  canvas.width = Math.round(width * density);
  canvas.height = Math.round(height * density);
  context.scale(density, density);
  context.font = '12px system-ui';
  context.fillStyle = '#a9bad5';
  context.strokeStyle = '#293d5c';
  const baseline = height - 8;
  const left = 29;
  const right = width - 4;
  const y = value => baseline - value / 100 * (baseline - 9);
  [100, 75, 50, 25, 0].forEach(value => {
    context.fillText(String(value), 0, y(value) + 4);
    context.beginPath();
    context.moveTo(left, y(value));
    context.lineTo(right, y(value));
    context.stroke();
  });
  for (const [values, color, filled] of [[range.inbound, '#68a7ff', true], [range.outbound, '#54d5cd', false]]) {
    const line = new Path2D();
    values.forEach((value, index) => {
      const x = left + index / (values.length - 1) * (right - left);
      if (index === 0) line.moveTo(x, y(value));
      else line.lineTo(x, y(value));
    });
    if (filled) {
      const area = new Path2D(line);
      area.lineTo(right, baseline);
      area.lineTo(left, baseline);
      area.closePath();
      const gradient = context.createLinearGradient(0, 0, 0, baseline);
      gradient.addColorStop(0, '#417def66');
      gradient.addColorStop(1, '#417def05');
      context.fillStyle = gradient;
      context.fill(area);
    }
    context.lineJoin = 'round';
    context.lineWidth = 2.5;
    context.strokeStyle = color;
    context.stroke(line);
  }
}

function setLanguage(nextLanguage) {
  language = nextLanguage;
  document.documentElement.lang = language;
  document.title = language === 'tr'
    ? 'REMUXA Monitor | Ağ ve Altyapı İzleme'
    : 'REMUXA Monitor | Network & Infrastructure Monitoring';
  for (const [element, original] of copy) {
    element.textContent = language === 'tr' ? (turkish[element.dataset.t] ?? original) : original;
  }
  for (const [element, original] of labels) {
    element.setAttribute('aria-label', language === 'tr' ? turkish[element.dataset.a] : original);
  }
  languages.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.lang === language)));
  document.querySelector('meta[name="description"]').content = language === 'tr'
    ? 'REMUXA Monitor erken erişim önizlemesi. Planlanan ağ ve altyapı izleme MVP’sini keşfedin.'
    : 'REMUXA Monitor early access preview. Explore the planned network and infrastructure monitoring MVP.';
  const services = document.querySelector('a[data-t="otherServices"]');
  services.href = 'services.html?lang=' + language;
  renderChart();
}

languages.forEach(button => button.addEventListener('click', () => setLanguage(button.dataset.lang)));
periods.forEach(button => button.addEventListener('click', () => {
  period = button.dataset.period;
  periods.forEach(option => option.setAttribute('aria-pressed', String(option === button)));
  renderChart();
}));
new ResizeObserver(renderChart).observe(canvas);
const requestedLanguage = new URLSearchParams(location.search).get('lang');
setLanguage(requestedLanguage === 'en' ? 'en' : 'tr');
