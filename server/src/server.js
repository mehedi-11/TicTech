import app from './app.js';
import { env } from './config/env.js';
import { testDbConnection } from './config/db.js';

const startServer = async () => {
  try {
    await testDbConnection();
    console.log(`MySQL connected (${env.db.host}:${env.db.port}/${env.db.database})`);
  } catch (error) {
    console.warn(
      `Warning: MySQL not connected yet (${error.message}). Start XAMPP MySQL and ensure database "${env.db.database}" exists.`
    );
  }

  app.listen(env.port, () => {
    console.log(`TicTech server running on http://localhost:${env.port}`);
  });
};

startServer();
