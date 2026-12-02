import {defineConfig} from '@playwright/test'
import {mkdtempSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'

export default defineConfig({
  testDir: './tests',
  outputDir: join(tmpdir(), 'ui-workbench-test-results'),
  use: {baseURL:'http://127.0.0.1:7437', channel:'chrome'},
  webServer: {
    command: '.venv/bin/python -m uvicorn server.app:app --host 127.0.0.1 --port 7437',
    env: {WORKBENCH_DB: join(mkdtempSync(join(tmpdir(),'ui-workbench-')), 'test.sqlite3')},
    url: 'http://127.0.0.1:7437/api/projects',
  },
})
