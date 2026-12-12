require('dotenv').config();
const app = require('./src/app');
const connectDB = require('./src/config/db');

const PORT = process.env.PORT || 5001;

async function startServer() {
  await connectDB();
  app.listen(PORT, () => {
    console.log(`Amla AI Backend running on http://localhost:${PORT}`);
  });
}

startServer();
