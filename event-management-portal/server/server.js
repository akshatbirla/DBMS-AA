require('dotenv').config();
const app = require('./src/app');
const { APP_NAME } = require('./src/config/app');

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`[${APP_NAME}] Server running on http://localhost:${PORT}`);
});
