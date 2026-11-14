const Account = require('../models/Account');

exports.getAccount = async (req, res) => {
  try {
    const { upiId } = req.params;
    const account = await Account.findOne({ upiId });
    if (!account) return res.status(404).json({ error: 'Account not found' });
    res.json(account);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.registerAccount = async (req, res) => {
  try {
    const { upiId, publicKey, onlineBalance } = req.body;
    const account = await Account.findOneAndUpdate(
      { upiId },
      { publicKey, onlineBalance: onlineBalance || 1000.0, status: 'ACTIVE' },
      { upsert: true, new: true }
    );
    res.json(account);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
