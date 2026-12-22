import { connectDatabase, sequelize } from './database.js';
import '../models/index.js';
await connectDatabase();
await sequelize.sync();
console.log('Database tables synchronized.');
await sequelize.close();
