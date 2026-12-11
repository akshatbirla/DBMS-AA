require('dotenv').config();
const express = require('express');
const cors = require('cors');
const morgan = require('morgan');

const usersRoutes = require('./routes/users');
const eventsRoutes = require('./routes/events');
const eventConfigRoutes = require('./routes/eventConfig');
const commerceRoutes = require('./routes/commerce');
const systemRoutes = require('./routes/system');
const { errorHandler } = require('./middleware/errorHandler');

const app = express();
const PORT = process.env.PORT || 5000;

app.use(
  cors({
    origin: process.env.CLIENT_URL || true,
    credentials: true,
  })
);
app.use(express.json());
app.use(morgan('dev'));

app.get('/api/health', (req, res) => {
  res.json({ success: true, data: { status: 'ok', app: 'EventSphere API (No Login / Person Switcher)' } });
});

app.use('/api/users', usersRoutes);
app.use('/api/events', eventsRoutes);
app.use('/api', eventConfigRoutes);
app.use('/api', commerceRoutes);
app.use('/api', systemRoutes);

app.use((req, res) => {
  res.status(404).json({ success: false, message: `Route ${req.originalUrl} not found` });
});

app.use(errorHandler);

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`[EventSphere] Server listening on http://localhost:${PORT}`);
  });
}

module.exports = app;
