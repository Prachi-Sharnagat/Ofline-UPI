const ledgerService = require('../services/ledgerService');

exports.reconcileBatch = async (req, res) => {
  try {
    const batch = req.body;
    if (!batch || !batch.packets) {
      return res.status(400).json({ error: 'Invalid batch format' });
    }
    const result = await ledgerService.reconcileBatch(batch);
    res.json({ success: true, result });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
