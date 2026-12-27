'use strict';
require('../desktop/scripts/package.cjs').build('darwin').catch(error => {
    console.error(error.message); process.exitCode = 1;
});
