// config
(() => {
'use strict';
const SS = (window.SS ||= {});
const USE_MOCK = true;          // set false when the PHP API is ready
const API_BASE = '/api';
SS['config'] = { USE_MOCK, API_BASE };
})();
