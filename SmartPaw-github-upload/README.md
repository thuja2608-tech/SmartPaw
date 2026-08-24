# SmartPaw

SmartPaw is a pet care dashboard for managing pets, health records, reminders, appointments, and adoption flows.

## Local development

1. Install backend dependencies if `backend/node_modules` is absent:
   npm install --prefix backend
2. Start the application:
   npm start
3. Open the app in a browser:
   http://localhost:5000

The Express server serves both the frontend and its `/api` routes. By default,
data is stored in `backend/data.json`; set `MONGODB_URI` in `backend/.env` to
use MongoDB. Copy `.env.example` to `backend/.env` and provide your own values.

## Production deployment

### 1) Frontend on Vercel
- Import the project root as a static site.
- Vercel will use the root-level files and serve the app from `index.html`.
- In `config.js`, set `SMARTPAW_API_BASE_URL` to your actual Render backend URL.

### 2) Backend on Render
- Create a new Web Service from this repository.
- Set the root command to run the backend app.
- Add environment variables:
  - `MONGODB_URI`
  - `JWT_SECRET`
  - `PORT=10000`
  - `HOST=0.0.0.0`
  - `ALLOWED_ORIGINS=https://your-vercel-app.vercel.app,http://localhost:3000,http://localhost:5000`

### 3) MongoDB Atlas
- Create a cluster in MongoDB Atlas.
- Add your database user credentials.
- Allow your Render IP or 0.0.0.0/0 when in production if needed.
- Copy the URI into `MONGODB_URI`.

### 4) Final app URL
- Frontend: `https://your-vercel-app.vercel.app`
- Backend: `https://your-render-service.onrender.com`
- Update `config.js` to point the frontend at the backend URL.
