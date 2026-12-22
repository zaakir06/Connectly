
import 'dotenv/config';
import { Sequelize } from 'sequelize';

if (!process.env.DATABASE_URL) {
  throw new Error('DATABASE_URL is missing.');
}

export const sequelize = new Sequelize(process.env.DATABASE_URL, {
  dialect: "postgres"
});

export async function connectDatabase() {
  await sequelize.authenticate();
  console.log('PostgreSQL connection established.');
}
