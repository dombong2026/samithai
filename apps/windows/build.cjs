'use strict';
require('../desktop/scripts/package.cjs').build('win32').catch(error => {
    console.error(error.message); process.exitCode = 1;
});
