$env:CUSTOMER_GOOGLE_CLIENT_ID = '475800713897-a0f467ct7q4jndmukpuir9t3vv7ma0ff.apps.googleusercontent.com'
$env:CUSTOMER_IDENTITY_UI_ENABLED = 'true'
$env:API_BASE_URL = 'https://localhost:7262'
$env:NODE_EXTRA_CA_CERTS = (Resolve-Path 'artifacts/customer-local-api.pem').Path
$env:NEXT_DIST_DIR = '.next-customer-restart'
npm --prefix frontend run dev -- --port 3002
