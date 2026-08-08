#!/bin/bash
set -e

cd invoiceflow-kenya/backend
npm install --no-audit --no-fund
npm run migrate

cd ../frontend
npm install --no-audit --no-fund
