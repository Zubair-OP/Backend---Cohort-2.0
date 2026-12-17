import 'dotenv/config';
import app from './src/app.js';
import connectDB from './config/database.js';
import http from 'http';
import { initSocket } from './src/sockets/server.socket.js';


// Last line of defence: log stray async errors (e.g. from SDK internals)
// instead of letting one request take the whole server down.
process.on('unhandledRejection', (reason) => {
  console.error('Unhandled rejection:', reason?.message || reason);
});

const httpserver = http.createServer(app);
initSocket(httpserver)

connectDB();

const PORT = process.env.PORT || 3000;
httpserver.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});