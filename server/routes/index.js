const express = require('express');
const router = express.Router();

router.get('/', (req, res) => {
  res.json({ message: 'SAF Dashboard API' });
});

// Example route for programs
router.get('/programs', (req, res) => {
  res.json({ message: 'Programs route' });
});

module.exports = router;
