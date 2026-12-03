// Публичная конфигурация SiteGap Content.
// ВАЖНО: FREE_FIRST_N должен совпадать с FREE_FIRST_N в Netlify Environment.
window.SITEGAP_CONFIG = {
  FREE_FIRST_N: 20,
  PAYMENTS: {
    lifetime: {
      enabled: true,
      label: 'Повний доступ назавжди',
      description: 'Одна оплата — вся база без обмежень.',
    },
    subscription: {
      enabled: true,
      label: 'Підписка',
      plans: [
        { id: 'monthly', label: 'Місяць', priceLabel: '€9/міс' },
        { id: 'yearly', label: 'Рік', priceLabel: '€79/рік' },
      ],
    },
  },
};
