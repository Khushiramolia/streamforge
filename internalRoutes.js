/**
 * src/routes/internalRoutes.js
 * Only reachable from within the Docker network.
 */
const router = require('express').Router();
const { onPublish, onDone } = require('../controllers/internalController');

// NGINX sends application/x-www-form-urlencoded
router.use(require('express').urlencoded({ extended: false }));

router.post('/stream/on_publish', onPublish);
router.post('/stream/on_done',    onDone);

module.exports = router;
