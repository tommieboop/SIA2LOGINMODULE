const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });
require('dotenv').config({ path: path.resolve(__dirname, '../.env'), override: true });
require('dotenv').config({ override: false });

const mysql = require('mysql2/promise');
const express = require('express');
const cors = require('cors');
const sequelize = require('./config/db');
const authRoutes = require('./routes/auth');
const violationRoutes = require('./routes/violations');
const adminRoutes = require('./routes/admin');
const User = require('./models/User');
const Session = require('./models/Session');
const Violation = require('./models/Violation');
const ViolationType = require('./models/ViolationType');

const app = express();
const PORT = parseInt(process.env.PORT, 10) || 5000;
const allowedOrigins = [
  process.env.CLIENT_URL,
  'http://localhost:5173',
  'http://localhost:5174',
  'http://localhost',
  'http://127.0.0.1:5173',
  'http://127.0.0.1:5174',
  'http://127.0.0.1',
].filter(Boolean);

app.use(cors({
  origin(origin, callback) {
    if (!origin || allowedOrigins.includes(origin)) {
      callback(null, true);
      return;
    }

    callback(null, false);
  },
  credentials: true,
}));

app.use(express.json({ limit: '16kb' }));

app.use('/api/auth', authRoutes);
app.use('/api/violations', violationRoutes);
app.use('/api/admin', adminRoutes);

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

User.hasMany(Session, { foreignKey: 'user_id' });
Session.belongsTo(User, { foreignKey: 'user_id' });

User.hasMany(Violation, { foreignKey: 'user_id', as: 'violations' });
Violation.belongsTo(User, { foreignKey: 'user_id', as: 'user' });

ViolationType.hasMany(Violation, { foreignKey: 'violation_type_id', as: 'violations' });
Violation.belongsTo(ViolationType, { foreignKey: 'violation_type_id', as: 'type' });

async function ensureDatabase() {
  const dbHost = process.env.DB_HOST || 'localhost';
  const dbUser = process.env.DB_USER || 'root';
  const dbPassword = process.env.DB_PASSWORD || '';
  const dbName = process.env.DB_NAME || 'sia2_login';
  const placeholderPasswords = ['your_mysql_root_password_here', 'changeme', 'password', 'root', 'admin'];
  const isLocalHost = ['localhost', '127.0.0.1', '::1'].includes(dbHost);

  if (dbUser === 'root' && (!dbPassword || placeholderPasswords.includes(dbPassword))) {
    if (!isLocalHost) {
      const example = dbPassword ? 'your_mysql_root_password_here' : 'an actual MySQL root password';
      throw new Error(`MySQL root access requires a real password. Replace DB_PASSWORD=${example} in server/.env or root .env with your actual MySQL root password, or use a dedicated DB user account.`);
    }
    console.log('[DB] Using local root access without a password for development.');
  }

  const configuredPort = parseInt(process.env.DB_PORT, 10) || 3306;
  const portsToTry = Array.from(new Set([configuredPort, 3306, 3307]));

  if (!dbPassword && dbUser !== 'root') {
    throw new Error('MySQL password is empty. Set DB_PASSWORD in server/.env or the root .env file.');
  }

  let connectedPort = null;
  let lastError = null;

  for (const port of portsToTry) {
    try {
      const conn = await mysql.createConnection({
        host: dbHost,
        port,
        user: dbUser,
        password: dbPassword,
      });
      await conn.query(`CREATE DATABASE IF NOT EXISTS \`${dbName}\``);
      await conn.end();
      connectedPort = port;
      break;
    } catch (err) {
      lastError = err;
      if (err && err.code === 'ER_ACCESS_DENIED_ERROR') {
        throw new Error(`MySQL access denied for user '${dbUser}' at ${dbHost}:${port}. Check DB_USER and DB_PASSWORD in server/.env or root .env.`);
      }
    }
  }

  if (!connectedPort) {
    throw lastError || new Error('Could not connect to MySQL server on any port.');
  }

  process.env.DB_PORT = String(connectedPort);
  sequelize.options.port = connectedPort;
  if (sequelize.config) {
    sequelize.config.port = connectedPort;
  }
}

function listenOnPort(port) {
  return new Promise((resolve, reject) => {
    const server = app.listen(port, '0.0.0.0', () => resolve(server));
    server.on('error', reject);
  });
}

async function start() {
  try {
    await ensureDatabase();
    await sequelize.authenticate();
    console.log('[DB] Connected to MySQL.');

    await sequelize.sync({ alter: false });
    console.log('[DB] Tables checked and synced without altering existing schema.');

    await seedData();

    const candidatePorts = Array.from(new Set([PORT, 5000, 5001, 5002, 5003, 5004]));
    let server = null;
    let lastError = null;

    for (const port of candidatePorts) {
      try {
        server = await listenOnPort(port);
        process.env.PORT = String(port);
        console.log(`[Server] Running on http://localhost:${port}`);
        break;
      } catch (err) {
        lastError = err;
        if (err.code !== 'EADDRINUSE') {
          throw err;
        }
      }
    }

    if (!server) {
      throw lastError || new Error('Could not start the server.');
    }

    server.on('error', (err) => {
      if (err.code === 'EADDRINUSE') {
        console.error(`[FATAL] Port ${process.env.PORT} is already in use. Stop the existing process or change PORT in .env.`);
      } else {
        console.error('[FATAL] Server error:', err.message);
      }
      process.exit(1);
    });
  } catch (err) {
    console.error('[FATAL] Database connection failed:', err.message);
    console.error('[FATAL] Start MySQL first, then restart the server.');
    process.exit(1);
  }
}

async function seedData() {
  const typeCount = await ViolationType.count();
  if (typeCount === 0) {
    await ViolationType.bulkCreate([
      { name: 'Not Wearing Proper Uniform', category: 'minor', penalty_level: 1, description: 'Failure to wear prescribed school uniform' },
      { name: 'Vandalism', category: 'minor', penalty_level: 2, description: 'Destruction or defacement of school property' },
      { name: 'Bullying', category: 'minor', penalty_level: 3, description: 'Intimidation or harassment of others' },
      { name: 'Colored Hair', category: 'minor', penalty_level: 4, description: 'Non-compliance with hair color policy' },
      { name: 'Lost ID', category: 'minor', penalty_level: 5, description: 'Failure to wear or present school ID' },
      { name: 'Smoking', category: 'major', penalty_level: 6, description: 'Smoking within school premises' },
    ]);
    console.log('[Seed] Violation types seeded.');
  }

  const adminCount = await User.count({ where: { role: 'admin' } });
  if (adminCount === 0) {
    const bcrypt = require('bcrypt');
    const hashed = await bcrypt.hash('admin123', 12);
    await User.create({
      username: 'admin',
      email: 'admin@grccolleges.edu',
      password: hashed,
      role: 'admin',
    });
    console.log('[Seed] Default admin user created (username: admin, password: admin123).');
  }
}

start();
