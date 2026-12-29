const path = require('path');
const fs = require('fs');
const express = require('express');
const app = express();

const translations = require('./utils/messages.en.json');
app.use('/api', (req, res, next) => {
  res.vary('Accept-Language');
  req.english = /^en(?:-|,|;|$)/i.test(req.get('Accept-Language') || '');
  if (!req.english) return next();
  const json = res.json.bind(res);
  const translate = (value) =>
    typeof value === 'string' && Object.hasOwn(translations, value) ? translations[value] : value;
  res.json = (body) => {
    if (typeof body?.message !== 'string') return json(body);
    const localized = { ...body, message: translate(body.message) };
    if (body.fields && typeof body.fields === 'object') {
      localized.fields = Object.fromEntries(
        Object.entries(body.fields).map(([key, v]) => [key, translate(v)]),
      );
      localized.message = Object.values(localized.fields).join(' ');
    }
    return json(localized);
  };
  next();
});

app.use('/api/customer/workshop-photos', express.static(path.join(__dirname, 'assets/workshop')));
app.use('/api/customer/assistant', require('./api/assistant'));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
const team = require('./api/team');
app.use('/api/admin', team.authorize, team.router);
app.use('/api/customer', require('./api/accounts'));
app.use('/api', require('./api/community'));
app.use('/api', require('./api/stock'));
app.use('/api', require('./api/inquiries').router);
app.use('/api/customer', require('./api/showroom'));
app.use('/api/admin', require('./api/admin'));
app.use('/api/customer', require('./api/customer'));
app.use('/api', (_req, res) => res.status(404).json({ message: 'Unknown API route' }));

function serveClient(prefix, directory) {
  const root = path.resolve(__dirname, '..', directory, 'build');
  const router = express.Router();
  router.use(express.static(root, { index: false, redirect: false }));
  router.get('*', (req, res) => {
    if (req.path.startsWith('/static/') || !req.accepts('html')) return res.sendStatus(404);
    if (!fs.existsSync(path.join(root, 'index.html'))) {
      return res
        .status(503)
        .type('text')
        .send('Build ' + directory + ' with npm run build.');
    }
    res.set('Cache-Control', 'no-cache').sendFile(path.join(root, 'index.html'));
  });
  app.use(prefix, router);
}

serveClient('/admin', 'client-admin');
serveClient('/', 'client-customer');

module.exports = app;
