const express = require('express');
const router = express.Router();

const syncController = require('../controllers/syncController');
const accountController = require('../controllers/accountController');

// Sync / Reconciliation Route
router.post('/sync/reconcile', syncController.reconcileBatch);

// Account Routes
router.get('/accounts/:upiId', accountController.getAccount);
router.post('/accounts/register', accountController.registerAccount);

module.exports = router;
