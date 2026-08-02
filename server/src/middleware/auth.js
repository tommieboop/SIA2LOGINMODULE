const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const Session = require('../models/Session');

function authenticate(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ message: 'Authentication required.' });
  }

  const token = authHeader.split(' ')[1];

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    const tokenHash = crypto.createHash('sha256').update(token).digest('hex');

    Session.findOne({ where: { token_hash: tokenHash, user_id: decoded.userId } })
      .then((session) => {
        if (!session || new Date(session.expires_at) < new Date()) {
          if (session) {
            session.destroy();
          }
          return res.status(401).json({ message: 'Session expired. Please log in again.' });
        }

        req.userId = decoded.userId;
        req.token = token;
        req.sessionRecord = session;
        next();
      })
      .catch(() => res.status(500).json({ message: 'Server error.' }));
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({ message: 'Session expired. Please log in again.' });
    }
    return res.status(401).json({ message: 'Authentication required.' });
  }
}

module.exports = { authenticate };
