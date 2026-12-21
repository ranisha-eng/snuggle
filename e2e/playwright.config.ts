import { defineConfig, devices } from '@playwright/test'

// Tests delete all data before each test, so they use their own ports and database.
// Your app (5173, 8000, snuggle.db) can keep running and is never touched.
const FRONTEND_URL = 'http://localhost:5174'
export const API_URL = 'http://localhost:8001'

const python = process.platform === 'win32' ? '.venv\\Scripts\\python.exe' : '.venv/bin/python'

export default defineConfig({
  testDir: './tests',
  workers: 1, // all tests share one database, so they run one at a time
  forbidOnly: !!process.env.CI,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: { baseURL: FRONTEND_URL, trace: 'retain-on-failure' },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: [
    {
      command: `${python} -m alembic upgrade head && ${python} -m uvicorn app.main:app --port 8001`,
      cwd: '../backend',
      url: `${API_URL}/health`,
      reuseExistingServer: false, // never test against a server started for something else
      env: {
        APP_ENV: 'test',
        SECRET_KEY: 'only-for-playwright-tests-0123456789',
        DATABASE_URL: 'sqlite:///./snuggle_test.db',
      },
    },
    {
      // Tests the built app, because Vite allows only one dev server per project.
      command: 'npm run build && npx vite preview --port 5174 --strictPort',
      cwd: '../frontend',
      url: FRONTEND_URL,
      reuseExistingServer: false,
      env: { API_URL },
    },
  ],
})
