import { app } from './app.js';
import { db } from './db.js';

const port = 3001;
// Express 5 передаёт сюда и ошибку запуска, например занятый порт.
export const server = app.listen(port, '127.0.0.1', (error) => {
  if (error) {
    console.error('Порт ' + port + ' не открылся: ' + error.message);
    process.exit(1);
  }
  console.log('API: http://127.0.0.1:' + port + '/api/tasks');
});

function shutdown() {
  server.close(() => {
    void db.$disconnect();
  });
}
process.once('SIGINT', shutdown);
process.once('SIGTERM', shutdown);
