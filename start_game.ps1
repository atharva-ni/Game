Start-Process powershell -ArgumentList "cd server; node seed.js; node index.js"
Start-Process powershell -ArgumentList "cd client; npm run dev"
