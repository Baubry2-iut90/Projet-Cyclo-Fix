require('dotenv').config();
const express = require('express');
const path = require('path');
const session = require('express-session');
const pgSession = require('connect-pg-simple')(session);
const swaggerUi = require('swagger-ui-express');
const swaggerJsdoc = require('swagger-jsdoc');
const pool = require('./config/db');

const app = express();
const PORT = process.env.PORT || 3000;

// Moteur de rendu EJS (SSR)
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, '../views'));

// Middlewares pour lire les formulaires et le JSON + fichiers statiques
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(express.static(path.join(__dirname, '../public')));

// Gestion des sessions dans PostgreSQL (durée : 2 heures)
app.use(
  session({
    store: new pgSession({
      pool: pool,
      tableName: 'session',
    }),
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    cookie: {
      maxAge: 2 * 60 * 60 * 1000, // 2 heures en millisecondes
      httpOnly: true,
      sameSite: 'lax',
    },
  })
);

// Rendre l'utilisateur connecté disponible dans toutes les vues EJS
app.use((req, res, next) => {
  res.locals.user = req.session.user || null;
  next();
});

// Configuration de base de Swagger (/api-docs)
const swaggerDocs = swaggerJsdoc({
  definition: {
    openapi: '3.0.0',
    info: {
      title: "API Cyclo'Fix - Espace Client",
      version: '1.0.0',
      description: 'Documentation des routes et de l’outil de récupération de code pour Karim',
    },
  },
  apis: [path.join(__dirname, './routes/*.js')],
});
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerDocs));

// Route de test d'accueil
app.get('/', (req, res) => {
  res.render('home');
});

app.listen(PORT, () => {
  console.log(`Serveur démarré sur http://localhost:${PORT}`);
  console.log(`Documentation Swagger sur http://localhost:${PORT}/api-docs`);
});