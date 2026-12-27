// Pure helpers, shared by the browser app and the Node test suite.
(function (root) {
  const ARABIC_DIGITS = '٠١٢٣٤٥٦٧٨٩';
  const pad2 = (n) => String(n).padStart(2, '0');

  // Local calendar date as YYYY-MM-DD (the user's own timezone, never UTC).
  function isoDate(date) {
    return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
  }

  function toArabicDigits(value) {
    return String(value).replace(/\d/g, (d) => ARABIC_DIGITS[d]);
  }

  // Shift a YYYY-MM-DD day by n days, staying on local calendar dates.
  function shiftDay(day, n) {
    const [y, m, d] = day.split('-').map(Number);
    return isoDate(new Date(y, m - 1, d + n));
  }

  const api = { isoDate, toArabicDigits, shiftDay };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.SABORA_UTILS = api;
})(typeof window !== 'undefined' ? window : globalThis);
